export const REPO = 'dxlcf/ai-fullstack-handbook'
export const BRANCH = 'main'
export const GITHUB = 'https://github.com/' + REPO
export const DOC_PATH = /^docs\/\d{2}-[a-z0-9-]+\/\d{2}-[a-z0-9-]+\.md$/
export const DOC_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  'docs/02-python/04-concurrency.md': 'docs/04-backend/04-concurrency.md',
  'docs/02-python/05-python-engineering.md': 'docs/04-backend/03-environment-and-dependencies.md',
  'docs/02-python/02-objects-and-typing.md': 'docs/04-backend/02-objects-and-typing.md',
  'docs/02-python/01-python-fundamentals.md': 'docs/04-backend/01-programming-fundamentals.md',
})
export const canonicalDocPath = (path: string) => Object.prototype.hasOwnProperty.call(DOC_ALIASES, path) ? DOC_ALIASES[path] : path
export const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/')
export const docRoute = (path: string) => '/doc/' + encodePath(canonicalDocPath(path).replace(/^docs\//, ''))
export function assertDocPath(path: string) {
  if (!DOC_PATH.test(path)) throw new Error('不允许修改该文档路径')
}
export function resolveDocLink(href: string, source: string, known: ReadonlySet<string>) {
  if (href.startsWith('#')) return { kind: 'route' as const, url: docRoute(source) + href }
  try {
    const target = new URL(href, 'https://handbook.invalid/' + source)
    if (target.origin !== 'https://handbook.invalid') {
      return /^(https?:|mailto:)$/.test(target.protocol) ? { kind: 'external' as const, url: target.href } : null
    }
    const path = canonicalDocPath(decodeURIComponent(target.pathname.slice(1)))
    if (known.has(path)) return { kind: 'route' as const, url: docRoute(path) + target.hash }
    return { kind: 'external' as const, url: GITHUB + '/blob/' + BRANCH + '/' + encodePath(path) + target.hash }
  } catch { return null }
}
export function resolveImage(src: string, source: string, base: string) {
  try {
    const target = new URL(src, 'https://handbook.invalid/' + source)
    if (target.origin !== 'https://handbook.invalid') return undefined
    const path = decodeURIComponent(target.pathname.slice(1))
    if (!/^docs\/\d{2}-[a-z0-9-]+\/assets\//.test(path) || !/\.(svg|png|jpe?g|gif|webp|avif)$/i.test(path) || path.split('/').some(s => s === '..' || s === '.')) return undefined
    return base + encodePath(path)
  } catch { return undefined }
}
