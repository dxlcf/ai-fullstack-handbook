import { expect, test, type Page } from '@playwright/test'
import { emptyPersonal } from '../../src/lib/personal.ts'
import { LOCAL_KEY, type ProgressStore } from '../../src/lib/progress.ts'
import { OUTBOX_PREFIX } from '../../src/lib/syncQueue.ts'
import type { Progress } from '../../src/lib/metadata.ts'

const id = 'DB-04'
const path = 'docs/99-test/01-sync.md'
const routePath = '#/doc/99-test/01-sync.md'
const title = '同步交互回归测试'
const passages = [
  '第一段：客户端直接上传文件，服务端负责生成授权凭证。',
  '第二段：不同的文字收藏应当能够连续完成，不需要等待远端。',
  '第三段：笔记内容和其他学习记录一起异步保存。',
]
const progress: Progress = { read_date: null, is_read: false, mastery: null }
const connection = { repo: 'ai-handbook-progress', token: 'github_pat_browser_test',
  identity: { login: 'reader', userId: 7, repoId: 19, branch: 'main' } }
const configKey = 'ai-handbook-github-sync-v1'
const cacheKey = 'ai-handbook-confirmed-v1:7:19:main'
const scopedOutboxPrefix = OUTBOX_PREFIX + '7:19:main:'
function deferred() {
  let release!: () => void
  const promise = new Promise<void>(resolve => { release = resolve })
  return { promise, release }
}

async function mockSync(page: Page, {
  holdInitialRead = false,
  holdFirstWrite = false,
  legacy,
}: {
  holdInitialRead?: boolean
  holdFirstWrite?: boolean
  legacy?: { local: ProgressStore; remote: ProgressStore }
} = {}) {
  const userRead = deferred()
  const initialRead = deferred()
  const firstWrite = deferred()
  let userReads = 0, reads = 0, writes = 0, sha = 'a'.repeat(40)
  let holdNextRead = false
  let extraRead: ReturnType<typeof deferred> | null = null
  const repositoryPath = `/repos/${connection.identity.login}/${connection.repo}`
  let remote: ProgressStore = legacy?.remote ?? { schema_version: 2, documents: { [id]: { ...progress } }, personal: {} }
  await page.addInitScript(({ connection, configKey, cacheKey, localKey, localMirror, initial, sha }) => {
    if (localStorage.getItem(configKey)) return
    if (localMirror) {
      localStorage.setItem(configKey, JSON.stringify({ repo: connection.repo, token: connection.token }))
      localStorage.setItem(localKey, JSON.stringify(localMirror))
    } else {
      localStorage.setItem(configKey, JSON.stringify(connection))
      localStorage.setItem(cacheKey, JSON.stringify({ store: initial, sha }))
    }
  }, { connection, configKey, cacheKey, localKey: LOCAL_KEY, localMirror: legacy?.local, initial: remote, sha })
  await page.route('**/catalog.json', r => r.fulfill({ json: { documents: [{
    id, title, path, module: '99. 回归测试', priority: 'P0', summary: '', progress,
  }] } }))
  await page.route('**/docs/99-test/01-sync.md', r => r.fulfill({
    contentType: 'text/plain; charset=utf-8',
    body: '---\nread_date: null\nis_read: false\nmastery: null\n---\n# ' + title +
      '\n\n## 示例正文\n\n' + passages.join('\n\n') + '\n',
  }))
  await page.route('https://api.github.com/**', async r => {
    const req = r.request()
    const method = req.method()
    const pathname = new URL(req.url()).pathname
    const headers = { 'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, PUT, OPTIONS',
      'access-control-allow-headers': 'authorization, content-type, accept, x-github-api-version' }
    if (method === 'OPTIONS') { await r.fulfill({ status: 204, headers }); return }
    if (pathname === '/user' && method === 'GET') {
      userReads++
      if (legacy) await userRead.promise
      await r.fulfill({ headers, json: { login: connection.identity.login, id: connection.identity.userId } })
      return
    }
    if (pathname === repositoryPath + '/contents/progress.json') {
      if (method === 'PUT') {
        writes++
        const body = req.postDataJSON()
        if (writes === 1 && holdFirstWrite) await firstWrite.promise
        if (body.sha !== sha) {
          await r.fulfill({ status: 409, headers, json: { message: 'stale SHA' } }); return
        }
        remote = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'))
        sha = writes.toString(16).padStart(40, '0')
        await r.fulfill({ headers, json: { content: { sha } } })
        return
      }
      reads++
      if (holdInitialRead) await initialRead.promise
      if (holdNextRead) {
        holdNextRead = false
        extraRead = deferred()
        await extraRead.promise
      }
      const content = Buffer.from(JSON.stringify(remote)).toString('base64')
      await r.fulfill({ headers, json: { type: 'file', name: 'progress.json',
        encoding: 'base64', content, sha, size: content.length } })
      return
    }
    if (pathname === repositoryPath && method === 'GET') {
      const { login, userId, repoId, branch } = connection.identity
      await r.fulfill({ headers, json: { id: repoId, private: true, visibility: 'private',
        name: connection.repo, owner: { login, id: userId },
        default_branch: branch, permissions: { push: true } } })
      return
    }
    await r.fulfill({ status: 404, headers, json: { message: 'unexpected test request' } })
  })
  return {
    releaseUser: userRead.release, releaseRead: initialRead.release, releaseWrite: firstWrite.release,
    userReads: () => userReads,
    reads: () => reads, writes: () => writes, remote: () => remote,
    holdRefresh: () => { holdNextRead = true },
    refreshBlocked: () => !!extraRead,
    releaseRefresh: () => extraRead?.release(),
  }
}

