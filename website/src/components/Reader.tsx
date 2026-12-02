import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import { fetchRemoteFile, saveProgress } from '../lib/github.ts'
import { MASTERY, readProgress, sameProgress, splitFrontMatter, today, type Mastery, type Progress } from '../lib/metadata.ts'
import { BRANCH, docRoute, encodePath, GITHUB, resolveDocLink, resolveImage } from '../lib/paths.ts'
import type { Auth, Entry } from '../types.ts'

const BASE = import.meta.env.BASE_URL
type Props = { entry: Entry; auth: Auth | null; known: ReadonlySet<string>; onProgress: (path: string, progress: Progress) => void; compact?: boolean }
type Loaded = { content: string; baseline: Progress; editable: boolean }
const message = (error: unknown) => error instanceof Error ? error.message : '操作失败'

export default function Reader({ entry, auth, known, onProgress, compact = false }: Props) {
  const path = entry.path, token = auth?.token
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
    setLoading(true); setError(''); setStatus(''); setCommit(null); setSaving(false); setLoaded(null); setDraft(null)
    async function load() {
      try {
        let content: string, editable = false, warning = ''
        if (token) {
          try { content = (await fetchRemoteFile(path, token, controller.signal)).content; editable = true }
          catch (e) {
            if (controller.signal.aborted) return
            warning = '无法获取 GitHub 最新文件，当前仅可阅读已发布版本。' + message(e)
            content = await published()
          }
        } else content = await published()
        const baseline = readProgress(content)
        if (controller.signal.aborted || run !== generation.current) return
        setLoaded({ content, baseline, editable }); setDraft({ ...baseline }); setError(warning)
        if (editable) onProgress(path, baseline)
      } catch (e) { if (!controller.signal.aborted) setError(message(e)) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }
    async function published() {
      const response = await fetch(BASE + encodePath(path), { signal: controller.signal, cache: 'no-cache' })
      if (!response.ok) throw new Error('无法读取已发布教程（HTTP ' + response.status + '）')
      return response.text()
    }
    void load()
    return () => { controller.abort(); generation.current++ }
  }, [path, token, revision, onProgress])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function edit(patch: Partial<Progress>) {
    setDraft(old => old ? { ...old, ...patch } : old)
    setStatus(''); setCommit(null)
  }
  async function save() {
    if (!loaded?.editable || !draft || !token || !dirty || saving) return
    const run = generation.current
    const value = { ...draft }
    setSaving(true); setError(''); setStatus(''); setCommit(null)
    try {
      const result = await saveProgress(path, token, loaded.baseline, value)
      const progress = readProgress(result.content)
      onProgress(path, progress)
      if (run !== generation.current) return
      setLoaded({ content: result.content, baseline: progress, editable: true })
      setDraft({ ...progress }); setCommit(result.commit)
      setStatus(result.commit ? '已提交到 GitHub，网站发布由 Actions 自动更新。' : '没有需要提交的修改。')
    } catch (e) { if (run === generation.current) setError(message(e)) }
    finally { if (run === generation.current) setSaving(false) }
  }
  function reload() {
    if (dirty && !window.confirm('重新加载将丢弃未保存的学习记录，是否继续？')) return
    setRevision(n => n + 1)
  }
  const body = useMemo(() => loaded ? splitFrontMatter(loaded.content).body : '', [loaded])
  return <section className={compact ? 'reader compact-reader' : 'reader'}>
    <div className="reader-top">
      <div className="eyebrow">{entry.module} / {entry.id} · {entry.priority}</div>
      {!compact && <h1>{entry.title}</h1>}
      <a href={GITHUB + '/blob/' + BRANCH + '/' + encodePath(path)} target="_blank" rel="noreferrer">查看 GitHub 原文 ↗</a>
    </div>
    {loading && <p className="notice" role="status">正在读取教程……</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {draft && loaded && <div className="learning-card">
      <div className="section-heading"><h2>学习记录</h2><button className="quiet" type="button" onClick={reload} disabled={saving}>重新加载</button></div>
      {!auth && <p className="muted">当前为只读模式。<Link to="/settings">连接 GitHub</Link> 后可保存学习记录。</p>}
      {auth && !loaded.editable && <p className="muted">请检查 GitHub 授权并重新加载。</p>}
      <fieldset disabled={!loaded.editable || saving}>
        <div className="fields">
          <label className="field">阅读日期<input type="date" value={draft.read_date ?? ''} onChange={e => edit({ read_date: e.target.value || null })}/></label>
          <div className="field">阅读状态<label className="check"><input type="checkbox" checked={draft.is_read} onChange={e => edit({ is_read: e.target.checked, ...(e.target.checked && !draft.read_date ? { read_date: today() } : {}) })}/>{draft.is_read ? '已读' : '未读'}</label></div>
          <label className="field">掌握程度<select value={draft.mastery ?? ''} onChange={e => edit({ mastery: (e.target.value || null) as Mastery | null })}><option value="">尚未评估</option>{MASTERY.map(m => <option key={m} value={m}>{m}</option>)}</select></label>
        </div>
        <div className="actions"><button type="button" className="primary" disabled={!dirty || saving} onClick={() => void save()}>{saving ? '正在提交…' : '保存学习记录'}</button><button type="button" className="quiet" disabled={!dirty} onClick={() => { setDraft({ ...loaded.baseline }); setStatus(''); setCommit(null) }}>撤销修改</button>{dirty && <span className="muted">尚未保存</span>}</div>
      </fieldset>
      {status && <p className="notice success" role="status">{status} {commit && <a href={GITHUB + '/commit/' + encodeURIComponent(commit)} target="_blank" rel="noreferrer">查看 Commit ↗</a>}</p>}
    </div>}
    {!loading && !loaded && <button onClick={reload}>重试</button>}
    {!compact && loaded && <DocumentBody source={body} path={path} known={known}/>}
  </section>
}

