import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { personalOf } from '../lib/progress.ts'
import type { LearningController } from '../lib/useLearning.ts'
import { docRoute } from '../lib/paths.ts'
import type { Entry } from '../types.ts'
import { IconArrowRight, IconBookmark, IconExternal, IconSearch } from './Icons.tsx'

export function shareCategories(entries: Entry[]) {
  const counts = new Map<string, number>()
  for (const e of entries) {
    const cat = e.category ?? '日常分享'
    counts.set(cat, (counts.get(cat) ?? 0) + 1)
  }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count }))
}

export function shareTags(entries: Entry[]) {
  const counts = new Map<string, number>()
  for (const e of entries) {
    for (const tag of e.tags ?? []) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
    .map(([name, count]) => ({ name, count }))
}

export default function SharesView({
  entries,
  learning,
}: {
  entries: Entry[]
  learning: LearningController
}) {
  const [params, setParams] = useSearchParams()
  const activeCategory = params.get('category') ?? ''
  const activeTag = params.get('tag') ?? ''
  const [filter, setFilter] = useState('')

  const categories = useMemo(() => shareCategories(entries), [entries])
  const tags = useMemo(() => shareTags(entries), [entries])

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    return entries.filter((e) => {
      if (activeCategory && (e.category ?? '日常分享') !== activeCategory) return false
      if (activeTag && !(e.tags ?? []).includes(activeTag)) return false
      if (needle) {
        const hay = [
          e.title,
          e.summary,
          e.category ?? '',
          ...(e.tags ?? []),
          e.meta?.scope ?? '',
          ...(e.meta?.platforms ?? []),
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(needle)) return false
      }
      return true
    })
  }, [entries, activeCategory, activeTag, filter])

  const hasFilters = !!(activeCategory || activeTag || filter.trim())
  const lead = !hasFilters ? filtered.find((e) => e.featured) ?? null : null
  const listItems = lead ? filtered.filter((e) => e.id !== lead.id) : filtered

  function updateParam(key: 'category' | 'tag', value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  function clearAll() {
    setFilter('')
    setParams({})
  }

  return (
    <div className="page-container fade-in">
      <header className="channel-header">
        <div className="channel-kicker">日常分享</div>
        <h1>日常分享</h1>
        <p className="channel-lead">
          记录日常发现的开源项目、实用工具、Agent Skill 与工程实践随笔。支持全站全文检索、划词收藏与 Markdown 笔记同步，不计入知识库学习进度。
        </p>
        <div className="channel-meta-line tabular">
          <span>共 {entries.length} 篇分享</span>
          {categories.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{categories.length} 个分类</span>
            </>
          )}
          {entries[0]?.date && (
            <>
              <span aria-hidden="true">·</span>
              <span>最近更新 {entries[0].date}</span>
            </>
          )}
        </div>
      </header>

      {entries.length === 0 ? (
        <div className="panel empty-filter">
          <p className="muted">暂无日常分享内容。</p>
        </div>
      ) : (
        <>
          <section className="channel-toolbar" aria-label="日常分享筛选">
            <div className="channel-filter-row">
              <div className="segmented-control channel-tabs" role="group" aria-label="按分类筛选">
                <button
                  type="button"
                  aria-pressed={!activeCategory}
                  onClick={() => updateParam('category', '')}
                >
                  全部 <span className="tab-count tabular">{entries.length}</span>
                </button>
                {categories.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={activeCategory === c.name}
                    onClick={() => updateParam('category', activeCategory === c.name ? '' : c.name)}
                  >
                    {c.name} <span className="tab-count tabular">{c.count}</span>
                  </button>
                ))}
              </div>

              <div className="filter-search channel-search">
                <IconSearch size={14} />
                <input
                  type="search"
                  aria-label="筛选日常分享"
                  placeholder="筛选标题、标签或平台…"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </div>
            </div>

            {tags.length > 0 && (
              <div className="channel-tag-bar" role="group" aria-label="按标签筛选">
                <span className="channel-tag-label">标签</span>
                <div className="channel-tag-list">
                  {tags.map((t) => (
                    <button
                      key={t.name}
                      type="button"
                      className={'tag-filter-btn' + (activeTag === t.name ? ' is-active' : '')}
                      aria-pressed={activeTag === t.name}
                      onClick={() => updateParam('tag', activeTag === t.name ? '' : t.name)}
                    >
                      {t.name}
                    </button>
                  ))}
                  {hasFilters && (
                    <button type="button" className="quiet compact-btn" onClick={clearAll}>
                      清空筛选
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          {lead && (
            <article className="panel topic-lead-card">
              <div className="topic-meta-row tabular">
                <span className="topic-category-text">{lead.category ?? '日常分享'}</span>
                {lead.date && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{lead.date}</span>
                  </>
                )}
                {lead.meta?.scope && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{lead.meta.scope}</span>
                  </>
                )}
                {lead.meta?.platforms?.length ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>适用：{lead.meta.platforms.join(' / ')}</span>
                  </>
                ) : null}
              </div>

              <h2 className="topic-lead-title">
                <Link to={docRoute(lead.path)}>{lead.title}</Link>
              </h2>
              <p className="topic-summary">{lead.summary}</p>

              <div className="topic-card-foot">
                <div className="topic-inline-tags">
                  {(lead.tags ?? []).map((tag, i) => (
                    <span key={tag}>
                      {i > 0 && <span className="meta-sep" aria-hidden="true"> / </span>}
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="topic-foot-actions">
                  {lead.meta?.repo && (
                    <a className="quiet link-button compact-btn" href={lead.meta.repo} target="_blank" rel="noreferrer">
                      <span>仓库地址</span>
                      <IconExternal size={13} />
                    </a>
                  )}
                  <Link className="primary link-button compact-btn" to={docRoute(lead.path)}>
                    <span>阅读全文</span>
                    <IconArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </article>
          )}

          {!filtered.length ? (
            <div className="panel empty-filter">
              <p className="muted">没有符合当前条件的日常分享内容。</p>
              <button type="button" className="quiet" onClick={clearAll}>
                查看全部分享
              </button>
            </div>
          ) : listItems.length > 0 ? (
            <div className="topic-list">
              {listItems.map((item) => {
                const p = personalOf(learning.store, item.id)
                const clipCount = p.annotations.length
                return (
                  <article className="panel topic-card" key={item.id}>
                    <div className="topic-meta-row tabular">
                      <span className="topic-category-text">{item.category ?? '日常分享'}</span>
                      {item.date && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.date}</span>
                        </>
                      )}
                      {item.meta?.version && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.meta.version}</span>
                        </>
                      )}
                      {item.meta?.platforms?.length ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>适用：{item.meta.platforms.join(' / ')}</span>
                        </>
                      ) : null}
                      {item.meta?.scope && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.meta.scope}</span>
                        </>
                      )}
                      {(p.favorite || clipCount > 0) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="topic-saved-hint">
                            <IconBookmark size={12} filled />
                            <span>{clipCount > 0 ? `${clipCount} 处摘录` : '已收藏'}</span>
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="topic-card-title">
                      <Link to={docRoute(item.path)}>{item.title}</Link>
                    </h3>
                    <p className="topic-summary">{item.summary}</p>

                    <div className="topic-card-foot">
                      <div className="topic-inline-tags">
                        {(item.tags ?? []).map((tag, i) => (
                          <span key={tag}>
                            {i > 0 && <span className="meta-sep" aria-hidden="true"> / </span>}
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="topic-foot-actions">
                        {item.meta?.repo && (
                          <a className="quiet link-button compact-btn" href={item.meta.repo} target="_blank" rel="noreferrer">
                            <span>源码</span>
                            <IconExternal size={13} />
                          </a>
                        )}
                        <Link className="topic-read-link" to={docRoute(item.path)}>
                          <span>阅读全文</span>
                          <IconArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
