import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { codeHighlightPlugin } from '../lib/code-highlight.ts'
import { Link } from 'react-router-dom'
import type { LearningController } from '../lib/useLearning.ts'
import { personalOf } from '../lib/progress.ts'
import type { Anchor, Annotation, Color, Personal } from '../lib/personal.ts'
import {
  clearHighlights,
  computePopoverPosition,
  drawHighlights,
  hitTestHighlight,
  rangeGeometry,
  resolveAnchorRange,
  scrollToRange,
  selectionAnchor,
  selectionFocusEdge,
  supportsHighlights,
  type PopoverPosition,
} from '../lib/annotation-dom.ts'
import { IconBookmark, IconCheck, IconClose, IconEdit, IconLocate, IconStar, IconTrash } from './Icons.tsx'

export const COLOR_LABELS: Record<Color, string> = { yellow: '高亮', green: '绿色', blue: '蓝色', pink: '粉色', underline: '划线' }
export const canEdit = (learning: LearningController) => !learning.busy && (!!learning.connection || !learning.localError)
export const scopeOf = (learning: LearningController) => learning.connection
  ? learning.connection.login + '/' + learning.connection.repo + ':' + learning.connection.repoId : 'local'

export function SafeNoteMarkdown({ text, emptyText }: { text: string; emptyText?: string }) {
  if (!text.trim() && emptyText) return <p className="muted">{emptyText}</p>
  return (
    <div className="markdown note-preview-inline">
      <Markdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[codeHighlightPlugin]}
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

type SelectionState = {
  anchor: Anchor
  range: Range
  focusEdge: 'start' | 'end'
}

export function useAnnotationLayer(
  article: RefObject<HTMLElement | null>,
  source: string,
  annotations: Annotation[],
  draftAnchor: Anchor | null = null,
) {
  const [selectionState, setSelectionState] = useState<SelectionState | null>(null)
  const [missing, setMissing] = useState<string[]>([])
  const ranges = useRef(new Map<string, Range>())
  const draftRangeRef = useRef<Range | null>(null)
  const suppress = useRef(false)
  const dragging = useRef(false)
  const latestAnnotations = useRef(annotations)
  latestAnnotations.current = annotations
  const visualKey = useMemo(
    () => JSON.stringify(annotations.map((a) => [a.id, a.color, a.anchor])),
    [annotations],
  )
  const draftKey = useMemo(() => (draftAnchor ? JSON.stringify(draftAnchor) : ''), [draftAnchor])

  useEffect(() => {
    if (!article.current) return
    const result = drawHighlights(article.current, latestAnnotations.current, draftAnchor)
    ranges.current = result.ranges
    setMissing(result.missing)
    draftRangeRef.current = draftAnchor ? resolveAnchorRange(article.current, draftAnchor) : null
    return () => {
      clearHighlights()
      ranges.current.clear()
      draftRangeRef.current = null
    }
  }, [article, source, visualKey, draftKey])

  useEffect(() => {
    let debounceTimer = 0
    let rafId = 0

    const syncSelection = () => {
      if (suppress.current || !article.current) return
      const selection = window.getSelection()
      if (!selection || selection.isCollapsed || selection.rangeCount !== 1) {
        setSelectionState(null)
        return
      }
      const anchor = selectionAnchor(article.current, selection)
      if (anchor) {
        const range = selection.getRangeAt(0).cloneRange()
        const focusEdge = selectionFocusEdge(selection, range)
        setSelectionState({ anchor, range, focusEdge })
      } else {
        setSelectionState(null)
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (!article.current || !article.current.contains(e.target as Node | null)) return
      if (e.pointerType === 'mouse' && e.button === 0) {
        dragging.current = true
        window.clearTimeout(debounceTimer)
        setSelectionState(null)
      }
    }

    const endDrag = () => {
      if (!dragging.current) return
      dragging.current = false
      window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(syncSelection)
    }

    const onSelectionChange = () => {
      if (suppress.current || !article.current || dragging.current) return
      const selection = window.getSelection()
      if (!selection || selection.isCollapsed) {
        window.clearTimeout(debounceTimer)
        setSelectionState(null)
        return
      }
      window.clearTimeout(debounceTimer)
      debounceTimer = window.setTimeout(syncSelection, 80)
    }

    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    window.addEventListener('blur', endDrag)
    document.addEventListener('selectionchange', onSelectionChange)
    return () => {
      window.clearTimeout(debounceTimer)
      window.cancelAnimationFrame(rafId)
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('pointercancel', endDrag)
      window.removeEventListener('blur', endDrag)
      document.removeEventListener('selectionchange', onSelectionChange)
    }
  }, [article])

  function dismiss() {
    setSelectionState(null)
    window.getSelection()?.removeAllRanges()
  }

  function locate(id: string) {
    const range = ranges.current.get(id)
    if (!range) return false
    setSelectionState(null)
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

  function getRange(id: string): Range | null {
    return ranges.current.get(id) ?? null
  }

  function resolveRange(anchor: Anchor): Range | null {
    return article.current ? resolveAnchorRange(article.current, anchor) : null
  }

  function getDraftRange(): Range | null {
    return draftRangeRef.current
  }

  return {
    selected: selectionState?.anchor ?? null,
    selectedRange: selectionState?.range ?? null,
    selectedFocusEdge: selectionState?.focusEdge ?? ('end' as const),
    missing,
    dismiss,
    locate,
    hitTest,
    getRange,
    resolveRange,
    getDraftRange,
  }
}
export type AnnotationLayer = ReturnType<typeof useAnnotationLayer>

export type PopoverMode =
  | { kind: 'idle' }
  | { kind: 'create'; anchor: Anchor }
  | { kind: 'view'; annotationId: string }
  | { kind: 'edit'; annotationId: string }

const INITIAL_POSITION: PopoverPosition = { visible: false, left: 0, top: 0, placement: 'center', arrowX: null }

export function SelectionPopover({
  layer,
  record,
  mode,
  setMode,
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
  disabled: boolean
  onSaveNew: (anchor: Anchor, note: string) => Promise<Annotation | null>
  onUpdate: (item: Annotation) => Promise<boolean>
  onRemove: (id: string) => Promise<boolean>
  onLocateInSidebar: () => void
}) {
  const activeItem =
    mode.kind === 'view' || mode.kind === 'edit'
      ? record.annotations.find((a) => a.id === mode.annotationId) ?? null
      : null

  const [note, setNote] = useState('')
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [pos, setPos] = useState<PopoverPosition>(INITIAL_POSITION)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const isBar = mode.kind === 'idle' && !!layer.selected
  const isComposer =
    mode.kind === 'create' ||
    (mode.kind === 'edit' && !!activeItem) ||
    (mode.kind === 'view' && !!activeItem)

  useEffect(() => {
    setError('')
    setPreview(false)
    if (mode.kind === 'create') {
      setNote('')
      requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }))
    } else if (mode.kind === 'edit' && activeItem) {
      setNote(activeItem.note)
      requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }))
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

  // Close composer cleanly when clicking outside unless user has unsaved edits.
  useEffect(() => {
    if (!isComposer) return
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null
      if (target && popoverRef.current?.contains(target)) return
      if (mode.kind === 'view') {
        setMode({ kind: 'idle' })
      } else if (mode.kind === 'create' && !note.trim()) {
        setMode({ kind: 'idle' })
      } else if (mode.kind === 'edit' && activeItem && note === activeItem.note) {
        setMode({ kind: 'idle' })
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [isComposer, mode.kind, note, activeItem?.note])

  useLayoutEffect(() => {
    if (!isBar && !isComposer) {
      setPos((prev) => (prev.visible ? INITIAL_POSITION : prev))
      return
    }

    const compute = () => {
      const el = popoverRef.current
      if (!el) return
      const box = el.getBoundingClientRect()
      if (!box.width || !box.height) return

      let targetRange: Range | null = null
      if (isBar) {
        targetRange = layer.selectedRange
      } else if (mode.kind === 'create') {
        targetRange = layer.getDraftRange() ?? layer.resolveRange(mode.anchor)
      } else if (activeItem) {
        targetRange = layer.getRange(activeItem.id) ?? layer.resolveRange(activeItem.anchor)
      }

      const topbar = document.querySelector<HTMLElement>('.topbar')
      const topSafe = (topbar ? topbar.getBoundingClientRect().bottom : 60) + 8
      const vw = document.documentElement.clientWidth || window.innerWidth
      const vh = window.visualViewport?.height ?? window.innerHeight
      const topOffset = window.visualViewport?.offsetTop ?? 0
      const preferBelow = window.matchMedia?.('(pointer: coarse)').matches ?? false

      const next = computePopoverPosition(
        rangeGeometry(targetRange),
        { width: box.width, height: box.height },
        { width: vw, height: vh, topSafe, topOffset },
        {
          mode: isBar ? 'bar' : 'composer',
          focusEdge: layer.selectedFocusEdge,
          preferBelow,
          keepVisibleWhenOffscreen: isComposer,
        },
      )

      setPos((prev) =>
        prev.visible === next.visible &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.placement === next.placement &&
        prev.arrowX === next.arrowX
          ? prev
          : next,
      )
    }

    compute()

    let raf = 0
    const schedule = () => {
      if (raf) return
      raf = window.requestAnimationFrame(() => {
        raf = 0
        compute()
      })
    }

    const observer = typeof ResizeObserver !== 'undefined' && popoverRef.current ? new ResizeObserver(schedule) : null
    if (observer && popoverRef.current) observer.observe(popoverRef.current)
    window.addEventListener('scroll', schedule, { passive: true, capture: true })
    window.addEventListener('resize', schedule, { passive: true })
    window.visualViewport?.addEventListener('resize', schedule, { passive: true })
    window.visualViewport?.addEventListener('scroll', schedule, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      observer?.disconnect()
      window.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('scroll', schedule)
    }
  }, [
    isBar,
    isComposer,
    mode,
    layer.selected,
    layer.selectedRange,
    layer.selectedFocusEdge,
    activeItem?.id,
    activeItem?.note,
    preview,
    error,
  ])

  const posStyle = {
    left: pos.left + 'px',
    top: pos.top + 'px',
    visibility: pos.visible ? ('visible' as const) : ('hidden' as const),
  }

  const arrowEl =
    pos.arrowX !== null && (pos.placement === 'top' || pos.placement === 'bottom') ? (
      <span className={'popover-arrow is-' + pos.placement} style={{ left: pos.arrowX + 'px' }} aria-hidden="true" />
    ) : null

  if (mode.kind === 'edit' && activeItem) {
    const submitEdit = async () => {
      if (disabled || saving) return
      setSaving(true)
      setError('')
      const next: Annotation = {
        ...activeItem,
        note,
        updated_at: new Date().toISOString(),
      }
      const ok = await onUpdate(next)
      setSaving(false)
      if (ok) setMode({ kind: 'idle' })
      else setError('保存未确认，请检查同步状态后重试。')
    }

    return (
      <div
        ref={popoverRef}
        className="selection-popover is-composer"
        data-placement={pos.placement}
        style={posStyle}
        role="dialog"
        aria-label="编辑收藏与笔记"
      >
        {arrowEl}
        <div className="popover-inner">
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
              rows={3}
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
              <button type="button" className="quiet compact-btn" onClick={() => setMode({ kind: 'idle' })}>
                取消
              </button>
              <button type="button" className="primary compact-btn" disabled={disabled || saving} onClick={() => void submitEdit()}>
                保存
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (mode.kind === 'view' && activeItem) {
    return (
      <div
        ref={popoverRef}
        className="selection-popover is-composer"
        data-placement={pos.placement}
        style={posStyle}
        role="dialog"
        aria-label="查看收藏与笔记"
      >
        {arrowEl}
        <div className="popover-inner">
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
                className="primary compact-btn"
                disabled={disabled}
                onClick={() => setMode({ kind: 'edit', annotationId: activeItem.id })}
              >
                <IconEdit size={13} />
                <span>{activeItem.note.trim() ? '编辑笔记' : '记笔记'}</span>
              </button>
            </div>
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
      const created = await onSaveNew(mode.anchor, note)
      setSaving(false)
      if (created) setMode({ kind: 'idle' })
      else setError('保存未确认，请检查同步状态后重试。')
    }

    return (
      <div
        ref={popoverRef}
        className="selection-popover is-composer"
        data-placement={pos.placement}
        style={posStyle}
        role="dialog"
        aria-label="收藏并记笔记"
      >
        {arrowEl}
        <div className="popover-inner">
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
              rows={3}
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
          {error && <p className="notice error">{error}</p>}
          <div className="popover-foot">
            <span className="muted popover-hint">支持 Markdown</span>
            <div className="popover-foot-right">
              <button type="button" className="quiet compact-btn" onClick={() => setMode({ kind: 'idle' })}>
                取消
              </button>
              <button type="button" className="primary compact-btn" disabled={disabled || saving} onClick={() => void submitCreate()}>
                保存收藏
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!layer.selected) return null
  const anchor = layer.selected
  const existing = record.annotations.find((a) => JSON.stringify(a.anchor) === JSON.stringify(anchor))

  return (
    <div
      ref={popoverRef}
      className="selection-popover is-bar"
      data-placement={pos.placement}
      style={posStyle}
      role="region"
      aria-label="选中文字操作"
      onMouseDown={(e) => e.preventDefault()}
    >
      {arrowEl}
      {existing ? (
        <>
          <button
            type="button"
            className="selection-bar-btn is-primary"
            disabled={disabled}
            onClick={() => {
              layer.dismiss()
              setMode({ kind: 'edit', annotationId: existing.id })
            }}
          >
            <IconEdit size={13} />
            <span>{existing.note.trim() ? '编辑笔记' : '记笔记'}</span>
          </button>
          <span className="selection-bar-divider" aria-hidden="true" />
          <button
            type="button"
            className="selection-bar-btn is-danger"
            disabled={disabled}
            onClick={() => {
              if (!existing.note.trim() || window.confirm('取消收藏这段内容及其对应笔记？')) {
                void onRemove(existing.id).then((ok) => {
                  if (ok) layer.dismiss()
                })
              }
            }}
          >
            <IconTrash size={13} />
            <span>取消收藏</span>
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="selection-bar-btn"
            disabled={disabled}
            onClick={() => {
              void onSaveNew(anchor, '')
            }}
          >
            <IconBookmark size={13} />
            <span>收藏</span>
          </button>
          <span className="selection-bar-divider" aria-hidden="true" />
          <button
            type="button"
            className="selection-bar-btn is-primary"
            disabled={disabled}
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
      <button type="button" className="icon-btn selection-bar-close" onClick={() => layer.dismiss()} aria-label="关闭">
        <IconClose size={13} />
      </button>
    </div>
  )
}

export function ClipItemCard({
  annotation,
  variant,
  disabled,
  missing = false,
  locateTo,
  onLocate,
  onSave,
  onRemove,
  confirmMessage = '取消收藏这段内容及其对应笔记？',
}: {
  annotation: Annotation
  variant: 'sidebar' | 'center'
  disabled: boolean
  missing?: boolean
  locateTo?: string
  onLocate?: () => boolean
  onSave: (next: Annotation) => Promise<boolean>
  onRemove: () => Promise<boolean>
  confirmMessage?: string
}) {
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState(annotation.note)
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [error, setError] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const quote = annotation.anchor.quote
  const isLongQuote =
    quote.length > (variant === 'center' ? 220 : 140) ||
    quote.split(/\r?\n/).length > (variant === 'center' ? 4 : 3)

  useEffect(() => {
    if (!editing) {
      setNote(annotation.note)
      setPreview(false)
    }
  }, [annotation, editing])

  useEffect(() => {
    if (editing && !preview) {
      requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }))
    }
  }, [editing, preview])

  async function handleSave() {
    if (disabled || saving) return
    setSaving(true)
    setError('')
    const next: Annotation = {
      ...annotation,
      note,
      updated_at: new Date().toISOString(),
    }
    const ok = await onSave(next)
    setSaving(false)
    if (ok) setEditing(false)
    else setError('保存未确认，请检查同步状态后重试。')
  }

  return (
    <article className={'clip-card ' + (variant === 'center' ? 'is-center' : 'is-sidebar')}>
      <div className="clip-card-head">
        <div className="clip-card-meta">
          <span className="clip-kind-badge">
            <IconBookmark size={11} filled />
            <span>原文摘录</span>
          </span>
          {variant === 'center' && (
            <span className="clip-card-date tabular">{(annotation.updated_at ?? annotation.created_at).slice(0, 10)}</span>
          )}
        </div>
        {!editing && (
          <div className="clip-card-tools">
            {locateTo && (
              <Link className="quiet compact-btn link-button" to={locateTo}>
                <IconLocate size={13} />
                <span>定位原文</span>
              </Link>
            )}
            {!locateTo && onLocate && (
              <button
                type="button"
                className="quiet compact-btn"
                disabled={missing}
                onClick={() => {
                  if (!onLocate()) setError('无法准确定位原文')
                }}
              >
                <IconLocate size={12} />
                <span>定位</span>
              </button>
            )}
            <button
              type="button"
              className="quiet compact-btn"
              disabled={disabled}
              onClick={() => {
                setNote(annotation.note)
                setPreview(false)
                setError('')
                setEditing(true)
              }}
            >
              <IconEdit size={variant === 'center' ? 13 : 12} />
              <span>编辑</span>
            </button>
            <button
              type="button"
              className="quiet danger-quiet compact-btn"
              disabled={disabled}
              onClick={() => {
                if (window.confirm(confirmMessage)) void onRemove()
              }}
            >
              <IconTrash size={variant === 'center' ? 13 : 12} />
              <span>删除</span>
            </button>
          </div>
        )}
      </div>

      <div className="clip-source-zone">
        <blockquote className={'clip-source-quote' + (isLongQuote && !expanded ? ' is-collapsed' : '')}>
          {quote}
        </blockquote>
        {isLongQuote && (
          <button type="button" className="clip-expand-btn" onClick={() => setExpanded((v) => !v)}>
            {expanded ? '收起原文' : '展开完整原文'}
          </button>
        )}
        {missing && <p className="muted clip-missing-tip">原文已变更或定位不唯一，保留摘录内容。</p>}
      </div>

      {editing ? (
        <div className="clip-note-zone is-editing">
          <div className="clip-note-zone-head">
            <span className="clip-note-label">
              <IconEdit size={12} />
              <span>我的笔记</span>
            </span>
            <button type="button" className="quiet compact-btn" onClick={() => setPreview((v) => !v)}>
              {preview ? '编辑' : '预览'}
            </button>
          </div>
          {preview ? (
            <div className="clip-note-preview">
              <SafeNoteMarkdown text={note} emptyText="（暂未输入笔记）" />
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              aria-label="对应笔记"
              placeholder="记录对这段内容的理解、重点或疑问…（Ctrl + Enter 保存）"
              rows={variant === 'center' ? 4 : 3}
              maxLength={4000}
              value={note}
              disabled={disabled || saving}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault()
                  void handleSave()
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  setEditing(false)
                }
              }}
            />
          )}
          {error && <p className="notice error">{error}</p>}
          <div className="clip-edit-actions">
            <span className="muted popover-hint">支持 Markdown</span>
            <div className="clip-edit-btns">
              <button type="button" className="quiet compact-btn" onClick={() => setEditing(false)}>
                取消
              </button>
              <button
                type="button"
                className="primary compact-btn"
                disabled={disabled || saving}
                onClick={() => void handleSave()}
              >
                保存笔记
              </button>
            </div>
          </div>
        </div>
      ) : annotation.note.trim() ? (
        <div className="clip-note-zone">
          <div className="clip-note-zone-head">
            <span className="clip-note-label">
              <IconEdit size={12} />
              <span>我的笔记</span>
            </span>
          </div>
          <div className="clip-note-body">
            <SafeNoteMarkdown text={annotation.note} />
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="clip-note-prompt"
          disabled={disabled}
          onClick={() => {
            setNote('')
            setPreview(false)
            setError('')
            setEditing(true)
          }}
        >
          <IconEdit size={13} />
          <span>添加对这段原文的笔记（支持 Markdown）…</span>
        </button>
      )}

      {!editing && error && <p className="notice error">{error}</p>}
    </article>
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

  if (!record.note.trim()) return null

  return (
    <div className="clip-card is-sidebar legacy-card">
      <div className="clip-card-head">
        <span className="badge badge-neutral">历史整篇笔记</span>
        {!editing && (
          <div className="clip-card-tools">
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
        )}
      </div>
      {editing ? (
        <div className="clip-note-zone is-editing">
          <textarea value={draft} rows={4} maxLength={32000} disabled={disabled} onChange={(e) => setDraft(e.target.value)} />
          <div className="clip-edit-actions">
            <span className="muted popover-hint">支持 Markdown</span>
            <div className="clip-edit-btns">
              <button type="button" className="quiet compact-btn" onClick={() => setEditing(false)}>
                取消
              </button>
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
            </div>
          </div>
        </div>
      ) : (
        <div className="clip-note-zone">
          <div className="clip-note-body">
            <SafeNoteMarkdown text={record.note} />
          </div>
        </div>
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
        <ClipItemCard
          key={a.id}
          annotation={a}
          variant="sidebar"
          missing={layer.missing.includes(a.id)}
          disabled={!editable}
          onLocate={() => layer.locate(a.id)}
          confirmMessage="删除这条收藏及其对应笔记？"
          onSave={(item) =>
            learning.updatePersonal(id, record, {
              annotations: record.annotations.map((x) => (x.id === item.id ? item : x)),
            })
          }
          onRemove={() =>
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
