import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Reader from './components/Reader.tsx'
import Stats, { groups } from './components/Stats.tsx'
import { verifyToken } from './lib/github.ts'
import { MASTERY, type Progress } from './lib/metadata.ts'
import { docRoute, GITHUB } from './lib/paths.ts'
import type { Auth, Catalog, Entry } from './types.ts'

const BASE = import.meta.env.BASE_URL
const errorMessage = (e: unknown) => e instanceof Error ? e.message : '请求失败'

export default function App() {
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [auth, setAuth] = useState<Auth | null>(null)
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('handbook-theme') === 'dark' ? 'dark' : 'light' } catch { return 'light' } })
  const [mobileNav, setMobileNav] = useState(false)
  const [query, setQuery] = useState('')
  const location = useLocation(), navigate = useNavigate()
  useEffect(() => {
    const c = new AbortController()
    fetch(BASE + 'catalog.json', { signal: c.signal, cache:'no-cache' }).then(r => { if (!r.ok) throw new Error('无法读取知识索引'); return r.json() as Promise<Catalog> }).then(data => setEntries(data.documents)).catch(e => { if (!c.signal.aborted) setLoadError(errorMessage(e)) })
    return () => c.abort()
  }, [])
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('handbook-theme', theme) } catch { /* theme only */ } }, [theme])
  useEffect(() => { setMobileNav(false); if (!location.hash) window.scrollTo(0,0) }, [location.pathname, location.hash])
  const onProgress = useCallback((path: string, progress: Progress) => { setEntries(old => old?.map(e => e.path === path ? { ...e, progress } : e) ?? null) }, [])
  const known = useMemo(() => new Set(entries?.map(e => e.path) ?? []), [entries])
  function search(e: FormEvent) { e.preventDefault(); navigate('/search?q=' + encodeURIComponent(query.trim())) }
  return <>
    <header className="topbar">
      <button className="mobile-menu quiet" aria-expanded={mobileNav} onClick={() => setMobileNav(!mobileNav)}>☰ 目录</button>
      <Link className="brand" to="/">AI 全栈开发<span>知识库</span></Link>
      <form className="global-search" onSubmit={search}><input type="search" aria-label="搜索教程" placeholder="搜索编号、标题、正文…" value={query} onChange={e => setQuery(e.target.value)}/><button type="submit">搜索</button></form>
      <nav className="top-nav"><NavLink to="/learning">学习中心</NavLink><NavLink to="/settings">{auth ? '已连接' : 'GitHub 授权'}</NavLink><button className="quiet" onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')} aria-label="切换明暗主题">{theme === 'light' ? '☾' : '☀'}</button><a href={GITHUB} target="_blank" rel="noreferrer">GitHub ↗</a></nav>
    </header>
    <div className="layout">
      <aside className={'sidebar ' + (mobileNav ? 'open' : '')}>
        <nav aria-label="知识导航">
          <div className="sidebar-main"><NavLink end to="/">知识首页</NavLink><NavLink to="/learning">学习中心</NavLink><NavLink to="/search">全文搜索</NavLink><NavLink to="/settings">系统设置</NavLink></div>
          <div className="eyebrow sidebar-caption">知识模块</div>
          {entries && groups(entries).map(g => <details key={g.module} open={g.entries.some(e => location.pathname === docRoute(e.path)) || undefined}>
            <summary>{g.module}<small>{g.entries.filter(e => e.progress.is_read).length}/{g.entries.length}</small></summary>
            {g.entries.map(e => <NavLink className="doc-link" key={e.path} to={docRoute(e.path)}><span className={'read-dot ' + (e.progress.is_read ? 'done' : '')} aria-label={e.progress.is_read ? '已读' : '未读'}/><span><small>{e.id} · {e.priority}</small>{e.title}</span></NavLink>)}
          </details>)}
        </nav>
      </aside>
      <main className="main">
        {loadError ? <div className="notice error" role="alert">{loadError} <button onClick={() => window.location.reload()}>重试</button></div> : !entries ? <p className="notice" role="status">正在加载知识库……</p> : <Routes>
          <Route path="/" element={<Home entries={entries}/>}/>
          <Route path="/doc/:module/:file" element={<DocPage entries={entries} known={known} auth={auth} onProgress={onProgress}/>}/>
          <Route path="/learning" element={<Dashboard entries={entries} known={known} auth={auth} onProgress={onProgress}/>}/>
          <Route path="/search" element={<SearchPage entries={entries}/>}/>
          <Route path="/settings" element={<Settings auth={auth} sample={entries[0]?.path} setAuth={setAuth}/>}/>
          <Route path="*" element={<NotFound/>}/>
        </Routes>}
        <footer>AI Fullstack Handbook · GitHub 为唯一正式数据源</footer>
      </main>
    </div>
  </>
}
function NotFound() { return <section><h1>未找到该页面</h1><Link to="/">返回知识首页</Link></section> }
function DocPage({entries, known, auth, onProgress}: { entries:Entry[]; known:ReadonlySet<string>; auth:Auth|null; onProgress:(path:string,p:Progress)=>void }) {
  const params = useParams()
  const path = 'docs/' + params.module + '/' + params.file
  const entry = entries.find(e => e.path === path)
  return entry ? <Reader key={entry.path} entry={entry} known={known} auth={auth} onProgress={onProgress}/> : <NotFound/>
}
function Home({ entries }: { entries: Entry[] }) {
  return <>
    <section className="hero"><div className="eyebrow">AI FULLSTACK HANDBOOK</div><h1>AI 全栈开发知识库</h1><p>从计算机基础到大模型应用、RAG、Agent 与工业 AI，按知识专题系统学习，记录阅读日期、阅读状态和掌握程度。</p><div className="actions"><Link className="primary link-button" to="/learning">进入学习中心</Link><Link className="link-button" to="/search">检索知识</Link></div></section>
    <Stats entries={entries}/>
    <h2 className="page-heading">知识体系</h2>
    <div className="module-grid">{groups(entries).map(g => <section className="panel module-card" key={g.module}><h3>{g.module}</h3><p>{g.entries.length} 篇教程 · 已读 {g.entries.filter(e => e.progress.is_read).length}</p><Link to={docRoute(g.entries[0].path)}>开始阅读 →</Link></section>)}</div>
  </>
}
function Dashboard({entries,known,auth,onProgress}: {entries:Entry[];known:ReadonlySet<string>;auth:Auth|null;onProgress:(path:string,p:Progress)=>void}) {
  const [module,setModule]=useState('')
  const [read,setRead]=useState('')
  const [mastery,setMastery]=useState('')
  const [priority,setPriority]=useState('')
  const [filter,setFilter]=useState('')
  const [selected,setSelected]=useState('')
  const filtered = entries.filter(e => (!module || e.module===module) && (!read || String(e.progress.is_read)===read) && (!mastery || (e.progress.mastery??'none')===mastery) && (!priority || e.priority===priority) && (e.id+' '+e.title).toLowerCase().includes(filter.trim().toLowerCase()))
  const current = entries.find(e=>e.path===selected)
  return <><div className="page-title"><h1>学习中心</h1><p>统计和管理全部教程的学习记录。已连接时，编辑单篇会读取 GitHub 最新版本。</p></div><Stats entries={entries}/>
    <section className="panel"><h2>知识记录</h2>
      <div className="filters"><input type="search" placeholder="教程编号或标题" aria-label="筛选教程" value={filter} onChange={e=>setFilter(e.target.value)}/>
        <select aria-label="知识模块" value={module} onChange={e=>setModule(e.target.value)}><option value="">全部模块</option>{groups(entries).map(g=><option key={g.module}>{g.module}</option>)}</select>
        <select aria-label="阅读状态" value={read} onChange={e=>setRead(e.target.value)}><option value="">全部状态</option><option value="true">已读</option><option value="false">未读</option></select>
        <select aria-label="掌握程度" value={mastery} onChange={e=>setMastery(e.target.value)}><option value="">全部程度</option><option value="none">尚未评估</option>{MASTERY.map(m=><option key={m}>{m}</option>)}</select>
        <select aria-label="学习优先级" value={priority} onChange={e=>setPriority(e.target.value)}><option value="">全部优先级</option>{['P0','P1','P2'].map(p=><option key={p}>{p}</option>)}</select>
      </div>
      {current && <div className="inline-editor"><div className="section-heading"><h3>编辑：{current.id} {current.title}</h3><button className="quiet" onClick={()=>setSelected('')}>关闭</button></div><Reader key={current.path} entry={current} known={known} auth={auth} onProgress={onProgress} compact/></div>}
      <p className="muted">共 {filtered.length} 项 · 其他设备的修改在重新发布后同步到公开索引。</p>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>知识专题</th><th>优先级</th><th>阅读日期</th><th>阅读状态</th><th>掌握程度</th><th>操作</th></tr></thead><tbody>{filtered.map(e=><tr key={e.path}><td><small>{e.id}</small><Link to={docRoute(e.path)}>{e.title}</Link></td><td>{e.priority}</td><td>{e.progress.read_date??'—'}</td><td>{e.progress.is_read?'已读':'未读'}</td><td>{e.progress.mastery??'尚未评估'}</td><td><button className="quiet" onClick={()=>{setSelected(e.path);requestAnimationFrame(()=>document.querySelector('.inline-editor')?.scrollIntoView({block:'center'}))}}>编辑</button></td></tr>)}</tbody></table></div>
      {!filtered.length && <p className="muted">没有匹配的教程。</p>}
    </section></>
}
function SearchPage({ entries }: { entries: Entry[] }) {
  const [params,setParams]=useSearchParams()
  const q = params.get('q') ?? ''
  const [input,setInput]=useState(q)
  const [index,setIndex]=useState<Record<string,string>|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{setInput(q)},[q])
  useEffect(()=>{
    const c=new AbortController()
    fetch(BASE+'search.json',{signal:c.signal,cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('全文索引不可用');return r.json() as Promise<Record<string,string>>}).then(setIndex).catch(e=>{if(!c.signal.aborted)setError(errorMessage(e))})
    return()=>c.abort()
  },[])
  const terms=q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results=terms.length?entries.filter(e=>terms.every(t=>(e.id+' '+e.title+' '+e.summary+' '+e.module+' '+(index?.[e.path]??'')).toLowerCase().includes(t))):[]
  return <section><h1>全文搜索</h1><form className="search-page-form" onSubmit={e=>{e.preventDefault();setParams({q:input.trim()})}}><input type="search" aria-label="全文搜索关键词" placeholder="例如：RAG、FastAPI、向量索引" value={input} onChange={e=>setInput(e.target.value)}/><button className="primary">搜索</button></form>
    {error&&<p className="notice error">{error}；仍可搜索标题和编号。</p>}{!index&&!error&&<p className="muted">正在加载正文索引……</p>}
    {terms.length>0&&<p className="muted">匹配 {results.length} 篇教程</p>}
    {results.map(e=><article className="panel search-result" key={e.path}><div className="eyebrow">{e.module} · {e.id} · {e.priority}</div><h2><Link to={docRoute(e.path)}>{e.title}</Link></h2><p>{e.summary}</p></article>)}
    {!terms.length&&<p>输入关键词，搜索全部教程的标题、编号及正文。</p>}
  </section>
}
function Settings({ auth, sample, setAuth }: {auth:Auth|null;sample:string|undefined;setAuth:(a:Auth|null)=>void}) {
  const [token,setToken]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function connect(e:FormEvent) {
    e.preventDefault();if(!sample||busy)return
    const value=token.trim()
    setError('');setBusy(true)
    try { const login=await verifyToken(value,sample);setAuth({token:value,login});setToken('') }
    catch(e){setError(errorMessage(e))}
    finally{setBusy(false)}
  }
  return <section className="settings"><h1>系统设置</h1><div className="panel"><h2>GitHub 写入授权</h2>
    <p>普通访客可直接阅读；保存学习记录需要拥有 dxlcf/ai-fullstack-handbook 仓库写入权限。</p>
    <p className="notice">此仓库公开。保存的学习记录及提交历史也公开，所有访客共享同一份记录。请勿将私人信息写入学习元数据。</p>
    {auth?<><p className="notice success">已验证 GitHub 用户：{auth.login}，已确认读取权限。实际写入权限将在保存时由 GitHub 校验。</p><button onClick={()=>{setAuth(null);setToken('')}}>断开连接</button></>:<form onSubmit={e=>void connect(e)} className="auth-form"><label className="field">Fine-grained personal access token<input type="password" required autoComplete="new-password" spellCheck={false} placeholder="github_pat_…" value={token} onChange={e=>setToken(e.target.value)}/></label><button className="primary" type="submit" disabled={busy||!sample}>{busy?'正在验证…':'连接 GitHub'}</button></form>}
    {error&&<p className="notice error" role="alert">{error}</p>}
    <h3>令牌创建方法</h3><ol><li>打开 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">GitHub 细粒度令牌设置 ↗</a>。</li><li>Resource owner 选择 dxlcf；有效期建议 30 天。</li><li>Repository access 选择 Only select repositories，仅勾选 ai-fullstack-handbook。</li><li>Repository permissions：Contents 选择 Read and write；Metadata 保持 Read-only；其他权限不授予。</li><li>复制令牌到上方密码输入框，不要将令牌发送给聊天工具或提交到仓库。</li></ol>
    <p className="muted">令牌仅保存在当前页面的内存，不写入浏览器持久存储或构建产物，不发送至 GitHub API 以外的服务。刷新或关闭页面后需要重新连接。仓库 Contents 写权限并非仅限三个字段；请仅在确认站点代码可信时授权。</p>
    </div><div className="panel"><h2>学习属性规范</h2><p>阅读日期可清空；勾选已读且日期为空时自动记录浏览器当地日期。掌握程度独立于阅读状态，可选择了解、熟悉、精通或尚未评估。只有点击保存才会向 GitHub 发起提交。</p></div></section>
}
