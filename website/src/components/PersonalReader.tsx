import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link } from 'react-router-dom'
import type { LearningController } from '../lib/useLearning.ts'
import { personalOf } from '../lib/progress.ts'
import { COLORS, nextReview, type Anchor, type Annotation, type Color, type Personal } from '../lib/personal.ts'
import { clearHighlights, drawHighlights, scrollToRange, selectionAnchor, supportsHighlights } from '../lib/annotation-dom.ts'
import { today } from '../lib/metadata.ts'

export const COLOR_LABELS: Record<Color, string> = { yellow: '黄色', green: '绿色', blue: '蓝色', pink: '粉色', underline: '划线' }
export const canEdit = (learning: LearningController) => !learning.busy && (!!learning.connection || !learning.localError)
export const scopeOf = (learning: LearningController) => learning.connection
  ? learning.connection.login + '/' + learning.connection.repo + ':' + learning.connection.repoId : 'local'
export function FavoriteButton({ id, learning }: { id: string; learning: LearningController }) {
  const record = personalOf(learning.store, id)
  return <button className={'favorite-btn ' + (record.favorite ? 'favorited' : '')} type="button"
    aria-pressed={record.favorite} disabled={!canEdit(learning)}
    onClick={() => void learning.updatePersonal(id, record, { favorite: !record.favorite, favorite_at: record.favorite ? null : new Date().toISOString() })}>
    <span aria-hidden="true">{record.favorite ? '★' : '☆'}</span> {record.favorite ? '已收藏' : '收藏'}
  </button>
}

export function useAnnotationLayer(article: RefObject<HTMLElement | null>, source: string, annotations: Annotation[]) {
  const [selected, setSelected] = useState<Anchor | null>(null)
  const [missing, setMissing] = useState<string[]>([])
  const ranges = useRef(new Map<string, Range>())
  const suppress = useRef(false)
  useEffect(() => {
    if (!article.current) return
    const result = drawHighlights(article.current, annotations)
    ranges.current = result.ranges
    setMissing(result.missing)
    return () => { clearHighlights(); ranges.current.clear() }
  }, [article, source, annotations])
  useEffect(() => {
    const onSelection = () => {
      if (suppress.current || !article.current) return
      const selection = window.getSelection()
      const anchor = selectionAnchor(article.current, selection)
      if (anchor) setSelected(anchor)
      else if (selection && !selection.isCollapsed) setSelected(null)
      // Keep a captured quote while keyboard/pointer focus moves to its toolbar.
    }
    document.addEventListener('selectionchange', onSelection)
    return () => document.removeEventListener('selectionchange', onSelection)
  }, [article])
  function dismiss() { setSelected(null); window.getSelection()?.removeAllRanges() }
  function locate(id: string) {
    const range = ranges.current.get(id)
    if (!range) return false
    setSelected(null)
    suppress.current = true
    scrollToRange(range, !supportsHighlights())
    window.setTimeout(() => { suppress.current = false }, 250)
    return true
  }
  return { selected, missing, dismiss, locate }
}
export type AnnotationLayer = ReturnType<typeof useAnnotationLayer>

export function SelectionTools({ layer, disabled, onAdd }: { layer: AnnotationLayer; disabled: boolean; onAdd: (anchor: Anchor, color: Color, edit: boolean) => void }) {
  if (!layer.selected) return null
  const anchor = layer.selected
  return <div className="annotation-tools" role="region" aria-label="选中文字的标注操作">
    <div className="annotation-selection" title={anchor.quote}>已选：{anchor.quote}</div>
    <div className="annotation-tool-buttons">
      {COLORS.map(color => <button type="button" key={color} className={'annotation-color color-' + color}
        aria-label={'添加' + COLOR_LABELS[color] + (color === 'underline' ? '' : '高亮')} title={COLOR_LABELS[color]}
        disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={() => onAdd(anchor, color, false)}>
        {color === 'underline' ? <span className="underline-icon">U</span> : <span className="swatch" />}
      </button>)}
      <button type="button" disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={() => onAdd(anchor, 'yellow', true)}>＋ 批注</button>
      <button type="button" onClick={() => layer.dismiss()} aria-label="取消选中">关闭</button>
    </div>
  </div>
}

