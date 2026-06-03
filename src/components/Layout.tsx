import { useState, useRef, useEffect } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import logoIcon from '../assets/logo-icon.png'
import { useAuth } from '../context/AuthContext'
import { useAuthPrompt } from '../context/AuthPromptContext'

type AuthView = 'main' | 'sign-in' | 'create-account'

function Layout() {
  const location = useLocation()
  const { user, profile } = useAuth()
  const { promptSignIn } = useAuthPrompt()
  const navigate = useNavigate()

  const [popoverOpen, setPopoverOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  const hideChromeRoutes = ['/login']
  const hideChrome = hideChromeRoutes.includes(location.pathname)

  // Close popover when clicking outside
  useEffect(() => {
    if (!popoverOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [popoverOpen])

  const handleProfileClick = () => {
    if (user) {
      navigate('/profile')
    } else {
      setPopoverOpen(prev => !prev)
    }
  }

  const openModal = (view: AuthView) => {
    setPopoverOpen(false)
    promptSignIn(view)
  }

  if (hideChrome) {
    return (
      <div className="min-h-screen bg-white">
        <Outlet />
      </div>
    )
  }

  const isLanding = ['/', '/ForYou', '/for-you', '/profile'].includes(location.pathname)
    || location.pathname.startsWith('/friend/')

  return (
    <div
      className="min-h-screen flex flex-col text-gray-900"
      style={isLanding
        ? { background: 'linear-gradient(170.95deg, #ffffff 9%, #fff4eb 72%, #ffd79b 108%)' }
        : { background: '#ffffff' }
      }
    >
      <header className={`transition-colors duration-300 ${isLanding ? 'bg-transparent' : 'bg-white'}`}>
        <div className="mx-auto max-w-7xl flex items-center justify-between px-6 py-4">
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            style={{ borderRadius: 12 }}
          >
            <Link to="/" state={{ resetLanding: true }} className="flex items-center gap-2 text-xl font-semibold tracking-tight text-black px-2 py-1 rounded-xl transition-shadow duration-200 hover:shadow-[0_0_22px_rgba(255,255,255,0.9)]">
              <img src={logoIcon} alt="TappedIn" className="h-9 w-9 object-contain" />
              TappedIn
            </Link>
          </motion.div>

          <div className="flex items-center gap-[21px]">
            {(() => {
              const showHome =
                location.pathname === '/ForYou' ||
                location.pathname === '/profile'
              const to = showHome ? '/' : '/ForYou'
              const label = showHome ? 'Home' : 'For You'
              const linkState = showHome ? { resetLanding: true } : undefined
              return (
                <motion.div
                  whileHover={{ scale: 1.06, boxShadow: '0 0 22px rgba(0,0,0,0.25)' }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  style={{ borderRadius: 70 }}
                >
                  <Link
                    to={to}
                    state={linkState}
                    className="inline-flex h-10.75 w-30.25 items-center justify-center rounded-[70px] bg-black px-5 font-semibold text-[14px] tracking-wide leading-normal text-white shadow-[0_2px_12px_rgba(0,0,0,0.2)] transition hover:shadow-[0_4px_20px_rgba(0,0,0,0.28)]"
                  >
                    {label}
                  </Link>
                </motion.div>
              )
            })()}

            <div className="profile-btn-wrapper" ref={popoverRef}>
              <motion.button
                onClick={handleProfileClick}
                whileHover={{ scale: 1.1, boxShadow: '0 0 18px rgba(255,255,255,0.85)' }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 340, damping: 20 }}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full overflow-hidden border-2 border-black/8 bg-stone-100 shadow-sm transition hover:border-black/20 hover:shadow-md"
                aria-label={user ? 'Go to profile' : 'Sign in'}
              >
                {user ? (
                  <img
                    src={
                      profile?.avatar_url
                        ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(profile?.username ?? user.email?.split('@')[0] ?? 'User')}`
                    }
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-5 h-5 text-gray-700"
                  >
                    <path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-4 0-8 2-8 5v1h16v-1c0-3-4-5-8-5Z" />
                  </svg>
                )}
              </motion.button>

              {!user && popoverOpen && (
                <div className="profile-popover">
                  <button
                    className="profile-popover-btn"
                    onClick={() => openModal('main')}
                  >
                    Sign In/Register
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

    </div>
  )
}

export default Layout
