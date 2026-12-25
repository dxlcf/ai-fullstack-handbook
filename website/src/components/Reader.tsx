import { isValidElement, memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Markdown, { type Components } from 'react-markdown'
import { ARTICLE_REHYPE_PLUGINS, REMARK_PLUGINS } from '../lib/markdown-rendering.ts'
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconChevronUp,
  IconClock,
  IconCopy,
  IconExternal,
} from './Icons.tsx'
import {
  ArticleCollections,
  FavoriteButton,
  ReaderToast,
  ResumeBanner,
  SelectionPopover,
  canEdit,
  restorePosition,
  scopeOf,
  useAnnotationLayer,
  usePersonalRecord,
  useReadingHistory,
  type PopoverMode,
} from './PersonalReader.tsx'
import type { Anchor, Annotation } from '../lib/personal.ts'
import type { LearningController } from '../lib/useLearning.ts'
import { MASTERY, splitFrontMatter, today, type Mastery, type Progress } from '../lib/metadata.ts'
import { BRANCH, docRoute, encodePath, GITHUB, resolveDocLink, resolveImage } from '../lib/paths.ts'
import { CHANNEL_LABELS, channelOf, displayIdOf, isHandbook, type Entry } from '../types.ts'

const MASTERY_DOT: Record<Mastery, string> = {
  了解: 'dot-low',
  熟悉: 'dot-mid',
  精通: 'dot-high',
}
const MASTERY_PILLS: { value: Mastery | null; label: string; dotClass: string }[] = [
  { value: null, label: '未评估', dotClass: 'dot-muted' },
  ...MASTERY.map((m) => ({ value: m, label: m, dotClass: MASTERY_DOT[m] })),
]

const BASE = import.meta.env.BASE_URL

const ArticleContent = memo(function ArticleContent({
  text,
  path,
  known,
}: {
  text: string
  path: string
  known: ReadonlySet<string>
}) {
  const components = useMemo<Components>(
    () => ({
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
    }),
    [path, known],
  )

  return (
    <Markdown skipHtml remarkPlugins={REMARK_PLUGINS} rehypePlugins={ARTICLE_REHYPE_PLUGINS} components={components}>
      {text}
    </Markdown>
  )
})
type Props = {
  entry: Entry
  prevEntry?: Entry | null
  nextEntry?: Entry | null
  learning: LearningController
  known: ReadonlySet<string>
}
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

