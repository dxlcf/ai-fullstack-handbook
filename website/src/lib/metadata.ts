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

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of value) {
    const s = asString(item)
    if (s && !seen.has(s)) {
      seen.add(s)
      result.push(s)
    }
  }
  return result
}

function firstHeading(body: string): string {
  const m = /^\s*#\s+(.+?)\s*$/m.exec(body)
  return m ? m[1].trim() : ''
}

function firstParagraph(body: string): string {
  const cleaned = body
    .replace(/^\s*#[^\r\n]*\r?\n/, '')
    .replace(/```[\s\S]*?```/g, '')
    .trim()
  for (const block of cleaned.split(/\r?\n\s*\r?\n/)) {
    const line = block.trim()
    if (!line || /^[#>*\-|!]/.test(line)) continue
    return line.replace(/\s+/g, ' ').slice(0, 180)
  }
  return ''
}

function extractHighlights(body: string): string[] {
  const items: string[] = []
  for (const line of body.split(/\r?\n/)) {
    const m = /^\s*[-*]\s+(.+?)\s*$/.exec(line)
    if (m) {
      const text = m[1].replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim()
      if (text) items.push(text)
      if (items.length >= 5) break
    } else if (items.length > 0 && line.trim() !== '') {
      break
    }
  }
  return items
}

export function readShareFrontMatter(source: string, path: string) {
  const { yaml, body } = splitFrontMatter(source)
  if (yaml === null) throw new Error('日常分享文档缺少 YAML 元数据: ' + path)
  const raw = (yamlDocument(yaml).toJS() ?? {}) as Record<string, unknown>
  const slug = path.replace(/^shares\//, '').replace(/\.md$/, '')
  const id = asString(raw.doc_id) || 'SHARE-' + slug
  if (!/^(?:SHARE|TOPIC)-[A-Za-z0-9][A-Za-z0-9-]{1,78}$/.test(id)) throw new Error('非法日常分享 doc_id: ' + id)
  const title = asString(raw.title) || firstHeading(body)
  if (!title) throw new Error('日常分享缺少标题: ' + path)
  const date = asString(raw.date)
  if (!validDate(date)) throw new Error('日常分享缺少有效的 date (YYYY-MM-DD): ' + path)
  const updated = asString(raw.updated) || undefined
  if (updated && !validDate(updated)) throw new Error('日常分享 updated 不是有效日期: ' + path)
  const category = asString(raw.category) || '日常分享'
  const tags = asStringList(raw.tags)
  const summary = asString(raw.summary) || firstParagraph(body)
  const featured = raw.featured === true
  const repo = asString(raw.repo) || undefined
  if (repo && !/^https?:\/\//i.test(repo)) throw new Error('日常分享 repo 必须是 http(s) 链接: ' + path)
  const platforms = asStringList(raw.platforms)
  const scope = asString(raw.scope) || undefined
  const version = asString(raw.version) || undefined
  const author = asString(raw.author) || undefined
  const meta =
    repo || platforms.length || scope || version || author
      ? {
          ...(repo ? { repo } : {}),
          ...(platforms.length ? { platforms } : {}),
          ...(scope ? { scope } : {}),
          ...(version ? { version } : {}),
          ...(author ? { author } : {}),
        }
      : undefined
  return {
    id,
    title,
    date,
    ...(updated ? { updated } : {}),
    category,
    tags,
    summary,
    featured,
    ...(meta ? { meta } : {}),
    body,
  }
}

export function readDailyFrontMatter(source: string, path: string) {
  const { yaml, body } = splitFrontMatter(source)
  if (yaml === null) throw new Error('AI 早报缺少 YAML 元数据: ' + path)
  const raw = (yamlDocument(yaml).toJS() ?? {}) as Record<string, unknown>
  const fileMatch = /(\d{4}-\d{2}-\d{2})\.md$/.exec(path)
  const date = asString(raw.date) || (fileMatch ? fileMatch[1] : '')
  if (!validDate(date)) throw new Error('AI 早报缺少有效的 date (YYYY-MM-DD): ' + path)
  const id = asString(raw.doc_id) || 'DAILY-' + date
  if (!/^DAILY-[A-Za-z0-9][A-Za-z0-9-]{1,78}$/.test(id)) throw new Error('非法早报 doc_id: ' + id)
  const title = asString(raw.title) || firstHeading(body) || `AI 早报 · ${date}`
  const issue = asString(raw.issue) || undefined
  const tags = asStringList(raw.tags)
  const highlights = asStringList(raw.highlights)
  const finalHighlights = highlights.length ? highlights : extractHighlights(body)
  const summary = asString(raw.summary) || finalHighlights[0] || firstParagraph(body)
  return {
    id,
    title,
    date,
    ...(issue ? { issue } : {}),
    tags,
    summary,
    highlights: finalHighlights,
    body,
  }
}
