import { supabase } from './supabaseClient'
import api from '../api'

export type UserProfile = {
  id: string
  email: string
  username: string | null
  full_name: string | null
  phone_number: string | null
  avatar_url: string | null

  // preferences
  vibes: string[] | null
  search_radius: number | null
  price_range: string | null
  preferred_days: string[] | null
  email_notifs: boolean
  push_notifs: boolean
  sms_notifs: boolean

  // demographics
  date_of_birth: string | null
  pronouns: string | null
  gender: string | null
  neighborhood: string | null
  occupation: string | null
  interests: string[] | null

  // favorite events
  favorite_events: string[] | null

  // going to (calendar RSVPs)
  going_to_events: string[] | null
}

export type UserProfilePatch = Partial<
  Pick<
    UserProfile,
    | 'username'
    | 'full_name'
    | 'avatar_url'
    | 'phone_number'

    | 'date_of_birth'
    | 'pronouns'
    | 'gender'
    | 'neighborhood'
    | 'occupation'
    | 'interests'
    | 'vibes'
    | 'search_radius'
    | 'price_range'
    | 'preferred_days'
    | 'email_notifs'
    | 'push_notifs'
    | 'sms_notifs'
  >
>

export type UserPreferences = {
  vibes: string[]
  searchRadius: number | null
  priceRange: string
  preferredDays: string[]
  emailNotifs: boolean
  pushNotifs: boolean
  smsNotifs: boolean
}

function emptyProfileFor(userId: string, email: string): UserProfile {
  return {
    id: userId,
    email,
    username: null,
    full_name: null,
    avatar_url: null,
    phone_number: null,

    vibes: null,
    search_radius: null,
    price_range: null,
    preferred_days: null,
    email_notifs: true,
    push_notifs: true,
    sms_notifs: true,

    date_of_birth: null,
    pronouns: null,
    gender: null,
    neighborhood: null,
    occupation: null,
    interests: null,

    favorite_events: null,
    going_to_events: null,
  }
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg'
  const path = `${userId}/avatar.${ext}`
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, file, { upsert: true, contentType: file.type })
  if (error) throw error
  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  return data.publicUrl
}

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
    ;['tappedin:profile-overrides', PREFS_KEY, 'tappedin:favorites', ONBOARDING_KEY, JUST_REGISTERED_KEY].forEach(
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

export async function getProfile(
  userId: string,
  email: string,
): Promise<UserProfile> {
  try {
    const { data } = await api.get<UserProfile>(`/users/me`)

    if (data) {
      return {
        id: userId,
        email: data.email as string,
        username: (data.username as string) ?? null,
        full_name: (data.full_name as string) ?? null,
        avatar_url: (data.avatar_url as string) ?? null,
        phone_number: (data.phone_number as string) ?? null,

        vibes: Array.isArray(data.vibes) ? (data.vibes as string[]) : null,
        search_radius: data.search_radius ?? null,
        price_range: data.price_range ?? null,
        preferred_days: Array.isArray(data.preferred_days) ? (data.preferred_days as string[]) : null,
        email_notifs: data.email_notifs ?? true,
        push_notifs: data.push_notifs ?? true,
        sms_notifs: data.sms_notifs ?? true,

        date_of_birth: data.date_of_birth ?? null,
        pronouns: (data.pronouns as string) ?? null,
        gender: (data.gender as string) ?? null,
        neighborhood: (data.neighborhood as string) ?? null,
        occupation: (data.occupation as string) ?? null,
        interests: Array.isArray(data.interests)
          ? (data.interests as string[]).filter((i): i is string => Boolean(i))
          : null,

        favorite_events: Array.isArray(data.favorite_events) ? (data.favorite_events as string[]) : null,
        going_to_events: Array.isArray(data.going_to_events) ? (data.going_to_events as string[]) : null,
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
  try {
    await api.patch('/users/me', patch)
  } catch (err: unknown) {
    // 405 = backend doesn't have PATCH /users/me yet; swallow so local state still updates
    const status = (err as { response?: { status?: number } })?.response?.status
    if (status !== 405) throw err
  }
  if (patch.username !== undefined) {
    await supabase.auth.updateUser({ data: { username: patch.username } })
  }
  return patch
}

export const emptyPreferences: UserPreferences = {
  vibes: [],
  searchRadius: null,
  priceRange: '',
  preferredDays: [],
  emailNotifs: true,
  pushNotifs: true,
  smsNotifs: true,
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

// fetch current user's favorited event IDs from backend
export async function fetchFavorites(): Promise<string[]> {
  const { data } = await api.get<{ favorite_events: string[] }>('/users/me/favorites')
  return data?.favorite_events ?? []
}

// add an event ID to the current user's favorites in the backend
export async function saveFavorite(eventId: string): Promise<void> {
  await api.post('/users/me/favorites', null, { params: { event_id: eventId } })
}

// remove an event ID from the current user's favorites in the backend
export async function unsaveFavorite(eventId: string): Promise<void> {
  await api.delete(`/users/me/favorites/${eventId}`)
}

// ─── Going To ─────────────────────────────────────────────────────────────────

export async function fetchGoingTo(): Promise<string[]> {
  const { data: { session } } = await supabase.auth.getSession()
  const uid = session?.user?.id
  if (!uid) return []
  const { data } = await supabase
    .from('users')
    .select('going_to_events')
    .eq('id', uid)
    .single()
  return (data?.going_to_events ?? []) as string[]
}

export async function addGoingTo(eventId: string): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession()
  const uid = session?.user?.id
  if (!uid) return
  const current = await fetchGoingTo()
  if (current.includes(eventId)) return
  await supabase
    .from('users')
    .update({ going_to_events: [...current, eventId] })
    .eq('id', uid)
}

export async function removeGoingTo(eventId: string): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession()
  const uid = session?.user?.id
  if (!uid) return
  const current = await fetchGoingTo()
  await supabase
    .from('users')
    .update({ going_to_events: current.filter((id) => id !== eventId) })
    .eq('id', uid)
}
