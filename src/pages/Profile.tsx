import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart, LogOut, X } from 'lucide-react'
import EventCard from '../components/EventCard'
import { mockEvents } from '../data/mockEvents'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { textStyles } from '../styles/tokens'
import type {
  UserPreferences,
  UserProfile,
  UserProfilePatch,
} from '../services/userApi'
import {
  readPreferencesLocal,
  writePreferencesLocal,
} from '../services/userApi'

type MainTab = 'favorites' | 'settings'
type SettingsSubTab = 'preferences' | 'demographics' | 'account'

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
const PRICE_RANGES = ['$', '$ – $$', '$$ – $$$', '$$$+'] as const

const LA_NEIGHBORHOODS = [
  'Arts District',
  'Atwater Village',
  'Bel Air',
  'Beverly Hills',
  'Boyle Heights',
  'Brentwood',
  'Burbank',
  'Calabasas',
  'Century City',
  'Chinatown',
  'Compton',
  'Culver City',
  'DTLA',
  'Eagle Rock',
  'Echo Park',
  'El Segundo',
  'Encino',
  'Fairfax',
  'Glendale',
  'Hancock Park',
  'Hermosa Beach',
  'Highland Park',
  'Hollywood',
  'Inglewood',
  'Koreatown',
  'Larchmont',
  'Leimert Park',
  'Long Beach',
  'Los Feliz',
  'Malibu',
  'Manhattan Beach',
  'Mar Vista',
  'Marina del Rey',
  'Melrose',
  'Mid-City',
  'Mid-Wilshire',
  'Miracle Mile',
  'North Hollywood',
  'Northridge',
  'Pacific Palisades',
  'Palms',
  'Pasadena',
  'Playa Vista',
  'Redondo Beach',
  'Rosemead',
  'San Fernando',
  'San Pedro',
  'Santa Monica',
  'Sawtelle',
  'Sherman Oaks',
  'Silver Lake',
  'South Bay',
  'South Pasadena',
  'Studio City',
  'Tarzana',
  'Toluca Lake',
  'Torrance',
  'USC / University Park',
  'Venice',
  'West Adams',
  'West Hollywood',
  'West LA',
  'Westchester',
  'Westwood',
  'Woodland Hills',
] as const

const ATTENDED_COUNT = 0

function Profile() {
  const [tab, setTab] = useState<MainTab>('favorites')
  const [subTab, setSubTab] = useState<SettingsSubTab>('preferences')
  const navigate = useNavigate()
  const { user, profile, isProfileLoading, patchProfile, signOut } = useAuth()
  const { favorites, toggle, isFavorite } = useFavorites()

  const userEmail = user?.email ?? 'Guest'
  const username = profile?.username ?? user?.email?.split('@')[0] ?? 'Username'
  const avatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userEmail)}`

  const favoriteEvents = mockEvents.filter((event) =>
    favorites.has(String(event.id)),
  )

  const handleSignOut = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-[1283px] px-15 py-10">
        <div className="flex items-start justify-between">
          <ProfileHero
            username={username}
            avatar={avatar}
            favoritesCount={favorites.size}
            attendedCount={ATTENDED_COUNT}
          />
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-2 cursor-pointer rounded-[70px] border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 hover:text-black"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>

        <MainTabs tab={tab} setTab={setTab} />

        <div className="mt-10">
          {tab === 'favorites' ? (
            <FavoritesGrid
              events={favoriteEvents}
              isFavorite={isFavorite}
              onToggle={toggle}
            />
          ) : (
            <SettingsView
              subTab={subTab}
              setSubTab={setSubTab}
              userEmail={userEmail}
              onSignOut={handleSignOut}
              profile={profile}
              isProfileLoading={isProfileLoading}
              onPatchProfile={patchProfile}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function ProfileHero({
  username,
  avatar,
  favoritesCount,
  attendedCount,
}: {
  username: string
  avatar: string
  favoritesCount: number
  attendedCount: number
}) {
  return (
    <div className="flex items-center gap-10">
      <img
        src={avatar}
        alt={username}
        className="h-[125px] w-[125px] shrink-0 rounded-full border border-stone-200 bg-stone-100 object-cover"
      />
      <div className="flex flex-col gap-3">
        <h1 className="font-bold text-[36.48px] leading-tight text-black font-sans">
          {username}
        </h1>
        <div className="flex items-center gap-12 font-medium text-[25.84px] leading-normal text-black font-sans">
          <span>{favoritesCount} favorites</span>
          <span>{attendedCount} attended</span>
        </div>
      </div>
    </div>
  )
}

function MainTabs({
  tab,
  setTab,
}: {
  tab: MainTab
  setTab: (t: MainTab) => void
}) {
  return (
    <div className="mt-10 border-b border-stone-300">
      <div className="flex items-center gap-9">
        <TabButton
          active={tab === 'favorites'}
          onClick={() => setTab('favorites')}
          label="Favorited Events"
        />
        <TabButton
          active={tab === 'settings'}
          onClick={() => setTab('settings')}
          label="Settings"
        />
      </div>
    </div>
  )
}

function TabButton({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative cursor-pointer pb-3 font-medium text-[13.68px] leading-tight transition ${
        active ? 'text-black' : 'text-stone-700 hover:text-black'
      }`}
    >
      <span
        className={
          active
            ? 'inline-flex items-center justify-center rounded-[19px] bg-white px-3 py-1.5 shadow-[0_3px_2px_rgba(0,0,0,0.18)]'
            : ''
        }
      >
        {label}
      </span>
    </button>
  )
}

