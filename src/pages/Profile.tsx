import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import LoadingSpinner from '../components/LoadingSpinner'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Calendar as CalendarIcon, Camera, CheckCircle2, ChevronLeft, ChevronRight, Heart, LogOut, Pencil, Search, Settings, UserPlus, Users } from 'lucide-react'
import EventCard from '../components/EventCard'
import EventOverlay, { type EventOverlayEvent } from '../components/EventOverlay'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { colors, textStyles } from '../styles/tokens'
import type { UserProfile, UserProfilePatch } from '../services/userApi'
import { uploadAvatar, fetchGoingTo, getGoogleCalendarAuthUrl } from '../services/userApi'
import { applyRailImages } from '../lib/categoryEventImages'
import { fetchEventsByIds, type DbEvent } from '../services/eventsApi'
import {
  fetchFriends, fetchFriendRequests, fetchSentFriendRequests, sendFriendRequest,
  acceptFriendRequest, declineFriendRequest, removeFriend, searchUsers,
  type FriendUser,
} from '../services/friendsApi'

type MainTab = 'favorites' | 'calendar' | 'friends' | 'settings'

const INTEREST_OPTIONS = [
  'Music', 'Nightlife', 'Sports', 'Food & Drink',
  'Art & Culture', 'Comedy', 'Wellness', 'Networking', 'Shopping & Fashion',
]

const LA_NEIGHBORHOODS = [
  'Arts District', 'Atwater Village', 'Bel Air', 'Beverly Hills', 'Boyle Heights',
  'Brentwood', 'Burbank', 'Calabasas', 'Century City', 'Chinatown', 'Compton',
  'Culver City', 'DTLA', 'Eagle Rock', 'Echo Park', 'El Segundo', 'Encino',
  'Fairfax', 'Glendale', 'Hancock Park', 'Hermosa Beach', 'Highland Park',
  'Hollywood', 'Inglewood', 'Koreatown', 'Larchmont', 'Leimert Park', 'Long Beach',
  'Los Feliz', 'Malibu', 'Manhattan Beach', 'Mar Vista', 'Marina del Rey',
  'Melrose', 'Mid-City', 'Mid-Wilshire', 'Miracle Mile', 'North Hollywood',
  'Northridge', 'Pacific Palisades', 'Palms', 'Pasadena', 'Playa Vista',
  'Redondo Beach', 'Rosemead', 'San Fernando', 'San Pedro', 'Santa Monica',
  'Sawtelle', 'Sherman Oaks', 'Silver Lake', 'South Bay', 'South Pasadena',
  'Studio City', 'Tarzana', 'Toluca Lake', 'Torrance', 'USC / University Park',
  'Venice', 'West Adams', 'West Hollywood', 'West LA', 'Westchester',
  'Westwood', 'Woodland Hills',
] as const

// ─── Main page ────────────────────────────────────────────────────────────────

