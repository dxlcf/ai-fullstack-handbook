import { readFile, writeFile, readdir, mkdir, cp, rm } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_PROGRESS, readProgress, sameProgress, splitFrontMatter } from '../src/lib/metadata.ts'
import { DOC_PATH, DOC_ALIASES, canonicalDocPath } from '../src/lib/paths.ts'

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(site, '..')
const readme = await readFile(resolve(root, 'README.md'), 'utf8')
const modules = new Map()
for (const match of readme.matchAll(/\|\s*\[([^\]]+)\]\(docs\/([^/)]+)\/\)\s*\|/g)) modules.set(match[2], match[1])
const rows = new Map()
for (const match of readme.matchAll(/^\|\s*([A-Z]+-\d+)\s*\|\s*\[([^\]]+)\]\((docs\/[^)]+\.md)\)\s*\|\s*(P[012])\s*\|\s*(.*?)\s*\|\s*$/gm)) {
  if (rows.has(match[3])) throw new Error('README 重复路径: ' + match[3])
  rows.set(match[3], { id: match[1], title: match[2], priority: match[4], summary: match[5] })
}
const order = new Map([...rows.keys()].map((path, index) => [path, index]))
const documents = [], search = {}, ids = new Set()
for (const dir of (await readdir(resolve(root, 'docs'), { withFileTypes: true })).filter(d => d.isDirectory()).sort((a,b) => a.name.localeCompare(b.name))) {
  for (const item of (await readdir(resolve(root, 'docs', dir.name), { withFileTypes: true })).filter(d => d.isFile()).sort((a,b) => a.name.localeCompare(b.name))) {
    const path = 'docs/' + dir.name + '/' + item.name
    if (!DOC_PATH.test(path) || canonicalDocPath(path) !== path) continue
    const row = rows.get(path)
    if (!row) throw new Error('正式教程未加入 README 索引: ' + path)
    if (ids.has(row.id)) throw new Error('重复教程编号: ' + row.id)
    ids.add(row.id)
    const source = await readFile(resolve(root, path), 'utf8')
    const { body } = splitFrontMatter(source)
    if (splitFrontMatter(source).yaml === null) throw new Error('正式教程缺少 YAML 元数据: ' + path)
    if (!sameProgress(readProgress(source), DEFAULT_PROGRESS)) throw new Error('公共教程包含实际学习数据，请先迁移旧记录并将三个字段恢复默认值: ' + path)
    documents.push({ ...row, path, module: modules.get(dir.name) ?? dir.name, progress: { ...DEFAULT_PROGRESS } })
    search[path] = body.toLowerCase()
    rows.delete(path)
  }
}
if (rows.size || !documents.length) throw new Error('README 指向不存在的教程: ' + [...rows.keys()].join(', '))
for (const [alias, target] of Object.entries(DOC_ALIASES)) {
  await readFile(resolve(root, alias), 'utf8')
  if (!documents.some(document => document.path === target)) throw new Error('教程兼容入口指向不存在的正式教程: ' + alias)
}
documents.sort((a, b) => order.get(a.path) - order.get(b.path))
const publicDir = resolve(site, 'public')
await mkdir(publicDir, { recursive: true })
await rm(resolve(publicDir, 'docs'), { recursive: true, force: true })
await cp(resolve(root, 'docs'), resolve(publicDir, 'docs'), { recursive: true })
await writeFile(resolve(publicDir, 'catalog.json'), JSON.stringify({ documents }))
await writeFile(resolve(publicDir, 'search.json'), JSON.stringify(search))
console.log('已生成 ' + documents.length + ' 篇教程索引，保留原始文档及全部资源。')
