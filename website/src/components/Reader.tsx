import { isValidElement, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconChevronUp,
  IconClock,
  IconCopy,
  IconExternal,
  IconRefresh,
} from './Icons.tsx'
import { fetchRemoteFile, saveProgress } from '../lib/github.ts'
import { MASTERY, readProgress, sameProgress, splitFrontMatter, today, type Mastery, type Progress } from '../lib/metadata.ts'
import { BRANCH, docRoute, encodePath, GITHUB, resolveDocLink, resolveImage } from '../lib/paths.ts'
import type { Auth, Entry } from '../types.ts'

const BASE = import.meta.env.BASE_URL
type Props = {
  entry: Entry
  prevEntry?: Entry | null
  nextEntry?: Entry | null
  auth: Auth | null
  known: ReadonlySet<string>
  onProgress: (path: string, progress: Progress) => void
  compact?: boolean
}
type Loaded = { content: string; baseline: Progress; editable: boolean }
const message = (error: unknown) => (error instanceof Error ? error.message : '操作失败')

const PRIORITY_CLASS: Record<string, string> = {
  P0: 'badge badge-p0',
  P1: 'badge badge-p1',
  P2: 'badge badge-p2',
}

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractText).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return extractText(node.props.children)
  return ''
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const [copied, setCopied] = useState(false)
  let lang = ''
  if (isValidElement<{ className?: string }>(children)) {
    const match = /language-([a-z0-9_+-]+)/i.exec(children.props.className ?? '')
    if (match) lang = match[1]
  }
  const text = extractText(children).replace(/\n$/, '')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore clipboard denial */
    }
  }

  return (
    <div className="code-block">
      <div className="code-header">
        <span className="code-lang">{lang || 'text'}</span>
        <button type="button" className="code-copy" onClick={() => void copy()} aria-label="复制代码">
          {copied ? (
            <>
              <IconCheck size={13} />
              <span>已复制</span>
            </>
          ) : (
            <>
              <IconCopy size={13} />
              <span>复制</span>
            </>
          )}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  )
}

function ReadingProgressBar() {
  const [pct, setPct] = useState(0)
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const doc = document.documentElement
      const total = doc.scrollHeight - window.innerHeight
      setPct(total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0)
    }
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])
  return (
    <div className="reading-progress-bar" aria-hidden="true">
      <div className="reading-progress-fill" style={{ width: pct.toFixed(1) + '%' }} />
    </div>
  )
}