function FavoritesGrid({
  events,
  isFavorite,
  onToggle,
}: {
  events: typeof mockEvents
  isFavorite: (id: string) => boolean
  onToggle: (id: string) => void
}) {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-stone-100">
          <Heart className="h-7 w-7 text-stone-700" strokeWidth={1.75} />
        </div>
        <div>
          <p className={textStyles.sectionHeading}>No favorites yet</p>
          <p className="mt-2 text-[15px] text-stone-700 font-sans">
            Tap the heart on any event to save it here.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,324px)] justify-start gap-x-6 gap-y-6">
      {events.map((event) => {
        const id = String(event.id)
        return (
          <EventCard
            key={event.id}
            imageUrl={event.images?.[0]}
            name={event.title}
            recommendationScore={4.7}
            time="6:00-9:00 PM"
            date="04/22/2026"
            address={event.location}
            liked={isFavorite(id)}
            onLikeToggle={() => onToggle(id)}
          />
        )
      })}
    </div>
  )
}

function SettingsView({
  subTab,
  setSubTab,
  userEmail,
  onSignOut,
  profile,
  isProfileLoading,
  onPatchProfile,
}: {
  subTab: SettingsSubTab
  setSubTab: (t: SettingsSubTab) => void
  userEmail: string
  onSignOut: () => void
  profile: UserProfile | null
  isProfileLoading: boolean
  onPatchProfile: (patch: UserProfilePatch) => Promise<void>
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-stone-100 p-1.5">
        <SubTabButton
          active={subTab === 'preferences'}
          onClick={() => setSubTab('preferences')}
          label="Preferences"
        />
        <SubTabButton
          active={subTab === 'demographics'}
          onClick={() => setSubTab('demographics')}
          label="Demographics"
        />
        <SubTabButton
          active={subTab === 'account'}
          onClick={() => setSubTab('account')}
          label="Account"
        />
      </div>

      <div>
        {subTab === 'preferences' && (
          <PreferencesPanel
            profile={profile}
            onPatchProfile={onPatchProfile}
          />
        )}
        {subTab === 'demographics' && (
          <DemographicsPanel
            profile={profile}
            isLoading={isProfileLoading}
            onPatch={onPatchProfile}
          />
        )}
        {subTab === 'account' && (
          <AccountPanel userEmail={userEmail} onSignOut={onSignOut} profile={profile} />
        )}
      </div>
    </div>
  )
}

