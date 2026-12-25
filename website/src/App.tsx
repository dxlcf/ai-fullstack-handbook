import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Reader, { LearningProgressControls } from './components/Reader.tsx'
import PersonalCenter from './components/PersonalCenter.tsx'
import Stats, { groups } from './components/Stats.tsx'
import SharesView, { shareCategories } from './components/SharesView.tsx'
import DailyView, { dailyMonthArchives } from './components/DailyView.tsx'
import {
  BrandMark,
  IconArrowLeft,
  IconArrowRight,
  IconBook,
  IconBookmark,
  IconCalendar,
  IconCheck,
  IconChevronRight,
  IconClock,
  IconClose,
  IconExternal,
  IconGithub,
  IconHome,
  IconLayers,
  IconMenu,
  IconMoon,
  IconNewspaper,
  IconPanelLeft,
  IconSearch,
  IconSettings,
  IconSun,
} from './components/Icons.tsx'
import { useLearning, type LearningController } from './lib/useLearning.ts'
import { personalOf, progressOf } from './lib/progress.ts'
import Select, { type SelectOption } from './components/Select.tsx'
import Settings from './components/Settings.tsx'
import { MASTERY, today, type Progress } from './lib/metadata.ts'
import { canonicalDocPath, docRoute, GITHUB } from './lib/paths.ts'
import { CHANNEL_LABELS, channelOf, displayIdOf, isHandbook, type Catalog, type Channel, type Entry } from './types.ts'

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

function channelFromPathname(pathname: string): Channel {
  if (pathname === '/shares' || pathname.startsWith('/shares/')) return 'share'
  if (pathname === '/daily' || pathname.startsWith('/daily/')) return 'daily'
  return 'handbook'
}

