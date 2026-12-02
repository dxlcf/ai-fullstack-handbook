import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { IconChevronRight, IconClose, IconDownload, IconExternal, IconRefresh, IconShield, IconUpload } from './Icons.tsx'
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
  const url = URL.createObjectURL(new Blob([serializeStore(store)], { type: 'application/json' }))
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
  const favTip = summary.docFavorites > 0 && summary.clips > 0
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
  const { connection, busy } = learning
  const [token, setToken] = useState('')
  const [repo, setRepo] = useState(DEFAULT_REPOSITORY)
  const [importPolicy, setImportPolicy] = useState<MergePolicy>('keep')
  const [localPolicy, setLocalPolicy] = useState<MergePolicy>('keep')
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
  const localSummary = useMemo(() => summarizeStore(learning.localStore), [learning.localStore])
  const fileSummary = useMemo(() => (fileData ? summarizeStore(fileData) : null), [fileData])

  const localKeepPreview = useMemo(
    () => (connection && localSummary.hasData ? safePreviewMerge(learning.store, learning.localStore, 'keep') : null),
    [connection, localSummary.hasData, learning.store, learning.localStore],
  )
  const localActivePreview = useMemo(() => {
    if (!connection || !localSummary.hasData) return null
    return localPolicy === 'keep' ? localKeepPreview : safePreviewMerge(learning.store, learning.localStore, 'overwrite')
  }, [connection, localSummary.hasData, localPolicy, localKeepPreview, learning.store, learning.localStore])

  const filePreview = useMemo(
    () => (fileData ? safePreviewMerge(learning.store, fileData, importPolicy) : null),
    [learning.store, fileData, importPolicy],
  )

  useEffect(() => {
    fileGeneration.current++
    setFileData(null)
    setFileName('')
    setFileError('')
    setReadingFile(false)
    setImportPolicy('keep')
    setLocalPolicy('keep')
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
    if (await learning.connect(token.trim(), repo.trim())) setToken('')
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

  async function migrateLocal() {
    if (!connection || busy || learning.localError || localActivePreview?.error) return
    await learning.mergeLocal(localPolicy)
  }

  const targetName = connection ? `${connection.login}/${connection.repo}` : '本地浏览器'
  const dateTag = today()
  const localResult = localActivePreview?.result
  const localKeepResult = localKeepPreview?.result
  const localHasNew = !!localKeepResult && (localKeepResult.added > 0 || localKeepResult.merged > 0)
  const localAllSynced = !!localKeepResult && !localHasNew && localKeepResult.skipped === 0
  const localDisabled =
    busy ||
    !!learning.localError ||
    !!localActivePreview?.error ||
    !localResult ||
    (localPolicy === 'keep' && localResult.added === 0 && localResult.merged === 0)

  const fileResult = filePreview?.result
  const importDisabled =
    busy ||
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
          <div className="eyebrow">WORKSPACE SETTINGS</div>
          <h1>学习设置</h1>
          <p>默认保存在本地浏览器；连接个人 GitHub 私有仓库可跨设备同步，支持一键导出与无损迁移。</p>
        </div>

        <div className="panel">
          <div className="section-heading">
            <h2>个人仓库同步</h2>
            <div className="section-heading-actions">
              {!connection && (
                <button type="button" className="quiet compact-btn" disabled={busy} onClick={() => void learning.refresh()}>
                  <IconRefresh size={14} />
                  <span>刷新记录</span>
                </button>
              )}
              <span className={'conn-pill ' + (connection ? 'connected' : '')}>
                <span className="status-dot" />
                {connection ? 'GitHub 同步' : '本地学习'}
              </span>
            </div>
          </div>

          <div className="settings-overview">
            <p className="settings-summary">
              当前：<strong>{scope}</strong>
            </p>
            <StorePills summary={currentSummary} />
          </div>

          {connection ? (
            <div className="auth-connected-box">
              <p className="notice success">
                已连接 {connection.login}/{connection.repo}（{connection.branch}），改动将自动同步至 <code>progress.json</code>。
              </p>
              <div className="actions">
                <button className="primary" type="button" disabled={busy} onClick={() => void learning.refresh()}>
                  刷新同步
                </button>
                <button type="button" disabled={busy} onClick={() => learning.disconnect()}>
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
                {busy ? '连接中…' : '连接个人仓库'}
              </button>
            </form>
          )}

          {learning.localError && <p className="notice error" role="alert">{learning.localError}</p>}
          {learning.error && <p className="notice error" role="alert">{learning.error}</p>}
          {learning.status && <p className="notice success" role="status">{learning.status}</p>}
          {busy && <p className="muted" role="status">正在处理，请勿关闭页面。</p>}

          <p className="muted settings-note">
            <IconShield size={14} />
            <span>令牌仅存当前页面内存（刷新需重连）；连接仅读写你的 Private 仓库，不会自动上传本地记录。</span>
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
                    打开 <a href="https://github.com/new" target="_blank" rel="noreferrer">GitHub 新建仓库 <IconExternal size={13} /></a>，仓库名填 <code>ai-handbook-progress</code>（可自定义），可见性选 <strong>Private</strong>，并勾选 <strong>Add a README file</strong>。
                  </p>
                </li>
                <li>
                  <strong>生成细粒度令牌（见右图红框）</strong>
                  <p>
                    打开 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">Fine-grained token 设置 <IconExternal size={13} /></a>，按下方配置后点击 <strong>Generate token</strong> 并复制：
                  </p>
                  <ul className="guide-kv">
                    <li><span>Token name</span><code>ai-handbook-progress</code></li>
                    <li><span>Resource owner</span><span>你自己的 GitHub 账号（图中 <code>dxlcf</code> 为示例）</span></li>
                    <li><span>Expiration</span><span>按需选择有效期</span></li>
                    <li><span>Repository access</span><span><strong>Only select repositories</strong> → 仅选第 1 步仓库</span></li>
                    <li><span>Permissions</span><span>点击 <strong>+ Add permissions</strong> 添加 <code>Contents</code> 设为 <strong>Read and write</strong>（<code>Metadata</code> 保持 <strong>Read-only</strong>）</span></li>
                  </ul>
                </li>
                <li>
                  <strong>连接并迁移</strong>
                  <p>
                    在上方填入仓库名与 <code>github_pat_…</code> 令牌并连接。首次保存会自动创建 <code>progress.json</code>；本地记录可在下方一键合并到个人仓库。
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

        <div className="panel">
          <div className="section-heading">
            <div>
              <h2>备份与迁移</h2>
              <p className="muted panel-subtitle">
                完整包含阅读记录（已读、掌握程度与日期）、整篇与选段收藏、笔记及阅读历史，不含令牌。
              </p>
            </div>
            <span className="muted">目标：{targetName}</span>
          </div>

          {connection && !learning.localError && localSummary.hasData && (
            <div className={'migration-card ' + (localHasNew ? 'has-pending' : '')}>
              <div className="migration-card-head">
                <div>
                  <strong>本地浏览器记录迁移</strong>
                  <p className="muted">将此浏览器之前保存的本地学习数据合并到 {targetName}</p>
                </div>
                <span className={'badge ' + (localAllSynced ? 'badge-mastery-high' : localHasNew ? 'badge-p1' : 'badge-neutral')}>
                  {localAllSynced ? '已与仓库同步' : localHasNew ? '可迁移到仓库' : '存在内容差异'}
                </span>
              </div>

              <StorePills summary={localSummary} />

              {localKeepPreview?.error && (
                <p className="notice error" role="alert">{localKeepPreview.error}</p>
              )}

              {localAllSynced ? (
                <p className="muted migration-status-line">
                  本地浏览器的阅读记录、收藏与笔记已全部同步至当前个人仓库。
                </p>
              ) : (
                <>
                  {!!localKeepPreview?.result?.skipped && (
                    <div className="policy-switch-row">
                      <span className="muted">冲突处理：</span>
                      <div className="segmented-control" role="group" aria-label="本地迁移冲突策略">
                        <button
                          type="button"
                          aria-pressed={localPolicy === 'keep'}
                          disabled={busy}
                          onClick={() => setLocalPolicy('keep')}
                        >
                          智能合并（推荐）
                        </button>
                        <button
                          type="button"
                          aria-pressed={localPolicy === 'overwrite'}
                          disabled={busy}
                          onClick={() => setLocalPolicy('overwrite')}
                        >
                          用本地覆盖冲突
                        </button>
                      </div>
                    </div>
                  )}

                  {localActivePreview?.error ? (
                    <p className="notice error" role="alert">{localActivePreview.error}</p>
                  ) : localResult && (
                    <p className="muted migration-status-line">
                      {localPolicy === 'keep' ? (
                        localResult.added === 0 && localResult.merged === 0 ? (
                          `所有记录均已存在，另有 ${localResult.skipped} 项存在不同修改（当前默认保留仓库记录；如需以本地为准，可切换「用本地覆盖冲突」）。`
                        ) : (
                          `预计合并：新增 ${localResult.added} 项、补充合并 ${localResult.merged} 项` +
                          (localResult.skipped > 0 ? `，保留仓库现有冲突 ${localResult.skipped} 项。` : '（阅读记录、收藏与笔记将完整保留）。')
                        )
                      ) : (
                        `注意：将新增 ${localResult.added} 项，并用本地记录覆盖仓库中 ${localResult.overwritten} 项同 ID 记录。`
                      )}
                    </p>
                  )}

                  <div className="actions actions-tight">
                    <button
                      type="button"
                      className="primary"
                      disabled={localDisabled}
                      onClick={() => void migrateLocal()}
                    >
                      {localPolicy === 'overwrite' ? '确认用本地覆盖合并' : '一键合并到个人仓库'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="backup-section">
            <div className="backup-export-row">
              <div>
                <strong>导出 JSON 备份</strong>
                <p className="muted">导出后可在其他设备、其他浏览器或本地模式随时恢复。</p>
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
                {connection && !learning.localError && localSummary.hasData && (
                  <button
                    type="button"
                    className="quiet"
                    disabled={busy}
                    onClick={() => downloadStore(learning.localStore, `ai-handbook-local-progress-${dateTag}.json`)}
                  >
                    <IconDownload size={14} />
                    <span>导出本地浏览器备份</span>
                  </button>
                )}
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
                    ) : fileResult && (
                      <p className="muted migration-status-line">
                        {importPolicy === 'keep' ? (
                          fileResult.added === 0 && fileResult.merged === 0 && fileResult.skipped === 0 ? (
                            `备份中的全部记录已存在于${targetName}，无需重复导入。`
                          ) : fileResult.added === 0 && fileResult.merged === 0 ? (
                            `所有条目均已存在，其中 ${fileResult.skipped} 项存在不同修改（当前策略保留现有记录；如需以备份为准，可切换「覆盖同 ID 记录」）。`
                          ) : (
                            `预计导入：新增 ${fileResult.added} 项、补充合并 ${fileResult.merged} 项` +
                            (fileResult.skipped > 0 ? `，保留现有冲突 ${fileResult.skipped} 项。` : '（阅读记录、收藏与笔记将完整保留）。')
                          )
                        ) : (
                          `注意：将新增 ${fileResult.added} 项，并用备份覆盖 ${fileResult.overwritten} 项同 ID 现有记录（未出现在备份中的教程保留）。`
                        )}
                      </p>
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

        <div className="panel">
          <h2>记录说明</h2>
          <ul className="compact-list muted">
            <li>打开文档后阅读日期自动更新为当前日期（不可手动修改）；标记「已读」若尚无日期也会自动填入当天，掌握程度可独立设置，改动即自动保存。</li>
            <li>默认「智能合并」会自动补充未记录的阅读进度、合并整篇与选段收藏（按位置自动去重）、保留更完整的笔记与最新阅读历史；仅在同一字段存在不同内容时才保留目标现有记录。</li>
            <li>多设备切换后，先点击「刷新同步」获取最新记录；如需导出纯文本笔记，可前往「我的收藏」点击「导出 Markdown」。</li>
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
            <img
              src={tokenGuideImg}
              alt="GitHub 细粒度访问令牌配置示例大图"
            />
          </div>
        </div>
      )}
    </div>
  )
}
