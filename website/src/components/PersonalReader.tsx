import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link } from 'react-router-dom'
import type { LearningController } from '../lib/useLearning.ts'
import type { ProgressStore } from '../lib/progress.ts'
import { personalOf } from '../lib/progress.ts'
import { recordTags, type Anchor, type Annotation, type Color, type Personal } from '../lib/personal.ts'
import { clearHighlights, drawHighlights, hitTestHighlight, scrollToRange, selectionAnchor, supportsHighlights } from '../lib/annotation-dom.ts'
import { IconBookmark, IconCheck, IconClose, IconEdit, IconLocate, IconStar, IconTag, IconTrash } from './Icons.tsx'

export const COLOR_LABELS: Record<Color, string> = { yellow: '高亮', green: '绿色', blue: '蓝色', pink: '粉色', underline: '划线' }
export const canEdit = (learning: LearningController) => !learning.busy && (!!learning.connection || !learning.localError)
export const scopeOf = (learning: LearningController) => learning.connection
  ? learning.connection.login + '/' + learning.connection.repo + ':' + learning.connection.repoId : 'local'

export function collectAllTags(store: ProgressStore): string[] {
  const set = new Set<string>()
  for (const record of Object.values(store.personal ?? {})) {
    for (const tag of recordTags(record)) set.add(tag)
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

export function SafeNoteMarkdown({ text, emptyText }: { text: string; emptyText?: string }) {
  if (!text.trim() && emptyText) return <p className="muted">{emptyText}</p>
  return (
    <div className="markdown note-preview-inline">
      <Markdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ children }) => <span>{children}</span>,
          img: ({ alt }) => <span>[图片：{alt ?? ''}]</span>,
        }}
      >
        {text}
      </Markdown>
    </div>
  )
}

