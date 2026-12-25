import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { mergeRetiredCollection, personalOf, progressOf } from '../lib/progress.ts'
import type { Annotation, Personal } from '../lib/personal.ts'
import { today } from '../lib/metadata.ts'
import { docRoute } from '../lib/paths.ts'
import type { LearningController } from '../lib/useLearning.ts'
import { CHANNEL_LABELS, channelOf, displayIdOf, isHandbook, type Channel, type Entry } from '../types.ts'
import Select, { type SelectOption } from './Select.tsx'
import {
  ClipItemCard,
  FavoriteButton,
  SafeNoteMarkdown,
  canEdit,
} from './PersonalReader.tsx'
import {
  IconArrowRight,
  IconBookmark,
  IconClock,
  IconDownload,
  IconEdit,
  IconSearch,
  IconTrash,
} from './Icons.tsx'

export const PERSONAL_VIEWS = [
  ['favorites', '我的收藏'],
  ['history', '阅读历史'],
] as const

type View = (typeof PERSONAL_VIEWS)[number][0]
type Row = { id: string; entry?: Entry; record: Personal }
const RETIRED_ID = 'PY-03'
const MERGED_ID = 'PY-01'
const RETIRED_TITLE = 'Python 进阶机制（已合并）'
const RETIRED_SOURCE = 'https://github.com/dxlcf/ai-fullstack-handbook/blob/a9e3cf6f60fa502a6bcfe55e0b7e2dd468d10112/docs/02-python/03-advanced-python.md'
const RETIRED_DATABASE: Readonly<Record<string, { title: string; source: string }>> = Object.freeze({
  'DB-01': { title: '关系数据库与 SQL', source: 'https://github.com/dxlcf/ai-fullstack-handbook/blob/c4280d7a04b074510d3154895b1e6e08607a11f9/docs/02-data/01-relational-model-and-sql.md' },
  'DB-02': { title: 'PostgreSQL 与数据库原理', source: 'https://github.com/dxlcf/ai-fullstack-handbook/blob/c4280d7a04b074510d3154895b1e6e08607a11f9/docs/02-data/02-postgresql.md' },
  'DB-05': { title: '向量索引与 pgvector', source: 'https://github.com/dxlcf/ai-fullstack-handbook/blob/c4280d7a04b074510d3154895b1e6e08607a11f9/docs/02-data/05-vector-storage-and-pgvector.md' },
  'DB-06': { title: '全文搜索与专用向量检索服务', source: 'https://github.com/dxlcf/ai-fullstack-handbook/blob/c4280d7a04b074510d3154895b1e6e08607a11f9/docs/02-data/06-search-engines.md' },
  'DB-07': { title: 'MySQL 与关系型数据库选型', source: 'https://github.com/dxlcf/ai-fullstack-handbook/blob/c4280d7a04b074510d3154895b1e6e08607a11f9/docs/02-data/07-mysql.md' },
})

function entryChannel(id: string, entry?: Entry): Channel {
  if (entry) return channelOf(entry)
  if (id.startsWith('SHARE-') || id.startsWith('TOPIC-')) return 'share'
  if (id.startsWith('DAILY-')) return 'daily'
  return 'handbook'
}

function entryBadgeLabel(id: string, entry?: Entry): string {
  if (!entry) return id
  if (isHandbook(entry)) return displayIdOf(entry)
  return CHANNEL_LABELS[channelOf(entry)]
}

function entrySecondaryLabel(entry?: Entry): string {
  if (!entry) return ''
  if (isHandbook(entry)) return entry.module
  if (channelOf(entry) === 'share') return [entry.category, entry.date].filter(Boolean).join(' · ')
  return [entry.date, entry.issue].filter(Boolean).join(' · ')
}

function hasCollection(record: Personal) {
  return record.annotations.length > 0 || record.favorite || !!record.note.trim()
}

