import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyPersonal, makeAnchor, resolveAnchor, nextReview } from '../src/lib/personal.ts'
import { computePopoverPosition } from '../src/lib/annotation-dom.ts'
import { emptyStore, parseStore, serializeStore, personalOf, progressOf, updateRecord, updatePersonalRecord, mergeStores, assertImportBaseline, summarizeStore } from '../src/lib/progress.ts'
import { DEFAULT_PROGRESS } from '../src/lib/metadata.ts'
import { connectRepository, importRecords, savePersonalRecord, saveRecord } from '../src/lib/github.ts'

test('默认使用统一最新格式存储，学习进度和个人数据双向保留（兼容读取旧快照）', () => {
  const legacy = {schema_version:1,documents:{'RAG-07':{read_date:'2026-12-02',is_read:true,mastery:'熟悉'}}}
  const normalized = parseStore(JSON.stringify(legacy))
  assert.deepEqual(normalized, {schema_version:2,documents:legacy.documents,personal:{}})
  const updatedPersonal = updatePersonalRecord(normalized,'RAG-07',emptyPersonal(),{note:'RRF',favorite:true,favorite_at:'2026-12-02T00:00:00.000Z'})
  assert.equal(updatedPersonal.schema_version,2)
  assert.deepEqual(parseStore(serializeStore(updatedPersonal)),updatedPersonal)
  assert.deepEqual(progressOf(updatedPersonal,'RAG-07'),legacy.documents['RAG-07'])
  const updated = updateRecord(updatedPersonal,'RAG-07',progressOf(updatedPersonal,'RAG-07'),DEFAULT_PROGRESS)
  assert.equal(personalOf(updated,'RAG-07').note,'RRF')
  assert.equal(personalOf(updated,'RAG-07').favorite,true)
})
test('不同个人字段独立合并，同字段并发拒绝；其他教程和 V1 导入不丢失个人记录', () => {
  const a = updatePersonalRecord(emptyStore(),'RAG-07',emptyPersonal(),{note:'a'})
  const b = updatePersonalRecord(a,'RAG-07',emptyPersonal(),{favorite:true,favorite_at:'2026-12-02T00:00:00.000Z'})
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
test('校验个人数据，禁止非法 ID、过长笔记和坏锚点，并清理历史笔记标签', () => {
  const a = emptyPersonal()
  assert.throws(()=>updatePersonalRecord(emptyStore(),'__proto__',a,{note:'x'}))
  assert.throws(()=>updatePersonalRecord(emptyStore(),'RAG-07',a,{note:'x'.repeat(32001)}))
  assert.throws(()=>updatePersonalRecord(emptyStore(),'RAG-07',a,{favorite:true}))
  assert.throws(()=>parseStore(JSON.stringify({schema_version:2,documents:{},personal:{'RAG-07':{...a,annotations:[{id:'bad',anchor:{quote:'',prefix:'',suffix:'',start:0}}]}}})))
  const validClip = {
    id: 'clip-1',
    anchor: makeAnchor('a'.repeat(50)+'核心内容'+'b'.repeat(50), 50, 54),
    color: 'yellow',
    note: '笔记内容',
    created_at: '2026-12-02T00:00:00.000Z',
    updated_at: '2026-12-02T01:00:00.000Z',
  }
  const withClip = updatePersonalRecord(emptyStore(), 'RAG-07', a, { annotations: [validClip] })
  assert.deepEqual(parseStore(serializeStore(withClip)), withClip)

  // 旧版 JSON 若包含文档级或片段级 tags，解析时兼容读取并彻底清除所有笔记标签
  const legacyJson = JSON.stringify({
    schema_version: 2,
    documents: {},
    personal: {
      'RAG-07': {
        ...a,
        note: '整篇旧笔记',
        tags: ['面试', 'RAG'],
        annotations: [{ ...validClip, tags: ['重点', '高频'] }],
      },
    },
  })
  const parsedLegacy = parseStore(legacyJson)
  const rec = personalOf(parsedLegacy, 'RAG-07')
  assert.equal(Object.hasOwn(rec, 'tags'), false)
  assert.equal(Object.hasOwn(rec.annotations[0], 'tags'), false)
  assert.equal(rec.note, '整篇旧笔记')
  assert.equal(rec.annotations[0].note, '笔记内容')
})
test('选中浮层定位贴近选区、贴边自动翻转与边界钳制', () => {
  const vp = { width: 1280, height: 800, topSafe: 68 }
  const bar = { width: 180, height: 38 }
  const single = {
    bounding: { left: 420, top: 300, right: 620, bottom: 324, width: 200, height: 24 },
    first: { left: 420, top: 300, right: 620, bottom: 324, width: 200, height: 24 },
    last: { left: 420, top: 300, right: 620, bottom: 324, width: 200, height: 24 },
  }
  const above = computePopoverPosition(single, bar, vp, { mode: 'bar', focusEdge: 'end' })
  assert.equal(above.visible, true)
  assert.equal(above.placement, 'top')
  assert.equal(above.top, 300 - 38 - 10)
  assert.equal(above.left, 430)

  const nearTop = {
    bounding: { left: 20, top: 75, right: 180, bottom: 99, width: 160, height: 24 },
    first: { left: 20, top: 75, right: 180, bottom: 99, width: 160, height: 24 },
    last: { left: 20, top: 75, right: 180, bottom: 99, width: 160, height: 24 },
  }
  const flipped = computePopoverPosition(nearTop, bar, vp, { mode: 'bar', focusEdge: 'end' })
  assert.equal(flipped.placement, 'bottom')
  assert.equal(flipped.top, 99 + 10)
  assert.equal(flipped.left, 12)

  const multi = {
    bounding: { left: 300, top: 260, right: 900, bottom: 360, width: 600, height: 100 },
    first: { left: 520, top: 260, right: 900, bottom: 284, width: 380, height: 24 },
    last: { left: 300, top: 336, right: 560, bottom: 360, width: 260, height: 24 },
  }
  const multiDown = computePopoverPosition(multi, bar, vp, { mode: 'bar', focusEdge: 'end' })
  assert.equal(multiDown.placement, 'bottom')
  assert.equal(multiDown.top, 360 + 10)
  assert.equal(multiDown.left, Math.round(430 - 90))

  const multiUp = computePopoverPosition(multi, bar, vp, { mode: 'bar', focusEdge: 'start' })
  assert.equal(multiUp.placement, 'top')
  assert.equal(multiUp.top, 260 - 38 - 10)

  const offscreen = {
    bounding: { left: 300, top: -200, right: 700, bottom: -150, width: 400, height: 50 },
    first: { left: 300, top: -200, right: 700, bottom: -176, width: 400, height: 24 },
    last: { left: 300, top: -174, right: 700, bottom: -150, width: 400, height: 24 },
  }
  assert.equal(computePopoverPosition(offscreen, bar, vp, { mode: 'bar', keepVisibleWhenOffscreen: false }).visible, false)
  const composer = { width: 430, height: 240 }
  const kept = computePopoverPosition(offscreen, composer, vp, { mode: 'composer', keepVisibleWhenOffscreen: true })
  assert.equal(kept.visible, true)
  assert.equal(kept.placement, 'center')
  const compNear = computePopoverPosition(multi, composer, vp, { mode: 'composer', keepVisibleWhenOffscreen: true })
  assert.equal(compNear.placement, 'bottom')
  assert.equal(compNear.top, 360 + 10)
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
  const original={schema_version:2,documents:{'RAG-07':{read_date:'2026-12-02',is_read:true,mastery:'熟悉'}},personal:{}}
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
test('同 ID 存在阅读历史或部分标注时，智能合并完整迁入收藏、摘录与笔记并统计准确', async () => {
  const baseText = 'a'.repeat(50) + '第一段重要结论' + 'b'.repeat(50) + '第二段关键公式' + 'c'.repeat(50)
  const clip1 = {
    id: 'clip-1',
    anchor: makeAnchor(baseText, 50, 57),
    color: 'yellow',
    note: '',
    created_at: '2026-12-01T00:00:00.000Z',
  }
  const clip1WithNote = { ...clip1, id: 'clip-1-local', note: '补充笔记', updated_at: '2026-12-02T00:00:00.000Z' }
  const clip2 = {
    id: 'clip-2',
    anchor: makeAnchor(baseText, 107, 114),
    color: 'green',
    note: '公式要点',
    created_at: '2026-12-02T01:00:00.000Z',
  }

  let target = updatePersonalRecord(emptyStore(), 'RAG-07', emptyPersonal(), {
    last_read: '2026-12-02T10:00:00.000Z',
    resume: { heading: '核心原理', percent: 35 },
    annotations: [clip1],
  })
  let incoming = updateRecord(emptyStore(), 'RAG-07', DEFAULT_PROGRESS, {
    read_date: '2026-12-01',
    is_read: true,
    mastery: '熟悉',
  })
  incoming = updatePersonalRecord(incoming, 'RAG-07', emptyPersonal(), {
    favorite: true,
    favorite_at: '2026-12-01T08:00:00.000Z',
    note: '整篇心得',
    last_read: '2026-12-01T09:00:00.000Z',
    resume: { heading: '引言', percent: 10 },
    annotations: [clip1WithNote, clip2],
  })

  const merged = mergeStores(target, incoming, 'keep')
  assert.equal(merged.added, 1)
  assert.equal(merged.merged, 1)
  assert.equal(merged.skipped, 0)

  const rec = personalOf(merged.store, 'RAG-07')
  assert.equal(rec.favorite, true)
  assert.equal(rec.note, '整篇心得')
  assert.equal(rec.last_read, '2026-12-02T10:00:00.000Z')
  assert.deepEqual(rec.resume, { heading: '核心原理', percent: 35 })
  assert.equal(rec.annotations.length, 2)
  assert.equal(rec.annotations[0].note, '补充笔记')
  assert.equal(rec.annotations[1].note, '公式要点')

  const summary = summarizeStore(merged.store)
  assert.equal(summary.progressDocs, 1)
  assert.equal(summary.readDocs, 1)
  assert.equal(summary.clips, 2)
  assert.equal(summary.docFavorites, 1)
  assert.equal(summary.favorites, 3)
  assert.equal(summary.notes, 3)
  assert.equal(summary.historyDocs, 1)

  // 验证 GitHub importRecords 在仅发生补充合并（merged > 0, added === 0, overwritten === 0）时也会写回远端
  const prev = globalThis.fetch
  let remote = updateRecord(target, 'RAG-07', DEFAULT_PROGRESS, {
    read_date: '2026-12-02',
    is_read: false,
    mastery: null,
  })
  let sha = 'c'.repeat(40)
  let writes = 0
  const repo = { id: 1, name: 'ai-handbook-progress', private: true, visibility: 'private', owner: { id: 2, login: 'alice' }, default_branch: 'main' }
  globalThis.fetch = async (url, opts) => {
    if (url.endsWith('/user')) return Response.json({ login: 'alice', id: 2 })
    if (url.endsWith('/repos/alice/ai-handbook-progress')) return Response.json(repo)
    if (opts?.method === 'PUT') {
      const req = JSON.parse(opts.body)
      remote = parseStore(Buffer.from(req.content, 'base64').toString())
      writes++
      sha = 'd'.repeat(40)
      return Response.json({ content: { sha } })
    }
    return Response.json({ type: 'file', name: 'progress.json', encoding: 'base64', sha, size: 300, content: Buffer.from(serializeStore(remote)).toString('base64') })
  }
  try {
    const { connection } = await connectRepository('github_pat_test_only', 'ai-handbook-progress')
    const remoteRes = await importRecords(connection, remote, incoming, 'keep')
    assert.equal(writes, 1)
    assert.equal(remoteRes.added, 0)
    assert.equal(remoteRes.merged, 2)
    assert.equal(progressOf(remote, 'RAG-07').is_read, true)
    assert.equal(progressOf(remote, 'RAG-07').mastery, '熟悉')
    assert.equal(personalOf(remote, 'RAG-07').annotations.length, 2)
    assert.equal(personalOf(remote, 'RAG-07').favorite, true)
  } finally {
    globalThis.fetch = prev
  }
})