export default function Reader({
  entry,
  prevEntry = null,
  nextEntry = null,
  auth,
  known,
  onProgress,
  compact = false,
}: Props) {
  const path = entry.path
  const token = auth?.token
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [draft, setDraft] = useState<Progress | null>(null)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [commit, setCommit] = useState<string | null>(null)
  const generation = useRef(0)
  const dirty = !!(loaded && draft && !sameProgress(loaded.baseline, draft))

  useEffect(() => {
    const controller = new AbortController()
    const run = ++generation.current
    setLoading(true)
    setError('')
    setStatus('')
    setCommit(null)
    setSaving(false)
    setLoaded(null)
    setDraft(null)
    async function load() {
      try {
        let content: string
        let editable = false
        let warning = ''
        if (token) {
          try {
            content = (await fetchRemoteFile(path, token, controller.signal)).content
            editable = true
          } catch (e) {
            if (controller.signal.aborted) return
            warning = '无法获取 GitHub 最新文件，当前仅可阅读已发布版本。' + message(e)
            content = await published()
          }
        } else {
          content = await published()
        }
        const baseline = readProgress(content)
        if (controller.signal.aborted || run !== generation.current) return
        setLoaded({ content, baseline, editable })
        setDraft({ ...baseline })
        setError(warning)
        if (editable) onProgress(path, baseline)
      } catch (e) {
        if (!controller.signal.aborted) setError(message(e))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    async function published() {
      const response = await fetch(BASE + encodePath(path), { signal: controller.signal, cache: 'no-cache' })
      if (!response.ok) throw new Error('无法读取已发布教程（HTTP ' + response.status + '）')
      return response.text()
    }
    void load()
    return () => {
      controller.abort()
      generation.current++
    }
  }, [path, token, revision, onProgress])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function edit(patch: Partial<Progress>) {
    setDraft((old) => (old ? { ...old, ...patch } : old))
    setStatus('')
    setCommit(null)
  }

  async function save() {
    if (!loaded?.editable || !draft || !token || !dirty || saving) return
    const run = generation.current
    const value = { ...draft }
    setSaving(true)
    setError('')
    setStatus('')
    setCommit(null)
    try {
      const result = await saveProgress(path, token, loaded.baseline, value)
      const progress = readProgress(result.content)
      onProgress(path, progress)
      if (run !== generation.current) return
      setLoaded({ content: result.content, baseline: progress, editable: true })
      setDraft({ ...progress })
      setCommit(result.commit)
      setStatus(result.commit ? '已提交到 GitHub，网站发布由 Actions 自动更新。' : '没有需要提交的修改。')
    } catch (e) {
      if (run === generation.current) setError(message(e))
    } finally {
      if (run === generation.current) setSaving(false)
    }
  }

  function reload() {
    if (dirty && !window.confirm('重新加载将丢弃未保存的学习记录，是否继续？')) return
    setRevision((n) => n + 1)
  }

  const body = useMemo(() => (loaded ? splitFrontMatter(loaded.content).body : ''), [loaded])
  const readMinutes = useMemo(() => {
    const cleanLen = body.replace(/```[\s\S]*?```/g, ' ').replace(/\s+/g, '').length
    return cleanLen ? Math.max(2, Math.round(cleanLen / 420)) : null
  }, [body])

  const learningCard = draft && loaded && (
    <div className="learning-card">
      <div className="learning-card-head">
        <div className="learning-card-title">
          <h2>学习记录</h2>
          <span className={'status-pill ' + (draft.is_read ? 'done' : 'unread')}>
            <span className="status-pill-dot" />
            {draft.is_read ? '已读' : '未读'}
          </span>
        </div>
        <button className="quiet compact-btn" type="button" onClick={reload} disabled={saving}>
          <IconRefresh size={14} />
          <span>重新加载</span>
        </button>
      </div>
      {!auth && (
        <p className="muted learning-hint-row">
          当前为只读模式，<Link to="/settings">连接 GitHub</Link> 后可保存学习记录。
        </p>
      )}
      {auth && !loaded.editable && (
        <p className="muted learning-hint-row">请检查 GitHub 授权并重新加载。</p>
      )}

      <fieldset disabled={!loaded.editable || saving}>
        <div className="fields">
          <label className="field">
            <span>阅读日期</span>
            <input
              type="date"
              value={draft.read_date ?? ''}
              onChange={(e) => edit({ read_date: e.target.value || null })}
            />
          </label>
          <div className="field">
            <span>阅读状态</span>
            <label className="check">
              <input
                type="checkbox"
                checked={draft.is_read}
                onChange={(e) =>
                  edit({
                    is_read: e.target.checked,
                    ...(e.target.checked && !draft.read_date ? { read_date: today() } : {}),
                  })
                }
              />
              <span>{draft.is_read ? '已完成阅读' : '尚未阅读'}</span>
            </label>
          </div>
          <label className="field">
            <span>掌握程度</span>
            <select
              value={draft.mastery ?? ''}
              onChange={(e) => edit({ mastery: (e.target.value || null) as Mastery | null })}
            >
              <option value="">尚未评估</option>
              {MASTERY.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>

        {(loaded.editable || dirty) && (
          <div className="actions learning-actions">
            <button type="button" className="primary" disabled={!dirty || saving} onClick={() => void save()}>
              {saving ? '正在提交…' : '保存学习记录'}
            </button>
            <button
              type="button"
              className="quiet"
              disabled={!dirty}
              onClick={() => {
                setDraft({ ...loaded.baseline })
                setStatus('')
                setCommit(null)
              }}
            >
              撤销修改
            </button>
            {dirty && <span className="dirty-pill">有未保存更改</span>}
          </div>
        )}
      </fieldset>
      {status && (
        <p className="notice success" role="status">
          {status}{' '}
          {commit && (
            <a href={GITHUB + '/commit/' + encodeURIComponent(commit)} target="_blank" rel="noreferrer">
              查看 Commit <IconExternal size={13} />
            </a>
          )}
        </p>
      )}
    </div>
  )

  if (compact) {
    return (
      <section className="reader compact-reader">
        {loading && (
          <p className="notice" role="status">
            正在读取教程……
          </p>
        )}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        {learningCard}
        {!loading && !loaded && (
          <button type="button" onClick={reload}>
            重试
          </button>
        )}
      </section>
    )
  }

  return (
    <section className="reader reader-shell fade-in">
      <ReadingProgressBar />
      <div className="reader-top">
        <div className="reader-breadcrumbs">
          <Link to="/">知识首页</Link>
          <span aria-hidden="true">/</span>
          <span>{entry.module}</span>
          <span aria-hidden="true">/</span>
          <span className="doc-id">{entry.id}</span>
          <span className={PRIORITY_CLASS[entry.priority] ?? 'badge badge-neutral'}>{entry.priority}</span>
          {readMinutes && (
            <span className="read-time">
              <IconClock size={13} />
              <span>约 {readMinutes} 分钟</span>
            </span>
          )}
        </div>
        <div className="reader-title-row">
          <h1>{entry.title}</h1>
          <a
            className="quiet link-button source-link"
            href={GITHUB + '/blob/' + BRANCH + '/' + encodePath(path)}
            target="_blank"
            rel="noreferrer"
          >
            <span>GitHub 原文</span>
            <IconExternal size={14} />
          </a>
        </div>
      </div>

      {loading && (
        <div className="loading-state" role="status">
          <div className="loading-pulse" />
          <span>正在读取教程……</span>
        </div>
      )}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {!loading && !loaded && (
        <button type="button" onClick={reload}>
          重试
        </button>
      )}

      {loaded ? (
        <DocumentBody
          source={body}
          path={path}
          known={known}
          learningCard={learningCard}
          prevEntry={prevEntry}
          nextEntry={nextEntry}
        />
      ) : (
        learningCard
      )}
    </section>
  )
}

function DocumentBody({
  source,
  path,
  known,
  learningCard,
  prevEntry,
  nextEntry,
}: {
  source: string
  path: string
  known: ReadonlySet<string>
  learningCard: ReactNode
  prevEntry: Entry | null
  nextEntry: Entry | null
}) {
  const article = useRef<HTMLElement>(null)
  const tocRef = useRef<HTMLElement>(null)
  const location = useLocation()
  const [headings, setHeadings] = useState<{ id: string; text: string; level: number }[]>([])
  const [activeId, setActiveId] = useState('')
  // The first title is already shown in the reader header; preserve remaining Markdown.
  const text = source.replace(/^\s*# [^\r\n]+\r?\n/, '')

  useEffect(() => {
    const elements = Array.from(article.current?.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id], h4[id]') ?? [])
    const list = elements.map((h) => ({ id: h.id, text: h.textContent ?? '', level: Number(h.tagName.slice(1)) }))
    setHeadings(list)
    setActiveId(list[0]?.id ?? '')
  }, [text, path])

  useEffect(() => {
    if (!headings.length) return
    let raf = 0
    const updateActive = () => {
      raf = 0
      const elements = Array.from(article.current?.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id], h4[id]') ?? [])
      if (!elements.length) return
      let current = elements[0].id
      for (const el of elements) {
        if (el.getBoundingClientRect().top <= 120) current = el.id
        else break
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        current = elements[elements.length - 1].id
      }
      setActiveId(current)
    }
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateActive)
    }
    updateActive()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [headings])

  useEffect(() => {
    if (!activeId || !tocRef.current) return
    const container = tocRef.current
    const activeEl = container.querySelector<HTMLElement>('.toc-link.active')
    if (!activeEl) return
    const cRect = container.getBoundingClientRect()
    const aRect = activeEl.getBoundingClientRect()
    if (aRect.top < cRect.top + 36 || aRect.bottom > cRect.bottom - 16) {
      const targetTop = activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2
      container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' })
    }
  }, [activeId])

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo(0, 0)
      return
    }
    let id: string
    try {
      id = decodeURIComponent(location.hash.slice(1))
    } catch {
      return
    }
    const handle = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(handle)
  }, [location.hash, path, text])

  return (
    <div className="document-layout">
      <div className="reader-main-col">
        {learningCard}
        <article ref={article} className="markdown article-card">
          <Markdown
            skipHtml
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeSlug, [rehypeKatex, { trust: false, strict: 'warn' }]]}
            components={{
              a: ({ href = '', children }) => {
                if (!href) return <span>{children}</span>
                const target = resolveDocLink(href, path, known)
                if (!target) return <span>{children}</span>
                return target.kind === 'route' ? (
                  <Link to={target.url}>{children}</Link>
                ) : (
                  <a href={target.url} target="_blank" rel="noreferrer">
                    {children}
                  </a>
                )
              },
              p: ({ node, children }) => {
                const onlyChild = node?.children?.length === 1 ? node.children[0] : null
                if (onlyChild && onlyChild.type === 'element' && onlyChild.tagName === 'img') {
                  return <div className="md-figure">{children}</div>
                }
                return <p>{children}</p>
              },
              img: ({ src, alt }) => {
                const target = typeof src === 'string' ? resolveImage(src, path, BASE) : undefined
                return target ? (
                  <img src={target} alt={alt ?? ''} loading="lazy" decoding="async" />
                ) : (
                  <span className="muted">[图片：{alt || '外部资源，请查看 GitHub 原文'}]</span>
                )
              },
              pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
              table: ({ children }) => (
                <div className="table-scroll">
                  <table>{children}</table>
                </div>
              ),
            }}
          >
            {text}
          </Markdown>
        </article>

        {(prevEntry || nextEntry) && (
          <nav className="doc-pager" aria-label="上下篇教程导航">
            {prevEntry ? (
              <Link className="pager-card pager-prev" to={docRoute(prevEntry.path)}>
                <span className="pager-dir">
                  <IconArrowLeft size={14} />
                  <span>上一篇</span>
                </span>
                <strong>
                  <span className="doc-id">{prevEntry.id}</span> {prevEntry.title}
                </strong>
              </Link>
            ) : (
              <div />
            )}
            {nextEntry ? (
              <Link className="pager-card pager-next" to={docRoute(nextEntry.path)}>
                <span className="pager-dir">
                  <span>下一篇</span>
                  <IconArrowRight size={14} />
                </span>
                <strong>
                  <span className="doc-id">{nextEntry.id}</span> {nextEntry.title}
                </strong>
              </Link>
            ) : (
              <div />
            )}
          </nav>
        )}
      </div>

      <aside ref={tocRef} className="toc">
        <div className="toc-header">
          <h3>本页目录</h3>
          <button
            type="button"
            className="toc-top-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            title="回到顶部"
          >
            <IconChevronUp size={14} />
            <span>顶部</span>
          </button>
        </div>
        <nav aria-label="文章目录">
          {headings.map((h) => (
            <Link
              key={h.id}
              to={docRoute(path) + '#' + encodeURIComponent(h.id)}
              className={'toc-link toc-level-' + h.level + (activeId === h.id ? ' active' : '')}
            >
              {h.text}
            </Link>
          ))}
        </nav>
      </aside>
    </div>
  )
}
