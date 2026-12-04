import type { Personal } from './personal.ts'
import { useEffect, useRef, useState } from 'react'
import {
  clearSavedConnection, connectRepository, importRecords, isWriteConflict, loadSavedConnection,
  refreshRepository, saveSavedConnection, writeSnapshot, SYNC_CONFIG_KEY,
  type Connection, type SavedConnection, type Snapshot,
} from './github.ts'
import {
  assertImportBaseline, emptyStore, loadLocal, LOCAL_KEY, mergeStores, persistLocal,
  updatePersonalRecord, updateRecord, type MergePolicy, type ProgressStore,
} from './progress.ts'
import {
  acknowledge, assertStoreSize, CACHE_PREFIX, clearConfirmed, enqueueMutation, optimisticView, OUTBOX_PREFIX,
  personalChanges, persistConfirmed, planSync, progressChanges, readConfirmed, readQueue, recoveryQueueScope, syncScope,
  type Change, type Mutation, type QueueScope,
} from './syncQueue.ts'
import type { Progress } from './metadata.ts'

type Session = { connection: Connection; snapshot: Snapshot; view: ProgressStore }
type Recovery = { saved: SavedConnection; scope: QueueScope; base: ProgressStore; view: ProgressStore }
const AUTO_SYNC_COOLDOWN_MS = 8000
const AUTO_SYNC_INTERVAL_MS = 45000
const BATCH_DELAY_MS = 600
const MAX_RETRY_MS = 60000
const message = (e: unknown) => e instanceof Error ? e.message : '学习记录操作失败'

