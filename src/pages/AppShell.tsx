import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { activityApi } from '../community/activityApi'

const nav = [
  { to: '/', label: 'Home' },
  { to: '/communities', label: 'Explore' },
  { to: '/communities/me', label: 'My communities' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/profile', label: 'Profile' },
]

export function AppShell() {
  const { auth, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [unreadCount, setUnreadCount] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    void activityApi.unreadCount().then(setUnreadCount).catch(() => setUnreadCount(0))
  }, [location.pathname])

  async function signOut() {
    await logout()
    setMobileMenuOpen(false)
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#f7f8f5] text-[#263a31]">
      <header className="sticky top-0 z-20 border-b border-[#e7ece6] bg-white/95 backdrop-blur">
        <div className="relative mx-auto flex h-16 max-w-[1180px] items-center px-4 sm:px-5">
          <NavLink to="/" className="mr-8 flex items-center gap-2.5 font-semibold text-[#23483b]">
            <span className="grid size-9 place-items-center rounded-xl bg-[#214e43] text-white">W</span>
            <span>WebHead</span>
          </NavLink>
          <nav className="hidden h-full flex-1 items-center gap-1 md:flex">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-[#edf3ec] text-[#315c49]' : 'text-[#718078] hover:bg-[#f4f6f2] hover:text-[#315c49]'}`
                }
              >
                {item.label}{item.to === '/notifications' && unreadCount > 0 && <span className="ml-1 rounded-full bg-[#dce9dc] px-1.5 py-0.5 text-[10px]">{unreadCount}</span>}
              </NavLink>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => void signOut()}
            className="ml-3 hidden rounded-lg border border-[#dde5dc] px-3 py-2 text-sm font-semibold text-[#5c6e64] hover:bg-[#f5f7f3] md:block"
          >
            Sign out
          </button>
          <NavLink to="/communities/new" className="ml-2 hidden rounded-lg bg-[#214e43] px-3.5 py-2 text-sm font-semibold text-white md:block">
            Create
          </NavLink>
          <button type="button" aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation" onClick={() => setMobileMenuOpen((open) => !open)} className="ml-auto grid size-10 place-items-center rounded-xl border border-[#dde5dc] text-[#456151] md:hidden">
            <span className="sr-only">Toggle navigation</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none">
              <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
          {mobileMenuOpen && <nav id="mobile-navigation" className="absolute left-0 right-0 top-full z-30 border-b border-[#e7ece6] bg-white p-3 shadow-lg md:hidden">
            <div className="grid gap-1">
              {nav.map((item) => <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={() => setMobileMenuOpen(false)} className={({ isActive }) => `rounded-xl px-3 py-3 text-sm font-semibold ${isActive ? 'bg-[#edf3ec] text-[#315c49]' : 'text-[#718078]'}`}>
                {item.label}{item.to === '/notifications' && unreadCount > 0 && <span className="ml-2 rounded-full bg-[#dce9dc] px-1.5 py-0.5 text-[10px]">{unreadCount}</span>}
              </NavLink>)}
              <NavLink to="/communities/new" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-semibold text-[#315c49]">Create community</NavLink>
              <button type="button" onClick={() => void signOut()} className="rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#a1453e]">Sign out</button>
            </div>
          </nav>}
        </div>
      </header>
      <main className="mx-auto max-w-[1180px] px-4 py-6 sm:px-5 sm:py-8">
        <Outlet />
      </main>
      <div className="sr-only">{auth?.user.email}</div>
    </div>
  )
}