function Profile() {
  const [tab, setTab] = useState<MainTab>('favorites')
  const [selectedEvent, setSelectedEvent] = useState<EventOverlayEvent | null>(null)
  const [justConnectedGcal, setJustConnectedGcal] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { user, profile, isProfileLoading, patchProfile, refreshProfile, signOut } = useAuth()
  const { favorites, toggle, isFavorite } = useFavorites()

  // Handle Google Calendar OAuth redirect-back. Backend redirects to
  // /profile?google=connected after storing the refresh token; we switch the
  // user to the Settings tab where the connection state lives, refresh the
  // profile so google_calendar_connected flips to true, then strip the query
  // param so a page refresh doesn't re-trigger the toast.
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.get('google') !== 'connected') return
    setTab('settings')
    setJustConnectedGcal(true)
    void refreshProfile()
    navigate(location.pathname, { replace: true })
    const timer = setTimeout(() => setJustConnectedGcal(false), 4000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const username = profile?.username ?? user?.email?.split('@')[0] ?? 'Username'

  // Favorite events
  const [favoriteEvents, setFavoriteEvents] = useState<DbEvent[]>([])
  useEffect(() => {
    const ids = [...favorites]
    if (ids.length === 0) { setFavoriteEvents([]); return }
    let cancelled = false
    void fetchEventsByIds(ids).then((events) => {
      if (!cancelled) setFavoriteEvents(applyRailImages(events))
    })
    return () => { cancelled = true }
  }, [favorites])

  // Going-to events
  const [goingToIds, setGoingToIds] = useState<string[]>([])
  const [goingToEvents, setGoingToEvents] = useState<DbEvent[]>([])
  const [goingToReady, setGoingToReady] = useState(false)

  const refreshGoingTo = useCallback(async () => {
    const ids = await fetchGoingTo()
    setGoingToIds(ids)
    if (ids.length === 0) { setGoingToEvents([]) }
    else {
      const events = await fetchEventsByIds(ids)
      setGoingToEvents(applyRailImages(events))
    }
    setGoingToReady(true)
  }, [])

  useEffect(() => { if (user) void refreshGoingTo() }, [user, refreshGoingTo])

  // Friends count
  const [friendsCount, setFriendsCount] = useState(0)
  const [friendsReady, setFriendsReady] = useState(false)
  useEffect(() => {
    if (!user) return
    void fetchFriends().then((f) => { setFriendsCount(f.length); setFriendsReady(true) })
  }, [user])

  const pageLoading = isProfileLoading || !user || !goingToReady || !friendsReady

  const handleSignOut = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  const handleAvatarUpload = async (file: File) => {
    if (!user) return
    const url = await uploadAvatar(user.id, file)
    await patchProfile({ avatar_url: url })
  }

  if (pageLoading) {
    return (
      <div className="flex min-h-[calc(100svh-73px)] items-center justify-center">
        <LoadingSpinner size="lg" label="Loading profile…" />
      </div>
    )
  }

  return (
    <div className="relative min-h-screen pb-32">

      {/* Hero card */}
      <motion.div
        className="mx-10 mt-6"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
      >
        <ProfileHero
          profile={profile}
          username={username}
          favoritesCount={favorites.size}
          upcomingCount={goingToIds.length}
          friendsCount={friendsCount}
          activeTab={tab}
          onStatClick={setTab}
          onSaveUsername={(v) => patchProfile({ username: v })}
          onAvatarUpload={handleAvatarUpload}
          onSignOut={handleSignOut}
        />
      </motion.div>

      {/* Content */}
      <motion.div
        className="mx-10 mt-8"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number], delay: 0.1 }}
      >
        {tab === 'favorites' && (
          <FavoritesGrid
            events={favoriteEvents}
            isFavorite={isFavorite}
            onToggle={toggle}
            onSelect={setSelectedEvent}
          />
        )}
        {tab === 'calendar' && (
          <CalendarTab
            goingToEvents={goingToEvents}
            onSelectEvent={setSelectedEvent}
          />
        )}
        {tab === 'friends' && (
          <FriendsTab currentUserId={user?.id ?? ''} onNavigateToCalendar={(id) => navigate(`/friend/${id}/calendar`)} />
        )}
        {tab === 'settings' && (
          <PersonalInfoView
            profile={profile}
            isLoading={isProfileLoading}
            onPatch={patchProfile}
            justConnectedGcal={justConnectedGcal}
          />
        )}
      </motion.div>

      {selectedEvent && (
        <EventOverlay event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      )}

      {/* Bottom nav */}
      <ProfileBottomNav active={tab} onChange={setTab} />
    </div>
  )
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function ProfileHero({
  profile,
  username,
  favoritesCount,
  upcomingCount,
  friendsCount,
  activeTab,
  onStatClick,
  onSaveUsername,
  onAvatarUpload,
  onSignOut,
}: {
  profile: UserProfile | null
  username: string
  favoritesCount: number
  upcomingCount: number
  friendsCount: number
  activeTab: MainTab
  onStatClick: (tab: MainTab) => void
  onSaveUsername: (v: string) => Promise<void>
  onAvatarUpload: (file: File) => Promise<void>
  onSignOut: () => void
}) {
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(username)
  const [nameSaving, setNameSaving] = useState(false)
  const [nameError, setNameError] = useState('')
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editingName) setNameDraft(username)
  }, [username, editingName])

  const saveUsername = async () => {
    const trimmed = nameDraft.trim()
    if (!trimmed || trimmed === username) { setEditingName(false); return }
    setNameSaving(true)
    setNameError('')
    try {
      await onSaveUsername(trimmed)
      setEditingName(false)
    } catch (err) {
      setNameError(err instanceof Error ? err.message : 'Failed to save username.')
    } finally {
      setNameSaving(false)
    }
  }

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarLoading(true)
    setAvatarError('')
    try {
      await onAvatarUpload(file)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.'
      setAvatarError(msg)
      console.error('Avatar upload error:', err)
    } finally {
      setAvatarLoading(false)
      e.target.value = ''
    }
  }

  const avatarSrc = profile?.avatar_url
    ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(username)}`

  return (
    <div
      className="relative rounded-[30px] px-12 py-10"
      style={{ background: colors.profileHeroBg }}
    >
      <div className="flex items-center gap-8">

        {/* Avatar with upload overlay */}
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="relative group cursor-pointer rounded-full border-0 bg-transparent p-0"
          >
            <img
              src={avatarSrc}
              alt={username}
              className="h-32 w-32 rounded-full object-cover pointer-events-none"
            />
            <div className="absolute inset-0 rounded-full bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              {avatarLoading
                ? <span className="text-white text-[11px] font-medium">Uploading…</span>
                : <Camera className="h-6 w-6 text-white" />}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFile(e)}
              className="hidden"
            />
          </button>
          {avatarError && (
            <p className="text-[11px] text-red-500 max-w-32 text-center leading-tight">{avatarError}</p>
          )}
        </div>

        {/* Name + stats */}
        <div className="flex flex-col gap-3">
          {editingName ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void saveUsername()
                    if (e.key === 'Escape') setEditingName(false)
                  }}
                  autoFocus
                  className="font-bold text-[24px] text-black bg-white/60 border-b-2 border-black outline-none rounded px-2 py-0.5 w-56 font-sans"
                />
                <button
                  onClick={() => void saveUsername()}
                  disabled={nameSaving}
                  className="cursor-pointer text-sm bg-black text-white px-3 py-1 rounded-lg disabled:opacity-50"
                >
                  {nameSaving ? '…' : 'Save'}
                </button>
                <button
                  onClick={() => setEditingName(false)}
                  className="cursor-pointer text-sm text-stone-500 hover:text-black"
                >
                  Cancel
                </button>
              </div>
              {nameError && (
                <p className="text-[11px] text-red-500 leading-tight">{nameError}</p>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-[28px] leading-tight text-black font-sans">
                {username}
              </h1>
              <button
                onClick={() => { setNameDraft(username); setEditingName(true) }}
                className="cursor-pointer text-stone-400 hover:text-black transition-colors"
                aria-label="Edit username"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-6 mt-1">
            {(
              [
                { label: 'Upcoming', count: upcomingCount, tab: 'calendar' as MainTab },
                { label: 'Friends', count: friendsCount, tab: 'friends' as MainTab },
                { label: 'Favorites', count: favoritesCount, tab: 'favorites' as MainTab },
              ] as const
            ).map(({ label, count, tab }) => (
              <button
                key={tab}
                type="button"
                onClick={() => onStatClick(tab)}
                className={`flex flex-col items-center cursor-pointer rounded-xl px-4 py-2 transition ${activeTab === tab ? 'bg-black/10' : 'hover:bg-black/5'}`}
              >
                <span className="font-bold text-[20px] leading-tight text-black font-sans">{count}</span>
                <span className="text-[13px] text-stone-600 font-sans">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sign out */}
      <motion.button
        type="button"
        onClick={onSignOut}
        whileHover={{ scale: 1.04, boxShadow: '0 4px 14px rgba(0,0,0,0.1)' }}
        whileTap={{ scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 340, damping: 20 }}
        className="absolute top-5 right-5 flex items-center gap-1.5 cursor-pointer rounded-full bg-white px-3 py-1.5 text-xs font-medium text-stone-600"
        style={{ border: `1px solid ${colors.warmBorder}` }}
      >
        <LogOut className="h-3 w-3" />
        Sign out
      </motion.button>
    </div>
  )
}

// ─── Tab pill ─────────────────────────────────────────────────────────────────

function TabPill({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 340, damping: 20 }}
      className="cursor-pointer rounded-[70px] px-5 py-2 text-[13px] font-semibold font-sans transition-shadow duration-150"
      style={active
        ? { background: '#000', color: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,0.18)' }
        : { color: '#000' }
      }
    >
      {label}
    </motion.button>
  )
}

const NAV_ITEMS: { tab: MainTab; label: string; Icon: React.FC<React.SVGProps<SVGSVGElement>> }[] = [
  { tab: 'favorites', label: 'Favorites', Icon: Heart },
  { tab: 'calendar',  label: 'Calendar',  Icon: CalendarIcon },
  { tab: 'friends',   label: 'Friends',   Icon: Users },
  { tab: 'settings',  label: 'Settings',  Icon: Settings },
]

function ProfileBottomNav({ active, onChange }: { active: MainTab; onChange: (t: MainTab) => void }) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-100 shadow-[0_-4px_24px_rgba(0,0,0,0.06)]">
      <div className="flex items-stretch justify-around px-2 pb-safe">
        {NAV_ITEMS.map(({ tab, label, Icon }) => {
          const isActive = active === tab
          return (
            <motion.button
              key={tab}
              type="button"
              onClick={() => onChange(tab)}
              whileTap={{ scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 380, damping: 22 }}
              className="relative flex flex-col items-center justify-center gap-1 flex-1 py-3 cursor-pointer"
            >
              {/* Active bar */}
              <div
                className="absolute top-0 h-[2px] w-8 rounded-full transition-all duration-200"
                style={{ background: isActive ? '#000' : 'transparent' }}
              />
              <Icon
                className="h-5.5 w-5.5 transition-colors duration-150"
                strokeWidth={isActive ? 2.5 : 1.75}
                style={{ color: isActive ? '#000' : '#a8a29e' }}
              />
              <span
                className="text-[11px] font-sans transition-colors duration-150"
                style={{ color: isActive ? '#000' : '#a8a29e', fontWeight: isActive ? 600 : 400 }}
              >
                {label}
              </span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Favorites grid ───────────────────────────────────────────────────────────

function FavoritesGrid({
  events,
  isFavorite,
  onToggle,
  onSelect,
}: {
  events: DbEvent[]
  isFavorite: (id: string) => boolean
  onToggle: (id: string) => void
  onSelect: (event: EventOverlayEvent) => void
}) {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: colors.warmFill }}>
          <Heart className="h-6 w-6" style={{ color: colors.warmBorder }} strokeWidth={1.75} />
        </div>
        <div>
          <p className={textStyles.sectionHeading}>No favorites yet</p>
          <p className="mt-1.5 text-sm text-stone-500 font-sans">
            Tap the heart on any event to save it here.
          </p>
        </div>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-5">
      {events.map((event) => {
        const id = String(event.id)

        return (
          <div
            role="button"
            tabIndex={0}
            key={id}
            className="cursor-pointer"
            onClick={() => onSelect(event)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onSelect(event)
              }
            }}
          >
            <EventCard
              imageUrl={event.imageUrl}
              name={event.name}
              recommendationScore={event.recommendationScore}
              time={event.time}
              date={event.date}
              address={event.address}
              priceLabel={event.priceLabel}
              liked={isFavorite(id)}
              onLikeToggle={() => onToggle(id)}
            />
          </div>
        )
      })}
    </div>
  )
}

// ─── Personal information two-column view ─────────────────────────────────────

function PersonalInfoView({
  profile,
  isLoading,
  onPatch,
  justConnectedGcal,
}: {
  profile: UserProfile | null
  isLoading: boolean
  onPatch: (patch: UserProfilePatch) => Promise<void>
  justConnectedGcal: boolean
}) {
  const [editingField, setEditingField] = useState<string | null>(null)

  const edit = (field: string) => setEditingField(field)
  const cancel = () => setEditingField(null)
  const save = async (patch: UserProfilePatch) => {
    await onPatch(patch)
    setEditingField(null)
  }

  if (isLoading && !profile) {
    return <p className="py-10 text-sm text-stone-400">Loading profile…</p>
  }
  if (!profile) {
    return <p className="py-10 text-sm text-stone-400">Sign in to view your profile.</p>
  }

  return (
    <div className="flex gap-0">

      {/* Left sidebar */}
      <div className="w-44 shrink-0 pt-1 pr-6">
        <h2 className="font-bold text-[17px] leading-snug text-black font-sans">
          Personal Information
        </h2>
      </div>

      {/* Vertical divider */}
      <div className="w-px self-stretch" style={{ background: colors.warmBorder }} />

      {/* Field list */}
      <div className="flex-1 pl-10 flex flex-col divide-y divide-[#fff3ec]">
        <LegalNameField
          value={profile.full_name}
          isEditing={editingField === 'legal_name'}
          onEdit={() => edit('legal_name')}
          onCancel={cancel}
          onSave={(v) => save({ full_name: v })}
        />
        <EmailField value={profile.email} />
        <DobField
          value={profile.date_of_birth}
          isEditing={editingField === 'dob'}
          onEdit={() => edit('dob')}
          onCancel={cancel}
          onSave={(v) => save({ date_of_birth: v || null })}
        />
        <PronounsField
          value={profile.pronouns}
          isEditing={editingField === 'pronouns'}
          onEdit={() => edit('pronouns')}
          onCancel={cancel}
          onSave={(v) => save({ pronouns: v || null })}
        />
        <PhoneNumberField
          value={profile.phone_number}
          isEditing={editingField === 'phone'}
          onEdit={() => edit('phone')}
          onCancel={cancel}
          onSave={(v) => save({ phone_number: v || null })}
        />
        <LocationField
          value={profile.neighborhood}
          isEditing={editingField === 'location'}
          onEdit={() => edit('location')}
          onCancel={cancel}
          onSave={(v) => save({ neighborhood: v || null })}
        />
        <OccupationField
          value={profile.occupation}
          isEditing={editingField === 'occupation'}
          onEdit={() => edit('occupation')}
          onCancel={cancel}
          onSave={(v) => save({ occupation: v || null })}
        />
        <InterestsField
          value={profile.interests}
          isEditing={editingField === 'interests'}
          onEdit={() => edit('interests')}
          onCancel={cancel}
          onSave={(v) => save({ interests: v })}
        />
        <GoogleCalendarSection
          connected={profile.google_calendar_connected ?? false}
          justConnected={justConnectedGcal}
        />
      </div>
    </div>
  )
}

// ─── Google Calendar integration section ──────────────────────────────────────

function GoogleCalendarSection({
  connected,
  justConnected,
}: {
  connected: boolean
  justConnected: boolean
}) {
  const [redirecting, setRedirecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConnect = async () => {
    setRedirecting(true)
    setError(null)
    try {
      const authUrl = await getGoogleCalendarAuthUrl()
      window.location.href = authUrl
    } catch (e) {
      setRedirecting(false)
      setError(e instanceof Error ? e.message : 'Could not start Google Calendar connection.')
    }
  }

  return (
    <div className="py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-bold text-[14px] text-black font-sans leading-tight">Google Calendar</span>
          <span className="text-[14px] text-stone-600 font-sans">
            {connected
              ? 'Events you mark as Going will sync to your Google Calendar.'
              : 'Connect your Google Calendar so Going events sync automatically.'}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        {connected ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-4 py-2 text-[13px] font-semibold text-green-700 font-sans">
            <CheckCircle2 className="h-4 w-4" />
            Connected
          </span>
        ) : (
          <button
            type="button"
            onClick={() => void handleConnect()}
            disabled={redirecting}
            className="inline-flex items-center gap-2 cursor-pointer rounded-full bg-red-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-60 font-sans"
          >
            <CalendarIcon className="h-4 w-4" />
            {redirecting ? 'Redirecting to Google…' : 'Connect Google Calendar'}
          </button>
        )}

        {justConnected && (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[13px] text-green-700 font-sans"
          >
            ✓ Just connected
          </motion.span>
        )}
      </div>

      {error && (
        <p className="mt-2 text-[12px] text-red-500 font-sans">{error}</p>
      )}
    </div>
  )
}

// ─── Shared row shell ─────────────────────────────────────────────────────────

function InfoRow({
  label,
  displayValue,
  actionLabel = 'Edit',
  isEditing,
  onEdit,
  onCancel,
  children,
}: {
  label: string
  displayValue: React.ReactNode
  actionLabel?: string
  isEditing: boolean
  onEdit: () => void
  onCancel: () => void
  children?: React.ReactNode
}) {
  return (
    <div className="py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-bold text-[14px] text-black font-sans leading-tight">{label}</span>
          <span className="text-[14px] text-stone-600 font-sans">{displayValue}</span>
        </div>
        <button
          type="button"
          onClick={isEditing ? onCancel : onEdit}
          className="shrink-0 text-[13px] text-stone-500 hover:text-black transition cursor-pointer font-sans"
        >
          {isEditing ? 'Cancel' : actionLabel}
        </button>
      </div>
      {isEditing && (
        <div className="mt-4 flex flex-col gap-3">{children}</div>
      )}
    </div>
  )
}

function BorderedInput({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
}) {
  return (
    <div className="rounded-[10px] px-4 pt-2.5 pb-2.5 w-72" style={{ border: `1px solid ${colors.warmBorder}`, background: colors.warmInputBg }}>
      <div className="text-[11px] font-sans mb-1" style={{ color: colors.interestPillText }}>{label}</div>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full text-[15px] text-black font-sans bg-transparent border-none outline-none"
      />
    </div>
  )
}

function SaveBtn({ saving, onClick }: { saving: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      className="self-start cursor-pointer bg-black text-white text-[13px] font-sans px-6 py-2 rounded-[8px] hover:opacity-80 transition disabled:opacity-50"
    >
      {saving ? 'Saving…' : 'Save'}
    </button>
  )
}

// ─── Field components ─────────────────────────────────────────────────────────

function LegalNameField({ value, isEditing, onEdit, onCancel, onSave }: {
  value: string | null; isEditing: boolean; onEdit: () => void; onCancel: () => void; onSave: (v: string) => Promise<void>
}) {
  const parts = (value ?? '').split(' ')
  const [first, setFirst] = useState(parts[0] ?? '')
  const [last, setLast] = useState(parts.slice(1).join(' '))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const p = (value ?? '').split(' ')
    setFirst(p[0] ?? '')
    setLast(p.slice(1).join(' '))
  }, [value, isEditing])

  return (
    <InfoRow label="Legal name" displayValue={value || '—'} isEditing={isEditing} onEdit={onEdit} onCancel={onCancel}>
      <div className="flex gap-3 flex-wrap">
        <BorderedInput label="First name" value={first} onChange={setFirst} />
        <BorderedInput label="Last name" value={last} onChange={setLast} />
      </div>
      <SaveBtn saving={saving} onClick={async () => { setSaving(true); await onSave(`${first} ${last}`.trim()); setSaving(false) }} />
    </InfoRow>
  )
}

function EmailField({ value }: { value: string }) {
  return (
    <div className="py-5">
      <span className="font-bold text-[14px] text-black font-sans leading-tight block">Email address</span>
      <span className="text-[14px] text-stone-600 font-sans mt-1 block">{value || '—'}</span>
    </div>
  )
}

function DobField({ value, isEditing, onEdit, onCancel, onSave }: {
  value: string | null; isEditing: boolean; onEdit: () => void; onCancel: () => void; onSave: (v: string) => Promise<void>
}) {
  const [draft, setDraft] = useState(value ?? '')
  const [saving, setSaving] = useState(false)
  useEffect(() => { setDraft(value ?? '') }, [value, isEditing])

  return (
    <InfoRow label="Date of birth" displayValue={value ?? '—'} isEditing={isEditing} onEdit={onEdit} onCancel={onCancel}>
      <BorderedInput label="Date of birth" value={draft} onChange={setDraft} type="date" />
      <SaveBtn saving={saving} onClick={async () => { setSaving(true); await onSave(draft); setSaving(false) }} />
    </InfoRow>
  )
}

function PronounsField({ value, isEditing, onEdit, onCancel, onSave }: {
  value: string | null; isEditing: boolean; onEdit: () => void; onCancel: () => void; onSave: (v: string) => Promise<void>
}) {
  const [draft, setDraft] = useState(value ?? '')
  const [saving, setSaving] = useState(false)
  useEffect(() => { setDraft(value ?? '') }, [value, isEditing])

  return (
    <InfoRow label="Pronouns" displayValue={value ?? '—'} isEditing={isEditing} onEdit={onEdit} onCancel={onCancel}>
      <BorderedInput label="Pronouns" value={draft} onChange={setDraft} placeholder="e.g. she/her" />
      <SaveBtn saving={saving} onClick={async () => { setSaving(true); await onSave(draft); setSaving(false) }} />
    </InfoRow>
  )
}

function PhoneNumberField({ value, isEditing, onEdit, onCancel, onSave }: {
  value: string | null; isEditing: boolean; onEdit: () => void; onCancel: () => void; onSave: (v: string) => Promise<void>
}) {
  const [draft, setDraft] = useState(value ?? '')
  const [saving, setSaving] = useState(false)
  useEffect(() => { setDraft(value ?? '') }, [value, isEditing])

  return (
    <InfoRow label="Phone number" displayValue={value ?? '—'} isEditing={isEditing} onEdit={onEdit} onCancel={onCancel}>
      <BorderedInput label="Phone number" value={draft} onChange={setDraft} type="tel" placeholder="e.g. +1 (310) 000-0000" />
      <SaveBtn saving={saving} onClick={async () => { setSaving(true); await onSave(draft); setSaving(false) }} />
    </InfoRow>
  )
}

function LocationField({ value, isEditing, onEdit, onCancel, onSave }: {
  value: string | null; isEditing: boolean; onEdit: () => void; onCancel: () => void; onSave: (v: string) => Promise<void>
}) {
  const [draft, setDraft] = useState(value ?? '')
  const [saving, setSaving] = useState(false)
  useEffect(() => { setDraft(value ?? '') }, [value, isEditing])

  return (
    <InfoRow label="Location" displayValue={value ?? '—'} isEditing={isEditing} onEdit={onEdit} onCancel={onCancel}>
      <div className="rounded-[10px] px-4 pt-2.5 pb-2.5 w-72" style={{ border: `1px solid ${colors.warmBorder}`, background: colors.warmInputBg }}>
        <div className="text-[11px] font-sans mb-1" style={{ color: colors.interestPillText }}>Neighborhood</div>
        <NeighborhoodCombobox value={draft} onChange={setDraft} options={LA_NEIGHBORHOODS} />
      </div>
      <SaveBtn saving={saving} onClick={async () => { setSaving(true); await onSave(draft); setSaving(false) }} />
    </InfoRow>
  )
}

function OccupationField({ value, isEditing, onEdit, onCancel, onSave }: {
  value: string | null; isEditing: boolean; onEdit: () => void; onCancel: () => void; onSave: (v: string) => Promise<void>
}) {
  const [draft, setDraft] = useState(value ?? '')
  const [saving, setSaving] = useState(false)
  useEffect(() => { setDraft(value ?? '') }, [value, isEditing])

  return (
    <InfoRow label="Occupation" displayValue={value ?? '—'} isEditing={isEditing} onEdit={onEdit} onCancel={onCancel}>
      <BorderedInput label="Occupation" value={draft} onChange={setDraft} placeholder="e.g. Software Engineer" />
      <SaveBtn saving={saving} onClick={async () => { setSaving(true); await onSave(draft); setSaving(false) }} />
    </InfoRow>
  )
}

function InterestsField({ value, isEditing, onEdit, onCancel, onSave }: {
  value: string[] | null; isEditing: boolean; onEdit: () => void; onCancel: () => void; onSave: (v: string[]) => Promise<void>
}) {
  const current = (value ?? []).filter(Boolean)
  const [selected, setSelected] = useState<Set<string>>(new Set(current))
  const [saving, setSaving] = useState(false)
  useEffect(() => { setSelected(new Set((value ?? []).filter(Boolean))) }, [value, isEditing])

  const toggle = (i: string) => setSelected((prev) => {
    const next = new Set(prev)
    if (next.has(i)) next.delete(i); else next.add(i)
    return next
  })

  const pills = current.length > 0
    ? (
      <div className="flex flex-wrap gap-2 mt-1">
        {current.map((i) => (
          <span key={i} className="flex items-center gap-1 text-[13px] rounded-[46px] pl-4 pr-2 py-1 font-sans"
            style={{ background: colors.interestPillBg, color: colors.interestPillText }}>
            {i}
            <button
              type="button"
              onClick={async () => { setSaving(true); await onSave(current.filter((x) => x !== i)); setSaving(false) }}
              className="ml-0.5 leading-none cursor-pointer hover:opacity-60 transition text-[15px]"
              aria-label={`Remove ${i}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    )
    : '—'

  return (
    <InfoRow label="Interests" displayValue={pills} actionLabel="Edit" isEditing={isEditing} onEdit={onEdit} onCancel={onCancel}>
      <div className="flex flex-wrap gap-2">
        {INTEREST_OPTIONS.map((interest) => {
          const active = selected.has(interest)
          return (
            <button key={interest} type="button" onClick={() => toggle(interest)}
              className="cursor-pointer text-[13px] rounded-[46px] px-4 py-1.5 font-sans transition"
              style={active ? { background: '#000', color: '#fff' } : { background: colors.interestPillBg, color: colors.interestPillText }}>
              {interest}
            </button>
          )
        })}
      </div>
      <SaveBtn saving={saving} onClick={async () => { setSaving(true); await onSave([...selected].filter(Boolean)); setSaving(false) }} />
    </InfoRow>
  )
}