export function LearningProgressControls({
  entryId,
  progress,
  learning,
  inline = false,
}: {
  entryId: string
  progress: Progress
  learning: LearningController
  inline?: boolean
}) {
  const draft = progress
  const disabled = learning.editBlocked

  function edit(patch: Partial<Progress>) {
    learning.update(entryId, progress, { ...progress, ...patch })
  }

  return (
    <fieldset className={'learning-controls' + (inline ? ' is-inline' : '')} disabled={disabled}>
      <div className="learning-control-group">
        <span className="learning-control-label">阅读状态</span>
        <div className="segmented-control learning-read-toggle" role="group" aria-label="阅读状态">
          <button
            type="button"
            aria-pressed={!draft.is_read}
            onClick={() => edit({ is_read: false })}
          >
            未读
          </button>
          <button
            type="button"
            className="is-read-option"
            aria-pressed={draft.is_read}
            onClick={() =>
              edit({
                is_read: true,
                ...(!draft.read_date ? { read_date: today() } : {}),
              })
            }
          >
            {draft.is_read && <IconCheck size={12} />}
            <span>已读</span>
          </button>
        </div>
      </div>

      <div className="learning-control-group">
        <span className="learning-control-label">掌握程度</span>
        <div className="learning-mastery-pills" role="group" aria-label="掌握程度">
          {MASTERY_PILLS.map((opt) => {
            const active = draft.mastery === opt.value
            return (
              <button
                key={opt.label}
                type="button"
                className={'mastery-pill-btn' + (active ? ' is-active' : '')}
                aria-pressed={active}
                onClick={() => edit({ mastery: opt.value })}
              >
                <span className={'custom-select-dot ' + opt.dotClass} aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="learning-control-group">
        <span className="learning-control-label">阅读日期</span>
        <div
          className={'learning-date-readonly' + (draft.read_date ? ' is-recorded' : '')}
          title="打开文档后自动更新为当前日期，不可手动修改"
          aria-label={draft.read_date ? `阅读日期 ${draft.read_date}，打开文档自动更新，不可修改` : '阅读日期尚未记录，打开文档后自动更新，不可修改'}
        >
          <span className="tabular learning-date-value">{draft.read_date ?? '未记录'}</span>
          <span className="learning-date-note">自动更新 · 不可修改</span>
        </div>
      </div>
    </fieldset>
  )
}

export default function Reader({
  entry,
  prevEntry = null,
  nextEntry = null,
  learning,
  known,
}: Props) {
  const path = entry.path
  const channel = channelOf(entry)
  const handbook = isHandbook(entry)
  const [loaded, setLoaded] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const draft = entry.progress
  const personal = usePersonalRecord(learning, entry.id)
  const autoDatedRef = useRef('')
  const restoringSync = !learning.connection && !!learning.savedRepo

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(''); setLoaded(null)
    async function load() {
      try {
        const response = await fetch(BASE + encodePath(path), { signal: controller.signal, cache: 'no-cache' })
        if (!response.ok) throw new Error('无法读取已发布文档（HTTP ' + response.status + '）')
        const content = await response.text()
        splitFrontMatter(content)
        if (!controller.signal.aborted) setLoaded(content)
      } catch (e) { if (!controller.signal.aborted) setError(message(e)) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }
    void load()
    return () => controller.abort()
  }, [path, revision])

  useEffect(() => {
    if (!handbook || !loaded || learning.editBlocked) return
    const day = today()
    const scopeKey = learning.connection ? `${learning.connection.login}/${learning.connection.repo}` : 'local'
    const key = `${scopeKey}:${entry.id}:${day}`
    if (autoDatedRef.current === key) return
    autoDatedRef.current = key
    if (entry.progress.read_date === day) return
    learning.update(entry.id, entry.progress, { ...entry.progress, read_date: day })
  }, [handbook, loaded, entry.id, entry.progress, learning.connection, learning.editBlocked])
  function reload() { setRevision(n => n + 1) }
  const body = useMemo(() => loaded ? splitFrontMatter(loaded).body : '', [loaded])
  const readMinutes = useMemo(() => {
    const cleanLen = body.replace(/```[\s\S]*?```/g, ' ').replace(/\s+/g, '').length
    return cleanLen ? Math.max(2, Math.round(cleanLen / 420)) : null
  }, [body])

  const hasMetaStrip =
    !handbook &&
    Boolean(
      entry.meta?.scope ||
        entry.meta?.platforms?.length ||
        entry.meta?.version ||
        entry.meta?.repo ||
        entry.tags?.length ||
        entry.updated,
    )

  const topInfoCard = handbook ? (
    <section className="learning-card" aria-label="学习记录">
      <div className="learning-card-head">
        <div className="learning-card-title">
          <h2>学习记录</h2>
          <span className={'status-pill ' + (draft.is_read ? 'done' : 'unread')}>
            <span className="status-pill-dot" />
            {draft.is_read ? '已读' : '未读'}
          </span>
          <span className="learning-mode-meta">
            {learning.connection
              ? `${learning.connection.login}/${learning.connection.repo} · 自动同步`
                : restoringSync ? '等待恢复自动同步' : '本地自动保存'}
            {' · '}
            <Link to="/settings">{learning.connection || restoringSync ? '同步设置' : '跨设备同步'}</Link>
          </span>
        </div>
        <div className="learning-card-actions">
          {(learning.editBlocked || learning.syncing || learning.pendingCount > 0) && (
            <span className="learning-saving-pill" role="status">
              {learning.editBlocked ? '暂不可编辑' : learning.syncing ? '后台同步中 · 可继续编辑' : '已保存本地 · ' + learning.syncLabel}
            </span>
          )}
        </div>
      </div>
      {learning.error && <p className="notice error" role="alert">{learning.error}</p>}
      {!learning.connection && learning.localError && <p className="notice error" role="alert">{learning.localError}</p>}
      <LearningProgressControls entryId={entry.id} progress={entry.progress} learning={learning} />
    </section>
  ) : hasMetaStrip ? (
    <section className="content-meta-strip" aria-label="文档信息">
      <dl className="content-meta-grid">
        {entry.date && (
          <div>
            <dt>发布日期</dt>
            <dd className="tabular">
              {entry.date}
              {entry.updated && entry.updated !== entry.date ? `（更新于 ${entry.updated}）` : ''}
            </dd>
          </div>
        )}
        {entry.meta?.scope && (
          <div>
            <dt>覆盖范围</dt>
            <dd>{entry.meta.scope}</dd>
          </div>
        )}
        {entry.meta?.platforms?.length ? (
          <div>
            <dt>适用平台</dt>
            <dd>{entry.meta.platforms.join(' · ')}</dd>
          </div>
        ) : null}
        {entry.meta?.version && (
          <div>
            <dt>版本</dt>
            <dd className="tabular">{entry.meta.version}</dd>
          </div>
        )}
        {entry.tags?.length ? (
          <div>
            <dt>标签</dt>
            <dd>{entry.tags.join(' · ')}</dd>
          </div>
        ) : null}
        {entry.meta?.repo && (
          <div>
            <dt>关联仓库</dt>
            <dd>
              <a href={entry.meta.repo} target="_blank" rel="noreferrer">
                访问源码仓库 <IconExternal size={12} />
              </a>
            </dd>
          </div>
        )}
      </dl>
    </section>
  ) : null

  return (
    <section className="reader reader-shell fade-in">
      <ReadingProgressBar />
      <div className="reader-top">
        <div className="reader-breadcrumbs">
          {handbook ? (
            <>
              <Link to="/">知识库</Link>
              <span aria-hidden="true">/</span>
              <span>{entry.module}</span>
              <span aria-hidden="true">/</span>
              <span className="doc-id">{displayIdOf(entry)}</span>
              <span className={PRIORITY_CLASS[entry.priority] ?? 'badge badge-neutral'}>{entry.priority}</span>
            </>
          ) : channel === 'share' ? (
            <>
              <Link to="/shares">{CHANNEL_LABELS.share}</Link>
              <span aria-hidden="true">/</span>
              <Link to={'/shares?category=' + encodeURIComponent(entry.category ?? '日常分享')}>
                {entry.category ?? '日常分享'}
              </Link>
              {entry.date && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="tabular">{entry.date}</span>
                </>
              )}
            </>
          ) : (
            <>
              <Link to="/daily">{CHANNEL_LABELS.daily}</Link>
              {entry.date && (
                <>
                  <span aria-hidden="true">/</span>
                  <Link to={'/daily?month=' + encodeURIComponent(entry.date.slice(0, 7))} className="tabular">
                    {entry.date.slice(0, 7)}
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span className="tabular">
                    {entry.date}
                    {entry.issue ? ` · ${entry.issue}` : ''}
                  </span>
                </>
              )}
            </>
          )}
          {readMinutes && (
            <span className="read-time">
              <IconClock size={13} />
              <span>约 {readMinutes} 分钟</span>
            </span>
          )}
        </div>
        <div className="reader-title-row">
          <h1>{entry.title}</h1>
          {(!handbook || personal.favorite) && <FavoriteButton id={entry.id} learning={learning} compact />}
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
          <span>正在读取内容……</span>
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
          entryId={entry.id}
          channel={channel}
          learning={learning}
          known={known}
          learningCard={topInfoCard}
          prevEntry={prevEntry}
          nextEntry={nextEntry}
        />
      ) : (
        topInfoCard
      )}
    </section>
  )
}

