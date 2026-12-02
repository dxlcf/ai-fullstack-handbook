import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { personalOf } from '../lib/progress.ts'
import { recordTags, type Annotation, type Personal } from '../lib/personal.ts'
import { today } from '../lib/metadata.ts'
import { docRoute } from '../lib/paths.ts'
import type { LearningController } from '../lib/useLearning.ts'
import type { Entry } from '../types.ts'
import Select, { type SelectOption } from './Select.tsx'
import {
  FavoriteButton,
  SafeNoteMarkdown,
  TagEditor,
  canEdit,
  collectAllTags,
} from './PersonalReader.tsx'
import {
  IconArrowRight,
  IconBookmark,
  IconClock,
  IconDownload,
  IconEdit,
  IconLocate,
  IconSearch,
  IconTag,
  IconTrash,
} from './Icons.tsx'

export const PERSONAL_VIEWS = [
  ['favorites', '我的收藏'],
  ['history', '阅读历史'],
] as const

type View = (typeof PERSONAL_VIEWS)[number][0]
type Row = { id: string; entry?: Entry; record: Personal }

function hasCollection(record: Personal) {
  return record.annotations.length > 0 || record.favorite || !!record.note.trim() || record.tags.length > 0
}

function downloadMarkdown(rows: Row[]) {
  const content = ['# 我的知识收藏与笔记', '', '导出时间：' + new Date().toISOString(), '']
  for (const { id, entry, record } of rows) {
    if (!hasCollection(record)) continue
    content.push('## ' + id + ' ' + (entry?.title ?? '原教程已不在索引中'), '')
    if (entry) content.push('[打开原文](' + location.origin + import.meta.env.BASE_URL + '#' + docRoute(entry.path) + ')', '')
    if (record.tags.length) content.push('文章标签：' + record.tags.join('、'), '')
    if (record.note.trim()) content.push('### 整篇笔记', '', record.note, '')
    if (record.annotations.length) {
      content.push('### 收藏片段与笔记', '')
      for (const a of record.annotations) {
        const tagLine = a.tags?.length ? ' · 标签：' + a.tags.join('、') : ''
        content.push('**' + (a.updated_at ?? a.created_at).slice(0, 10) + tagLine + '**', '', a.anchor.quote.split(/\r?\n/).map((s) => '> ' + s).join('\n'), '')
        if (a.note.trim()) content.push(a.note, '')
      }
    }
  }
  const url = URL.createObjectURL(new Blob([content.join('\n')], { type: 'text/markdown;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'ai-handbook-notes-' + today() + '.md'
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function latestClipTime(record: Personal): string {
  let latest = record.favorite_at ?? ''
  for (const a of record.annotations) {
    const t = a.updated_at ?? a.created_at
    if (t > latest) latest = t
  }
  return latest || record.last_read || ''
}

function matchesClip(
  a: Annotation,
  docMatched: boolean,
  needle: string,
  onlyNotes: boolean,
  tag: string,
  docHasTag: boolean,
) {
  if (onlyNotes && !a.note.trim()) return false
  if (tag && !(a.tags?.includes(tag) || docHasTag)) return false
  if (!needle) return true
  if (docMatched) return true
  return [a.anchor.quote, a.note, ...(a.tags ?? [])].join(' ').toLowerCase().includes(needle)
}

function CenterClipCard({
  docId,
  entry,
  record,
  annotation,
  learning,
  allTags,
  activeTag,
  onToggleTag,
}: {
  docId: string
  entry?: Entry
  record: Personal
  annotation: Annotation
  learning: LearningController
  allTags: string[]
  activeTag: string
  onToggleTag: (tag: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState(annotation.note)
  const [tags, setTags] = useState<string[]>(annotation.tags ?? [])
  const editable = canEdit(learning)

  useEffect(() => {
    if (!editing) {
      setNote(annotation.note)
      setTags(annotation.tags ?? [])
    }
  }, [annotation, editing])

  async function save() {
    if (!editable) return
    const next: Annotation = {
      ...annotation,
      note,
      updated_at: new Date().toISOString(),
      ...(tags.length ? { tags } : {}),
    }
    if (!tags.length) delete next.tags
    const ok = await learning.updatePersonal(docId, record, {
      annotations: record.annotations.map((x) => (x.id === annotation.id ? next : x)),
    })
    if (ok) setEditing(false)
  }

  async function remove() {
    if (!editable) return
    if (!window.confirm('取消收藏这段内容及其对应笔记？')) return
    await learning.updatePersonal(docId, record, {
      annotations: record.annotations.filter((x) => x.id !== annotation.id),
    })
  }

  return (
    <div className="personal-clip-card">
      <blockquote className="personal-clip-quote">{annotation.anchor.quote}</blockquote>

      {editing ? (
        <div className="clip-inline-edit">
          <textarea
            aria-label="对应笔记"
            placeholder="记录对这段内容的理解、重点或疑问…"
            rows={4}
            maxLength={4000}
            value={note}
            disabled={!editable}
            onChange={(e) => setNote(e.target.value)}
          />
          <TagEditor tags={tags} suggestions={allTags} disabled={!editable} onChange={setTags} />
          <div className="clip-edit-actions">
            <button type="button" className="primary compact-btn" disabled={!editable} onClick={() => void save()}>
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
            <div className="personal-clip-note">
              <SafeNoteMarkdown text={annotation.note} />
            </div>
          ) : (
            <button
              type="button"
              className="quiet clip-add-note-btn"
              disabled={!editable}
              onClick={() => {
                setNote('')
                setTags(annotation.tags ?? [])
                setEditing(true)
              }}
            >
              <IconEdit size={13} />
              <span>添加笔记</span>
            </button>
          )}

          <div className="personal-clip-foot">
            <div className="personal-clip-meta">
              <span className="muted tabular">{(annotation.updated_at ?? annotation.created_at).slice(0, 10)}</span>
              {(annotation.tags?.length ?? 0) > 0 && (
                <div className="personal-tags">
                  {annotation.tags!.map((t) => (
                    <button
                      type="button"
                      key={t}
                      className={'tag-filter-btn ' + (activeTag === t ? 'is-active' : '')}
                      onClick={() => onToggleTag(t)}
                    >
                      <IconTag size={11} />
                      <span>{t}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="personal-clip-actions">
              {entry && (
                <Link className="quiet compact-btn link-button" to={docRoute(entry.path) + '#annotation-' + annotation.id}>
                  <IconLocate size={13} />
                  <span>定位原文</span>
                </Link>
              )}
              <button
                type="button"
                className="quiet compact-btn"
                disabled={!editable}
                onClick={() => {
                  setNote(annotation.note)
                  setTags(annotation.tags ?? [])
                  setEditing(true)
                }}
              >
                <IconEdit size={13} />
                <span>编辑</span>
              </button>
              <button type="button" className="quiet danger-quiet compact-btn" disabled={!editable} onClick={() => void remove()}>
                <IconTrash size={13} />
                <span>删除</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function LegacyNoteBlock({
  docId,
  record,
  learning,
}: {
  docId: string
  record: Personal
  learning: LearningController
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(record.note)
  const editable = canEdit(learning)

  useEffect(() => {
    if (!editing) setDraft(record.note)
  }, [record.note, editing])

  if (!record.note.trim()) return null

  return (
    <div className="personal-clip-card legacy-card">
      <div className="legacy-card-head">
        <span className="badge badge-neutral">整篇笔记（历史记录）</span>
      </div>
      {editing ? (
        <div className="clip-inline-edit">
          <textarea value={draft} rows={4} maxLength={32000} disabled={!editable} onChange={(e) => setDraft(e.target.value)} />
          <div className="clip-edit-actions">
            <button
              type="button"
              className="primary compact-btn"
              disabled={!editable}
              onClick={() =>
                void learning.updatePersonal(docId, record, { note: draft }).then((ok) => {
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
        <>
          <div className="personal-clip-note">
            <SafeNoteMarkdown text={record.note} />
          </div>
          <div className="personal-clip-foot">
            <span className="muted">历史整篇笔记</span>
            <div className="personal-clip-actions">
              <button type="button" className="quiet compact-btn" disabled={!editable} onClick={() => setEditing(true)}>
                <IconEdit size={13} />
                <span>编辑</span>
              </button>
              <button
                type="button"
                className="quiet danger-quiet compact-btn"
                disabled={!editable}
                onClick={() => {
                  if (window.confirm('删除这条整篇历史笔记？')) void learning.updatePersonal(docId, record, { note: '' })
                }}
              >
                <IconTrash size={13} />
                <span>删除</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default function PersonalCenter({ entries, learning }: { entries: Entry[]; learning: LearningController }) {
  const params = useParams()
  const view: View = params.view === 'history' ? 'history' : 'favorites'
  const [query, setQuery] = useState('')
  const [module, setModule] = useState('')
  const [tag, setTag] = useState('')
  const [onlyNotes, setOnlyNotes] = useState(params.view === 'notes')

  useEffect(() => {
    if (params.view === 'notes') setOnlyNotes(true)
  }, [params.view])

  const rows = useMemo<Row[]>(() => {
    const index = new Map(entries.map((e) => [e.id, e]))
    return Object.keys(learning.store.personal ?? {}).map((id) => ({
      id,
      entry: index.get(id),
      record: personalOf(learning.store, id),
    }))
  }, [entries, learning.store])

  const allTags = useMemo(() => collectAllTags(learning.store), [learning.store])
  const tagCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const row of rows) {
      for (const a of row.record.annotations) {
        for (const t of a.tags ?? []) map.set(t, (map.get(t) ?? 0) + 1)
      }
      for (const t of row.record.tags) {
        if (!row.record.annotations.some((a) => a.tags?.includes(t))) {
          map.set(t, (map.get(t) ?? 0) + 1)
        }
      }
    }
    return map
  }, [rows])

  const moduleOptions = useMemo<SelectOption[]>(
    () => [{ value: '', label: '全部模块' }, ...Array.from(new Set(entries.map((e) => e.module))).map((m) => ({ value: m, label: m }))],
    [entries],
  )

  const collectionStats = useMemo(() => {
    let clips = 0
    let noted = 0
    let docs = 0
    for (const row of rows) {
      if (!hasCollection(row.record)) continue
      docs++
      clips += row.record.annotations.length
      noted += row.record.annotations.filter((a) => !!a.note.trim()).length
      if (row.record.note.trim()) {
        clips++
        noted++
      } else if (row.record.annotations.length === 0 && row.record.favorite) {
        clips++
      }
    }
    return { clips, noted, docs }
  }, [rows])

  const historyRows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows
      .filter(({ id, entry, record }) => {
        if (!record.last_read) return false
        if (module && entry?.module !== module) return false
        if (needle && ![id, entry?.title, entry?.module].join(' ').toLowerCase().includes(needle)) return false
        return true
      })
      .sort((a, b) => (b.record.last_read ?? '').localeCompare(a.record.last_read ?? ''))
  }, [rows, module, query])

  const totalHistoryCount = useMemo(() => rows.filter((r) => !!r.record.last_read).length, [rows])

  const filteredFavorites = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const result: { row: Row; clips: Annotation[]; showLegacyNote: boolean }[] = []

    for (const row of rows) {
      const { id, entry, record } = row
      if (!hasCollection(record)) continue
      if (module && entry?.module !== module) continue
      const docHasTag = !!tag && record.tags.includes(tag)
      const docMatched = !!needle && [id, entry?.title, entry?.module, ...record.tags].join(' ').toLowerCase().includes(needle)

      const clips = record.annotations.filter((a) => matchesClip(a, docMatched, needle, onlyNotes, tag, docHasTag))
      const legacyNoteMatches =
        !!record.note.trim() && (!tag || docHasTag) && (!needle || docMatched || record.note.toLowerCase().includes(needle))

      const docOnlyMatches =
        !onlyNotes &&
        record.favorite &&
        record.annotations.length === 0 &&
        !record.note.trim() &&
        (!tag || docHasTag) &&
        (!needle || docMatched)

      if (clips.length > 0 || legacyNoteMatches || docOnlyMatches) {
        result.push({ row, clips, showLegacyNote: legacyNoteMatches })
      }
    }

    result.sort((a, b) => latestClipTime(b.row.record).localeCompare(latestClipTime(a.row.record)))
    return result
  }, [rows, module, query, tag, onlyNotes])

  const hasFilters = !!(query.trim() || module || tag || onlyNotes)
  const title = view === 'history' ? '阅读历史' : '我的收藏'

  function clearFilters() {
    setQuery('')
    setModule('')
    setTag('')
    setOnlyNotes(false)
  }

  return (
    <div className="page-container fade-in">
      <div className="page-title">
        <div className="eyebrow">PERSONAL KNOWLEDGE</div>
        <h1>{title}</h1>
        <p>
          与你的学习进度一同保存，{learning.connection ? '当前使用个人 GitHub 私有仓库' : '当前仅保存在本地浏览器'}。
          <Link to="/settings">学习设置</Link>
        </p>
      </div>

      <div className="personal-center-tabs" role="navigation" aria-label="个人知识视图">
        <NavLink to="/personal/favorites" className={({ isActive }) => (isActive || view === 'favorites' ? 'active' : '')}>
          <IconBookmark size={14} />
          <span>我的收藏</span>
          <small>{collectionStats.clips}</small>
        </NavLink>
        <NavLink to="/personal/history" className={({ isActive }) => (isActive ? 'active' : '')}>
          <IconClock size={14} />
          <span>阅读历史</span>
          <small>{totalHistoryCount}</small>
        </NavLink>
      </div>

      {learning.error && <p className="notice error" role="alert">{learning.error}</p>}
      {!learning.connection && learning.localError && <p className="notice error" role="alert">{learning.localError}</p>}

      {view === 'favorites' ? (
        <section className="panel personal-center-panel">
          <div className="section-heading">
            <div>
              <p className="personal-summary">
                {collectionStats.clips > 0 ? (
                  <>
                    共 <strong>{collectionStats.clips}</strong> 条收藏 · 其中 <strong>{collectionStats.noted}</strong> 条附带笔记 · 涉及{' '}
                    <strong>{collectionStats.docs}</strong> 篇教程
                  </>
                ) : (
                  '暂无收藏内容'
                )}
              </p>
            </div>
            {collectionStats.clips > 0 && (
              <button
                type="button"
                className="quiet"
                disabled={learning.busy || (!learning.connection && !!learning.localError)}
                onClick={() => downloadMarkdown(rows)}
              >
                <IconDownload size={14} />
                <span>导出 Markdown</span>
              </button>
            )}
          </div>

          {collectionStats.clips > 0 && (
            <div className="personal-toolbar">
              <div className="filter-search">
                <IconSearch size={14} />
                <input
                  aria-label="搜索收藏和笔记"
                  type="search"
                  placeholder="搜索标题、摘录、笔记或标签…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="segmented-control" role="group" aria-label="筛选范围">
                <button type="button" aria-pressed={!onlyNotes} onClick={() => setOnlyNotes(false)}>
                  全部
                </button>
                <button type="button" aria-pressed={onlyNotes} onClick={() => setOnlyNotes(true)}>
                  仅看有笔记
                </button>
              </div>
              <Select ariaLabel="知识模块" value={module} options={moduleOptions} onChange={setModule} />
              {hasFilters && (
                <button type="button" className="quiet" onClick={clearFilters}>
                  清空筛选
                </button>
              )}
            </div>
          )}

          {allTags.length > 0 && (
            <div className="tag-filter-row" aria-label="按标签筛选">
              <button
                type="button"
                className={'tag-filter-btn ' + (!tag ? 'is-active' : '')}
                aria-pressed={!tag}
                onClick={() => setTag('')}
              >
                全部标签
              </button>
              {allTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={'tag-filter-btn ' + (tag === t ? 'is-active' : '')}
                  aria-pressed={tag === t}
                  onClick={() => setTag(tag === t ? '' : t)}
                >
                  <IconTag size={11} />
                  <span>{t}</span>
                  <small>{tagCounts.get(t) ?? 0}</small>
                </button>
              ))}
            </div>
          )}

          {!filteredFavorites.length ? (
            <div className="empty-panel personal-empty">
              <div className="empty-icon-circle" aria-hidden="true">
                <IconBookmark size={22} />
              </div>
              <h3>{collectionStats.clips === 0 ? '还没有收藏或笔记' : '没有匹配的收藏记录'}</h3>
              <p className="muted">
                {collectionStats.clips === 0
                  ? '打开任意教程阅读时，选中文字或代码即可一键「收藏」或「记笔记」，每份笔记都会与对应的收藏内容绑定。'
                  : '尝试更换关键词或放宽筛选条件。'}
              </p>
              <div className="actions">
                {collectionStats.clips === 0 ? (
                  <Link className="primary link-button" to="/">
                    <span>浏览知识教程</span>
                    <IconArrowRight size={14} />
                  </Link>
                ) : (
                  <button type="button" className="quiet" onClick={clearFilters}>
                    清空筛选条件
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="personal-group-list">
              {filteredFavorites.map(({ row: { id, entry, record }, clips, showLegacyNote }) => (
                <article className="personal-doc-group" key={id}>
                  <div className="personal-doc-head">
                    <div className="personal-doc-meta">
                      <span className="doc-id">{id}</span>
                      {entry && <span className="table-module">{entry.module}</span>}
                      {entry?.progress.mastery && <span className="badge badge-neutral">{entry.progress.mastery}</span>}
                    </div>
                    <div className="personal-doc-title-row">
                      <h3>{entry ? <Link to={docRoute(entry.path)}>{entry.title}</Link> : '原教程已不在索引中'}</h3>
                      {record.favorite && <FavoriteButton id={id} learning={learning} compact />}
                    </div>
                    {record.tags.length > 0 && (
                      <div className="personal-tags doc-legacy-tags">
                        {record.tags.map((t) => (
                          <button
                            type="button"
                            key={t}
                            className={'tag-filter-btn ' + (tag === t ? 'is-active' : '')}
                            onClick={() => setTag(tag === t ? '' : t)}
                          >
                            <IconTag size={11} />
                            <span>{t}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {showLegacyNote && <LegacyNoteBlock docId={id} record={record} learning={learning} />}

                  {clips.length > 0 && (
                    <div className="personal-clip-list">
                      {clips.map((a) => (
                        <CenterClipCard
                          key={a.id}
                          docId={id}
                          entry={entry}
                          record={record}
                          annotation={a}
                          learning={learning}
                          allTags={allTags}
                          activeTag={tag}
                          onToggleTag={(t) => setTag(tag === t ? '' : t)}
                        />
                      ))}
                    </div>
                  )}

                  {!clips.length && !showLegacyNote && record.favorite && (
                    <p className="muted doc-favorite-only-tip">已收藏整篇教程，阅读时选中段落可继续添加摘录和笔记。</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="panel personal-center-panel">
          <div className="section-heading">
            <p className="personal-summary">
              {totalHistoryCount > 0 ? (
                <>
                  共 <strong>{totalHistoryCount}</strong> 篇阅读记录 · 按最近阅读时间排序
                </>
              ) : (
                '暂无阅读历史'
              )}
            </p>
          </div>

          {totalHistoryCount > 0 && (
            <div className="personal-toolbar">
              <div className="filter-search">
                <IconSearch size={14} />
                <input
                  aria-label="搜索阅读历史"
                  type="search"
                  placeholder="搜索编号、标题或模块…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <Select ariaLabel="知识模块" value={module} options={moduleOptions} onChange={setModule} />
              {(query.trim() || module) && (
                <button type="button" className="quiet" onClick={clearFilters}>
                  清空筛选
                </button>
              )}
            </div>
          )}

          {!historyRows.length ? (
            <div className="empty-panel personal-empty">
              <div className="empty-icon-circle" aria-hidden="true">
                <IconClock size={22} />
              </div>
              <h3>{totalHistoryCount === 0 ? '还没有阅读记录' : '没有匹配的阅读记录'}</h3>
              <p className="muted">
                {totalHistoryCount === 0
                  ? '打开教程并停留片刻后会自动记录阅读进度，下次可直接从主页或这里断点续读。'
                  : '尝试更换关键词或筛选条件。'}
              </p>
              <div className="actions">
                {totalHistoryCount === 0 ? (
                  <Link className="primary link-button" to="/">
                    <span>去开始阅读</span>
                    <IconArrowRight size={14} />
                  </Link>
                ) : (
                  <button type="button" className="quiet" onClick={clearFilters}>
                    清空筛选条件
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="personal-history-list">
              {historyRows.map(({ id, entry, record }) => (
                <article className="personal-history-item" key={id}>
                  <div className="history-item-main">
                    <div className="personal-doc-meta">
                      <span className="doc-id">{id}</span>
                      {entry && <span className="table-module">{entry.module}</span>}
                      {record.resume && <span className="badge badge-p1">已读至 {record.resume.percent}%</span>}
                      {record.annotations.length > 0 && <span className="badge badge-p0">已收藏 {record.annotations.length} 处</span>}
                    </div>
                    <h3>{entry ? <Link to={docRoute(entry.path)}>{entry.title}</Link> : '原教程已不在索引中'}</h3>
                    <p className="muted history-item-time">
                      最近阅读：{record.last_read ? new Date(record.last_read).toLocaleString('zh-CN') : ''}
                    </p>
                  </div>
                  {entry && (
                    <Link className="primary link-button compact-btn" to={docRoute(entry.path) + (record.resume ? '?resume=1' : '')}>
                      <span>继续阅读</span>
                      <IconArrowRight size={14} />
                    </Link>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
