import { assertDocPath, BRANCH, encodePath, REPO } from './paths.ts'
import { readProgress, sameProgress, writeProgress, type Progress } from './metadata.ts'

export const API = 'https://api.github.com'
type RemoteFile = { content: string; sha: string }
async function request<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  if (!token.startsWith('github_pat_') || /\s/.test(token)) throw new Error('请使用 GitHub 细粒度访问令牌')
  const response = await fetch(API + path, {
    ...options, cache: 'no-store', redirect: 'error',
    headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  })
  if (!response.ok) {
    const messages: Record<number, string> = { 401: '令牌无效或已过期', 403: '权限不足或 API 请求额度已用尽', 404: '文档不存在或令牌无权访问', 409: '文档已被其他提交修改，请重新加载', 422: 'GitHub 拒绝此次提交，请检查权限及分支规则', 429: '请求过于频繁，请稍后再试' }
    throw new Error(messages[response.status] || 'GitHub API 请求失败（HTTP ' + response.status + '）')
  }
  return response.json() as Promise<T>
}
function fromBase64(value: string) {
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(Uint8Array.from(atob(value.replace(/\s/g, '')), c => c.charCodeAt(0)))
}
function toBase64(value: string) {
  const bytes = new TextEncoder().encode(value)
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}
function fileEndpoint(path: string) {
  assertDocPath(path)
  return '/repos/' + REPO + '/contents/' + encodePath(path)
}
export async function fetchRemoteFile(path: string, token: string, signal?: AbortSignal): Promise<RemoteFile> {
  const file = await request<{ type: string; encoding: string; content: string; sha: string }>(fileEndpoint(path) + '?ref=' + BRANCH, token, { signal })
  if (file.type !== 'file' || file.encoding !== 'base64' || !file.sha || typeof file.content !== 'string') throw new Error('GitHub 返回的文档格式不受支持')
  return { content: fromBase64(file.content), sha: file.sha }
}
export async function verifyToken(token: string, path: string) {
  const user = await request<{ login: string }>('/user', token)
  await fetchRemoteFile(path, token)
  return user.login
}
export async function saveProgress(path: string, token: string, baseline: Progress, value: Progress) {
  const latest = await fetchRemoteFile(path, token)
  if (!sameProgress(readProgress(latest.content), baseline)) throw new Error('学习记录已经在其他位置更新，请重新加载后再编辑')
  if (sameProgress(baseline, value)) return { content: latest.content, commit: null as string | null }
  const content = writeProgress(latest.content, value)
  const result = await request<{ commit: { sha: string } }>(fileEndpoint(path), token, {
    method: 'PUT', body: JSON.stringify({ message: 'docs: update learning progress ' + path.split('/').pop(), content: toBase64(content), sha: latest.sha, branch: BRANCH }),
  })
  return { content, commit: result.commit.sha }
}
