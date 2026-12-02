import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Reader from './components/Reader.tsx'
import Stats, { groups } from './components/Stats.tsx'
import {
  BrandMark,
  IconArrowLeft,
  IconBook,
  IconChart,
  IconCheck,
  IconChevronRight,
  IconClose,
  IconExternal,
  IconGithub,
  IconHome,
  IconMenu,
  IconMoon,
  IconPanelLeft,
  IconSearch,
  IconSettings,
  IconShield,
  IconSun,
} from './components/Icons.tsx'
import { verifyToken } from './lib/github.ts'
import { MASTERY, type Progress } from './lib/metadata.ts'
import { docRoute, GITHUB } from './lib/paths.ts'
import type { Auth, Catalog, Entry } from './types.ts'

const BASE = import.meta.env.BASE_URL
const errorMessage = (e: unknown) => (e instanceof Error ? e.message : '请求失败')

const PRIORITY_CLASS: Record<string, string> = {
  P0: 'badge badge-p0',
  P1: 'badge badge-p1',
  P2: 'badge badge-p2',
}

function masteryBadgeClass(mastery: Progress['mastery']) {
  if (mastery === '精通') return 'badge badge-mastery-high'
  if (mastery === '熟悉') return 'badge badge-mastery-mid'
  if (mastery === '了解') return 'badge badge-mastery-low'
  return 'badge badge-neutral'
}

function splitModuleLabel(name: string) {
  const m = /^(\d{2})\.\s*(.+)$/.exec(name)
  return m ? { num: m[1], label: m[2] } : { num: '', label: name }
}

