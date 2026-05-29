import { useState, useEffect, useRef } from 'react'
import { login } from '../features/auth/login'
import { register } from '../features/auth/register'
import { signInWithGoogle } from '../features/auth/googleAuth'
import { supabase } from '../services/supabaseClient'
import { clearAllLocalData, setJustRegistered, clearJustRegistered } from '../services/userApi'
import logoIcon from '../assets/logo-icon.png'

type AuthView = 'main' | 'sign-in' | 'create-account'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  initialView?: AuthView
}

function GoogleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  )
}

function Divider() {
  return (
    <div className="auth-divider">
      <div className="auth-divider-line" />
      <span className="auth-divider-text">OR</span>
      <div className="auth-divider-line" />
    </div>
  )
}

export default function AuthModal({ open, onClose, initialView = 'main' }: AuthModalProps) {
  const [view, setView] = useState<AuthView>(initialView)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      setView(initialView)
      setEmail('')
      setPassword('')
      setConfirmPassword('')
      setError('')
    }
  }, [open, initialView])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  const handleGoogleAuth = async () => {
    setError('')
    try {
      await signInWithGoogle()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.')
    }
  }

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email || !password) {
      setError('Please fill in all fields.')
      return
    }
    if (view === 'create-account') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
    }
    setIsSubmitting(true)
    try {
      if (view === 'sign-in') {
        await login(email, password)
        onClose()
      } else {
        // Pre-set before the network call — with Supabase auto-confirm,
        // onAuthStateChange fires during signUp() before the promise resolves,
        // so the flag must already be in localStorage when that happens.
        setJustRegistered()
        try {
          await register(email, password)
        } catch (err: unknown) {
          clearJustRegistered()
          throw err
        }
        // Clear any stale data from a previous account, then re-establish the flag
        clearAllLocalData()
        setJustRegistered()
        // If Supabase auto-confirmed, the user is already signed in.
        // Close the modal so OnboardingRedirect can navigate cleanly.
        const { data: { session } } = await supabase.auth.getSession()
        if (session) {
          onClose()
        } else {
          setError('Account created — check your inbox to confirm before signing in.')
          setIsSubmitting(false)
        }
        return
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose()
  }

  const switchView = (nextView: AuthView) => {
    setError('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setView(nextView)
  }

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="auth-overlay"
    >
      <div className="auth-modal">
        <button onClick={onClose} className="auth-close-btn" aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="auth-close-icon">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* ── View 1: Main / Login Popup ── */}
        {view === 'main' && (
          <div className="auth-main-content">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
              <img src={logoIcon} alt="TappedIn" style={{ width: '64px', height: '64px', objectFit: 'contain' }} />
              <h1 className="auth-brand-title">TappedIn</h1>
            </div>

            <div className="auth-main-options">
              <button
                onClick={() => switchView('create-account')}
                className="auth-gray-btn"
              >
                Create Account
              </button>

              <Divider />

              <div className="auth-signin-section">
                <p className="auth-existing-label">Already have an account?</p>
                <button
                  onClick={() => switchView('sign-in')}
                  className="auth-gray-btn"
                >
                  Sign In
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── View 2: Create Account ── */}
        {view === 'create-account' && (
          <div className="auth-form-content">
            <h1 className="auth-page-title">Create Account</h1>

            <form onSubmit={(e) => void handleEmailSubmit(e)} className="auth-fields">
              <div className="auth-field-group">
                <label className="auth-field-label">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your email..."
                  className="auth-field-input"
                />
              </div>

              <div className="auth-field-group">
                <label className="auth-field-label">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password..."
                  className="auth-field-input"
                />
              </div>

              <div className="auth-field-group">
                <label className="auth-field-label">Password Confirmation</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Enter your password again"
                  className="auth-field-input"
                />
              </div>

              {error && <p className="auth-error">{error}</p>}

              <button type="submit" disabled={isSubmitting} className="auth-submit-btn">
                {isSubmitting ? 'Please wait…' : 'Create Account'}
              </button>
            </form>

            <Divider />

            <button onClick={() => void handleGoogleAuth()} className="auth-google-btn">
              <GoogleIcon />
              Create with Google
            </button>
          </div>
        )}

        {/* ── View 3: Sign In ── */}
        {view === 'sign-in' && (
          <div className="auth-form-content">
            <h1 className="auth-page-title">Sign In</h1>

            <form onSubmit={(e) => void handleEmailSubmit(e)} className="auth-fields">
              <div className="auth-field-group">
                <label className="auth-field-label">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your email..."
                  className="auth-field-input"
                />
              </div>

              <div className="auth-field-group">
                <label className="auth-field-label">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password..."
                  className="auth-field-input"
                />
              </div>

              {error && <p className="auth-error">{error}</p>}

              <button type="submit" disabled={isSubmitting} className="auth-submit-btn">
                {isSubmitting ? 'Please wait…' : 'Sign In'}
              </button>
            </form>

            <Divider />

            <button onClick={() => void handleGoogleAuth()} className="auth-google-btn">
              <GoogleIcon />
              Sign in with Google
            </button>
          </div>
        )}
      </div>

      <style>{`
        .auth-overlay {
          position: fixed;
          inset: 0;
          z-index: 50;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.4);
          backdrop-filter: blur(4px);
          padding: 16px;
          animation: authFadeIn 0.15s ease;
        }

        .auth-modal {
          position: relative;
          width: 100%;
          max-width: 725px;
          min-height: 560px;
          background: #fff;
          border-radius: 25px;
          box-shadow: 0 4px 25px 0 rgba(0, 0, 0, 0.25);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 70px 58px;
          animation: authSlideUp 0.2s ease;
        }

        .auth-close-btn {
          position: absolute;
          top: 16px;
          right: 16px;
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: transparent;
          border: none;
          cursor: pointer;
          color: #999;
          transition: background 0.15s, color 0.15s;
        }
        .auth-close-btn:hover { background: #f3f4f6; color: #333; }
        .auth-close-icon { width: 20px; height: 20px; }

        /* Main view */
        .auth-main-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 40px;
          width: 100%;
        }

        .auth-brand-title {
          font-family: Inter, -apple-system, sans-serif;
          font-size: 48px;
          font-weight: 700;
          color: #000;
          text-align: center;
          margin: 0;
        }

        .auth-main-options {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 40px;
          width: 100%;
        }

        .auth-gray-btn {
          width: 340px;
          height: 83px;
          border-radius: 18px;
          background: #ffe8d4;
          border: none;
          cursor: pointer;
          font-family: Inter, -apple-system, sans-serif;
          font-size: 24px;
          font-weight: 500;
          color: #000;
          text-align: center;
          transition: background 0.18s, transform 0.15s, box-shadow 0.15s;
        }
        .auth-gray-btn:hover {
          background: #f6c89a;
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.12);
        }
        .auth-gray-btn:active { transform: translateY(0); }

        .auth-signin-section {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
        }

        .auth-existing-label {
          font-family: Inter, -apple-system, sans-serif;
          font-size: 23px;
          font-weight: 300;
          color: #000;
          margin: 0;
        }

        /* Divider */
        .auth-divider {
          display: flex;
          align-items: center;
          gap: 32px;
          width: 100%;
        }
        .auth-divider-line {
          flex: 1;
          height: 1px;
          background: #D9D9D9;
        }
        .auth-divider-text {
          font-family: Inter, -apple-system, sans-serif;
          font-size: 16px;
          font-weight: 400;
          color: #7E7E7E;
        }

        /* Form views */
        .auth-form-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 40px;
          width: 100%;
        }

        .auth-page-title {
          font-family: Inter, -apple-system, sans-serif;
          font-size: 48px;
          font-weight: 700;
          color: #000;
          text-align: center;
          margin: 0;
        }

        .auth-fields {
          display: flex;
          flex-direction: column;
          gap: 16px;
          width: 434px;
        }

        .auth-field-group {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .auth-field-label {
          font-family: Inter, -apple-system, sans-serif;
          font-size: 20px;
          font-weight: 400;
          color: #303030;
        }

        .auth-field-input {
          width: 100%;
          padding: 8px;
          border-radius: 12px;
          background: #fff3ec;
          border: none;
          outline: none;
          font-family: Inter, -apple-system, sans-serif;
          font-size: 16px;
          font-weight: 400;
          color: #303030;
          box-sizing: border-box;
        }
        .auth-field-input::placeholder { color: #898989; }
        .auth-field-input { transition: box-shadow 0.18s, background 0.18s; }
        .auth-field-input:hover { background: #ffe8d4; }
        .auth-field-input:focus { box-shadow: 0 0 0 2.5px rgba(246,173,35,0.55); background: #fff; }

        .auth-submit-btn {
          width: 100%;
          padding: 12px 0;
          border-radius: 12px;
          background: #000;
          border: none;
          cursor: pointer;
          font-family: Inter, -apple-system, sans-serif;
          font-size: 16px;
          font-weight: 400;
          color: #fff;
          transition: background 0.15s;
          margin-top: 4px;
        }
        .auth-submit-btn { transition: background 0.15s, transform 0.15s, box-shadow 0.15s; }
        .auth-submit-btn:hover { background: #222; transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.2); }
        .auth-submit-btn:active { transform: translateY(0); }
        .auth-submit-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; box-shadow: none; }

        .auth-google-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 434px;
          height: 58px;
          border-radius: 12px;
          background: #000;
          border: none;
          cursor: pointer;
          font-family: Inter, -apple-system, sans-serif;
          font-size: 24px;
          font-weight: 400;
          color: #fff;
          transition: background 0.15s;
        }
        .auth-google-btn { transition: background 0.15s, transform 0.15s, box-shadow 0.15s; }
        .auth-google-btn:hover { background: #222; transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.22); }
        .auth-google-btn:active { transform: translateY(0); }

        .auth-error {
          background: #fef2f2;
          color: #dc2626;
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 14px;
          margin: 0;
        }

        @keyframes authFadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes authSlideUp { from { transform: translateY(16px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }

        @media (max-width: 640px) {
          .auth-modal { padding: 60px 24px; }
          .auth-gray-btn { width: 100%; }
          .auth-fields { width: 100%; }
          .auth-google-btn { width: 100%; font-size: 18px; }
          .auth-brand-title, .auth-page-title { font-size: 36px; }
        }
      `}</style>
    </div>
  )
}