export function TagEditor({
  tags,
  suggestions = [],
  disabled = false,
  onChange,
}: {
  tags: string[]
  suggestions?: string[]
  disabled?: boolean
  onChange: (next: string[]) => void
}) {
  const [input, setInput] = useState('')
  const available = suggestions.filter((s) => !tags.includes(s)).slice(0, 8)
  const trimmed = input.trim()
  const canAdd = !disabled && !!trimmed && !tags.includes(trimmed) && tags.length < 20

  function add(value: string) {
    const clean = value.trim()
    if (!clean || tags.includes(clean) || tags.length >= 20 || clean.length > 40) return
    onChange([...tags, clean])
    setInput('')
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (canAdd) add(input)
    }
  }

  return (
    <div className="tag-editor">
      <div className="personal-tags">
        {tags.map((t) => (
          <span className="personal-tag" key={t}>
            <IconTag size={11} />
            <span>{t}</span>
            <button
              type="button"
              disabled={disabled}
              aria-label={'移除标签 ' + t}
              onClick={() => onChange(tags.filter((x) => x !== t))}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="tag-input-row">
        <div className="tag-input-wrap">
          <IconTag size={13} />
          <input
            aria-label="添加标签"
            maxLength={40}
            disabled={disabled || tags.length >= 20}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="输入标签后回车（如：面试重点）"
          />
        </div>
        <button type="button" className="quiet compact-btn" disabled={!canAdd} onClick={() => add(input)}>
          添加
        </button>
      </div>
      {available.length > 0 && (
        <div className="tag-suggestions" aria-label="常用标签">
          <span className="tag-suggest-label">已有标签：</span>
          {available.map((s) => (
            <button
              key={s}
              type="button"
              className="tag-suggest-chip"
              disabled={disabled || tags.length >= 20}
              onClick={() => add(s)}
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function FavoriteButton({
  id,
  learning,
  compact = false,
}: {
  id: string
  learning: LearningController
  compact?: boolean
}) {
  const record = personalOf(learning.store, id)
  return (
    <button
      className={'favorite-btn ' + (record.favorite ? 'favorited ' : '') + (compact ? 'quiet compact-btn' : '')}
      type="button"
      aria-pressed={record.favorite}
      disabled={!canEdit(learning)}
      onClick={() =>
        void learning.updatePersonal(id, record, {
          favorite: !record.favorite,
          favorite_at: record.favorite ? null : new Date().toISOString(),
        })
      }
    >
      <IconStar size={14} filled={record.favorite} />
      <span>{record.favorite ? '已收藏本篇' : '收藏本篇'}</span>
    </button>
  )
}

export function useAnnotationLayer(article: RefObject<HTMLElement | null>, source: string, annotations: Annotation[]) {
  const [selected, setSelected] = useState<Anchor | null>(null)
  const [missing, setMissing] = useState<string[]>([])
  const ranges = useRef(new Map<string, Range>())
  const suppress = useRef(false)
  const latestAnnotations = useRef(annotations)
  latestAnnotations.current = annotations
  const visualKey = useMemo(
    () => JSON.stringify(annotations.map((a) => [a.id, a.color, a.anchor])),
    [annotations],
  )

  useEffect(() => {
    if (!article.current) return
    const result = drawHighlights(article.current, latestAnnotations.current)
    ranges.current = result.ranges
    setMissing(result.missing)
    return () => {
      clearHighlights()
      ranges.current.clear()
    }
  }, [article, source, visualKey])

  useEffect(() => {
    const onSelection = () => {
      if (suppress.current || !article.current) return
      const selection = window.getSelection()
      const anchor = selectionAnchor(article.current, selection)
      if (anchor) setSelected(anchor)
      else if (selection && !selection.isCollapsed) setSelected(null)
    }
    document.addEventListener('selectionchange', onSelection)
    return () => document.removeEventListener('selectionchange', onSelection)
  }, [article])

  function dismiss() {
    setSelected(null)
    window.getSelection()?.removeAllRanges()
  }

  function locate(id: string) {
    const range = ranges.current.get(id)
    if (!range) return false
    setSelected(null)
    suppress.current = true
    scrollToRange(range, !supportsHighlights())
    window.setTimeout(() => {
      suppress.current = false
    }, 250)
    return true
  }

  function hitTest(clientX: number, clientY: number) {
    return hitTestHighlight(ranges.current, clientX, clientY)
  }

  return { selected, missing, dismiss, locate, hitTest }
}
export type AnnotationLayer = ReturnType<typeof useAnnotationLayer>

export type PopoverMode =
  | { kind: 'idle' }
  | { kind: 'create'; anchor: Anchor }
  | { kind: 'view'; annotationId: string }
  | { kind: 'edit'; annotationId: string }

export function SelectionPopover({
  layer,
  record,
  mode,
  setMode,
  allTags,
  disabled,
  onSaveNew,
  onUpdate,
  onRemove,
  onLocateInSidebar,
}: {
  layer: AnnotationLayer
  record: Personal
  mode: PopoverMode
  setMode: (mode: PopoverMode) => void
  allTags: string[]
  disabled: boolean
  onSaveNew: (anchor: Anchor, note: string, tags: string[]) => Promise<Annotation | null>
  onUpdate: (item: Annotation) => Promise<boolean>
  onRemove: (id: string) => Promise<boolean>
  onLocateInSidebar: () => void
}) {
  const activeItem =
    mode.kind === 'view' || mode.kind === 'edit'
      ? record.annotations.find((a) => a.id === mode.annotationId) ?? null
      : null

  const [note, setNote] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setError('')
    setPreview(false)
    if (mode.kind === 'create') {
      setNote('')
      setTags([])
      requestAnimationFrame(() => textareaRef.current?.focus())
    } else if (mode.kind === 'edit' && activeItem) {
      setNote(activeItem.note)
      setTags(activeItem.tags ?? [])
      requestAnimationFrame(() => textareaRef.current?.focus())
    }
  }, [mode, activeItem?.id])

  useEffect(() => {
    if (mode.kind === 'idle' && !layer.selected) return
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mode.kind !== 'idle') setMode({ kind: 'idle' })
        else layer.dismiss()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode.kind, layer.selected])

  if (mode.kind === 'edit' && activeItem) {
    const submitEdit = async () => {
      if (disabled || saving) return
      setSaving(true)
      setError('')
      const next: Annotation = {
        ...activeItem,
        note,
        updated_at: new Date().toISOString(),
        ...(tags.length ? { tags } : {}),
      }
      if (!tags.length) delete next.tags
      const ok = await onUpdate(next)
      setSaving(false)
      if (ok) setMode({ kind: 'idle' })
      else setError('保存未确认，请检查同步状态后重试。')
    }

    return (
      <div className="selection-popover is-composer" role="dialog" aria-label="编辑收藏与笔记">
        <div className="popover-head">
          <span className="popover-title">
            <IconEdit size={14} />
            <span>编辑笔记</span>
          </span>
          <div className="popover-head-actions">
            <button type="button" className="quiet compact-btn" onClick={() => setPreview((v) => !v)}>
              {preview ? '编辑' : '预览'}
            </button>
            <button type="button" className="icon-btn compact-icon" aria-label="关闭" onClick={() => setMode({ kind: 'idle' })}>
              <IconClose size={15} />
            </button>
          </div>
        </div>
        <blockquote className="popover-quote">{activeItem.anchor.quote}</blockquote>
        {preview ? (
          <div className="popover-preview">
            <SafeNoteMarkdown text={note} emptyText="（暂无笔记）" />
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            aria-label="对应笔记"
            rows={4}
            maxLength={4000}
            disabled={disabled || saving}
            value={note}
            placeholder="记录对这段内容的理解、要点或疑问…（Ctrl + Enter 保存）"
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault()
                void submitEdit()
              }
            }}
          />
        )}
        <TagEditor tags={tags} suggestions={allTags} disabled={disabled || saving} onChange={setTags} />
        {error && <p className="notice error">{error}</p>}
        <div className="popover-foot">
          <button
            type="button"
            className="quiet danger-quiet compact-btn"
            disabled={disabled || saving}
            onClick={() => {
              if (window.confirm('取消收藏这段内容及其对应笔记？')) {
                void onRemove(activeItem.id).then((ok) => {
                  if (ok) setMode({ kind: 'idle' })
                })
              }
            }}
          >
            <IconTrash size={13} />
            <span>取消收藏</span>
          </button>
          <div className="popover-foot-right">
            <button type="button" className="quiet" onClick={() => setMode({ kind: 'idle' })}>
              取消
            </button>
            <button type="button" className="primary" disabled={disabled || saving} onClick={() => void submitEdit()}>
              保存
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (mode.kind === 'view' && activeItem) {
    return (
      <div className="selection-popover is-composer" role="dialog" aria-label="查看收藏与笔记">
        <div className="popover-head">
          <span className="popover-title">
            <IconBookmark size={14} filled />
            <span>已收藏片段</span>
          </span>
          <button type="button" className="icon-btn compact-icon" aria-label="关闭" onClick={() => setMode({ kind: 'idle' })}>
            <IconClose size={15} />
          </button>
        </div>
        <blockquote className="popover-quote">{activeItem.anchor.quote}</blockquote>
        {activeItem.note.trim() ? (
          <div className="popover-note-view">
            <SafeNoteMarkdown text={activeItem.note} />
          </div>
        ) : (
          <p className="muted popover-empty-note">暂未填写笔记</p>
        )}
        {(activeItem.tags?.length ?? 0) > 0 && (
          <div className="personal-tags">
            {activeItem.tags!.map((t) => (
              <span className="personal-tag" key={t}>
                <IconTag size={11} />
                <span>{t}</span>
              </span>
            ))}
          </div>
        )}
        <div className="popover-foot">
          <button
            type="button"
            className="quiet danger-quiet compact-btn"
            disabled={disabled}
            onClick={() => {
              if (window.confirm('取消收藏这段内容及其对应笔记？')) {
                void onRemove(activeItem.id).then((ok) => {
                  if (ok) setMode({ kind: 'idle' })
                })
              }
            }}
          >
            <IconTrash size={13} />
            <span>取消收藏</span>
          </button>
          <div className="popover-foot-right">
            <button
              type="button"
              className="quiet compact-btn"
              onClick={() => {
                onLocateInSidebar()
                setMode({ kind: 'idle' })
              }}
            >
              在侧栏查看
            </button>
            <button
              type="button"
              className="primary"
              disabled={disabled}
              onClick={() => setMode({ kind: 'edit', annotationId: activeItem.id })}
            >
              <IconEdit size={13} />
              <span>{activeItem.note.trim() ? '编辑笔记' : '记笔记'}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (mode.kind === 'create') {
    const submitCreate = async () => {
      if (disabled || saving) return
      setSaving(true)
      setError('')
      const created = await onSaveNew(mode.anchor, note, tags)
      setSaving(false)
      if (created) setMode({ kind: 'idle' })
      else setError('保存未确认，请检查同步状态后重试。')
    }

    return (
      <div className="selection-popover is-composer" role="dialog" aria-label="收藏并记笔记">
        <div className="popover-head">
          <span className="popover-title">
            <IconEdit size={14} />
            <span>收藏并记笔记</span>
          </span>
          <div className="popover-head-actions">
            <button type="button" className="quiet compact-btn" onClick={() => setPreview((v) => !v)}>
              {preview ? '编辑' : '预览'}
            </button>
            <button type="button" className="icon-btn compact-icon" aria-label="关闭" onClick={() => setMode({ kind: 'idle' })}>
              <IconClose size={15} />
            </button>
          </div>
        </div>
        <blockquote className="popover-quote">{mode.anchor.quote}</blockquote>
        {preview ? (
          <div className="popover-preview">
            <SafeNoteMarkdown text={note} emptyText="（暂未输入笔记，将作为纯收藏保存）" />
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            aria-label="对应笔记"
            rows={4}
            maxLength={4000}
            disabled={disabled || saving}
            value={note}
            placeholder="记录对这段内容的理解、要点或疑问…（Ctrl + Enter 保存）"
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault()
                void submitCreate()
              }
            }}
          />
        )}
        <TagEditor tags={tags} suggestions={allTags} disabled={disabled || saving} onChange={setTags} />
        {error && <p className="notice error">{error}</p>}
        <div className="popover-foot">
          <span className="muted popover-hint">支持 Markdown</span>
          <div className="popover-foot-right">
            <button type="button" className="quiet" onClick={() => setMode({ kind: 'idle' })}>
              取消
            </button>
            <button type="button" className="primary" disabled={disabled || saving} onClick={() => void submitCreate()}>
              保存收藏与笔记
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!layer.selected) return null
  const anchor = layer.selected
  const existing = record.annotations.find((a) => JSON.stringify(a.anchor) === JSON.stringify(anchor))

  return (
    <div className="selection-popover is-bar" role="region" aria-label="选中文字操作">
      <div className="selection-quote-chip" title={anchor.quote}>
        <IconBookmark size={13} filled={!!existing} />
        <span>{anchor.quote}</span>
      </div>
      <div className="selection-bar-actions">
        {existing ? (
          <button
            type="button"
            className="primary compact-action"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              layer.dismiss()
              setMode({ kind: 'edit', annotationId: existing.id })
            }}
          >
            <IconEdit size={13} />
            <span>{existing.note.trim() ? '查看/编辑笔记' : '已收藏 · 记笔记'}</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              className="compact-action clip-btn"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                void onSaveNew(anchor, '', [])
              }}
            >
              <IconBookmark size={13} />
              <span>收藏</span>
            </button>
            <button
              type="button"
              className="primary compact-action"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const captured = anchor
                layer.dismiss()
                setMode({ kind: 'create', anchor: captured })
              }}
            >
              <IconEdit size={13} />
              <span>记笔记</span>
            </button>
          </>
        )}
        <button type="button" className="icon-btn compact-icon" onClick={() => layer.dismiss()} aria-label="关闭">
          <IconClose size={14} />
        </button>
      </div>
    </div>
  )
}