export default function App() {
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [auth, setAuth] = useState<Auth | null>(null)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('handbook-theme') === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const [mobileNav, setMobileNav] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [query, setQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const c = new AbortController()
    fetch(BASE + 'catalog.json', { signal: c.signal, cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('无法读取知识索引')
        return r.json() as Promise<Catalog>
      })
      .then((data) => setEntries(data.documents))
      .catch((e) => {
        if (!c.signal.aborted) setLoadError(errorMessage(e))
      })
    return () => c.abort()
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('handbook-theme', theme)
    } catch {
      /* theme only */
    }
  }, [theme])

  useEffect(() => {
    setMobileNav(false)
    if (!location.hash) window.scrollTo(0, 0)
  }, [location.pathname, location.hash])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const el = document.activeElement as HTMLElement | null
        const tag = el?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return
        e.preventDefault()
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
      } else if (e.key === 'Escape' && mobileNav) {
        setMobileNav(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileNav])

  const onProgress = useCallback((path: string, progress: Progress) => {
    setEntries((old) => old?.map((e) => (e.path === path ? { ...e, progress } : e)) ?? null)
  }, [])

  const known = useMemo(() => new Set(entries?.map((e) => e.path) ?? []), [entries])
  const grouped = useMemo(() => (entries ? groups(entries) : []), [entries])

  function search(e: FormEvent) {
    e.preventDefault()
    navigate('/search?q=' + encodeURIComponent(query.trim()))
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="icon-btn mobile-menu"
            aria-label="打开或关闭知识目录"
            aria-expanded={mobileNav}
            onClick={() => setMobileNav((v) => !v)}
          >
            {mobileNav ? <IconClose size={18} /> : <IconMenu size={18} />}
          </button>
          <button
            type="button"
            className="icon-btn desktop-sidebar-toggle"
            aria-label={sidebarCollapsed ? '展开左侧目录' : '收起左侧目录'}
            aria-pressed={!sidebarCollapsed}
            title={sidebarCollapsed ? '展开左侧目录' : '收起左侧目录'}
            onClick={() => setSidebarCollapsed((v) => !v)}
          >
            <IconPanelLeft size={17} />
          </button>
          <Link className="brand" to="/">
            <BrandMark size={26} />
            <span className="brand-text">
              AI 全栈开发<span className="brand-badge">知识库</span>
            </span>
          </Link>
        </div>

        <form className="global-search" onSubmit={search}>
          <span className="search-icon" aria-hidden="true">
            <IconSearch size={15} />
          </span>
          <input
            ref={searchInputRef}
            type="search"
            aria-label="搜索教程"
            placeholder="搜索教程编号、标题或正文…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query.trim() ? (
            <button type="submit" className="search-submit">
              搜索
            </button>
          ) : (
            <kbd className="search-kbd" aria-hidden="true" title="按 / 快速聚焦搜索">
              /
            </kbd>
          )}
        </form>

        <nav className="top-nav" aria-label="顶部导航">
          <NavLink className="top-nav-link" to="/learning">
            <IconChart size={15} />
            <span>学习中心</span>
          </NavLink>
          <NavLink className={'conn-pill ' + (auth ? 'connected' : '')} to="/settings">
            <span className="status-dot" aria-hidden="true" />
            <span>{auth ? auth.login : 'GitHub 授权'}</span>
          </NavLink>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? '切换到深色主题' : '切换到浅色主题'}
            title={theme === 'light' ? '切换到深色主题' : '切换到浅色主题'}
          >
            {theme === 'light' ? <IconMoon size={16} /> : <IconSun size={16} />}
          </button>
          <a
            className="icon-btn github-link"
            href={GITHUB}
            target="_blank"
            rel="noreferrer"
            aria-label="访问 GitHub 仓库"
            title="在 GitHub 查看仓库"
          >
            <IconGithub size={17} />
          </a>
        </nav>
      </header>

      <div className={'layout ' + (sidebarCollapsed ? 'sidebar-collapsed' : '')}>
        {mobileNav && <div className="sidebar-backdrop" aria-hidden="true" onClick={() => setMobileNav(false)} />}
        <aside className={'sidebar ' + (mobileNav ? 'open' : '')}>
          <nav aria-label="知识导航">
            <div className="sidebar-main">
              <NavLink end to="/">
                <IconHome size={15} />
                <span>知识首页</span>
              </NavLink>
              <NavLink to="/learning">
                <IconChart size={15} />
                <span>学习中心</span>
              </NavLink>
              <NavLink to="/search">
                <IconSearch size={15} />
                <span>全文搜索</span>
              </NavLink>
              <NavLink to="/settings">
                <IconSettings size={15} />
                <span>系统设置</span>
              </NavLink>
            </div>

            <div className="sidebar-divider" />
            <div className="eyebrow sidebar-caption">知识模块 ({grouped.length})</div>

            <div className="sidebar-modules">
              {grouped.map((g) => {
                const readCount = g.entries.filter((e) => e.progress.is_read).length
                const allRead = readCount === g.entries.length && g.entries.length > 0
                const hasActive = g.entries.some((e) => location.pathname === docRoute(e.path))
                return (
                  <details key={g.module} open={hasActive || undefined}>
                    <summary>
                      <span className="summary-chevron" aria-hidden="true">
                        <IconChevronRight size={13} />
                      </span>
                      <span className="summary-title">{g.module}</span>
                      <small className={'module-count ' + (allRead ? 'done' : '')}>
                        {readCount}/{g.entries.length}
                      </small>
                    </summary>
                    <div className="module-links">
                      {g.entries.map((e) => (
                        <NavLink className="doc-link" key={e.path} to={docRoute(e.path)}>
                          <span
                            className={'read-dot ' + (e.progress.is_read ? 'done' : '')}
                            aria-label={e.progress.is_read ? '已读' : '未读'}
                            title={e.progress.is_read ? '已读' : '未读'}
                          >
                            {e.progress.is_read && <IconCheck size={9} strokeWidth={3} />}
                          </span>
                          <span className="doc-link-body">
                            <span className="doc-link-meta">
                              <span className="doc-id">{e.id}</span>
                              <span className={PRIORITY_CLASS[e.priority] ?? 'badge badge-neutral'}>{e.priority}</span>
                              {e.progress.mastery && <span className="doc-mastery-tag">{e.progress.mastery}</span>}
                            </span>
                            <span className="doc-link-title">{e.title}</span>
                          </span>
                        </NavLink>
                      ))}
                    </div>
                  </details>
                )
              })}
            </div>
          </nav>
        </aside>

        <main className="main">
          <div className="main-inner">
            {loadError ? (
              <div className="page-container">
                <div className="notice error" role="alert">
                  <span>{loadError}</span>
                  <button type="button" onClick={() => window.location.reload()}>
                    重试
                  </button>
                </div>
              </div>
            ) : !entries ? (
              <div className="page-container">
                <div className="loading-state" role="status">
                  <div className="loading-pulse" />
                  <span>正在加载知识库……</span>
                </div>
              </div>
            ) : (
              <Routes>
                <Route path="/" element={<Home entries={entries} />} />
                <Route
                  path="/doc/:module/:file"
                  element={<DocPage entries={entries} known={known} auth={auth} onProgress={onProgress} />}
                />
                <Route
                  path="/learning"
                  element={<Dashboard entries={entries} known={known} auth={auth} onProgress={onProgress} />}
                />
                <Route path="/search" element={<SearchPage entries={entries} />} />
                <Route path="/settings" element={<Settings auth={auth} sample={entries[0]?.path} setAuth={setAuth} />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            )}
            <footer className="site-footer">
              <span>AI Fullstack Handbook · GitHub 仓库为唯一正式数据源</span>
              <a href={GITHUB} target="_blank" rel="noreferrer">
                查看 GitHub 仓库 <IconExternal size={13} />
              </a>
            </footer>
          </div>
        </main>
      </div>
    </div>
  )
}

