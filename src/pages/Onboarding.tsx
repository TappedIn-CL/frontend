import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { markOnboardingComplete, clearJustRegistered } from '../services/userApi'
import logoIcon from '../assets/logo-icon.png'

type Step = 'info' | 'interests'

// Categories match the Figma — PNGs go in public/interests/
const INTERESTS = [
  { id: 'comedy',     label: 'Comedy',      img: '/interests/culture.png' },
  { id: 'food',       label: 'Food & Drink', img: '/interests/food.png' },
  { id: 'wellness',   label: 'Wellness',    img: '/interests/wellness.png' },
  { id: 'sports',     label: 'Sports',      img: '/interests/sports.png' },
  { id: 'nightlife',  label: 'Nightlife',   img: '/interests/nightlife.png' },
  { id: 'networking', label: 'Networking',  img: '/interests/networking.png' },
  { id: 'music',      label: 'Music',       img: '/interests/music.png' },
  { id: 'fashion',    label: 'Fashion',     img: '/interests/dates.png' },
  { id: 'arts',       label: 'Arts',        img: '/interests/crafts.png' },
]

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
]
const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 100 }, (_, i) => currentYear - 13 - i)
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

const field: React.CSSProperties = {
  padding: '10px 14px',
  borderRadius: '12px',
  background: '#fff3ec',
  border: '2px solid transparent',
  outline: 'none',
  fontFamily: 'Inter, -apple-system, sans-serif',
  fontSize: '16px',
  color: '#303030',
  width: '100%',
  boxSizing: 'border-box',
  transition: 'border-color 0.18s, background 0.18s, box-shadow 0.18s',
}

