import { emptyPersonal, samePersonal, validatePersonal, type Personal } from './personal.ts'
import { DEFAULT_PROGRESS, MASTERY, sameProgress, validDate, type Progress } from './metadata.ts'

export const LOCAL_KEY = 'ai-handbook-progress-v2'
export const DOC_ID = /^(?:[A-Z]+-\d+|(?:SHARE|TOPIC|DAILY)-[A-Za-z0-9][A-Za-z0-9-]{1,78})$/
export type ProgressStore = { schema_version: 2; documents: Record<string, Progress>; personal: Record<string, Personal> }
export type MergePolicy = 'keep' | 'overwrite'
export const emptyStore = (): ProgressStore => ({ schema_version: 2, documents: {}, personal: {} })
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
  let data: unknown
  try { data = JSON.parse(text) } catch { throw new Error('学习记录不是合法 JSON') }
  if (!object(data) || (data.schema_version !== 1 && data.schema_version !== 2) || !object(data.documents) ||
      (data.schema_version === 2 && !object(data.personal)) || (data.schema_version === 1 && Object.hasOwn(data, 'personal'))) {
    throw new Error('不支持的学习记录格式')
  }
  const result = emptyStore()
  for (const [id, value] of Object.entries(data.documents)) {
    if (!DOC_ID.test(id)) throw new Error('存在非法教程 ID')
    result.documents[id] = validateProgress(value)
  }
  if (data.schema_version === 2 && object(data.personal)) {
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
  if (!sameProgress(progressOf(store, id), baseline)) throw new Error('该教程的学习记录已在其他设备或标签页更新，请重试')
  return { ...store, documents: { ...store.documents, [id]: validateProgress(next) } }
}
export function personalOf(store: ProgressStore, id: string): Personal {
  return store.personal && Object.hasOwn(store.personal, id) ? store.personal[id] : emptyPersonal()
}
export function updatePersonalRecord(store: ProgressStore, id: string, baseline: Personal, patch: Partial<Personal>): ProgressStore {
  if (!DOC_ID.test(id)) throw new Error('非法教程 ID')
  const current = personalOf(store, id)
  for (const key of Object.keys(patch) as (keyof Personal)[]) {
    if (!Object.hasOwn(current, key) || JSON.stringify(current[key]) !== JSON.stringify(baseline[key])) throw new Error('该个人记录已在其他设备或标签页更新，请重试')
  }
  const next = validatePersonal({ ...current, ...patch })
  if (samePersonal(current, next)) return store
  return { ...store, schema_version: 2, personal: { ...store.personal, [id]: next } }
}
export function mergeProgress(cur: Progress, inc: Progress): { value: Progress; conflict: boolean } {
  const read_date = cur.read_date ?? inc.read_date
  const is_read = cur.is_read || inc.is_read
  const mastery = cur.mastery ?? inc.mastery
  const conflict =
    (cur.read_date !== null && inc.read_date !== null && cur.read_date !== inc.read_date) ||
    (cur.mastery !== null && inc.mastery !== null && cur.mastery !== inc.mastery)
  return { value: { read_date, is_read, mastery }, conflict }
}