// ─── Calendar tab ─────────────────────────────────────────────────────────────

const DOW_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const PASTEL_PALETTE = [
  { bg: '#fce4ec', text: '#b5294e' },
  { bg: '#e8f5e9', text: '#2e7d32' },
  { bg: '#dbeafe', text: '#1d4ed8' },
  { bg: '#fef3c7', text: '#b45309' },
  { bg: '#ede9fe', text: '#6d28d9' },
  { bg: '#ccfbf1', text: '#0f766e' },
  { bg: '#fee2e2', text: '#b91c1c' },
  { bg: '#fae8ff', text: '#86198f' },
]

function buildCalendarDays(year: number, month: number): { date: Date; isCurrentMonth: boolean }[] {
  const first = new Date(year, month, 1)
  const startOffset = (first.getDay() + 6) % 7
  const days: { date: Date; isCurrentMonth: boolean }[] = []
  for (let i = startOffset - 1; i >= 0; i--) {
    days.push({ date: new Date(year, month, -i), isCurrentMonth: false })
  }
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  for (let d = 1; d <= daysInMonth; d++) {
    days.push({ date: new Date(year, month, d), isCurrentMonth: true })
  }
  const trailing = 42 - days.length
  for (let d = 1; d <= trailing; d++) {
    days.push({ date: new Date(year, month + 1, d), isCurrentMonth: false })
  }
  return days
}

function toDateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getStartTime(time: string): string {
  if (!time) return ''
  const start = time.split('-')[0].trim()
  if (!/[ap]m/i.test(start)) {
    if (/PM/i.test(time) && !/AM/i.test(time)) return `${start} PM`
    if (/AM/i.test(time)) return `${start} AM`
  }
  return start
}

function CalendarTab({
  goingToEvents,
  onSelectEvent,
}: {
  goingToEvents: DbEvent[]
  onSelectEvent: (e: EventOverlayEvent) => void
}) {
  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11) }
    else setViewMonth(m => m - 1)
    setSelectedDay(null)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
    else setViewMonth(m => m + 1)
    setSelectedDay(null)
  }

  // Assign each event a stable pastel color by its global index
  const eventColorMap = useMemo(() => {
    const map = new Map<string, { bg: string; text: string }>()
    goingToEvents.forEach((ev, i) => {
      map.set(String(ev.id), PASTEL_PALETTE[i % PASTEL_PALETTE.length])
    })
    return map
  }, [goingToEvents])

  const eventsByDate = useMemo(() => {
    const map: Record<string, DbEvent[]> = {}
    for (const ev of goingToEvents) {
      if (!ev.date) continue
      const [mm, dd, yyyy] = ev.date.split('/')
      if (!mm || !dd || !yyyy) continue
      const key = `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`
      if (!map[key]) map[key] = []
      map[key].push(ev)
    }
    return map
  }, [goingToEvents])

  const days = useMemo(() => buildCalendarDays(viewYear, viewMonth), [viewYear, viewMonth])
  const todayKey = toDateKey(today)
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('default', { month: 'long', year: 'numeric' })
  const selectedEvents = selectedDay ? (eventsByDate[selectedDay] ?? []) : []

  return (
    <div className="w-full">
      {/* Month nav */}
      <div className="flex items-center justify-between mb-4">
        <span className="font-bold text-[18px] text-black font-sans">{monthLabel}</span>
        <div className="flex items-center gap-2">
          {(viewYear !== today.getFullYear() || viewMonth !== today.getMonth()) && (
            <button
              onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); setSelectedDay(null) }}
              className="cursor-pointer text-[13px] font-medium text-stone-600 hover:text-black rounded-full px-3 py-1 transition font-sans"
              style={{ border: `1px solid ${colors.warmBorder}` }}
            >
              Today
            </button>
          )}
          <div className="flex gap-1">
            <button onClick={prevMonth} className="cursor-pointer p-2 rounded-full transition" onMouseEnter={e => (e.currentTarget.style.background = colors.warmFill)} onMouseLeave={e => (e.currentTarget.style.background = '')} aria-label="Previous month">
              <ChevronLeft className="h-4 w-4 text-stone-600" />
            </button>
            <button onClick={nextMonth} className="cursor-pointer p-2 rounded-full transition" onMouseEnter={e => (e.currentTarget.style.background = colors.warmFill)} onMouseLeave={e => (e.currentTarget.style.background = '')} aria-label="Next month">
              <ChevronRight className="h-4 w-4 text-stone-600" />
            </button>
          </div>
        </div>
      </div>

      {/* DOW headers */}
      <div className="grid grid-cols-7 mb-1">
        {DOW_LABELS.map(d => (
          <div key={d} className="text-center text-[11px] font-semibold text-stone-400 font-sans py-1 uppercase tracking-wide">{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      <div
        className="grid grid-cols-7"
        style={{ border: '1px solid #f0ede8', borderRadius: '16px', overflow: 'hidden' }}
      >
        {days.map(({ date, isCurrentMonth }, i) => {
          const key = toDateKey(date)
          const events = eventsByDate[key] ?? []
          const hasEvents = events.length > 0
          const isToday = key === todayKey
          const isSelected = key === selectedDay
          const showRight = (i + 1) % 7 !== 0
          const showBottom = i < days.length - 7

          return (
            <div
              key={i}
              onClick={() => {
                if (!hasEvents) { setSelectedDay(null); return }
                if (events.length === 1) { onSelectEvent(events[0]); setSelectedDay(null); return }
                setSelectedDay(isSelected ? null : key)
              }}
              className={`min-h-[88px] p-1.5 flex flex-col gap-0.5 transition-colors ${hasEvents ? 'cursor-pointer' : 'cursor-default'}`}
              style={{
                background: isSelected ? '#fff8f0' : isToday ? '#fdfaf6' : '#fff',
                borderRight: showRight ? '1px solid #f0ede8' : 'none',
                borderBottom: showBottom ? '1px solid #f0ede8' : 'none',
              }}
            >
              {/* Day number */}
              <div className="flex justify-center mb-0.5">
                <span
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[12px] font-sans font-medium transition-colors"
                  style={
                    isToday
                      ? { background: '#000', color: '#fff', fontWeight: 700 }
                      : isCurrentMonth
                        ? { color: '#1c1917' }
                        : { color: '#d4d4d4' }
                  }
                >
                  {date.getDate()}
                </span>
              </div>

              {/* Event pills — up to 2 visible */}
              {events.slice(0, 2).map((ev) => {
                const color = eventColorMap.get(String(ev.id)) ?? PASTEL_PALETTE[0]
                return (
                  <div
                    key={String(ev.id)}
                    className="rounded-[5px] px-1.5 py-0.5 leading-tight"
                    style={{ background: color.bg }}
                  >
                    <p className="text-[10px] font-semibold truncate" style={{ color: color.text }}>{ev.name}</p>
                    <p className="text-[9px] truncate" style={{ color: color.text, opacity: 0.75 }}>{getStartTime(ev.time)}</p>
                  </div>
                )
              })}

              {/* Overflow badge */}
              {events.length > 2 && (
                <div className="rounded-[5px] px-1.5 py-0.5 bg-stone-100">
                  <p className="text-[10px] font-medium text-stone-500">+{events.length - 2} more</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Selected day detail list */}
      {selectedDay && selectedEvents.length > 1 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-4 rounded-2xl overflow-hidden"
          style={{ border: `1px solid ${colors.warmBorder}` }}
        >
          <div className="px-4 py-2.5 border-b" style={{ background: colors.warmFill, borderColor: colors.warmBorder }}>
            <span className="text-[13px] font-semibold text-stone-600 font-sans">
              {new Date(selectedDay + 'T12:00:00').toLocaleDateString('default', { weekday: 'long', month: 'long', day: 'numeric' })}
            </span>
          </div>
          {selectedEvents.map((ev) => {
            const color = eventColorMap.get(String(ev.id)) ?? PASTEL_PALETTE[0]
            return (
              <button
                key={String(ev.id)}
                type="button"
                onClick={() => { onSelectEvent(ev); setSelectedDay(null) }}
                className="cursor-pointer w-full flex items-center gap-3 px-4 py-3 border-b last:border-b-0 text-left transition"
                style={{ borderColor: colors.warmFill }}
                onMouseEnter={e => (e.currentTarget.style.background = colors.warmFill)}
                onMouseLeave={e => (e.currentTarget.style.background = '')}
              >
                <div className="w-1.5 self-stretch rounded-full flex-none" style={{ background: color.bg, border: `1.5px solid ${color.text}20` }} />
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-black font-sans leading-tight truncate">{ev.name}</p>
                  <p className="text-[12px] text-stone-500 font-sans mt-0.5">{ev.time} · {ev.locationName}</p>
                </div>
                <span className="text-[12px] text-stone-400 font-sans shrink-0">{ev.priceLabel}</span>
              </button>
            )
          })}
        </motion.div>
      )}

      {/* Empty state */}
      {goingToEvents.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: colors.warmFill }}>
            <Users className="h-6 w-6" style={{ color: colors.warmBorder }} strokeWidth={1.75} />
          </div>
          <p className={textStyles.sectionHeading}>No events yet</p>
          <p className="mt-0.5 text-sm text-stone-500 font-sans">Mark events as "Going To" to see them here.</p>
        </div>
      )}
    </div>
  )
}

// ─── Friends tab ──────────────────────────────────────────────────────────────

type FriendsView = 'friends' | 'requests'

function FriendsTab({
  currentUserId,
  onNavigateToCalendar,
}: {
  currentUserId: string
  onNavigateToCalendar: (userId: string) => void
}) {
  const [view, setView] = useState<FriendsView>('friends')
  const [friends, setFriends] = useState<FriendUser[]>([])
  const [requests, setRequests] = useState<FriendUser[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<FriendUser[]>([])
  const [searching, setSearching] = useState(false)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [sentRequestIds, setSentRequestIds] = useState<Set<string>>(() => new Set())

  const refresh = useCallback(async () => {
    setLoading(true)
    const [f, r, sent] = await Promise.all([
      fetchFriends(),
      fetchFriendRequests(),
      fetchSentFriendRequests(),
    ])
    setFriends(f)
    setRequests(r)
    setSentRequestIds(new Set(sent.map((u) => u.id)))
    setLoading(false)
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return }
    const timer = setTimeout(async () => {
      setSearching(true)
      const results = await searchUsers(searchQuery.trim())
      setSearchResults(results.filter(u => u.id !== currentUserId))
      setSearching(false)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, currentUserId])

  const markRequestSent = (userId: string) => {
    setSentRequestIds((prev) => new Set(prev).add(userId))
  }

  const handleSendRequest = async (userId: string) => {
    setActionLoading(userId)
    try {
      await sendFriendRequest(userId)
      markRequestSent(userId)
    } catch {
      markRequestSent(userId)
    }
    setActionLoading(null)
  }

  const handleAccept = async (requesterId: string) => {
    setActionLoading(requesterId)
    await acceptFriendRequest(requesterId)
    await refresh()
    setActionLoading(null)
  }

  const handleDecline = async (requesterId: string) => {
    setActionLoading(requesterId)
    await declineFriendRequest(requesterId)
    await refresh()
    setActionLoading(null)
  }

  const handleRemove = async (friendId: string) => {
    setActionLoading(friendId)
    await removeFriend(friendId)
    await refresh()
    setActionLoading(null)
  }

  const avatarFor = (u: FriendUser) =>
    u.avatar_url ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.username ?? u.id)}`

  const showingSearch = view === 'friends' && searchQuery.trim().length > 0

  return (
    <div className="flex gap-0">
      {/* Left sidebar */}
      <div className="w-52 shrink-0 pr-6 pt-1 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => setView('friends')}
          className="cursor-pointer w-full text-left rounded-xl px-4 py-3 transition"
          style={{ background: view === 'friends' ? colors.warmFillStrong : '' }}
          onMouseEnter={e => { if (view !== 'friends') e.currentTarget.style.background = colors.warmFill }}
          onMouseLeave={e => { if (view !== 'friends') e.currentTarget.style.background = '' }}
        >
          <p className="font-bold text-[15px] text-black font-sans">Friends</p>
          <p className="text-[13px] text-stone-500 font-sans">{friends.length} connections</p>
        </button>
        <button
          type="button"
          onClick={() => setView('requests')}
          className="cursor-pointer w-full text-left rounded-xl px-4 py-3 transition"
          style={{ background: view === 'requests' ? colors.warmFillStrong : '' }}
          onMouseEnter={e => { if (view !== 'requests') e.currentTarget.style.background = colors.warmFill }}
          onMouseLeave={e => { if (view !== 'requests') e.currentTarget.style.background = '' }}
        >
          <p className="font-bold text-[15px] text-black font-sans">Friend Requests</p>
          <p className="text-[13px] text-stone-500 font-sans">{requests.length} pending</p>
        </button>
      </div>

      {/* Vertical divider */}
      <div className="w-px self-stretch" style={{ background: colors.warmBorder }} />

      {/* Right panel */}
      <div className="flex-1 pl-8">
        {view === 'friends' && (
          <>
            {/* Search bar */}
            <div className="relative mb-5">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users by username…"
                className="w-full max-w-lg rounded-full pl-10 pr-4 py-3 text-[14px] text-stone-700 font-sans outline-none"
                style={{ background: colors.warmFillStrong, color: colors.interestPillText, ['--placeholder-color' as string]: colors.interestPillText }}
              />
            </div>

            {showingSearch ? (
              <div className="flex flex-col gap-4">
                {searching && <p className="text-sm text-stone-400 font-sans">Searching…</p>}
                {!searching && searchResults.length === 0 && (
                  <p className="text-sm text-stone-400 font-sans">No users found.</p>
                )}
                {searchResults.map((u) => {
                  const alreadyFriend = friends.some(f => f.id === u.id)
                  const requestSent = sentRequestIds.has(u.id)
                  return (
                    <div key={u.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-5">
                        <img src={avatarFor(u)} alt={u.username ?? ''} className="w-12 h-12 rounded-full object-cover" />
                        <span className="text-[16px] text-black font-sans">{u.username ?? 'Unknown'}</span>
                      </div>
                      {alreadyFriend ? (
                        <span className="text-[14px] text-stone-400 font-sans">Already friends</span>
                      ) : requestSent ? (
                        <span className="text-[14px] text-stone-400 font-sans px-4 py-2">Sent</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleSendRequest(u.id)}
                          disabled={actionLoading === u.id}
                          className="cursor-pointer flex items-center gap-1.5 bg-black text-white text-[14px] font-sans px-4 py-2 rounded-full hover:opacity-80 transition disabled:opacity-50"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          {actionLoading === u.id ? 'Sending…' : 'Add'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {loading && <LoadingSpinner size="sm" label="Loading..." />}
                {!loading && friends.length === 0 && (
                  <div className="flex flex-col items-center gap-3 py-12 text-center">
                    <Users className="h-10 w-10" style={{ color: colors.warmBorder }} strokeWidth={1.5} />
                    <p className="text-[15px] font-semibold text-stone-500 font-sans">No friends yet</p>
                    <p className="text-sm text-stone-400 font-sans">Search for users above to add them.</p>
                  </div>
                )}
                {friends.map((f) => (
                  <div key={f.id} className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onNavigateToCalendar(f.id)}
                      className="cursor-pointer flex items-center gap-5 hover:opacity-80 transition"
                    >
                      <img src={avatarFor(f)} alt={f.username ?? ''} className="w-12 h-12 rounded-full object-cover" />
                      <span className="text-[16px] text-black font-sans">{f.username ?? 'Unknown'}</span>
                    </button>
                    <div className="flex items-center gap-3">
                      <span className="bg-black text-white text-[14px] font-sans px-4 py-2 rounded-full">Friend</span>
                      <button
                        type="button"
                        onClick={() => void handleRemove(f.id)}
                        disabled={actionLoading === f.id}
                        className="cursor-pointer text-[13px] text-stone-400 hover:text-red-500 transition disabled:opacity-50 font-sans"
                      >
                        {actionLoading === f.id ? '…' : 'Remove'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {view === 'requests' && (
          <div className="flex flex-col gap-4">
            {loading && <p className="text-sm text-stone-400 font-sans">Loading…</p>}
            {!loading && requests.length === 0 && (
              <div className="flex flex-col items-center gap-3 py-12 text-center">
                <UserPlus className="h-10 w-10" style={{ color: colors.warmBorder }} strokeWidth={1.5} />
                <p className="text-[15px] font-semibold text-stone-500 font-sans">No pending requests</p>
              </div>
            )}
            {requests.map((r) => (
              <div key={r.id} className="flex items-center justify-between">
                <div className="flex items-center gap-5">
                  <img src={avatarFor(r)} alt={r.username ?? ''} className="w-12 h-12 rounded-full object-cover" />
                  <span className="text-[16px] text-black font-sans">{r.username ?? 'Unknown'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDecline(r.id)}
                    disabled={actionLoading === r.id}
                    className="cursor-pointer text-[14px] text-stone-600 font-sans px-4 py-2 rounded-full transition disabled:opacity-50"
                    onMouseEnter={e => (e.currentTarget.style.background = colors.warmFill)}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}
                  >
                    Ignore
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleAccept(r.id)}
                    disabled={actionLoading === r.id}
                    className="cursor-pointer bg-black text-white text-[14px] font-sans px-4 py-2.5 rounded-full hover:opacity-80 transition disabled:opacity-50"
                  >
                    {actionLoading === r.id ? '…' : 'Accept'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Neighborhood combobox ────────────────────────────────────────────────────

function NeighborhoodCombobox({ value, onChange, options }: {
  value: string; onChange: (v: string) => void; options: readonly string[]
}) {
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const filtered = useMemo(
    () => value.trim() === '' ? [] : options.filter((o) => o.toLowerCase().includes(value.trim().toLowerCase())),
    [value, options],
  )

  useEffect(() => { setHighlight(0) }, [filtered.length])

  const pick = (opt: string) => { onChange(opt); setOpen(false) }

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || filtered.length === 0) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => Math.min(h + 1, filtered.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (filtered[highlight]) pick(filtered[highlight]) }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={handleKey}
        placeholder="Search neighborhood…"
        className="w-full text-[15px] text-black font-sans bg-transparent border-none outline-none"
      />
      {open && filtered.length > 0 && (
        <ul ref={listRef} className="absolute left-0 top-full z-50 mt-1 max-h-44 w-64 overflow-auto rounded-xl bg-white shadow-lg" style={{ border: `1px solid ${colors.warmBorder}` }}>
          {filtered.map((opt, i) => (
            <li key={opt} onMouseDown={() => pick(opt)}
              className="cursor-pointer px-3 py-2 text-sm font-sans"
              style={i === highlight ? { background: colors.warmFill } : {}}>
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default Profile