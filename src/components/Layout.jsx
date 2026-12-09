import { Outlet, NavLink } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useBorrows } from '../hooks/useBorrows'

const NAV = [
  {
    to: '/', label: 'Map', end: true,
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>,
  },
  {
    to: '/scan', label: 'Scan',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M23 7V1h-6M1 7V1h6M23 17v6h-6M1 17v6h6"/><rect x="7" y="7" width="10" height="10" rx="1"/></svg>,
  },
  {
    to: '/borrows', label: 'Borrows',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M23 12a11.05 11.05 0 0 0-22 0zm-5 7a3 3 0 0 1-6 0v-7"/></svg>,
  },
  {
    to: '/profile', label: 'Profile',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  },
]

function NavItem({ item }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-display font-medium transition-colors
        ${isActive
          ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-700/50 dark:hover:text-slate-200'}`
      }
    >
      {item.icon}
      {item.label}
    </NavLink>
  )
}

function BottomNavItem({ item }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `flex-1 flex flex-col items-center justify-center gap-1 py-2 text-xs font-display font-semibold transition-colors
        ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`
      }
    >
      {item.icon}
      {item.label}
    </NavLink>
  )
}

export default function Layout() {
  const { user } = useAuth()
  const { active } = useBorrows()

  return (
    <div className="flex h-full overflow-hidden bg-slate-50 dark:bg-slate-900">
      {/* ── Sidebar (desktop) ── */}
      <aside className="hidden md:flex flex-col w-60 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-slate-200 dark:border-slate-700">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <svg width="17" height="17" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M23 12a11.05 11.05 0 0 0-22 0zm-5 7a3 3 0 0 1-6 0v-7"/></svg>
          </div>
          <span className="font-display font-bold text-slate-800 dark:text-slate-100">RainShare</span>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-1 p-2 flex-1">
          {NAV.map(item => <NavItem key={item.to} item={item} />)}
        </nav>

        {/* Active borrow indicator */}
        {active && (
          <div className="mx-3 mb-3 p-3 rounded-xl bg-blue-600 text-white">
            <p className="text-xs font-display font-semibold opacity-80 mb-0.5">ACTIVE BORROW</p>
            <p className="text-sm font-display font-bold">{active.umbrellaId}</p>
            <p className="text-xs opacity-75 mt-0.5">{active.stationName}</p>
          </div>
        )}

        {/* User chip */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors">
            {user?.picture
              ? <img src={user.picture} className="w-8 h-8 rounded-full object-cover" alt="" referrerPolicy="no-referrer" />
              : <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-teal-500 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
                  {user?.givenName?.[0] || user?.name?.[0] || '?'}
                </div>
            }
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Mobile header */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <svg width="14" height="14" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M23 12a11.05 11.05 0 0 0-22 0zm-5 7a3 3 0 0 1-6 0v-7"/></svg>
            </div>
            <span className="font-display font-bold text-slate-800 dark:text-slate-100">RainShare</span>
          </div>
          {active && (
            <span className="flex items-center gap-1.5 text-xs font-display font-semibold text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 animate-pulse" />
              Active
            </span>
          )}
        </header>

        {/* Page */}
        <main className="flex-1 overflow-hidden">
          <Outlet />
        </main>

        {/* Bottom nav (mobile) */}
        <nav className="md:hidden flex border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0 pb-safe">
          {NAV.map(item => <BottomNavItem key={item.to} item={item} />)}
        </nav>
      </div>
    </div>
  )
}
