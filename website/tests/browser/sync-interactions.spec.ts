import { expect, test, type Page } from '@playwright/test'

const id = 'DB-04'
const path = 'docs/99-test/01-sync.md'
const routePath = '#/doc/99-test/01-sync.md'
const title = '同步交互回归测试'
const passages = [
  '第一段：客户端直接上传文件，服务端负责生成授权凭证。',
  '第二段：不同的文字收藏应当能够连续完成，不需要等待远端。',
  '第三段：笔记内容和其他学习记录一起异步保存。',
]
const progress = { read_date: null as string | null, is_read: false, mastery: null as string | null }
const connection = { repo: 'ai-handbook-progress', token: 'github_pat_browser_test',
  identity: { login: 'reader', userId: 7, repoId: 19, branch: 'main' } }
const configKey = 'ai-handbook-github-sync-v1'
const cacheKey = 'ai-handbook-confirmed-v1:7:19:main'
const prefix = 'ai-handbook-outbox-v1:7:19:main:'
function deferred() {
  let release!: () => void
  const promise = new Promise<void>(resolve => { release = resolve })
  return { promise, release }
}

async function mockSync(page: Page, holdInitialRead: boolean) {
  const initialRead = deferred()
  const firstWrite = deferred()
  let reads = 0, writes = 0, sha = 'a'.repeat(40)
  let holdNextRead = false
  let extraRead: ReturnType<typeof deferred> | null = null
  let remote: {
    schema_version: 2
    documents: Record<string, typeof progress>
    personal: Record<string, { annotations: { anchor: { quote: string }; note: string }[] }>
  } = { schema_version: 2, documents: { [id]: { ...progress } }, personal: {} }
  await page.addInitScript(({ connection, configKey, cacheKey, initial, sha }) => {
    localStorage.setItem(configKey, JSON.stringify(connection))
    localStorage.setItem(cacheKey, JSON.stringify({ store: initial, sha }))
  }, { connection, configKey, cacheKey, initial: remote, sha })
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
    const url = req.url()
    const headers = { 'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, PUT, OPTIONS',
      'access-control-allow-headers': 'authorization, content-type, accept, x-github-api-version' }
    if (method === 'OPTIONS') { await r.fulfill({ status: 204, headers }); return }
    if (url.includes('/contents/progress.json')) {
      if (method === 'PUT') {
        writes++
        const body = req.postDataJSON()
        if (writes === 1 && holdInitialRead) await firstWrite.promise
        if (body.sha !== sha) {
          await r.fulfill({ status: 409, headers, json: { message: 'stale SHA' } }); return
        }
        remote = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'))
        sha = writes.toString(16).padStart(40, '0')
        await r.fulfill({ headers, json: { content: { sha } } })
        return
      }
      reads++
      if (reads === 1 && holdInitialRead) await initialRead.promise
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
    if (url.includes('/repos/reader/ai-handbook-progress')) {
      await r.fulfill({ headers, json: { id: 19, private: true, visibility: 'private',
        name: 'ai-handbook-progress', owner: { login: 'reader', id: 7 },
        default_branch: 'main', permissions: { push: true } } })
      return
    }
    await r.fulfill({ status: 404, headers, json: { message: 'unexpected test request' } })
  })
  return {
    releaseRead: initialRead.release, releaseWrite: firstWrite.release,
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
async function selectPassage(page: Page, quote: string) {
  const paragraph = page.locator('article.markdown p').filter({ hasText: quote })
  await paragraph.scrollIntoViewIfNeeded()
  await paragraph.evaluate(el => {
    const node = el.firstChild!
    const range = document.createRange()
    range.setStart(node, 0)
    range.setEnd(node, node.textContent!.length)
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    document.dispatchEvent(new Event('selectionchange'))
  })
  const bar = page.getByRole('region', { name: '选中文字操作' })
  await expect(bar).toBeVisible()
  return bar
}

test('已读、掌握程度、连续收藏及笔记在慢速 GET 和 PUT 期间仍可操作', async ({ page }) => {
  const cloud = await mockSync(page, true)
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
    await expect.poll(() => page.evaluate(prefix => {
      return Object.keys(localStorage).filter(k => k.startsWith(prefix)).length
    }, prefix)).toBeGreaterThanOrEqual(5)
    cloud.releaseWrite()

    await expect.poll(() => cloud.remote().personal[id]?.annotations.length ?? 0).toBe(3)
    expect(cloud.remote().documents[id].is_read).toBe(true)
    expect(cloud.remote().documents[id].mastery).toBe('精通')
    expect(cloud.remote().personal[id].annotations.map(a => a.anchor.quote)).toEqual(passages)
    expect(cloud.remote().personal[id].annotations[2].note).toBe('慢速同步中写下的笔记')
    await expect.poll(() => page.evaluate(prefix => {
      return Object.keys(localStorage).filter(k => k.startsWith(prefix)).length
    }, prefix)).toBe(0)
  } finally {
    cloud.releaseRead(); cloud.releaseWrite()
  }
})

test('手动同步也不锁定阅读页编辑控件', async ({ page }) => {
  const cloud = await mockSync(page, false)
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