function SubTabButton({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition ${
        active
          ? 'bg-black text-white shadow-[0_4px_10px_rgba(0,0,0,0.18)]'
          : 'text-stone-700 hover:bg-white hover:text-black'
      }`}
    >
      {label}
    </button>
  )
}

function PreferencesPanel({
  profile,
  onPatchProfile,
}: {
  profile: UserProfile | null
  onPatchProfile: (patch: UserProfilePatch) => Promise<void>
}) {
  const [prefs, setPrefs] = useState<UserPreferences>(() =>
    readPreferencesLocal(),
  )
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!profile) return
    const serverVibes = profile.interests ?? []
    setPrefs((prev) => {
      if (prev.vibes.length === 0 && serverVibes.length > 0) {
        const merged = { ...prev, vibes: serverVibes }
        writePreferencesLocal(merged)
        return merged
      }
      return prev
    })
  }, [profile])

  const handleSave = async (next: UserPreferences) => {
    setPrefs(next)
    writePreferencesLocal(next)
    if ((profile?.interests ?? []).join('|') !== next.vibes.join('|')) {
      await onPatchProfile({ interests: next.vibes.length ? next.vibes : null })
    }
    setEditing(false)
  }

  if (editing) {
    return (
      <PreferencesForm
        prefs={prefs}
        onCancel={() => setEditing(false)}
        onSave={handleSave}
      />
    )
  }

  const notifLabel = (on: boolean) => (on ? 'On' : 'Off')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className={textStyles.sectionHeading}>Preferences</h2>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="cursor-pointer rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-black hover:bg-stone-50"
        >
          Edit
        </button>
      </div>

      <Row label="Vibes">
        {prefs.vibes.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {prefs.vibes.map((v) => (
              <span
                key={v}
                className="rounded-full bg-black px-3 py-1 text-xs text-white"
              >
                {v}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-sm text-stone-700">—</span>
        )}
      </Row>

      <Row label="Search radius">
        <span className="text-sm text-black">
          {prefs.radiusMiles !== null ? `${prefs.radiusMiles} miles` : '—'}
        </span>
      </Row>

      <Row label="Price range">
        <span className="text-sm text-black">{prefs.priceRange || '—'}</span>
      </Row>

      <Row label="Preferred days">
        {prefs.daysOfWeek.length > 0 ? (
          <div className="flex gap-2">
            {prefs.daysOfWeek.map((d) => (
              <span
                key={d}
                className="rounded-md bg-stone-100 px-2 py-1 text-xs text-black"
              >
                {d}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-sm text-stone-700">—</span>
        )}
      </Row>

      <Row label="Notifications">
        <ul className="space-y-1 text-sm text-black">
          <li>Email: {notifLabel(prefs.notifications.email)}</li>
          <li>Push: {notifLabel(prefs.notifications.push)}</li>
          <li>SMS: {notifLabel(prefs.notifications.sms)}</li>
        </ul>
      </Row>
    </div>
  )
}

function PreferencesForm({
  prefs,
  onCancel,
  onSave,
}: {
  prefs: UserPreferences
  onCancel: () => void
  onSave: (next: UserPreferences) => Promise<void>
}) {
  const [vibes, setVibes] = useState<string[]>(prefs.vibes)
  const [vibeDraft, setVibeDraft] = useState('')
  const [radius, setRadius] = useState<string>(
    prefs.radiusMiles !== null ? String(prefs.radiusMiles) : '',
  )
  const [priceRange, setPriceRange] = useState(prefs.priceRange)
  const [days, setDays] = useState<string[]>(prefs.daysOfWeek)
  const [notifications, setNotifications] = useState(prefs.notifications)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addVibe = (raw: string) => {
    const t = raw.trim()
    if (!t) return
    if (vibes.some((v) => v.toLowerCase() === t.toLowerCase())) return
    setVibes((prev) => [...prev, t])
    setVibeDraft('')
  }

  const removeVibe = (target: string) =>
    setVibes((prev) => prev.filter((v) => v !== target))

  const handleVibeKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addVibe(vibeDraft)
    } else if (e.key === 'Backspace' && vibeDraft === '' && vibes.length) {
      setVibes((prev) => prev.slice(0, -1))
    }
  }

  const toggleDay = (d: string) =>
    setDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
    )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    const pending = vibeDraft.trim()
    const finalVibes = pending
      ? vibes.some((v) => v.toLowerCase() === pending.toLowerCase())
        ? vibes
        : [...vibes, pending]
      : vibes
    const radiusNum = radius.trim() === '' ? null : Number(radius)
    if (radiusNum !== null && (Number.isNaN(radiusNum) || radiusNum < 0)) {
      setError('Search radius must be a non-negative number.')
      return
    }
    const next: UserPreferences = {
      vibes: finalVibes,
      radiusMiles: radiusNum,
      priceRange: priceRange.trim(),
      daysOfWeek: days,
      notifications,
    }
    setSubmitting(true)
    try {
      await onSave(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className={textStyles.sectionHeading}>Edit preferences</h2>
      </div>

      <Row label="Vibes">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {vibes.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => removeVibe(v)}
                className="group inline-flex items-center gap-1 rounded-full bg-black px-3 py-1 text-xs text-white hover:bg-stone-800"
                aria-label={`Remove ${v}`}
              >
                <span>{v}</span>
                <X className="h-3 w-3" />
              </button>
            ))}
            {vibes.length === 0 && (
              <span className="text-xs text-stone-700">
                Add a vibe below
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={vibeDraft}
              onChange={(e) => setVibeDraft(e.target.value)}
              onKeyDown={handleVibeKey}
              placeholder="Type and press Enter…"
              className="flex-1 rounded-md border border-stone-200 px-3 py-1.5 text-sm text-black focus:border-black focus:outline-none"
            />
            <button
              type="button"
              onClick={() => addVibe(vibeDraft)}
              className="cursor-pointer rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-black hover:bg-stone-50"
            >
              Add
            </button>
          </div>
        </div>
      </Row>

      <Row label="Search radius">
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            placeholder="e.g. 15"
            className="w-32 rounded-md border border-stone-200 px-3 py-1.5 text-sm text-black focus:border-black focus:outline-none"
          />
          <span className="text-sm text-stone-700">miles</span>
        </div>
      </Row>

      <Row label="Price range">
        <select
          value={priceRange}
          onChange={(e) => setPriceRange(e.target.value)}
          className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-sm text-black focus:border-black focus:outline-none"
        >
          <option value="">Select…</option>
          {PRICE_RANGES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </Row>

      <Row label="Preferred days">
        <div className="flex flex-wrap gap-2">
          {DAYS_OF_WEEK.map((d) => {
            const active = days.includes(d)
            return (
              <button
                key={d}
                type="button"
                onClick={() => toggleDay(d)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-black text-white'
                    : 'bg-stone-100 text-black hover:bg-stone-200'
                }`}
              >
                {d}
              </button>
            )
          })}
        </div>
      </Row>

      <Row label="Notifications">
        <div className="flex flex-col gap-2 text-sm text-black">
          {(['email', 'push', 'sms'] as const).map((key) => (
            <label key={key} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={notifications[key]}
                onChange={(e) =>
                  setNotifications((prev) => ({
                    ...prev,
                    [key]: e.target.checked,
                  }))
                }
              />
              <span className="capitalize">{key}</span>
            </label>
          ))}
        </div>
      </Row>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="cursor-pointer rounded-[70px] border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-stone-100 disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="cursor-pointer rounded-[70px] bg-black px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}

