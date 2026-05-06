import api from '../api'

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
    | 'date_of_birth'
    | 'pronouns'
    | 'gender'
    | 'neighborhood'
    | 'occupation'
    | 'interests'
  >
>

const LOCAL_PROFILE_KEY = 'tappedin:profile-overrides'

function readOverrides(): UserProfilePatch {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILE_KEY)
    return raw ? (JSON.parse(raw) as UserProfilePatch) : {}
  } catch {
    return {}
  }
}

function writeOverrides(patch: UserProfilePatch) {
  if (typeof window === 'undefined') return
  try {
    const merged = { ...readOverrides(), ...patch }
    window.localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(merged))
  } catch {
    // ignore
  }
}

function emptyProfileFor(userId: string, email: string): UserProfile {
  return {
    id: userId,
    email,
    username: email.split('@')[0] ?? null,
    date_of_birth: null,
    pronouns: null,
    gender: null,
    neighborhood: null,
    occupation: null,
    interests: null,
  }
}

function applyOverrides(base: UserProfile): UserProfile {
  const overrides = readOverrides()
  return { ...base, ...overrides }
}

export async function getProfile(
  userId: string,
  email: string,
): Promise<UserProfile> {
  try {
    const { data } = await api.get<UserProfile>('/users/me')
    if (data && typeof data === 'object' && 'id' in data) {
      return applyOverrides(data)
    }
  } catch {
    // fall through to local
  }
  return applyOverrides(emptyProfileFor(userId, email))
}

export async function updateProfile(
  patch: UserProfilePatch,
): Promise<UserProfilePatch> {
  writeOverrides(patch)
  try {
    await api.patch('/users/me', patch)
  } catch {
    // backend not ready — overrides persist locally
  }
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
