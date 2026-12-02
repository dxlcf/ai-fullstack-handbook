import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyPersonal, makeAnchor, resolveAnchor, nextReview, recordTags } from '../src/lib/personal.ts'
import { emptyStore, parseStore, serializeStore, personalOf, progressOf, updateRecord, updatePersonalRecord, mergeStores, assertImportBaseline } from '../src/lib/progress.ts'
import { DEFAULT_PROGRESS } from '../src/lib/metadata.ts'
import { connectRepository, savePersonalRecord, saveRecord } from '../src/lib/github.ts'

test('V1 记录原样读取，首次个人修改升级 V2，学习进度和个人数据双向保留', () => {
  const original = {schema_version:1,documents:{'RAG-07':{read_date:'2026-12-02',is_read:true,mastery:'熟悉'}}}
  const v1 = parseStore(JSON.stringify(original))
  assert.deepEqual(v1, original)
  const v2 = updatePersonalRecord(v1,'RAG-07',emptyPersonal(),{note:'RRF',tags:['面试']})
  assert.equal(v2.schema_version,2)
  assert.deepEqual(parseStore(serializeStore(v2)),v2)
  assert.deepEqual(progressOf(v2,'RAG-07'),original.documents['RAG-07'])
  const updated = updateRecord(v2,'RAG-07',progressOf(v2,'RAG-07'),DEFAULT_PROGRESS)
  assert.equal(personalOf(updated,'RAG-07').note,'RRF')
  assert.equal(personalOf(updated,'RAG-07').tags[0],'面试')
})
test('不同个人字段独立合并，同字段并发拒绝；其他教程和 V1 导入不丢失个人记录', () => {
  const a = updatePersonalRecord(emptyStore(),'RAG-07',emptyPersonal(),{note:'a'})
  const b = updatePersonalRecord(a,'RAG-07',emptyPersonal(),{tags:['RAG']})
  assert.equal(personalOf(b,'RAG-07').note,'a')
  assert.throws(()=>updatePersonalRecord(b,'RAG-07',emptyPersonal(),{note:'b'}),/其他设备/)
  const c = updatePersonalRecord(emptyStore(),'RAG-07',emptyPersonal(),{note:'other'})
  const keep = mergeStores(b,c,'keep')
  assert.equal(keep.skipped,1)
  assert.equal(personalOf(keep.store,'RAG-07').note,'a')
  assert.equal(personalOf(mergeStores(b,c,'overwrite').store,'RAG-07').note,'other')
  assert.throws(()=>assertImportBaseline(b,emptyStore(),c,'overwrite'),/其他设备/)
  assert.equal(personalOf(mergeStores(b,emptyStore(),'overwrite').store,'RAG-07').note,'a')
})
test('校验个人数据，禁止非法 ID、过长笔记、重复标签和坏锚点', () => {
  const a = emptyPersonal()
  assert.throws(()=>updatePersonalRecord(emptyStore(),'__proto__',a,{note:'x'}))
  assert.throws(()=>updatePersonalRecord(emptyStore(),'RAG-07',a,{note:'x'.repeat(32001)}))
  assert.throws(()=>updatePersonalRecord(emptyStore(),'RAG-07',a,{tags:['a','a']}))
  assert.throws(()=>updatePersonalRecord(emptyStore(),'RAG-07',a,{favorite:true}))
  assert.throws(()=>parseStore(JSON.stringify({schema_version:2,documents:{},personal:{'RAG-07':{...a,annotations:[{id:'bad',anchor:{quote:'',prefix:'',suffix:'',start:0}}]}}})))
  const validClip = {
    id: 'clip-1',
    anchor: makeAnchor('a'.repeat(50)+'核心内容'+'b'.repeat(50), 50, 54),
    color: 'yellow',
    note: '笔记内容',
    tags: ['面试', '重点'],
    created_at: '2026-12-02T00:00:00.000Z',
    updated_at: '2026-12-02T01:00:00.000Z',
  }
  const withClip = updatePersonalRecord(emptyStore(), 'RAG-07', a, { annotations: [validClip] })
  assert.deepEqual(parseStore(serializeStore(withClip)), withClip)
  assert.deepEqual(recordTags(personalOf(withClip, 'RAG-07')), ['面试', '重点'])
  assert.throws(()=>updatePersonalRecord(emptyStore(),'RAG-07',a,{annotations:[{...validClip,tags:['dup','dup']}]}))
})
test('文本锚点可随位置移动恢复；原文改变或上下文重复则不错误附着', () => {
  const text = 'a'.repeat(60)+'重要内容'+'b'.repeat(60)
  const anchor = makeAnchor(text,60,64)
  assert.equal(resolveAnchor(text,anchor),60)
  assert.equal(resolveAnchor('前言'+text,anchor),62)
  assert.equal(resolveAnchor(text.replace('重要内容','新内容'),anchor),null)
  assert.equal(resolveAnchor(text+text,anchor),null)
  assert.equal(resolveAnchor(text.replace('a'.repeat(60),'c'.repeat(60)),anchor),null)
})
test('复习计划使用当地日期和受限间隔', () => {
  const now = new Date(2026,11,2,12)
  assert.deepEqual(nextReview(emptyPersonal(),false,now),{review_due:'2026-12-03',review_stage:0})
  assert.deepEqual(nextReview(emptyPersonal(),true,now),{review_due:'2026-12-05',review_stage:1})
})
test('私有 GitHub 同一 progress.json 原子写入，保留原有进度和个人数据', async () => {
  const prev=globalThis.fetch
  const original={schema_version:1,documents:{'RAG-07':{read_date:'2026-12-02',is_read:true,mastery:'熟悉'}}}
  let remote=original, sha='a'.repeat(40), writes=0
  const repo={id:1,name:'ai-handbook-progress',private:true,visibility:'private',owner:{id:2,login:'alice'},default_branch:'main'}
  globalThis.fetch=async(url,opts)=>{
    if(url.endsWith('/user'))return Response.json({login:'alice',id:2})
    if(url.endsWith('/repos/alice/ai-handbook-progress'))return Response.json(repo)
    if(opts.method==='PUT'){
      assert.ok(url.endsWith('/repos/alice/ai-handbook-progress/contents/progress.json'))
      const req=JSON.parse(opts.body)
      assert.equal(req.sha,sha)
      remote=parseStore(Buffer.from(req.content,'base64').toString())
      writes++;sha='b'.repeat(40)
      return Response.json({content:{sha}})
    }
    return Response.json({type:'file',name:'progress.json',encoding:'base64',sha,size:300,content:Buffer.from(serializeStore(remote)).toString('base64')})
  }
  try {
    const {connection}=await connectRepository('github_pat_test_only','ai-handbook-progress')
    await savePersonalRecord(connection,'RAG-07',emptyPersonal(),{note:'note'})
    assert.deepEqual(remote.documents,original.documents)
    await saveRecord(connection,'RAG-07',original.documents['RAG-07'],DEFAULT_PROGRESS)
    assert.equal(remote.personal['RAG-07'].note,'note')
    await assert.rejects(()=>savePersonalRecord(connection,'RAG-07',emptyPersonal(),{note:'conflict'}),/其他设备/)
    assert.equal(writes,2)
  } finally {globalThis.fetch=prev}
})
