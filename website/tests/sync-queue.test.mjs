import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyStore, personalOf, progressOf, updatePersonalRecord, updateRecord } from '../src/lib/progress.ts'
import { emptyPersonal } from '../src/lib/personal.ts'
import { acknowledge, enqueueMutation, optimisticView, personalChanges, planSync, progressChanges,
  persistConfirmed, readConfirmed, readQueue, recoveryQueueScope, OUTBOX_PREFIX } from '../src/lib/syncQueue.ts'
import { loadSavedConnection, refreshRepository, saveSavedConnection, writeSnapshot } from '../src/lib/github.ts'

class MemoryStorage {
  data = new Map()
  get length() { return this.data.size }
  key(i) { return [...this.data.keys()][i] ?? null }
  getItem(k) { return this.data.get(k) ?? null }
  setItem(k,v) { this.data.set(k, String(v)) }
  removeItem(k) { this.data.delete(k) }
}
const c = { token:'github_pat_test_only', login:'reader', userId:7, repo:'ai-handbook-progress', repoId:19, branch:'main' }
const id = 'DB-04'
const sha = 'a'.repeat(40)
const date = '2026-12-03T00:00:00.000Z'
const annotation = (id, note) => ({ id, anchor: { quote: id, prefix:'', suffix:'', start:0 },
  color:'yellow', note, created_at:date })
function patch(store, patch) {
  return updatePersonalRecord(store, id, personalOf(store,id),patch)
}
function enqueue(storage, base, patchValue) {
  const view = optimisticView(base,readQueue(storage,c))
  return enqueueMutation(storage,c,base,personalChanges(id,personalOf(view,id),patchValue))
}

test('offline queue persists across reload, is scoped, and never includes token', () => {
  const storage = new MemoryStorage(), base = emptyStore()
  persistConfirmed(storage,c,{store:base,sha})
  enqueue(storage,base,{note:'离线笔记'})
  const restored = readConfirmed(storage,c)
  assert.deepEqual(restored,{store:base,sha})
  assert.equal(personalOf(optimisticView(restored.store,readQueue(storage,c)),id).note,'离线笔记')
  assert.equal(readQueue(storage,{...c,repoId:20}).length,0)
  assert.equal(readConfirmed(storage,{...c,branch:'other'}),null)
  assert.ok([...storage.data.values()].every(v=>!v.includes(c.token)))
})

test('an old connection keeps offline edits isolated until its repository is verified', async () => {
  const storage = new MemoryStorage()
  const saved = { repo: c.repo, token: c.token }
  const base = patch(emptyStore(), { note: '旧笔记' })
  saveSavedConnection(storage, saved)
  const scope = await recoveryQueueScope(loadSavedConnection(storage))
  enqueueMutation(storage, scope, base, personalChanges(id, personalOf(base, id), { note: '' }))
  assert.equal(await recoveryQueueScope(loadSavedConnection(storage)), scope)
  assert.equal(readQueue(storage, await recoveryQueueScope({ ...saved, token: 'github_pat_other' })).length, 0)
  assert.equal(readQueue(storage, c).length, 0)
  assert.ok(readQueue(storage, scope).every(entry => !JSON.stringify(entry).includes(c.token)))

  saveSavedConnection(storage, {
    ...saved,
    identity: { login: c.login, userId: c.userId, repoId: c.repoId, branch: c.branch, recoveryScope: scope },
  })
  const verified = { ...saved, ...loadSavedConnection(storage).identity }
  const entries = readQueue(storage, verified)
  const plan = planSync(base, entries)
  assert.equal(entries.length, 1)
  assert.equal(plan.conflicts.size, 0)
  assert.equal(personalOf(plan.store, id).note, '')
  acknowledge(storage, entries, plan.settled)
  assert.equal(readQueue(storage, scope).length, 0)
})

