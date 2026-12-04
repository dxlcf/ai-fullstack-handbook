// Durable, account/repository/branch-scoped outbox. Each mutation has its own
// storage key so concurrent tabs cannot overwrite each other's queued edits.
import type { Connection, SavedConnection, Snapshot } from './github.ts'
import type { Progress } from './metadata.ts'
import { validatePersonal, type Personal, type Annotation } from './personal.ts'
import { DOC_ID, parseStore, personalOf, progressOf, serializeStore, validateProgress, type ProgressStore } from './progress.ts'

export const OUTBOX_PREFIX = 'ai-handbook-outbox-v1:'
export const CACHE_PREFIX = 'ai-handbook-confirmed-v1:'
type ScopedIdentity = Pick<Connection, 'userId' | 'repoId' | 'branch' | 'recoveryScope'>
export type QueueScope = ScopedIdentity | string
export function syncScope(c: ScopedIdentity) {
  return c.userId + ':' + c.repoId + ':' + encodeURIComponent(c.branch)
}
export async function recoveryQueueScope(saved: SavedConnection): Promise<QueueScope> {
  if (saved.identity) return saved.identity
  // Older configs have no verified identity yet. Isolate their journal by
  // the saved credentials, without storing the token in the journal.
  const credentials = new TextEncoder().encode(JSON.stringify([saved.repo, saved.token]))
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', credentials))
  return 'restore:' + Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')
}
const cacheKey = (c: Connection) => CACHE_PREFIX + syncScope(c)
const queuePrefix = (scope: QueueScope) => OUTBOX_PREFIX + (typeof scope === 'string' ? scope : syncScope(scope)) + ':'
type Field = keyof Progress | 'favorite' | 'note' | 'history' | 'review' | `annotation:${string}`
export type Change = { id: string; field: Field; before: unknown; after: unknown }
export type Mutation = { key: string; order: number; changes: Change[] }
const progressFields = ['read_date', 'is_read', 'mastery'] as const
const personalFields = ['favorite', 'note', 'history', 'review'] as const
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const groupKey = (c: Change) => c.id + ':' + c.field
const isProgress = (f: Field): f is keyof Progress => progressFields.some(x => x === f)
function isField(f: unknown): f is Field {
  return typeof f === 'string' && (progressFields.some(x => x === f) ||
    personalFields.some(x => x === f) || /^annotation:[A-Za-z0-9-]{1,80}$/.test(f))
}
function personalValue(p: Personal, field: Field): unknown {
  switch (field) {
    case 'favorite': return [p.favorite, p.favorite_at]
    case 'note': return p.note
    case 'history': return [p.last_read, p.resume]
    case 'review': return [p.review_due, p.review_stage]
    default: return p.annotations.find(a => a.id === field.slice(11)) ?? null
  }
}
function fieldValue(store: ProgressStore, c: Change): unknown {
  return isProgress(c.field) ? progressOf(store, c.id)[c.field] : personalValue(personalOf(store, c.id), c.field)
}
function apply(store: ProgressStore, c: Change): ProgressStore {
  if (equal(fieldValue(store, c), c.after)) return store
  if (isProgress(c.field)) {
    const next = validateProgress({ ...progressOf(store, c.id), [c.field]: c.after })
    return { ...store, documents: { ...store.documents, [c.id]: next } }
  }
  const p = personalOf(store, c.id)
  let patch: Partial<Personal>
  switch (c.field) {
    case 'favorite': {
      const [favorite, favorite_at] = c.after as [boolean, string | null]
      patch = { favorite, favorite_at }; break
    }
    case 'note': patch = { note: c.after as string }; break
    case 'history': {
      const [last_read, resume] = c.after as [Personal['last_read'], Personal['resume']]
      patch = { last_read, resume }; break
    }
    case 'review': {
      const [review_due, review_stage] = c.after as [Personal['review_due'], number]
      patch = { review_due, review_stage }; break
    }
    default: {
      const id = c.field.slice(11)
      const item = c.after as Annotation | null
      if (item !== null && item.id !== id) throw new Error('待同步标注 ID 不匹配')
      const found = p.annotations.some(a => a.id === id)
      patch = { annotations: item === null ? p.annotations.filter(a => a.id !== id) :
        found ? p.annotations.map(a => a.id === id ? item : a) : [...p.annotations, item] }
    }
  }
  const next = validatePersonal({ ...p, ...patch })
  return { ...store, personal: { ...store.personal, [c.id]: next } }
}
export function progressChanges(id: string, baseline: Progress, value: Progress): Change[] {
  if (!DOC_ID.test(id)) throw new Error('非法教程 ID')
  const next = validateProgress(value)
  return progressFields.filter(field => !equal(baseline[field], next[field]))
    .map(field => ({ id, field, before: baseline[field], after: next[field] }))
}
export function personalChanges(id: string, baseline: Personal, patch: Partial<Personal>): Change[] {
  if (!DOC_ID.test(id)) throw new Error('非法教程 ID')
  const next = validatePersonal({ ...baseline, ...patch })
  const fields: Field[] = [...personalFields,
    ...Array.from(new Set([...baseline.annotations, ...next.annotations].map(a => a.id)),
      (id): Field => `annotation:${id}`)]
  return fields.map(field => ({ id, field, before: personalValue(baseline, field), after: personalValue(next, field) }))
    .filter(c => !equal(c.before, c.after))
}
type Group = Change & { broken: boolean; checkpoints: unknown[] }
function groups(entries: Mutation[]) {
  const result = new Map<string, Group>()
  for (const entry of entries) for (const change of entry.changes) {
    const key = groupKey(change)
    const previous = result.get(key)
    if (!previous) result.set(key, { ...change, broken: false, checkpoints: [] })
    else {
      // A continuous local edit chain collapses into one three-way change.
      // Divergent edits from simultaneous tabs must not be silently discarded.
      if (!equal(previous.after, change.before) && !equal(previous.after, change.after)) previous.broken = true
      previous.checkpoints.push(previous.after)
      previous.after = change.after
    }
  }
  return result
}
export function optimisticView(base: ProgressStore, entries: Mutation[]) {
  let store = base
  for (const c of groups(entries).values()) {
    if (!equal(c.before, c.after) || c.broken || c.checkpoints.some(v => equal(fieldValue(store, c), v))) store = apply(store, c)
  }
  return store
}
export function planSync(remote: ProgressStore, entries: Mutation[]) {
  let store = remote
  const settled = new Set<string>()
  const conflicts = new Set<string>()
  for (const [key, c] of groups(entries)) {
    const current = fieldValue(store, c)
    if (c.broken) { conflicts.add(key); continue }
    if (equal(current, c.after)) { settled.add(key); continue }
    if (equal(current, c.before) || c.checkpoints.some(value => equal(current, value))) {
      store = apply(store, c); settled.add(key); continue
    }
    if (equal(c.before, c.after)) { settled.add(key); continue }
    // Reading history is generated automatically. Keep the newer read and
    // position, but never interpret a deletion as a routine reading update.
    if (c.field === 'history' && Array.isArray(current) && Array.isArray(c.before) && Array.isArray(c.after) &&
        typeof current[0] === 'string' && typeof c.after[0] === 'string' &&
        (c.before[0] === null || (typeof c.before[0] === 'string' && c.after[0] >= c.before[0] && current[0] >= c.before[0])) &&
        !(c.before[1] !== null && (c.after[1] === null || current[1] === null)) &&
        current[0] !== c.after[0]) {
      if (c.after[0] > current[0]) store = apply(store, c)
      settled.add(key); continue
    }
    conflicts.add(key)
  }
  return { store, settled, conflicts }
}
export function readQueue(storage: Storage, scope: QueueScope): Mutation[] {
  const prefixes = [queuePrefix(scope)]
  if (typeof scope !== 'string' && scope.recoveryScope) prefixes.push(queuePrefix(scope.recoveryScope))
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i))
    .filter((key): key is string => key !== null && prefixes.some(prefix => key.startsWith(prefix)))
  const result: Mutation[] = []
  for (const key of keys) {
    const raw = storage.getItem(key)
    if (raw === null) continue
    const data = JSON.parse(raw) as Mutation
    if (!data || data.key !== key || !Number.isSafeInteger(data.order) || !Array.isArray(data.changes) || !data.changes.length ||
      data.changes.some(x => !x || typeof x.id !== 'string' || !DOC_ID.test(x.id) || !isField(x.field) || !Object.hasOwn(x, 'before') || !Object.hasOwn(x, 'after'))) {
      throw new Error('本地待同步记录格式异常，原数据未被覆盖')
    }
    result.push(data)
  }
  return result.sort((a, b) => a.order - b.order || a.key.localeCompare(b.key))
}
export function enqueueMutation(storage: Storage, scope: QueueScope, base: ProgressStore, changes: Change[]) {
  const entries = readQueue(storage, scope)
  if (!changes.length) return entries
  const current = optimisticView(base, entries)
  const key = queuePrefix(scope) + crypto.randomUUID()
  const entry: Mutation = { key, order: Math.max(Date.now(), (entries.at(-1)?.order ?? 0) + 1), changes }
  const next = planSync(current, [entry])
  if (next.conflicts.size) throw new Error('此内容已在其他标签页修改，请核对最新内容后重试')
  // Validate the complete optimistic store before accepting the edit.
  const view = optimisticView(base, [...entries, entry])
  assertStoreSize(view)
  storage.setItem(key, JSON.stringify(entry))
  return [...entries, entry]
}
export function assertStoreSize(store: ProgressStore) {
  if (new TextEncoder().encode(serializeStore(store)).length > 512 * 1024)
    throw new Error('学习记录超过 512 KiB 上限，请先导出备份并整理记录；原数据未被覆盖')
}
export function acknowledge(storage: Storage, entries: Mutation[], settled: Set<string>) {
  for (const entry of entries) {
    const remaining = entry.changes.filter(c => !settled.has(groupKey(c)))
    if (remaining.length === entry.changes.length) continue
    // Only the captured entries are acknowledged; edits queued during a PUT stay queued.
    if (remaining.length) storage.setItem(entry.key, JSON.stringify({ ...entry, changes: remaining }))
    else storage.removeItem(entry.key)
  }
}
export function readConfirmed(storage: Storage, c: Connection): Snapshot | null {
  const raw = storage.getItem(cacheKey(c))
  if (raw === null) return null
  const data = JSON.parse(raw) as Snapshot
  if (!data || (data.sha !== null && (typeof data.sha !== 'string' || !/^[a-f0-9]{40,64}$/i.test(data.sha))))
    throw new Error('本地云端快照异常，原数据未被覆盖')
  return { sha: data.sha, store: parseStore(JSON.stringify(data.store)) }
}
export function persistConfirmed(storage: Storage, c: Connection, snapshot: Snapshot) {
  storage.setItem(cacheKey(c), JSON.stringify(snapshot))
}
export function clearConfirmed(storage: Storage, c: Connection) {
  storage.removeItem(cacheKey(c))
}
