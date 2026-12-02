import { useMemo, useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { personalOf } from '../lib/progress.ts'
import { nextReview, type Personal } from '../lib/personal.ts'
import { today } from '../lib/metadata.ts'
import { docRoute } from '../lib/paths.ts'
import type { LearningController } from '../lib/useLearning.ts'
import type { Entry } from '../types.ts'
import { canEdit, COLOR_LABELS, FavoriteButton } from './PersonalReader.tsx'

export const PERSONAL_VIEWS = [
  ['favorites','我的收藏','☆'], ['highlights','我的高亮','▰'], ['notes','我的笔记','✎'],
  ['tags','我的标签','#'], ['history','阅读历史','◷'], ['review','复习中心','↻'],
] as const
type View = typeof PERSONAL_VIEWS[number][0]
type Row = { id: string; entry?: Entry; record: Personal }
function downloadMarkdown(rows: Row[]) {
  const content = ['# 我的知识笔记', '', '导出时间：'+new Date().toISOString(), '']
  for (const {id,entry,record} of rows) {
    if (!record.note && !record.annotations.length && !record.tags.length) continue
    content.push('## '+id+' '+(entry?.title ?? '原教程已不在索引中'),'')
    if(entry) content.push('[打开原文]('+location.origin+import.meta.env.BASE_URL+'#'+docRoute(entry.path)+')','')
    if(record.tags.length) content.push('标签：'+record.tags.join('、'),'')
    if(record.note) content.push('### 文档笔记','',record.note,'')
    if(record.annotations.length) {
      content.push('### 高亮与批注','')
      for(const a of record.annotations) {
        content.push('**'+COLOR_LABELS[a.color]+' · '+a.created_at.slice(0,10)+'**','',a.anchor.quote.split(/\r?\n/).map(s=>'> '+s).join('\n'),'')
        if(a.note) content.push(a.note,'')
      }
    }
  }
  const url = URL.createObjectURL(new Blob([content.join('\n')],{type:'text/markdown;charset=utf-8'}))
  const a = document.createElement('a')
  a.href=url; a.download='ai-handbook-notes-'+today()+'.md'
  document.body.appendChild(a); a.click(); a.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function matches(record: Personal, view: View) {
  switch(view) {
    case 'favorites': return record.favorite
    case 'highlights': return record.annotations.length > 0
    case 'notes': return !!record.note.trim() || record.annotations.some(a=>a.note.trim())
    case 'tags': return record.tags.length > 0
    case 'history': return !!record.last_read
    case 'review': return !!record.review_due
  }
}
export default function PersonalCenter({ entries, learning }: { entries: Entry[]; learning: LearningController }) {
  const params = useParams()
  const view: View = PERSONAL_VIEWS.find(v=>v[0]===params.view)?.[0] ?? 'favorites'
  const [query,setQuery]=useState('')
  const [module,setModule]=useState('')
  const [mastery,setMastery]=useState('')
  const [tag,setTag]=useState('')
  const [dueOnly,setDueOnly]=useState(false)
  const rows = useMemo<Row[]>(()=>{
    const index = new Map(entries.map(e=>[e.id,e]))
    return Object.keys(learning.store.personal ?? {}).map(id=>({id,entry:index.get(id),record:personalOf(learning.store,id)}))
  },[entries,learning.store])
  const tags = Array.from(new Set(rows.flatMap(row=>row.record.tags))).sort((a,b)=>a.localeCompare(b,'zh-CN'))
  const modules = Array.from(new Set(entries.map(e=>e.module)))
  const needle=query.trim().toLowerCase()
  const filtered = rows.filter(({id,entry,record})=>matches(record,view) &&
    (!module || entry?.module===module) && (!mastery || (entry?.progress.mastery??'none')===mastery) &&
    (!tag || record.tags.includes(tag)) && (view!=='review'||!dueOnly||!!record.review_due&&record.review_due<=today()) &&
    (!needle || [id,entry?.title,record.note,...record.tags,...record.annotations.flatMap(a=>[a.anchor.quote,a.note])].join(' ').toLowerCase().includes(needle)))
  filtered.sort((a,b)=>view==='favorites'?(b.record.favorite_at??'').localeCompare(a.record.favorite_at??''):
    view==='history'?(b.record.last_read??'').localeCompare(a.record.last_read??''):
    view==='review'?(a.record.review_due??'').localeCompare(b.record.review_due??''):a.id.localeCompare(b.id))
  const title=PERSONAL_VIEWS.find(v=>v[0]===view)?.[1] ?? '个人知识'
  const due=rows.filter(r=>r.record.review_due && r.record.review_due<=today()).length
  return <div className="page-container fade-in">
    <div className="page-title"><div className="eyebrow">PERSONAL KNOWLEDGE</div><h1>{title}</h1>
      <p>与你的学习进度一同保存，{learning.connection ? '当前使用个人 GitHub 私有仓库' : '当前仅保存在本地浏览器'}。<Link to="/settings">学习设置</Link></p></div>
    <div className="personal-center-tabs">{PERSONAL_VIEWS.map(([key,label])=>
      <NavLink key={key} to={'/personal/'+key}>{label} <small>{rows.filter(r=>matches(r.record,key)).length}</small></NavLink>
    )}</div>
    {learning.error && <p className="notice error" role="alert">{learning.error}</p>}
    {!learning.connection && learning.localError && <p className="notice error" role="alert">{learning.localError}</p>}
    <section className="panel personal-center-panel">
      <div className="section-heading"><div><h2>{title}</h2><p className="muted">{filtered.length} 篇{view==='review'?' · '+due+' 篇已到期':''}</p></div>
        <button type="button" disabled={learning.busy||(!learning.connection&&!!learning.localError)||!rows.some(r=>r.record.note||r.record.annotations.length||r.record.tags.length)} onClick={()=>downloadMarkdown(rows)}>导出 Markdown 笔记</button></div>
      <div className="personal-filters">
        <input aria-label="搜索个人知识" type="search" placeholder="搜索标题、笔记、摘录、标签…" value={query} onChange={e=>setQuery(e.target.value)} />
        <select aria-label="知识模块" value={module} onChange={e=>setModule(e.target.value)}><option value="">全部模块</option>{modules.map(m=><option key={m}>{m}</option>)}</select>
        <select aria-label="掌握程度" value={mastery} onChange={e=>setMastery(e.target.value)}><option value="">全部掌握程度</option><option value="none">尚未评估</option>{['了解','熟悉','精通'].map(m=><option key={m}>{m}</option>)}</select>
        <select aria-label="标签" value={tag} onChange={e=>setTag(e.target.value)}><option value="">全部标签</option>{tags.map(t=><option key={t}>{t}</option>)}</select>
        {view==='review'&&<label className="check"><input type="checkbox" checked={dueOnly} onChange={e=>setDueOnly(e.target.checked)}/>仅已到期</label>}
        <button type="button" onClick={()=>{setQuery('');setModule('');setMastery('');setTag('');setDueOnly(false)}}>清空筛选</button>
      </div>
      {view==='tags'&&<div className="personal-tags personal-tag-cloud">{tags.map(t=><button key={t} type="button" aria-pressed={tag===t} onClick={()=>setTag(tag===t?'':t)}>{t} · {rows.filter(r=>r.record.tags.includes(t)).length}</button>)}</div>}
      {!filtered.length&&<div className="empty-panel"><p className="muted">暂无匹配记录。{view==='review'?'在教程的管理侧栏加入复习计划。':'打开教程后可进行收藏、选中文字标注、记录笔记和标签。'}</p><Link to="/">前往知识首页</Link></div>}
      {filtered.map(({id,entry,record})=><article className="personal-result" key={id}>
        <div className="personal-result-head">
          <div><span className="doc-id">{id}</span><h3>{entry?<Link to={docRoute(entry.path)}>{entry.title}</Link>:'原教程已不在索引中'}</h3>
            <p className="muted">{entry?.module??'保留个人记录'}{entry?.progress.mastery?' · '+entry.progress.mastery:''}
              {view==='favorites'&&record.favorite_at?' · 收藏于 '+record.favorite_at.slice(0,10):''}</p></div>
          <FavoriteButton id={id} learning={learning}/>
        </div>
        {record.tags.length>0&&<div className="personal-tags">{record.tags.map(t=><button type="button" key={t} onClick={()=>setTag(t)}>{t}</button>)}</div>}
        {view==='notes'&&record.note&&<div className="personal-note-excerpt">{record.note}</div>}
        {(view==='highlights'||view==='notes')&&record.annotations.filter(a=>view==='highlights'||!!a.note.trim()).map(a=><div key={a.id} className="personal-annotation">
          <blockquote className={'quote-color color-'+a.color}>{a.anchor.quote}</blockquote>
          {a.note&&<p className="personal-note-text">{a.note}</p>}
          <p className="muted">{COLOR_LABELS[a.color]} · {a.created_at.slice(0,10)} {entry&&<Link to={docRoute(entry.path)+'#annotation-'+a.id}>定位原文</Link>}</p>
        </div>)}
        {view==='history'&&<div className="actions">
          <span className="muted">{record.last_read?new Date(record.last_read).toLocaleString('zh-CN'):''} {record.resume?' · '+record.resume.percent+'%':''}</span>
          {entry&&<Link className="link-button" to={docRoute(entry.path)+(record.resume?'?resume=1':'')}>继续阅读</Link>}
        </div>}
        {view==='review'&&<div className="actions">
          <span className="muted">{record.review_due && record.review_due<=today()?'已到期':'未到期'} · {record.review_due}</span>
          <button type="button" disabled={!canEdit(learning)} onClick={()=>void learning.updatePersonal(id,record,nextReview(record,true))}>已掌握</button>
          <button type="button" disabled={!canEdit(learning)} onClick={()=>void learning.updatePersonal(id,record,nextReview(record,false))}>需要再看</button>
          <button type="button" disabled={!canEdit(learning)} onClick={()=>{if(window.confirm('移出复习计划？'))void learning.updatePersonal(id,record,{review_due:null,review_stage:0})}}>移出</button>
        </div>}
        {view!=='highlights'&&view!=='notes'&&<p className="muted">标注 {record.annotations.length} 条 · {record.note?'有文档笔记':'无文档笔记'}</p>}
      </article>)}
    </section>
  </div>
}
