import { useState, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { STATIONS } from '../data/stations'
import { logActivity } from '../utils/activityLog'

function fmt(ms) {
  const s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60)
  if (h > 0) return `${h}h ${m % 60}m`
  if (m > 0) return `${m}m`
  return `${s}s`
}

function key(uid) { return `rs_borrows_${uid}` }

function load(uid) {
  try { const r = localStorage.getItem(key(uid)); return r ? JSON.parse(r) : { active: null, history: [] } }
  catch { return { active: null, history: [] } }
}

function persist(uid, data) {
  try { localStorage.setItem(key(uid), JSON.stringify(data)) } catch {}
}

export function useBorrows() {
  const { user } = useAuth()
  const [data, setData] = useState(() => {
    const d = user ? load(user.uid) : { active: null, history: [] }
    // seed demo history if empty
    if (d.history.length === 0) {
      d.history = [
        { id: 'UM-7142', borrowStation: 'VIT Main Gate', returnStation: 'VIT Central Library', duration: '1h 12m', fee: 0, date: '8 Dec, 10:30 AM' },
        { id: 'UM-5831', borrowStation: 'Katpadi Junction', returnStation: 'Sathuvachari', duration: '2h 45m', fee: 9, date: '5 Dec, 03:15 PM' },
      ]
    }
    return d
  })

  const borrow = useCallback((stationId) => {
    const st = STATIONS.find(s => s.id === stationId)
    if (!st || st.avail === 0) return false
    st.avail = Math.max(0, st.avail - 1)
    const next = {
      ...data,
      active: {
        stationId,
        stationName: st.name,
        umbrellaId: 'UM-' + Math.floor(1000 + Math.random() * 9000),
        startTime: Date.now(),
        deposit: 150,
      },
    }
    setData(next)
    if (user) persist(user.uid, next)
    logActivity(user?.uid, user?.name, 'borrow', { stationId, stationName: st.name, umbrellaId: next.active.umbrellaId })
    return true
  }, [data, user])

  const returnUmbrella = useCallback((returnStationId) => {
    if (!data.active) return
    const rs = STATIONS.find(s => s.id === returnStationId)
    if (rs) rs.avail = Math.min(rs.cap, rs.avail + 1)
    const dur = Date.now() - data.active.startTime
    const hrs = dur / 3600000
    const days = dur / 86400000
    // 1st hour free → ₹5/hr → after 48h overdue: ₹10/day
    const fee = hrs <= 1 ? 0
      : hrs <= 48 ? Math.round((hrs - 1) * 5)
      : Math.round(10 + Math.ceil(days) * 10)
    const item = {
      id: data.active.umbrellaId,
      borrowStation: data.active.stationName,
      returnStation: rs?.name || 'Unknown',
      duration: fmt(dur),
      fee,
      date: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    }
    const next = { active: null, history: [item, ...(data.history || [])].slice(0, 20) }
    setData(next)
    if (user) persist(user.uid, next)
    logActivity(user?.uid, user?.name, 'return', { umbrellaId: item.id, borrowStation: item.borrowStation, returnStation: item.returnStation, duration: item.duration, fee: item.fee })
  }, [data, user])

  return { active: data.active, history: data.history || [], borrow, returnUmbrella }
}
