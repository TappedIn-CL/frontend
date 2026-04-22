import { useState, useEffect, useRef } from 'react'

type AuthView = 'main' | 'email-login' | 'email-signup'

interface AuthModalProps {
  open: boolean
  onClose: () => void
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  )
}

export default function AuthModal({ open, onClose }: AuthModalProps) {
  const [view, setView] = useState<AuthView>('main')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const overlayRef = useRef<HTMLDivElement>(null)

  // Reset to main when modal opens
  useEffect(() => {
    if (open) {
      setView('main')
      setEmail('')
      setPassword('')
      setName('')
      setError('')
    }
  }, [open])

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  // Lock body scroll
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  const handleGoogleAuth = () => {
    // Placeholder — wire up your Google OAuth provider here
    alert('Google OAuth: wire up your provider (Firebase, Supabase, Auth0, etc.)')
  }

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email || !password) {
      setError('Please fill in all fields.')
      return
    }
    if (view === 'email-signup' && !name) {
      setError('Please enter your name.')
      return
    }
    // Placeholder — wire up your auth backend here
    alert(`${view === 'email-login' ? 'Login' : 'Sign up'} with: ${email}`)
  }

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose()
  }

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
      style={{ animation: 'fadeIn 0.15s ease' }}
    >
      <div
        className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl"
        style={{ animation: 'slideUp 0.2s ease' }}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          aria-label="Close"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="px-8 pb-8 pt-6">
          {/* Header */}
          <div className="mb-6 border-b border-gray-100 pb-5">
            <h2 className="text-xl font-semibold tracking-tight text-gray-900">
              {view === 'main' && 'Log in or sign up'}
              {view === 'email-login' && 'Welcome back'}
              {view === 'email-signup' && 'Create your account'}
            </h2>
          </div>

          {view === 'main' && (
            <div className="space-y-3">
              {/* Google */}
              <button
                onClick={handleGoogleAuth}
                className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50 hover:border-gray-300 active:scale-[0.98]"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              {/* Divider */}
              <div className="relative flex items-center gap-3 py-1">
                <div className="flex-1 border-t border-gray-200" />
                <span className="text-xs text-gray-400">or</span>
                <div className="flex-1 border-t border-gray-200" />
              </div>

              {/* Email */}
              <button
                onClick={() => setView('email-login')}
                className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50 hover:border-gray-300 active:scale-[0.98]"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5 text-gray-500">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
                </svg>
                Continue with email
              </button>

              <p className="pt-2 text-center text-xs leading-5 text-gray-400">
                Don't have an account?{' '}
                <button
                  onClick={() => setView('email-signup')}
                  className="font-medium text-red-600 underline-offset-2 hover:underline"
                >
                  Sign up
                </button>
              </p>
            </div>
          )}

          {(view === 'email-login' || view === 'email-signup') && (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {view === 'email-signup' && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={view === 'email-signup' ? 'Create a password' : 'Your password'}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="mt-1 w-full rounded-xl bg-slate-900 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98]"
              >
                {view === 'email-login' ? 'Log in' : 'Create account'}
              </button>

              <div className="relative flex items-center gap-3 py-1">
                <div className="flex-1 border-t border-gray-200" />
                <span className="text-xs text-gray-400">or</span>
                <div className="flex-1 border-t border-gray-200" />
              </div>

              <button
                type="button"
                onClick={handleGoogleAuth}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 active:scale-[0.98]"
              >
                <GoogleIcon />
                Continue with Google instead
              </button>

              <p className="text-center text-xs text-gray-400">
                {view === 'email-login' ? (
                  <>No account?{' '}
                    <button type="button" onClick={() => { setView('email-signup'); setError('') }} className="font-medium text-red-600 hover:underline underline-offset-2">Sign up</button>
                  </>
                ) : (
                  <>Already have one?{' '}
                    <button type="button" onClick={() => { setView('email-login'); setError('') }} className="font-medium text-red-600 hover:underline underline-offset-2">Log in</button>
                  </>
                )}
              </p>
            </form>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { transform: translateY(16px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
      `}</style>
    </div>
  )
}
