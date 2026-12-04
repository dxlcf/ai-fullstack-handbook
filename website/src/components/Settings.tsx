import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { IconChevronRight, IconClose, IconDownload, IconExternal, IconShield, IconUpload } from './Icons.tsx'
import { DEFAULT_REPOSITORY } from '../lib/github.ts'
import { today } from '../lib/metadata.ts'
import type { LearningController } from '../lib/useLearning.ts'
import {
  mergeStores,
  parseStore,
  serializeStore,
  summarizeStore,
  type MergePolicy,
  type ProgressStore,
  type StoreSummary,
} from '../lib/progress.ts'
import tokenGuideImg from '../assets/github-token-guide.jpg'

function downloadStore(store: ProgressStore, name: string) {
  downloadJson(serializeStore(store), name)
}
function downloadJson(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function safePreviewMerge(target: ProgressStore, incoming: ProgressStore, policy: MergePolicy) {
  try {
    return { result: mergeStores(target, incoming, policy), error: '' }
  } catch (e) {
    return { result: null, error: e instanceof Error ? e.message : '无法合并备份数据' }
  }
}

function StorePills({ summary }: { summary: StoreSummary }) {
  const favTip =
    summary.docFavorites > 0 && summary.clips > 0
      ? `包含 ${summary.clips} 处选段收藏与 ${summary.docFavorites} 篇整篇收藏`
      : undefined
  return (
    <div className="store-pills">
      <span className="store-pill">
        阅读记录 <strong>{summary.progressDocs}</strong> 篇
        {summary.readDocs > 0 ? <small>（已读 {summary.readDocs}）</small> : null}
      </span>
      <span className="store-pill" title={favTip}>
        收藏 <strong>{summary.favorites}</strong> 处
      </span>
      <span className="store-pill">
        笔记 <strong>{summary.notes}</strong> 条
      </span>
      <span className="store-pill">
        阅读历史 <strong>{summary.historyDocs}</strong> 篇
      </span>
    </div>
  )
}

export default function Settings({ learning }: { learning: LearningController }) {
  const { connection, busy, syncing } = learning
  const [token, setToken] = useState('')
  const [renewing, setRenewing] = useState(false)
  const [repo, setRepo] = useState(() => learning.savedRepo || DEFAULT_REPOSITORY)
  const [importPolicy, setImportPolicy] = useState<MergePolicy>('keep')
  const [fileData, setFileData] = useState<ProgressStore | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileError, setFileError] = useState('')
  const [readingFile, setReadingFile] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const scope = connection ? connection.login + '/' + connection.repo : '当前浏览器本地记录'
  const fileGeneration = useRef(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const currentSummary = useMemo(() => summarizeStore(learning.store), [learning.store])
  const fileSummary = useMemo(() => (fileData ? summarizeStore(fileData) : null), [fileData])

  const filePreview = useMemo(
    () => (fileData ? safePreviewMerge(learning.store, fileData, importPolicy) : null),
    [learning.store, fileData, importPolicy],
  )

  useEffect(() => {
    if (learning.savedRepo) setRepo(learning.savedRepo)
  }, [learning.savedRepo])

  useEffect(() => {
    fileGeneration.current++
    setFileData(null)
    setFileName('')
    setFileError('')
    setReadingFile(false)
    setImportPolicy('keep')
  }, [scope])

  useEffect(() => {
    if (!previewOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [previewOpen])

  async function connect(e: FormEvent) {
    e.preventDefault()
    if (await learning.connect(token.trim(), repo.trim())) { setToken(''); setRenewing(false) }
  }

  async function chooseFile(file: File | undefined) {
    const generation = ++fileGeneration.current
    setFileData(null)
    setFileName('')
    setFileError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (!file) {
      setReadingFile(false)
      return
    }
    setReadingFile(true)
    try {
      const data = parseStore(await file.text())
      if (generation !== fileGeneration.current) return
      setFileData(data)
      setFileName(file.name)
      setImportPolicy('keep')
    } catch (e) {
      if (generation === fileGeneration.current) setFileError(e instanceof Error ? e.message : '文件读取失败')
    } finally {
      if (generation === fileGeneration.current) setReadingFile(false)
    }
  }

  function clearChosenFile() {
    fileGeneration.current++
    setFileData(null)
    setFileName('')
    setFileError('')
    setReadingFile(false)
    setImportPolicy('keep')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault()
    setDragging(false)
    if (busy || readingFile) return
    const file = e.dataTransfer.files?.[0]
    if (file) void chooseFile(file)
  }

  async function importFile() {
    if (!fileData || busy || filePreview?.error) return
    if (await learning.importData(fileData, importPolicy)) {
      clearChosenFile()
    }
  }

  const targetName = connection ? `${connection.login}/${connection.repo}` : '本地浏览器'
  const dateTag = today()
  const fileResult = filePreview?.result
  const importDisabled =
    busy ||
    (!connection && !!learning.savedRepo) ||
    learning.pendingCount > 0 ||
    readingFile ||
    !fileData ||
    !fileSummary?.hasData ||
    !!filePreview?.error ||
    (!connection && !!learning.localError) ||
    !fileResult ||
    (importPolicy === 'keep' && fileResult.added === 0 && fileResult.merged === 0)

  return (
    <div className="page-container fade-in">
      <section className="settings">
        <div className="page-title">
          <div className="eyebrow">WORKSPACE SETTINGS · BUILD {import.meta.env.VITE_APP_BUILD}</div>
          <h1>学习设置</h1>
          <p>默认保存在本地浏览器；绑定个人 GitHub 私有仓库后自动双向同步，配置一次即可跨设备无感使用。</p>
        </div>

        <div className="panel">
          <div className="section-heading">
            <h2>个人仓库同步</h2>
            <div className="section-heading-actions">
              <span className={'conn-pill ' + (connection ? 'connected ' : '') + (learning.conflictCount || learning.error ? 'sync-problem' : syncing || learning.pendingCount ? 'sync-pending' : '')}>
                <span className="status-dot" />
                {connection ? 'GitHub · ' + learning.syncLabel : learning.syncLabel}
              </span>
            </div>
          </div>

          <div className="settings-overview">
            <p className="settings-summary">
              当前：<strong>{scope}</strong>
            </p>
            <StorePills summary={currentSummary} />
          </div>

          {connection && !renewing ? (
            <div className="auth-connected-box">
              <p className="notice success">
                <span className="sync-connection-title">已连接 · {connection.branch} 分支</span>
                <span className="sync-connection-detail">
                  收藏、笔记和进度先保存至本地，再自动批量同步至{' '}
                  <code>progress.json</code>。
                </span>
              </p>
              <div className="actions">
                <button type="button" disabled={busy || syncing} onClick={() => void learning.refresh()}>
                  立即同步
                </button>
                <button type="button" disabled={busy} onClick={() => { setRepo(connection.repo); setToken(''); setRenewing(true) }}>
                  更新令牌
                </button>
                <button type="button" disabled={busy || syncing || learning.pendingCount > 0}
                  title={learning.pendingCount ? '请先同步或处理待同步修改' : undefined} onClick={() => learning.disconnect()}>
                  断开连接
                </button>
                <a
                  className="link-button"
                  href={'https://github.com/' + encodeURIComponent(connection.login) + '/' + encodeURIComponent(connection.repo)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>查看仓库</span>
                  <IconExternal size={13} />
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void connect(e)} className="personal-auth-form">
              <label className="field">
                个人私有仓库名
                <input
                  required
                  maxLength={100}
                  disabled={!!connection}
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  placeholder="ai-handbook-progress"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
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
              <button className="primary" type="submit" disabled={busy}>
                {busy ? '连接并同步中…' : renewing ? '更新令牌并连接' : '连接并自动同步'}
              </button>
              {renewing && <button type="button" disabled={busy} onClick={() => { setToken(''); setRenewing(false) }}>取消更新</button>}
            </form>
          )}

          {!connection && learning.savedRepo && (
            <div className="actions actions-tight">
              <button type="button" className="quiet compact-btn" disabled={busy || syncing || learning.pendingCount > 0} onClick={() => learning.disconnect()}>
                停用已保存的自动同步（切换为纯本地模式）
              </button>
            </div>
          )}

          {learning.pendingCount > 0 && (
            <div className="auth-connected-box">
              <p className="notice" role="status">
                {learning.pendingCount} 次修改已保存到当前浏览器，尚未完成跨设备同步。
                {learning.conflictCount > 0 && ' 其中有 ' + learning.conflictCount + ' 处冲突，云端版本未被覆盖。'}
                {' '}可以继续阅读和编辑。请勿清理站点数据。
              </p>
              <div className="actions actions-tight">
                <button type="button" disabled={busy} onClick={() => {
                  const json = learning.exportPending()
                  if (json) downloadJson(json, 'ai-handbook-pending-' + dateTag + '.json')
                }}>导出待同步明细</button>
                {learning.conflictCount > 0 && (
                  <button type="button" disabled={busy || syncing} onClick={() => {
                    if (window.confirm('请先导出待同步明细。确认仅放弃有冲突的本地修改、保留云端版本？其他待同步修改不会被清除。'))
                      void learning.discardPending(true)
                  }}>保留云端冲突版本</button>
                )}
                <button type="button" className="quiet danger-quiet" disabled={busy || syncing} onClick={() => {
                  if (window.confirm('请先导出待同步明细与当前备份。确认放弃全部未同步的本地修改？此操作不可撤销。'))
                    void learning.discardPending()
                }}>放弃全部待同步修改</button>
              </div>
              <p className="muted">待同步明细用于保留冲突原文和编辑前后的值，不是可直接导入的 progress.json 备份。</p>
            </div>
          )}
          {learning.localError && <p className="notice error" role="alert">{learning.localError}</p>}
          {learning.error && <p className="notice error" role="alert">{learning.error}</p>}
          {learning.status && <p className="notice success" role="status">{learning.status}</p>}
          {(busy || syncing) && (
            <p className="muted" role="status">
              {busy && learning.editBlocked ? '正在处理连接或学习数据，请勿关闭页面。' : '正在后台同步，可继续阅读和编辑。'}
            </p>
          )}

          <p className="muted settings-note">
            <IconShield size={14} />
            <span>
              仓库名与令牌仅保存在当前浏览器本地，后续打开或刷新自动连接并双向同步至你的 Private 仓库（请勿在公共或他人设备上保存令牌）。
            </span>
          </p>

          <details className="settings-sub guide-details">
            <summary className="guide-toggle">
              <span className="summary-chevron" aria-hidden="true">
                <IconChevronRight size={14} />
              </span>
              <span>如何配置个人 GitHub 私有仓库？（首次 3 步教程与权限截图）</span>
            </summary>

            <div className="guide-grid guide-grid-spaced">
              <ol className="guide-steps">
                <li>
                  <strong>新建私有仓库</strong>
                  <p>
                    打开{' '}
                    <a href="https://github.com/new" target="_blank" rel="noreferrer">
                      GitHub 新建仓库 <IconExternal size={13} />
                    </a>
                    ，仓库名填 <code>ai-handbook-progress</code>（可自定义），可见性选 <strong>Private</strong>，并勾选{' '}
                    <strong>Add a README file</strong>。
                  </p>
                </li>
                <li>
                  <strong>生成细粒度令牌（见右图红框）</strong>
                  <p>
                    打开{' '}
                    <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">
                      Fine-grained token 设置 <IconExternal size={13} />
                    </a>
                    ，按下方配置后点击 <strong>Generate token</strong> 并复制：
                  </p>
                  <ul className="guide-kv">
                    <li>
                      <span>Token name</span>
                      <code>ai-handbook-progress</code>
                    </li>
                    <li>
                      <span>Resource owner</span>
                      <span>
                        你自己的 GitHub 账号（图中 <code>dxlcf</code> 为示例）
                      </span>
                    </li>
                    <li>
                      <span>Expiration</span>
                      <span>按需选择有效期</span>
                    </li>
                    <li>
                      <span>Repository access</span>
                      <span>
                        <strong>Only select repositories</strong> → 仅选第 1 步仓库
                      </span>
                    </li>
                    <li>
                      <span>Permissions</span>
                      <span>
                        点击 <strong>+ Add permissions</strong> 添加 <code>Contents</code> 设为 <strong>Read and write</strong>（
                        <code>Metadata</code> 保持 <strong>Read-only</strong>）
                      </span>
                    </li>
                  </ul>
                </li>
                <li>
                  <strong>连接即自动同步</strong>
                  <p>
                    在上方填入仓库名与 <code>github_pat_…</code> 令牌并连接。系统会自动保存配置并双向智能合并本地与云端记录，无需手动上传或刷新。
                  </p>
                </li>
              </ol>

              <figure className="guide-figure">
                <button
                  type="button"
                  className="guide-img-btn"
                  onClick={() => setPreviewOpen(true)}
                  aria-label="放大查看 GitHub 细粒度令牌权限配置示例"
                >
                  <img
                    src={tokenGuideImg}
                    alt="GitHub 细粒度访问令牌配置示例：Repository access 选择 Only select repositories 并选中个人私有仓库，Permissions 中 Contents 为 Read and write、Metadata 为 Read-only"
                    loading="lazy"
                  />
                </button>
                <figcaption>令牌权限配置示例（点击查看大图）</figcaption>
              </figure>
            </div>
          </details>
        </div>

        <details className="panel backup-details">
          <summary className="guide-toggle backup-details-toggle">
            <span className="summary-chevron" aria-hidden="true">
              <IconChevronRight size={14} />
            </span>
            <span>手动备份与恢复（JSON 导入 / 导出）</span>
          </summary>

          <div className="backup-details-body">
            <p className="muted panel-subtitle">
              完整包含阅读记录（已读、掌握程度与日期）、整篇与选段收藏、笔记及阅读历史，不含令牌。
            </p>

            <div className="backup-section">
              <div className="backup-export-row">
                <div>
                  <strong>导出 JSON 备份</strong>
                  <p className="muted">导出当前学习记录，用于离线归档或手动迁移到其他环境。</p>
                </div>
                <div className="actions actions-tight">
                  <button
                    type="button"
                    disabled={busy || (!connection && !!learning.localError)}
                    onClick={() => downloadStore(learning.store, `ai-handbook-progress-${dateTag}.json`)}
                  >
                    <IconDownload size={14} />
                    <span>导出当前备份</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="settings-sub">
              <strong className="backup-subtitle">导入 JSON 备份</strong>
              {!fileData ? (
                <label
                  className={'file-dropzone ' + (dragging ? 'is-dragging ' : '') + (busy || readingFile ? 'is-disabled' : '')}
                  onDragOver={(e) => {
                    e.preventDefault()
                    if (!busy && !readingFile) setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    key={scope}
                    type="file"
                    accept=".json,application/json"
                    disabled={busy || readingFile}
                    onChange={(e) => void chooseFile(e.target.files?.[0])}
                  />
                  <IconUpload size={20} className="dropzone-icon" />
                  <span className="dropzone-title">
                    {readingFile ? '正在读取并校验文件…' : '点击选择或拖拽 JSON 备份文件到此处'}
                  </span>
                  <span className="dropzone-hint">选择或拖拽 JSON 备份文件，先预览内容再确认导入</span>
                </label>
              ) : (
                <div className="import-preview-card">
                  <div className="import-preview-head">
                    <div>
                      <strong>{fileName}</strong>
                    </div>
                    <button type="button" className="quiet compact-btn" disabled={busy} onClick={clearChosenFile}>
                      取消重选
                    </button>
                  </div>

                  {fileSummary && <StorePills summary={fileSummary} />}

                  {!fileSummary?.hasData ? (
                    <p className="muted migration-status-line">该备份文件中没有包含任何学习记录、收藏或笔记。</p>
                  ) : (
                    <>
                      <div className="policy-switch-row">
                        <span className="muted">合并方式：</span>
                        <div className="segmented-control" role="group" aria-label="导入合并方式">
                          <button
                            type="button"
                            aria-pressed={importPolicy === 'keep'}
                            disabled={busy}
                            onClick={() => setImportPolicy('keep')}
                          >
                            智能合并（推荐）
                          </button>
                          <button
                            type="button"
                            aria-pressed={importPolicy === 'overwrite'}
                            disabled={busy}
                            onClick={() => setImportPolicy('overwrite')}
                          >
                            覆盖同 ID 记录
                          </button>
                        </div>
                      </div>

                      {filePreview?.error ? (
                        <p className="notice error" role="alert">{filePreview.error}</p>
                      ) : (
                        fileResult && (
                          <p className="muted migration-status-line">
                            {importPolicy === 'keep' ? (
                              fileResult.added === 0 && fileResult.merged === 0 && fileResult.skipped === 0 ? (
                                `备份中的全部记录已存在于${targetName}，无需重复导入。`
                              ) : fileResult.added === 0 && fileResult.merged === 0 ? (
                                `所有条目均已存在，其中 ${fileResult.skipped} 项存在不同修改（当前策略保留现有记录；如需以备份为准，可切换「覆盖同 ID 记录」）。`
                              ) : (
                                `预计导入：新增 ${fileResult.added} 项、补充合并 ${fileResult.merged} 项` +
                                (fileResult.skipped > 0
                                  ? `，保留现有冲突 ${fileResult.skipped} 项。`
                                  : '（阅读记录、收藏与笔记将完整保留）。')
                              )
                            ) : (
                              `注意：将新增 ${fileResult.added} 项，并用备份覆盖 ${fileResult.overwritten} 项同 ID 现有记录（未出现在备份中的教程保留）。`
                            )}
                          </p>
                        )
                      )}

                      <div className="actions actions-tight">
                        <button
                          type="button"
                          className="primary"
                          disabled={importDisabled}
                          onClick={() => void importFile()}
                        >
                          {importPolicy === 'overwrite' ? `确认覆盖导入到${targetName}` : `确认导入到${targetName}`}
                        </button>
                        <button type="button" className="quiet" disabled={busy} onClick={clearChosenFile}>
                          取消
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
              {fileError && <p className="notice error" role="alert">{fileError}</p>}
            </div>
          </div>
        </details>

        <div className="panel">
          <h2>记录说明</h2>
          <ul className="compact-list muted">
            <li>打开文档后阅读日期自动更新为当前日期（不可手动修改）；标记「已读」若尚无日期也会自动填入当天，掌握程度可独立设置，改动即自动保存。</li>
            <li>绑定个人私有仓库后，连接时、切回页面时与每次编辑都会自动执行无损双向同步；遇到同字段冲突时默认保留云端已有记录。</li>
            <li>如需导出纯文本笔记，可前往「我的收藏」点击「导出 Markdown」。</li>
          </ul>
        </div>
      </section>

      {previewOpen && (
        <div
          className="img-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="GitHub 细粒度令牌权限配置示例大图"
          onClick={() => setPreviewOpen(false)}
        >
          <div className="img-lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="icon-btn img-lightbox-close"
              onClick={() => setPreviewOpen(false)}
              aria-label="关闭大图预览"
            >
              <IconClose size={18} />
            </button>
            <img src={tokenGuideImg} alt="GitHub 细粒度访问令牌配置示例大图" />
          </div>
        </div>
      )}
    </div>
  )
}
