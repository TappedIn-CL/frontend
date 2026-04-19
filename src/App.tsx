import { useState } from 'react'
import type { FormEventHandler } from 'react'
import { useAuth } from './context/AuthContext'
import { register } from './features/auth/register'
import { login } from './features/auth/login'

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
          </form>
        )}
      </div>
    </main>
  )
}

export default App
