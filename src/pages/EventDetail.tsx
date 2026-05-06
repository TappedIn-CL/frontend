import { Link, useNavigate, useParams } from 'react-router-dom'
import { mockEvents } from '../data/mockEvents'

function EventDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const event = mockEvents.find((e) => e.id === Number(id))

  if (!event) {
    return (
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="rounded-3xl border border-gray-200 bg-white p-10 text-center shadow-sm">
          <p className="text-lg font-semibold text-gray-900">Event not found</p>
          <p className="mt-2 text-sm text-gray-700">
            That event ID doesn't match any mock events.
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

  const [main, ...thumbs] = event.images

  return (
    <section className="mx-auto max-w-5xl px-6 py-10 md:py-14">
      {/* Back link */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-6 inline-flex items-center gap-2 text-sm text-gray-700 transition hover:text-gray-800"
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
      </button>

      {/* Gallery */}
      <div className="grid h-[420px] grid-cols-[1.6fr_1fr] gap-2 overflow-hidden rounded-3xl">
        <img
          src={main}
          alt={event.title}
          className="h-full w-full object-cover"
        />
        <div className="grid grid-cols-2 grid-rows-2 gap-2">
          {thumbs.slice(0, 4).map((src, i) => (
            <img key={i} src={src} alt="" className="h-full w-full object-cover" />
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_auto]">
        <div>
          {/* Title + category */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
              {event.category}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-gray-900 md:text-4xl">
            {event.title}
          </h1>

          {/* Metadata row */}
          <div className="mt-4 flex flex-wrap gap-5 text-sm text-gray-700">
            <span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2Z" />
              </svg>
              {event.date}
            </span>
            <span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21c-4.418 0-8-4.03-8-9a8 8 0 1 1 16 0c0 4.97-3.582 9-8 9Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
              </svg>
              {event.location}
            </span>
            <span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 0 0-5.356-3.765M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a4 4 0 0 1 5.356-3.765M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 0 1 9.288 0M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
              {event.attendees} going
            </span>
          </div>

          <hr className="my-6 border-gray-100" />

          {/* Long description */}
          <p className="text-base leading-8 text-gray-600">{event.longDescription}</p>

          <hr className="my-6 border-gray-100" />

          {/* Tags */}
          <div className="flex flex-wrap gap-2">
            {event.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-sm text-gray-600"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Save card */}
        <div className="w-full md:w-72">
          <div className="sticky top-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-lg font-semibold text-gray-900">Join this event</p>
            <p className="mt-1 text-sm text-gray-700">{event.attendees} people are going</p>
            <button className="mt-5 w-full cursor-pointer rounded-full bg-red-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-red-700">
              Save Event
            </button>
            <p className="mt-3 text-center text-xs text-gray-700">Free · No account required</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default EventDetail