function initialLocal() {
  try { return { store: loadLocal(window.localStorage), error: '' } }
  catch (e) { return { store: emptyStore(), error: '无法读取本地学习记录：' + message(e) + '。原数据未被覆盖。' } }
}
function safeSavedConnection() {
  try { return loadSavedConnection(window.localStorage) }
  catch { return null }
}
function cachedSession(): Session | null {
  try {
    const saved = safeSavedConnection()
    if (!saved?.identity) return null
    const connection: Connection = { repo: saved.repo, token: saved.token, ...saved.identity }
    const snapshot = readConfirmed(window.localStorage, connection)
    if (!snapshot) return null
    return { connection, snapshot, view: optimisticView(snapshot.store, readQueue(window.localStorage, connection)) }
  } catch { return null }
}
function countQueued(session: Session | null) {
  try { return session ? readQueue(window.localStorage, session.connection).length : 0 }
  catch { return 0 }
}
function sameSession(a: Connection, b: Connection) {
  return syncScope(a) === syncScope(b) && a.token === b.token && a.repo === b.repo && a.login === b.login &&
    a.recoveryScope === b.recoveryScope
}
function sameSaved(a: SavedConnection | null, b: SavedConnection | null) {
  return a?.token === b?.token && a?.repo === b?.repo && a?.identity?.login === b?.identity?.login &&
    a?.identity?.userId === b?.identity?.userId && a?.identity?.repoId === b?.identity?.repoId &&
    a?.identity?.branch === b?.identity?.branch && a?.identity?.recoveryScope === b?.identity?.recoveryScope
}
// Serialize remote writes across tabs when Web Locks is available. GitHub SHA
// checks still protect against writes from other browsers and devices.
async function withSyncLock<T>(c: Connection, work: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request('ai-handbook-sync:' + syncScope(c), () => work())
  }
  return work()
}
export function useLearning() {
  const [localState, setLocalState] = useState(initialLocal)
  const [session, setSession] = useState<Session | null>(cachedSession)
  const [recovery, setRecovery] = useState<Recovery | null>(null)
  const [bootstrapping, setBootstrapping] = useState(() => !session && safeSavedConnection() !== null)
  const [fgBusy, setFgBusy] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [verified, setVerified] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [pendingCount, setPendingCount] = useState(() => countQueued(session))
  const [conflictCount, setConflictCount] = useState(0)
  const [savedRepo, setSavedRepo] = useState(() => safeSavedConnection()?.repo ?? '')

  const sessionRef = useRef<Session | null>(session)
  const recoveryRef = useRef<Recovery | null>(null)
  const localErrorRef = useRef(localState.error)
  localErrorRef.current = localState.error
  const queueRef = useRef(Promise.resolve())
  const fgCountRef = useRef(0)
  const bgActiveRef = useRef(false)
  const lastSyncAtRef = useRef(0)
  const timerRef = useRef(0)
  const retryRef = useRef(0)
  const bootedRef = useRef(false)
  // "busy" belongs to settings (connect/import/discard), never a network
  // save. Reading controls depend only on whether a safe local edit target
  // exists; syncing, retrying and queued operations must not disable them.
  const busy = fgBusy || bootstrapping
  const editBlocked = fgBusy || (!session && (!!localState.error || (!!savedRepo && !recovery)))
  const store = session?.view ?? recovery?.view ?? localState.store

  function updateSession(next: Session | null) {
    sessionRef.current = next
    setSession(next)
  }
  function updateRecovery(next: Recovery | null) {
    recoveryRef.current = next
    setRecovery(next)
  }
  function isCurrent(c: Connection) {
    const current = sessionRef.current?.connection
    const saved = safeSavedConnection()
    return !!current && sameSession(current, c) && saved?.token === c.token && saved.repo === c.repo &&
      saved.identity?.repoId === c.repoId && saved.identity.userId === c.userId && saved.identity.branch === c.branch &&
      saved.identity.recoveryScope === c.recoveryScope
  }
  function showRecovery(draft: Omit<Recovery, 'view'>, entries: Mutation[]) {
    updateRecovery({ ...draft, view: optimisticView(draft.base, entries) })
    setPendingCount(entries.length)
  }
  async function prepareRecovery(saved: SavedConnection) {
    const draft = recoveryRef.current
    if (draft && sameSaved(draft.saved, saved)) return
    const scope = await recoveryQueueScope(saved)
    if (sessionRef.current || !sameSaved(safeSavedConnection(), saved)) return
    const local = initialLocal()
    setLocalState(local)
    showRecovery({ saved, scope, base: local.store }, readQueue(window.localStorage, scope))
  }
  function mirrorToLocal(next: ProgressStore) {
    if (localErrorRef.current) return
    try {
      persistLocal(window.localStorage, next)
      setLocalState({ store: next, error: '' })
    } catch { /* scoped confirmed cache and outbox remain the durable source */ }
  }
  function showSnapshot(c: Connection, snapshot: Snapshot, mirror = false) {
    const entries = readQueue(window.localStorage, c)
    const view = optimisticView(snapshot.store, entries)
    const conflicts = planSync(snapshot.store, entries).conflicts.size
    updateSession({ connection: c, snapshot, view })
    setPendingCount(entries.length)
    setConflictCount(conflicts)
    if (mirror) mirrorToLocal(snapshot.store)
    return { pending: entries.length, conflicts }
  }
  function syncStatus(conflicts: number, remaining: number) {
    setConflictCount(conflicts)
    setVerified(true)
    setError(conflicts ? '发现其他设备对同一内容的冲突修改。云端内容未被覆盖，本地修改仍保存在待同步队列中；请在学习设置中核对或导出备份。' : '')
    setStatus(conflicts ? '非冲突记录已同步；冲突修改仍保留在本地' :
      remaining ? '已保存至本地，等待下一批同步' : '本地与个人 GitHub 私有仓库已同步')
  }
  function runExclusive(work: () => Promise<void>): Promise<boolean> {
    fgCountRef.current++
    setFgBusy(true)
    setError('')
    const task = queueRef.current.then(async () => {
      try { await work(); return true }
      catch (e) { setError(message(e)); return false }
      finally {
        fgCountRef.current--
        if (!fgCountRef.current) setFgBusy(false)
      }
    })
    queueRef.current = task.then(() => undefined, () => undefined)
    return task
  }
  function scheduleSync(delay = BATCH_DELAY_MS) {
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      if (!safeSavedConnection()) return
      if (fgCountRef.current || bgActiveRef.current) {
        scheduleSync(BATCH_DELAY_MS)
        return
      }
      void syncInBackground()
    }, Math.max(delay, retryRef.current))
  }

  async function attach(token: string, name: string, automatic = false) {
    const original = safeSavedConnection()
    const { connection, snapshot: remote } = await connectRepository(token, name)
    const matchesOriginal = !!original && (original.identity
      ? syncScope(original.identity) === syncScope(connection)
      : original.token === token && original.repo.toLowerCase() === name.toLowerCase())
    if (automatic && !matchesOriginal)
      throw new Error('个人仓库或默认分支已变化，请在学习设置中重新连接')
    const draft = recoveryRef.current
    const oldScope = original && (draft && sameSaved(draft.saved, original) ? draft.scope : await recoveryQueueScope(original))
    if (!matchesOriginal && oldScope && readQueue(window.localStorage, oldScope).length)
      throw new Error('旧连接仍有未同步修改，请先同步或导出并处理待同步记录')

    // Keep reading the legacy journal after the verified config is persisted.
    // An interrupted upgrade or another open tab cannot strand its entries.
    const recoveryScope = matchesOriginal && oldScope
      ? typeof oldScope === 'string' ? oldScope : oldScope.recoveryScope
      : undefined
    const c = recoveryScope ? { ...connection, recoveryScope } : connection
    function configIsCurrent() {
      if (sameSaved(safeSavedConnection(), original)) return true
      if (automatic) return false
      throw new Error('同步配置已在其他标签页更改，请重试')
    }
    await withSyncLock(c, async () => {
      if (!configIsCurrent()) return
      const cached = readConfirmed(window.localStorage, c)
      let snapshot = cached ? await refreshRepository(c) : remote
      // Keep the first connection and legacy migration merge. An already
      // verified connection restores its snapshot and replays its journal.
      if (!cached && (!original || (matchesOriginal && !original.identity)) &&
          !readQueue(window.localStorage, connection).length) {
        const currentLocal = initialLocal()
        const input = currentLocal.error ? emptyStore() : currentLocal.store
        const merged = mergeStores(snapshot.store, input, 'keep')
        if (merged.added || merged.merged) {
          assertStoreSize(merged.store)
          snapshot = await writeSnapshot(c, snapshot, merged.store)
        }
      }
      if (!configIsCurrent()) return
      persistConfirmed(window.localStorage, c, snapshot)
      saveSavedConnection(window.localStorage, {
        repo: c.repo, token: c.token,
        identity: { login: c.login, userId: c.userId, repoId: c.repoId, branch: c.branch, recoveryScope },
      })
      setSavedRepo(c.repo)
      const { pending, conflicts } = showSnapshot(c, snapshot, true)
      updateRecovery(null)
      syncStatus(conflicts, pending)
    })
    retryRef.current = 0
    if (isCurrent(c) && readQueue(window.localStorage, c).length) scheduleSync(0)
  }

  async function flushActive(c: Connection) {
    await withSyncLock(c, async () => {
      if (!isCurrent(c)) return
      // Always read the latest SHA before merging. Retry a racing GitHub
      // commit once, then use the background backoff without losing the outbox.
      for (let attempt = 0; attempt < 2; attempt++) {
        const latest = await refreshRepository(c)
        if (!isCurrent(c)) return
        const entries = readQueue(window.localStorage, c)
        const plan = planSync(latest.store, entries)
        let snapshot = latest
        if (plan.store !== latest.store) {
          assertStoreSize(plan.store)
          try { snapshot = await writeSnapshot(c, latest, plan.store) }
          catch (e) { if (!attempt && isWriteConflict(e)) continue; throw e }
        }
        if (!isCurrent(c)) return
        // Cache the acknowledged remote snapshot before removing journal entries.
        // A crash or a lost HTTP response can safely replay the same desired values.
        persistConfirmed(window.localStorage, c, snapshot)
        acknowledge(window.localStorage, entries, plan.settled)
        showSnapshot(c, snapshot, true)
        const remaining = readQueue(window.localStorage, c)
        syncStatus(plan.conflicts.size, remaining.length)
        retryRef.current = 0
        const captured = new Set(entries.map(e => e.key))
        if (remaining.some(e => !captured.has(e.key))) scheduleSync()
        return
      }
    })
    lastSyncAtRef.current = Date.now()
  }

  function syncInBackground(isBootstrap = false) {
    if (bgActiveRef.current || fgCountRef.current) {
      if (isBootstrap) scheduleSync()
      return Promise.resolve()
    }
    bgActiveRef.current = true
    setSyncing(true)
    const task = queueRef.current.then(async () => {
      try {
        const active = sessionRef.current
        const saved = safeSavedConnection()
        if (!saved) return
        if (!active) await prepareRecovery(saved)
        if (typeof navigator !== 'undefined' && !navigator.onLine) throw new Error('当前离线')
        if (active) await flushActive(active.connection)
        else if (sameSaved(safeSavedConnection(), saved)) await attach(saved.token, saved.repo, true)
        retryRef.current = 0
      } catch (e) {
        setVerified(false)
        setError('云端同步未完成：' + message(e) + '。已接受的本地修改仍保留，恢复联网后自动重试。')
        retryRef.current = Math.min(MAX_RETRY_MS, retryRef.current ? retryRef.current * 2 : 2000)
        scheduleSync(retryRef.current)
      } finally {
        bgActiveRef.current = false
        lastSyncAtRef.current = Date.now()
        setSyncing(false)
        setBootstrapping(false)
      }
    })
    queueRef.current = task.then(() => undefined, () => undefined)
    return task
  }

  useEffect(() => {
    if (bootedRef.current) return
    bootedRef.current = true
    if (safeSavedConnection()) void syncInBackground(true)
    else setBootstrapping(false)
  }, [])

  useEffect(() => {
    const trigger = (force = false) => {
      if (document.visibilityState === 'hidden' || !safeSavedConnection()) return
      if (!force && (retryRef.current || Date.now() - lastSyncAtRef.current < AUTO_SYNC_COOLDOWN_MS)) return
      if (force) { retryRef.current = 0; window.clearTimeout(timerRef.current) }
      if (bgActiveRef.current || fgCountRef.current) scheduleSync(0)
      else void syncInBackground()
    }
    const onVisibility = () => { if (document.visibilityState === 'visible') trigger() }
    const onFocus = () => trigger()
    const onOnline = () => trigger(true)
    const timer = window.setInterval(() => trigger(), AUTO_SYNC_INTERVAL_MS)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onOnline)
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(timerRef.current)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  useEffect(() => {
    const handle = (e: StorageEvent) => {
      if (e.key === LOCAL_KEY || e.key === null) {
        if (!sessionRef.current) setLocalState(initialLocal())
      }
      if (e.key === SYNC_CONFIG_KEY || e.key === null) {
        const saved = safeSavedConnection()
        setSavedRepo(saved?.repo ?? '')
        const active = sessionRef.current
        if (!saved) {
          window.clearTimeout(timerRef.current)
          updateSession(null); setPendingCount(0); setConflictCount(0); setVerified(false)
          updateRecovery(null)
          setLocalState(initialLocal()); setBootstrapping(false)
          setStatus('已在其他标签页断开 GitHub 同步')
        } else if (!active || saved.token !== active.connection.token || saved.repo !== active.connection.repo ||
            saved.identity?.repoId !== active.connection.repoId || saved.identity?.branch !== active.connection.branch ||
            saved.identity?.userId !== active.connection.userId || saved.identity?.recoveryScope !== active.connection.recoveryScope) {
          const cached = cachedSession()
          updateSession(cached); setPendingCount(countQueued(cached)); setConflictCount(0); setVerified(false)
          updateRecovery(null)
          setBootstrapping(!cached)
          retryRef.current = 0
          scheduleSync(0)
        }
      }
      if (e.key === null || e.key.startsWith(OUTBOX_PREFIX) || e.key.startsWith(CACHE_PREFIX)) {
        const active = sessionRef.current
        const draft = recoveryRef.current
        try {
          if (active) {
            const snapshot = readConfirmed(window.localStorage, active.connection) ?? active.snapshot
            showSnapshot(active.connection, snapshot)
            if (e.key?.startsWith(OUTBOX_PREFIX) && e.oldValue === null && e.newValue !== null) scheduleSync()
          } else if (draft && sameSaved(safeSavedConnection(), draft.saved)) {
            showRecovery(draft, readQueue(window.localStorage, draft.scope))
          }
        } catch (err) { setError(message(err)) }
      }
    }
    window.addEventListener('storage', handle)
    return () => window.removeEventListener('storage', handle)
  }, [])

  useEffect(() => {
    if (!fgBusy) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [fgBusy])

  function enqueue(c: Connection, changes: Change[]) {
    if (!isCurrent(c)) throw new Error('同步配置已变化，请重新操作')
    if (!changes.length) return
    const base = readConfirmed(window.localStorage, c) ?? sessionRef.current!.snapshot
    // Persist first, then update React. Returning success means a durable
    // local save, not a completed GitHub write.
    const entries = enqueueMutation(window.localStorage, c, base.store, changes)
    updateSession({ connection: c, snapshot: base, view: optimisticView(base.store, entries) })
    setPendingCount(entries.length)
    setConflictCount(planSync(base.store, entries).conflicts.size)
    setStatus('已保存至本地，正在等待后台同步')
    scheduleSync()
  }
  function enqueueDuringRecovery(draft: Recovery, changes: Change[]) {
    if (!sameSaved(safeSavedConnection(), draft.saved)) throw new Error('同步配置已变化，请重新操作')
    if (!changes.length) return
    const entries = enqueueMutation(window.localStorage, draft.scope, draft.base, changes)
    showRecovery(draft, entries)
    setStatus('已保存至本地，恢复个人仓库连接后自动同步')
    scheduleSync()
  }
  function assertLocalEditable() {
    if (fgCountRef.current) throw new Error('正在切换或管理学习数据，请完成后再编辑')
    if (sessionRef.current) return
    if (localErrorRef.current) throw new Error(localErrorRef.current)
    if (!sameSaved(safeSavedConnection(), recoveryRef.current?.saved ?? null))
      throw new Error('正在准备本地学习记录，请稍后重试')
  }
  function update(id: string, baseline: Progress, value: Progress) {
    try {
      assertLocalEditable()
      const active = sessionRef.current
      const draft = recoveryRef.current
      if (active) enqueue(active.connection, progressChanges(id, baseline, value))
      else if (draft) enqueueDuringRecovery(draft, progressChanges(id, baseline, value))
      else {
        const next = updateRecord(loadLocal(window.localStorage), id, baseline, value)
        assertStoreSize(next); persistLocal(window.localStorage, next)
        setLocalState({ store: next, error: '' }); setError('')
        setStatus('已自动保存到本地浏览器')
      }
    } catch (e) { setError(message(e)) }
  }
  async function updatePersonal(id: string, baseline: Personal, patch: Partial<Personal>) {
    try {
      assertLocalEditable()
      const active = sessionRef.current
      const draft = recoveryRef.current
      if (active) enqueue(active.connection, personalChanges(id, baseline, patch))
      else if (draft) enqueueDuringRecovery(draft, personalChanges(id, baseline, patch))
      else {
        const next = updatePersonalRecord(loadLocal(window.localStorage), id, baseline, patch)
        assertStoreSize(next); persistLocal(window.localStorage, next)
        setLocalState({ store: next, error: '' }); setError('')
        setStatus('个人知识记录已保存在本地浏览器')
      }
      return true
    } catch (e) { setError(message(e)); return false }
  }

  function connect(token: string, name: string) {
    return runExclusive(async () => { await attach(token, name); setBootstrapping(false) })
  }
  function disconnect() {
    if (fgCountRef.current || bgActiveRef.current) {
      setError('当前正在同步，请在同步完成后断开连接'); return
    }
    try {
      const active = sessionRef.current
      if (!active) {
        const saved = safeSavedConnection()
        const draftScope = recoveryRef.current?.scope ?? saved?.identity
        if (draftScope && readQueue(window.localStorage, draftScope).length)
          throw new Error('仍有未同步修改，请先同步，或导出备份后明确放弃待同步修改')
      }
      if (active) {
        if (readQueue(window.localStorage, active.connection).length)
          throw new Error('仍有未同步修改，请先同步，或导出备份后明确放弃待同步修改')
        persistLocal(window.localStorage, active.snapshot.store)
        clearConfirmed(window.localStorage, active.connection)
      }
      clearSavedConnection(window.localStorage)
      window.clearTimeout(timerRef.current)
      retryRef.current = 0
      setSavedRepo(''); updateSession(null); updateRecovery(null); setLocalState(initialLocal())
      setPendingCount(0); setConflictCount(0); setVerified(false); setError('')
      setStatus('已断开 GitHub，已清除本地保存的令牌并恢复独立本地学习模式')
    } catch (e) { setError(message(e)) }
  }
  function refresh() {
    retryRef.current = 0
    window.clearTimeout(timerRef.current)
    // Manual refresh is also a background operation. Never take the
    // exclusive settings lock, including when another PUT is in flight.
    if (!safeSavedConnection()) {
      setLocalState(initialLocal())
      return Promise.resolve()
    }
    if (bgActiveRef.current || fgCountRef.current) {
      scheduleSync(0)
      return Promise.resolve()
    }
    return syncInBackground()
  }
  function exportPending() {
    try {
      const active = sessionRef.current
      const draft = recoveryRef.current
      const scope = active?.connection ?? draft?.scope
      if (!scope) return null
      const entries = readQueue(window.localStorage, scope)
      const base = active ? (readConfirmed(window.localStorage, active.connection) ?? active.snapshot).store : draft?.base
      return JSON.stringify({ format: 'ai-handbook-pending-v1', confirmed: base,
        pending: entries.map(({ order, changes }) => ({ order, changes })) }, null, 2) + '\n'
    } catch (e) { setError(message(e)); return null }
  }
  // Explicit user decision only; never automatically remove conflicting or
  // unsynced local edits. The settings UI asks the user to export a backup.
  function discardPending(onlyConflicts = false) {
    return runExclusive(async () => {
      const active = sessionRef.current
      if (!active) {
        const draft = recoveryRef.current
        if (onlyConflicts || !draft || !sameSaved(safeSavedConnection(), draft.saved)) return
        for (const entry of readQueue(window.localStorage, draft.scope)) window.localStorage.removeItem(entry.key)
        showRecovery(draft, readQueue(window.localStorage, draft.scope))
        setStatus('已按你的确认放弃待同步修改')
        return
      }
      await withSyncLock(active.connection, async () => {
        const c = active.connection
        if (!isCurrent(c)) return
        const entries = readQueue(window.localStorage, c)
        const snapshot = readConfirmed(window.localStorage, c) ?? active.snapshot
        if (onlyConflicts) acknowledge(window.localStorage, entries, planSync(snapshot.store, entries).conflicts)
        else for (const entry of entries) window.localStorage.removeItem(entry.key)
        showSnapshot(c, snapshot, true)
        setError(''); setVerified(false); retryRef.current = 0
        setStatus(onlyConflicts ? '已按你的确认保留云端冲突版本，其他待同步修改不受影响' : '已按你的确认放弃待同步修改，保留最后确认的云端记录')
      })
      scheduleSync(0)
    })
  }
  function importData(incoming: ProgressStore, policy: MergePolicy) {
    return runExclusive(async () => {
      let result: { added: number; merged: number; overwritten: number; skipped: number }
      const active = sessionRef.current
      if (active) {
        result = await withSyncLock(active.connection, async () => {
          if (readQueue(window.localStorage, active.connection).length)
            throw new Error('请先完成待同步修改或处理冲突，再导入备份')
          const merged = await importRecords(active.connection, active.view, incoming, policy)
          if (isCurrent(active.connection)) {
            persistConfirmed(window.localStorage, active.connection, merged.snapshot)
            showSnapshot(active.connection, merged.snapshot, true)
            setVerified(true)
          }
          return merged
        })
      } else {
        if (safeSavedConnection()) throw new Error('请先恢复个人仓库连接或切换到本地模式，再导入备份')
        const latest = loadLocal(window.localStorage)
        assertImportBaseline(latest, localState.store, incoming, policy)
        const merged = mergeStores(latest, incoming, policy)
        assertStoreSize(merged.store); persistLocal(window.localStorage, merged.store)
        setLocalState({ store: merged.store, error: '' }); result = merged
      }
      const parts: string[] = []
      if (result.added) parts.push('新增 ' + result.added + ' 项')
      if (result.merged) parts.push('补充合并 ' + result.merged + ' 项')
      if (result.overwritten) parts.push('覆盖 ' + result.overwritten + ' 项')
      if (result.skipped) parts.push('保留现有冲突 ' + result.skipped + ' 项')
      setStatus(parts.length ? '导入完成：' + parts.join('，') + '。' : '数据已全部一致，无需重复导入。')
    })
  }

  const syncLabel = !session ? (bootstrapping ? '连接中' : savedRepo ? '待连接' : '本地学习') :
    conflictCount ? '同步冲突' : syncing ? '同步中' : pendingCount ? '待同步' :
    error || !verified ? '待确认' : '已同步'
  return {
    store, localError: localState.error, connection: session?.connection ?? null, savedRepo,
    busy, editBlocked, syncing, status, error, pendingCount, conflictCount, syncLabel,
    update, updatePersonal, connect, disconnect, refresh, importData, discardPending, exportPending,
  }
}
export type LearningController = ReturnType<typeof useLearning>
