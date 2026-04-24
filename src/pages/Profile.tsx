import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

type TabKey = 'saved' | 'preferences' | 'demographics' | 'settings'

const mockUser = {
  name: 'Kyle Wong',
  username: '@kylewxng',
  email: 'kylewxng06@gmail.com',
  phone: '+1 (213) 555-0199',
  avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=Kyle%20Wong',
  joined: 'April 2026',
  attended: '3 days ago',
  location: 'Los Angeles, CA',
  status: 'Active',
  tags: ['Outdoors', 'Live Music', 'Foodie'],
}

const mockSavedEvents = [
  {
    id: 1,
    title: 'Sunday Beach Run · Santa Monica',
    date: 'Sun, Apr 26 · 7:30 AM',
    location: 'Santa Monica Pier',
    tags: ['Fitness', 'Outdoors', 'Morning'],
    score: 94,
  },
  {
    id: 2,
    title: 'Echo Park Night Market',
    date: 'Fri, May 1 · 6:00 PM',
    location: 'Echo Park Lake',
    tags: ['Food', 'Community', 'Night'],
    score: 88,
  },
  {
    id: 3,
    title: 'DTLA Rooftop Jazz',
    date: 'Sat, May 2 · 8:00 PM',
    location: 'The Perch, DTLA',
    tags: ['Music', 'Rooftop', 'Chill'],
    score: 81,
  },
  {
    id: 4,
    title: 'Griffith Observatory Stargazing',
    date: 'Sat, May 9 · 9:30 PM',
    location: 'Griffith Park',
    tags: ['Outdoors', 'Science', 'Date Night'],
    score: 77,
  },
]

const mockPreferences = {
  vibes: ['Outdoors', 'Live Music', 'Foodie', 'Art', 'Fitness'],
  radiusMiles: 15,
  priceRange: '$ – $$',
  daysOfWeek: ['Fri', 'Sat', 'Sun'],
  notifications: {
    email: true,
    push: true,
    sms: false,
  },
}

const mockDemographics = {
  age: 21,
  pronouns: 'he/him',
  gender: 'Male',
  neighborhood: 'Koreatown',
  occupation: 'Software Engineer',
  interests: ['Basketball', 'Coffee', 'Photography', 'Hiking'],
}

const mockSettings = {
  email: 'kylewxng06@gmail.com',
  username: 'kylewxng',
  legalName: 'Kyle Wong',
  phone: '+1 (213) 555-0199',
  colorMode: 'System',
  notifications: {
    email: true,
    push: true,
    sms: false,
  },
}

