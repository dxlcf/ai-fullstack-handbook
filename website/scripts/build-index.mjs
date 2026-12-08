import { readFile, writeFile, readdir, mkdir, cp, rm, stat } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_PROGRESS, readDocId, readProgress, sameProgress, splitFrontMatter } from '../src/lib/metadata.ts'
import { DOC_PATH, DOC_ALIASES, canonicalDocPath } from '../src/lib/paths.ts'

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(site, '..')
const readme = await readFile(resolve(root, 'README.md'), 'utf8')
const modules = new Map()
for (const match of readme.matchAll(/\|\s*\[([^\]]+)\]\(docs\/([^/)]+)\/\)\s*\|/g)) modules.set(match[2], match[1])
const rows = new Map()
for (const match of readme.matchAll(/^\|\s*([A-Z]+-\d+)\s*\|\s*\[([^\]]+)\]\((docs\/[^)]+\.md)\)\s*\|\s*(P[012])\s*\|\s*(.*?)\s*\|\s*$/gm)) {
  if (rows.has(match[3])) throw new Error('README 重复路径: ' + match[3])
  rows.set(match[3], { displayId: match[1], title: match[2], priority: match[4], summary: match[5] })
}
const order = new Map([...rows.keys()].map((path, index) => [path, index]))
const documents = [], search = {}, ids = new Set(), displayIds = new Set()
for (const dir of (await readdir(resolve(root, 'docs'), { withFileTypes: true })).filter(d => d.isDirectory()).sort((a,b) => a.name.localeCompare(b.name))) {
  for (const item of (await readdir(resolve(root, 'docs', dir.name), { withFileTypes: true })).filter(d => d.isFile()).sort((a,b) => a.name.localeCompare(b.name))) {
    const path = 'docs/' + dir.name + '/' + item.name
    if (!DOC_PATH.test(path)) continue
    if (canonicalDocPath(path) !== path) throw new Error('旧路径不应保留重复正式教程: ' + path)
    const row = rows.get(path)
    if (!row) throw new Error('正式教程未加入 README 索引: ' + path)
    const source = await readFile(resolve(root, path), 'utf8')
    const id = readDocId(source, row.displayId)
    if (['PY-03', 'DB-01', 'DB-02', 'DB-05', 'DB-06', 'DB-07'].includes(id)) throw new Error('已退役的稳定 ID 不得用于新教程: ' + path)
    if (ids.has(id)) throw new Error('重复稳定教程 ID: ' + id)
    if (displayIds.has(row.displayId)) throw new Error('重复展示编号: ' + row.displayId)
    if (!path.split('/').at(-1).startsWith(row.displayId.split('-').at(-1) + '-')) throw new Error('展示编号与文件名不一致: ' + path)
    ids.add(id)
    displayIds.add(row.displayId)
    const { body } = splitFrontMatter(source)
    if (splitFrontMatter(source).yaml === null) throw new Error('正式教程缺少 YAML 元数据: ' + path)
    if (!sameProgress(readProgress(source), DEFAULT_PROGRESS)) throw new Error('公共教程包含实际学习数据，请先迁移旧记录并将三个字段恢复默认值: ' + path)
    documents.push({ ...row, id, path, module: modules.get(dir.name) ?? dir.name, progress: { ...DEFAULT_PROGRESS } })
    search[path] = body.toLowerCase()
    rows.delete(path)
  }
}
if (rows.size || !documents.length) throw new Error('README 指向不存在的教程: ' + [...rows.keys()].join(', '))
for (const [alias, target] of Object.entries(DOC_ALIASES)) {
  if (alias === target || canonicalDocPath(target) !== target || !documents.some(document => document.path === target)) throw new Error('教程兼容入口指向不存在的正式教程: ' + alias)
}
documents.sort((a, b) => order.get(a.path) - order.get(b.path))
// Validate actual relative document/image targets before publishing; aliases must not
// mask broken GitHub Markdown links. Inspect original case-sensitive file paths.
const byPath = new Map(documents.map(doc => [doc.path, doc]))
for (const doc of documents) {
  const { body } = splitFrontMatter(await readFile(resolve(root, doc.path), 'utf8'))
  for (const match of body.matchAll(/\]\((<?)([^\s)>]+)(>?)/g)) {
    const href = match[2]
    if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(href)) continue
    if (!/\.(?:md|svg|png|jpe?g|gif|webp|avif)$/i.test(href.split(/[?#]/)[0])) continue
    const url = new URL(href, 'https://handbook.invalid/' + doc.path)
    const path = decodeURIComponent(url.pathname.slice(1))
    if (!/^docs\//.test(path) || !/\.(?:md|svg|png|jpe?g|gif|webp|avif)$/i.test(path)) continue
    if (canonicalDocPath(path) !== path) throw new Error('正文仍引用旧教程路径: ' + doc.path + ' -> ' + href)
    if (/\.md$/i.test(path) && !byPath.has(path)) throw new Error('正文链接目标不存在: ' + doc.path + ' -> ' + href)
    if (!(await stat(resolve(root, path)).catch(() => null))?.isFile()) throw new Error('正文资源不存在: ' + doc.path + ' -> ' + href)
  }
}
const publicDir = resolve(site, 'public')
await mkdir(publicDir, { recursive: true })
await rm(resolve(publicDir, 'docs'), { recursive: true, force: true })
await cp(resolve(root, 'docs'), resolve(publicDir, 'docs'), { recursive: true })
await writeFile(resolve(publicDir, 'catalog.json'), JSON.stringify({ documents }))
await writeFile(resolve(publicDir, 'search.json'), JSON.stringify(search))
console.log('已生成 ' + documents.length + ' 篇教程索引，保留原始文档及全部资源。')
