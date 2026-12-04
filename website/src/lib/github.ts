import type { Personal } from './personal.ts'
import { assertImportBaseline, emptyStore, mergeStores, parseStore, serializeStore, updateRecord, updatePersonalRecord, type MergePolicy, type ProgressStore } from './progress.ts'
import { sameProgress, type Progress } from './metadata.ts'

const API = 'https://api.github.com'
export const DEFAULT_REPOSITORY = 'ai-handbook-progress'
export const SYNC_CONFIG_KEY = 'ai-handbook-github-sync-v1'
export type SavedConnection = { repo: string; token: string; identity?: Omit<Connection, 'token' | 'repo'> }
export type Connection = { token: string; login: string; userId: number; repo: string; repoId: number; branch: string; recoveryScope?: string }
export type Snapshot = { store: ProgressStore; sha: string | null }
type RepoInfo = { id: number; private: boolean; visibility?: string; name: string; owner: { id: number; login: string }; default_branch: string; archived?: boolean; disabled?: boolean; permissions?: { push?: boolean } }

class ApiError extends Error {
  readonly status: number
  constructor(status: number) {
    const messages: Record<number, string> = { 401: '令牌无效或已过期，请检查或重新连接', 403: '权限不足或 API 请求额度已用尽，请检查 Contents 读写权限', 404: '仓库或文件不存在，或令牌无权访问', 409: '远端记录发生并发修改，请稍后重试', 422: 'GitHub 拒绝此次提交，请检查仓库初始化、权限或分支规则', 429: '请求过于频繁，请稍后再试' }
    super(messages[status] ?? 'GitHub API 请求失败（HTTP ' + status + '）')
    this.status = status
  }
}
export function isWriteConflict(e: unknown) { return e instanceof ApiError && (e.status === 409 || e.status === 422) }
const TOKEN_PATTERN = /^github_pat_[A-Za-z0-9_]+$/
async function request<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  if (!TOKEN_PATTERN.test(token)) throw new Error('请使用 GitHub 细粒度访问令牌')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const response = await fetch(API + path, {
      ...options, signal: controller.signal, cache: 'no-store', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token,
        'X-GitHub-Api-Version': '2022-11-28', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
    })
    if (!response.ok) throw new ApiError(response.status)
    return await response.json() as T
  } catch (e) {
    if (controller.signal.aborted) throw new Error('GitHub 请求超时')
    throw e
  } finally { clearTimeout(timer) }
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
        typeof file.content !== 'string' || !/^[a-f0-9]{40,64}$/i.test(file.sha)) throw new Error('远端 progress.json 格式不受支持')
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
export function loadSavedConnection(storage: Pick<Storage, 'getItem'>): SavedConnection | null {
  try {
    const raw = storage.getItem(SYNC_CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const { repo, token, identity } = parsed as { repo?: unknown; token?: unknown; identity?: unknown }
    if (typeof repo !== 'string' || typeof token !== 'string') return null
    const trimmedRepo = repo.trim()
    const trimmedToken = token.trim()
    validateRepoName(trimmedRepo)
    if (!TOKEN_PATTERN.test(trimmedToken)) return null
    const config: SavedConnection = { repo: trimmedRepo, token: trimmedToken }
    if (identity !== undefined) {
      if (!identity || typeof identity !== 'object' || Array.isArray(identity)) return null
      const i = identity as SavedConnection['identity']
      if (!i || typeof i.login !== 'string' || !/^[A-Za-z0-9-]{1,39}$/.test(i.login) ||
          !Number.isSafeInteger(i.userId) || i.userId <= 0 || !Number.isSafeInteger(i.repoId) || i.repoId <= 0 ||
          typeof i.branch !== 'string' || !i.branch || i.branch.length > 255 ||
          (i.recoveryScope !== undefined && (typeof i.recoveryScope !== 'string' || !/^restore:[a-f0-9]{64}$/.test(i.recoveryScope)))) return null
      config.identity = { login: i.login, userId: i.userId, repoId: i.repoId, branch: i.branch,
        ...(i.recoveryScope ? { recoveryScope: i.recoveryScope } : {}) }
    }
    return config
  } catch {
    return null
  }
}
export function saveSavedConnection(storage: Pick<Storage, 'setItem'>, config: SavedConnection) {
  const repo = config.repo.trim()
  const token = config.token.trim()
  validateRepoName(repo)
  if (!TOKEN_PATTERN.test(token)) throw new Error('请使用 GitHub 细粒度访问令牌')
  const identity = config.identity
  storage.setItem(SYNC_CONFIG_KEY, JSON.stringify({ repo, token, ...(identity ? {
    identity: { login: identity.login, userId: identity.userId, repoId: identity.repoId, branch: identity.branch,
      ...(identity.recoveryScope ? { recoveryScope: identity.recoveryScope } : {}) },
  } : {}) }))
}
export function clearSavedConnection(storage: Pick<Storage, 'removeItem'>) {
  storage.removeItem(SYNC_CONFIG_KEY)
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
export async function connectAndSync(token: string, repository: string, localStore: ProgressStore) {
  const { connection, snapshot } = await connectRepository(token, repository)
  const merged = mergeStores(snapshot.store, localStore, 'keep')
  const synced = merged.added > 0 || merged.merged > 0
    ? await writeSnapshot(connection, snapshot, merged.store)
    : snapshot
  return { connection, snapshot: synced, merged }
}
export async function refreshRepository(c: Connection) {
  await checkConnection(c)
  return readSnapshot(c)
}
export async function writeSnapshot(c: Connection, latest: Snapshot, store: ProgressStore) {
  // Check visibility/identity again immediately before writing.
  await checkConnection(c)
  const text = serializeStore(store)
  if (new TextEncoder().encode(text).length > 512 * 1024) throw new Error('学习记录超过 512 KiB 上限，原数据未被覆盖')
  const result = await request<{ content: { sha: string } }>(endpoint(c), c.token, { method: 'PUT',
    body: JSON.stringify({ message: 'Update personal learning progress', content: encode(text), branch: c.branch, ...(latest.sha ? { sha: latest.sha } : {}) }),
  })
  if (!result.content?.sha) throw new Error('GitHub 未返回写入确认，请重新加载页面检查结果')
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
  const snapshot = result.added || result.merged || result.overwritten ? await writeSnapshot(c, latest, result.store) : latest
  return { ...result, snapshot }
}

export async function savePersonalRecord(c: Connection, id: string, baseline: Personal, patch: Partial<Personal>) {
  const latest = await refreshRepository(c)
  const store = updatePersonalRecord(latest.store, id, baseline, patch)
  return store === latest.store ? latest : writeSnapshot(c, latest, store)
}
