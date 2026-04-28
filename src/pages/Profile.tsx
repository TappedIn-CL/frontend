import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart } from 'lucide-react'
import EventCard from '../components/EventCard'
import { mockEvents } from '../data/mockEvents'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { textStyles } from '../styles/tokens'

type MainTab = 'favorites' | 'settings'
type SettingsSubTab = 'preferences' | 'demographics' | 'account'

const mockPreferences = {
  vibes: ['Outdoors', 'Live Music', 'Foodie', 'Art', 'Fitness'],
  radiusMiles: 15,
  priceRange: '$ – $$',
  daysOfWeek: ['Fri', 'Sat', 'Sun'],
  notifications: { email: true, push: true, sms: false },
}

const mockDemographics = {
  age: 21,
  pronouns: 'he/him',
  gender: 'Male',
  neighborhood: 'Koreatown',
  occupation: 'Software Engineer',
  interests: ['Basketball', 'Coffee', 'Photography', 'Hiking'],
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
  const { user, signOut } = useAuth()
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
}: {
  subTab: SettingsSubTab
  setSubTab: (t: SettingsSubTab) => void
  userEmail: string
  onSignOut: () => void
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
        {subTab === 'demographics' && <DemographicsPanel />}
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

function DemographicsPanel() {
  const rows: Array<[string, string | number]> = [
    ['Age', mockDemographics.age],
    ['Pronouns', mockDemographics.pronouns],
    ['Gender', mockDemographics.gender],
    ['Neighborhood', mockDemographics.neighborhood],
    ['Occupation', mockDemographics.occupation],
  ]

  return (
    <div className="space-y-6">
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
        <div className="flex flex-wrap gap-2">
          {mockDemographics.interests.map((i) => (
            <span
              key={i}
              className="rounded-full bg-stone-100 px-3 py-1 text-xs text-black"
            >
              {i}
            </span>
          ))}
        </div>
      </Row>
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