function computeAge(dob: string | null): number | null {
  if (!dob) return null
  const birth = new Date(dob)
  if (Number.isNaN(birth.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  const m = now.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1
  return age >= 0 ? age : null
}

function DemographicsPanel({
  profile,
  isLoading,
  onPatch,
}: {
  profile: UserProfile | null
  isLoading: boolean
  onPatch: (patch: UserProfilePatch) => Promise<void>
}) {
  const [editing, setEditing] = useState(false)

  if (isLoading && !profile) {
    return (
      <div className="py-10 text-center text-sm text-stone-700">
        Loading demographics…
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="py-10 text-center text-sm text-stone-700">
        Sign in to view your demographics.
      </div>
    )
  }

  if (editing) {
    return (
      <DemographicsForm
        profile={profile}
        onCancel={() => setEditing(false)}
        onSave={async (patch) => {
          await onPatch(patch)
          setEditing(false)
        }}
      />
    )
  }

  const age = computeAge(profile.date_of_birth)
  const rows: Array<[string, string]> = [
    ['Age', age !== null ? String(age) : '—'],
    ['Date of birth', profile.date_of_birth ?? '—'],
    ['Pronouns', profile.pronouns ?? '—'],
    ['Neighborhood', profile.neighborhood ?? '—'],
    ['Occupation', profile.occupation ?? '—'],
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className={textStyles.sectionHeading}>Demographics</h2>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="cursor-pointer rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-black hover:bg-stone-50"
        >
          Edit
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone-200 divide-y divide-stone-200">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between px-5 py-3 text-sm"
          >
            <span className="text-stone-700">{label}</span>
            <span className="font-medium text-black">{value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function DemographicsForm({
  profile,
  onCancel,
  onSave,
}: {
  profile: UserProfile
  onCancel: () => void
  onSave: (patch: UserProfilePatch) => Promise<void>
}) {
  const [dob, setDob] = useState(profile.date_of_birth ?? '')
  const [pronouns, setPronouns] = useState(profile.pronouns ?? '')
  const [neighborhood, setNeighborhood] = useState(profile.neighborhood ?? '')
  const [occupation, setOccupation] = useState(profile.occupation ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setDob(profile.date_of_birth ?? '')
    setPronouns(profile.pronouns ?? '')
    setNeighborhood(profile.neighborhood ?? '')
    setOccupation(profile.occupation ?? '')
  }, [profile])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    const patch: UserProfilePatch = {
      date_of_birth: dob || null,
      pronouns: pronouns.trim() || null,
      neighborhood: neighborhood.trim() || null,
      occupation: occupation.trim() || null,
    }

    setSubmitting(true)
    try {
      await onSave(patch)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className={textStyles.sectionHeading}>Edit demographics</h2>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone-200 divide-y divide-stone-200">
        <FieldRow label="Date of birth">
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="w-full rounded-md border border-stone-200 px-3 py-1.5 text-sm text-black focus:border-black focus:outline-none"
          />
        </FieldRow>
        <FieldRow label="Pronouns">
          <input
            type="text"
            value={pronouns}
            onChange={(e) => setPronouns(e.target.value)}
            placeholder="e.g. she/her"
            className="w-full rounded-md border border-stone-200 px-3 py-1.5 text-sm text-black focus:border-black focus:outline-none"
          />
        </FieldRow>
        <FieldRow label="Neighborhood">
          <NeighborhoodCombobox
            value={neighborhood}
            onChange={setNeighborhood}
            options={LA_NEIGHBORHOODS}
          />
        </FieldRow>
        <FieldRow label="Occupation">
          <input
            type="text"
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            placeholder="e.g. Software Engineer"
            className="w-full rounded-md border border-stone-200 px-3 py-1.5 text-sm text-black focus:border-black focus:outline-none"
          />
        </FieldRow>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="cursor-pointer rounded-[70px] border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-stone-100 disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="cursor-pointer rounded-[70px] bg-black px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}

function FieldRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2 px-5 py-3 text-sm sm:flex-row sm:items-center sm:gap-6">
      <div className="w-40 shrink-0 text-stone-700">{label}</div>
      <div className="flex-1">{children}</div>
    </div>
  )
}

function AccountPanel({
  userEmail,
  onSignOut,
  profile,
}: {
  userEmail: string
  onSignOut: () => void
  profile: UserProfile | null
}) {
  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-2xl border border-stone-200 divide-y divide-stone-200 bg-white">
        <SettingRow label="Email" value={profile?.email ?? userEmail} actionLabel="Change" />
        <SettingRow
          label="Username"
          value={profile?.username ?? '—'}
          actionLabel="Change"
        />
        <SettingRow
          label="Legal name"
          value="—"
          actionLabel="Edit"
        />
        <SettingRow
          label="Phone number"
          value="—"
          actionLabel="Edit"
        />
        <SettingRow label="Password" value="••••••••" actionLabel="Change" />
        <SettingRow
          label="Color mode"
          value="System"
          actionLabel="Change"
        />
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onSignOut}
          className="cursor-pointer rounded-[70px] border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-stone-100"
        >
          Sign out
        </button>
      </div>
    </div>
  )
}

function SettingRow({
  label,
  value,
  actionLabel,
}: {
  label: string
  value: string
  actionLabel: string
}) {
  return (
    <div className="flex items-center justify-between px-5 py-4 text-sm">
      <div>
        <div className="text-stone-700">{label}</div>
        <div className="font-medium text-black">{value}</div>
      </div>
      <button
        type="button"
        className="cursor-pointer rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-black hover:bg-stone-50"
      >
        {actionLabel}
      </button>
    </div>
  )
}

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-8">
      <div className="w-40 text-sm text-stone-700">{label}</div>
      <div className="flex-1">{children}</div>
    </div>
  )
}