function ClipCard({
  annotation,
  missing,
  disabled,
  allTags,
  locate,
  change,
  remove,
  autoEdit,
}: {
  annotation: Annotation
  missing: boolean
  disabled: boolean
  allTags: string[]
  locate: () => boolean
  change: (item: Annotation) => Promise<boolean>
  remove: () => Promise<boolean>
  autoEdit: boolean
}) {
  const [editing, setEditing] = useState(autoEdit)
  const [note, setNote] = useState(annotation.note)
  const [tags, setTags] = useState<string[]>(annotation.tags ?? [])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!editing) {
      setNote(annotation.note)
      setTags(annotation.tags ?? [])
    }
  }, [annotation, editing])

  async function save() {
    if (disabled) return
    const next: Annotation = {
      ...annotation,
      note,
      updated_at: new Date().toISOString(),
      ...(tags.length ? { tags } : {}),
    }
    if (!tags.length) delete next.tags
    if (await change(next)) {
      setEditing(false)
      setError('')
    } else {
      setError('保存未确认，请刷新后重试。')
    }
  }

  return (
    <div className="clip-sidebar-card">
      <blockquote className="clip-quote">{annotation.anchor.quote}</blockquote>
      {missing && <p className="muted clip-missing-tip">原文已变更或定位不唯一，保留摘录内容。</p>}

      {editing ? (
        <div className="clip-inline-edit">
          <textarea
            aria-label="对应笔记"
            placeholder="记录对这一段的理解或问题…"
            rows={4}
            maxLength={4000}
            value={note}
            disabled={disabled}
            onChange={(e) => setNote(e.target.value)}
          />
          <TagEditor tags={tags} suggestions={allTags} disabled={disabled} onChange={setTags} />
          <div className="clip-edit-actions">
            <button type="button" className="primary compact-btn" disabled={disabled} onClick={() => void save()}>
              保存
            </button>
            <button type="button" className="quiet compact-btn" onClick={() => setEditing(false)}>
              取消
            </button>
          </div>
        </div>
      ) : (
        <>
          {annotation.note.trim() ? (
            <div className="clip-note-body">
              <SafeNoteMarkdown text={annotation.note} />
            </div>
          ) : (
            <button
              type="button"
              className="quiet clip-add-note-btn"
              disabled={disabled}
              onClick={() => {
                setNote('')
                setTags(annotation.tags ?? [])
                setEditing(true)
              }}
            >
              <IconEdit size={12} />
              <span>补充笔记</span>
            </button>
          )}
          {(annotation.tags?.length ?? 0) > 0 && (
            <div className="personal-tags">
              {annotation.tags!.map((t) => (
                <span className="personal-tag" key={t}>
                  <IconTag size={11} />
                  <span>{t}</span>
                </span>
              ))}
            </div>
          )}
        </>
      )}

      {error && <p className="notice error">{error}</p>}

      {!editing && (
        <div className="clip-card-actions">
          <button
            type="button"
            className="quiet compact-btn"
            disabled={missing}
            onClick={() => {
              if (!locate()) setError('无法准确定位原文')
            }}
          >
            <IconLocate size={12} />
            <span>定位</span>
          </button>
          <button
            type="button"
            className="quiet compact-btn"
            disabled={disabled}
            onClick={() => {
              setNote(annotation.note)
              setTags(annotation.tags ?? [])
              setError('')
              setEditing(true)
            }}
          >
            <IconEdit size={12} />
            <span>编辑</span>
          </button>
          <button
            type="button"
            className="quiet danger-quiet compact-btn"
            disabled={disabled}
            onClick={() => {
              if (window.confirm('删除这条收藏及其对应笔记？')) void remove()
            }}
          >
            <IconTrash size={12} />
            <span>删除</span>
          </button>
        </div>
      )}
    </div>
  )
}

