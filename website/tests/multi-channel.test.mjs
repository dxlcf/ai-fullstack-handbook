import test from 'node:test'
import assert from 'node:assert/strict'
import { readDailyFrontMatter, readShareFrontMatter } from '../src/lib/metadata.ts'
import { docRoute, resolveDocLink, resolveImage } from '../src/lib/paths.ts'
import { emptyPersonal } from '../src/lib/personal.ts'
import { emptyStore, parseStore, personalOf, serializeStore, updatePersonalRecord } from '../src/lib/progress.ts'

test('share and daily YAML metadata parse structured fields and auto-extract highlights', () => {
  const share = readShareFrontMatter(
    `---
title: Skill 分享示例
date: 2026-12-20
category: Skill 分享
tags: [Agent Skill, Coding Agent, Agent Skill]
platforms: [Claude Code, Cursor]
repo: https://github.com/example/skill
featured: true
---

# Skill 分享示例

这是一段测试简介。
`,
    'shares/demo-skill.md',
  )
  assert.equal(share.id, 'SHARE-demo-skill')
  assert.equal(share.category, 'Skill 分享')
  assert.deepEqual(share.tags, ['Agent Skill', 'Coding Agent'])
  assert.equal(share.featured, true)
  assert.deepEqual(share.meta, {
    repo: 'https://github.com/example/skill',
    platforms: ['Claude Code', 'Cursor'],
  })

  const daily = readDailyFrontMatter(
    `---
date: 2026-12-23
issue: No. 042
tags: [Agent, MCP]
---

# 每日 AI 早报

- **核心动态一**：说明内容
- 核心动态二：[参考链接](https://example.com)
`,
    'daily/2026/2026-12-23.md',
  )
  assert.equal(daily.id, 'DAILY-2026-12-23')
  assert.equal(daily.issue, 'No. 042')
  assert.deepEqual(daily.highlights, ['核心动态一：说明内容', '核心动态二：参考链接'])
})

test('multi-channel routing, cross-channel relative links, and local asset resolution work cleanly', () => {
  assert.equal(docRoute('shares/demo-share.md'), '/shares/demo-share')
  assert.equal(docRoute('daily/2026/2026-12-23.md'), '/daily/2026/2026-12-23')

  const known = new Set([
    'docs/07-agent/08-mcp.md',
    'shares/demo-share.md',
    'daily/2026/2026-12-23.md',
  ])
  assert.deepEqual(resolveDocLink('../../docs/07-agent/08-mcp.md', 'daily/2026/2026-12-23.md', known), {
    kind: 'route',
    url: '/doc/07-agent/08-mcp.md',
  })
  assert.deepEqual(resolveDocLink('../../shares/demo-share.md', 'daily/2026/2026-12-23.md', known), {
    kind: 'route',
    url: '/shares/demo-share',
  })
  assert.equal(
    resolveImage('./assets/demo/chart.svg', 'shares/demo-share.md', '/'),
    '/shares/assets/demo/chart.svg',
  )
  assert.equal(
    resolveImage('./assets/brief.png', 'daily/2026/2026-12-23.md', '/'),
    '/daily/2026/assets/brief.png',
  )
  assert.equal(resolveImage('../secret.png', 'shares/demo-share.md', '/'), undefined)
})

test('personal knowledge store accepts SHARE-* and DAILY-* IDs without affecting handbook progress', () => {
  let store = emptyStore()
  store = updatePersonalRecord(store, 'SHARE-demo-share', emptyPersonal(), {
    favorite: true,
    favorite_at: '2026-12-23T08:00:00.000Z',
  })
  store = updatePersonalRecord(store, 'DAILY-2026-12-23', emptyPersonal(), {
    last_read: '2026-12-23T09:00:00.000Z',
    resume: { heading: 'today', percent: 45 },
  })
  const parsed = parseStore(serializeStore(store))
  assert.equal(Object.keys(parsed.documents).length, 0)
  assert.equal(personalOf(parsed, 'SHARE-demo-share').favorite, true)
  assert.equal(personalOf(parsed, 'DAILY-2026-12-23').resume?.percent, 45)
  assert.throws(() => parseStore('{"schema_version":2,"documents":{},"personal":{"invalid_id":{}}}'), /非法教程/)
})
