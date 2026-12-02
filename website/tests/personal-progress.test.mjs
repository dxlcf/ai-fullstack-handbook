import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_PROGRESS as initial } from '../src/lib/metadata.ts'
import { emptyStore, parseStore, serializeStore, loadLocal, persistLocal, LOCAL_KEY, updateRecord, mergeStores, assertImportBaseline, progressOf } from '../src/lib/progress.ts'
import { connectRepository, connectAndSync, saveRecord, importRecords, refreshRepository, loadSavedConnection, saveSavedConnection, clearSavedConnection, SYNC_CONFIG_KEY } from '../src/lib/github.ts'
const changed = { read_date: '2026-12-02', is_read: true, mastery: '熟悉' }
const other = { read_date: '2026-12-01', is_read: true, mastery: '了解' }
const store = (docs = {}, personal = {}) => ({ schema_version: 2, documents: docs, personal })
const sha = 'a'.repeat(40)
const nextSha = 'b'.repeat(40)
const token = 'github_pat_test_only'
const repo = { id: 7, name: 'ai-handbook-progress', private: true, visibility: 'private', owner: { id: 2, login: 'alice' }, default_branch: 'main', permissions: { push: true } }

test('本地模式默认独立、按教程 ID 持久化并可清空三个属性', () => {
  const m = new Map()
  const storage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k,v) }
  assert.deepEqual(loadLocal(storage), emptyStore())
  const a = updateRecord(emptyStore(), 'RAG-07', initial, changed)
  persistLocal(storage, a)
  assert.deepEqual(loadLocal(storage), a)
  assert.deepEqual(progressOf(loadLocal(storage),'DB-08'), initial)
  assert.deepEqual(progressOf(updateRecord(a, 'RAG-07', changed, initial),'RAG-07'), initial)
  assert.equal(m.has(LOCAL_KEY), true)
  assert.throws(() => updateRecord(a,'RAG-07',initial,other), /其他设备/)
  m.set(LOCAL_KEY, 'broken')
  assert.throws(() => loadLocal(storage), /JSON/)
  assert.equal(m.get(LOCAL_KEY), 'broken')
})
test('JSON 校验、ID 防污染及导入默认保留已有记录', () => {
  const a = store({'RAG-07': changed})
  assert.deepEqual(parseStore(serializeStore(a)), a)
  assert.throws(() => parseStore('{"schema_version":1,"documents":{"__proto__":{}}}'), /非法教程/)
  assert.throws(() => parseStore(JSON.stringify(store({'RAG-07':{ ...changed, read_date:'2025-02-29' }}))), /无效日期/)
  assert.throws(() => parseStore(JSON.stringify(store({'RAG-07':{ ...changed, is_read:'true' }}))), /无效/)
  assert.throws(() => parseStore('{"schema_version":2,"documents":{}}'), /格式/)
  const large = store({ 'RAG-07': changed }, { 'RAG-07': { favorite: false, favorite_at: null, note: 'a'.repeat(100), annotations: [], last_read: null, resume: null, review_due: null, review_stage: 0 } })
  assert.deepEqual(parseStore(' '.repeat(600000) + serializeStore(large)), large)
  const b = store({'RAG-07':other, 'FE-10':other})
  const keep = mergeStores(a,b,'keep')
  assert.deepEqual(keep.store.documents, {'RAG-07':changed,'FE-10':other})
  assert.equal(keep.skipped,1)
  const overwrite = mergeStores(a,b,'overwrite')
  assert.deepEqual(overwrite.store,b)
  assert.equal(overwrite.overwritten,1)
  assert.throws(() => assertImportBaseline(a,emptyStore(),b,'overwrite'), /其他设备/)
})
test('连接和创建首个私有文件，不发送公共仓库写入请求', async () => {
  const original = globalThis.fetch
  let remote = null, writes = 0
  globalThis.fetch = async (url, options) => {
    assert.ok(url.startsWith('https://api.github.com/'))
    assert.equal(options.headers.Authorization, 'Bearer ' + token)
    assert.equal(options.redirect, 'error')
    assert.ok(!url.includes('dxlcf/ai-fullstack-handbook'))
    if (url.endsWith('/user')) return Response.json({login:'alice',id:2})
    if (url.endsWith('/repos/alice/ai-handbook-progress')) return Response.json(repo)
    if (url.endsWith('/contents/?ref=main')) return Response.json([{name:'README.md'}])
    if (options.method === 'PUT') {
      writes++
      assert.ok(url.endsWith('/repos/alice/ai-handbook-progress/contents/progress.json'))
      const req = JSON.parse(options.body)
      assert.equal(req.branch,'main')
      assert.equal(req.sha,undefined)
      remote = parseStore(Buffer.from(req.content,'base64').toString('utf8'))
      return Response.json({content:{sha:nextSha}},{status:201})
    }
    return remote ? Response.json({type:'file',name:'progress.json',encoding:'base64',sha:nextSha,size:150,content:Buffer.from(serializeStore(remote)).toString('base64')}) : new Response('',{status:404})
  }
  try {
    const {connection,snapshot}=await connectRepository(token,'ai-handbook-progress')
    assert.deepEqual(snapshot.store,emptyStore())
    assert.equal(writes,0)
    const result=await saveRecord(connection,'RAG-07',initial,changed)
    assert.deepEqual(result.store,store({'RAG-07':changed}))
    assert.equal(writes,1)
    assert.deepEqual((await refreshRepository(connection)).store,result.store)
  } finally { globalThis.fetch=original }
})
test('保存保留其他教程的远端更新、使用 SHA、拒绝同 ID 并发覆盖', async () => {
  const original=globalThis.fetch
  let remote=store({'FE-10':other}),writes=0
  globalThis.fetch=async (url,opts)=>{
    if(url.endsWith('/user')) return Response.json({login:'alice',id:2})
    if(url.endsWith('/repos/alice/ai-handbook-progress'))return Response.json(repo)
    if(opts.method==='PUT'){
      const req=JSON.parse(opts.body)
      assert.equal(req.sha,sha)
      remote=parseStore(Buffer.from(req.content,'base64').toString('utf8'))
      writes++
      return Response.json({content:{sha:nextSha}})
    }
    return Response.json({type:'file',name:'progress.json',encoding:'base64',sha,size:200,content:Buffer.from(serializeStore(remote)).toString('base64')})
  }
  try {
    const {connection}=await connectRepository(token,'ai-handbook-progress')
    const saved=await saveRecord(connection,'RAG-07',initial,changed)
    assert.deepEqual(saved.store.documents,{'FE-10':other,'RAG-07':changed})
    await assert.rejects(()=>saveRecord(connection,'RAG-07',initial,other),/其他设备/)
    const merged=await importRecords(connection,saved.store,store({'RAG-07':other,'DB-08':other}),'keep')
    assert.equal(merged.skipped,1)
    assert.deepEqual(merged.snapshot.store.documents,{'FE-10':other,'RAG-07':changed,'DB-08':other})
    assert.equal(writes,2)
  }finally{globalThis.fetch=original}
})
test('拒绝公共仓库、其他用户仓库、未初始化仓库及写入前可见性变化',async()=>{
  const original=globalThis.fetch
  let current={...repo,private:false,visibility:'public'},rootOK=true,writes=0,repoReads=0,flip=false
  globalThis.fetch=async(url,opts)=>{
    if(url.endsWith('/user'))return Response.json({login:'alice',id:2})
    if(url.endsWith('/repos/alice/ai-handbook-progress')){
      repoReads++
      return Response.json(flip&&repoReads>=2?{...repo,private:false,visibility:'public'}:current)
    }
    if(opts.method==='PUT'){writes++;throw Error('unexpected write')}
    if(url.endsWith('/contents/?ref=main'))return rootOK?Response.json([{name:'README.md'}]):new Response('',{status:404})
    return new Response('',{status:404})
  }
  try {
    await assert.rejects(()=>connectRepository(token,'ai-fullstack-handbook'),/公共知识库/)
    await assert.rejects(()=>connectRepository(token,'ai-handbook-progress'),/Private/)
    current={...repo,owner:{id:3,login:'bob'}}
    await assert.rejects(()=>connectRepository(token,'ai-handbook-progress'),/当前账号/)
    current=repo;rootOK=false
    await assert.rejects(()=>connectRepository(token,'ai-handbook-progress'),/初始化/)
    rootOK=true
    const {connection}=await connectRepository(token,'ai-handbook-progress')
    flip=true;repoReads=0
    await assert.rejects(()=>saveRecord(connection,'RAG-07',initial,changed),/Private/)
    assert.equal(writes,0)
  }finally{globalThis.fetch=original}
})
test('目标仅自动记录打开日期时，智能合并保留日期并迁入已读状态与掌握程度', () => {
  const autoOpened = store({ 'RAG-07': { read_date: '2026-12-02', is_read: false, mastery: null } })
  const learned = store({ 'RAG-07': other })
  const res = mergeStores(autoOpened, learned, 'keep')
  assert.equal(res.merged, 1)
  assert.equal(res.skipped, 1)
  assert.deepEqual(res.store.documents['RAG-07'], { read_date: '2026-12-02', is_read: true, mastery: '了解' })
})

