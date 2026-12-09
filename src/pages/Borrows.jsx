import { useState, useEffect } from 'react'
import { useBorrows } from '../hooks/useBorrows'
import { STATIONS } from '../data/stations'
import { useNavigate } from 'react-router-dom'

function timerStr(start) {
  const d = Date.now() - start
  const s = Math.floor(d / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60)
  return `${String(h).padStart(2,'0')}:${String(m%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`
}
function feeLabel(start) {
  const hrs = (Date.now() - start) / 3600000
  const days = (Date.now() - start) / 86400000
  if (hrs < 1) {
    const minLeft = Math.ceil((1 - hrs) * 60)
    return `First hour free · ${minLeft}m remaining`
  }
  if (hrs >= 48) {
    return `⚠ Overdue! ₹${Math.round(10 + Math.ceil(days) * 10)} charged · ₹10/day`
  }
  const hrsLeft = Math.ceil(48 - hrs)
  return `₹${Math.round((hrs - 1) * 5)} (₹5/hr) · return within ${hrsLeft}h to avoid overdue`
}

function ReturnModal({ onConfirm, onClose }) {
  const [sel, setSel] = useState(STATIONS[0].id)
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
        <h3 className="font-display font-bold text-slate-800 dark:text-slate-100 mb-1">Return umbrella</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Select the station where you're returning</p>
        <select
          value={sel}
          onChange={e => setSel(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/60 text-slate-800 dark:text-slate-200 text-sm mb-4 outline-none"
        >
          {STATIONS.map(s => (
            <option key={s.id} value={s.id}>{s.name}{s.avail < s.cap ? ' — accepting returns' : ' — full'}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <button onClick={() => onConfirm(sel)} className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-semibold text-sm transition-colors">
            Confirm Return
          </button>
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-display font-semibold text-sm transition-colors">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Borrows() {
  const { active, history, returnUmbrella } = useBorrows()
  const [tick, setTick] = useState(0)
  const [showReturn, setShowReturn] = useState(false)
  const [toast, setToast] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setTick(t => t + 1), 1000)
    return () => clearInterval(id)
  }, [active])

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok }); setTimeout(() => setToast(null), 3000)
  }

  const handleReturn = (stationId) => {
    returnUmbrella(stationId)
    setShowReturn(false)
    showToast('Returned! Deposit of ₹150 released.')
  }

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900">
      <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-6">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-800 dark:text-slate-100">My Borrows</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Track your active umbrella and history</p>
        </div>

        {/* Active borrow */}
        <div>
          <p className="text-xs font-display font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">Active borrow</p>
          {active ? (
            <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 p-5 text-white shadow-xl shadow-blue-200/50 dark:shadow-blue-900/50">
              <p className="text-xs font-display font-semibold opacity-75 tracking-wide uppercase">Currently borrowed</p>
              <p className="font-display font-bold text-4xl tracking-tight my-1 font-tabular"
                 style={{ fontVariantNumeric: 'tabular-nums' }}>
                {timerStr(active.startTime)}
              </p>
              <p className="text-sm opacity-80 mb-3">{feeLabel(active.startTime)}</p>
              <div className="flex gap-2 mb-3 flex-wrap text-xs">
                <span className="bg-white/15 rounded-lg px-2 py-1 opacity-90">⏱ Return within 48h</span>
                <span className="bg-white/15 rounded-lg px-2 py-1 opacity-90">💧 Dryer available at station</span>
              </div>
              <div className="flex gap-2 flex-wrap mb-4">
                {[
                  ['Umbrella', active.umbrellaId],
                  ['Borrowed from', active.stationName],
                  ['Free until', new Date(active.startTime + 3600000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })],
                ].map(([l, v]) => (
                  <div key={l} className="bg-white/15 rounded-xl px-3 py-2">
                    <p className="text-xs opacity-75">{l}</p>
                    <p className="font-display font-semibold text-sm">{v}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => setShowReturn(true)} className="px-4 py-2.5 rounded-xl bg-white text-blue-600 font-display font-semibold text-sm hover:bg-blue-50 transition-colors">
                  Return Umbrella
                </button>
                <button onClick={() => navigate('/')} className="px-4 py-2.5 rounded-xl bg-white/15 text-white border border-white/25 font-display font-semibold text-sm hover:bg-white/25 transition-colors">
                  Find Return Station
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-8 text-center">
              <div className="text-4xl mb-3 opacity-30">☂</div>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-4">No active borrow</p>
              <button onClick={() => navigate('/scan')} className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-semibold text-sm transition-colors">
                Borrow an Umbrella
              </button>
            </div>
          )}
        </div>

        {/* History */}
        <div>
          <p className="text-xs font-display font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">History</p>
          {history.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-6">No history yet</p>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
              {history.map((h, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3.5">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-sm shrink-0">☂</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-slate-700 dark:text-slate-200 truncate">{h.borrowStation} → {h.returnStation}</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{h.date} · {h.duration}</p>
                  </div>
                  <span className="font-display font-semibold text-sm text-slate-700 dark:text-slate-200 shrink-0">
                    {h.fee ? `₹${h.fee}` : <span className="text-emerald-600 dark:text-emerald-400">Free</span>}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showReturn && <ReturnModal onConfirm={handleReturn} onClose={() => setShowReturn(false)} />}

      {toast && (
        <div className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium text-white shadow-lg whitespace-nowrap ${toast.ok ? 'bg-emerald-600' : 'bg-red-500'}`}>
          {toast.ok ? '✓' : '✗'} {toast.msg}
        </div>
      )}
    </div>
  )
}
