import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { IconClose, IconExternal, IconRefresh, IconShield } from './Icons.tsx'
import Select, { type SelectOption } from './Select.tsx'
import { DEFAULT_REPOSITORY } from '../lib/github.ts'
import type { LearningController } from '../lib/useLearning.ts'
import { MAX_BYTES, parseStore, serializeStore, type MergePolicy, type ProgressStore } from '../lib/progress.ts'
import tokenGuideImg from '../assets/github-token-guide.jpg'

const POLICY_OPTIONS: SelectOption[] = [
  { value: 'keep', label: '保留现有记录（推荐）' },
  { value: 'overwrite', label: '覆盖同 ID 记录' },
]

const recordCount = (store: ProgressStore) => Object.keys(store.documents).length + Object.keys(store.personal ?? {}).length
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

export default function Settings({ learning }: { learning: LearningController }) {
  const { connection, busy } = learning
  const [token, setToken] = useState('')
  const [repo, setRepo] = useState(DEFAULT_REPOSITORY)
  const [policy, setPolicy] = useState<MergePolicy>('keep')
  const [fileData, setFileData] = useState<ProgressStore | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileError, setFileError] = useState('')
  const [readingFile, setReadingFile] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const scope = connection ? connection.login + '/' + connection.repo : '当前浏览器本地记录'
  const docCount = recordCount(learning.store)
  const usedKiB = (new TextEncoder().encode(JSON.stringify(learning.store, null, 2) + '\n').byteLength / 1024).toFixed(1)
  const localCount = recordCount(learning.localStore)
  const fileGeneration = useRef(0)
  const policyId = useId()

  useEffect(() => {
    fileGeneration.current++
    setFileData(null); setFileName(''); setFileError(''); setReadingFile(false)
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
    setFileData(null); setFileName(''); setFileError('')
    if (!file) { setReadingFile(false); return }
    setReadingFile(true)
    try {
      if (file.size > MAX_BYTES) throw new Error('文件超过 512 KiB 上限')
      const data = parseStore(await file.text())
      if (generation !== fileGeneration.current) return
      setFileData(data); setFileName(file.name)
    } catch (e) {
      if (generation === fileGeneration.current) setFileError(e instanceof Error ? e.message : '文件读取失败')
    } finally {
      if (generation === fileGeneration.current) setReadingFile(false)
    }
  }

  async function importFile() {
    if (!fileData || busy) return
    const tip = policy === 'overwrite' ? '同 ID 冲突记录将被覆盖。' : '现有冲突记录将保留。'
    if (!window.confirm(`将 ${recordCount(fileData)} 条记录导入 ${scope}？${tip}`)) return
    if (await learning.importData(fileData, policy)) { setFileData(null); setFileName('') }
  }

  async function migrateLocal() {
    if (!connection || busy || learning.localError) return
    const tip = policy === 'overwrite' ? '同 ID 冲突记录将被覆盖。' : '远端现有冲突记录将保留。'
    if (!window.confirm(`将本地 ${localCount} 条记录合并到 ${scope}？${tip}`)) return
    await learning.mergeLocal(policy)
  }

  return (
    <div className="page-container fade-in">
      <section className="settings">
        <div className="page-title">
          <div className="eyebrow">WORKSPACE SETTINGS</div>
          <h1>学习设置</h1>
          <p>默认保存在本地浏览器；连接个人 GitHub 私有仓库可跨设备同步。</p>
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

          <p className="settings-summary">
            当前：<strong>{scope}</strong> · {docCount} 条进度或个人知识记录 · {usedKiB}/512 KiB
          </p>

          {connection ? (
            <div className="auth-connected-box">
              <p className="notice success">
                已连接 {connection.login}/{connection.repo}（{connection.branch}），自动同步至 <code>progress.json</code>。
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

          <div className="settings-sub">
            <div className="guide-header">
              <h3>如何连接个人学习仓库</h3>
              <span className="muted">首次 3 步完成配置</span>
            </div>

            <div className="guide-grid">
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
                  <strong>连接并记录</strong>
                  <p>
                    在上方填入仓库名与 <code>github_pat_…</code> 令牌并连接。首次保存会自动创建 <code>progress.json</code>；如需迁移本地记录，连接后在下方合并。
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
          </div>
        </div>

        <div className="panel">
          <div className="section-heading">
            <h2>备份与迁移</h2>
            <span className="muted">目标：{scope}</span>
          </div>
          <div className="actions actions-tight">
            <button
              type="button"
              disabled={busy || (!connection && !!learning.localError)}
              onClick={() => downloadStore(learning.store, 'ai-handbook-progress.json')}
            >
              导出当前 JSON
            </button>
            {connection && (
              <button
                type="button"
                disabled={busy || !!learning.localError}
                onClick={() => downloadStore(learning.localStore, 'ai-handbook-local-progress.json')}
              >
                导出本地 JSON
              </button>
            )}
          </div>

          <div className="settings-sub">
            <div className="backup-grid">
              <div className="field">
                <label htmlFor={policyId}>合并冲突策略</label>
                <Select
                  id={policyId}
                  ariaLabel="合并冲突策略"
                  disabled={busy}
                  value={policy}
                  options={POLICY_OPTIONS}
                  onChange={(val) => setPolicy(val as MergePolicy)}
                />
              </div>
              <label className="field">
                导入 JSON 备份
                <input
                  key={scope}
                  type="file"
                  accept=".json,application/json"
                  disabled={busy}
                  onChange={(e) => void chooseFile(e.target.files?.[0])}
                />
              </label>
            </div>
            {fileError && <p className="notice error" role="alert">{fileError}</p>}
            {readingFile && <p className="muted">正在校验文件……</p>}
            {fileData && <p className="muted">{fileName} · 已校验 {recordCount(fileData)} 条记录，待导入。</p>}
            <div className="actions">
              <button
                type="button"
                className="primary"
                disabled={busy || readingFile || !fileData || (!connection && !!learning.localError)}
                onClick={() => void importFile()}
              >
                确认导入
              </button>
              {connection && (
                <button
                  type="button"
                  disabled={busy || !!learning.localError || !localCount}
                  onClick={() => void migrateLocal()}
                >
                  合并本地记录到个人仓库（{localCount} 条）
                </button>
              )}
            </div>
            <p className="muted settings-note-plain">JSON 包含学习进度、收藏、标注、笔记、阅读历史及复习计划，不含令牌。支持旧版备份；导入不删除未出现的记录，冲突策略分别应用于进度和个人知识记录。</p>
          </div>
        </div>

        <div className="panel">
          <h2>记录说明</h2>
          <ul className="compact-list muted">
            <li>打开文档后阅读日期自动更新为当前日期（不可手动修改）；标记「已读」若尚无日期也会自动填入当天，掌握程度可独立设置，改动即自动保存。</li>
            <li>多设备切换后，先点击「刷新同步」获取最新记录。首次保存个人知识记录时，JSON 格式会升级至 schema_version 2。读取开发版记录时会略过标签字段。</li>
            <li>编辑笔记后点击「保存笔记」。高亮与批注通过原文及上下文定位，最近阅读记录可在「阅读历史」查看。</li>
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