function DocumentBody({
  source,
  path,
  entryId,
  channel,
  learning,
  known,
  learningCard,
  prevEntry,
  nextEntry,
}: {
  source: string
  path: string
  entryId: string
  channel: 'handbook' | 'share' | 'daily'
  learning: LearningController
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
  const [tab, setTab] = useState<'toc' | 'clips'>('toc')
  const [popoverMode, setPopoverMode] = useState<PopoverMode>({ kind: 'idle' })
  const [annotationError, setAnnotationError] = useState('')
  const [toast, setToast] = useState<{ text: string; actionLabel?: string; annotationId?: string } | null>(null)
  const personal = usePersonalRecord(learning, entryId)
  const [initialResume] = useState(() => personal.resume)
  const [resumeDismissed, setResumeDismissed] = useState(false)
  const scope = scopeOf(learning)
  // The first title is already shown in the reader header; preserve remaining Markdown.
  const text = source.replace(/^\s*# [^\r\n]+\r?\n/, '')

  const draftAnchor = popoverMode.kind === 'create' ? popoverMode.anchor : null
  const layer = useAnnotationLayer(article, text, personal.annotations, draftAnchor)
  useReadingHistory(entryId, article, learning)

  useEffect(() => {
    if (layer.selected && popoverMode.kind === 'view') {
      setPopoverMode({ kind: 'idle' })
    }
  }, [layer.selected, popoverMode.kind])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  async function saveNewClip(anchor: Anchor, note: string): Promise<Annotation | null> {
    if (!canEdit(learning)) return null
    setAnnotationError('')
    const match = personal.annotations.find((a) => JSON.stringify(a.anchor) === JSON.stringify(anchor))
    if (match) {
      layer.dismiss()
      setPopoverMode({ kind: 'edit', annotationId: match.id })
      return match
    }
    const item: Annotation = {
      id: crypto.randomUUID(),
      anchor,
      color: 'yellow',
      note,
      created_at: new Date().toISOString(),
    }
    if (await learning.updatePersonal(entryId, personal, { annotations: [...personal.annotations, item] })) {
      layer.dismiss()
      const hasNote = !!note.trim()
      setToast({
        text: hasNote ? '已收藏并保存笔记' : '已收藏选中内容',
        actionLabel: hasNote ? undefined : '记笔记',
        annotationId: hasNote ? undefined : item.id,
      })
      return item
    }
    setAnnotationError('收藏未保存，请检查同步错误后重试。')
    return null
  }

  async function updateClip(item: Annotation): Promise<boolean> {
    if (!canEdit(learning)) return false
    setAnnotationError('')
    const ok = await learning.updatePersonal(entryId, personal, {
      annotations: personal.annotations.map((x) => (x.id === item.id ? item : x)),
    })
    if (ok) {
      setToast({ text: '笔记已保存' })
    } else {
      setAnnotationError('笔记未保存，请检查同步错误后重试。')
    }
    return ok
  }

  async function removeClip(id: string): Promise<boolean> {
    if (!canEdit(learning)) return false
    setAnnotationError('')
    const ok = await learning.updatePersonal(entryId, personal, {
      annotations: personal.annotations.filter((x) => x.id !== id),
    })
    if (ok) {
      setToast({ text: '已取消收藏' })
    } else {
      setAnnotationError('删除未确认，请检查同步错误后重试。')
    }
    return ok
  }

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
    if (tab !== 'toc' || !activeId || !tocRef.current) return
    const container = tocRef.current
    const activeEl = container.querySelector<HTMLElement>('.toc-link.active')
    if (!activeEl) return
    const cRect = container.getBoundingClientRect()
    const aRect = activeEl.getBoundingClientRect()
    if (aRect.top < cRect.top + 36 || aRect.bottom > cRect.bottom - 16) {
      const targetTop = activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2
      container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' })
    }
  }, [activeId, tab])

  useEffect(() => {
    const isResuming = new URLSearchParams(location.search).get('resume') === '1'
    if (!location.hash) {
      if (isResuming && personal.resume && article.current) {
        setResumeDismissed(true)
        const position = personal.resume
        const handle = requestAnimationFrame(() => { if (article.current) restorePosition(article.current, position) })
        return () => cancelAnimationFrame(handle)
      }
      window.scrollTo(0, 0)
      return
    }
    if (location.hash.startsWith('#annotation-')) {
      setTab('clips')
      const id = location.hash.slice('#annotation-'.length)
      const handle = requestAnimationFrame(() => {
        if (!layer.locate(id)) setAnnotationError('该收藏片段不存在，或原文已变更，无法唯一定位。')
      })
      return () => cancelAnimationFrame(handle)
    }
    let id: string
    try {
      id = decodeURIComponent(location.hash.slice(1))
    } catch {
      return
    }
    const handle = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(handle)
  }, [location.hash, location.search, path, text])

  const resumeHeadingTitle = useMemo(() => {
    if (!initialResume?.heading) return undefined
    return headings.find((h) => h.id === initialResume.heading)?.text
  }, [headings, initialResume?.heading])

  const clipCount = personal.annotations.length + (personal.note.trim() ? 1 : 0)

  return (
    <div className="document-layout">
      <div className="reader-main-col">
        {learningCard}
        {initialResume && initialResume.percent >= 5 && !resumeDismissed && (
          <ResumeBanner
            resume={initialResume}
            headingTitle={resumeHeadingTitle}
            onResume={() => {
              if (article.current) restorePosition(article.current, initialResume)
              setResumeDismissed(true)
            }}
            onDismiss={() => setResumeDismissed(true)}
          />
        )}
        <article
          ref={article}
          className="markdown article-card"
          onClick={(e) => {
            const sel = window.getSelection()
            if (sel && !sel.isCollapsed) return
            const target = e.target as HTMLElement | null
            if (target?.closest('a, button, input, textarea')) return
            const hitId = layer.hitTest(e.clientX, e.clientY)
            if (hitId) {
              layer.dismiss()
              setPopoverMode({ kind: 'view', annotationId: hitId })
            } else if (popoverMode.kind === 'idle' && layer.selected) {
              layer.dismiss()
            }
          }}
        >
          <ArticleContent text={text} path={path} known={known} />
        </article>

        {(prevEntry || nextEntry) && (
          <nav className="doc-pager" aria-label="上下篇内容导航">
            {prevEntry ? (
              <Link className="pager-card pager-prev" to={docRoute(prevEntry.path)}>
                <span className="pager-dir">
                  <IconArrowLeft size={14} />
                  <span>{channel === 'daily' ? '较新的一期' : channel === 'share' ? '上一篇分享' : '上一篇'}</span>
                </span>
                <strong>
                  <span className="doc-id">{channel === 'handbook' ? displayIdOf(prevEntry) : prevEntry.date ?? prevEntry.category}</span>{' '}
                  {prevEntry.title}
                </strong>
              </Link>
            ) : (
              <div />
            )}
            {nextEntry ? (
              <Link className="pager-card pager-next" to={docRoute(nextEntry.path)}>
                <span className="pager-dir">
                  <span>{channel === 'daily' ? '较早的一期' : channel === 'share' ? '下一篇分享' : '下一篇'}</span>
                  <IconArrowRight size={14} />
                </span>
                <strong>
                  <span className="doc-id">{channel === 'handbook' ? displayIdOf(nextEntry) : nextEntry.date ?? nextEntry.category}</span>{' '}
                  {nextEntry.title}
                </strong>
              </Link>
            ) : (
              <div />
            )}
          </nav>
        )}
      </div>

      <SelectionPopover
        layer={layer}
        record={personal}
        mode={popoverMode}
        setMode={setPopoverMode}
        disabled={!canEdit(learning)}
        onSaveNew={saveNewClip}
        onUpdate={updateClip}
        onRemove={removeClip}
        onLocateInSidebar={() => setTab('clips')}
      />
      {toast && (
        <ReaderToast
          message={toast.text}
          actionLabel={toast.actionLabel}
          onAction={
            toast.annotationId
              ? () => {
                  const id = toast.annotationId!
                  setToast(null)
                  setPopoverMode({ kind: 'edit', annotationId: id })
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
      {annotationError && (
        <div className="annotation-feedback notice error" role="alert">
          <span>{annotationError}</span>
          <button type="button" className="quiet compact-btn" onClick={() => setAnnotationError('')}>
            关闭
          </button>
        </div>
      )}
      <aside ref={tocRef} className={'toc personal-reader-side ' + (tab !== 'toc' ? 'personal-side-expanded' : '')}>
        <div className="personal-tabs" role="group" aria-label="阅读侧栏">
          <button type="button" aria-pressed={tab === 'toc'} onClick={() => setTab('toc')}>
            目录
          </button>
          <button type="button" aria-pressed={tab === 'clips'} onClick={() => setTab('clips')}>
            <span>收藏笔记</span>
            {clipCount > 0 && <span className="tab-badge">{clipCount}</span>}
          </button>
        </div>
        {learning.error && <p className="notice error" role="alert">{learning.error}</p>}
        {!learning.connection && learning.localError && <p className="notice error" role="alert">{learning.localError}</p>}
        <div hidden={tab !== 'toc'}>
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
        </div>
        <div hidden={tab !== 'clips'}>
          <ArticleCollections
            key={scope + ':' + entryId}
            id={entryId}
            record={personal}
            learning={learning}
            layer={layer}
          />
        </div>
      </aside>
    </div>
  )
}
