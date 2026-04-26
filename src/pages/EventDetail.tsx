import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api'

type Event = {
  id: string
  title: string
  date: string
  cost: number
  description: string | null
  location: string | null
  category: string | null
  created_at: string
}

function formatEventDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function EventDetail() {
  const { id } = useParams()
  const [event, setEvent] = useState<Event | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      setError('Missing event ID.')
      setIsLoading(false)
      return
    }

    const controller = new AbortController()
    setIsLoading(true)
    setError(null)

    api
      .get<Event>(`/events/${id}`, { signal: controller.signal })
      .then((response) => {
        setEvent(response.data)
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return
        console.error(requestError)
        setEvent(null)
        setError("That event couldn't be loaded from the backend.")
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [id])

  if (isLoading) {
    return (
      <section className="mx-auto max-w-5xl px-6 py-10 md:py-14">
        <div className="rounded-3xl border border-gray-200 bg-white p-10 text-center shadow-sm">
          <p className="text-sm text-gray-500">Loading event...</p>
        </div>
      </section>
    )
  }

  if (error || !event) {
    return (
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="rounded-3xl border border-gray-200 bg-white p-10 text-center shadow-sm">
          <p className="text-lg font-semibold text-gray-900">Event not found</p>
          <p className="mt-2 text-sm text-gray-500">
            {error ?? "That event ID doesn't match a backend event."}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Back to Home
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-5xl px-6 py-10 md:py-14">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-800"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-4 w-4"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </Link>

      <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-slate-100 via-white to-red-50 px-6 py-10 md:px-10 md:py-12">
          <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
            {event.category ?? 'Event'}
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-gray-900 md:text-5xl">
            {event.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-gray-600">
            {event.description ?? 'More details coming soon.'}
          </p>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:p-10">
          <div className="space-y-4 text-sm text-gray-600">
            <DetailRow label="Date" value={formatEventDate(event.date)} />
            <DetailRow label="Location" value={event.location ?? 'Location TBA'} />
            <DetailRow label="Cost" value={`$${event.cost.toFixed(2)}`} />
          </div>

          <div className="w-full rounded-2xl border border-gray-200 bg-gray-50 p-5 md:w-72">
            <p className="text-lg font-semibold text-gray-900">Join this event</p>
            <p className="mt-1 text-sm text-gray-500">
              Save it so you can come back later.
            </p>
            <button className="mt-5 w-full cursor-pointer rounded-full bg-red-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-red-700">
              Save Event
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-[0.14em] text-gray-400">
        {label}
      </div>
      <div className="mt-1 text-base text-gray-900">{value}</div>
    </div>
  )
}

export default EventDetail
