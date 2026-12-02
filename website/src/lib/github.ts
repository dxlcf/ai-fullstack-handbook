import type { Personal } from './personal.ts'
import { assertImportBaseline, emptyStore, MAX_BYTES, mergeStores, parseStore, serializeStore, updateRecord, updatePersonalRecord, type MergePolicy, type ProgressStore } from './progress.ts'
import { sameProgress, type Progress } from './metadata.ts'

const API = 'https://api.github.com'
export const DEFAULT_REPOSITORY = 'ai-handbook-progress'
export type Connection = { token: string; login: string; userId: number; repo: string; repoId: number; branch: string }
export type Snapshot = { store: ProgressStore; sha: string | null }
type RepoInfo = { id: number; private: boolean; visibility?: string; name: string; owner: { id: number; login: string }; default_branch: string; archived?: boolean; disabled?: boolean; permissions?: { push?: boolean } }

class ApiError extends Error {
  readonly status: number
  constructor(status: number) {
    const messages: Record<number, string> = { 401: '令牌无效或已过期', 403: '权限不足或 API 请求额度已用尽，请检查 Contents 读写权限', 404: '仓库或文件不存在，或令牌无权访问', 409: '远端记录发生并发修改，请刷新同步后重试', 422: 'GitHub 拒绝此次提交，请检查仓库初始化、权限或分支规则', 429: '请求过于频繁，请稍后再试' }
    super(messages[status] ?? 'GitHub API 请求失败（HTTP ' + status + '）')
    this.status = status
  }
}
async function request<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  if (!/^github_pat_[A-Za-z0-9_]+$/.test(token)) throw new Error('请使用 GitHub 细粒度访问令牌')
  const response = await fetch(API + path, {
    ...options, cache: 'no-store', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  })
  if (!response.ok) throw new ApiError(response.status)
  return response.json() as Promise<T>
}
function repoPath(login: string, repo: string) {
  return '/repos/' + encodeURIComponent(login) + '/' + encodeURIComponent(repo)
}
function validateRepoName(repo: string) {
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(repo) || repo === '.' || repo === '..' || /\.git$/i.test(repo) || repo.toLowerCase() === 'ai-fullstack-handbook') {
    throw new Error('请输入个人专用学习仓库名称，不能使用公共知识库')
  }
}
function validateRepo(info: RepoInfo, login: string, userId: number, repo: string) {
  if (info.private !== true || (info.visibility !== undefined && info.visibility !== 'private') || info.owner.id !== userId ||
      info.owner.login.toLowerCase() !== login.toLowerCase() || info.name.toLowerCase() !== repo.toLowerCase() ||
      !info.default_branch || info.archived || info.disabled || info.permissions?.push === false) {
    throw new Error('学习仓库必须由当前账号拥有、设为 Private、已初始化且可写')
  }
}
function decode(content: string) {
  if (content.length > MAX_BYTES * 2) throw new Error('远端学习记录过大')
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(content.replace(/\s/g, '')), c => c.charCodeAt(0)))
}
function encode(text: string) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}
function endpoint(c: Connection) { return repoPath(c.login, c.repo) + '/contents/progress.json' }
function ref(c: Connection) { return '?ref=' + encodeURIComponent(c.branch) }
async function checkConnection(c: Connection) {
  validateRepoName(c.repo)
  const repo = await request<RepoInfo>(repoPath(c.login, c.repo), c.token)
  validateRepo(repo, c.login, c.userId, c.repo)
  if (repo.id !== c.repoId || repo.default_branch !== c.branch) throw new Error('仓库或默认分支已变化，请重新连接')
}
async function readSnapshot(c: Connection): Promise<Snapshot> {
  try {
    const file = await request<{ type: string; name: string; encoding: string; content: string; sha: string; size: number; target?: string; submodule_git_url?: string }>(endpoint(c) + ref(c), c.token)
    if (file.type !== 'file' || file.name !== 'progress.json' || file.target || file.submodule_git_url || file.encoding !== 'base64' ||
        typeof file.content !== 'string' || !/^[a-f0-9]{40,64}$/i.test(file.sha) || file.size > MAX_BYTES) throw new Error('远端 progress.json 格式不受支持')
    return { store: parseStore(decode(file.content)), sha: file.sha }
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 404) throw e
    // Confirm the branch and contents permission before treating 404 as a new file.
    try {
      const root = await request<unknown>(repoPath(c.login, c.repo) + '/contents/' + ref(c), c.token)
      if (!Array.isArray(root) || root.some(x => x && x.name === 'progress.json')) throw new Error('无法确认 progress.json 不存在')
    } catch { throw new Error('无法读取仓库，请确认已用 README 初始化私有仓库，并授予 Contents 读写权限') }
    return { store: emptyStore(), sha: null }
  }
}
export async function connectRepository(token: string, repository: string) {
  const name = repository.trim()
  validateRepoName(name)
  const user = await request<{ login: string; id: number }>('/user', token)
  const repo = await request<RepoInfo>(repoPath(user.login, name), token)
  validateRepo(repo, user.login, user.id, name)
  const connection: Connection = { token, login: user.login, userId: user.id, repo: repo.name, repoId: repo.id, branch: repo.default_branch }
  return { connection, snapshot: await readSnapshot(connection) }
}
export async function refreshRepository(c: Connection) {
  await checkConnection(c)
  return readSnapshot(c)
}
async function writeSnapshot(c: Connection, latest: Snapshot, store: ProgressStore) {
  // Check visibility/identity again immediately before writing.
  await checkConnection(c)
  const text = serializeStore(store)
  const result = await request<{ content: { sha: string } }>(endpoint(c), c.token, { method: 'PUT',
    body: JSON.stringify({ message: 'Update personal learning progress', content: encode(text), branch: c.branch, ...(latest.sha ? { sha: latest.sha } : {}) }),
  })
  if (!result.content?.sha) throw new Error('GitHub 未返回写入确认，请刷新同步检查结果')
  return { store, sha: result.content.sha }
}
export async function saveRecord(c: Connection, id: string, baseline: Progress, value: Progress) {
  const latest = await refreshRepository(c)
  const store = updateRecord(latest.store, id, baseline, value)
  if (sameProgress(baseline, value) && Object.hasOwn(latest.store.documents, id)) return latest
  return writeSnapshot(c, latest, store)
}
export async function importRecords(c: Connection, baseline: ProgressStore, incoming: ProgressStore, policy: MergePolicy) {
  const latest = await refreshRepository(c)
  assertImportBaseline(latest.store, baseline, incoming, policy)
  const result = mergeStores(latest.store, incoming, policy)
  const snapshot = result.added || result.overwritten ? await writeSnapshot(c, latest, result.store) : latest
  return { ...result, snapshot }
}

export async function savePersonalRecord(c: Connection, id: string, baseline: Personal, patch: Partial<Personal>) {
  const latest = await refreshRepository(c)
  const store = updatePersonalRecord(latest.store, id, baseline, patch)
  return store === latest.store ? latest : writeSnapshot(c, latest, store)
}
