import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { STATIONS } from '../data/stations'
import { useBorrows } from '../hooks/useBorrows'

// ── Haversine distance (metres) ───────────────────────────────────────────────
function haversine([lat1, lng1], [lat2, lng2]) {
  const R = 6371000, rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin(dLng/2)**2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
}
function fmtDist(m) {
  return m < 1000 ? `${Math.round(m)} m` : `${(m/1000).toFixed(1)} km`
}

// ── Teardrop station pin (SVG divIcon) ────────────────────────────────────────
function stationIcon(station, selected = false) {
  const fill = station.avail === 0 ? '#dc2626' : station.avail <= 2 ? '#d97706' : '#15a057'
  const cls = station.avail === 0 ? 'full' : station.avail <= 2 ? 'low' : 'avail'
  const count = station.avail === 0 ? '✕' : station.avail
  const selRing = selected ? `<circle cx="16" cy="16" r="14.5" fill="none" stroke="#2563eb" stroke-width="3" opacity="0.5"/>` : ''
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="44" viewBox="0 0 32 44">
      <ellipse cx="16" cy="16" rx="14" ry="14" fill="${fill}" filter="url(#sh)"/>
      <defs>
        <filter id="sh" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="rgba(0,0,0,0.3)"/>
        </filter>
      </defs>
      ${selRing}
      <path d="M16 30 Q9 22 9 16" fill="none" stroke="${fill}" stroke-width="1" opacity="0"/>
      <polygon points="10,25 22,25 16,43" fill="${fill}"/>
      <ellipse cx="16" cy="16" rx="14" ry="14" fill="${fill}"/>
      <text x="16" y="13.5" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-weight="700" font-size="9" fill="white" dy="0">
        ☂
      </text>
      <text x="16" y="23" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-weight="700" font-size="10" fill="white">
        ${count}
      </text>
      ${selected ? `<ellipse cx="16" cy="16" rx="14" ry="14" fill="none" stroke="#2563eb" stroke-width="3" opacity="0.6"/>` : ''}
    </svg>`
  return L.divIcon({
    className: `station-pin-drop ${cls}${selected ? ' sel' : ''}`,
    html: svg,
    iconSize: [32, 44], iconAnchor: [16, 43], popupAnchor: [0, -46],
  })
}

const userIcon = L.divIcon({
  className: '', html: '<div class="user-dot"></div>',
  iconSize: [16, 16], iconAnchor: [8, 8],
})

// ── Fly-to helper ─────────────────────────────────────────────────────────────
function MapFly({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo(target, 17, { duration: 1 })
  }, [target])
  return null
}

// ── Zoom controls (inside MapContainer so useMap works) ───────────────────────
function ZoomControls() {
  const map = useMap()
  return (
    <div className="absolute bottom-6 right-3 z-[1000] flex flex-col gap-1.5">
      <button
        onClick={() => map.zoomIn()}
        className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 text-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        title="Zoom in"
      >+</button>
      <button
        onClick={() => map.zoomOut()}
        className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 text-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        title="Zoom out"
      >−</button>
    </div>
  )
}

// ── Map click to dismiss bottom sheet ─────────────────────────────────────────
function MapClickDismiss({ onDismiss }) {
  useMapEvents({ click: onDismiss })
  return null
}

// ── Geolocation button ────────────────────────────────────────────────────────
function GeolocateButton({ onLocate }) {
  const map = useMap()
  const markerRef = useRef(null)
  const [loading, setLoading] = useState(false)

  const locate = () => {
    if (!navigator.geolocation) return
    setLoading(true)
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude: lat, longitude: lng } = pos.coords
      map.flyTo([lat, lng], 16, { duration: 1.2 })
      if (markerRef.current) markerRef.current.setLatLng([lat, lng])
      else {
        const m = L.marker([lat, lng], { icon: userIcon }).addTo(map)
        m.bindPopup('<div style="font-family:Space Grotesk,sans-serif;font-weight:600;padding:8px 4px">📍 You are here</div>')
        markerRef.current = m
      }
      onLocate?.([lat, lng])
      setLoading(false)
    }, () => setLoading(false), { timeout: 8000 })
  }

  return (
    <button
      onClick={locate}
      title="My location"
      className="absolute bottom-24 right-3 z-[1000] w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
    >
      {loading
        ? <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
        : <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
      }
    </button>
  )
}

// ── Shared station card content ───────────────────────────────────────────────
function StationCard({ station, onBorrow, dark = false }) {
  const pct = Math.round((station.avail / station.cap) * 100)
  const color = station.avail === 0 ? '#dc2626' : station.avail <= 2 ? '#d97706' : '#15a057'
  const bg = dark ? '#1e293b' : '#fff'
  const fg = dark ? '#f1f5f9' : '#0f172a'
  const sub = dark ? '#94a3b8' : '#64748b'
  const tile = dark ? '#0f172a' : '#f1f5f9'
  const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}&travelmode=walking`
  return (
    <div style={{ fontFamily: 'Inter, sans-serif', padding: '16px', background: bg, color: fg }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
        <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 15, color: fg, maxWidth: 170, lineHeight: 1.2 }}>{station.name}</div>
        <div style={{ background: color + '20', color, fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 100, whiteSpace: 'nowrap', marginLeft: 8 }}>
          {station.avail === 0 ? 'Full' : station.avail <= 2 ? `${station.avail} left` : `${station.avail} free`}
        </div>
      </div>
      <div style={{ fontSize: 12, color: sub, marginBottom: 10 }}>{station.addr}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <div style={{ fontSize: 24, fontWeight: 700, color, fontFamily: 'Space Grotesk, sans-serif' }}>{station.avail}</div>
        <div style={{ flex: 1 }}>
          <div style={{ height: 5, background: dark ? '#334155' : '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: pct + '%', background: color, borderRadius: 4, transition: 'width 0.4s' }} />
          </div>
          <div style={{ fontSize: 11, color: sub, marginTop: 3 }}>of {station.cap} · {station.hours}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        {[['1st hr', 'Free'], ['After', '₹5/hr'], ['48h+', '₹10/day']].map(([l, v]) => (
          <div key={l} style={{ flex: 1, background: tile, borderRadius: 8, padding: '5px 4px', textAlign: 'center' }}>
            <div style={{ fontSize: 10, color: sub }}>{l}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: fg, fontFamily: 'Space Grotesk, sans-serif' }}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 10, fontSize: 11, color: sub, background: tile, borderRadius: 8, padding: '5px 8px', alignItems: 'center' }}>
        <span>🌬</span>
        <span>Built-in dryer at station for wet umbrellas · Return within 48h</span>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {station.avail > 0
          ? <button onClick={() => onBorrow(station.id)} style={{ flex: 1, padding: '9px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 10, fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              Borrow ☂
            </button>
          : <div style={{ flex: 1, textAlign: 'center', color: '#dc2626', fontSize: 13, padding: '9px 0' }}>No umbrellas available</div>
        }
        <a href={dirUrl} target="_blank" rel="noopener noreferrer"
           style={{ padding: '9px 12px', background: tile, color: fg, border: 'none', borderRadius: 10, fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, fontSize: 13, cursor: 'pointer', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
           title="Walking directions">
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M12 2L19 21 12 17 5 21Z"/></svg>
        </a>
      </div>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function MapView() {
  const [stations, setStations] = useState(STATIONS)
  const [selected, setSelected] = useState(null)
  const [flyTarget, setFlyTarget] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [userPos, setUserPos] = useState(null)
  const { borrow } = useBorrows()
  const [toast, setToast] = useState(null)
  const isDark = document.documentElement.classList.contains('dark')
  const isDesktop = window.innerWidth >= 1024

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }

  const handleBorrow = (id) => {
    const ok = borrow(id)
    if (ok) {
      setStations([...STATIONS])
      setSelected(null)
      showToast('Umbrella borrowed! Return within 72 hours.')
    } else {
      showToast('No umbrellas available.', false)
    }
  }

  const selectStation = (s) => {
    setSelected(s)
    setFlyTarget([s.lat, s.lng])
  }

  // Distance helper
  const distTo = (s) => userPos ? haversine(userPos, [s.lat, s.lng]) : null

  // Filtered + sorted list
  const filtered = stations
    .filter(s => {
      if (filter === 'avail') return s.avail > 0
      if (filter === 'full')  return s.avail === 0
      return true
    })
    .filter(s => !search || (s.name + s.addr).toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (userPos) return distTo(a) - distTo(b)
      return b.avail - a.avail
    })

  const totalAvail = stations.reduce((n, s) => n + s.avail, 0)

  // Nearest available
  const goNearest = () => {
    const avail = stations.filter(s => s.avail > 0)
    if (!avail.length) return showToast('No stations available.', false)
    const nearest = userPos
      ? avail.reduce((best, s) => distTo(s) < distTo(best) ? s : best, avail[0])
      : avail[0]
    selectStation(nearest)
  }

  // Real-time simulation
  useEffect(() => {
    const id = setInterval(() => {
      const s = STATIONS[Math.floor(Math.random() * STATIONS.length)]
      s.avail = Math.max(0, Math.min(s.cap, s.avail + (Math.random() < 0.5 ? 1 : -1)))
      setStations([...STATIONS])
    }, 20000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="flex h-full overflow-hidden">
      {/* Map area */}
      <div className="relative flex-1 overflow-hidden">
        <MapContainer
          center={[12.9698, 79.1559]}
          zoom={14}
          className="w-full h-full z-0"
          zoomControl={false}
          attributionControl={true}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            subdomains="abcd"
            maxZoom={19}
          />
          <MapFly target={flyTarget} />
          <ZoomControls />
          <GeolocateButton onLocate={setUserPos} />
          <MapClickDismiss onDismiss={() => setSelected(null)} />

          {filtered.map(s => (
            <Marker
              key={s.id}
              position={[s.lat, s.lng]}
              icon={stationIcon(s, selected?.id === s.id)}
              eventHandlers={{ click: (e) => { L.DomEvent.stopPropagation(e); selectStation(s) } }}
            >
              {isDesktop && (
                <Popup>
                  <StationCard station={s} onBorrow={handleBorrow} dark={isDark} />
                </Popup>
              )}
            </Marker>
          ))}
        </MapContainer>

        {/* Search bar */}
        <div className="absolute top-3 left-3 right-3 z-[1000]">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search stations…"
              className="w-full pl-9 pr-4 py-2.5 rounded-full bg-white/95 dark:bg-slate-800/95 backdrop-blur border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm shadow-md outline-none focus:border-blue-400 placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Nearest available button */}
        <button
          onClick={goNearest}
          title="Fly to nearest available station"
          className="absolute top-16 right-3 z-[1000] px-3 h-9 rounded-full bg-white/95 dark:bg-slate-800/95 backdrop-blur border border-slate-200 dark:border-slate-700 shadow-md text-xs font-display font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5"
        >
          <span>☂</span> Nearest
        </button>

        {/* Toast */}
        {toast && (
          <div className={`absolute bottom-20 left-1/2 -translate-x-1/2 z-[1100] flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium text-white shadow-lg whitespace-nowrap ${toast.ok ? 'bg-emerald-600' : 'bg-red-500'}`}>
            {toast.ok ? '✓' : '✗'} {toast.msg}
          </div>
        )}

        {/* Mobile bottom sheet */}
        <div
          className={`bottom-sheet lg:hidden fixed bottom-0 left-0 right-0 z-[1050] bg-white dark:bg-slate-800 rounded-t-2xl shadow-2xl ${selected ? 'open' : ''}`}
          onClick={e => e.stopPropagation()}
        >
          {selected && (
            <>
              {/* drag handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-600" />
              </div>
              <button
                onClick={() => setSelected(null)}
                className="absolute top-3 right-4 w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-sm font-bold"
              >×</button>
              <StationCard station={selected} onBorrow={handleBorrow} dark={isDark} />
            </>
          )}
        </div>
      </div>

      {/* ── Station panel (desktop only) ── */}
      <aside className="hidden lg:flex flex-col w-72 bg-white dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700">
        {/* Summary + filters */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <p className="font-display font-semibold text-sm text-slate-700 dark:text-slate-200">Stations near VIT</p>
            <span className="text-xs text-slate-400 dark:text-slate-500">{totalAvail} available</span>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mb-2.5">
            {stations.length} stations · {totalAvail} umbrellas
            {userPos ? ' · sorted by distance' : ' · sorted by availability'}
          </p>
          <div className="flex gap-1.5">
            {[['all','All'],['avail','Available'],['full','Full']].map(([v,l]) => (
              <button
                key={v}
                onClick={() => setFilter(v)}
                className={`flex-1 py-1.5 rounded-full text-xs font-display font-semibold border transition-colors ${
                  filter === v
                    ? 'bg-blue-50 border-blue-400 text-blue-600 dark:bg-blue-900/30 dark:border-blue-500 dark:text-blue-400'
                    : 'border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
              >{l}</button>
            ))}
          </div>
        </div>

        {/* Station list */}
        <div className="flex-1 overflow-y-auto">
          {filtered.map(s => {
            const dist = distTo(s)
            const color = s.avail === 0 ? 'bg-red-500' : s.avail <= 2 ? 'bg-amber-500' : 'bg-emerald-500'
            const badge = s.avail === 0
              ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
              : s.avail <= 2
              ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400'
              : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
            return (
              <div
                key={s.id}
                onClick={() => selectStation(s)}
                className={`flex items-center gap-2.5 px-3 py-2.5 cursor-pointer border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors ${selected?.id === s.id ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
              >
                <div className={`w-2 h-2 rounded-full shrink-0 ${color}`} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-slate-700 dark:text-slate-200 truncate">{s.name}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">{dist ? fmtDist(dist) : s.hours}</p>
                </div>
                <span className={`text-xs font-display font-semibold px-2 py-0.5 rounded-full shrink-0 ${badge}`}>
                  {s.avail === 0 ? 'Full' : s.avail <= 2 ? `${s.avail} left` : `${s.avail} free`}
                </span>
              </div>
            )
          })}
        </div>

        {/* Nearest button */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={goNearest}
            className="w-full py-2 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-display font-semibold text-sm hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
          >
            ☂ Go to nearest available
          </button>
        </div>
      </aside>
    </div>
  )
}