function NotFound() {
  return (
    <div className="page-container">
      <section className="panel empty-panel">
        <div className="eyebrow">404 · 页面不存在</div>
        <h1>未找到该页面</h1>
        <p className="muted">请求的文档路径不存在或尚未收录到知识索引。</p>
        <div className="actions">
          <Link className="primary link-button" to="/">
            <IconArrowLeft size={15} />
            <span>返回知识首页</span>
          </Link>
        </div>
      </section>
    </div>
  )
}

function DocPage({
  entries,
  known,
  auth,
  onProgress,
}: {
  entries: Entry[]
  known: ReadonlySet<string>
  auth: Auth | null
  onProgress: (path: string, p: Progress) => void
}) {
  const params = useParams()
  const path = 'docs/' + params.module + '/' + params.file
  const index = entries.findIndex((e) => e.path === path)
  const entry = index >= 0 ? entries[index] : undefined
  const prev = index > 0 ? entries[index - 1] : null
  const next = index >= 0 && index < entries.length - 1 ? entries[index + 1] : null
  return entry ? (
    <Reader
      key={entry.path}
      entry={entry}
      prevEntry={prev}
      nextEntry={next}
      known={known}
      auth={auth}
      onProgress={onProgress}
    />
  ) : (
    <NotFound />
  )
}

