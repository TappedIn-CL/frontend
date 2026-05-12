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
import { fetchFavoritesFromDB, saveFavoritesToDB } from '../services/userApi'

type FavoritesContextValue = {
  favorites: ReadonlySet<string>
  isFavorite: (id: string) => boolean
  toggle: (id: string) => boolean
  add: (id: string) => boolean
  remove: (id: string) => boolean
  count: number
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null)

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { promptSignIn } = useAuthPrompt()
  const [favorites, setFavorites] = useState<Set<string>>(new Set())

  // Load from Supabase when user logs in
  useEffect(() => {
    if (!user) {
      setFavorites(new Set())
      return
    }
    let cancelled = false
    void fetchFavoritesFromDB(user.id).then((ids) => {
      if (cancelled) return
      setFavorites(new Set(ids))
    })
    return () => { cancelled = true }
  }, [user])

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
      if (favorites.has(id)) return true
      const next = new Set(favorites)
      next.add(id)
      setFavorites(next)
      if (user) void saveFavoritesToDB(user.id, [...next])
      return true
    },
    [requireAuth, favorites, user],
  )

  const remove = useCallback(
    (id: string) => {
      if (!requireAuth()) return false
      if (!favorites.has(id)) return true
      const next = new Set(favorites)
      next.delete(id)
      setFavorites(next)
      if (user) void saveFavoritesToDB(user.id, [...next])
      return true
    },
    [requireAuth, favorites, user],
  )

  const toggle = useCallback(
    (id: string) => {
      if (!requireAuth()) return false
      const next = new Set(favorites)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      setFavorites(next)
      if (user) void saveFavoritesToDB(user.id, [...next])
      return true
    },
    [requireAuth, favorites, user],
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
  if (!ctx) throw new Error('useFavorites must be used within FavoritesProvider')
  return ctx
}