function DocumentBody({ source, path, known }: { source: string; path: string; known: ReadonlySet<string> }) {
  const article = useRef<HTMLElement>(null)
  const location = useLocation()
  const [headings, setHeadings] = useState<{id:string; text:string; level:number}[]>([])
  // The first title is already shown in the reader header; preserve remaining Markdown.
  const text = source.replace(/^\s*# [^\r\n]+\r?\n/, '')
  useEffect(() => {
    const elements = Array.from(article.current?.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id], h4[id]') ?? [])
    setHeadings(elements.map(h => ({ id: h.id, text: h.textContent ?? '', level: Number(h.tagName.slice(1)) })))
  }, [text, path])
  useEffect(() => {
    if (!location.hash) { window.scrollTo(0, 0); return }
    let id: string
    try { id = decodeURIComponent(location.hash.slice(1)) } catch { return }
    const handle = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(handle)
  }, [location.hash, path, text])
  return <div className="document-layout">
    <article ref={article} className="markdown">
      <Markdown skipHtml remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeSlug, [rehypeKatex, { trust: false, strict: 'warn' }]]} components={{
        a: ({ href = '', children }) => {
          if (!href) return <span>{children}</span>
          const target = resolveDocLink(href, path, known)
          if (!target) return <span>{children}</span>
          return target.kind === 'route' ? <Link to={target.url}>{children}</Link> : <a href={target.url} target="_blank" rel="noreferrer">{children}</a>
        },
        img: ({ src, alt }) => {
          const target = typeof src === 'string' ? resolveImage(src, path, BASE) : undefined
          return target ? <img src={target} alt={alt ?? ''} loading="lazy" decoding="async"/> : <span className="muted">[图片：{alt || '外部资源，请查看 GitHub 原文'}]</span>
        },
        table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
      }}>{text}</Markdown>
    </article>
    <aside className="toc"><h3>本页目录</h3><nav aria-label="文章目录">{headings.map(h => <Link key={h.id} to={docRoute(path) + '#' + encodeURIComponent(h.id)} className={'toc-level-' + h.level}>{h.text}</Link>)}</nav></aside>
  </div>
}
