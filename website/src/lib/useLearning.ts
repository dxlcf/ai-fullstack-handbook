import type { Personal } from './personal.ts'
import { useEffect, useRef, useState } from 'react'
import {
  clearSavedConnection,
  connectAndSync,
  importRecords,
  loadSavedConnection,
  refreshRepository,
  savePersonalRecord,
  saveRecord,
  saveSavedConnection,
  type Connection,
  type Snapshot,
} from './github.ts'
import {
  assertImportBaseline,
  emptyStore,
  loadLocal,
  LOCAL_KEY,
  mergeStores,
  persistLocal,
  updatePersonalRecord,
  updateRecord,
  type MergePolicy,
  type ProgressStore,
} from './progress.ts'
import { SYNC_CONFIG_KEY } from './github.ts'
import type { Progress } from './metadata.ts'

type Session = { connection: Connection; snapshot: Snapshot }
const AUTO_SYNC_COOLDOWN_MS = 15000
const AUTO_SYNC_INTERVAL_MS = 120000

const message = (e: unknown) => (e instanceof Error ? e.message : '学习记录操作失败')

function isNetworkFailure(e: unknown) {
  return (typeof navigator !== 'undefined' && navigator.onLine === false) || e instanceof TypeError
}

function initialLocal() {
  try {
    return { store: loadLocal(window.localStorage), error: '' }
  } catch (e) {
    return { store: emptyStore(), error: '无法读取本地学习记录：' + message(e) + '。原数据未被覆盖。' }
  }
}

function safeSavedConnection() {
  try {
    return loadSavedConnection(window.localStorage)
  } catch {
    return null
  }
}

