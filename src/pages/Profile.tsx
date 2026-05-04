import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart, X } from 'lucide-react'
import EventCard from '../components/EventCard'
import { mockEvents } from '../data/mockEvents'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { textStyles } from '../styles/tokens'
import type { UserProfile, UserProfilePatch } from '../services/userApi'

type MainTab = 'favorites' | 'settings'
type SettingsSubTab = 'preferences' | 'demographics' | 'account'

const mockPreferences = {
  vibes: ['Outdoors', 'Live Music', 'Foodie', 'Art', 'Fitness'],
  radiusMiles: 15,
  priceRange: '$ – $$',
  daysOfWeek: ['Fri', 'Sat', 'Sun'],
  notifications: { email: true, push: true, sms: false },
}

const mockAccount = {
  username: 'kylewxng',
  legalName: 'Kyle Wong',
  phone: '+1 (213) 555-0199',
  colorMode: 'System',
}

const ATTENDED_COUNT = 0

function Profile() {
  const [tab, setTab] = useState<MainTab>('favorites')
  const [subTab, setSubTab] = useState<SettingsSubTab>('preferences')
  const navigate = useNavigate()
  const { user, profile, isProfileLoading, patchProfile, signOut } = useAuth()
  const { favorites, toggle, isFavorite } = useFavorites()

  const userEmail = user?.email ?? 'Guest'
  const username = user?.email?.split('@')[0] ?? 'Username'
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
        <ProfileHero
          username={username}
          avatar={avatar}
          favoritesCount={favorites.size}
          attendedCount={ATTENDED_COUNT}
        />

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
        {subTab === 'preferences' && <PreferencesPanel />}
        {subTab === 'demographics' && (
          <DemographicsPanel
            profile={profile}
            isLoading={isProfileLoading}
            onPatch={onPatchProfile}
          />
        )}
        {subTab === 'account' && (
          <AccountPanel userEmail={userEmail} onSignOut={onSignOut} />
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

function PreferencesPanel() {
  return (
    <div className="space-y-6">
      <Row label="Vibes">
        <div className="flex flex-wrap gap-2">
          {mockPreferences.vibes.map((v) => (
            <span
              key={v}
              className="rounded-full bg-black px-3 py-1 text-xs text-white"
            >
              {v}
            </span>
          ))}
        </div>
      </Row>

      <Row label="Search radius">
        <span className="text-sm text-black">
          {mockPreferences.radiusMiles} miles
        </span>
      </Row>

      <Row label="Price range">
        <span className="text-sm text-black">{mockPreferences.priceRange}</span>
      </Row>

      <Row label="Preferred days">
        <div className="flex gap-2">
          {mockPreferences.daysOfWeek.map((d) => (
            <span
              key={d}
              className="rounded-md bg-stone-100 px-2 py-1 text-xs text-black"
            >
              {d}
            </span>
          ))}
        </div>
      </Row>

      <Row label="Notifications">
        <ul className="space-y-1 text-sm text-black">
          <li>
            Email: {mockPreferences.notifications.email ? 'On' : 'Off'}
          </li>
          <li>Push: {mockPreferences.notifications.push ? 'On' : 'Off'}</li>
          <li>SMS: {mockPreferences.notifications.sms ? 'On' : 'Off'}</li>
        </ul>
      </Row>
    </div>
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

      <Row label="Interests">
        {profile.interests && profile.interests.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {profile.interests.map((i) => (
              <span
                key={i}
                className="rounded-full bg-stone-100 px-3 py-1 text-xs text-black"
              >
                {i}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-sm text-stone-700">—</span>
        )}
      </Row>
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
  const [interests, setInterests] = useState<string[]>(profile.interests ?? [])
  const [interestDraft, setInterestDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setDob(profile.date_of_birth ?? '')
    setPronouns(profile.pronouns ?? '')
    setNeighborhood(profile.neighborhood ?? '')
    setOccupation(profile.occupation ?? '')
    setInterests(profile.interests ?? [])
  }, [profile])

  const addInterest = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) return
    if (interests.some((i) => i.toLowerCase() === trimmed.toLowerCase())) return
    setInterests((prev) => [...prev, trimmed])
    setInterestDraft('')
  }

  const removeInterest = (target: string) => {
    setInterests((prev) => prev.filter((i) => i !== target))
  }

  const handleInterestKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addInterest(interestDraft)
    } else if (e.key === 'Backspace' && interestDraft === '' && interests.length) {
      setInterests((prev) => prev.slice(0, -1))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const pending = interestDraft.trim()
    const finalInterests = pending
      ? interests.some((i) => i.toLowerCase() === pending.toLowerCase())
        ? interests
        : [...interests, pending]
      : interests

    const patch: UserProfilePatch = {
      date_of_birth: dob || null,
      pronouns: pronouns.trim() || null,
      neighborhood: neighborhood.trim() || null,
      occupation: occupation.trim() || null,
      interests: finalInterests.length ? finalInterests : null,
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
          <input
            type="text"
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            placeholder="e.g. Koreatown"
            className="w-full rounded-md border border-stone-200 px-3 py-1.5 text-sm text-black focus:border-black focus:outline-none"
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

      <Row label="Interests">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {interests.map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => removeInterest(i)}
                className="group inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-xs text-black hover:bg-stone-200"
                aria-label={`Remove ${i}`}
              >
                <span>{i}</span>
                <X className="h-3 w-3 text-stone-700 group-hover:text-black" />
              </button>
            ))}
            {interests.length === 0 && (
              <span className="text-xs text-stone-700">
                Add an interest below
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={interestDraft}
              onChange={(e) => setInterestDraft(e.target.value)}
              onKeyDown={handleInterestKeyDown}
              placeholder="Type and press Enter…"
              className="flex-1 rounded-md border border-stone-200 px-3 py-1.5 text-sm text-black focus:border-black focus:outline-none"
            />
            <button
              type="button"
              onClick={() => addInterest(interestDraft)}
              className="cursor-pointer rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-black hover:bg-stone-50"
            >
              Add
            </button>
          </div>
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
}: {
  userEmail: string
  onSignOut: () => void
}) {
  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-2xl border border-stone-200 divide-y divide-stone-200 bg-white">
        <SettingRow label="Email" value={userEmail} actionLabel="Change" />
        <SettingRow
          label="Username"
          value={mockAccount.username}
          actionLabel="Change"
        />
        <SettingRow
          label="Legal name"
          value={mockAccount.legalName}
          actionLabel="Edit"
        />
        <SettingRow
          label="Phone number"
          value={mockAccount.phone}
          actionLabel="Edit"
        />
        <SettingRow label="Password" value="••••••••" actionLabel="Change" />
        <SettingRow
          label="Color mode"
          value={mockAccount.colorMode}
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

export default Profile
