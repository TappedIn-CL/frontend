import api from '../api'
import { supabase } from './supabaseClient'

export type UserProfile = {
  id: string
  email: string
  username: string | null
  date_of_birth: string | null
  pronouns: string | null
  gender: string | null
  neighborhood: string | null
  occupation: string | null
  interests: string[] | null
}

export type UserProfilePatch = Partial<
  Pick<
    UserProfile,
    | 'username'
    | 'date_of_birth'
    | 'pronouns'
    | 'gender'
    | 'neighborhood'
    | 'occupation'
    | 'interests'
  >
>

const ONBOARDING_KEY = 'tappedin:onboarding-complete'
const JUST_REGISTERED_KEY = 'tappedin:just-registered'

export function isOnboardingComplete(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(ONBOARDING_KEY) === 'true'
  } catch {
    return false
  }
}

export function markOnboardingComplete(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ONBOARDING_KEY, 'true')
  } catch {
    // ignore
  }
}

export function clearAllLocalData(): void {
  if (typeof window === 'undefined') return
  try {
    ;['tappedin:profile-overrides', PREFS_KEY, FAVORITES_KEY, ONBOARDING_KEY, JUST_REGISTERED_KEY].forEach(
      k => window.localStorage.removeItem(k),
    )
  } catch {
    // ignore
  }
}

export function setJustRegistered(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(JUST_REGISTERED_KEY, 'true')
  } catch {
    // ignore
  }
}

export function isJustRegistered(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(JUST_REGISTERED_KEY) === 'true'
  } catch {
    return false
  }
}

export function clearJustRegistered(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(JUST_REGISTERED_KEY)
  } catch {
    // ignore
  }
}

function emptyProfileFor(userId: string, email: string): UserProfile {
  return {
    id: userId,
    email,
    username: null,
    date_of_birth: null,
    pronouns: null,
    gender: null,
    neighborhood: null,
    occupation: null,
    interests: null,
  }
}

export async function getProfile(
  userId: string,
  email: string,
): Promise<UserProfile> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()
    if (!error && data) {
      return {
        id: userId,
        email,
        username: (data.username as string) ?? null,
        date_of_birth: (data.date_of_birth as string) ?? null,
        pronouns: (data.pronouns as string) ?? null,
        gender: (data.gender as string) ?? null,
        neighborhood: (data.neighborhood as string) ?? null,
        occupation: (data.occupation as string) ?? null,
        interests: Array.isArray(data.interests) ? (data.interests as string[]) : null,
      }
    }
  } catch {
    // fall through
  }
  return emptyProfileFor(userId, email)
}

export async function updateProfile(
  patch: UserProfilePatch,
): Promise<UserProfilePatch> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')
  const { error } = await supabase
    .from('users')
    .upsert({ id: user.id, email: user.email, ...patch })
  if (error) throw error
  return patch
}

export type UserPreferences = {
  vibes: string[]
  radiusMiles: number | null
  priceRange: string
  daysOfWeek: string[]
  notifications: { email: boolean; push: boolean; sms: boolean }
}

export const emptyPreferences: UserPreferences = {
  vibes: [],
  radiusMiles: null,
  priceRange: '',
  daysOfWeek: [],
  notifications: { email: false, push: false, sms: false },
}

const PREFS_KEY = 'tappedin:preferences'

export function readPreferencesLocal(): UserPreferences {
  if (typeof window === 'undefined') return { ...emptyPreferences }
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (!raw) return { ...emptyPreferences }
    const parsed = JSON.parse(raw)
    return { ...emptyPreferences, ...parsed }
  } catch {
    return { ...emptyPreferences }
  }
}

export function writePreferencesLocal(prefs: UserPreferences) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // ignore
  }
}

const FAVORITES_KEY = 'tappedin:favorites'

export function readFavoritesLocal(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function writeFavoritesLocal(ids: Iterable<string>) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([...ids]))
  } catch {
    // ignore
  }
}

export async function fetchFavorites(): Promise<string[] | null> {
  try {
    const { data } = await api.get<{ event_ids?: string[] } | string[]>(
      '/users/me/favorites',
    )
    if (Array.isArray(data)) return data.map(String)
    if (data && Array.isArray(data.event_ids)) return data.event_ids.map(String)
    return []
  } catch {
    return null
  }
}

export async function saveFavorite(eventId: string): Promise<void> {
  try {
    await api.post('/users/me/favorites', { event_id: eventId })
  } catch {
    // backend not ready
  }
}

export async function unsaveFavorite(eventId: string): Promise<void> {
  try {
    await api.delete(`/users/me/favorites/${encodeURIComponent(eventId)}`)
  } catch {
    // backend not ready
  }
}
