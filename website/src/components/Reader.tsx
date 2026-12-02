import { isValidElement, memo, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Markdown, { type Components } from 'react-markdown'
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
import Select, { type SelectOption } from './Select.tsx'
import {
  ArticleCollections,
  FavoriteButton,
  ReaderToast,
  ResumeBanner,
  SelectionPopover,
  canEdit,
  collectAllTags,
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
import type { Entry } from '../types.ts'

const MASTERY_DOT: Record<Mastery, string> = {
  了解: 'dot-low',
  熟悉: 'dot-mid',
  精通: 'dot-high',
}
const MASTERY_OPTIONS: SelectOption[] = [
  { value: '', label: '尚未评估', muted: true },
  ...MASTERY.map((m) => ({ value: m, label: m, dotClass: MASTERY_DOT[m] })),
]

const BASE = import.meta.env.BASE_URL
const REMARK_PLUGINS: ComponentProps<typeof Markdown>['remarkPlugins'] = [remarkGfm, remarkMath]
const REHYPE_PLUGINS: ComponentProps<typeof Markdown>['rehypePlugins'] = [
  rehypeSlug,
  [rehypeKatex, { trust: false, strict: 'warn' }],
]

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
    <Markdown skipHtml remarkPlugins={REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS} components={components}>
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
  compact?: boolean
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

export default function Reader({
  entry,
  prevEntry = null,
  nextEntry = null,
  learning,
  known,
  compact = false,
}: Props) {
  const path = entry.path
  const [loaded, setLoaded] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(!compact)
  const [error, setError] = useState('')
  const masteryId = useId()
  const draft = learning.pending?.id === entry.id ? learning.pending.value : entry.progress
  const personal = usePersonalRecord(learning, entry.id)

  useEffect(() => {
    if (compact) { setLoading(false); return }
    const controller = new AbortController()
    setLoading(true); setError(''); setLoaded(null)
    async function load() {
      try {
        const response = await fetch(BASE + encodePath(path), { signal: controller.signal, cache: 'no-cache' })
        if (!response.ok) throw new Error('无法读取已发布教程（HTTP ' + response.status + '）')
        const content = await response.text()
        splitFrontMatter(content)
        if (!controller.signal.aborted) setLoaded(content)
      } catch (e) { if (!controller.signal.aborted) setError(message(e)) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }
    void load()
    return () => controller.abort()
  }, [path, revision, compact])
  function edit(patch: Partial<Progress>) {
    learning.update(entry.id, entry.progress, { ...entry.progress, ...patch })
  }
  function reload() { setRevision(n => n + 1) }
  const body = useMemo(() => loaded ? splitFrontMatter(loaded).body : '', [loaded])
  const readMinutes = useMemo(() => {
    const cleanLen = body.replace(/```[\s\S]*?```/g, ' ').replace(/\s+/g, '').length
    return cleanLen ? Math.max(2, Math.round(cleanLen / 420)) : null
  }, [body])

  const learningCard = (
    <div className="learning-card">
      <div className="learning-card-head">
        <div className="learning-card-title">
          <h2>学习记录</h2>
          <span className={'status-pill ' + (draft.is_read ? 'done' : 'unread')}>
            <span className="status-pill-dot" />
            {draft.is_read ? '已读' : '未读'}
          </span>
        </div>
        <button className="quiet compact-btn" type="button" onClick={() => void learning.refresh()} disabled={learning.busy}>
          <IconRefresh size={14} />
          <span>刷新记录</span>
        </button>
      </div>
      <p className="muted learning-hint-row">{learning.connection ? '个人 GitHub 私有仓库 · ' + learning.connection.login + '/' + learning.connection.repo : '本地学习模式 · 修改自动保存在当前浏览器。'} <Link to="/settings">{learning.connection ? '管理同步' : '启用跨设备同步'}</Link></p>
      {learning.error && <p className="notice error" role="alert">操作未确认：{learning.error}</p>}
      {!learning.connection && learning.localError && <p className="notice error" role="alert">{learning.localError}</p>}
      <fieldset disabled={learning.busy || (!learning.connection && !!learning.localError)}>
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
          <div className="field">
            <label htmlFor={masteryId}>掌握程度</label>
            <Select
              id={masteryId}
              ariaLabel="掌握程度"
              value={draft.mastery ?? ''}
              options={MASTERY_OPTIONS}
              onChange={(val) => edit({ mastery: (val || null) as Mastery | null })}
            />
          </div>
        </div>

      </fieldset>
      {learning.busy ? <p className="muted" role="status">正在保存或同步……</p> : <p className="muted">修改即自动保存，无需提交公共知识文档。</p>}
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
          {personal.favorite && <FavoriteButton id={entry.id} learning={learning} compact />}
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
          entryId={entry.id}
          learning={learning}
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
  entryId,
  learning,
  known,
  learningCard,
  prevEntry,
  nextEntry,
}: {
  source: string
  path: string
  entryId: string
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
  const allTags = useMemo(() => collectAllTags(learning.store), [learning.store])
  // The first title is already shown in the reader header; preserve remaining Markdown.
  const text = source.replace(/^\s*# [^\r\n]+\r?\n/, '')

  const layer = useAnnotationLayer(article, text, personal.annotations)
  useReadingHistory(entryId, article, learning)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  async function saveNewClip(anchor: Anchor, note: string, tags: string[]): Promise<Annotation | null> {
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
      ...(tags.length ? { tags } : {}),
    }
    if (await learning.updatePersonal(entryId, personal, { annotations: [...personal.annotations, item] })) {
      layer.dismiss()
      const hasNote = !!note.trim() || tags.length > 0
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

      <SelectionPopover
        layer={layer}
        record={personal}
        mode={popoverMode}
        setMode={setPopoverMode}
        allTags={allTags}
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