function Profile() {
  const [tab, setTab] = useState<TabKey>('saved')
  const { user } = useAuth()
  const userEmail = user?.email ?? 'Guest'
  const userAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userEmail)}`

  return (
    <section className="mx-auto max-w-7xl px-6 py-8 grid grid-cols-1 md:grid-cols-[260px_1fr] gap-8">
      <Sidebar tab={tab} setTab={setTab} userEmail={userEmail} userAvatar={userAvatar} />

      <div>
        <ProfileHeader userEmail={userEmail} userAvatar={userAvatar} />
        <div className="mt-8">
          {tab === 'saved' && <SavedEventsTab />}
          {tab === 'preferences' && <PreferencesTab />}
          {tab === 'demographics' && <DemographicsTab />}
          {tab === 'settings' && <SettingsTab userEmail={userEmail} />}
        </div>
      </div>
    </section>
  )
}

function Sidebar({
  tab,
  setTab,
  userEmail,
  userAvatar,
}: {
  tab: TabKey
  setTab: (t: TabKey) => void
  userEmail: string
  userAvatar: string
}) {
  return (
    <aside className="md:sticky md:top-24 md:self-start bg-white border border-gray-200 rounded-2xl p-4 flex flex-col gap-1">
      <div className="flex items-center gap-3 p-2 rounded-xl bg-gray-50 border border-gray-200">
        <img
          src={userAvatar}
          alt={userEmail}
          className="w-10 h-10 rounded-full bg-white border border-gray-200"
        />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-gray-900 truncate">
            {userEmail}
          </div>
        </div>
      </div>

      <div className="px-2 pt-4 pb-1 text-[11px] uppercase tracking-wide text-gray-400">
        Profile
      </div>

      <SidebarItem
        active={tab === 'saved'}
        onClick={() => setTab('saved')}
        label="Saved Events"
        icon={
          <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" />
        }
      />
      <SidebarItem
        active={tab === 'preferences'}
        onClick={() => setTab('preferences')}
        label="Preferences"
        icon={
          <path d="M12 8a4 4 0 1 0 4 4 4 4 0 0 0-4-4Zm9 4a9 9 0 0 0-.2-1.8l2-1.6-2-3.4-2.4.9a9 9 0 0 0-3.1-1.8L15 2h-4l-.3 2.3a9 9 0 0 0-3.1 1.8L5.2 5.2l-2 3.4 2 1.6A9 9 0 0 0 3 12a9 9 0 0 0 .2 1.8l-2 1.6 2 3.4 2.4-.9a9 9 0 0 0 3.1 1.8L9 22h4l.3-2.3a9 9 0 0 0 3.1-1.8l2.4.9 2-3.4-2-1.6A9 9 0 0 0 21 12Z" />
        }
      />
      <SidebarItem
        active={tab === 'demographics'}
        onClick={() => setTab('demographics')}
        label="Demographics"
        icon={
          <path d="M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm0 2c-2.7 0-8 1.3-8 4v3h10v-3c0-1 .4-1.8 1-2.5A14 14 0 0 0 8 13Zm8 0c-.6 0-1.3 0-2 .1 1.2.9 2 2.2 2 3.9v3h8v-3c0-2.7-5.3-4-8-4Z" />
        }
      />

      <div className="px-2 pt-4 pb-1 text-[11px] uppercase tracking-wide text-gray-400 mt-2 border-t border-gray-100">
        Account
      </div>

      <SidebarItem
        active={tab === 'settings'}
        onClick={() => setTab('settings')}
        label="Settings"
        icon={
          <path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4.9a7.5 7.5 0 0 0-1.7-1l-.3-2.6h-4l-.3 2.6a7.5 7.5 0 0 0-1.7 1l-2.4-.9-2 3.4L4.6 11a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-.9a7.5 7.5 0 0 0 1.7 1l.3 2.6h4l.3-2.6a7.5 7.5 0 0 0 1.7-1l2.4.9 2-3.4ZM12 15a3 3 0 1 1 3-3 3 3 0 0 1-3 3Z" />
        }
      />
    </aside>
  )
}

function SidebarItem({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean
  onClick: () => void
  label: string
  icon: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`flex cursor-pointer items-center gap-3 px-3 py-2 rounded-lg text-sm transition text-left ${
        active
          ? 'bg-gray-900 text-white'
          : 'text-gray-700 hover:bg-gray-100'
      }`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-4 h-4 shrink-0"
      >
        {icon}
      </svg>
      {label}
    </button>
  )
}

function ProfileHeader({
  userEmail,
  userAvatar,
}: {
  userEmail: string
  userAvatar: string
}) {
  return (
    <div>
      <div className="flex items-start gap-5">
        <img
          src={userAvatar}
          alt={userEmail}
          className="w-20 h-20 rounded-full bg-gray-100 border border-gray-200"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold text-gray-900">
              {userEmail}
            </h1>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {mockUser.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">{mockUser.location}</p>
          <p className="mt-1 text-xs text-gray-400">
            Joined {mockUser.joined} · Attended {mockUser.attended}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {mockUser.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs text-gray-700 bg-gray-100 rounded-full px-3 py-1"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <ContactChip
              icon={
                <path d="M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm0 2v.5l8 4.5 8-4.5V8H4Z" />
              }
              value={userEmail}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function ContactChip({
  icon,
  value,
}: {
  icon: React.ReactNode
  value: string
}) {
  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-4 h-4 text-gray-400"
      >
        {icon}
      </svg>
      {value}
    </div>
  )
}

function SavedEventsTab() {
  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">
        Saved Events
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {mockSavedEvents.map((event) => (
          <article
            key={event.id}
            className="rounded-2xl border border-gray-200 p-5 hover:shadow-sm transition bg-white"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-medium text-gray-900">{event.title}</h3>
              <span className="shrink-0 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium px-2 py-0.5 border border-emerald-100">
                {event.score}%
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-500">{event.date}</p>
            <p className="text-sm text-gray-500">{event.location}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {event.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs text-gray-600 bg-gray-100 rounded-full px-2 py-0.5"
                >
                  {tag}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

function PreferencesTab() {
  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Preferences</h2>
      <div className="space-y-6">
        <Row label="Vibes">
          <div className="flex flex-wrap gap-2">
            {mockPreferences.vibes.map((v) => (
              <span
                key={v}
                className="text-xs bg-gray-900 text-white rounded-full px-3 py-1"
              >
                {v}
              </span>
            ))}
          </div>
        </Row>

        <Row label="Search radius">
          <span className="text-sm text-gray-700">
            {mockPreferences.radiusMiles} miles
          </span>
        </Row>

        <Row label="Price range">
          <span className="text-sm text-gray-700">
            {mockPreferences.priceRange}
          </span>
        </Row>

        <Row label="Preferred days">
          <div className="flex gap-2">
            {mockPreferences.daysOfWeek.map((d) => (
              <span
                key={d}
                className="text-xs text-gray-700 bg-gray-100 rounded-md px-2 py-1"
              >
                {d}
              </span>
            ))}
          </div>
        </Row>

        <Row label="Notifications">
          <ul className="text-sm text-gray-700 space-y-1">
            <li>Email: {mockPreferences.notifications.email ? 'On' : 'Off'}</li>
            <li>Push: {mockPreferences.notifications.push ? 'On' : 'Off'}</li>
            <li>SMS: {mockPreferences.notifications.sms ? 'On' : 'Off'}</li>
          </ul>
        </Row>
      </div>
    </div>
  )
}

function DemographicsTab() {
  const rows: Array<[string, string | number]> = [
    ['Age', mockDemographics.age],
    ['Pronouns', mockDemographics.pronouns],
    ['Gender', mockDemographics.gender],
    ['Neighborhood', mockDemographics.neighborhood],
    ['Occupation', mockDemographics.occupation],
  ]

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">
        Demographics
      </h2>
      <div className="space-y-6">
        <div className="rounded-2xl border border-gray-200 divide-y divide-gray-200 overflow-hidden">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="flex items-center justify-between px-5 py-3 text-sm"
            >
              <span className="text-gray-500">{label}</span>
              <span className="text-gray-900 font-medium">{value}</span>
            </div>
          ))}
        </div>

        <Row label="Interests">
          <div className="flex flex-wrap gap-2">
            {mockDemographics.interests.map((i) => (
              <span
                key={i}
                className="text-xs text-gray-700 bg-gray-100 rounded-full px-3 py-1"
              >
                {i}
              </span>
            ))}
          </div>
        </Row>
      </div>
    </div>
  )
}

function SettingsTab({ userEmail }: { userEmail: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Settings</h2>

      <div className="rounded-2xl border border-gray-200 divide-y divide-gray-200 overflow-hidden bg-white">
        <SettingRow label="Email" value={userEmail} actionLabel="Change" />
        <SettingRow label="Username" value={mockSettings.username} actionLabel="Change" />
        <SettingRow label="Legal name" value={mockSettings.legalName} actionLabel="Edit" />
        <SettingRow label="Phone number" value={mockSettings.phone} actionLabel="Edit" />
        <SettingRow label="Password" value="••••••••" actionLabel="Change" />
        <SettingRow
          label="Color mode"
          value={mockSettings.colorMode}
          actionLabel="Change"
        />
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">
          Notifications
        </h3>
        <div className="rounded-2xl border border-gray-200 divide-y divide-gray-200 overflow-hidden bg-white">
          <ToggleRow label="Email notifications" enabled={mockSettings.notifications.email} />
          <ToggleRow label="Push notifications" enabled={mockSettings.notifications.push} />
          <ToggleRow label="SMS notifications" enabled={mockSettings.notifications.sms} />
        </div>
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
        <div className="text-gray-500">{label}</div>
        <div className="text-gray-900 font-medium">{value}</div>
      </div>
      <button className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
        {actionLabel}
      </button>
    </div>
  )
}

function ToggleRow({ label, enabled }: { label: string; enabled: boolean }) {
  return (
    <div className="flex items-center justify-between px-5 py-4 text-sm">
      <span className="text-gray-900">{label}</span>
      <span
        className={`inline-flex w-10 h-6 rounded-full p-0.5 transition ${
          enabled ? 'bg-gray-900' : 'bg-gray-200'
        }`}
      >
        <span
          className={`w-5 h-5 rounded-full bg-white shadow transition ${
            enabled ? 'translate-x-4' : ''
          }`}
        />
      </span>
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
    <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-8">
      <div className="w-40 text-sm text-gray-500">{label}</div>
      <div className="flex-1">{children}</div>
    </div>
  )
}

export default Profile