test('continuous edits collapse into one final value, including interrupted acknowledgement', () => {
  const storage = new MemoryStorage(), base = emptyStore()
  enqueue(storage,base,{note:'first'})
  enqueue(storage,base,{note:'second'})
  const entries = readQueue(storage,c)
  const intermediate = patch(base,{note:'first'})
  const plan = planSync(intermediate,entries)
  assert.equal(plan.conflicts.size,0)
  assert.equal(personalOf(plan.store,id).note,'second')
  assert.equal(plan.settled.size,1)
  const confirmed = planSync(plan.store,entries)
  assert.equal(confirmed.store,plan.store)
  assert.equal(confirmed.conflicts.size,0)
  acknowledge(storage,entries,confirmed.settled)
  assert.equal(readQueue(storage,c).length,0)
})

test('cancelled edits do not overwrite unrelated remote changes, but replay a partially written chain', () => {
  const storage = new MemoryStorage(), base = emptyStore()
  enqueue(storage,base,{note:'first'})
  enqueue(storage,base,{note:''})
  const entries = readQueue(storage,c)
  const remote = patch(base,{note:'other device'})
  assert.equal(planSync(remote,entries).store,remote)
  const intermediate = patch(base,{note:'first'})
  assert.equal(personalOf(planSync(intermediate,entries).store,id).note,'')
  assert.equal(personalOf(optimisticView(intermediate,entries),id).note,'')
})

test('different selected passages merge by annotation ID; unrelated remote fields are preserved', () => {
  const storage = new MemoryStorage(), base = emptyStore()
  const a = annotation('a','local'), b = annotation('b','remote')
  enqueue(storage,base,{annotations:[a]})
  const remote = patch(base,{annotations:[b],note:'remote note'})
  const plan = planSync(remote,readQueue(storage,c))
  assert.equal(plan.conflicts.size,0)
  const p = personalOf(plan.store,id)
  assert.deepEqual(p.annotations,[b,a])
  assert.equal(p.note,'remote note')
})

test('concurrent edits to one note remain pending without blocking independent fields', () => {
  const storage = new MemoryStorage(), base = patch(emptyStore(),{note:'original'})
  enqueue(storage,base,{note:'local edited',favorite:true,favorite_at:date})
  const remote = patch(base,{note:'remote edited'})
  const entries = readQueue(storage,c)
  const plan = planSync(remote,entries)
  assert.equal(plan.conflicts.size,1)
  assert.equal(personalOf(plan.store,id).note,'remote edited')
  assert.equal(personalOf(plan.store,id).favorite,true)
  persistConfirmed(storage,c,{store:plan.store,sha})
  acknowledge(storage,entries,plan.settled)
  const left = readQueue(storage,c)
  assert.equal(left.length,1)
  assert.equal(left[0].changes.length,1)
  assert.equal(personalOf(optimisticView(plan.store,left),id).note,'local edited')
})

test('annotation deletion remains a deletion and remote edit of the same annotation conflicts', () => {
  const a = annotation('a','old'), b = annotation('b','new')
  const base = patch(emptyStore(),{annotations:[a]})
  const storage = new MemoryStorage()
  enqueue(storage,base,{annotations:[]})
  const entries = readQueue(storage,c)
  const remote = patch(base,{annotations:[a,b]})
  assert.deepEqual(personalOf(planSync(remote,entries).store,id).annotations,[b])
  const edited = patch(base,{annotations:[{...a,note:'remote edited'},b]})
  const conflict = planSync(edited,entries)
  assert.equal(conflict.conflicts.size,1)
  assert.equal(conflict.store,edited)
  assert.deepEqual(personalOf(optimisticView(edited,entries),id).annotations,[b])
})

test('new operations during a request are not acknowledged with the old batch', () => {
  const storage = new MemoryStorage(), base = emptyStore()
  enqueue(storage,base,{note:'first'})
  const captured = readQueue(storage,c)
  const plan = planSync(base,captured)
  enqueue(storage,base,{note:'second'})
  persistConfirmed(storage,c,{store:plan.store,sha})
  acknowledge(storage,captured,plan.settled)
  assert.equal(readQueue(storage,c).length,1)
  assert.equal(personalOf(planSync(plan.store,readQueue(storage,c)).store,id).note,'second')
})

