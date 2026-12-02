import { emptyPersonal, samePersonal, validatePersonal, type Personal } from './personal.ts'
import { DEFAULT_PROGRESS, MASTERY, sameProgress, validDate, type Progress } from './metadata.ts'

export const LOCAL_KEY = 'ai-handbook-progress-v2'
export const MAX_BYTES = 512 * 1024
export const DOC_ID = /^[A-Z]+-\d+$/
export type ProgressStore = { schema_version: 1 | 2; documents: Record<string, Progress>; personal?: Record<string, Personal> }
export type MergePolicy = 'keep' | 'overwrite'
export const emptyStore = (): ProgressStore => ({ schema_version: 1, documents: {} })
function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
export function validateProgress(value: unknown): Progress {
  if (!object(value) || !Object.hasOwn(value, 'read_date') || !Object.hasOwn(value, 'is_read') || !Object.hasOwn(value, 'mastery') ||
      (value.read_date !== null && !validDate(value.read_date)) || typeof value.is_read !== 'boolean' ||
      (value.mastery !== null && !MASTERY.includes(value.mastery as Progress['mastery'] & string))) {
    throw new Error('学习记录包含无效日期、阅读状态或掌握程度')
  }
  return { read_date: value.read_date as Progress['read_date'], is_read: value.is_read, mastery: value.mastery as Progress['mastery'] }
}
export function parseStore(text: string): ProgressStore {
  if (new TextEncoder().encode(text).byteLength > MAX_BYTES) throw new Error('学习记录超过 512 KiB 上限')
  let data: unknown
  try { data = JSON.parse(text) } catch { throw new Error('学习记录不是合法 JSON') }
  if (!object(data) || (data.schema_version !== 1 && data.schema_version !== 2) || !object(data.documents) || (data.schema_version === 2 && !object(data.personal)) || (data.schema_version === 1 && Object.hasOwn(data, 'personal'))) throw new Error('不支持的学习记录格式（需要 schema_version: 1 或 2）')
  const result = emptyStore()
  for (const [id, value] of Object.entries(data.documents)) {
    if (!DOC_ID.test(id)) throw new Error('存在非法教程 ID')
    result.documents[id] = validateProgress(value)
  }
  if (data.schema_version === 2 && object(data.personal)) {
    result.schema_version = 2
    result.personal = {}
    for (const [id, value] of Object.entries(data.personal)) {
      if (!DOC_ID.test(id)) throw new Error('存在非法教程 ID')
      result.personal[id] = validatePersonal(value)
    }
  }
  return result
}
export function serializeStore(store: ProgressStore) {
  const text = JSON.stringify(store, null, 2) + '\n'
  // Validate writes as well as reads.
  parseStore(text)
  return text
}
export function progressOf(store: ProgressStore, id: string): Progress {
  return Object.hasOwn(store.documents, id) ? store.documents[id] : { ...DEFAULT_PROGRESS }
}
export function updateRecord(store: ProgressStore, id: string, baseline: Progress, next: Progress): ProgressStore {
  if (!DOC_ID.test(id)) throw new Error('非法教程 ID')
  if (!sameProgress(progressOf(store, id), baseline)) throw new Error('该教程的学习记录已在其他设备或标签页更新，请刷新同步后重试')
  return { ...store, documents: { ...store.documents, [id]: validateProgress(next) } }
}
export function personalOf(store: ProgressStore, id: string): Personal {
  return store.personal && Object.hasOwn(store.personal, id) ? store.personal[id] : emptyPersonal()
}
export function updatePersonalRecord(store: ProgressStore, id: string, baseline: Personal, patch: Partial<Personal>): ProgressStore {
  if (!DOC_ID.test(id)) throw new Error('非法教程 ID')
  const current = personalOf(store, id)
  for (const key of Object.keys(patch) as (keyof Personal)[]) {
    if (!Object.hasOwn(current, key) || JSON.stringify(current[key]) !== JSON.stringify(baseline[key])) throw new Error('该个人记录已在其他设备或标签页更新，请刷新同步后重试')
  }
  const next = validatePersonal({ ...current, ...patch })
  if (samePersonal(current, next)) return store
  return { ...store, schema_version: 2, personal: { ...store.personal, [id]: next } }
}
export function mergeStores(current: ProgressStore, incoming: ProgressStore, policy: MergePolicy) {
  const documents = { ...current.documents }
  let added = 0, overwritten = 0, skipped = 0
  for (const [id, value] of Object.entries(incoming.documents)) {
    if (!Object.hasOwn(documents, id)) { documents[id] = value; added++ }
    else if (!sameProgress(documents[id], value)) {
      if (policy === 'overwrite') { documents[id] = value; overwritten++ }
      else skipped++
    }
  }
  const personal = { ...current.personal }
  for (const [id, value] of Object.entries(incoming.personal ?? {})) {
    if (!Object.hasOwn(personal, id)) { personal[id] = value; added++ }
    else if (!samePersonal(personal[id], value)) {
      if (policy === 'overwrite') { personal[id] = value; overwritten++ }
      else skipped++
    }
  }
  const store: ProgressStore = current.schema_version === 2 || incoming.schema_version === 2
    ? { schema_version: 2, documents, personal } : { schema_version: 1, documents }
  return { store, added, overwritten, skipped }
}
export function assertImportBaseline(latest: ProgressStore, baseline: ProgressStore, incoming: ProgressStore, policy: MergePolicy) {
  if (policy !== 'overwrite') return
  for (const id of Object.keys(incoming.documents)) {
    if (Object.hasOwn(latest.documents, id) !== Object.hasOwn(baseline.documents, id) ||
        !sameProgress(progressOf(latest, id), progressOf(baseline, id))) {
      throw new Error('导入涉及的记录已在其他设备或标签页更新，请刷新后再导入')
    }
  }
  for (const id of Object.keys(incoming.personal ?? {})) {
    if (Object.hasOwn(latest.personal ?? {}, id) !== Object.hasOwn(baseline.personal ?? {}, id) ||
        !samePersonal(personalOf(latest, id), personalOf(baseline, id))) {
      throw new Error('导入涉及的个人记录已在其他设备或标签页更新，请刷新后再导入')
    }
  }
}
export function loadLocal(storage: Pick<Storage, 'getItem'>): ProgressStore {
  const raw = storage.getItem(LOCAL_KEY)
  return raw === null ? emptyStore() : parseStore(raw)
}
export function persistLocal(storage: Pick<Storage, 'setItem'>, store: ProgressStore) {
  storage.setItem(LOCAL_KEY, serializeStore(store))
}
