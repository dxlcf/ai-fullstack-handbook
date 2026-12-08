import { isMap, parseDocument } from 'yaml'

export const MASTERY = ['了解', '熟悉', '精通'] as const
export type Mastery = typeof MASTERY[number]
export type Progress = { read_date: string | null; is_read: boolean; mastery: Mastery | null }
export const DEFAULT_PROGRESS: Progress = { read_date: null, is_read: false, mastery: null }

export function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}
export function today(): string {
  const d = new Date()
  return [String(d.getFullYear()).padStart(4, '0'), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}
export function splitFrontMatter(source: string) {
  const open = /^(\uFEFF?)---[ \t]*(\r?\n)/.exec(source)
  if (!open) return { bom: source.startsWith('\uFEFF') ? '\uFEFF' : '', eol: source.includes('\r\n') ? '\r\n' : '\n', yaml: null as string | null, body: source.replace(/^\uFEFF/, '') }
  const remaining = source.slice(open[0].length)
  const end = /^---[ \t]*(?:\r?\n|$)/m.exec(remaining)
  if (!end) throw new Error('文档头部 YAML 缺少结束分隔符')
  return { bom: open[1], eol: open[2], yaml: remaining.slice(0, end.index), body: remaining.slice(end.index + end[0].length) }
}
function yamlDocument(source: string | null) {
  const doc = parseDocument(source ?? '{}', { uniqueKeys: true, strict: true })
  if (doc.errors.length || !isMap(doc.contents)) throw new Error('文档头部必须是合法且无重复键的 YAML 对象')
  return doc
}
// doc_id is a permanent storage key; the README number is only a display code.
export function readDocId(source: string, fallback: string): string {
  const { yaml } = splitFrontMatter(source)
  const value = yamlDocument(yaml).get('doc_id')
  const id = value === undefined ? fallback : value
  if (typeof id !== 'string' || !/^[A-Z]+-\d+$/.test(id)) throw new Error('非法稳定教程 ID')
  return id
}
export function readProgress(source: string): Progress {
  const { yaml } = splitFrontMatter(source)
  if (yaml === null) return { ...DEFAULT_PROGRESS }
  const d = yamlDocument(yaml)
  const date = d.get('read_date'), read = d.get('is_read'), mastery = d.get('mastery')
  if (date != null && !validDate(date)) throw new Error('read_date 必须是有效的 YYYY-MM-DD 日期或 null')
  if (read != null && typeof read !== 'boolean') throw new Error('is_read 必须是布尔值')
  if (mastery != null && !MASTERY.includes(mastery as Mastery)) throw new Error('mastery 必须是了解、熟悉、精通或 null')
  return { read_date: date == null ? null : date as string, is_read: read === true, mastery: mastery == null ? null : mastery as Mastery }
}
export function sameProgress(a: Progress, b: Progress) {
  return a.read_date === b.read_date && a.is_read === b.is_read && a.mastery === b.mastery
}
export function writeProgress(source: string, value: Progress): string {
  if (value.read_date !== null && !validDate(value.read_date)) throw new Error('请选择有效日期')
  if (typeof value.is_read !== 'boolean' || (value.mastery !== null && !MASTERY.includes(value.mastery))) throw new Error('学习记录不合法')
  const { yaml, body, eol, bom } = splitFrontMatter(source)
  const doc = yamlDocument(yaml)
  doc.set('read_date', value.read_date)
  doc.set('is_read', value.is_read)
  doc.set('mastery', value.mastery)
  const header = doc.toString({ lineWidth: 0 }).replace(/\n/g, eol)
  return bom + '---' + eol + header + '---' + eol + (yaml === null ? eol : '') + body
}
