import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { markOnboardingComplete, clearJustRegistered } from '../services/userApi'
import logoIcon from '../assets/logo-icon.png'
import { ONBOARDING_INTERESTS } from '../lib/interests'

type Step = 'info' | 'interests'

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

  const toggleInterest = (label: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label); else next.add(label)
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
      background: 'linear-gradient(160deg, #fffdf9 0%, #fff4eb 60%, #ffd79b 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 16px',
      fontFamily: 'Inter, -apple-system, sans-serif',
    }}>

      {/* Step indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '32px' }}>
        <div style={{ width: '32px', height: '4px', borderRadius: '999px', background: step === 'info' ? '#000' : '#f6c89a' }} />
        <div style={{ width: '32px', height: '4px', borderRadius: '999px', background: step === 'interests' ? '#000' : '#f6c89a' }} />
      </div>

      {step === 'info' ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
          style={{ display: 'flex', flexDirection: 'column', gap: '32px', alignItems: 'center', width: '100%', maxWidth: '490px' }}
        >
          {/* Logo + heading */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <img src={logoIcon} alt="TappedIn" style={{ width: '64px', height: '64px', objectFit: 'contain' }} />
            <h1 style={{ fontSize: '36px', fontWeight: 700, color: '#000', textAlign: 'center', margin: 0, lineHeight: 1.1, letterSpacing: '-0.02em' }}>
              Let's get started
            </h1>
            <p style={{ fontSize: '15px', color: '#78716c', margin: 0, textAlign: 'center' }}>Create your TappedIn profile</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '434px', maxWidth: '100%', background: 'rgba(255,255,255,0.7)', borderRadius: '20px', padding: '28px', backdropFilter: 'blur(12px)', border: '1px solid rgba(246,200,154,0.4)', boxShadow: '0 4px 32px rgba(246,173,35,0.08)' }}>
            {/* Username */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#9b8577', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Username</label>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#9b8577', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Date of Birth</label>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#9b8577', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Gender</label>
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
            whileHover={step1Complete ? { scale: 1.02, boxShadow: '0 12px 32px rgba(0,0,0,0.25)' } : {}}
            whileTap={step1Complete ? { scale: 0.97 } : {}}
            style={{
              width: '434px',
              maxWidth: '100%',
              height: '54px',
              borderRadius: '14px',
              background: step1Complete ? '#000' : '#d4d4d4',
              border: 'none',
              cursor: step1Complete ? 'pointer' : 'not-allowed',
              fontSize: '16px',
              fontWeight: 600,
              letterSpacing: '0.02em',
              color: '#fff',
              fontFamily: 'Inter, -apple-system, sans-serif',
              boxShadow: step1Complete ? '0 4px 16px rgba(0,0,0,0.22)' : 'none',
              transition: 'background 0.2s',
            }}
          >
            Continue →
          </motion.button>
        </motion.div>

      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
          style={{ display: 'flex', flexDirection: 'column', gap: '32px', alignItems: 'center', width: '100%', maxWidth: '510px' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
            <h1 style={{ fontSize: '36px', fontWeight: 700, color: '#000', textAlign: 'center', margin: 0, lineHeight: 1.1, letterSpacing: '-0.02em' }}>
              What are you into?
            </h1>
            <p style={{ fontSize: '15px', color: '#78716c', margin: 0, textAlign: 'center' }}>
              Pick at least one interest to personalize your feed
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 151px)',
            gap: '10px',
          }}>
            {ONBOARDING_INTERESTS.map((interest, i) => {
              const isSelected = selected.has(interest.label)
              return (
                <motion.button
                  key={interest.label}
                  onClick={() => toggleInterest(interest.label)}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: i * 0.04 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  style={{
                    width: '151px',
                    height: '151px',
                    borderRadius: '20px',
                    background: isSelected ? '#fff0e6' : '#f8f4f0',
                    border: isSelected ? '2.5px solid #f6ad23' : '2.5px solid transparent',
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
                      ? '0 4px 20px rgba(246,173,35,0.25)'
                      : '0 1px 4px rgba(0,0,0,0.04)',
                    transition: 'all 0.18s ease',
                  }}
                >
                  {isSelected && (
                    <div style={{
                      position: 'absolute', top: '8px', right: '8px',
                      width: '20px', height: '20px', borderRadius: '50%',
                      background: '#f6ad23', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
                        <path d="M1 4L4 7L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}
                  <img
                    src={interest.img}
                    alt={interest.label}
                    style={{ width: '60px', height: '60px', objectFit: 'contain' }}
                    onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
                  />
                  <span style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: isSelected ? '#92400e' : '#1c1917',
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
            whileHover={selected.size > 0 ? { scale: 1.02, boxShadow: '0 12px 32px rgba(0,0,0,0.25)' } : {}}
            whileTap={selected.size > 0 ? { scale: 0.97 } : {}}
            style={{
              width: '473px',
              maxWidth: '100%',
              height: '54px',
              borderRadius: '14px',
              background: selected.size > 0 ? '#000' : '#d4d4d4',
              border: 'none',
              cursor: selected.size > 0 ? 'pointer' : 'not-allowed',
              fontSize: '16px',
              fontWeight: 600,
              letterSpacing: '0.02em',
              color: '#fff',
              fontFamily: 'Inter, -apple-system, sans-serif',
              boxShadow: selected.size > 0 ? '0 4px 16px rgba(0,0,0,0.22)' : 'none',
              transition: 'background 0.2s',
            }}
          >
            {isSaving ? 'Setting up your profile…' : `Get Started${selected.size > 0 ? ` · ${selected.size} selected` : ''}`}
          </motion.button>
        </motion.div>
      )}
    </div>
  )
}
