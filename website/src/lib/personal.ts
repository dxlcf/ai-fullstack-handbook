// Personal records are independent of the public Markdown and of learning progress.
import { validDate } from './metadata.ts'
export const COLORS = ['yellow', 'green', 'blue', 'pink', 'underline'] as const
export type Color = typeof COLORS[number]
export type Anchor = { quote: string; prefix: string; suffix: string; start: number }
export type Annotation = {
  id: string
  anchor: Anchor
  color: Color
  note: string
  tags?: string[]
  created_at: string
  updated_at?: string
}
export type Personal = {
  favorite: boolean
  favorite_at: string | null
  note: string
  tags: string[]
  annotations: Annotation[]
  last_read: string | null
  resume: { heading: string; percent: number } | null
  review_due: string | null
  review_stage: number
}
export const emptyPersonal = (): Personal => ({
  favorite: false, favorite_at: null, note: '', tags: [], annotations: [],
  last_read: null, resume: null, review_due: null, review_stage: 0,
})
export function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
function str(value: unknown, max: number, nonempty = false): value is string {
  return typeof value === 'string' && value.length <= max && (!nonempty || !!value.trim())
}
function timestamp(value: unknown): value is string | null {
  if (value === null) return true
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString() === value
}
function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}
export function validateAnchor(value: unknown): Anchor {
  if (!object(value) || !str(value.quote, 2000, true) || !str(value.prefix, 48) || !str(value.suffix, 48) || !integer(value.start, 0, 10_000_000)) throw new Error('高亮定位信息无效')
  return { quote: value.quote, prefix: value.prefix, suffix: value.suffix, start: value.start }
}
export function validatePersonal(value: unknown): Personal {
  if (!object(value) || typeof value.favorite !== 'boolean' || !timestamp(value.favorite_at) ||
      (!value.favorite && value.favorite_at !== null) || (value.favorite && value.favorite_at === null) ||
      !str(value.note, 32000) || !Array.isArray(value.tags) || value.tags.length > 30 ||
      !value.tags.every(t => str(t, 40, true) && t.trim() === t) || new Set(value.tags).size !== value.tags.length ||
      !Array.isArray(value.annotations) || value.annotations.length > 300 || !timestamp(value.last_read) ||
      (value.review_due !== null && !validDate(value.review_due)) || !integer(value.review_stage, 0, 5)) {
    throw new Error('个人知识记录无效（收藏、笔记、标签、标注或复习字段）')
  }
  let resume: Personal['resume'] = null
  if (value.resume !== null) {
    if (!object(value.resume) || !str(value.resume.heading, 500) || !integer(value.resume.percent, 0, 100)) throw new Error('阅读位置无效')
    resume = { heading: value.resume.heading, percent: value.resume.percent }
  }
  const ids = new Set<string>()
  const annotations = value.annotations.map((a: unknown): Annotation => {
    if (!object(a) || !str(a.id, 80, true) || !/^[A-Za-z0-9-]+$/.test(a.id) || ids.has(a.id) ||
        !COLORS.includes(a.color as Color) || !str(a.note, 4000) || !timestamp(a.created_at) || a.created_at === null) {
      throw new Error('个人标注记录无效')
    }
    if (a.tags !== undefined) {
      if (!Array.isArray(a.tags) || a.tags.length > 20 ||
          !a.tags.every(t => str(t, 40, true) && t.trim() === t) || new Set(a.tags).size !== a.tags.length) {
        throw new Error('个人标注标签无效')
      }
    }
    if (a.updated_at !== undefined && (!timestamp(a.updated_at) || a.updated_at === null)) {
      throw new Error('个人标注更新时间无效')
    }
    ids.add(a.id)
    const item: Annotation = {
      id: a.id,
      anchor: validateAnchor(a.anchor),
      color: a.color as Color,
      note: a.note,
      created_at: a.created_at,
    }
    if (a.tags && a.tags.length > 0) item.tags = [...a.tags] as string[]
    if (typeof a.updated_at === 'string') item.updated_at = a.updated_at
    return item
  })
  return {
    favorite: value.favorite, favorite_at: value.favorite_at, note: value.note, tags: [...value.tags] as string[],
    annotations, last_read: value.last_read, resume, review_due: value.review_due as string | null, review_stage: value.review_stage,
  }
}
export function samePersonal(a: Personal, b: Personal) { return JSON.stringify(a) === JSON.stringify(b) }
export function makeAnchor(text: string, start: number, end: number): Anchor {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > text.length || end <= start) throw new Error('请选择有效正文')
  return validateAnchor({ quote: text.slice(start, end), prefix: text.slice(Math.max(0, start - 48), start), suffix: text.slice(end, end + 48), start })
}
// Never attach to a different repeated quote just because its old offset still exists.
// Require exact context and a unique match, otherwise keep an orphaned annotation.
export function resolveAnchor(text: string, anchor: Anchor): number | null {
  let found: number | null = null
  let i = text.indexOf(anchor.quote)
  while (i >= 0) {
    const end = i + anchor.quote.length
    if (text.slice(Math.max(0, i - anchor.prefix.length), i) === anchor.prefix &&
        text.slice(end, end + anchor.suffix.length) === anchor.suffix &&
        (anchor.prefix !== '' || i === 0) && (anchor.suffix !== '' || end === text.length)) {
      if (found !== null) return null
      found = i
    }
    i = text.indexOf(anchor.quote, i + 1)
  }
  return found
}
export function nextReview(current: Personal, understood: boolean, now = new Date()): Pick<Personal,'review_due'|'review_stage'> {
  const stage = understood ? Math.min(5, current.review_stage + 1) : 0
  const days = [1, 3, 7, 14, 30, 60][stage]
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  const date = [String(d.getFullYear()).padStart(4,'0'), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
  return { review_due: date, review_stage: stage }
}

/** Collect all unique personal tags on a record (excerpt tags + legacy doc tags). */
export function recordTags(record: Personal): string[] {
  const set = new Set<string>(record.tags)
  for (const a of record.annotations) {
    for (const t of a.tags ?? []) set.add(t)
  }
  return Array.from(set)
}
