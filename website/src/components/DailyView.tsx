import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { personalOf } from '../lib/progress.ts'
import type { LearningController } from '../lib/useLearning.ts'
import { docRoute } from '../lib/paths.ts'
import type { Entry } from '../types.ts'
import { IconArrowRight, IconBookmark, IconSearch } from './Icons.tsx'

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function monthKeyOf(date?: string) {
  return date && /^\d{4}-\d{2}/.test(date) ? date.slice(0, 7) : '其他'
}

export function formatMonthLabel(monthKey: string) {
  const m = /^(\d{4})-(\d{2})$/.exec(monthKey)
  return m ? `${m[1]} 年 ${Number(m[2])} 月` : monthKey
}

function weekdayLabel(date?: string) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return ''
  const d = new Date(date + 'T00:00:00Z')
  return Number.isFinite(d.getTime()) ? WEEKDAYS[d.getUTCDay()] : ''
}

export function dailyMonthArchives(entries: Entry[]) {
  const map = new Map<string, Entry[]>()
  for (const e of entries) {
    const key = monthKeyOf(e.date)
    const list = map.get(key)
    if (list) list.push(e)
    else map.set(key, [e])
  }
  return Array.from(map.entries()).map(([month, items]) => ({
    month,
    label: formatMonthLabel(month),
    count: items.length,
    entries: items,
  }))
}

export default function DailyView({
  entries,
  learning,
}: {
  entries: Entry[]
  learning: LearningController
}) {
  const [params, setParams] = useSearchParams()
  const activeMonth = params.get('month') ?? ''
  const [filter, setFilter] = useState('')

  const archives = useMemo(() => dailyMonthArchives(entries), [entries])

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    return entries.filter((e) => {
      if (activeMonth && monthKeyOf(e.date) !== activeMonth) return false
      if (needle) {
        const hay = [e.date ?? '', e.issue ?? '', e.title, e.summary, ...(e.tags ?? []), ...(e.highlights ?? [])]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(needle)) return false
      }
      return true
    })
  }, [entries, activeMonth, filter])

  const grouped = useMemo(() => dailyMonthArchives(filtered), [filtered])
  const hasFilters = !!(activeMonth || filter.trim())

  function setMonth(month: string) {
    const next = new URLSearchParams(params)
    if (month) next.set('month', month)
    else next.delete('month')
    setParams(next)
  }

  function clearAll() {
    setFilter('')
    setParams({})
  }

  return (
    <div className="page-container fade-in">
      <header className="channel-header">
        <div className="channel-kicker">每日动态</div>
        <h1>每日 AI 早报</h1>
        <p className="channel-lead">
          追踪大模型、Agent 工程、MCP 生态与工业 AI 前沿进展。按日期倒序呈现核心要点，列表页即可完成每日速览，点击进入全文精读与划词摘录。
        </p>
        <div className="channel-meta-line tabular">
          <span>已归档 {entries.length} 期</span>
          {archives.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>跨越 {archives.length} 个月份</span>
            </>
          )}
          {entries[0]?.date && (
            <>
              <span aria-hidden="true">·</span>
              <span>最新一期 {entries[0].date}</span>
            </>
          )}
        </div>
      </header>

      {entries.length === 0 ? (
        <div className="panel empty-filter">
          <p className="muted">暂无 AI 早报内容。</p>
        </div>
      ) : (
        <>
          <section className="channel-toolbar" aria-label="早报归档筛选">
            <div className="channel-filter-row">
              <div className="segmented-control channel-tabs" role="group" aria-label="按月份筛选">
                <button type="button" aria-pressed={!activeMonth} onClick={() => setMonth('')}>
                  全部月份 <span className="tab-count tabular">{entries.length}</span>
                </button>
                {archives.map((a) => (
                  <button
                    key={a.month}
                    type="button"
                    aria-pressed={activeMonth === a.month}
                    onClick={() => setMonth(activeMonth === a.month ? '' : a.month)}
                  >
                    {a.month} <span className="tab-count tabular">{a.count}</span>
                  </button>
                ))}
              </div>

              <div className="filter-search channel-search">
                <IconSearch size={14} />
                <input
                  type="search"
                  aria-label="筛选早报要点"
                  placeholder="检索早报日期、关键词或要点…"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </div>
            </div>
          </section>

          {!grouped.length ? (
            <div className="panel empty-filter">
              <p className="muted">没有找到符合当前筛选条件的 AI 早报。</p>
              {hasFilters && (
                <button type="button" className="quiet" onClick={clearAll}>
                  查看全部早报
                </button>
              )}
            </div>
          ) : (
        <div className="daily-archive-groups">
          {grouped.map((group) => (
            <section className="daily-month-section" key={group.month} aria-label={group.label}>
              <div className="daily-month-header">
                <h2>{group.label}</h2>
                <span className="muted tabular">{group.count} 期</span>
              </div>

              <div className="daily-timeline">
                {group.entries.map((item) => {
                  const p = personalOf(learning.store, item.id)
                  const clipCount = p.annotations.length
                  const dayShort = item.date ? item.date.slice(5) : item.id
                  const wk = weekdayLabel(item.date)
                  return (
                    <article className="daily-item" key={item.id}>
                      <div className="daily-date-col tabular">
                        <div className="daily-date-day">{dayShort}</div>
                        <div className="daily-date-sub">
                          {wk}
                          {item.issue ? ` · ${item.issue}` : ''}
                        </div>
                      </div>

                      <div className="panel daily-card">
                        <div className="daily-card-head">
                          <h3>
                            <Link to={docRoute(item.path)}>{item.title}</Link>
                          </h3>
                          {(p.favorite || clipCount > 0) && (
                            <span className="topic-saved-hint tabular">
                              <IconBookmark size={12} filled />
                              <span>{clipCount > 0 ? `${clipCount} 处摘录` : '已收藏'}</span>
                            </span>
                          )}
                        </div>

                        {item.highlights && item.highlights.length > 0 ? (
                          <ul className="daily-highlights">
                            {item.highlights.map((point, idx) => (
                              <li key={idx}>{point}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="topic-summary">{item.summary}</p>
                        )}

                        <div className="topic-card-foot">
                          <div className="topic-inline-tags">
                            {(item.tags ?? []).map((tag, i) => (
                              <span key={tag}>
                                {i > 0 && <span className="meta-sep" aria-hidden="true"> · </span>}
                                {tag}
                              </span>
                            ))}
                          </div>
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
            </section>
          ))}
        </div>
          )}
        </>
      )}
    </div>
  )
}
