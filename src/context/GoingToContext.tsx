import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from './AuthContext'
import { useAuthPrompt } from './AuthPromptContext'
import {
  addGoingTo,
  fetchGoingTo,
  removeGoingTo,
  type CalendarSyncReason,
} from '../services/userApi'

// `past_event` is expected (we silently skip GCal for past events), so it is
// never written into syncErrors — UI would have nothing to do with it.
export type GoingToSyncError = Exclude<CalendarSyncReason, 'past_event'>

type GoingToContextValue = {
  going: ReadonlySet<string>
  isGoing: (id: string) => boolean
  toggle: (id: string) => boolean
  add: (id: string) => boolean
  remove: (id: string) => boolean
  count: number
  syncErrors: Readonly<Record<string, GoingToSyncError>>
  clearSyncError: (id: string) => void
}

const GoingToContext = createContext<GoingToContextValue | null>(null)

export function GoingToProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { promptSignIn } = useAuthPrompt()
  const [going, setGoing] = useState<Set<string>>(new Set())
  const [syncErrors, setSyncErrors] = useState<Record<string, GoingToSyncError>>({})

  useEffect(() => {
    if (!user) {
      setGoing(new Set())
      setSyncErrors({})
      return
    }

    let cancelled = false
    void fetchGoingTo()
      .then((ids) => { if (!cancelled) setGoing(new Set(ids)) })
    return () => { cancelled = true }
  }, [user])

  const requireAuth = useCallback((): boolean => {
    if (!user) {
      promptSignIn('main')
      return false
    }
    return true
  }, [user, promptSignIn])

  const setError = useCallback((id: string, reason: CalendarSyncReason | undefined) => {
    setSyncErrors((prev) => {
      const next = { ...prev }
      if (reason && reason !== 'past_event') {
        next[id] = reason
      } else {
        delete next[id]
      }
      return next
    })
  }, [])

  const clearSyncError = useCallback((id: string) => {
    setSyncErrors((prev) => {
      if (!(id in prev)) return prev
      const next = { ...prev }
      delete next[id]
      return next
    })
  }, [])

  // Persist an optimistic membership change. On a hard request failure
  // (network/HTTP error, not a calendar-sync reason) revert the change so the
  // UI never shows a state the server didn't accept.
  const persist = useCallback(
    (id: string, action: 'add' | 'remove') => {
      const call = action === 'add' ? addGoingTo : removeGoingTo
      void call(id)
        .then((sync) => setError(id, sync.ok ? undefined : sync.reason))
        .catch(() => {
          setGoing((prev) => {
            const next = new Set(prev)
            if (action === 'add') next.delete(id)
            else next.add(id)
            return next
          })
          setError(id, 'unknown')
        })
    },
    [setError],
  )

  const add = useCallback(
    (id: string) => {
      if (!requireAuth()) return false
      if (going.has(id)) return true

      setGoing((prev) => new Set(prev).add(id))
      persist(id, 'add')
      return true
    },
    [requireAuth, going, persist],
  )

  const remove = useCallback(
    (id: string) => {
      if (!requireAuth()) return false
      if (!going.has(id)) return true

      setGoing((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
      persist(id, 'remove')
      return true
    },
    [requireAuth, going, persist],
  )

  const toggle = useCallback(
    (id: string) => {
      if (!requireAuth()) return false
      return going.has(id) ? remove(id) : add(id)
    },
    [requireAuth, going, add, remove],
  )

  const value = useMemo<GoingToContextValue>(
    () => ({
      going,
      isGoing: (id) => going.has(id),
      toggle,
      add,
      remove,
      count: going.size,
      syncErrors,
      clearSyncError,
    }),
    [going, toggle, add, remove, syncErrors, clearSyncError],
  )

  return (
    <GoingToContext.Provider value={value}>
      {children}
    </GoingToContext.Provider>
  )
}

export function useGoingTo(): GoingToContextValue {
  const ctx = useContext(GoingToContext)
  if (!ctx) throw new Error('useGoingTo must be used within GoingToProvider')
  return ctx
}
