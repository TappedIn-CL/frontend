import { useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Laugh,
  Leaf,
  MapPin,
  Moon,
  Music,
  Palette,
  Search,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { Slider } from './ui/slider'

const CATEGORIES = [
  { id: 'All', icon: null, color: '' },
  { id: 'Music', icon: Music, color: '#E63946' },
  { id: 'Nightlife', icon: Moon, color: '#9D4EDD' },
  { id: 'Sports', icon: Flame, color: '#F77F00' },
  { id: 'Food & Drink', icon: UtensilsCrossed, color: '#06A77D' },
  { id: 'Arts', icon: Palette, color: '#0077B6' },
  { id: 'Comedy', icon: Laugh, color: '#F9C74F' },
  { id: 'Wellness', icon: Leaf, color: '#52B788' },
  { id: 'Networking', icon: Users, color: '#577590' },
] as const

type CategoryId = typeof CATEGORIES[number]['id']

export interface FilterState {
  category: CategoryId
  priceMin: number
  priceMax: number
  showFreeOnly: boolean
  dateFrom: string | null
  dateTo: string | null
  location: string
}

interface FilterModalProps {
  open: boolean
  onClose: () => void
  onSave: (filters: FilterState) => void
  initial?: Partial<FilterState>
}

export const MAX_PRICE = 1000

const MOCK_LOCATIONS = [
  { id: '1', name: 'Modern Arts Center', area: 'Downtown district', distance: '2.5 km away' },
  { id: '2', name: 'Modernism Museum', area: 'Westside', distance: '4.1 km away' },
  { id: '3', name: 'Moderne Cafe', area: 'Silver Lake', distance: '6.8 km away' },
  { id: '4', name: 'Venice Beach', area: 'Westside', distance: '12 km away' },
  { id: '5', name: 'Griffith Observatory', area: 'Los Feliz', distance: '8.5 km away' },
]

function toIso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function fromIso(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function formatLong(iso: string | null) {
  if (!iso) return ''
  return fromIso(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
}

function getCalendarDays(year: number, month: number) {
  const startDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const days: { date: Date; isCurrentMonth: boolean }[] = []
  for (let i = startDay - 1; i >= 0; i--) {
    days.push({ date: new Date(year, month, -i), isCurrentMonth: false })
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push({ date: new Date(year, month, i), isCurrentMonth: true })
  }
  while (days.length < 42) {
    const i = days.length - startDay - daysInMonth + 1
    days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false })
  }
  return days
}

export default function FilterModal({ open, onClose, onSave, initial }: FilterModalProps) {
  const [category, setCategory] = useState<CategoryId>(initial?.category ?? 'All')
  const [priceMin, setPriceMin] = useState(initial?.priceMin ?? 0)
  const [priceMax, setPriceMax] = useState(initial?.priceMax ?? MAX_PRICE)
  const [showFreeOnly, setShowFreeOnly] = useState(initial?.showFreeOnly ?? false)
  const [dateFrom, setDateFrom] = useState<string | null>(initial?.dateFrom ?? null)
  const [dateTo, setDateTo] = useState<string | null>(initial?.dateTo ?? null)
  const [location, setLocation] = useState(initial?.location ?? '')
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const seed = initial?.dateFrom ? fromIso(initial.dateFrom) : new Date()
    return new Date(seed.getFullYear(), seed.getMonth(), 1)
  })

  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const handleDayClick = (date: Date) => {
    const iso = toIso(date)
    if (!dateFrom || (dateFrom && dateTo)) {
      setDateFrom(iso)
      setDateTo(null)
      return
    }
    if (dateFrom && !dateTo) {
      const from = fromIso(dateFrom)
      if (date < from) setDateFrom(iso)
      else setDateTo(iso)
    }
  }

  const days = getCalendarDays(calendarMonth.getFullYear(), calendarMonth.getMonth())
  const monthLabel = calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  const locationResults = location.trim().length > 0
    ? MOCK_LOCATIONS.filter((loc) => loc.name.toLowerCase().includes(location.trim().toLowerCase()))
    : []

  const handleSave = () => {
    onSave({ category, priceMin, priceMax, showFreeOnly, dateFrom, dateTo, location })
    onClose()
  }

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose()
  }

  return (
    <div ref={overlayRef} onClick={handleOverlayClick} className="filter-overlay">
      <div className="filter-sheet" role="dialog" aria-modal="true" aria-label="Filters">
        <div className="filter-header">
          <h2 className="filter-title">Filters</h2>
        </div>
        <div className="filter-divider" />

        <div className="filter-content">
          {/* Category */}
          <div className="filter-section">
            <h3 className="filter-section-title">Category</h3>
            <div className="filter-cat-row">
              {CATEGORIES.map(({ id, icon: Icon, color }) => {
                const isActive = category === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCategory(id)}
                    className={`filter-cat-pill ${isActive ? 'filter-cat-pill--active' : ''}`}
                    aria-pressed={isActive}
                  >
                    {Icon && <Icon size={15} color={isActive ? '#fff' : color} />}
                    <span>{id}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Price range */}
          <div className="filter-section">
            <h3 className="filter-section-title">Price range</h3>
            <div className="filter-slider-wrap">
              <Slider
                variant="filter"
                min={0}
                max={MAX_PRICE}
                step={1}
                value={[priceMin, priceMax]}
                onValueChange={([min, max]) => { setPriceMin(min); setPriceMax(max) }}
              />
            </div>
            <div className="filter-grid-2">
              <div className="filter-field">
                <label className="filter-field-label">From</label>
                <div className="filter-field-box">${priceMin}</div>
              </div>
              <div className="filter-field">
                <label className="filter-field-label">To</label>
                <div className="filter-field-box">${priceMax}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowFreeOnly((v) => !v)}
              className="filter-toggle-row"
              aria-pressed={showFreeOnly}
            >
              <span className={`filter-toggle ${showFreeOnly ? 'filter-toggle--on' : ''}`}>
                <span className="filter-toggle-dot" />
              </span>
              <span className="filter-toggle-label">Show free events only</span>
            </button>
          </div>

          {/* Date */}
          <div className="filter-section">
            <h3 className="filter-section-title">Date</h3>
            <div className="filter-grid-2">
              <div className="filter-field">
                <label className="filter-field-label">From</label>
                <div className={`filter-field-box ${!dateFrom ? 'filter-field-box--empty' : ''}`}>
                  {formatLong(dateFrom) || 'Select date'}
                </div>
              </div>
              <div className="filter-field">
                <label className="filter-field-label">To</label>
                <div className={`filter-field-box ${!dateTo ? 'filter-field-box--empty' : ''}`}>
                  {formatLong(dateTo) || 'Select date'}
                </div>
              </div>
            </div>

            <div className="filter-calendar">
              <div className="filter-calendar-nav">
                <button
                  type="button"
                  onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                  aria-label="Previous month"
                  className="filter-calendar-arrow"
                >
                  <ChevronLeft size={20} />
                </button>
                <span className="filter-calendar-month">{monthLabel}</span>
                <button
                  type="button"
                  onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                  aria-label="Next month"
                  className="filter-calendar-arrow"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
              <div className="filter-calendar-grid">
                {days.map(({ date, isCurrentMonth }, i) => {
                  const iso = toIso(date)
                  const isSelected = iso === dateFrom || iso === dateTo
                  const cls = [
                    'filter-day',
                    !isCurrentMonth ? 'filter-day--muted' : '',
                    isSelected ? 'filter-day--selected' : '',
                  ].filter(Boolean).join(' ')
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleDayClick(date)}
                      className={cls}
                    >
                      <span className="filter-day-inner">{date.getDate()}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="filter-section">
            <h3 className="filter-section-title">Location</h3>
            <div className="filter-location-input">
              <Search size={18} className="filter-location-icon" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Search location"
              />
            </div>
            {locationResults.length > 0 && (
              <div className="filter-location-results">
                <div className="filter-location-results-label">RESULTS</div>
                {locationResults.map((result) => (
                  <button
                    key={result.id}
                    type="button"
                    onClick={() => setLocation(result.name)}
                    className="filter-location-result"
                  >
                    <div className="filter-location-pin">
                      <MapPin size={18} />
                    </div>
                    <div className="filter-location-text">
                      <div className="filter-location-name">{result.name}</div>
                      <div className="filter-location-meta">{result.area} · {result.distance}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="filter-footer">
          <button type="button" onClick={handleSave} className="filter-save-btn">
            Save
          </button>
        </div>
      </div>

      <style>{`
        .filter-overlay {
          position: fixed;
          inset: 0;
          z-index: 60;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.35);
          backdrop-filter: blur(3px);
          padding: 16px;
          animation: filterFadeIn 0.15s ease;
        }

        .filter-sheet {
          width: 100%;
          max-width: 480px;
          max-height: min(860px, 92vh);
          background: #fff;
          border-radius: 24px;
          display: flex;
          flex-direction: column;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.18);
          animation: filterPopIn 0.2s cubic-bezier(0.34, 1.4, 0.64, 1);
          overflow: hidden;
        }

        .filter-header {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 22px 20px 18px;
          flex-shrink: 0;
        }
        .filter-title {
          font-size: 20px;
          font-weight: 700;
          color: #000;
          margin: 0;
          letter-spacing: -0.01em;
        }

        .filter-divider {
          height: 1px;
          background: #e5e7eb;
          flex-shrink: 0;
        }

        .filter-content {
          flex: 1;
          overflow-y: auto;
          padding: 4px 0 8px;
        }

        .filter-section {
          padding: 18px 22px;
        }
        .filter-section-title {
          font-size: 18px;
          font-weight: 700;
          color: #000;
          margin: 0 0 14px;
          letter-spacing: -0.01em;
        }

        /* Category pills */
        .filter-cat-row {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          padding: 2px 0 6px;
          scrollbar-width: none;
        }
        .filter-cat-row::-webkit-scrollbar { display: none; }

        .filter-cat-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border: 1.5px solid #d4d4d4;
          border-radius: 9999px;
          background: #fff;
          font-size: 14px;
          font-weight: 600;
          color: #000;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.15s, border-color 0.15s, color 0.15s;
        }
        .filter-cat-pill:hover { border-color: #888; }
        .filter-cat-pill--active {
          background: #000;
          color: #fff;
          border-color: #000;
        }

        /* Price slider area */
        .filter-slider-wrap {
          padding: 6px 4px 14px;
        }

        /* From/To grid */
        .filter-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }
        .filter-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .filter-field-label {
          font-size: 14px;
          font-weight: 600;
          color: #000;
          letter-spacing: -0.005em;
        }
        .filter-field-box {
          border: 1.5px solid #000;
          border-radius: 12px;
          padding: 11px 16px;
          font-size: 15px;
          font-weight: 500;
          color: #000;
          background: #fff;
          min-height: 44px;
          display: flex;
          align-items: center;
        }
        .filter-field-box--empty { color: #b0b0b0; font-weight: 400; }

        /* Toggle */
        .filter-toggle-row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 18px;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
        }
        .filter-toggle {
          position: relative;
          width: 46px;
          height: 24px;
          border-radius: 9999px;
          background: #1c1917;
          flex-shrink: 0;
          transition: background 0.18s;
        }
        .filter-toggle--on { background: #1c1917; }
        .filter-toggle-dot {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #fff;
          transition: left 0.18s cubic-bezier(0.32, 0.72, 0, 1);
        }
        .filter-toggle--on .filter-toggle-dot { left: 25px; }
        .filter-toggle-label {
          font-size: 15px;
          font-weight: 500;
          color: #000;
        }

        /* Calendar */
        .filter-calendar { margin-top: 18px; }
        .filter-calendar-nav {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 28px;
          margin-bottom: 14px;
        }
        .filter-calendar-arrow {
          background: none;
          border: none;
          cursor: pointer;
          color: #000;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: background 0.15s;
        }
        .filter-calendar-arrow:hover { background: #f3f4f6; }
        .filter-calendar-month {
          font-size: 16px;
          font-weight: 600;
          min-width: 130px;
          text-align: center;
          letter-spacing: -0.005em;
        }
        .filter-calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 2px;
        }
        .filter-day {
          aspect-ratio: 1;
          background: transparent;
          border: none;
          padding: 6px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .filter-day-inner {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 14px;
          font-size: 17px;
          font-weight: 500;
          color: #000;
          transition: background 0.12s, color 0.12s;
        }
        .filter-day:hover .filter-day-inner { background: #f4f4f4; }
        .filter-day--muted .filter-day-inner { color: #d4d4d4; }
        .filter-day--muted:hover .filter-day-inner { background: #fafafa; }
        .filter-day--selected .filter-day-inner {
          background: #000;
          color: #fff;
        }
        .filter-day--selected:hover .filter-day-inner { background: #000; }

        /* Location */
        .filter-location-input {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 14px;
          border: 1.5px solid #000;
          border-radius: 14px;
          background: #fff;
        }
        .filter-location-icon { color: #000; flex-shrink: 0; }
        .filter-location-input input {
          flex: 1;
          border: 0;
          outline: 0;
          background: transparent;
          font-size: 16px;
          font-weight: 500;
          color: #000;
          padding: 4px 0;
        }
        .filter-location-input input::placeholder { color: #b0b0b0; font-weight: 400; }

        .filter-location-results { margin-top: 16px; }
        .filter-location-results-label {
          font-size: 11px;
          font-weight: 700;
          color: #b0b0b0;
          letter-spacing: 0.06em;
          margin-bottom: 10px;
        }
        .filter-location-result {
          display: flex;
          align-items: center;
          gap: 14px;
          width: 100%;
          padding: 8px 4px;
          background: transparent;
          border: 0;
          cursor: pointer;
          text-align: left;
          border-radius: 8px;
          transition: background 0.12s;
        }
        .filter-location-result:hover { background: #f8f8f8; }
        .filter-location-pin {
          width: 38px;
          height: 38px;
          border: 1.5px solid #000;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: #000;
        }
        .filter-location-name {
          font-size: 15px;
          font-weight: 700;
          color: #000;
        }
        .filter-location-meta {
          font-size: 13px;
          color: #b0b0b0;
          margin-top: 2px;
        }

        /* Footer */
        .filter-footer {
          flex-shrink: 0;
          padding: 14px 22px 22px;
          display: flex;
          justify-content: center;
          border-top: 1px solid #f0f0f0;
        }
        .filter-save-btn {
          background: #000;
          color: #fff;
          border: 0;
          border-radius: 9999px;
          padding: 14px 56px;
          font-size: 17px;
          font-weight: 700;
          cursor: pointer;
          letter-spacing: -0.005em;
          transition: background 0.15s, transform 0.12s;
        }
        .filter-save-btn:hover { background: #2a2a2a; }
        .filter-save-btn:active { transform: scale(0.98); }

        @keyframes filterFadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes filterPopIn {
          from { transform: scale(0.94); opacity: 0 }
          to   { transform: scale(1);    opacity: 1 }
        }
      `}</style>
    </div>
  )
}
