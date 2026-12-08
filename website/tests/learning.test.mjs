import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_PROGRESS, readProgress, splitFrontMatter, writeProgress, validDate } from '../src/lib/metadata.ts'
import { docRoute, resolveDocLink, resolveImage, assertDocPath } from '../src/lib/paths.ts'
const path = 'docs/06-rag/07-advanced-rag.md'
const body = '\n# 高级 RAG\n\n正文和公式 $x^2$。\n'
const before = '---\nread_date: null\nis_read: false\nmastery: null\nother: keep # comment\n---\n' + body
const changed = { read_date: '2026-12-02', is_read: true, mastery: '熟悉' }
test('修改三个学习字段，原正文、其他属性和注释保留', () => {
  const after = writeProgress(before, changed)
  assert.deepEqual(readProgress(after), changed)
  assert.equal(splitFrontMatter(after).body, body)
  assert.match(after, /other: keep # comment/)
})
test('兼容旧文档、BOM 和 CRLF', () => {
  const source = '\uFEFF# 中文\r\n正文\r\n'
  const after = writeProgress(source, changed)
  assert.ok(after.startsWith('\uFEFF---\r\n'))
  assert.equal(splitFrontMatter(after).body, '\r\n# 中文\r\n正文\r\n')
  assert.deepEqual(readProgress(source), DEFAULT_PROGRESS)
})
test('拒绝无效日期、重复键与越界路径', () => {
  assert.equal(validDate('2025-02-29'), false)
  assert.equal(validDate('2024-02-29'), true)
  assert.throws(() => readProgress('---\nis_read: true\nis_read: false\n---\n'))
  assert.throws(() => assertDocPath('AGENTS.md'))
  assert.throws(() => assertDocPath('docs/06-rag/../README.md'))
})
test('内部链接与图片相对路径', () => {
  const next = 'docs/07-agent/01-agent-fundamentals.md'
  assert.deepEqual(resolveDocLink('../07-agent/01-agent-fundamentals.md#agent', path, new Set([next])), {kind:'route',url:docRoute(next)+'#agent'})
  assert.deepEqual(resolveDocLink('../08-agent/01-agent-fundamentals.md#agent', path, new Set([next])), {kind:'route',url:docRoute(next)+'#agent'})
  assert.equal(resolveImage('assets/07-advanced-rag/01.svg', path, '/ai-fullstack-handbook/'), '/ai-fullstack-handbook/docs/06-rag/assets/07-advanced-rag/01.svg')
  assert.equal(resolveImage('https://example.org/a.png', path, '/'), undefined)
  assert.equal(resolveDocLink('javascript:alert(1)', path, new Set()), null)
})