test('连接配置本地持久化读写校验与清除', () => {
  const m = new Map()
  const storage = {
    getItem: k => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: k => m.delete(k),
  }
  assert.equal(loadSavedConnection(storage), null)
  saveSavedConnection(storage, { repo: ' ai-handbook-progress ', token: ' ' + token + ' ' })
  assert.equal(m.has(SYNC_CONFIG_KEY), true)
  assert.deepEqual(loadSavedConnection(storage), { repo: 'ai-handbook-progress', token })
  assert.throws(() => saveSavedConnection(storage, { repo: 'ai-fullstack-handbook', token }), /公共知识库/)
  assert.throws(() => saveSavedConnection(storage, { repo: 'ai-handbook-progress', token: 'bad_token' }), /令牌/)
  m.set(SYNC_CONFIG_KEY, 'not-json')
  assert.equal(loadSavedConnection(storage), null)
  clearSavedConnection(storage)
  assert.equal(m.has(SYNC_CONFIG_KEY), false)
})

test('connectAndSync 自动双向智能合并本地与远端记录，无变更时不重复提交', async () => {
  const original = globalThis.fetch
  let remote = null
  let writes = 0
  globalThis.fetch = async (url, opts) => {
    if (url.endsWith('/user')) return Response.json({ login: 'alice', id: 2 })
    if (url.endsWith('/repos/alice/ai-handbook-progress')) return Response.json(repo)
    if (url.endsWith('/contents/?ref=main')) return Response.json([{ name: 'README.md' }])
    if (opts?.method === 'PUT') {
      writes++
      const req = JSON.parse(opts.body)
      remote = parseStore(Buffer.from(req.content, 'base64').toString('utf8'))
      return Response.json({ content: { sha: nextSha } }, { status: 201 })
    }
    return remote
      ? Response.json({ type: 'file', name: 'progress.json', encoding: 'base64', sha: nextSha, size: 200, content: Buffer.from(serializeStore(remote)).toString('base64') })
      : new Response('', { status: 404 })
  }
  try {
    // 1. 远端尚无 progress.json 时，连接后自动将本地记录创建到远端
    const localOnly = store({ 'RAG-07': changed })
    const first = await connectAndSync(token, 'ai-handbook-progress', localOnly)
    assert.equal(writes, 1)
    assert.equal(first.merged.added, 1)
    assert.deepEqual(first.snapshot.store.documents, { 'RAG-07': changed })

    // 2. 再次连接时本地与远端一致，不产生多余提交
    const second = await connectAndSync(token, 'ai-handbook-progress', localOnly)
    assert.equal(writes, 1)
    assert.equal(second.merged.added, 0)
    assert.equal(second.merged.merged, 0)

    // 3. 远端有新记录而本地也有另一篇新记录时，自动双向无损合并（同 ID 冲突保留远端）
    remote = store({ 'RAG-07': changed, 'FE-10': other })
    const localWithConflictAndNew = store({ 'RAG-07': other, 'DB-08': changed })
    const third = await connectAndSync(token, 'ai-handbook-progress', localWithConflictAndNew)
    assert.equal(writes, 2)
    assert.equal(third.merged.added, 1)
    assert.equal(third.merged.skipped, 1)
    assert.deepEqual(third.snapshot.store.documents, {
      'RAG-07': changed,
      'FE-10': other,
      'DB-08': changed,
    })
  } finally {
    globalThis.fetch = original
  }
})