function readButton(page: Page, label: string) {
  return page.getByRole('group', { name: '阅读状态' }).getByRole('button', { name: label, exact: true })
}
function masteryButton(page: Page, label: string) {
  return page.getByRole('group', { name: '掌握程度' }).getByRole('button', { name: label, exact: true })
}
function outboxSize(page: Page, prefix = OUTBOX_PREFIX) {
  return page.evaluate(prefix => Object.keys(localStorage).filter(key => key.startsWith(prefix)).length, prefix)
}
async function selectPassage(page: Page, quote: string) {
  const paragraph = page.locator('article.markdown p').filter({ hasText: quote })
  await paragraph.scrollIntoViewIfNeeded()
  const { start, end } = await paragraph.evaluate(el => {
    const node = el.firstChild!
    const length = node.textContent!.length
    const range = document.createRange()
    range.setStart(node, 0)
    range.setEnd(node, 1)
    const first = range.getBoundingClientRect()
    range.setStart(node, length - 1)
    range.setEnd(node, length)
    const last = range.getBoundingClientRect()
    return {
      start: { x: first.left + first.width / 4, y: first.top + first.height / 2 },
      end: { x: last.right - last.width / 4, y: last.top + last.height / 2 },
    }
  })
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(end.x, end.y, { steps: 12 })
  await page.mouse.up()
  await expect.poll(() => page.evaluate(() => window.getSelection()?.toString())).toBe(quote)
  const bar = page.getByRole('region', { name: '选中文字操作' })
  await expect(bar).toBeVisible()
  return bar
}

test('已读、掌握程度、连续收藏及笔记在慢速 GET 和 PUT 期间仍可操作', async ({ page }) => {
  const cloud = await mockSync(page, { holdInitialRead: true, holdFirstWrite: true })
  try {
    await page.goto('./' + routePath)
    await expect(page.locator('article.markdown')).toBeVisible()
    await expect.poll(cloud.reads).toBeGreaterThan(0)
    // GitHub's initial read is deliberately still blocked.
    await expect(readButton(page, '已读')).toBeEnabled()
    await readButton(page, '已读').click()
    await expect(readButton(page, '已读')).toHaveAttribute('aria-pressed', 'true')
    await expect(masteryButton(page, '熟悉')).toBeEnabled()
    await masteryButton(page, '熟悉').click()
    await expect(masteryButton(page, '熟悉')).toHaveAttribute('aria-pressed', 'true')
    expect(cloud.writes()).toBe(0)

    cloud.releaseRead()
    await expect.poll(cloud.writes).toBe(1)
    // First PUT is deliberately still blocked. Change another field and
    // create three clips while the network request cannot complete.
    await expect(page.locator('.learning-saving-pill')).toContainText('后台同步中')
    await expect(masteryButton(page, '精通')).toBeEnabled()
    await masteryButton(page, '精通').click()
    await expect(masteryButton(page, '精通')).toHaveAttribute('aria-pressed', 'true')
    for (const quote of passages.slice(0, 2)) {
      const bar = await selectPassage(page, quote)
      const button = bar.getByRole('button', { name: '收藏', exact: true })
      await expect(button).toBeEnabled()
      await button.click()
      await expect(bar).toBeHidden()
      await expect(readButton(page, '未读')).toBeEnabled()
    }
    const bar = await selectPassage(page, passages[2])
    const noteButton = bar.getByRole('button', { name: '记笔记', exact: true })
    await expect(noteButton).toBeEnabled()
    await noteButton.click()
    const composer = page.getByRole('dialog', { name: '收藏并记笔记' })
    await composer.getByRole('textbox', { name: '对应笔记' }).fill('慢速同步中写下的笔记')
    await composer.getByRole('button', { name: '保存收藏', exact: true }).click()
    await expect(composer).toBeHidden()
    expect(cloud.writes()).toBe(1)
    expect(cloud.remote().documents[id].is_read).toBe(false)
    await expect.poll(() => outboxSize(page, scopedOutboxPrefix)).toBeGreaterThanOrEqual(5)
    cloud.releaseWrite()

    await expect.poll(() => cloud.remote().personal[id]?.annotations.length ?? 0).toBe(3)
    expect(cloud.remote().documents[id].is_read).toBe(true)
    expect(cloud.remote().documents[id].mastery).toBe('精通')
    expect(cloud.remote().personal[id].annotations.map(a => a.anchor.quote)).toEqual(passages)
    expect(cloud.remote().personal[id].annotations[2].note).toBe('慢速同步中写下的笔记')
    await expect.poll(() => outboxSize(page, scopedOutboxPrefix)).toBe(0)
  } finally {
    cloud.releaseRead(); cloud.releaseWrite()
  }
})

