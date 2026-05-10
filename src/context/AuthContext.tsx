import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../services/supabaseClient'
import {
  getProfile,
  updateProfile,
  clearJustRegistered,
  type UserProfile,
  type UserProfilePatch,
} from '../services/userApi'

type AuthContextValue = {
  session: Session | null
  user: User | null
  isLoading: boolean
  /** JWT access token for the current session (use for `Authorization: Bearer`). */
  accessToken: string | null
  profile: UserProfile | null
  isProfileLoading: boolean
  refreshProfile: () => Promise<void>
  patchProfile: (patch: UserProfilePatch) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isProfileLoading, setIsProfileLoading] = useState(false)

  useEffect(() => {
    let cancelled = false

    supabase.auth.getSession().then(({ data: { session: next } }) => {
      if (cancelled) return
      setSession(next)
      setUser(next?.user ?? null)
      setIsLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setUser(next?.user ?? null)
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null)
      return
    }
    setIsProfileLoading(true)
    try {
      const next = await getProfile(user.id, user.email ?? '')
      setProfile(next)
    } finally {
      setIsProfileLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!user) {
      setProfile(null)
      return
    }
    void refreshProfile()
  }, [user, refreshProfile])

  const patchProfile = useCallback(
    async (patch: UserProfilePatch) => {
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev))
      await updateProfile(patch)
    },
    [],
  )

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfile(null)
    clearJustRegistered()
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      isLoading,
      accessToken: session?.access_token ?? null,
      profile,
      isProfileLoading,
      refreshProfile,
      patchProfile,
      signOut,
    }),
    [session, user, isLoading, profile, isProfileLoading, refreshProfile, patchProfile, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