function NoteEditor({ id, record, learning }: { id: string; record: Personal; learning: LearningController }) {
  const [draft, setDraft] = useState(record.note)
  const [baseline, setBaseline] = useState(record.note)
  const [preview, setPreview] = useState(false)
  const attempted = useRef<string | null>(null)
  const dirty = draft !== baseline
  const conflict = record.note !== baseline && record.note !== draft
  const editable = canEdit(learning)
  useEffect(() => {
    if (record.note === baseline) return
    if (!dirty || draft === record.note) {
      setDraft(record.note); setBaseline(record.note); attempted.current = null
    }
  }, [record.note, baseline, draft, dirty])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  async function save() {
    if (!dirty || !editable || conflict) return
    const value = draft
    attempted.current = value
    if (await learning.updatePersonal(id, { ...record, note: baseline }, { note: value })) {
      setBaseline(value)
    }
  }
  useEffect(() => {
    if (!dirty || !editable || conflict || attempted.current === draft) return
    const timer = window.setTimeout(() => void save(), learning.connection ? 2500 : 900)
    return () => window.clearTimeout(timer)
  }, [draft, baseline, dirty, editable, conflict, learning.connection, record])
  return <section className="personal-pane">
    <div className="personal-pane-head"><h3>文档笔记</h3><button type="button" onClick={() => setPreview(!preview)}>{preview ? '编辑' : '预览'}</button></div>
    <p className="muted">支持 Markdown。输入后自动保存，也可立即保存；离开页面前请确认已保存。</p>
    {preview ? <div className="markdown note-preview"><Markdown skipHtml remarkPlugins={[remarkGfm]} components={{
      a: ({children}) => <span>{children}</span>, img: ({alt}) => <span>[图片：{alt ?? ''}]</span>,
    }}>{draft || '（暂无笔记）'}</Markdown></div> :
      <textarea aria-label="文档笔记" value={draft} maxLength={32000} rows={10}
        disabled={!editable} placeholder="记录核心概念、代码示例、实践经验、面试要点…"
        onChange={e => { attempted.current = null; setDraft(e.target.value) }}
        onBlur={() => { if (attempted.current !== draft) void save() }} />}
    {conflict && <p className="notice error">远端或其他标签页的笔记已变化。当前草稿未覆盖远端，请先复制草稿，再载入最新笔记。</p>}
    <div className="personal-pane-head">
      <span className="muted" role="status">{dirty ? '未保存' : '已保存'} · {draft.length}/32000</span>
      <button type="button" disabled={!dirty || !editable || conflict} onClick={() => void save()}>保存</button>
    </div>
    {conflict && <div className="actions"><button type="button" onClick={() => { if (window.confirm('放弃当前草稿并载入最新笔记？')) {setDraft(record.note);setBaseline(record.note);attempted.current=null} }}>载入最新</button></div>}
    {dirty && !conflict && attempted.current === draft && !learning.busy && <p className="notice error">本次保存未确认，请查看错误提示并手动重试。</p>}
  </section>
}

function AnnotationItem({ annotation, missing, disabled, locate, change, remove, autoEdit }: {
  annotation: Annotation; missing: boolean; disabled: boolean; locate: () => boolean;
  change: (item: Annotation) => Promise<boolean>; remove: () => Promise<boolean>; autoEdit: boolean
}) {
  const [draft, setDraft] = useState<Annotation | null>(autoEdit ? annotation : null)
  const [baseline, setBaseline] = useState(annotation)
  const [error, setError] = useState('')
  const editing = draft !== null
  const conflict = editing && JSON.stringify(baseline) !== JSON.stringify(annotation)
  async function save() {
    if (!draft || conflict) return
    if (await change(draft)) { setDraft(null); setError('') }
    else setError('保存未确认，请刷新记录后重试。')
  }
  return <div className="personal-annotation">
    <blockquote className={'quote-color color-' + annotation.color}>{annotation.anchor.quote}</blockquote>
    {missing && <p className="muted">原文已变更或定位不唯一，保留摘录，未错误附着。</p>}
    {editing && draft ? <div className="annotation-edit">
      <label className="field"><span>标注样式</span><select aria-label="标注样式" value={draft.color}
        onChange={e => setDraft({ ...draft, color: e.target.value as Color })} disabled={disabled}>
        {COLORS.map(c => <option key={c} value={c}>{COLOR_LABELS[c]}</option>)}
      </select></label>
      <textarea aria-label="段落批注" placeholder="记录对这一段的理解或问题…" rows={4} maxLength={4000}
        value={draft.note} disabled={disabled} onChange={e => setDraft({ ...draft, note: e.target.value })} />
      {conflict && <p className="notice error">该批注已在其他位置修改，请取消编辑后重新打开。</p>}
      <div className="actions"><button type="button" disabled={disabled || conflict} onClick={() => void save()}>保存批注</button><button type="button" onClick={() => setDraft(null)}>取消</button></div>
    </div> : annotation.note && <p className="personal-note-text">{annotation.note}</p>}
    {error && <p className="notice error">{error}</p>}
    <div className="actions annotation-actions">
      <button type="button" disabled={missing} onClick={() => {if(!locate()) setError('无法准确定位原文')}}>定位</button>
      {!editing && <button type="button" disabled={disabled} onClick={() => {setBaseline(annotation);setDraft(annotation);setError('')}}>编辑</button>}
      <button type="button" disabled={disabled} onClick={() => {if(window.confirm('删除此标注及其批注？')) void remove()}}>删除</button>
    </div>
  </div>
}

