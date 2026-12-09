import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

export default function Login() {
  const { loginDemo } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!name.trim() || !email.trim()) { setError('Enter your name and email'); return }
    loginDemo(name.trim(), email.trim())
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-teal-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 shadow-lg shadow-blue-200 dark:shadow-blue-900/40 mb-4">
            <svg width="30" height="30" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M23 12a11.05 11.05 0 0 0-22 0zm-5 7a3 3 0 0 1-6 0v-7"/>
            </svg>
          </div>
          <h1 className="font-display font-bold text-2xl text-slate-800 dark:text-slate-100">RainShare</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Shared umbrellas across VIT campus</p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl shadow-slate-200/60 dark:shadow-slate-900/60 p-6">
          <h2 className="font-display font-semibold text-slate-700 dark:text-slate-200 text-lg mb-1">Get started</h2>
          <p className="text-slate-400 dark:text-slate-500 text-sm mb-5">Enter your details to track your borrows</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div>
              <label className="text-xs font-display font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1 block">Name</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Arjun Kumar"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-800 dark:text-slate-200 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-500"
              />
            </div>
            <div>
              <label className="text-xs font-display font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1 block">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="arjun@vit.ac.in"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-800 dark:text-slate-200 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-500"
              />
            </div>
            {error && <p className="text-xs text-red-500">{error}</p>}
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-semibold text-sm transition-colors mt-1">
              Continue →
            </button>
          </form>
        </div>

        {/* Features */}
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          {[['☂', 'Borrow', 'anytime'], ['📍', 'Real map', 'live status'], ['⚡', 'Free', 'first hour']].map(([icon, t, s]) => (
            <div key={t} className="bg-white/60 dark:bg-slate-800/40 rounded-xl p-3">
              <div className="text-xl mb-1">{icon}</div>
              <div className="font-display font-semibold text-xs text-slate-700 dark:text-slate-300">{t}</div>
              <div className="text-xs text-slate-400 dark:text-slate-500">{s}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