export function mergePersonal(cur: Personal, inc: Personal): { value: Personal; conflict: boolean } {
  let conflict = false
  const favorite = cur.favorite || inc.favorite
  const favorite_at = cur.favorite ? cur.favorite_at : inc.favorite_at

  let note = cur.note
  if (!cur.note.trim() && inc.note.trim()) note = inc.note
  else if (cur.note.trim() && inc.note.trim() && cur.note !== inc.note) conflict = true

  const annotations = cur.annotations.map(a => ({ ...a }))
  const byId = new Map<string, number>()
  const byAnchor = new Map<string, number>()
  annotations.forEach((a, idx) => {
    byId.set(a.id, idx)
    byAnchor.set(JSON.stringify(a.anchor), idx)
  })
  for (const item of inc.annotations) {
    const anchorKey = JSON.stringify(item.anchor)
    const idx = byId.get(item.id) ?? byAnchor.get(anchorKey)
    if (idx !== undefined) {
      const existing = annotations[idx]
      if (JSON.stringify(existing) === JSON.stringify(item)) continue
      if (!existing.note.trim() && item.note.trim()) {
        annotations[idx] = { ...existing, note: item.note, ...(item.updated_at ? { updated_at: item.updated_at } : {}) }
      } else if (existing.note.trim() && item.note.trim() && existing.note !== item.note) {
        conflict = true
      }
      continue
    }
    if (annotations.length >= 300) throw new Error('合并后单篇教程标注超过 300 条上限，无法无损合并')
    byId.set(item.id, annotations.length)
    byAnchor.set(anchorKey, annotations.length)
    annotations.push(item)
  }

  let last_read = cur.last_read
  let resume = cur.resume
  if (!cur.last_read && inc.last_read) {
    last_read = inc.last_read
    resume = inc.resume ?? cur.resume
  } else if (cur.last_read && inc.last_read) {
    if (inc.last_read > cur.last_read) {
      last_read = inc.last_read
      resume = inc.resume ?? cur.resume
    } else {
      resume = cur.resume ?? inc.resume
    }
  } else if (!cur.resume && inc.resume) {
    resume = inc.resume
  }

  let review_due = cur.review_due
  let review_stage = cur.review_stage
  const curHasReview = cur.review_due !== null || cur.review_stage > 0
  const incHasReview = inc.review_due !== null || inc.review_stage > 0
  if (!curHasReview && incHasReview) {
    review_due = inc.review_due
    review_stage = inc.review_stage
  } else if (curHasReview && incHasReview && (cur.review_due !== inc.review_due || cur.review_stage !== inc.review_stage)) {
    conflict = true
  }

  const value = validatePersonal({
    favorite,
    favorite_at,
    note,
    annotations,
    last_read,
    resume,
    review_due,
    review_stage,
  })
  return { value, conflict }
}

// Copy only collection fields from the retired PY-03 record. Never remap the
// source key, overwrite destination conflicts, or inherit reading/review state.
export function mergeRetiredCollection(current: Personal, retired: Personal) {
  const { value, conflict } = mergePersonal(current, {
    ...emptyPersonal(),
    favorite: retired.favorite,
    favorite_at: retired.favorite_at,
    note: retired.note,
    annotations: retired.annotations,
  })
  return { patch: { favorite: value.favorite, favorite_at: value.favorite_at, note: value.note, annotations: value.annotations }, conflict }
}

export function mergeStores(current: ProgressStore, incoming: ProgressStore, policy: MergePolicy) {
  const documents = { ...current.documents }
  let added = 0, merged = 0, overwritten = 0, skipped = 0
  for (const [id, value] of Object.entries(incoming.documents)) {
    if (!Object.hasOwn(documents, id)) { documents[id] = value; added++ }
    else if (!sameProgress(documents[id], value)) {
      if (policy === 'overwrite') { documents[id] = value; overwritten++ }
      else {
        const next = mergeProgress(documents[id], value)
        if (!sameProgress(documents[id], next.value)) {
          documents[id] = next.value
          merged++
        }
        if (next.conflict) skipped++
      }
    }
  }
  const personal = { ...current.personal }
  for (const [id, value] of Object.entries(incoming.personal ?? {})) {
    if (!Object.hasOwn(personal, id)) { personal[id] = value; added++ }
    else if (!samePersonal(personal[id], value)) {
      if (policy === 'overwrite') { personal[id] = value; overwritten++ }
      else {
        const next = mergePersonal(personal[id], value)
        if (!samePersonal(personal[id], next.value)) {
          personal[id] = next.value
          merged++
        }
        if (next.conflict) skipped++
      }
    }
  }
  const store: ProgressStore = { schema_version: 2, documents, personal }
  return { store, added, merged, overwritten, skipped }
}

export type StoreSummary = {
  progressDocs: number
  readDocs: number
  masteredDocs: number
  clips: number
  docFavorites: number
  favorites: number
  notes: number
  historyDocs: number
  hasData: boolean
}

export function summarizeStore(store: ProgressStore): StoreSummary {
  const docs = Object.values(store.documents)
  const personals = Object.values(store.personal)
  let readDocs = 0, masteredDocs = 0, clips = 0, docFavorites = 0, notes = 0, historyDocs = 0
  for (const d of docs) {
    if (d.is_read) readDocs++
    if (d.mastery !== null) masteredDocs++
  }
  for (const p of personals) {
    if (p.favorite) docFavorites++
    clips += p.annotations.length
    for (const a of p.annotations) {
      if (a.note.trim()) notes++
    }
    if (p.note.trim()) notes++
    if (p.last_read) historyDocs++
  }
  return {
    progressDocs: docs.length,
    readDocs,
    masteredDocs,
    clips,
    docFavorites,
    favorites: clips + docFavorites,
    notes,
    historyDocs,
    hasData: docs.length > 0 || personals.length > 0,
  }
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
