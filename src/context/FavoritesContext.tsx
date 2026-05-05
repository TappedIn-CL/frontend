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
  fetchFavorites,
  readFavoritesLocal,
  saveFavorite,
  unsaveFavorite,
  writeFavoritesLocal,
} from '../services/userApi'

type FavoritesContextValue = {
  favorites: ReadonlySet<string>
  isFavorite: (id: string) => boolean
  /** Returns true if the toggle was applied; false if the user must sign in first. */
  toggle: (id: string) => boolean
  add: (id: string) => boolean
  remove: (id: string) => boolean
  count: number
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null)

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { promptSignIn } = useAuthPrompt()
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (!user) {
      setFavorites(new Set())
      return
    }

    setFavorites(new Set(readFavoritesLocal()))

    let cancelled = false
    void fetchFavorites().then((server) => {
      if (cancelled || server === null) return
      setFavorites(new Set(server))
    })
    return () => {
      cancelled = true
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    writeFavoritesLocal(favorites)
  }, [favorites, user])

  const requireAuth = useCallback((): boolean => {
    if (!user) {
      promptSignIn('main')
      return false
    }
    return true
  }, [user, promptSignIn])

  const add = useCallback(
    (id: string) => {
      if (!requireAuth()) return false
      setFavorites((prev) => {
        if (prev.has(id)) return prev
        const next = new Set(prev)
        next.add(id)
        return next
      })
      void saveFavorite(id)
      return true
    },
    [requireAuth],
  )

  const remove = useCallback(
    (id: string) => {
      if (!requireAuth()) return false
      setFavorites((prev) => {
        if (!prev.has(id)) return prev
        const next = new Set(prev)
        next.delete(id)
        return next
      })
      void unsaveFavorite(id)
      return true
    },
    [requireAuth],
  )

  const toggle = useCallback(
    (id: string) => {
      if (!requireAuth()) return false
      const isCurrentlyFav = favorites.has(id)
      setFavorites((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      })
      if (isCurrentlyFav) void unsaveFavorite(id)
      else void saveFavorite(id)
      return true
    },
    [requireAuth, favorites],
  )

  const value = useMemo<FavoritesContextValue>(
    () => ({
      favorites,
      isFavorite: (id) => favorites.has(id),
      toggle,
      add,
      remove,
      count: favorites.size,
    }),
    [favorites, toggle, add, remove],
  )

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  )
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext)
  if (!ctx) {
    throw new Error('useFavorites must be used within FavoritesProvider')
  }
  return ctx
}