export default function App() {
  const [catalog, setCatalog] = useState<Entry[] | null>(null)
  const learning = useLearning()
  const auth = learning.connection
  const entries = useMemo(() => catalog?.map((e) => ({ ...e, progress: progressOf(learning.store, e.id) })) ?? null, [catalog, learning.store])
  const handbookEntries = useMemo(() => entries?.filter((e) => isHandbook(e)) ?? [], [entries])
  const shareEntries = useMemo(() => entries?.filter((e) => channelOf(e) === 'share') ?? [], [entries])
  const dailyEntries = useMemo(() => entries?.filter((e) => channelOf(e) === 'daily') ?? [], [entries])
  const [loadError, setLoadError] = useState('')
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

  const activeChannel = channelFromPathname(location.pathname)
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search])

  useEffect(() => {
    const c = new AbortController()
    fetch(BASE + 'catalog.json', { signal: c.signal, cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('无法读取内容索引')
        return r.json() as Promise<Catalog>
      })
      .then((data) => setCatalog(data.documents))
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

  const known = useMemo(() => new Set(catalog?.map((e) => e.path) ?? []), [catalog])
  const grouped = useMemo(() => groups(handbookEntries), [handbookEntries])
  const shareCats = useMemo(() => shareCategories(shareEntries), [shareEntries])
  const dailyMonths = useMemo(() => dailyMonthArchives(dailyEntries), [dailyEntries])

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
            aria-label="打开或关闭导航菜单"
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
            <span className="brand-text">AI 全栈开发</span>
          </Link>
        </div>

        <nav className="channel-nav" aria-label="主频道导航">
          <Link className={'channel-nav-link' + (activeChannel === 'handbook' ? ' active' : '')} to="/">
            {CHANNEL_LABELS.handbook}
          </Link>
          <Link className={'channel-nav-link' + (activeChannel === 'share' ? ' active' : '')} to="/shares">
            {CHANNEL_LABELS.share}
          </Link>
          <Link className={'channel-nav-link' + (activeChannel === 'daily' ? ' active' : '')} to="/daily">
            {CHANNEL_LABELS.daily}
          </Link>
        </nav>

        <form className="global-search" onSubmit={search}>
          <span className="search-icon" aria-hidden="true">
            <IconSearch size={15} />
          </span>
          <input
            ref={searchInputRef}
            type="search"
            aria-label="搜索全站内容"
            placeholder="搜索教程、日常分享或 AI 早报…"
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

        <nav className="top-nav" aria-label="顶部工具">
          <NavLink
            className={'conn-pill ' + (auth ? 'connected ' : '') + (learning.conflictCount || learning.error ? 'sync-problem' : learning.syncing || learning.pendingCount ? 'sync-pending' : '')}
            to="/settings"
            title={(auth ? auth.login + ' · ' : '') + learning.syncLabel + (learning.pendingCount ? ' · ' + learning.pendingCount + ' 次修改待同步' : '') + (learning.error ? ' · ' + learning.error : '') + ' · 学习设置'}
            aria-label={'学习设置与跨设备同步：' + learning.syncLabel}
          >
            <span className="status-dot" aria-hidden="true" />
            <span aria-live="polite">{learning.syncLabel}</span>
            <IconSettings size={13} className="conn-pill-settings" />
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
          <nav aria-label="侧栏导航">
            <div className="sidebar-main mobile-channel-switch">
              <Link className={activeChannel === 'handbook' ? 'active' : ''} to="/">
                <IconHome size={15} />
                <span>知识库</span>
              </Link>
              <Link className={activeChannel === 'share' ? 'active' : ''} to="/shares">
                <IconLayers size={15} />
                <span>日常分享</span>
              </Link>
              <Link className={activeChannel === 'daily' ? 'active' : ''} to="/daily">
                <IconNewspaper size={15} />
                <span>AI 早报</span>
              </Link>
            </div>

            <div className="sidebar-main desktop-channel-home">
              {activeChannel === 'handbook' && (
                <NavLink end to="/">
                  <IconHome size={15} />
                  <span>知识库首页</span>
                </NavLink>
              )}
              {activeChannel === 'share' && (
                <NavLink end to="/shares">
                  <IconLayers size={15} />
                  <span>全部日常分享</span>
                </NavLink>
              )}
              {activeChannel === 'daily' && (
                <NavLink end to="/daily">
                  <IconNewspaper size={15} />
                  <span>AI 早报时间线</span>
                </NavLink>
              )}
            </div>

            <div className="sidebar-divider" />
            <div className="eyebrow sidebar-caption">个人知识</div>
            <div className="sidebar-main personal-sidebar">
              <NavLink to="/personal/favorites">
                <IconBookmark size={15} />
                <span>我的收藏</span>
              </NavLink>
              <NavLink to="/personal/history">
                <IconClock size={15} />
                <span>阅读历史</span>
              </NavLink>
            </div>
            <div className="sidebar-divider" />

            {activeChannel === 'handbook' && (
              <>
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
                                  <span className="doc-id">{displayIdOf(e)}</span>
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
              </>
            )}

            {activeChannel === 'share' && (
              <>
                <div className="eyebrow sidebar-caption">分享分类 ({shareCats.length})</div>
                <div className="sidebar-channel-list">
                  <Link
                    className={'sidebar-channel-item' + (location.pathname === '/shares' && !searchParams.get('category') ? ' active' : '')}
                    to="/shares"
                  >
                    <span>全部分享</span>
                    <small className="tabular">{shareEntries.length}</small>
                  </Link>
                  {shareCats.map((cat) => {
                    const active = location.pathname === '/shares' && searchParams.get('category') === cat.name
                    return (
                      <Link
                        key={cat.name}
                        className={'sidebar-channel-item' + (active ? ' active' : '')}
                        to={'/shares?category=' + encodeURIComponent(cat.name)}
                      >
                        <span>{cat.name}</span>
                        <small className="tabular">{cat.count}</small>
                      </Link>
                    )
                  })}
                </div>

                {shareEntries.length > 0 && (
                  <>
                    <div className="sidebar-divider" />
                    <div className="eyebrow sidebar-caption">近期分享</div>
                    <div className="sidebar-quick-docs">
                      {shareEntries.slice(0, 12).map((item) => (
                        <NavLink className="sidebar-quick-link" key={item.id} to={docRoute(item.path)}>
                          <span className="sidebar-quick-meta tabular">
                            {item.category} · {item.date}
                          </span>
                          <span className="sidebar-quick-title">{item.title}</span>
                        </NavLink>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {activeChannel === 'daily' && (
              <>
                <div className="eyebrow sidebar-caption">按月归档 ({dailyMonths.length})</div>
                <div className="sidebar-channel-list">
                  <Link
                    className={'sidebar-channel-item' + (location.pathname === '/daily' && !searchParams.get('month') ? ' active' : '')}
                    to="/daily"
                  >
                    <span>全部月份</span>
                    <small className="tabular">{dailyEntries.length}</small>
                  </Link>
                  {dailyMonths.map((m) => {
                    const active = location.pathname === '/daily' && searchParams.get('month') === m.month
                    return (
                      <Link
                        key={m.month}
                        className={'sidebar-channel-item' + (active ? ' active' : '')}
                        to={'/daily?month=' + encodeURIComponent(m.month)}
                      >
                        <span className="sidebar-month-name">
                          <IconCalendar size={13} />
                          <span>{m.label}</span>
                        </span>
                        <small className="tabular">{m.count} 期</small>
                      </Link>
                    )
                  })}
                </div>

                {dailyEntries.length > 0 && (
                  <>
                    <div className="sidebar-divider" />
                    <div className="eyebrow sidebar-caption">最近期数</div>
                    <div className="sidebar-quick-docs">
                      {dailyEntries.slice(0, 14).map((item) => (
                        <NavLink className="sidebar-quick-link" key={item.id} to={docRoute(item.path)}>
                          <span className="sidebar-quick-meta tabular">
                            {item.date}
                            {item.issue ? ` · ${item.issue}` : ''}
                          </span>
                          <span className="sidebar-quick-title">{item.highlights?.[0] ?? item.title}</span>
                        </NavLink>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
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
                  <span>正在加载内容……</span>
                </div>
              </div>
            ) : (
              <Routes>
                <Route
                  path="/"
                  element={
                    <Home
                      entries={handbookEntries}
                      shareEntries={shareEntries}
                      dailyEntries={dailyEntries}
                      learning={learning}
                    />
                  }
                />
                <Route path="/shares" element={<SharesView entries={shareEntries} learning={learning} />} />
                <Route
                  path="/shares/:slug"
                  element={<SharePage entries={shareEntries} known={known} learning={learning} />}
                />
                <Route path="/daily" element={<DailyView entries={dailyEntries} learning={learning} />} />
                <Route
                  path="/daily/:year/:date"
                  element={<DailyPage entries={dailyEntries} known={known} learning={learning} />}
                />
                <Route
                  path="/daily/:date"
                  element={<DailyPage entries={dailyEntries} known={known} learning={learning} />}
                />
                <Route path="/personal/:view" element={<PersonalCenter entries={entries} learning={learning} />} />
                <Route path="/personal" element={<PersonalCenter entries={entries} learning={learning} />} />
                <Route
                  path="/doc/:module/:file"
                  element={<DocPage entries={handbookEntries} known={known} learning={learning} />}
                />
                <Route
                  path="/learning"
                  element={
                    <Home
                      entries={handbookEntries}
                      shareEntries={shareEntries}
                      dailyEntries={dailyEntries}
                      learning={learning}
                      initialView="table"
                    />
                  }
                />
                <Route path="/search" element={<SearchPage entries={entries} />} />
                <Route path="/settings" element={<Settings learning={learning} />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            )}
            <footer className="site-footer">
              <span>AI Fullstack Handbook · 知识库 · 日常分享 · AI 早报</span>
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
        <p className="muted">请求的文档路径不存在或尚未收录到内容索引。</p>
        <div className="actions">
          <Link className="primary link-button" to="/">
            <IconArrowLeft size={15} />
            <span>返回知识库首页</span>
          </Link>
        </div>
      </section>
    </div>
  )
}

function DocPage({
  entries,
  known,
  learning,
}: {
  entries: Entry[]
  known: ReadonlySet<string>
  learning: LearningController
}) {
  const params = useParams()
  const path = canonicalDocPath('docs/' + params.module + '/' + params.file)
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
      learning={learning}
    />
  ) : (
    <NotFound />
  )
}

function SharePage({
  entries,
  known,
  learning,
}: {
  entries: Entry[]
  known: ReadonlySet<string>
  learning: LearningController
}) {
  const params = useParams()
  const path = 'shares/' + (params.slug ?? '') + '.md'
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
      learning={learning}
    />
  ) : (
    <NotFound />
  )
}

function DailyPage({
  entries,
  known,
  learning,
}: {
  entries: Entry[]
  known: ReadonlySet<string>
  learning: LearningController
}) {
  const params = useParams()
  const candidate = params.year
    ? `daily/${params.year}/${params.date}.md`
    : `daily/${params.date}.md`
  const index = entries.findIndex((e) => e.path === candidate || (params.date && e.date === params.date))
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
      learning={learning}
    />
  ) : (
    <NotFound />
  )
}

function Home({
  entries,
  shareEntries,
  dailyEntries,
  learning,
  initialView = 'modules',
}: {
  entries: Entry[]
  shareEntries: Entry[]
  dailyEntries: Entry[]
  learning: LearningController
  initialView?: 'modules' | 'table'
}) {
  const [browseView, setBrowseView] = useState<'modules' | 'table'>(initialView)
  useEffect(() => {
    setBrowseView(initialView)
  }, [initialView])

  const grouped = useMemo(() => groups(entries), [entries])
  const readCount = entries.filter((e) => e.progress.is_read).length
  const nextUnread = entries.find((e) => !e.progress.is_read) ?? entries[0]
  const recent = entries
    .map((entry) => ({ entry, record: personalOf(learning.store, entry.id) }))
    .filter((x) => x.record.last_read && x.record.resume)
    .sort((a, b) => (b.record.last_read ?? '').localeCompare(a.record.last_read ?? ''))[0]

  const featuredShare = shareEntries.find((t) => t.featured) ?? shareEntries[0] ?? null
  const latestDaily = dailyEntries[0] ?? null

  return (
    <div className="page-container fade-in">
      <section className="hero">
        <div className="hero-top">
          <span className="hero-pill">AI FULLSTACK HANDBOOK</span>
          <span className="hero-progress-chip tabular">
            已学 {readCount} / {entries.length} 篇
          </span>
        </div>
        <h1>AI 全栈开发知识库</h1>
        <p>
          面向 AI 全栈开发、大模型应用、RAG、Agent 与工业 AI 岗位。按模块体系化精读，支持全文检索、掌握度追踪与个人学习记录同步。
        </p>
        <div className="actions">
          {nextUnread && (
            <Link className="primary link-button" to={docRoute(nextUnread.path)}>
              <IconBook size={15} />
              <span>{readCount > 0 ? `继续学习：${displayIdOf(nextUnread)}` : '从第一篇开始阅读'}</span>
            </Link>
          )}
          {recent && (
            <Link
              className="link-button"
              title={recent.entry.title}
              to={docRoute(recent.entry.path) + '?resume=1'}
            >
              <IconClock size={15} />
              <span>继续上次阅读：{displayIdOf(recent.entry)} · {recent.record.resume?.percent}%</span>
            </Link>
          )}
          <Link className="link-button" to="/personal/favorites">
            <IconBookmark size={15} />
            <span>我的收藏</span>
          </Link>
        </div>
      </section>

      {(featuredShare || latestDaily) && (
        <section className="home-discover-strip" aria-label="延伸频道速览">
          {featuredShare && (
            <Link className="panel home-discover-card" to={docRoute(featuredShare.path)}>
              <div className="home-discover-meta tabular">
                <span className="home-discover-channel">日常分享</span>
                {featuredShare.category && featuredShare.category !== '日常分享' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{featuredShare.category}</span>
                  </>
                )}
                {featuredShare.date && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{featuredShare.date}</span>
                  </>
                )}
              </div>
              <h3>{featuredShare.title}</h3>
              <p className="muted">{featuredShare.summary}</p>
              <span className="home-discover-cta">
                <span>进入日常分享（{shareEntries.length} 篇）</span>
                <IconArrowRight size={13} />
              </span>
            </Link>
          )}
          {latestDaily && (
            <Link className="panel home-discover-card" to={docRoute(latestDaily.path)}>
              <div className="home-discover-meta tabular">
                <span className="home-discover-channel is-teal">最新 AI 早报</span>
                <span aria-hidden="true">·</span>
                <span>{latestDaily.date}</span>
                {latestDaily.issue && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{latestDaily.issue}</span>
                  </>
                )}
              </div>
              <h3>{latestDaily.title}</h3>
              <p className="muted">{latestDaily.highlights?.[0] ?? latestDaily.summary}</p>
              <span className="home-discover-cta">
                <span>查看早报时间线（{dailyEntries.length} 期）</span>
                <IconArrowRight size={13} />
              </span>
            </Link>
          )}
        </section>
      )}

      <Stats entries={entries} />

      <div className="section-bar">
        <div>
          <h2 className="page-heading">{browseView === 'modules' ? '知识体系' : '学习明细'}</h2>
          <p className="muted">
            {browseView === 'modules'
              ? `共 ${grouped.length} 大技术模块，点击任意模块直接进入精读`
              : `共 ${entries.length} 篇教程，支持筛选与快速更新阅读状态及掌握度`}
          </p>
        </div>
        <div className="segmented-control" role="group" aria-label="浏览方式">
          <button type="button" aria-pressed={browseView === 'modules'} onClick={() => setBrowseView('modules')}>
            模块浏览
          </button>
          <button type="button" aria-pressed={browseView === 'table'} onClick={() => setBrowseView('table')}>
            学习明细
          </button>
        </div>
      </div>

      {browseView === 'modules' ? (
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
                      <span className="preview-id">{displayIdOf(item)}</span>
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
      ) : (
        <LearningTable entries={entries} learning={learning} />
      )}
    </div>
  )
}

function LearningTable({
  entries,
  learning,
}: {
  entries: Entry[]
  learning: LearningController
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
      (displayIdOf(e) + ' ' + e.title).toLowerCase().includes(filter.trim().toLowerCase()),
  )

  const moduleOptions = useMemo<SelectOption[]>(
    () => [{ value: '', label: '全部模块' }, ...groups(entries).map((g) => ({ value: g.module, label: g.module }))],
    [entries],
  )
  const readOptions: SelectOption[] = [
    { value: '', label: '全部状态' },
    { value: 'true', label: '已读', dotClass: 'dot-mid' },
    { value: 'false', label: '未读', dotClass: 'dot-muted' },
  ]
  const masteryOptions: SelectOption[] = [
    { value: '', label: '全部程度' },
    { value: 'none', label: '尚未评估' },
    { value: MASTERY[0], label: MASTERY[0], dotClass: 'dot-low' },
    { value: MASTERY[1], label: MASTERY[1], dotClass: 'dot-mid' },
    { value: MASTERY[2], label: MASTERY[2], dotClass: 'dot-high' },
  ]
  const priorityOptions: SelectOption[] = [
    { value: '', label: '全部优先级' },
    { value: 'P0', label: 'P0', dotClass: 'dot-low' },
    { value: 'P1', label: 'P1', dotClass: 'dot-mid' },
    { value: 'P2', label: 'P2', dotClass: 'dot-amber' },
  ]

  function clearFilters() {
    setModule('')
    setRead('')
    setMastery('')
    setPriority('')
    setFilter('')
  }

  return (
    <section className="panel dashboard-panel">
      <div className="section-heading">
        <div>
          <h3>知识记录明细</h3>
          <p className="muted">
            显示 {filtered.length} / {entries.length} 项 · {learning.connection ? 'GitHub 私有仓库模式 · 自动双向同步' : '本地学习模式 · 仅当前浏览器配置文件'}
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
        <Select ariaLabel="知识模块" value={module} options={moduleOptions} onChange={setModule} />
        <Select ariaLabel="阅读状态" value={read} options={readOptions} onChange={setRead} />
        <Select ariaLabel="掌握程度" value={mastery} options={masteryOptions} onChange={setMastery} />
        <Select ariaLabel="学习优先级" value={priority} options={priorityOptions} onChange={setPriority} />
      </div>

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
            {filtered.map((e) => {
              const isOpen = selected === e.path
              const draft = e.progress
              const rowDisabled = learning.editBlocked
              return (
                <Fragment key={e.path}>
                  <tr className={isOpen ? 'is-selected' : ''}>
                    <td>
                      <span className="table-doc-meta">
                        <span className="doc-id">{displayIdOf(e)}</span>
                        <span className="table-module">{splitModuleLabel(e.module).label}</span>
                      </span>
                      <Link className="table-doc-title" to={docRoute(e.path)}>
                        {e.title}
                      </Link>
                    </td>
                    <td>
                      <span className={PRIORITY_CLASS[e.priority] ?? 'badge badge-neutral'}>{e.priority}</span>
                    </td>
                    <td className="tabular" title="打开文档后自动更新为当前日期，不可手动修改">
                      {draft.read_date ?? '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={'status-pill status-pill-btn ' + (draft.is_read ? 'done' : 'unread')}
                        disabled={rowDisabled}
                        title={draft.is_read ? '点击标记为未读' : '点击标记为已读'}
                        onClick={() =>
                          learning.update(e.id, e.progress, {
                            ...e.progress,
                            is_read: !draft.is_read,
                            ...(!draft.is_read && !draft.read_date ? { read_date: today() } : {}),
                          })
                        }
                      >
                        <span className="status-pill-dot" />
                        <span>{draft.is_read ? '已读' : '未读'}</span>
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="table-cell-btn"
                        title="点击评估掌握程度"
                        onClick={() => setSelected(isOpen ? '' : e.path)}
                      >
                        <span className={masteryBadgeClass(draft.mastery)}>{draft.mastery ?? '尚未评估'}</span>
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={'quiet table-action ' + (isOpen ? 'is-active' : '')}
                        aria-expanded={isOpen}
                        onClick={() => setSelected(isOpen ? '' : e.path)}
                      >
                        {isOpen ? '收起' : '编辑'}
                      </button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="table-edit-row">
                      <td colSpan={6}>
                        <div className="row-inline-editor">
                          <div className="row-inline-editor-head">
                            <span className="row-inline-title">
                              <span className="doc-id">{displayIdOf(e)}</span>
                              <strong>{e.title}</strong>
                            </span>
                            <div className="row-inline-head-actions">
                              {(learning.editBlocked || learning.syncing || learning.pendingCount > 0) && (
                                <span className="learning-saving-pill" role="status">
                                  {learning.editBlocked ? '暂不可编辑' : learning.syncing ? '后台同步中 · 可继续编辑' : '已保存本地 · ' + learning.syncLabel}
                                </span>
                              )}
                              <Link className="quiet compact-btn link-button" to={docRoute(e.path)}>
                                打开教程
                              </Link>
                              <button type="button" className="quiet compact-btn" onClick={() => setSelected('')}>
                                收起
                              </button>
                            </div>
                          </div>
                          {learning.error && (
                            <p className="notice error" role="alert">
                              {learning.error}
                            </p>
                          )}
                          {!learning.connection && learning.localError && (
                            <p className="notice error" role="alert">
                              {learning.localError}
                            </p>
                          )}
                          <LearningProgressControls entryId={e.id} progress={e.progress} learning={learning} inline />
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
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

const SUGGESTED_QUERIES = ['RAG', 'Skill', 'LangGraph', 'MCP', 'Transformer', 'pgvector', 'KV Cache']

function SearchPage({ entries }: { entries: Entry[] }) {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const channelParam = (params.get('channel') ?? '') as '' | Channel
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
  const allMatches = useMemo(
    () =>
      terms.length
        ? entries.filter((e) =>
            terms.every((t) =>
              [
                displayIdOf(e),
                e.title,
                e.summary,
                e.module,
                e.category ?? '',
                e.date ?? '',
                ...(e.tags ?? []),
                index?.[e.path] ?? '',
              ]
                .join(' ')
                .toLowerCase()
                .includes(t),
            ),
          )
        : [],
    [entries, index, terms],
  )

  const results = useMemo(
    () => (channelParam ? allMatches.filter((e) => channelOf(e) === channelParam) : allMatches),
    [allMatches, channelParam],
  )

  function setSearchParam(nextQ: string, nextChannel: '' | Channel = channelParam) {
    const next: Record<string, string> = {}
    if (nextQ) next.q = nextQ
    if (nextChannel) next.channel = nextChannel
    setParams(next)
  }

  return (
    <div className="page-container fade-in">
      <section className="search-page">
        <div className="page-title">
          <div className="eyebrow">FULL-TEXT SEARCH</div>
          <h1>全站全文搜索</h1>
          <p>跨知识库教程、日常分享与每日 AI 早报联合检索（多个关键词用空格分隔）。</p>
        </div>

        <form
          className="search-page-form"
          onSubmit={(e) => {
            e.preventDefault()
            setSearchParam(input.trim())
          }}
        >
          <div className="search-input-wrap">
            <IconSearch size={17} />
            <input
              type="search"
              aria-label="全文搜索关键词"
              placeholder="例如：RAG、LangGraph、Skill、MCP、KV Cache…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </div>
          <button type="submit" className="primary">
            搜索
          </button>
        </form>

        {terms.length > 0 && (
          <div className="search-channel-bar">
            <div className="segmented-control" role="group" aria-label="按频道筛选结果">
              <button type="button" aria-pressed={!channelParam} onClick={() => setSearchParam(q, '')}>
                全部 <span className="tab-count tabular">{allMatches.length}</span>
              </button>
              {(['handbook', 'share', 'daily'] as const).map((ch) => {
                const count = allMatches.filter((e) => channelOf(e) === ch).length
                return (
                  <button
                    key={ch}
                    type="button"
                    aria-pressed={channelParam === ch}
                    onClick={() => setSearchParam(q, channelParam === ch ? '' : ch)}
                  >
                    {CHANNEL_LABELS[ch]} <span className="tab-count tabular">{count}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {error && <p className="notice error">{error}；仍可搜索标题、分类和编号。</p>}
        {!index && !error && <p className="muted">正在加载正文索引……</p>}

        {!terms.length ? (
          <div className="panel search-empty">
            <p className="muted">试试点击常用关键词快速检索：</p>
            <div className="keyword-chips">
              {SUGGESTED_QUERIES.map((kw) => (
                <button
                  type="button"
                  key={kw}
                  className="chip-btn"
                  onClick={() => {
                    setInput(kw)
                    setSearchParam(kw)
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
              共找到 <strong>{results.length}</strong> 篇匹配内容
            </p>
            <div className="search-results-list">
              {results.map((e) => {
                const ch = channelOf(e)
                return (
                  <Link className="panel search-result" key={e.path} to={docRoute(e.path)}>
                    <div className="search-result-meta tabular">
                      <span className="doc-id">{ch === 'handbook' ? displayIdOf(e) : CHANNEL_LABELS[ch]}</span>
                      {ch === 'handbook' && (
                        <>
                          <span className={PRIORITY_CLASS[e.priority] ?? 'badge badge-neutral'}>{e.priority}</span>
                          <span className="muted">{e.module}</span>
                          {e.progress.is_read && <span className="status-pill done">已读</span>}
                        </>
                      )}
                      {ch === 'share' && (
                        <span className="muted">
                          {e.category}
                          {e.date ? ` · ${e.date}` : ''}
                        </span>
                      )}
                      {ch === 'daily' && (
                        <span className="muted">
                          {e.date}
                          {e.issue ? ` · ${e.issue}` : ''}
                        </span>
                      )}
                    </div>
                    <h2>
                      <HighlightText text={e.title} terms={terms} />
                    </h2>
                    <p>
                      <HighlightText text={e.summary} terms={terms} />
                    </p>
                  </Link>
                )
              })}
            </div>
            {!results.length && (
              <div className="panel empty-filter">
                <p className="muted">没有找到包含「{q}」的匹配内容，请尝试更换关键词或切换频道筛选。</p>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