export function useLearning() {
  const [localState, setLocalState] = useState(initialLocal)
  const [session, setSession] = useState<Session | null>(null)
  const [bootstrapping, setBootstrapping] = useState(() => safeSavedConnection() !== null)
  const [fgBusy, setFgBusy] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState<{ id: string; value: Progress } | null>(null)
  const [savedRepo, setSavedRepo] = useState(() => safeSavedConnection()?.repo ?? '')

  const sessionRef = useRef<Session | null>(null)
  const localErrorRef = useRef(localState.error)
  localErrorRef.current = localState.error
  const queueRef = useRef(Promise.resolve())
  const fgCountRef = useRef(0)
  const bgActiveRef = useRef(false)
  const lastSyncAtRef = useRef(0)
  const bootedRef = useRef(false)

  const busy = fgBusy || bootstrapping
  const store = session?.snapshot.store ?? localState.store

  function updateSession(next: Session | null) {
    sessionRef.current = next
    setSession(next)
  }

  function mirrorToLocal(nextStore: ProgressStore) {
    if (localErrorRef.current) return
    try {
      persistLocal(window.localStorage, nextStore)
      localErrorRef.current = ''
      setLocalState({ store: nextStore, error: '' })
    } catch {
      /* ignore localStorage quota errors when syncing remotely */
    }
  }

  function runForeground(work: () => Promise<void>, refreshOnConflict = false): Promise<boolean> {
    fgCountRef.current++
    setFgBusy(true)
    setError('')
    setStatus('')
    const task = queueRef.current.then(async () => {
      try {
        await work()
        return true
      } catch (e) {
        if (refreshOnConflict && sessionRef.current && e instanceof Error && /其他设备|并发修改/.test(e.message)) {
          try {
            const latest = await refreshRepository(sessionRef.current.connection)
            updateSession({ connection: sessionRef.current.connection, snapshot: latest })
            mirrorToLocal(latest.store)
            setError('检测到其他设备刚更新了该记录，已自动同步最新内容，请确认后再修改')
            return false
          } catch {
            /* keep original error */
          }
        }
        setError(message(e))
        return false
      } finally {
        fgCountRef.current--
        if (fgCountRef.current === 0) {
          setFgBusy(false)
          setPending(null)
        }
      }
    })
    queueRef.current = task.then(
      () => undefined,
      () => undefined,
    )
    return task
  }

  function syncInBackground(isBootstrap = false) {
    if (bgActiveRef.current || (!isBootstrap && fgCountRef.current > 0)) return Promise.resolve()
    bgActiveRef.current = true
    setSyncing(true)
    const task = queueRef.current.then(async () => {
      try {
        const active = sessionRef.current
        if (active) {
          const snapshot = await refreshRepository(active.connection)
          updateSession({ connection: active.connection, snapshot })
          mirrorToLocal(snapshot.store)
          setError('')
          return
        }
        const saved = safeSavedConnection()
        if (!saved) return
        setSavedRepo(saved.repo)
        const currentLocal = initialLocal()
        localErrorRef.current = currentLocal.error
        setLocalState(currentLocal)
        const localInput = currentLocal.error ? emptyStore() : currentLocal.store
        const { connection, snapshot } = await connectAndSync(saved.token, saved.repo, localInput)
        updateSession({ connection, snapshot })
        mirrorToLocal(snapshot.store)
        setError('')
      } catch (e) {
        if (isNetworkFailure(e)) {
          setError('当前处于离线或网络不可用状态，学习记录已暂存本地，恢复联网后将自动同步。')
        } else {
          setError(message(e))
        }
      } finally {
        bgActiveRef.current = false
        lastSyncAtRef.current = Date.now()
        setSyncing(false)
        if (isBootstrap) setBootstrapping(false)
      }
    })
    queueRef.current = task.then(
      () => undefined,
      () => undefined,
    )
    return task
  }

  useEffect(() => {
    if (bootedRef.current) return
    bootedRef.current = true
    if (safeSavedConnection()) {
      void syncInBackground(true)
    } else {
      setBootstrapping(false)
    }
  }, [])

  useEffect(() => {
    const triggerAutoSync = (force = false) => {
      if (document.visibilityState === 'hidden') return
      if (!sessionRef.current && !safeSavedConnection()) return
      if (!force && Date.now() - lastSyncAtRef.current < AUTO_SYNC_COOLDOWN_MS) return
      void syncInBackground()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') triggerAutoSync()
    }
    const onFocus = () => triggerAutoSync()
    const onOnline = () => triggerAutoSync(true)
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && sessionRef.current) triggerAutoSync()
    }, AUTO_SYNC_INTERVAL_MS)

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onOnline)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  useEffect(() => {
    const handle = (e: StorageEvent) => {
      if (e.key === LOCAL_KEY || e.key === null) setLocalState(initialLocal())
      if (e.key === SYNC_CONFIG_KEY || e.key === null) {
        const saved = safeSavedConnection()
        setSavedRepo(saved?.repo ?? '')
        if (!saved && sessionRef.current) {
          updateSession(null)
          setStatus('已在其他标签页断开 GitHub 同步')
        } else if (saved && !sessionRef.current) {
          void syncInBackground()
        }
      }
    }
    window.addEventListener('storage', handle)
    return () => window.removeEventListener('storage', handle)
  }, [])

  useEffect(() => {
    if (!fgBusy) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [fgBusy])

  function update(id: string, baseline: Progress, value: Progress) {
    setPending({ id, value })
    void runForeground(async () => {
      const active = sessionRef.current
      if (active) {
        const snapshot = await saveRecord(active.connection, id, baseline, value)
        updateSession({ connection: active.connection, snapshot })
        mirrorToLocal(snapshot.store)
        lastSyncAtRef.current = Date.now()
        setStatus('已自动同步至个人私有 GitHub 仓库')
      } else {
        const latest = loadLocal(window.localStorage)
        const next = updateRecord(latest, id, baseline, value)
        persistLocal(window.localStorage, next)
        setLocalState({ store: next, error: '' })
        setStatus('已自动保存到本地浏览器')
      }
    }, true)
  }

  function updatePersonal(id: string, baseline: Personal, patch: Partial<Personal>) {
    return runForeground(async () => {
      const active = sessionRef.current
      if (active) {
        const snapshot = await savePersonalRecord(active.connection, id, baseline, patch)
        updateSession({ connection: active.connection, snapshot })
        mirrorToLocal(snapshot.store)
        lastSyncAtRef.current = Date.now()
        setStatus('个人知识记录已同步至私有仓库')
      } else {
        const latest = loadLocal(window.localStorage)
        const next = updatePersonalRecord(latest, id, baseline, patch)
        persistLocal(window.localStorage, next)
        setLocalState({ store: next, error: '' })
        setStatus('个人知识记录已保存在本地浏览器')
      }
    }, true)
  }

  function connect(token: string, name: string) {
    return runForeground(async () => {
      const currentLocal = initialLocal()
      localErrorRef.current = currentLocal.error
      setLocalState(currentLocal)
      const localInput = currentLocal.error ? emptyStore() : currentLocal.store
      const { connection, snapshot, merged } = await connectAndSync(token, name, localInput)
      saveSavedConnection(window.localStorage, { repo: connection.repo, token: connection.token })
      setSavedRepo(connection.repo)
      updateSession({ connection, snapshot })
      mirrorToLocal(snapshot.store)
      lastSyncAtRef.current = Date.now()
      const parts: string[] = []
      if (merged.added) parts.push('新增 ' + merged.added + ' 项')
      if (merged.merged) parts.push('补充合并 ' + merged.merged + ' 项')
      if (merged.skipped) parts.push('保留云端冲突 ' + merged.skipped + ' 项')
      setStatus(
        parts.length
          ? '已连接个人私有仓库并自动完成双向同步：' + parts.join('，') + '。'
          : '已连接个人私有仓库，本地与云端记录已自动同步一致。',
      )
    })
  }

  function disconnect() {
    if (fgCountRef.current > 0) return
    clearSavedConnection(window.localStorage)
    setSavedRepo('')
    updateSession(null)
    setLocalState(initialLocal())
    setPending(null)
    setError('')
    setStatus('已断开 GitHub，已清除本地保存的令牌并恢复独立本地学习模式')
  }

  function refresh() {
    return runForeground(async () => {
      const active = sessionRef.current
      if (active) {
        const snapshot = await refreshRepository(active.connection)
        updateSession({ connection: active.connection, snapshot })
        mirrorToLocal(snapshot.store)
        lastSyncAtRef.current = Date.now()
      } else {
        const latest = loadLocal(window.localStorage)
        setLocalState({ store: latest, error: '' })
      }
    })
  }

  function importData(incoming: ProgressStore, policy: MergePolicy) {
    return runForeground(async () => {
      let result: { added: number; merged: number; overwritten: number; skipped: number }
      const active = sessionRef.current
      if (active) {
        const merged = await importRecords(active.connection, active.snapshot.store, incoming, policy)
        updateSession({ connection: active.connection, snapshot: merged.snapshot })
        mirrorToLocal(merged.snapshot.store)
        lastSyncAtRef.current = Date.now()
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

  return {
    store,
    localError: localState.error,
    connection: session?.connection ?? null,
    savedRepo,
    busy,
    syncing,
    status,
    error,
    pending,
    update,
    updatePersonal,
    connect,
    disconnect,
    refresh,
    importData,
  }
}

export type LearningController = ReturnType<typeof useLearning>
