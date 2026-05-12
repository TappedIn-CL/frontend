import { useState, useRef, useEffect } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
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

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-6 py-4">
          <Link to="/" state={{ resetLanding: true }} className="text-xl font-semibold tracking-tight">
            TappedIn
          </Link>

          <div className="flex items-center gap-[21px]">
            {(() => {
              const showHome =
                location.pathname === '/ForYou' ||
                location.pathname === '/profile'
              const to = showHome ? '/' : '/ForYou'
              const label = showHome ? 'Home' : 'For You'
              const linkState = showHome ? { resetLanding: true } : undefined
              return (
                <Link
                  to={to}
                  state={linkState}
                  className="inline-flex h-10.75 w-34 items-center justify-center rounded-[70px] bg-[#757575] px-5.25 py-1.75 font-semibold text-[15.4px] leading-normal text-white transition hover:opacity-90"
                >
                  {label}
                </Link>
              )
            })()}

            <div className="profile-btn-wrapper" ref={popoverRef}>
              <button
                onClick={handleProfileClick}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full overflow-hidden border border-gray-200 bg-gray-100 hover:opacity-80 transition"
                aria-label={user ? 'Go to profile' : 'Sign in'}
              >
                {user ? (
                  <img
                    src={
                      profile?.avatar_url
                        ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.email ?? 'User')}`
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
              </button>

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

      <style>{`
        .profile-btn-wrapper {
          position: relative;
        }

        .profile-popover {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
          padding: 6px;
          min-width: 110px;
          z-index: 50;
          animation: popoverIn 0.12s ease;
        }

        .profile-popover-btn {
          display: block;
          width: 100%;
          padding: 8px 16px;
          border-radius: 7px;
          border: none;
          background: transparent;
          font-family: Inter, -apple-system, sans-serif;
          font-size: 15px;
          font-weight: 500;
          color: #111;
          cursor: pointer;
          text-align: center;
          transition: background 0.12s;
          white-space: nowrap;
        }
        .profile-popover-btn:hover {
          background: #f3f4f6;
        }

        @keyframes popoverIn {
          from { opacity: 0; transform: translateY(-4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}

export default Layout