test('learning progress changes merge independent fields without reintroducing stale values', () => {
  const storage = new MemoryStorage(), base = emptyStore()
  const original = progressOf(base,id)
  enqueueMutation(storage,c,base,progressChanges(id,original,{...original,mastery:'熟悉'}))
  const remote = updateRecord(base,id,original,{...original,is_read:true,read_date:'2026-12-03'})
  const plan = planSync(remote,readQueue(storage,c))
  assert.equal(plan.conflicts.size,0)
  assert.deepEqual(progressOf(plan.store,id),{is_read:true,read_date:'2026-12-03',mastery:'熟悉'})
})

test('automatically recorded history prefers the newer read time but does not override deliberate deletion', () => {
  const base = patch(emptyStore(),{last_read:date,resume:{heading:'one',percent:10}})
  const storage = new MemoryStorage()
  enqueue(storage,base,{last_read:'2026-12-03T00:01:00.000Z',resume:{heading:'two',percent:20}})
  const entries = readQueue(storage,c)
  const remote = patch(base,{last_read:'2026-12-03T00:02:00.000Z',resume:{heading:'three',percent:30}})
  assert.equal(planSync(remote,entries).store,remote)
  const deleted = patch(base,{last_read:null,resume:null})
  assert.equal(planSync(deleted,entries).conflicts.size,1)
})

test('stale local edit of another tab is rejected and does not discard the first mutation', () => {
  const storage = new MemoryStorage(), base = emptyStore()
  enqueue(storage,base,{note:'first'})
  assert.throws(()=>enqueueMutation(storage,c,base,personalChanges(id,emptyPersonal(),{note:'stale'})),/其他标签页/)
  assert.equal(readQueue(storage,c).length,1)
})

test('storage quota or corrupt journal fails closed; queued data is not removed', () => {
  const storage = new MemoryStorage(), base = emptyStore()
  const setItem = storage.setItem.bind(storage)
  storage.setItem = () => { throw new Error('quota') }
  assert.throws(()=>enqueue(storage,base,{note:'cannot save'}),/quota/)
  assert.equal(readQueue(storage,c).length,0)
  storage.setItem = setItem
  enqueue(storage,base,{note:'keep me'})
  const key = [...storage.data.keys()].find(k=>k.startsWith(OUTBOX_PREFIX))
  storage.setItem(key,'invalid json')
  assert.throws(()=>readQueue(storage,c))
  assert.equal(storage.getItem(key),'invalid json')
})

test('batched remote sync retains privacy checks and makes only one PUT for multiple edits', async () => {
  const storage = new MemoryStorage(), base = emptyStore()
  enqueue(storage,base,{note:'note'})
  enqueue(storage,base,{annotations:[annotation('a','clip')]})
  const original = globalThis.fetch, calls = []
  globalThis.fetch = async (url,opts) => {
    calls.push({url,opts})
    if (opts.method === 'PUT') {
      const body = JSON.parse(opts.body)
      assert.equal(body.sha,sha)
      const store = JSON.parse(Buffer.from(body.content,'base64').toString('utf8'))
      assert.equal(personalOf(store,id).note,'note')
      assert.equal(personalOf(store,id).annotations.length,1)
      return {ok:true,json:async()=>({content:{sha:'b'.repeat(40)}})}
    }
    if (url.includes('/contents/progress.json')) return {ok:true,json:async()=>({type:'file',name:'progress.json',encoding:'base64',
      sha,size:100,content:Buffer.from(JSON.stringify(base)).toString('base64')})}
    return {ok:true,json:async()=>({id:c.repoId,private:true,visibility:'private',name:c.repo,
      owner:{id:c.userId,login:c.login},default_branch:c.branch,permissions:{push:true}})}
  }
  try {
    const latest = await refreshRepository(c)
    const entries = readQueue(storage,c), plan = planSync(latest.store,entries)
    const snapshot = await writeSnapshot(c,latest,plan.store)
    assert.equal(calls.length,4)
    assert.equal(calls.filter(x=>x.opts.method==='PUT').length,1)
    persistConfirmed(storage,c,snapshot)
    acknowledge(storage,entries,plan.settled)
    assert.equal(readQueue(storage,c).length,0)
    assert.equal(readConfirmed(storage,c).sha,'b'.repeat(40))
  } finally { globalThis.fetch=original }
})