function LegacyDocNoteCard({
  id,
  record,
  learning,
  disabled,
}: {
  id: string
  record: Personal
  learning: LearningController
  disabled: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(record.note)

  useEffect(() => {
    if (!editing) setDraft(record.note)
  }, [record.note, editing])

  if (!record.note.trim() && !record.tags.length) return null

  return (
    <div className="clip-sidebar-card legacy-card">
      <div className="legacy-card-head">
        <span className="badge badge-neutral">历史整篇记录</span>
      </div>
      {record.tags.length > 0 && (
        <div className="personal-tags">
          {record.tags.map((t) => (
            <span className="personal-tag" key={t}>
              <IconTag size={11} />
              <span>{t}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={'移除标签 ' + t}
                onClick={() => void learning.updatePersonal(id, record, { tags: record.tags.filter((x) => x !== t) })}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      {editing ? (
        <div className="clip-inline-edit">
          <textarea value={draft} rows={4} maxLength={32000} disabled={disabled} onChange={(e) => setDraft(e.target.value)} />
          <div className="clip-edit-actions">
            <button
              type="button"
              className="primary compact-btn"
              disabled={disabled}
              onClick={() =>
                void learning.updatePersonal(id, record, { note: draft }).then((ok) => {
                  if (ok) setEditing(false)
                })
              }
            >
              保存
            </button>
            <button type="button" className="quiet compact-btn" onClick={() => setEditing(false)}>
              取消
            </button>
          </div>
        </div>
      ) : (
        record.note.trim() && (
          <>
            <div className="clip-note-body">
              <SafeNoteMarkdown text={record.note} />
            </div>
            <div className="clip-card-actions">
              <button type="button" className="quiet compact-btn" disabled={disabled} onClick={() => setEditing(true)}>
                <IconEdit size={12} />
                <span>编辑</span>
              </button>
              <button
                type="button"
                className="quiet danger-quiet compact-btn"
                disabled={disabled}
                onClick={() => {
                  if (window.confirm('删除这条整篇历史笔记？')) void learning.updatePersonal(id, record, { note: '' })
                }}
              >
                <IconTrash size={12} />
                <span>删除</span>
              </button>
            </div>
          </>
        )
      )}
    </div>
  )
}

export function ArticleCollections({
  id,
  record,
  learning,
  layer,
}: {
  id: string
  record: Personal
  learning: LearningController
  layer: AnnotationLayer
}) {
  const editable = canEdit(learning)
  const allTags = useMemo(() => collectAllTags(learning.store), [learning.store])

  return (
    <section className="personal-pane">
      <div className="personal-pane-head">
        <h3>本篇收藏 · {record.annotations.length}</h3>
        <Link className="quiet compact-btn link-button" to="/personal/favorites">
          全部收藏
        </Link>
      </div>
      <div className="doc-favorite-row">
        <FavoriteButton id={id} learning={learning} compact />
      </div>
      {!supportsHighlights() && (
        <p className="notice">当前浏览器不支持彩色高亮显示，摘录、笔记与定位仍可正常使用。</p>
      )}
      <LegacyDocNoteCard id={id} record={record} learning={learning} disabled={!editable} />
      {!record.annotations.length && !record.note.trim() && (
        <div className="sidebar-empty-hint">
          <p className="muted">阅读正文时选中任意文字或代码，即可一键「收藏」或「记笔记」。</p>
        </div>
      )}
      {record.annotations.map((a) => (
        <ClipCard
          key={a.id}
          annotation={a}
          missing={layer.missing.includes(a.id)}
          disabled={!editable}
          allTags={allTags}
          locate={() => layer.locate(a.id)}
          autoEdit={false}
          change={(item) =>
            learning.updatePersonal(id, record, {
              annotations: record.annotations.map((x) => (x.id === item.id ? item : x)),
            })
          }
          remove={() =>
            learning.updatePersonal(id, record, {
              annotations: record.annotations.filter((x) => x.id !== a.id),
            })
          }
        />
      ))}
    </section>
  )
}

export function ResumeBanner({
  resume,
  headingTitle,
  onResume,
  onDismiss,
}: {
  resume: NonNullable<Personal['resume']>
  headingTitle?: string
  onResume: () => void
  onDismiss: () => void
}) {
  return (
    <div className="resume-banner" role="region" aria-label="继续上次阅读">
      <div className="resume-banner-text">
        <span className="resume-dot" aria-hidden="true" />
        <span>
          上次读到{headingTitle ? `「${headingTitle}」` : ''} · <strong>{resume.percent}%</strong>
        </span>
      </div>
      <div className="resume-banner-actions">
        <button type="button" className="primary compact-btn" onClick={onResume}>
          继续上次位置
        </button>
        <button type="button" className="icon-btn compact-icon" aria-label="关闭提示" onClick={onDismiss}>
          <IconClose size={14} />
        </button>
      </div>
    </div>
  )
}

export function ReaderToast({
  message,
  actionLabel,
  onAction,
  onClose,
}: {
  message: string
  actionLabel?: string
  onAction?: () => void
  onClose: () => void
}) {
  return (
    <div className="reader-toast" role="status">
      <IconCheck size={14} />
      <span>{message}</span>
      {actionLabel && onAction && (
        <button type="button" className="toast-action" onClick={onAction}>
          {actionLabel}
        </button>
      )}
      <button type="button" className="icon-btn toast-close" aria-label="关闭提示" onClick={onClose}>
        <IconClose size={12} />
      </button>
    </div>
  )
}

export function getPosition(article: HTMLElement): NonNullable<Personal['resume']> {
  const total = document.documentElement.scrollHeight - window.innerHeight
  const percent = total > 0 ? Math.max(0, Math.min(100, Math.round((100 * window.scrollY) / total))) : 0
  let heading = ''
  for (const h of article.querySelectorAll<HTMLElement>('h2[id],h3[id],h4[id]')) {
    if (h.getBoundingClientRect().top > 145) break
    heading = h.id
  }
  return { heading, percent }
}

export function restorePosition(article: HTMLElement, position: NonNullable<Personal['resume']>) {
  const headings = Array.from(article.querySelectorAll<HTMLElement>('h2[id],h3[id],h4[id]'))
  const index = headings.findIndex((h) => h.id === position.heading)
  const total = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  let top = (total * position.percent) / 100
  if (index >= 0) {
    const start = headings[index].getBoundingClientRect().top + window.scrollY - 125
    const end = index + 1 < headings.length ? headings[index + 1].getBoundingClientRect().top + window.scrollY - 125 : total
    if (top < start - 25 || top > end + 25) top = start
  }
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
}

export function useReadingHistory(id: string, article: RefObject<HTMLElement | null>, learning: LearningController) {
  const scope = scopeOf(learning)
  const latest = useRef(learning)
  latest.current = learning
  useEffect(() => {
    let disposed = false,
      visitTimer = 0,
      scrollTimer = 0,
      lastWrite = 0
    const opened = Date.now()
    function interacting() {
      const active = document.activeElement as HTMLElement | null
      return (
        !!active?.closest('textarea,input,select,[contenteditable="true"]') ||
        (!!window.getSelection() && !window.getSelection()!.isCollapsed)
      )
    }
    async function visit() {
      if (disposed) return
      const ctl = latest.current
      if (scopeOf(ctl) !== scope || (!ctl.connection && ctl.localError)) return
      if (ctl.busy || interacting()) {
        visitTimer = window.setTimeout(() => void visit(), 2000)
        return
      }
      const record = personalOf(ctl.store, id)
      if (await ctl.updatePersonal(id, record, { last_read: new Date().toISOString() })) lastWrite = Date.now()
    }
    async function saveScroll() {
      if (disposed || !article.current) return
      const ctl = latest.current
      if (scopeOf(ctl) !== scope || (!ctl.connection && ctl.localError)) return
      if (ctl.busy || interacting()) {
        scrollTimer = window.setTimeout(() => void saveScroll(), 2000)
        return
      }
      const record = personalOf(ctl.store, id),
        resume = getPosition(article.current)
      if (record.resume && record.resume.heading === resume.heading && Math.abs(record.resume.percent - resume.percent) < 3)
        return
      const remaining = ctl.connection ? 30000 - (Date.now() - lastWrite) : 0
      if (remaining > 0) {
        scrollTimer = window.setTimeout(() => void saveScroll(), remaining)
        return
      }
      if (await ctl.updatePersonal(id, record, { resume, last_read: new Date().toISOString() })) lastWrite = Date.now()
    }
    const onScroll = () => {
      if (Date.now() - opened < 1800) return
      window.clearTimeout(scrollTimer)
      scrollTimer = window.setTimeout(() => void saveScroll(), latest.current.connection ? 6000 : 1000)
    }
    visitTimer = window.setTimeout(() => void visit(), 2000)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      disposed = true
      window.clearTimeout(visitTimer)
      window.clearTimeout(scrollTimer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [id, article, scope])
}

export function usePersonalRecord(learning: LearningController, id: string) {
  return useMemo(() => personalOf(learning.store, id), [learning.store, id])
}
