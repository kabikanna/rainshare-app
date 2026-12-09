import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useBorrows } from '../hooks/useBorrows'
import { useNavigate } from 'react-router-dom'
import { getAllActivity, getAllUsers } from '../utils/activityLog'

export default function Profile() {
  const { user, logout } = useAuth()
  const { history } = useBorrows()
  const navigate = useNavigate()
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [activityLog, setActivityLog] = useState([])
  const [userLog, setUserLog] = useState([])

  useEffect(() => {
    setActivityLog(getAllActivity().slice(0, 10))
    setUserLog(getAllUsers())
  }, [])

  const toggleDark = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    try { localStorage.setItem('rs_theme', next ? 'dark' : 'light') } catch {}
  }

  useEffect(() => {
    try {
      const t = localStorage.getItem('rs_theme')
      if (t === 'dark') { setDark(true); document.documentElement.classList.add('dark') }
      else if (t === 'light') { setDark(false); document.documentElement.classList.remove('dark') }
    } catch {}
  }, [])

  const totalSpent = history.reduce((s, h) => s + h.fee, 0)
  const freeRides = history.filter(h => !h.fee).length

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900">
      <div className="max-w-lg mx-auto px-4 py-6 flex flex-col gap-5">
        {/* Profile hero */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 flex items-center gap-4">
          {user?.picture
            ? <img src={user.picture} className="w-16 h-16 rounded-full object-cover shadow-md" alt="" referrerPolicy="no-referrer" />
            : <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-teal-500 flex items-center justify-center text-white font-display font-bold text-2xl shrink-0">
                {user?.givenName?.[0] || user?.name?.[0] || '?'}
              </div>
          }
          <div className="flex-1 min-w-0">
            <p className="font-display font-bold text-lg text-slate-800 dark:text-slate-100 truncate">{user?.name}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
            <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-display font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full">
              ✓ Verified member
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            ['font-display text-2xl font-bold text-blue-600 dark:text-blue-400', history.length, 'Total borrows'],
            ['font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400', freeRides, 'Free rides'],
            ['font-display text-2xl font-bold text-slate-700 dark:text-slate-200', '₹' + totalSpent, 'Total spent'],
          ].map(([cls, val, lbl]) => (
            <div key={lbl} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 text-center">
              <p className={cls}>{val}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{lbl}</p>
            </div>
          ))}
        </div>

        {/* Settings */}
        <div>
          <p className="text-xs font-display font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">Settings</p>
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
            {/* Dark mode */}
            <div className="flex items-center gap-3 px-4 py-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-base shrink-0">🌙</div>
              <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">Dark mode</span>
              <button
                onClick={toggleDark}
                className={`w-10 h-5.5 rounded-full relative transition-colors shrink-0 ${dark ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-600'}`}
                style={{ width: 40, height: 22 }}
              >
                <span
                  className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform"
                  style={{ left: 2, transform: dark ? 'translateX(18px)' : 'translateX(0)' }}
                />
              </button>
            </div>

            {/* Rain alerts */}
            <div className="flex items-center gap-3 px-4 py-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-base shrink-0">🔔</div>
              <div className="flex-1">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Rain alerts</span>
                <p className="text-xs text-slate-400 dark:text-slate-500">Get notified before rain events</p>
              </div>
              <span className="text-xs font-display font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full">On</span>
            </div>

            {/* Account info */}
            <div className="flex items-center gap-3 px-4 py-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-base shrink-0">🪪</div>
              <div className="flex-1">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Account type</span>
                <p className="text-xs text-slate-400 dark:text-slate-500">{user?.uid?.startsWith('demo_') ? 'Demo account' : 'Google account'}</p>
              </div>
            </div>

            {/* Version */}
            <div className="flex items-center gap-3 px-4 py-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-base shrink-0">ℹ️</div>
              <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">App version</span>
              <span className="text-xs text-slate-400">v2.1.0 · VIT demo</span>
            </div>
          </div>
        </div>

        {/* Activity log */}
        {activityLog.length > 0 && (
          <div>
            <p className="text-xs font-display font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">Recent Activity</p>
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
              {activityLog.map((a, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-sm shrink-0">
                    {a.action === 'login' ? '🔐' : a.action === 'borrow' ? '☂' : '↩️'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                      {a.action === 'login' ? `Logged in` : a.action === 'borrow' ? `Borrowed ${a.umbrellaId} at ${a.stationName}` : `Returned ${a.umbrellaId} — ${a.fee ? '₹'+a.fee : 'Free'}`}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500">{a.date} · {a.name || 'You'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Users who've logged in */}
        {userLog.length > 1 && (
          <div>
            <p className="text-xs font-display font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">Users on this device</p>
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
              {userLog.map((u, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-teal-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                    {u.name?.[0] || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{u.name}</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{u.email} · {u.loginCount} login{u.loginCount > 1 ? 's' : ''}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sign out */}
        <button
          onClick={handleLogout}
          className="w-full py-3 rounded-2xl border border-red-200 dark:border-red-800/50 text-red-500 dark:text-red-400 font-display font-semibold text-sm hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  )
}