test('旧连接无确认缓存时可连续编辑，刷新后仍同步明确修改', async ({ page }) => {
  const previouslyRead: Progress = { ...progress, is_read: true, mastery: '了解' }
  const otherId = 'DB-08'
  const otherProgress: Progress = { read_date: '2026-01-02', is_read: true, mastery: '精通' }
  const remoteNote = '原有的云端整篇笔记'
  const quotes = passages.slice(0, 2)
  const cloud = await mockSync(page, {
    holdInitialRead: true,
    holdFirstWrite: true,
    legacy: {
      local: { schema_version: 2, documents: { [id]: previouslyRead }, personal: {} },
      remote: {
        schema_version: 2,
        documents: { [id]: previouslyRead, [otherId]: otherProgress },
        personal: { [id]: { ...emptyPersonal(), note: remoteNote } },
      },
    },
  })
  try {
    await page.goto('./' + routePath)
    await expect(page.locator('article.markdown')).toBeVisible()
    await expect.poll(cloud.userReads).toBe(1)
    await expect(readButton(page, '已读')).toHaveAttribute('aria-pressed', 'true')
    const unread = readButton(page, '未读')
    await expect(unread, '旧连接等待 /user 响应时应允许将已读改为未读').toBeEnabled()
    await unread.click()
    await expect(unread).toHaveAttribute('aria-pressed', 'true')
    expect(cloud.reads()).toBe(0)

    cloud.releaseUser()
    await expect.poll(cloud.reads).toBe(1)
    await expect(unread).toHaveAttribute('aria-pressed', 'true')
    const mastery = masteryButton(page, '熟悉')
    await mastery.click()
    await expect(mastery).toHaveAttribute('aria-pressed', 'true')

    const clipsTab = page.getByRole('button', { name: /^收藏笔记/ })
    for (const [index, quote] of quotes.entries()) {
      const bar = await selectPassage(page, quote)
      await bar.getByRole('button', { name: '收藏', exact: true }).click()
      await expect(bar).toBeHidden()
      await expect(clipsTab.locator('.tab-badge')).toHaveText(String(index + 1))
    }
    await clipsTab.click()
    for (const quote of quotes) {
      await expect(page.locator('.personal-pane').getByText(quote, { exact: true })).toBeVisible()
    }
    expect(cloud.reads()).toBe(1)
    expect(cloud.writes()).toBe(0)
    await expect.poll(() => outboxSize(page)).toBeGreaterThan(0)

    await page.reload()
    await expect.poll(cloud.reads).toBe(2)
    await expect(unread).toHaveAttribute('aria-pressed', 'true')
    await expect(mastery).toHaveAttribute('aria-pressed', 'true')
    await expect(clipsTab.locator('.tab-badge')).toHaveText('2')
    expect(cloud.writes()).toBe(0)

    cloud.releaseRead()
    await expect.poll(cloud.writes).toBe(1)
    await expect.poll(() => outboxSize(page)).toBeGreaterThan(0)
    cloud.releaseWrite()
    await expect.poll(() => cloud.remote().documents[id]).toMatchObject({ is_read: false, mastery: '熟悉' })
    await expect.poll(() => cloud.remote().personal[id]?.annotations.map(a => a.anchor.quote).sort())
      .toEqual([...quotes].sort())
    expect(cloud.remote().documents[otherId]).toEqual(otherProgress)
    expect(cloud.remote().personal[id].note).toBe(remoteNote)
    await expect.poll(() => outboxSize(page)).toBe(0)
    await expect(page.getByRole('link', { name: '学习设置与跨设备同步：已同步' })).toBeVisible()
    await expect(unread).toHaveAttribute('aria-pressed', 'true')
    await expect(mastery).toHaveAttribute('aria-pressed', 'true')
  } finally {
    cloud.releaseUser()
    cloud.releaseRead()
    cloud.releaseWrite()
  }
})

test('手动同步也不锁定阅读页编辑控件', async ({ page }) => {
  const cloud = await mockSync(page)
  try {
    await page.goto('./#/settings')
    const refresh = page.getByRole('button', { name: '立即同步' })
    await expect(refresh).toBeEnabled()
    cloud.holdRefresh()
    await refresh.click()
    await expect.poll(cloud.refreshBlocked).toBe(true)
    await page.locator('aside.sidebar details summary').click()
    await page.locator('aside.sidebar').getByRole('link', { name: new RegExp(title) }).click()
    await expect(readButton(page, '已读')).toBeEnabled()
    await readButton(page, '已读').click()
    await expect(readButton(page, '已读')).toHaveAttribute('aria-pressed', 'true')
    await masteryButton(page, '了解').click()
    await expect(masteryButton(page, '了解')).toHaveAttribute('aria-pressed', 'true')
    cloud.releaseRefresh()
    await expect.poll(() => cloud.remote().documents[id].mastery).toBe('了解')
  } finally { cloud.releaseRefresh() }
})