function downloadMarkdown(rows: Row[]) {
  const content = ['# 我的知识收藏与笔记', '', '导出时间：' + new Date().toISOString(), '']
  for (const { id, entry, record } of rows) {
    if (!hasCollection(record)) continue
    const prefix = entry ? (isHandbook(entry) ? displayIdOf(entry) : `[${CHANNEL_LABELS[channelOf(entry)]}]`) : id
    content.push('## ' + prefix + ' ' + (entry?.title ?? RETIRED_DATABASE[id]?.title ?? '原内容已不在索引中'), '')
    if (id === RETIRED_ID) content.push('[查看旧版原文](' + RETIRED_SOURCE + ')', '')
    else if (entry) content.push('[打开原文](' + location.origin + import.meta.env.BASE_URL + '#' + docRoute(entry.path) + ')', '')
    if (record.note.trim()) content.push('### 整篇笔记', '', record.note, '')
    if (record.annotations.length) {
      content.push('### 收藏片段与笔记', '')
      for (const a of record.annotations) {
        content.push('**' + (a.updated_at ?? a.created_at).slice(0, 10) + '**', '', a.anchor.quote.split(/\r?\n/).map((s) => '> ' + s).join('\n'), '')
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
) {
  if (onlyNotes && !a.note.trim()) return false
  if (!needle) return true
  if (docMatched) return true
  return [a.anchor.quote, a.note].join(' ').toLowerCase().includes(needle)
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
    <div className="clip-card is-center legacy-card">
      <div className="clip-card-head">
        <span className="badge badge-neutral">整篇笔记（历史记录）</span>
        {!editing && (
          <div className="clip-card-tools">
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
        )}
      </div>
      {editing ? (
        <div className="clip-note-zone is-editing">
          <textarea value={draft} rows={4} maxLength={32000} disabled={!editable} onChange={(e) => setDraft(e.target.value)} />
          <div className="clip-edit-actions">
            <span className="muted popover-hint">支持 Markdown</span>
            <div className="clip-edit-btns">
              <button type="button" className="quiet compact-btn" onClick={() => setEditing(false)}>
                取消
              </button>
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

export default function PersonalCenter({ entries, learning }: { entries: Entry[]; learning: LearningController }) {
  const params = useParams()
  const view: View = params.view === 'history' ? 'history' : 'favorites'
  const [query, setQuery] = useState('')
  const [channelFilter, setChannelFilter] = useState<'' | Channel>('')
  const [module, setModule] = useState('')
  const [onlyNotes, setOnlyNotes] = useState(params.view === 'notes')
  const [copying, setCopying] = useState(false)
  const [migrationMessage, setMigrationMessage] = useState('')
  const mergedEntry = entries.find(entry => entry.id === MERGED_ID)
  const legacyProgress = progressOf(learning.store, RETIRED_ID)
  const legacyRecord = personalOf(learning.store, RETIRED_ID)
  const hasLegacy = Object.hasOwn(learning.store.documents, RETIRED_ID) || Object.hasOwn(learning.store.personal, RETIRED_ID)

  async function copyLegacyCollection() {
    if (!mergedEntry || copying || !canEdit(learning)) return
    setCopying(true)
    setMigrationMessage('')
    try {
      const baseline = personalOf(learning.store, MERGED_ID)
      const { patch, conflict } = mergeRetiredCollection(baseline, legacyRecord)
      const ok = await learning.updatePersonal(MERGED_ID, baseline, patch)
      setMigrationMessage(ok
        ? (conflict ? '已复制可合并的收藏与笔记；冲突内容保留在旧记录中。' : '已复制收藏与笔记；旧记录及新版阅读进度保持不变。')
        : '未能保存，请查看同步或错误提示；旧记录未改变。')
    } catch (error) {
      setMigrationMessage(error instanceof Error ? error.message : '复制失败；旧记录未改变。')
    } finally {
      setCopying(false)
    }
  }

  useEffect(() => {
    if (params.view === 'notes') setOnlyNotes(true)
  }, [params.view])

  const rows = useMemo<Row[]>(() => {
    const index = new Map(entries.map((e) => [e.id, e]))
    const target = index.get(MERGED_ID)
    return Object.keys(learning.store.personal ?? {}).map((id) => ({
      id,
      entry: id === RETIRED_ID && target
        ? { ...target, id, displayId: RETIRED_ID, title: RETIRED_TITLE, progress: progressOf(learning.store, id) }
        : index.get(id),
      record: personalOf(learning.store, id),
    }))
  }, [entries, learning.store])

  const channelOptions: SelectOption[] = [
    { value: '', label: '全部频道' },
    { value: 'handbook', label: CHANNEL_LABELS.handbook },
    { value: 'share', label: CHANNEL_LABELS.share },
    { value: 'daily', label: CHANNEL_LABELS.daily },
  ]

  const moduleOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: '全部模块' },
      ...Array.from(new Set(entries.filter((e) => isHandbook(e)).map((e) => e.module))).map((m) => ({ value: m, label: m })),
    ],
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
        const ch = entryChannel(id, entry)
        if (channelFilter && ch !== channelFilter) return false
        if (module && (!entry || !isHandbook(entry) || entry.module !== module)) return false
        if (needle && ![id, entry?.displayId, entry?.title, RETIRED_DATABASE[id]?.title, entry?.module, entry?.category, entry?.date].join(' ').toLowerCase().includes(needle)) return false
        return true
      })
      .sort((a, b) => (b.record.last_read ?? '').localeCompare(a.record.last_read ?? ''))
  }, [rows, channelFilter, module, query])

  const totalHistoryCount = useMemo(() => rows.filter((r) => !!r.record.last_read).length, [rows])

  const filteredFavorites = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const result: { row: Row; clips: Annotation[]; showLegacyNote: boolean }[] = []

    for (const row of rows) {
      const { id, entry, record } = row
      if (!hasCollection(record)) continue
      const ch = entryChannel(id, entry)
      if (channelFilter && ch !== channelFilter) continue
      if (module && (!entry || !isHandbook(entry) || entry.module !== module)) continue
      const docMatched = !!needle && [id, entry?.displayId, entry?.title, RETIRED_DATABASE[id]?.title, entry?.module, entry?.category, entry?.date].join(' ').toLowerCase().includes(needle)

      const clips = record.annotations.filter((a) => matchesClip(a, docMatched, needle, onlyNotes))
      const legacyNoteMatches =
        !!record.note.trim() && (!needle || docMatched || record.note.toLowerCase().includes(needle))

      const docOnlyMatches =
        !onlyNotes &&
        record.favorite &&
        record.annotations.length === 0 &&
        !record.note.trim() &&
        (!needle || docMatched)

      if (clips.length > 0 || legacyNoteMatches || docOnlyMatches) {
        result.push({ row, clips, showLegacyNote: legacyNoteMatches })
      }
    }

    result.sort((a, b) => latestClipTime(b.row.record).localeCompare(latestClipTime(a.row.record)))
    return result
  }, [rows, channelFilter, module, query, onlyNotes])

  const hasFilters = !!(query.trim() || channelFilter || module || onlyNotes)
  const title = view === 'history' ? '阅读历史' : '我的收藏'

  function clearFilters() {
    setQuery('')
    setChannelFilter('')
    setModule('')
    setOnlyNotes(false)
  }

  return (
    <div className="page-container fade-in">
      <div className="page-title">
        <div className="eyebrow">PERSONAL KNOWLEDGE</div>
        <h1>{title}</h1>
        <p>
          覆盖知识库、日常分享与 AI 早报的全部个人收藏与笔记，{learning.connection ? '当前使用个人 GitHub 私有仓库' : '当前仅保存在本地浏览器'}。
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

      {hasLegacy && (
        <section className="panel personal-center-panel" aria-label="已合并教程的历史记录">
          <h2>已合并教程：PY-03 Python 进阶机制</h2>
          <p className="muted">原学习记录仍按 PY-03 保存，不计入当前教程进度。已读状态：{legacyProgress.is_read ? '已读' : '未读'}；掌握程度：{legacyProgress.mastery ?? '未评估'}；阅读日期：{legacyProgress.read_date ?? '未记录'}{legacyRecord.resume ? '；旧版阅读位置：' + legacyRecord.resume.percent + '%' : ''}。</p>
          <p className="muted">原收藏、笔记及历史可继续查看和导出。复制仅合并收藏与笔记，不改变任何一篇教程的阅读进度；原文定位不可靠时保留摘录。</p>
          <div className="actions">
            {mergedEntry && <Link className="quiet link-button" to={docRoute(mergedEntry.path)}>阅读合并后的 {displayIdOf(mergedEntry)}</Link>}
            <a className="quiet link-button" href={RETIRED_SOURCE} target="_blank" rel="noreferrer">查看旧版原文</a>
            {mergedEntry && hasCollection(legacyRecord) && (
              <button type="button" className="primary" disabled={copying || !canEdit(learning)} onClick={() => void copyLegacyCollection()}>
                {copying ? '正在复制' : '复制旧收藏与笔记到 ' + displayIdOf(mergedEntry)}
              </button>
            )}
          </div>
          {migrationMessage && <p role="status">{migrationMessage}</p>}
        </section>
      )}

      {Object.keys(RETIRED_DATABASE).some(id => Object.hasOwn(learning.store.documents, id) || Object.hasOwn(learning.store.personal, id)) && (
        <section className="panel personal-center-panel" aria-label="数据库旧教程历史记录">
          <h2>数据库旧教程历史记录</h2>
          <p className="muted">这些旧教程已退役，个人记录保留原键，不计入新教程进度；收藏与笔记仍可查看和导出。</p>
          {Object.entries(RETIRED_DATABASE).filter(([id]) => Object.hasOwn(learning.store.documents, id) || Object.hasOwn(learning.store.personal, id)).map(([id, old]) => {
            const progress = progressOf(learning.store, id)
            const personal = personalOf(learning.store, id)
            return <p key={id}><a href={old.source} target="_blank" rel="noreferrer">{id} {old.title}（查看旧版原文）</a> · {progress.is_read ? '已读' : '未读'} · {progress.mastery ?? '未评估'} · {progress.read_date ?? '未记录'}{personal.resume ? ' · 旧版阅读位置：' + personal.resume.percent + '%' : ''}</p>
          })}
        </section>
      )}

      {view === 'favorites' ? (
        <section className="panel personal-center-panel">
          <div className="section-heading">
            <div>
              <p className="personal-summary">
                {collectionStats.clips > 0 ? (
                  <>
                    共 <strong>{collectionStats.clips}</strong> 条收藏 · 其中 <strong>{collectionStats.noted}</strong> 条附带笔记 · 涉及{' '}
                    <strong>{collectionStats.docs}</strong> 篇内容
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
                disabled={!learning.connection && !!learning.localError}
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
                  placeholder="搜索标题、摘录或笔记…"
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
              <Select
                ariaLabel="所属频道"
                value={channelFilter}
                options={channelOptions}
                onChange={(v) => {
                  setChannelFilter(v as '' | Channel)
                  if (v && v !== 'handbook') setModule('')
                }}
              />
              {(!channelFilter || channelFilter === 'handbook') && (
                <Select ariaLabel="知识模块" value={module} options={moduleOptions} onChange={setModule} />
              )}
              {hasFilters && (
                <button type="button" className="quiet" onClick={clearFilters}>
                  清空筛选
                </button>
              )}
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
                  ? '阅读任意教程、日常分享或每日 AI 早报时，选中文字或代码即可一键「收藏」或「记笔记」，每份笔记都会与对应摘录绑定。'
                  : '尝试更换关键词或放宽筛选条件。'}
              </p>
              <div className="actions">
                {collectionStats.clips === 0 ? (
                  <Link className="primary link-button" to="/">
                    <span>浏览内容</span>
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
                      <span className="doc-id">{entryBadgeLabel(id, entry)}</span>
                      {entry && <span className="table-module">{entrySecondaryLabel(entry)}</span>}
                      {entry && isHandbook(entry) && entry.progress.mastery && (
                        <span className="badge badge-neutral">{entry.progress.mastery}</span>
                      )}
                    </div>
                    <div className="personal-doc-title-row">
                      <h3>{entry ? <Link to={docRoute(entry.path)}>{entry.title}</Link> : RETIRED_DATABASE[id] ? <a href={RETIRED_DATABASE[id].source} target="_blank" rel="noreferrer">{RETIRED_DATABASE[id].title}（旧版）</a> : '原内容已不在索引中'}</h3>
                      <div className="personal-doc-head-actions">
                        {clips.length > 0 && (
                          <span className="personal-doc-count">
                            {clips.length} 处原文
                            {clips.filter((c) => !!c.note.trim()).length > 0
                              ? ` · ${clips.filter((c) => !!c.note.trim()).length} 条笔记`
                              : ''}
                          </span>
                        )}
                        {record.favorite && <FavoriteButton id={id} learning={learning} compact />}
                      </div>
                    </div>
                  </div>

                  {showLegacyNote && <LegacyNoteBlock docId={id} record={record} learning={learning} />}

                  {clips.length > 0 && (
                    <div className="personal-clip-list">
                      {clips.map((a) => (
                        <ClipItemCard
                          key={a.id}
                          annotation={a}
                          variant="center"
                          disabled={!canEdit(learning)}
                          locateTo={entry && id !== RETIRED_ID ? docRoute(entry.path) + '#annotation-' + a.id : undefined}
                          onSave={(next) =>
                            learning.updatePersonal(id, record, {
                              annotations: record.annotations.map((x) => (x.id === a.id ? next : x)),
                            })
                          }
                          onRemove={() =>
                            learning.updatePersonal(id, record, {
                              annotations: record.annotations.filter((x) => x.id !== a.id),
                            })
                          }
                        />
                      ))}
                    </div>
                  )}

                  {!clips.length && !showLegacyNote && record.favorite && (
                    <p className="muted doc-favorite-only-tip">已收藏本篇内容，阅读时选中段落可继续添加摘录和笔记。</p>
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
                  placeholder="搜索标题、日期、编号或分类…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <Select
                ariaLabel="所属频道"
                value={channelFilter}
                options={channelOptions}
                onChange={(v) => {
                  setChannelFilter(v as '' | Channel)
                  if (v && v !== 'handbook') setModule('')
                }}
              />
              {(!channelFilter || channelFilter === 'handbook') && (
                <Select ariaLabel="知识模块" value={module} options={moduleOptions} onChange={setModule} />
              )}
              {(query.trim() || channelFilter || module) && (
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
                  ? '打开教程、日常分享或 AI 早报并停留片刻后会自动记录阅读进度，下次可直接断点续读。'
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
                      <span className="doc-id">{entryBadgeLabel(id, entry)}</span>
                      {entry && <span className="table-module">{entrySecondaryLabel(entry)}</span>}
                      {record.resume && <span className="badge badge-p1">已读至 {record.resume.percent}%</span>}
                      {record.annotations.length > 0 && <span className="badge badge-p0">已收藏 {record.annotations.length} 处</span>}
                    </div>
                    <h3>{entry ? <Link to={docRoute(entry.path)}>{entry.title}</Link> : RETIRED_DATABASE[id] ? <a href={RETIRED_DATABASE[id].source} target="_blank" rel="noreferrer">{RETIRED_DATABASE[id].title}（旧版）</a> : '原内容已不在索引中'}</h3>
                    <p className="muted history-item-time">
                      最近阅读：{record.last_read ? new Date(record.last_read).toLocaleString('zh-CN') : ''}
                    </p>
                  </div>
                  {entry && (
                    <Link className="primary link-button compact-btn" to={docRoute(entry.path) + (record.resume && id !== RETIRED_ID ? '?resume=1' : '')}>
                      <span>{id === RETIRED_ID ? '阅读合并后的教程' : '继续阅读'}</span>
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