export function PersonalAnnotations({ id, record, learning, layer, editId }: {
  id: string; record: Personal; learning: LearningController; layer: AnnotationLayer; editId: string
}) {
  const editable = canEdit(learning)
  return <section className="personal-pane">
    <h3>高亮与批注 · {record.annotations.length}</h3>
    <p className="muted">选中正文单个段落内的文字即可添加；暂不支持跨段落、公式和独立代码块。</p>
    {!supportsHighlights() && <p className="notice">此浏览器不支持持续显示彩色高亮。摘录、批注及定位仍可使用，建议更新浏览器。</p>}
    {!record.annotations.length && <p className="muted">暂无标注。</p>}
    {record.annotations.map(a => <AnnotationItem key={a.id} annotation={a} missing={layer.missing.includes(a.id)}
      disabled={!editable} locate={() => layer.locate(a.id)} autoEdit={editId === a.id}
      change={item => learning.updatePersonal(id, record, { annotations: record.annotations.map(x => x.id === item.id ? item : x) })}
      remove={() => learning.updatePersonal(id, record, { annotations: record.annotations.filter(x => x.id !== a.id) })} />)}
  </section>
}

export function PersonalOrganize({ id, record, learning }: { id: string; record: Personal; learning: LearningController }) {
  const [tag, setTag] = useState('')
  const editable = canEdit(learning)
  async function addTag() {
    const value = tag.trim()
    if (!value || record.tags.includes(value) || record.tags.length >= 30) return
    if (await learning.updatePersonal(id, record, { tags: [...record.tags, value] })) setTag('')
  }
  return <section className="personal-pane">
    <h3>个人标签</h3>
    <div className="personal-tags">{record.tags.map(t => <span className="personal-tag" key={t}>{t}
      <button type="button" disabled={!editable} aria-label={'移除标签 ' + t}
        onClick={() => void learning.updatePersonal(id, record, { tags: record.tags.filter(x => x !== t) })}>×</button>
    </span>)}</div>
    <form className="personal-tag-form" onSubmit={e => {e.preventDefault();void addTag()}}>
      <input aria-label="新标签" maxLength={40} value={tag} onChange={e => setTag(e.target.value)} placeholder="如：面试重点" />
      <button type="submit" disabled={!editable || !tag.trim() || record.tags.includes(tag.trim()) || record.tags.length >= 30}>添加</button>
    </form>
    <h3>复习计划</h3>
    <p className="muted">{record.review_due ? '下次复习：' + record.review_due + (record.review_due <= today() ? '（已到期）' : '') : '尚未加入复习计划'}</p>
    <div className="actions">
      {!record.review_due ? <button type="button" disabled={!editable} onClick={() => void learning.updatePersonal(id, record, nextReview(record, false))}>加入复习</button> : <>
        <button type="button" disabled={!editable} onClick={() => void learning.updatePersonal(id, record, nextReview(record, true))}>掌握，延长间隔</button>
        <button type="button" disabled={!editable} onClick={() => void learning.updatePersonal(id, record, nextReview(record, false))}>需要再看</button>
        <button type="button" disabled={!editable} onClick={() => void learning.updatePersonal(id, record, {review_due:null,review_stage:0})}>移出计划</button>
      </>}
    </div>
    <Link to="/personal/review">查看复习中心</Link>
  </section>
}
export { NoteEditor }

