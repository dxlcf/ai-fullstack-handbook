import type { Personal } from './personal.ts'
import { useEffect, useRef, useState } from 'react'
import { connectRepository, importRecords, refreshRepository, saveRecord, savePersonalRecord, type Connection, type Snapshot } from './github.ts'
import { assertImportBaseline, emptyStore, loadLocal, LOCAL_KEY, mergeStores, persistLocal, updateRecord, updatePersonalRecord, type MergePolicy, type ProgressStore } from './progress.ts'
import type { Progress } from './metadata.ts'

type Session = { connection: Connection; snapshot: Snapshot }
const message = (e: unknown) => e instanceof Error ? e.message : '学习记录操作失败'
function initialLocal() {
  try { return { store: loadLocal(window.localStorage), error: '' } }
  catch (e) { return { store: emptyStore(), error: '无法读取本地学习记录：' + message(e) + '。原数据未被覆盖。' } }
}
export function useLearning() {
  const [localState, setLocalState] = useState(initialLocal)
  const [session, setSession] = useState<Session | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState<{ id: string; value: Progress } | null>(null)
  const lock = useRef(false)
  const store = session?.snapshot.store ?? localState.store
  useEffect(() => {
    const handle = (e: StorageEvent) => { if (e.key === LOCAL_KEY || e.key === null) setLocalState(initialLocal()) }
    window.addEventListener('storage', handle)
    return () => window.removeEventListener('storage', handle)
  }, [])
  useEffect(() => {
    if (!busy) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])
  async function run(work: () => Promise<void>) {
    if (lock.current) return false
    lock.current = true
    setBusy(true); setError(''); setStatus('')
    try { await work(); return true }
    catch (e) { setError(message(e)); return false }
    finally { lock.current = false; setBusy(false); setPending(null) }
  }
  function update(id: string, baseline: Progress, value: Progress) {
    if (lock.current) return
    setPending({ id, value })
    void run(async () => {
      if (session) {
        const snapshot = await saveRecord(session.connection, id, baseline, value)
        setSession({ ...session, snapshot })
        setStatus('已自动同步至个人私有 GitHub 仓库')
      } else {
        const latest = loadLocal(window.localStorage)
        const next = updateRecord(latest, id, baseline, value)
        persistLocal(window.localStorage, next)
        setLocalState({ store: next, error: '' })
        setStatus('已自动保存到本地浏览器')
      }
    })
  }
  function updatePersonal(id: string, baseline: Personal, patch: Partial<Personal>) {
    return run(async () => {
      if (session) {
        const snapshot = await savePersonalRecord(session.connection, id, baseline, patch)
        setSession({ ...session, snapshot })
        setStatus('个人知识记录已同步至私有仓库')
      } else {
        const latest = loadLocal(window.localStorage)
        const next = updatePersonalRecord(latest, id, baseline, patch)
        persistLocal(window.localStorage, next)
        setLocalState({ store: next, error: '' })
        setStatus('个人知识记录已保存在本地浏览器')
      }
    })
  }
  function connect(token: string, name: string) {
    return run(async () => {
      const { connection, snapshot } = await connectRepository(token, name)
      setSession({ connection, snapshot })
      setStatus('已连接个人私有仓库。未上传本地记录；如需迁移，请使用下方合并功能。')
    })
  }
  function disconnect() {
    if (lock.current) return
    setSession(null); setLocalState(initialLocal()); setPending(null); setError(''); setStatus('已断开 GitHub，恢复独立本地学习模式')
  }
  function refresh() {
    return run(async () => {
      if (session) setSession({ ...session, snapshot: await refreshRepository(session.connection) })
      else {
        const latest = loadLocal(window.localStorage)
        setLocalState({ store: latest, error: '' })
      }
    })
  }
  function importData(incoming: ProgressStore, policy: MergePolicy) {
    return run(async () => {
      let result: { added: number; merged: number; overwritten: number; skipped: number }
      if (session) {
        const merged = await importRecords(session.connection, session.snapshot.store, incoming, policy)
        setSession({ ...session, snapshot: merged.snapshot })
        result = merged
      } else {
        const latest = loadLocal(window.localStorage)
        assertImportBaseline(latest, localState.store, incoming, policy)
        const merged = mergeStores(latest, incoming, policy)
        persistLocal(window.localStorage, merged.store)
        setLocalState({ store: merged.store, error: '' })
        result = merged
      }
      const parts: string[] = []
      if (result.added) parts.push('新增 ' + result.added + ' 项')
      if (result.merged) parts.push('补充合并 ' + result.merged + ' 项')
      if (result.overwritten) parts.push('覆盖 ' + result.overwritten + ' 项')
      if (result.skipped) parts.push('保留现有冲突 ' + result.skipped + ' 项')
      setStatus(parts.length ? '导入完成：' + parts.join('，') + '。' : '数据已全部一致，无需重复导入。')
    })
  }
  function mergeLocal(policy: MergePolicy) {
    if (!session) return Promise.resolve(false)
    // The browser's guest data stays separate, even after an account is disconnected.
    return run(async () => {
      const latestLocal = loadLocal(window.localStorage)
      setLocalState({ store: latestLocal, error: '' })
      const merged = await importRecords(session.connection, session.snapshot.store, latestLocal, policy)
      setSession({ ...session, snapshot: merged.snapshot })
      const parts: string[] = []
      if (merged.added) parts.push('新增 ' + merged.added + ' 项')
      if (merged.merged) parts.push('补充合并 ' + merged.merged + ' 项')
      if (merged.overwritten) parts.push('覆盖 ' + merged.overwritten + ' 项')
      if (merged.skipped) parts.push('保留仓库冲突 ' + merged.skipped + ' 项')
      setStatus(parts.length ? '本地记录迁移完成：' + parts.join('，') + '。' : '本地记录已与当前仓库保持一致。')
    })
  }
  return { store, localStore: localState.store, localError: localState.error, connection: session?.connection ?? null, busy, status, error, pending, update, updatePersonal, connect, disconnect, refresh, importData, mergeLocal }
}
export type LearningController = ReturnType<typeof useLearning>