function Home({ entries }: { entries: Entry[] }) {
  const grouped = useMemo(() => groups(entries), [entries])
  const readCount = entries.filter((e) => e.progress.is_read).length
  const nextUnread = entries.find((e) => !e.progress.is_read) ?? entries[0]

  return (
    <div className="page-container fade-in">
      <section className="hero">
        <div className="hero-top">
          <span className="hero-pill">AI FULLSTACK HANDBOOK</span>
          <span className="hero-progress-chip">
            已学 {readCount} / {entries.length} 篇
          </span>
        </div>
        <h1>AI 全栈开发知识库</h1>
        <p>
          面向 AI 全栈开发、大模型应用、RAG、Agent 与工业 AI 岗位。按模块体系化精读，支持全文检索、掌握度追踪与 GitHub 原文同步。
        </p>
        <div className="actions">
          {nextUnread && (
            <Link className="primary link-button" to={docRoute(nextUnread.path)}>
              <IconBook size={15} />
              <span>{readCount > 0 ? `继续学习：${nextUnread.id}` : '从第一篇开始阅读'}</span>
            </Link>
          )}
          <Link className="link-button" to="/learning">
            <IconChart size={15} />
            <span>学习中心</span>
          </Link>
          <Link className="link-button" to="/search">
            <IconSearch size={15} />
            <span>全文检索</span>
          </Link>
        </div>
      </section>

      <Stats entries={entries} />

      <div className="section-bar">
        <div>
          <h2 className="page-heading">知识体系</h2>
          <p className="muted">共 {grouped.length} 大技术模块，点击任意模块直接进入精读</p>
        </div>
      </div>

      <div className="module-grid">
        {grouped.map((g) => {
          const { num, label } = splitModuleLabel(g.module)
          const done = g.entries.filter((e) => e.progress.is_read).length
          const pct = g.entries.length ? Math.round((done / g.entries.length) * 100) : 0
          return (
            <Link className="panel module-card" key={g.module} to={docRoute(g.entries[0].path)}>
              <div className="module-card-head">
                {num && <span className="module-num">{num}</span>}
                <span className="module-stat-pill">
                  {done}/{g.entries.length} 已读
                </span>
              </div>
              <h3>{label}</h3>
              <div className="progress-track compact" aria-hidden="true">
                <div className="progress-fill" style={{ width: pct + '%' }} />
              </div>
              <ul className="module-preview">
                {g.entries.slice(0, 3).map((item) => (
                  <li key={item.path}>
                    <span className="preview-id">{item.id}</span>
                    <span className="preview-title">{item.title}</span>
                  </li>
                ))}
                {g.entries.length > 3 && <li className="preview-more">+{g.entries.length - 3} 篇更多专题</li>}
              </ul>
              <div className="module-card-foot">
                <span>开始阅读</span>
                <IconChevronRight size={15} />
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

function Dashboard({
  entries,
  known,
  auth,
  onProgress,
}: {
  entries: Entry[]
  known: ReadonlySet<string>
  auth: Auth | null
  onProgress: (path: string, p: Progress) => void
}) {
  const [module, setModule] = useState('')
  const [read, setRead] = useState('')
  const [mastery, setMastery] = useState('')
  const [priority, setPriority] = useState('')
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState('')

  const hasFilters = !!(module || read || mastery || priority || filter.trim())

  const filtered = entries.filter(
    (e) =>
      (!module || e.module === module) &&
      (!read || String(e.progress.is_read) === read) &&
      (!mastery || (e.progress.mastery ?? 'none') === mastery) &&
      (!priority || e.priority === priority) &&
      (e.id + ' ' + e.title).toLowerCase().includes(filter.trim().toLowerCase()),
  )
  const current = entries.find((e) => e.path === selected)

  function clearFilters() {
    setModule('')
    setRead('')
    setMastery('')
    setPriority('')
    setFilter('')
  }

  return (
    <div className="page-container fade-in">
      <div className="page-title">
        <div className="eyebrow">LEARNING ANALYTICS</div>
        <h1>学习中心</h1>
        <p>统计和管理全部教程的学习记录。已连接 GitHub 时，编辑单篇会读取仓库最新版本并直接提交。</p>
      </div>

      <Stats entries={entries} />

      <section className="panel dashboard-panel">
        <div className="section-heading">
          <div>
            <h2>知识记录明细</h2>
            <p className="muted">
              显示 {filtered.length} / {entries.length} 项 · 其他设备的修改将在网站重新构建发布后同步到公开索引
            </p>
          </div>
          {hasFilters && (
            <button type="button" className="quiet" onClick={clearFilters}>
              清空筛选
            </button>
          )}
        </div>

        <div className="filters">
          <div className="filter-search">
            <IconSearch size={14} />
            <input
              type="search"
              placeholder="筛选编号或标题…"
              aria-label="筛选教程"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <select aria-label="知识模块" value={module} onChange={(e) => setModule(e.target.value)}>
            <option value="">全部模块</option>
            {groups(entries).map((g) => (
              <option key={g.module}>{g.module}</option>
            ))}
          </select>
          <select aria-label="阅读状态" value={read} onChange={(e) => setRead(e.target.value)}>
            <option value="">全部状态</option>
            <option value="true">已读</option>
            <option value="false">未读</option>
          </select>
          <select aria-label="掌握程度" value={mastery} onChange={(e) => setMastery(e.target.value)}>
            <option value="">全部程度</option>
            <option value="none">尚未评估</option>
            {MASTERY.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <select aria-label="学习优先级" value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="">全部优先级</option>
            {['P0', 'P1', 'P2'].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>

        {current && (
          <div className="inline-editor">
            <div className="section-heading">
              <h3>
                编辑学习记录：{current.id} {current.title}
              </h3>
              <button type="button" className="quiet" onClick={() => setSelected('')}>
                关闭
              </button>
            </div>
            <Reader key={current.path} entry={current} known={known} auth={auth} onProgress={onProgress} compact />
          </div>
        )}

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>知识专题</th>
                <th>优先级</th>
                <th>阅读日期</th>
                <th>阅读状态</th>
                <th>掌握程度</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.path} className={selected === e.path ? 'is-selected' : ''}>
                  <td>
                    <span className="table-doc-meta">
                      <span className="doc-id">{e.id}</span>
                      <span className="table-module">{splitModuleLabel(e.module).label}</span>
                    </span>
                    <Link className="table-doc-title" to={docRoute(e.path)}>
                      {e.title}
                    </Link>
                  </td>
                  <td>
                    <span className={PRIORITY_CLASS[e.priority] ?? 'badge badge-neutral'}>{e.priority}</span>
                  </td>
                  <td className="tabular">{e.progress.read_date ?? '—'}</td>
                  <td>
                    <span className={'status-pill ' + (e.progress.is_read ? 'done' : 'unread')}>
                      <span className="status-pill-dot" />
                      {e.progress.is_read ? '已读' : '未读'}
                    </span>
                  </td>
                  <td>
                    <span className={masteryBadgeClass(e.progress.mastery)}>{e.progress.mastery ?? '尚未评估'}</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="quiet table-action"
                      onClick={() => {
                        setSelected(e.path)
                        requestAnimationFrame(() =>
                          document.querySelector('.inline-editor')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
                        )
                      }}
                    >
                      编辑
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <div className="empty-filter">
            <p className="muted">没有符合当前筛选条件的教程。</p>
            <button type="button" className="quiet" onClick={clearFilters}>
              查看全部教程
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

function HighlightText({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length || !text) return <>{text}</>
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean)
  if (!escaped.length) return <>{text}</>
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  const parts = text.split(regex)
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark className="search-mark" key={i}>
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}

const SUGGESTED_QUERIES = ['RAG', 'FastAPI', 'Transformer', 'Agent', 'pgvector', 'PostgreSQL', 'Docker']

function SearchPage({ entries }: { entries: Entry[] }) {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const [input, setInput] = useState(q)
  const [index, setIndex] = useState<Record<string, string> | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setInput(q)
  }, [q])

  useEffect(() => {
    const c = new AbortController()
    fetch(BASE + 'search.json', { signal: c.signal, cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('全文索引不可用')
        return r.json() as Promise<Record<string, string>>
      })
      .then(setIndex)
      .catch((e) => {
        if (!c.signal.aborted) setError(errorMessage(e))
      })
    return () => c.abort()
  }, [])

  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = terms.length
    ? entries.filter((e) =>
        terms.every((t) =>
          (e.id + ' ' + e.title + ' ' + e.summary + ' ' + e.module + ' ' + (index?.[e.path] ?? ''))
            .toLowerCase()
            .includes(t),
        ),
      )
    : []

  return (
    <div className="page-container fade-in">
      <section className="search-page">
        <div className="page-title">
          <div className="eyebrow">FULL-TEXT SEARCH</div>
          <h1>全文搜索</h1>
          <p>支持按编号、标题、摘要或正文关键词跨全部教程联合检索（多个词空格分隔）。</p>
        </div>

        <form
          className="search-page-form"
          onSubmit={(e) => {
            e.preventDefault()
            setParams({ q: input.trim() })
          }}
        >
          <div className="search-input-wrap">
            <IconSearch size={17} />
            <input
              type="search"
              aria-label="全文搜索关键词"
              placeholder="例如：RAG、FastAPI、向量索引、KV Cache…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </div>
          <button type="submit" className="primary">
            搜索
          </button>
        </form>

        {error && <p className="notice error">{error}；仍可搜索标题和编号。</p>}
        {!index && !error && <p className="muted">正在加载正文索引……</p>}

        {!terms.length ? (
          <div className="panel search-empty">
            <p className="muted">试试点击常用技术关键词快速检索：</p>
            <div className="keyword-chips">
              {SUGGESTED_QUERIES.map((kw) => (
                <button
                  type="button"
                  key={kw}
                  className="chip-btn"
                  onClick={() => {
                    setInput(kw)
                    setParams({ q: kw })
                  }}
                >
                  {kw}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <p className="muted search-count">
              共找到 <strong>{results.length}</strong> 篇匹配教程
            </p>
            <div className="search-results-list">
              {results.map((e) => (
                <Link className="panel search-result" key={e.path} to={docRoute(e.path)}>
                  <div className="search-result-meta">
                    <span className="doc-id">{e.id}</span>
                    <span className={PRIORITY_CLASS[e.priority] ?? 'badge badge-neutral'}>{e.priority}</span>
                    <span className="muted">{e.module}</span>
                    {e.progress.is_read && <span className="status-pill done">已读</span>}
                  </div>
                  <h2>
                    <HighlightText text={e.title} terms={terms} />
                  </h2>
                  <p>
                    <HighlightText text={e.summary} terms={terms} />
                  </p>
                </Link>
              ))}
            </div>
            {!results.length && (
              <div className="panel empty-filter">
                <p className="muted">没有找到包含「{q}」的教程，请尝试更换或减少关键词。</p>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function Settings({
  auth,
  sample,
  setAuth,
}: {
  auth: Auth | null
  sample: string | undefined
  setAuth: (a: Auth | null) => void
}) {
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function connect(e: FormEvent) {
    e.preventDefault()
    if (!sample || busy) return
    const value = token.trim()
    setError('')
    setBusy(true)
    try {
      const login = await verifyToken(value, sample)
      setAuth({ token: value, login })
      setToken('')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-container fade-in">
      <section className="settings">
        <div className="page-title">
          <div className="eyebrow">WORKSPACE SETTINGS</div>
          <h1>系统设置</h1>
          <p>配置 GitHub 细粒度访问令牌，以在浏览器端直接保存阅读日期、状态与掌握程度。</p>
        </div>

        <div className="panel">
          <div className="section-heading">
            <h2>GitHub 写入授权</h2>
            <span className={'conn-pill ' + (auth ? 'connected' : '')}>
              <span className="status-dot" />
              {auth ? `已连接 · ${auth.login}` : '未连接（只读）'}
            </span>
          </div>
          <p>普通访客可直接阅读全部教程；保存学习记录需要拥有 dxlcf/ai-fullstack-handbook 仓库写入权限。</p>

          <div className="notice info-notice">
            <IconShield size={17} />
            <div>
              此仓库为公开仓库。保存的学习记录及提交历史也公开，所有访客共享同一份记录。请勿将私人信息写入学习元数据。
            </div>
          </div>

          {auth ? (
            <div className="auth-connected-box">
              <p className="notice success">
                已验证 GitHub 用户：<strong>{auth.login}</strong>，已确认读取权限。实际写入权限将在保存时由 GitHub 校验。
              </p>
              <button
                type="button"
                onClick={() => {
                  setAuth(null)
                  setToken('')
                }}
              >
                断开连接
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void connect(e)} className="auth-form">
              <label className="field">
                Fine-grained personal access token
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  spellCheck={false}
                  placeholder="github_pat_…"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </label>
              <button className="primary" type="submit" disabled={busy || !sample}>
                {busy ? '正在验证…' : '连接 GitHub'}
              </button>
            </form>
          )}
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}

          <div className="settings-sub">
            <h3>令牌创建步骤</h3>
            <ol className="steps-list">
              <li>
                打开{' '}
                <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">
                  GitHub 细粒度令牌设置 <IconExternal size={13} />
                </a>
                。
              </li>
              <li>
                <strong>Resource owner</strong> 选择 <code>dxlcf</code>；有效期建议设为 30 天。
              </li>
              <li>
                <strong>Repository access</strong> 选择 <code>Only select repositories</code>，仅勾选{' '}
                <code>ai-fullstack-handbook</code>。
              </li>
              <li>
                <strong>Repository permissions</strong>：<code>Contents</code> 选择 <code>Read and write</code>；
                <code>Metadata</code> 保持 <code>Read-only</code>；其余权限不授予。
              </li>
              <li>复制令牌粘贴到上方密码输入框，切勿将令牌发送给聊天工具或提交到仓库。</li>
            </ol>
            <p className="muted">
              安全说明：令牌仅保存在当前页面内存，不写入浏览器持久存储或构建产物，不发送至 GitHub API 以外的服务。刷新或关闭标签页后需要重新连接。
            </p>
          </div>
        </div>

        <div className="panel">
          <h2>学习属性规范</h2>
          <p className="muted">
            阅读日期可手动修改或清空；勾选「已读」且日期为空时会自动记录浏览器当地日期。掌握程度（了解 / 熟悉 / 精通 / 尚未评估）独立于阅读状态。所有修改只有点击「保存学习记录」后才会向 GitHub 发起提交。
          </p>
        </div>
      </section>
    </div>
  )
}