export function getPosition(article: HTMLElement): NonNullable<Personal['resume']> {
  const total = document.documentElement.scrollHeight - window.innerHeight
  const percent = total > 0 ? Math.max(0, Math.min(100, Math.round(100 * window.scrollY / total))) : 0
  let heading = ''
  for (const h of article.querySelectorAll<HTMLElement>('h2[id],h3[id],h4[id]')) {
    if (h.getBoundingClientRect().top > 145) break
    heading = h.id
  }
  return { heading, percent }
}
export function restorePosition(article: HTMLElement, position: NonNullable<Personal['resume']>) {
  const headings = Array.from(article.querySelectorAll<HTMLElement>('h2[id],h3[id],h4[id]'))
  const index = headings.findIndex(h => h.id === position.heading)
  const total = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  let top = total * position.percent / 100
  if (index >= 0) {
    const start = headings[index].getBoundingClientRect().top + window.scrollY - 125
    const end = index + 1 < headings.length ? headings[index+1].getBoundingClientRect().top + window.scrollY - 125 : total
    if (top < start - 25 || top > end + 25) top = start
  }
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
}

export function useReadingHistory(id: string, article: RefObject<HTMLElement | null>, learning: LearningController) {
  const scope = scopeOf(learning)
  const latest = useRef(learning)
  latest.current = learning
  useEffect(() => {
    let disposed = false, visitTimer = 0, scrollTimer = 0, lastWrite = 0
    const opened = Date.now()
    function interacting() {
      const active = document.activeElement as HTMLElement | null
      return !!active?.closest('textarea,input,select,[contenteditable="true"]') ||
        (!!window.getSelection() && !window.getSelection()!.isCollapsed)
    }
    async function visit() {
      if (disposed) return
      const ctl = latest.current
      if (scopeOf(ctl) !== scope || (!ctl.connection && ctl.localError)) return
      if (ctl.busy || interacting()) { visitTimer = window.setTimeout(() => void visit(), 2000); return }
      const record = personalOf(ctl.store, id)
      if (await ctl.updatePersonal(id, record, { last_read: new Date().toISOString() })) lastWrite = Date.now()
    }
    async function saveScroll() {
      if (disposed || !article.current) return
      const ctl = latest.current
      if (scopeOf(ctl) !== scope || (!ctl.connection && ctl.localError)) return
      if (ctl.busy || interacting()) { scrollTimer = window.setTimeout(() => void saveScroll(), 2000); return }
      const record = personalOf(ctl.store,id), resume = getPosition(article.current)
      if (record.resume && record.resume.heading === resume.heading && Math.abs(record.resume.percent - resume.percent) < 3) return
      const remaining = ctl.connection ? 30000 - (Date.now() - lastWrite) : 0
      if (remaining > 0) { scrollTimer = window.setTimeout(() => void saveScroll(), remaining); return }
      if (await ctl.updatePersonal(id, record, { resume, last_read: new Date().toISOString() })) lastWrite = Date.now()
    }
    const onScroll = () => {
      if (Date.now() - opened < 1800) return
      window.clearTimeout(scrollTimer)
      scrollTimer = window.setTimeout(() => void saveScroll(), latest.current.connection ? 6000 : 1000)
    }
    visitTimer = window.setTimeout(() => void visit(), 2000)
    window.addEventListener('scroll',onScroll,{passive:true})
    return () => {
      disposed=true;window.clearTimeout(visitTimer);window.clearTimeout(scrollTimer)
      window.removeEventListener('scroll',onScroll)
    }
  }, [id, article, scope])
}
export function ReadingPosition({ id, article, record, learning }: { id: string; article: RefObject<HTMLElement | null>; record: Personal; learning: LearningController }) {
  return <div className="reading-position">
    {record.resume && <button type="button" onClick={() => {if(article.current && record.resume) restorePosition(article.current, record.resume)}}>继续上次阅读 · {record.resume.percent}%</button>}
    <button type="button" disabled={!canEdit(learning)} onClick={() => {
      if (article.current) void learning.updatePersonal(id, record, {resume:getPosition(article.current),last_read:new Date().toISOString()})
    }}>保存当前阅读位置</button>
    <span className="muted">{record.last_read ? '最近阅读：'+new Date(record.last_read).toLocaleString('zh-CN') : '阅读位置在停留后自动保存'}</span>
  </div>
}
export function usePersonalRecord(learning: LearningController, id: string) {
  return useMemo(() => personalOf(learning.store,id),[learning.store,id])
}
