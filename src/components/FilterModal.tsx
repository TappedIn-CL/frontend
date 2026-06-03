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
    </div>
  )
}
