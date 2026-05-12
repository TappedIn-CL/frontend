import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { markOnboardingComplete, clearJustRegistered } from '../services/userApi'

type Step = 'info' | 'interests'

const INTERESTS = [
  { id: 'music',      label: 'Music',        emoji: '🎵' },
  { id: 'nightlife',  label: 'Nightlife',    emoji: '🌙' },
  { id: 'sports',     label: 'Sports',       emoji: '🏆' },
  { id: 'food',       label: 'Food & Drink', emoji: '🍽️' },
  { id: 'art',        label: 'Art & Culture',emoji: '🎨' },
  { id: 'comedy',     label: 'Comedy',       emoji: '🎭' },
  { id: 'wellness',   label: 'Wellness',     emoji: '🧘' },
  { id: 'networking', label: 'Networking',   emoji: '🤝' },
  { id: 'shopping',   label: 'Shopping & Fashion', emoji: '🛍️' },
]

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
]
const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 100 }, (_, i) => currentYear - 13 - i)
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

const fieldStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: '12px',
  background: '#EEEEEF',
  border: 'none',
  outline: 'none',
  fontFamily: 'Inter, -apple-system, sans-serif',
  fontSize: '16px',
  color: '#303030',
  width: '100%',
  boxSizing: 'border-box',
}

const selectStyle: React.CSSProperties = {
  ...fieldStyle,
  flex: 1,
  width: 'auto',
  cursor: 'pointer',
}

export default function Onboarding() {
  const { user, isLoading, patchProfile } = useAuth()
  const navigate = useNavigate()

  const [step, setStep] = useState<Step>('info')

  // Step 1 — info
  const [username, setUsername] = useState('')
  const [month, setMonth] = useState('')
  const [day, setDay] = useState('')
  const [year, setYear] = useState('')
  const [gender, setGender] = useState('')

  // Step 2 — interests
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    if (!isLoading && !user) navigate('/', { replace: true })
  }, [isLoading, user, navigate])

  if (isLoading || !user) return null

  const step1Complete = username.trim() && month && day && year && gender.trim()

  const toggleInterest = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleFinish = async () => {
    if (selected.size === 0 || isSaving) return
    setSaveError('')
    setIsSaving(true)
    try {
      const monthNum = String(MONTHS.indexOf(month) + 1).padStart(2, '0')
      const dayNum = day.padStart(2, '0')
      await patchProfile({
        username: username.trim(),
        date_of_birth: `${year}-${monthNum}-${dayNum}`,
        gender: gender.trim(),
        interests: [...selected],
      })
      clearJustRegistered()
      markOnboardingComplete()
      navigate('/', { replace: true })
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 16px',
      fontFamily: 'Inter, -apple-system, sans-serif',
    }}>

      {step === 'info' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px', alignItems: 'center', width: '100%', maxWidth: '490px' }}>
          <h1 style={{ fontSize: '48px', fontWeight: 700, color: '#000', textAlign: 'center', margin: 0, lineHeight: 1.1 }}>
            Lets Get Started
          </h1>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '434px', maxWidth: '100%' }}>
            {/* Username */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '20px', fontWeight: 400, color: '#303030' }}>Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Create a Username"
                style={fieldStyle}
              />
            </div>

            {/* Date of Birth */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '20px', fontWeight: 400, color: '#303030' }}>Date of Birth</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <select value={month} onChange={e => setMonth(e.target.value)} style={selectStyle}>
                  <option value="" disabled>Month</option>
                  {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <select value={day} onChange={e => setDay(e.target.value)} style={selectStyle}>
                  <option value="" disabled>Day</option>
                  {DAYS.map(d => <option key={d} value={String(d)}>{d}</option>)}
                </select>
                <select value={year} onChange={e => setYear(e.target.value)} style={selectStyle}>
                  <option value="" disabled>Year</option>
                  {YEARS.map(y => <option key={y} value={String(y)}>{y}</option>)}
                </select>
              </div>
            </div>

            {/* Gender */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '20px', fontWeight: 400, color: '#303030' }}>Gender</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                {(['Male', 'Female', 'Other'] as const).map(option => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setGender(option)}
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: gender === option ? '#000' : '#EEEEEF',
                      color: gender === option ? '#fff' : '#303030',
                      border: 'none',
                      cursor: 'pointer',
                      fontFamily: 'Inter, -apple-system, sans-serif',
                      fontSize: '16px',
                      fontWeight: gender === option ? 600 : 400,
                      transition: 'background 0.15s, color 0.15s',
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() => { if (step1Complete) setStep('interests') }}
            disabled={!step1Complete}
            style={{
              width: '434px',
              maxWidth: '100%',
              height: '58px',
              borderRadius: '12px',
              background: step1Complete ? '#000' : '#ccc',
              border: 'none',
              cursor: step1Complete ? 'pointer' : 'not-allowed',
              fontSize: '24px',
              fontWeight: 400,
              color: '#fff',
              transition: 'background 0.15s',
            }}
          >
            Continue
          </button>
        </div>

      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px', alignItems: 'center', width: '100%', maxWidth: '490px' }}>
          <h1 style={{ fontSize: '48px', fontWeight: 700, color: '#000', textAlign: 'center', margin: 0, lineHeight: 1.1 }}>
            Select your Interests
          </h1>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 138px)',
            gap: '10px',
          }}>
            {INTERESTS.map(interest => {
              const isSelected = selected.has(interest.id)
              return (
                <button
                  key={interest.id}
                  onClick={() => toggleInterest(interest.id)}
                  style={{
                    width: '138px',
                    height: '138px',
                    borderRadius: '16px',
                    background: isSelected ? '#434343' : '#F5F5F5',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'background 0.15s',
                    padding: '8px',
                  }}
                >
                  <span style={{ fontSize: '38px', lineHeight: 1 }}>{interest.emoji}</span>
                  <span style={{
                    fontFamily: 'Inter, -apple-system, sans-serif',
                    fontSize: '14px',
                    fontWeight: 700,
                    color: isSelected ? '#fff' : '#000',
                    textAlign: 'center',
                    lineHeight: 1.2,
                  }}>
                    {interest.label}
                  </span>
                </button>
              )
            })}
          </div>

          {saveError && (
            <p style={{ color: '#dc2626', fontSize: '14px', textAlign: 'center', margin: 0 }}>
              {saveError}
            </p>
          )}

          <button
            onClick={() => void handleFinish()}
            disabled={selected.size === 0 || isSaving}
            style={{
              width: '434px',
              maxWidth: '100%',
              height: '58px',
              borderRadius: '12px',
              background: selected.size > 0 ? '#000' : '#ccc',
              border: 'none',
              cursor: selected.size > 0 ? 'pointer' : 'not-allowed',
              fontSize: '24px',
              fontWeight: 400,
              color: '#fff',
              transition: 'background 0.15s',
            }}
          >
            {isSaving ? 'Saving…' : 'Continue'}
          </button>
        </div>
      )}

      <style>{`
        input::placeholder { color: #898989; }
        select option[value=""] { color: #898989; }
        select:focus, input:focus { box-shadow: 0 0 0 2px rgba(0,0,0,0.15); }
      `}</style>
    </div>
  )
}
