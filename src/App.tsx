import { useState } from 'react'
import type { FormEventHandler } from 'react'
import { useAuth } from './context/AuthContext'
import { register } from './features/auth/register'
import { login } from './features/auth/login'
import { signInWithGoogle } from './features/auth/googleAuth'

type AuthView = 'register' | 'login'

function App() {
  const { session, user, isLoading, signOut } = useAuth()

  const [view, setView] = useState<AuthView>('register')

  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [registerMessage, setRegisterMessage] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginMessage, setLoginMessage] = useState('')

  const handleRegister: FormEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault()
    setIsRegistering(true)
    setRegisterMessage('')

    try {
      await register(regEmail, regPassword)
      setRegisterMessage(
        'Account created. If Supabase requires email confirmation, check your inbox before signing in.',
      )
      setRegEmail('')
      setRegPassword('')
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Could not create account.'
      setRegisterMessage(message)
    } finally {
      setIsRegistering(false)
    }
  }

  const handleLogin: FormEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault()
    setLoginMessage('')

    try {
      await login(loginEmail, loginPassword)
      setLoginPassword('')
      setLoginMessage('')
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Could not sign in.'
      setLoginMessage(message)
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle()
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Could not sign in with Google.'
      if (view === 'register') setRegisterMessage(message)
      else setLoginMessage(message)
    }
  }

  // Supabase redirects back to /auth/callback after Google OAuth.
  // detectSessionInUrl exchanges the code automatically; show a spinner
  // until AuthContext picks up the session, then clean the URL.
  if (window.location.pathname === '/auth/callback') {
    if (session) {
      window.history.replaceState(null, '', '/')
    } else {
      return (
        <main className="auth-page">
          <p className="auth-subtitle">Signing you in…</p>
        </main>
      )
    }
  }

  if (isLoading) {
    return (
      <main className="auth-page">
        <p className="auth-subtitle">Loading session…</p>
      </main>
    )
  }

  if (session && user) {
    const displayEmail = user.email ?? 'Signed in'

    return (
      <main className="auth-page">
        <div className="auth-card">
          <h1 className="auth-title">{displayEmail}</h1>
          <button
            type="button"
            className="auth-submit"
            onClick={() => void signOut()}
          >
            Sign out
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">TappedIn</h1>
        <p className="auth-subtitle">Create an account or sign in</p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'register'}
            className={`auth-tab ${view === 'register' ? 'auth-tab--active' : ''}`}
            onClick={() => {
              setView('register')
              setLoginMessage('')
            }}
          >
            Register
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'login'}
            className={`auth-tab ${view === 'login' ? 'auth-tab--active' : ''}`}
            onClick={() => {
              setView('login')
              setRegisterMessage('')
            }}
          >
            Log in
          </button>
        </div>

        {view === 'register' && (
          <form className="auth-form" onSubmit={handleRegister}>
            <label className="auth-field">
              <span className="auth-label">Email</span>
              <input
                type="email"
                autoComplete="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
              />
            </label>
            <label className="auth-field">
              <span className="auth-label">Password</span>
              <input
                type="password"
                autoComplete="new-password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
              />
            </label>
            <button
              type="submit"
              className="auth-submit"
              disabled={isRegistering}
            >
              {isRegistering ? 'Creating account…' : 'Create account'}
            </button>
            {registerMessage && (
              <p className="auth-feedback" role="status">
                {registerMessage}
              </p>
            )}
            <div className="auth-divider"><span>or</span></div>
            <button
              type="button"
              className="auth-google"
              onClick={() => void handleGoogleSignIn()}
            >
              <GoogleIcon />
              Continue with Google
            </button>
          </form>
        )}

        {view === 'login' && (
          <form className="auth-form" onSubmit={handleLogin}>
            <label className="auth-field">
              <span className="auth-label">Email</span>
              <input
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </label>
            <label className="auth-field">
              <span className="auth-label">Password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="auth-submit">
              Log in
            </button>
            {loginMessage && (
              <p className="auth-feedback auth-feedback--muted" role="status">
                {loginMessage}
              </p>
            )}
            <div className="auth-divider"><span>or</span></div>
            <button
              type="button"
              className="auth-google"
              onClick={() => void handleGoogleSignIn()}
            >
              <GoogleIcon />
              Continue with Google
            </button>
          </form>
        )}
      </div>
    </main>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.616Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58Z"
      />
    </svg>
  )
}

export default App