function NeighborhoodCombobox({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (v: string) => void
  options: readonly string[]
}) {
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase()
    if (!q) return options.slice(0, 10)
    const starts = options.filter((o) => o.toLowerCase().startsWith(q))
    const contains = options.filter(
      (o) => !o.toLowerCase().startsWith(q) && o.toLowerCase().includes(q),
    )
    return [...starts, ...contains].slice(0, 10)
  }, [value, options])

  useEffect(() => {
    setHighlight(0)
  }, [value])

  useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  useEffect(() => {
    if (!open) return
    const item = listRef.current?.children[highlight] as
      | HTMLElement
      | undefined
    item?.scrollIntoView({ block: 'nearest' })
  }, [highlight, open])

  const select = (next: string) => {
    onChange(next)
    setOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setHighlight((h) => Math.min(h + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    } else if (e.key === 'Enter') {
      if (open && filtered[highlight]) {
        e.preventDefault()
        select(filtered[highlight])
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder="e.g. Koreatown"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        className="w-full rounded-md border border-stone-200 px-3 py-1.5 text-sm text-black focus:border-black focus:outline-none"
      />
      {open && filtered.length > 0 && (
        <ul
          ref={listRef}
          role="listbox"
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
        >
          {filtered.map((option, idx) => {
            const active = idx === highlight
            return (
              <li
                key={option}
                role="option"
                aria-selected={active}
                onMouseDown={(e) => {
                  e.preventDefault()
                  select(option)
                }}
                onMouseEnter={() => setHighlight(idx)}
                className={`cursor-pointer rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? 'bg-stone-100 text-black'
                    : 'text-black hover:bg-stone-50'
                }`}
              >
                {option}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default Profile
