import { Link, Outlet, useLocation } from 'react-router-dom'

function Layout() {
  const location = useLocation()
  const hideChromeRoutes = ['/', '/login', '/register']
  const hideChrome = hideChromeRoutes.includes(location.pathname)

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
          <Link to="/home" className="text-xl font-semibold tracking-tight">
            TappedIn
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/profile"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 border border-gray-200 text-gray-700 hover:bg-gray-200 transition"
              aria-label="Profile"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5"
              >
                <path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-4 0-8 2-8 5v1h16v-1c0-3-4-5-8-5Z" />
              </svg>
            </Link>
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
