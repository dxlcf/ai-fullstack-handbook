import { useEffect, useRef, useState, type FormEvent } from 'react'
import { IconExternal, IconShield } from './Icons.tsx'
import { DEFAULT_REPOSITORY } from '../lib/github.ts'
import type { LearningController } from '../lib/useLearning.ts'
import { MAX_BYTES, parseStore, serializeStore, type MergePolicy, type ProgressStore } from '../lib/progress.ts'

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
  const scope = connection ? connection.login + '/' + connection.repo : '当前浏览器本地记录'
  const fileGeneration = useRef(0)
  useEffect(() => {
    fileGeneration.current++
    setFileData(null); setFileName(''); setFileError(''); setReadingFile(false)
  }, [scope])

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
    } catch (e) { if (generation === fileGeneration.current) setFileError(e instanceof Error ? e.message : '文件读取失败') }
    finally { if (generation === fileGeneration.current) setReadingFile(false) }
  }
  async function importFile() {
    if (!fileData || busy) return
    if (!window.confirm('将 ' + Object.keys(fileData.documents).length + ' 条记录导入 ' + scope + '？' + (policy === 'overwrite' ? '同 ID 冲突记录将被覆盖。' : '现有冲突记录将保留。'))) return
    if (await learning.importData(fileData, policy)) { setFileData(null); setFileName('') }
  }
  async function migrateLocal() {
    if (!connection || busy || learning.localError) return
    if (!window.confirm('将当前浏览器的本地学习记录合并到 ' + scope + '？本地原记录不会删除。' + (policy === 'overwrite' ? '同 ID 冲突记录将被覆盖。' : '远端现有冲突记录将保留。'))) return
    await learning.mergeLocal(policy)
  }

  return (
    <div className="page-container fade-in">
      <section className="settings">
        <div className="page-title">
          <div className="eyebrow">WORKSPACE SETTINGS · V2.0</div>
          <h1>学习设置</h1>
          <p>默认无需登录即可学习；需要跨设备同步时，连接你自己的 GitHub 私有仓库。</p>
        </div>
        <div className="panel">
          <div className="section-heading">
            <h2>当前学习模式</h2>
            <span className={'conn-pill ' + (connection ? 'connected' : '')}><span className="status-dot" />{connection ? 'GitHub 同步' : '本地学习'}</span>
          </div>
          <p><strong>{scope}</strong> · {Object.keys(learning.store.documents).length} 条个人记录</p>
          <div className="notice info-notice"><IconShield size={17} /><div>知识库为公开内容，个人进度与之分离。连接账号不会自动上传本地记录；断开后恢复本地模式。私人仓库不得设为公开，也不要添加不可信协作者。本地模式仅隔离到浏览器配置文件，共用浏览器时请使用独立配置文件。</div></div>
          {connection ? <div className="auth-connected-box">
            <p className="notice success">已验证个人私有仓库 {connection.login}/{connection.repo}（{connection.branch}）。实际写入权限由 GitHub 在保存时校验。</p>
            <div className="actions"><button className="primary" type="button" disabled={busy} onClick={() => void learning.refresh()}>刷新同步</button><button type="button" disabled={busy} onClick={() => learning.disconnect()}>断开连接</button><a href={'https://github.com/' + encodeURIComponent(connection.login) + '/' + encodeURIComponent(connection.repo)} target="_blank" rel="noreferrer">查看个人仓库 <IconExternal size={13}/></a></div>
          </div> : <>
            <p>本地记录自动保存到浏览器，无需 GitHub 账号。清理站点数据可能丢失记录，建议定期导出备份。</p>
            <div className="actions"><button type="button" disabled={busy} onClick={() => void learning.refresh()}>刷新本地记录</button></div>
            <form onSubmit={(e) => void connect(e)} className="personal-auth-form">
              <label className="field">个人私有仓库名称<input required maxLength={100} value={repo} onChange={e => setRepo(e.target.value)} placeholder="ai-handbook-progress" autoComplete="off" spellCheck={false}/></label>
              <label className="field">Fine-grained personal access token<input type="password" required autoComplete="new-password" spellCheck={false} placeholder="github_pat_…" value={token} onChange={e => setToken(e.target.value)}/></label>
              <button className="primary" type="submit" disabled={busy}>{busy ? '正在处理…' : '连接个人私有仓库'}</button>
            </form>
          </>}
          {learning.localError && <p className="notice error" role="alert">{learning.localError}</p>}
          {learning.error && <p className="notice error" role="alert">{learning.error}</p>}
          {learning.status && <p className="notice success" role="status">{learning.status}</p>}
          {busy && <p className="muted" role="status">正在处理，请勿关闭网页。</p>}
          <div className="settings-sub">
            <h3>GitHub 同步首次配置（免费）</h3>
            <ol className="steps-list">
              <li>打开 <a href="https://github.com/new" target="_blank" rel="noreferrer">创建仓库 <IconExternal size={13}/></a>，选择自己的账号，仓库名建议 <code>ai-handbook-progress</code>，可见性选择 <strong>Private</strong>，勾选 Add a README file 初始化仓库。</li>
              <li>打开 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">细粒度令牌设置 <IconExternal size={13}/></a>，Resource owner 选择自己的账号，建议有效期 30 天。</li>
              <li>Repository access 选择 Only select repositories，仅选择上一步的私有学习仓库。Contents 设为 Read and write，Metadata 保持 Read-only，不授予其他权限。</li>
              <li>在上方输入仓库名和令牌。首次保存自动创建 <code>progress.json</code>。如已有本地记录，可在下方主动合并。</li>
            </ol>
            <p className="muted">令牌仅保存在当前页面内存中，不写入 LocalStorage、备份文件或知识库。刷新或关闭页面后需要重新连接。请仅授权专用私有仓库，勿复用 V1 公共知识仓库的令牌；旧令牌可以在 GitHub 撤销。Contents 写权限作用于整个选定仓库，并非仅一个文件。</p>
          </div>
        </div>
        <div className="panel">
          <h2>学习记录备份与迁移</h2>
          <p>备份包含教程 ID 和三个学习属性，不包含令牌。当前导入目标：<strong>{scope}</strong>。</p>
          <div className="actions">
            <button type="button" disabled={busy || (!connection && !!learning.localError)} onClick={() => downloadStore(learning.store, 'ai-handbook-progress.json')}>导出当前记录 JSON</button>
            {connection && <button type="button" disabled={busy || !!learning.localError} onClick={() => downloadStore(learning.localStore, 'ai-handbook-local-progress.json')}>导出本地记录 JSON</button>}
          </div>
          <div className="settings-sub">
            <label className="field">合并冲突策略<select disabled={busy} value={policy} onChange={e => setPolicy(e.target.value as MergePolicy)}><option value="keep">保留现有记录（推荐）</option><option value="overwrite">覆盖同 ID 的现有记录</option></select></label>
            <label className="field backup-file">导入 JSON 备份<input key={scope} type="file" accept=".json,application/json" disabled={busy} onChange={e => void chooseFile(e.target.files?.[0])}/></label>
            {fileError && <p className="notice error" role="alert">{fileError}</p>}
            {readingFile && <p className="muted">正在校验文件……</p>}
            {fileData && <p className="muted">{fileName} · 已验证 {Object.keys(fileData.documents).length} 条记录，尚未导入。</p>}
            <div className="actions"><button type="button" className="primary" disabled={busy || readingFile || !fileData || (!connection && !!learning.localError)} onClick={() => void importFile()}>确认导入</button>
            {connection && <button type="button" disabled={busy || !!learning.localError || !Object.keys(learning.localStore.documents).length} onClick={() => void migrateLocal()}>合并本地记录到个人仓库（{Object.keys(learning.localStore.documents).length} 条）</button>}</div>
            <p className="muted">导入不会删除备份中未出现的记录；默认保留目标中的冲突记录。旧版公共 YAML 的历史数据可按仓库维护说明导出为相同 JSON 格式后导入。</p>
          </div>
        </div>
        <div className="panel">
          <h2>学习属性规范</h2>
          <p className="muted">日期可清空；勾选已读且日期为空时自动记录当地日期。掌握程度独立于阅读状态。每次改变控件即自动保存到当前模式；同步失败会提示且不会假装保存成功。跨设备编辑前建议刷新同步。</p>
        </div>
      </section>
    </div>
  )
}