export default function Onboarding() {
  const { user, isLoading, patchProfile } = useAuth()
  const navigate = useNavigate()

  const [step, setStep] = useState<Step>('info')

  // Step 1
  const [username, setUsername] = useState('')
  const [month, setMonth] = useState('')
  const [day, setDay] = useState('')
  const [year, setYear] = useState('')
  const [gender, setGender] = useState('')

  // Step 2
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
      if (next.has(id)) next.delete(id); else next.add(id)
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
      background: 'linear-gradient(167.63deg, #ffffff 9%, #fff4eb 88%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 16px',
      fontFamily: 'Inter, -apple-system, sans-serif',
    }}>

      {step === 'info' ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
          style={{ display: 'flex', flexDirection: 'column', gap: '32px', alignItems: 'center', width: '100%', maxWidth: '490px' }}
        >
          {/* Logo + heading */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
            <img src={logoIcon} alt="TappedIn" style={{ width: '72px', height: '72px', objectFit: 'contain' }} />
            <h1 style={{ fontSize: '40px', fontWeight: 700, color: '#000', textAlign: 'center', margin: 0, lineHeight: 1.1, fontFamily: 'Geist, Inter, sans-serif' }}>
              Let's Get Started
            </h1>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '434px', maxWidth: '100%' }}>
            {/* Username */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '20px', fontWeight: 400, color: '#303030' }}>Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Create a Username"
                style={field}
                onFocus={e => { e.currentTarget.style.borderColor = '#f6ad23'; e.currentTarget.style.background = '#fff'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(246,173,35,0.18)' }}
                onBlur={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = '#fff3ec'; e.currentTarget.style.boxShadow = 'none' }}
              />
            </div>

            {/* Date of Birth */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '20px', fontWeight: 400, color: '#303030' }}>Date of Birth</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                {[
                  { value: month, onChange: (v: string) => setMonth(v), placeholder: 'Month', options: MONTHS },
                  { value: day, onChange: (v: string) => setDay(v), placeholder: 'Day', options: DAYS.map(String) },
                  { value: year, onChange: (v: string) => setYear(v), placeholder: 'Year', options: YEARS.map(String) },
                ].map(({ value, onChange, placeholder, options }) => (
                  <select
                    key={placeholder}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    style={{ ...field, flex: 1, width: 'auto', cursor: 'pointer' }}
                    onFocus={e => { e.currentTarget.style.borderColor = '#f6ad23'; e.currentTarget.style.background = '#fff'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(246,173,35,0.18)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = '#fff3ec'; e.currentTarget.style.boxShadow = 'none' }}
                  >
                    <option value="" disabled>{placeholder}</option>
                    {options.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                ))}
              </div>
            </div>

            {/* Gender */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '20px', fontWeight: 400, color: '#303030' }}>Gender</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                {(['Male', 'Female', 'Other'] as const).map(option => (
                  <motion.button
                    key={option}
                    type="button"
                    onClick={() => setGender(option)}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: gender === option ? '#000' : '#ffe8d4',
                      color: gender === option ? '#fff' : '#303030',
                      border: 'none',
                      cursor: 'pointer',
                      fontFamily: 'Inter, -apple-system, sans-serif',
                      fontSize: '16px',
                      fontWeight: gender === option ? 600 : 400,
                    }}
                  >
                    {option}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          <motion.button
            onClick={() => { if (step1Complete) setStep('interests') }}
            disabled={!step1Complete}
            whileHover={step1Complete ? { scale: 1.03, boxShadow: '0 8px 24px rgba(0,0,0,0.2)' } : {}}
            whileTap={step1Complete ? { scale: 0.97 } : {}}
            style={{
              width: '434px',
              maxWidth: '100%',
              height: '58px',
              borderRadius: '30px',
              background: step1Complete ? '#000' : '#ccc',
              border: 'none',
              cursor: step1Complete ? 'pointer' : 'not-allowed',
              fontSize: '24px',
              fontWeight: 400,
              color: '#fff',
              fontFamily: 'Inter, -apple-system, sans-serif',
              boxShadow: '0 4px 9px rgba(0,0,0,0.25)',
            }}
          >
            Continue
          </motion.button>
        </motion.div>

      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
          style={{ display: 'flex', flexDirection: 'column', gap: '32px', alignItems: 'center', width: '100%', maxWidth: '510px' }}
        >
          <h1 style={{ fontSize: '40px', fontWeight: 700, color: '#000', textAlign: 'center', margin: 0, lineHeight: 1.1, fontFamily: 'Geist, Inter, sans-serif' }}>
            Select your Interests
          </h1>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 151px)',
            gap: '10px',
          }}>
            {INTERESTS.map((interest, i) => {
              const isSelected = selected.has(interest.id)
              return (
                <motion.button
                  key={interest.id}
                  onClick={() => toggleInterest(interest.id)}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: i * 0.04 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  style={{
                    width: '151px',
                    height: '151px',
                    borderRadius: '16px',
                    background: '#f8f4f0',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '12px',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: isSelected
                      ? 'inset 0px 0px 20px 0px #ff5656'
                      : 'none',
                    transition: 'box-shadow 0.2s ease',
                  }}
                >
                  <img
                    src={interest.img}
                    alt={interest.label}
                    style={{ width: '74px', height: '74px', objectFit: 'contain' }}
                    onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
                  />
                  <span style={{
                    fontFamily: 'Geist, Inter, sans-serif',
                    fontSize: '20px',
                    fontWeight: 500,
                    color: '#000',
                    textAlign: 'center',
                    lineHeight: 1.2,
                  }}>
                    {interest.label}
                  </span>
                </motion.button>
              )
            })}
          </div>

          {saveError && (
            <p style={{ color: '#dc2626', fontSize: '14px', textAlign: 'center', margin: 0 }}>
              {saveError}
            </p>
          )}

          <motion.button
            onClick={() => void handleFinish()}
            disabled={selected.size === 0 || isSaving}
            whileHover={selected.size > 0 ? { scale: 1.03, boxShadow: '0 8px 24px rgba(0,0,0,0.22)' } : {}}
            whileTap={selected.size > 0 ? { scale: 0.97 } : {}}
            style={{
              width: '473px',
              maxWidth: '100%',
              height: '58px',
              borderRadius: '30px',
              background: selected.size > 0 ? '#000' : '#ccc',
              border: 'none',
              cursor: selected.size > 0 ? 'pointer' : 'not-allowed',
              fontSize: '24px',
              fontWeight: 400,
              color: '#fff',
              fontFamily: 'Inter, -apple-system, sans-serif',
              boxShadow: '0 4px 9px rgba(0,0,0,0.25)',
            }}
          >
            {isSaving ? 'Saving…' : 'Continue'}
          </motion.button>
        </motion.div>
      )}
    </div>
  )
}
