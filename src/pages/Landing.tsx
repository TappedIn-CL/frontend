import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthModal from '../components/AuthModal'
<<<<<<< mockeventsearch
import { mockEvents } from '../data/mockEvents'
=======
import { useAuth } from '../context/AuthContext'

const mockEvents = [
  {
    id: 1,
    title: 'Silver Lake Sunset Picnic',
    date: 'Thu, Apr 23 · 6:30 PM',
    location: 'Silver Lake Meadow',
    category: 'Outdoors',
    description:
      'An easygoing evening with snacks, live acoustic sets, and a skyline view.',
    attendees: 28,
  },
  {
    id: 2,
    title: 'DTLA Coffee Crawl',
    date: 'Sat, Apr 25 · 10:00 AM',
    location: 'Arts District',
    category: 'Food',
    description:
      'Hop between three local coffee spots and meet other weekend explorers.',
    attendees: 41,
  },
  {
    id: 3,
    title: 'Venice Boardwalk Run Club',
    date: 'Sun, Apr 26 · 8:00 AM',
    location: 'Venice Beach',
    category: 'Fitness',
    description:
      'A social 5K with warmups, ocean air, and a smoothie stop afterward.',
    attendees: 54,
  },
  {
    id: 4,
    title: 'Koreatown Late Night Bites',
    date: 'Fri, May 1 · 8:30 PM',
    location: 'Koreatown',
    category: 'Nightlife',
    description:
      'Try a rotating list of food spots with a group that loves discovering hidden gems.',
    attendees: 33,
  },
]
>>>>>>> main

function Landing() {
  const [query, setQuery] = useState('')
  const [authOpen, setAuthOpen] = useState(false)
  const { session, signOut } = useAuth()

  const filteredEvents = mockEvents.filter((event) =>
    event.title.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <section className="mx-auto max-w-7xl px-6 py-10 md:py-14">
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <div className="overflow-hidden rounded-[2rem] border border-gray-200 bg-gradient-to-br from-slate-100 via-white to-red-50">
        <div className="grid gap-10 px-6 py-10 md:grid-cols-[1.2fr_0.8fr] md:px-10 md:py-12">
          <div>
            <span className="inline-flex rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-slate-800">
              TappedIn Los Angeles
            </span>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-gray-900 md:text-6xl">
              Find your next plan without digging through ten group chats.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-gray-600 md:text-lg">
              Search local hangouts, discover community events, and jump into a
              night that actually feels worth leaving the house for.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {session ? (
                <button
                  onClick={() => void signOut()}
                  className="inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
                >
                  Sign Out
                </button>
              ) : (
                <button
                  onClick={() => setAuthOpen(true)}
                  className="inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
                >
                  Log In
                </button>
              )}
              <Link
                to="/profile"
                className="inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-5 py-3 text-sm font-medium text-red-700 transition hover:border-red-300 hover:bg-red-50"
              >
                View Profile
              </Link>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <StatCard label="Mock events" value="24+" />
              <StatCard label="Neighborhoods" value="12" />
              <StatCard label="This weekend" value="8 live" />
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm backdrop-blur">
            <div className="text-sm font-medium text-gray-900">
              Search upcoming vibes
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Search mock events by title.
            </p>

            <label className="mt-5 block">
              <span className="sr-only">Search events</span>
              <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5 text-gray-400"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
                  />
                </svg>
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by title"
                  className="w-full border-0 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
                />
              </div>
            </label>

            <div className="mt-5 space-y-3">
              {filteredEvents.slice(0, 3).map((event) => (
                <div
                  key={event.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/events/${event.id}`}
                        className="text-sm font-semibold text-gray-900 hover:underline"
                      >
                        {event.title}
                      </Link>
                      <div className="mt-1 text-xs text-gray-500">
                        {event.date}
                      </div>
                    </div>
                    <span className="rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-medium text-red-700">
                      {event.category}
                    </span>
                  </div>
                  <div className="mt-3 text-sm text-gray-600">
                    {event.location}
                  </div>
                </div>
              ))}

              {filteredEvents.length === 0 && (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-sm text-gray-500">
                  No mock events match that search yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-gray-900">
              Upcoming Events
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              A few mock cards to show how discovery could look.
            </p>
          </div>
          <span className="hidden text-sm text-gray-400 md:block">
            {filteredEvents.length} result{filteredEvents.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {filteredEvents.map((event) => (
            <article
              key={event.id}
              className="flex h-full flex-col rounded-3xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                  {event.category}
                </span>
                <span className="text-xs text-gray-400">
                  {event.attendees} going
                </span>
              </div>

              <h3 className="mt-4 text-lg font-semibold text-gray-900">
                <Link to={`/events/${event.id}`} className="hover:underline">
                  {event.title}
                </Link>
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                {event.description}
              </p>

              <div className="mt-5 space-y-2 text-sm text-gray-500">
                <div>{event.date}</div>
                <div>{event.location}</div>
              </div>

              <button className="mt-6 cursor-pointer rounded-full bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700">
                Save Event
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/70 bg-white/80 px-4 py-4 shadow-sm">
      <div className="text-2xl font-semibold tracking-tight text-gray-900">
        {value}
      </div>
      <div className="mt-1 text-sm text-gray-500">{label}</div>
    </div>
  )
}

export default Landing
