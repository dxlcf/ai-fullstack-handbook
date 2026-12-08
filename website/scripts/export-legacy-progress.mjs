// Read a historical commit without checking it out or modifying the working tree.
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_PROGRESS, readDocId, readProgress, sameProgress } from '../src/lib/metadata.ts'
import { emptyStore, serializeStore } from '../src/lib/progress.ts'
import { DOC_PATH } from '../src/lib/paths.ts'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const ref = process.argv[2]
if (!ref || process.argv.length !== 3 || !/^[a-f0-9]{7,64}$/i.test(ref)) throw new Error('请提供旧版 Git 提交 SHA')
const sha = execFileSync('git', ['rev-parse', '--verify', ref + '^{commit}'], { cwd: root, encoding: 'utf8' }).trim()
const show = path => execFileSync('git', ['show', sha + ':' + path], { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
const source = show('README.md')
const store = emptyStore()
const ids = new Set()
for (const match of source.matchAll(/^\|\s*([A-Z]+-\d+)\s*\|\s*\[([^\]]+)\]\((docs\/[^)]+\.md)\)\s*\|\s*(P[012])\s*\|\s*(.*?)\s*\|\s*$/gm)) {
  const path = match[3], document = show(path)
  const id = readDocId(document, match[1])
  if (!DOC_PATH.test(path) || ids.has(id)) throw new Error('历史索引存在非法路径或重复 ID')
  ids.add(id)
  const value = readProgress(document)
  if (!sameProgress(value, DEFAULT_PROGRESS)) store.documents[id] = value
}
if (!ids.size) throw new Error('未找到历史教程索引')
process.stdout.write(serializeStore(store))
