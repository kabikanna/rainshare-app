import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { STATIONS } from '../data/stations'
import { useBorrows } from '../hooks/useBorrows'

// ── Haversine distance ────────────────────────────────────────────────────────
function haversine([la1,ln1],[la2,ln2]){const R=6371000,r=Math.PI/180,d=(la2-la1)*r,e=(ln2-ln1)*r,a=Math.sin(d/2)**2+Math.cos(la1*r)*Math.cos(la2*r)*Math.sin(e/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}
function fmtDist(m){return m<1000?`${Math.round(m)} m`:`${(m/1000).toFixed(1)} km`}

// ── Teardrop SVG pin ──────────────────────────────────────────────────────────
function stationIcon(station, selected=false) {
  const fill = station.avail===0?'#ef4444':station.avail<=2?'#f59e0b':'#10b981'
  const cls  = station.avail===0?'full':station.avail<=2?'low':'avail'
  const count= station.avail===0?'✕':station.avail
  const selGlow = selected?`<path d="M18 46 C18 46 2 27 2 17 A16 16 0 1 1 34 17 C34 27 18 46 18 46Z" fill="none" stroke="#3b82f6" stroke-width="2.5" opacity="0.7"/>`:'';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="50" viewBox="0 0 38 50">
    <defs>
      <filter id="sh${station.id}" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="3" stdDeviation="3.5" flood-color="rgba(0,0,0,0.28)"/>
      </filter>
      <linearGradient id="g${station.id}" x1="30%" y1="10%" x2="70%" y2="90%">
        <stop offset="0%" stop-color="white" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="black" stop-opacity="0.1"/>
      </linearGradient>
    </defs>
    <path d="M19 48 C19 48 4 29 4 18 A15 15 0 1 1 34 18 C34 29 19 48 19 48Z" fill="${fill}" filter="url(#sh${station.id})"/>
    <path d="M19 48 C19 48 4 29 4 18 A15 15 0 1 1 34 18 C34 29 19 48 19 48Z" fill="url(#g${station.id})"/>
    ${selGlow}
    <text x="19" y="15.5" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-size="12" fill="white" opacity="0.9">☂</text>
    <text x="19" y="26" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-weight="800" font-size="11" fill="white">${count}</text>
  </svg>`
  return L.divIcon({
    className:`rs-pin ${cls}${selected?' sel':''}`,
    html:svg,
    iconSize:[38,50],iconAnchor:[19,49],popupAnchor:[0,-52],
  })
}

// ── Heater marker (red, shown near each station) ──────────────────────────────
function heaterIcon(index) {
  const offset = index===0 ? '-14px' : '2px'
  const svg = `<div style="position:relative;width:22px;height:22px">
    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22">
      <defs>
        <filter id="hsh" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="rgba(220,38,38,0.4)"/>
        </filter>
      </defs>
      <circle cx="11" cy="11" r="10" fill="#dc2626" filter="url(#hsh)"/>
      <circle cx="11" cy="11" r="10" fill="white" fill-opacity="0.15"/>
      <text x="11" y="15" text-anchor="middle" font-size="11">🔥</text>
    </svg>
  </div>`
  return L.divIcon({
    className:'heater-marker',
    html: svg,
    iconSize:[22,22], iconAnchor:[11,11],
  })
}

const userIcon = L.divIcon({
  className:'',html:'<div class="user-dot"></div>',iconSize:[16,16],iconAnchor:[8,8],
})

// ── Inner map helpers ─────────────────────────────────────────────────────────
function MapFly({target}){const map=useMap();useEffect(()=>{if(target)map.flyTo(target,17,{duration:1})},[target]);return null}
function MapClickDismiss({onDismiss}){useMapEvents({click:onDismiss});return null}

function ZoomControls(){
  const map=useMap()
  return(
    <div className="absolute bottom-24 right-3 z-[1000] flex flex-col gap-1.5 lg:bottom-6">
      <button onClick={()=>map.zoomIn()} className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 text-xl hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors">+</button>
      <button onClick={()=>map.zoomOut()} className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 text-xl hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors">−</button>
    </div>
  )
}

function GeolocateButton({onLocate}){
  const map=useMap(),markerRef=useRef(null),[loading,setLoading]=useState(false)
  const locate=()=>{
    if(!navigator.geolocation)return
    setLoading(true)
    navigator.geolocation.getCurrentPosition(pos=>{
      const{latitude:lat,longitude:lng}=pos.coords
      map.flyTo([lat,lng],16,{duration:1.2})
      if(markerRef.current)markerRef.current.setLatLng([lat,lng])
      else{const m=L.marker([lat,lng],{icon:userIcon}).addTo(map);m.bindPopup('<b style="font-family:Space Grotesk">📍 You are here</b>');markerRef.current=m}
      onLocate?.([lat,lng]);setLoading(false)
    },()=>setLoading(false),{timeout:8000})
  }
  return(
    <button onClick={locate} title="My location" className="absolute bottom-40 right-3 z-[1000] w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors lg:bottom-24">
      {loading
        ?<svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
        :<svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
      }
    </button>
  )
}

// ── Station detail card (used in popup + bottom sheet) ────────────────────────
function StationCard({station,onBorrow,dark=false,compact=false}){
  const pct=Math.round((station.avail/station.cap)*100)
  const color=station.avail===0?'#ef4444':station.avail<=2?'#f59e0b':'#10b981'
  const bg=dark?'#1e293b':'#ffffff'
  const fg=dark?'#f1f5f9':'#0f172a'
  const sub=dark?'#94a3b8':'#64748b'
  const tile=dark?'#0f172a':'#f8fafc'
  const border=dark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)'
  const dirUrl=`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}&travelmode=walking`
  const typeBadge={campus:'🏫 Campus',transit:'🚌 Transit',hospital:'🏥 Hospital',street:'🏙 Street'}
  return(
    <div style={{fontFamily:'Inter,sans-serif',padding:compact?'12px 14px':'16px',background:bg,minWidth:220}}>
      {/* Header */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:4}}>
        <div>
          <div style={{fontFamily:'Space Grotesk,sans-serif',fontWeight:700,fontSize:15,color:fg,lineHeight:1.2,marginBottom:3}}>{station.name}</div>
          <span style={{fontSize:10,fontWeight:600,color:sub,background:tile,border:`1px solid ${border}`,borderRadius:6,padding:'2px 6px'}}>{typeBadge[station.type]||station.type}</span>
        </div>
        <div style={{background:color+'22',color,fontSize:11,fontWeight:700,padding:'4px 10px',borderRadius:100,whiteSpace:'nowrap',marginLeft:8,flexShrink:0}}>
          {station.avail===0?'Not available':station.avail<=2?`${station.avail} left`:`${station.avail} free`}
        </div>
      </div>

      {/* Address */}
      <div style={{fontSize:11,color:sub,marginBottom:10,marginTop:6}}>{station.addr}</div>

      {/* Availability bar */}
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
        <div style={{fontSize:28,fontWeight:800,color,fontFamily:'Space Grotesk,sans-serif',lineHeight:1}}>{station.avail}</div>
        <div style={{flex:1}}>
          <div style={{height:6,background:dark?'#334155':'#e2e8f0',borderRadius:4,overflow:'hidden',marginBottom:3}}>
            <div style={{height:'100%',width:pct+'%',background:color,borderRadius:4,transition:'width 0.5s ease'}}/>
          </div>
          <div style={{fontSize:11,color:sub}}>of {station.cap} umbrellas · {station.hours}</div>
        </div>
      </div>

      {/* Heater info */}
      <div style={{display:'flex',alignItems:'center',gap:8,background:tile,border:`1px solid ${border}`,borderRadius:10,padding:'8px 10px',marginBottom:10}}>
        <span style={{fontSize:18}}>🌬️</span>
        <div>
          <div style={{fontSize:12,fontWeight:600,color:fg,fontFamily:'Space Grotesk,sans-serif'}}>2 umbrella dryers on-site</div>
          <div style={{fontSize:11,color:sub}}>Dry a wet umbrella in ~20 seconds</div>
        </div>
      </div>

      {/* Pricing */}
      <div style={{display:'flex',gap:6,marginBottom:10}}>
        {[['1st hour','Free','#10b981'],['After that','₹5/hr','#3b82f6'],['After 48h','₹10/day','#f59e0b']].map(([l,v,c])=>(
          <div key={l} style={{flex:1,background:tile,border:`1px solid ${border}`,borderRadius:8,padding:'6px 4px',textAlign:'center'}}>
            <div style={{fontSize:10,color:sub,marginBottom:2}}>{l}</div>
            <div style={{fontSize:12,fontWeight:700,color:c,fontFamily:'Space Grotesk,sans-serif'}}>{v}</div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div style={{display:'flex',gap:8}}>
        {station.avail>0
          ?<button onClick={()=>onBorrow(station.id)} style={{flex:1,padding:'10px',background:'#2563eb',color:'#fff',border:'none',borderRadius:10,fontFamily:'Space Grotesk,sans-serif',fontWeight:600,fontSize:13,cursor:'pointer',transition:'background 0.15s'}}
              onMouseOver={e=>e.target.style.background='#1d4ed8'} onMouseOut={e=>e.target.style.background='#2563eb'}>
              Borrow here ☂
            </button>
          :<div style={{flex:1,textAlign:'center',color:'#ef4444',fontSize:13,padding:'10px 0',fontWeight:600}}>Station full</div>
        }
        <a href={dirUrl} target="_blank" rel="noopener noreferrer" title="Walking directions"
           style={{padding:'10px 12px',background:tile,border:`1px solid ${border}`,borderRadius:10,cursor:'pointer',textDecoration:'none',display:'flex',alignItems:'center',justifyContent:'center',gap:4,color:fg,fontSize:12,fontWeight:600,fontFamily:'Space Grotesk,sans-serif'}}>
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
          Go
        </a>
      </div>
    </div>
  )
}

// ── Legend chip ───────────────────────────────────────────────────────────────
function Legend(){
  return(
    <div className="absolute bottom-6 left-3 z-[1000] bg-white/90 dark:bg-slate-800/90 backdrop-blur border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 shadow-lg hidden lg:flex gap-3">
      {[['#10b981','Available'],['#f59e0b','Low (≤2)'],['#ef4444','Not available']].map(([c,l])=>(
        <div key={l} className="flex items-center gap-1.5">
          <div style={{width:9,height:9,borderRadius:'50%',background:c}}/>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{l}</span>
        </div>
      ))}
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function MapView() {
  const [stations,setStations]=useState(STATIONS)
  const [selected,setSelected]=useState(null)
  const [flyTarget,setFlyTarget]=useState(null)
  const [search,setSearch]=useState('')
  const [filter,setFilter]=useState('all')
  const [typeFilter,setTypeFilter]=useState('all')
  const [userPos,setUserPos]=useState(null)
  const [rainBanner,setRainBanner]=useState(true)
  const [mapType,setMapType]=useState('road')
  const [showTraffic,setShowTraffic]=useState(false)
  const [editMode,setEditMode]=useState(false)
  const [pinOverrides,setPinOverrides]=useState({})
  const [syncStatus,setSyncStatus]=useState(null) // null | 'saving' | 'ok' | 'err'

  // Load overrides from GitHub Contents API (no CDN cache) with localStorage fallback
  useEffect(()=>{
    const apiUrl='https://api.github.com/repos/kabikanna/rainshare-app/contents/public/pin-overrides.json?ref=master'
    fetch(apiUrl,{headers:{Accept:'application/vnd.github+json'}})
      .then(r=>r.json())
      .then(file=>{
        const data=JSON.parse(atob(file.content.replace(/\n/g,'')))
        setPinOverrides(data)
        try{localStorage.setItem('kudago_pins',JSON.stringify(data))}catch{}
      })
      .catch(()=>{
        try{const s=localStorage.getItem('kudago_pins');if(s)setPinOverrides(JSON.parse(s))}catch{}
      })
  },[])

  const savePin=(id,lat,lng)=>{
    // Instant local update
    const next={...pinOverrides,[id]:{lat:parseFloat(lat.toFixed(6)),lng:parseFloat(lng.toFixed(6))}}
    setPinOverrides(next)
    try{localStorage.setItem('kudago_pins',JSON.stringify(next))}catch{}
    setSyncStatus('saving')
    // Sync to GitHub so ALL users see the fix
    fetch('/api/update-pins',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id,lat,lng}),
    })
      .then(r=>r.json())
      .then(d=>{
        if(d.ok){setSyncStatus('ok');showToast('📍 Pin saved — everyone will see this fix')}
        else{setSyncStatus('err');showToast('Saved locally. GitHub sync failed.',false)}
      })
      .catch(()=>{setSyncStatus('err');showToast('Saved locally. Check GITHUB_TOKEN env var.',false)})
  }

  const stationsWithOverrides=stations.map(s=>pinOverrides[s.id]?{...s,...pinOverrides[s.id]}:s)
  const {borrow}=useBorrows()
  const [toast,setToast]=useState(null)
  const isDark=document.documentElement.classList.contains('dark')
  const isDesktop=window.innerWidth>=1024

  const showToast=(msg,ok=true)=>{setToast({msg,ok});setTimeout(()=>setToast(null),3500)}

  const handleBorrow=(id)=>{
    const ok=borrow(id)
    if(ok){setStations([...STATIONS]);setSelected(null);showToast('Umbrella borrowed! Return within 48 hours.')}
    else showToast('No umbrellas available at this station.',false)
  }

  const selectStation=(s)=>{setSelected(s);setFlyTarget([s.lat,s.lng])}
  const distTo=(s)=>userPos?haversine(userPos,[s.lat,s.lng]):null

  const filtered=stationsWithOverrides
    .filter(s=>{
      if(filter==='avail')return s.avail>0
      if(filter==='full') return s.avail===0
      return true
    })
    .filter(s=>typeFilter==='all'||s.type===typeFilter)
    .filter(s=>!search||(s.name+s.addr).toLowerCase().includes(search.toLowerCase()))
    .sort((a,b)=>userPos?distTo(a)-distTo(b):b.avail-a.avail)

  const totalAvail=stations.reduce((n,s)=>n+s.avail,0)

  const goNearest=()=>{
    const avail=stations.filter(s=>s.avail>0)
    if(!avail.length)return showToast('No stations with umbrellas available.',false)
    const nearest=userPos?avail.reduce((best,s)=>distTo(s)<distTo(best)?s:best,avail[0]):avail[0]
    selectStation(nearest)
    showToast(`Nearest: ${nearest.name}`)
  }

  // Real-time simulation
  useEffect(()=>{
    const id=setInterval(()=>{
      const s=STATIONS[Math.floor(Math.random()*STATIONS.length)]
      s.avail=Math.max(0,Math.min(s.cap,s.avail+(Math.random()<0.5?1:-1)))
      setStations([...STATIONS])
    },20000)
    return()=>clearInterval(id)
  },[])

  return(
    <div className="flex h-full min-h-0 overflow-hidden">

      {/* ── Map area ── */}
      <div className="relative flex-1 overflow-hidden">

        <MapContainer center={[12.9450,79.1420]} zoom={13} className="w-full h-full z-0" zoomControl={false} attributionControl={true}>
          <TileLayer
            key={mapType}
            url={`https://mt{s}.google.com/vt/lyrs=${mapType==='road'?'m':mapType==='terrain'?'p':'y'}&x={x}&y={y}&z={z}`}
            attribution='&copy; <a href="https://maps.google.com">Google Maps</a>'
            subdomains={['0','1','2','3']}
            maxZoom={22}
          />
          {showTraffic&&(
            <TileLayer
              url="https://mt{s}.google.com/vt/lyrs=h&x={x}&y={y}&z={z}"
              subdomains={['0','1','2','3']}
              maxZoom={22}
              opacity={0.8}
            />
          )}
          <MapFly target={flyTarget}/>
          <ZoomControls/>
          <GeolocateButton onLocate={setUserPos}/>
          <MapClickDismiss onDismiss={()=>setSelected(null)}/>
          <Legend/>

          {filtered.map(s=>(
            <Marker key={s.id} position={[s.lat,s.lng]} icon={stationIcon(s,selected?.id===s.id)}
              draggable={editMode}
              eventHandlers={{
                click:(e)=>{if(!editMode){L.DomEvent.stopPropagation(e);selectStation(s)}},
                dragend:(e)=>{const{lat,lng}=e.target.getLatLng();savePin(s.id,lat,lng)},
              }}>
              {isDesktop&&!editMode&&(
                <Popup maxWidth={290}>
                  <StationCard station={s} onBorrow={handleBorrow} dark={isDark}/>
                </Popup>
              )}
            </Marker>
          ))}
        </MapContainer>

        {/* Rain alert banner */}
        {rainBanner&&(
          <div className="absolute top-3 left-3 right-3 z-[1001]">
            <div className="bg-blue-600 text-white rounded-2xl px-4 py-2.5 shadow-lg flex items-center gap-3">
              <span className="text-lg shrink-0">🌧</span>
              <div className="flex-1 min-w-0">
                <p className="font-display font-semibold text-sm">Rain expected in Vellore tonight</p>
                <p className="text-xs opacity-80">70% probability · Grab an umbrella before it starts</p>
              </div>
              <button onClick={()=>setRainBanner(false)} className="shrink-0 w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-xs font-bold transition-colors">×</button>
            </div>
          </div>
        )}

        {/* Search bar */}
        <div className={`absolute z-[1000] left-3 right-3 ${rainBanner?'top-20':'top-3'} transition-all duration-300`}>
          <div className="relative">
            <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search stations…"
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/95 dark:bg-slate-800/95 backdrop-blur border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 text-sm shadow-lg outline-none focus:border-blue-400 placeholder:text-slate-400 transition-colors"/>
            {search&&<button onClick={()=>setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-lg leading-none">×</button>}
          </div>
        </div>

        {/* Nearest button */}
        <button onClick={goNearest} className="absolute top-16 right-3 z-[1000] h-9 px-3 rounded-full bg-white/95 dark:bg-slate-800/95 backdrop-blur border border-slate-200/80 dark:border-slate-700/80 shadow-lg text-xs font-display font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5" style={{top: rainBanner?'5.5rem':'4rem'}}>
          <span>☂</span> Nearest
        </button>

        {/* Edit mode banner */}
        {editMode&&(
          <div className="absolute top-0 left-0 right-0 z-[1002] bg-amber-500 text-white text-xs font-display font-bold text-center py-2 shadow-lg flex items-center justify-center gap-2">
            ✏️ PIN EDIT MODE — Drag any pin to fix its location
            {syncStatus==='saving'&&<span className="opacity-80">· saving…</span>}
            {syncStatus==='ok'&&<span className="bg-white/25 px-2 py-0.5 rounded-full">✓ synced for everyone</span>}
            {syncStatus==='err'&&<span className="bg-red-700/40 px-2 py-0.5 rounded-full">⚠ local only</span>}
          </div>
        )}

        {/* Map type + traffic controls */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] flex flex-col items-center gap-1.5 lg:flex-row lg:gap-2">
          {/* Layer switcher */}
          <div className="flex rounded-full bg-white/95 dark:bg-slate-800/95 backdrop-blur border border-slate-200/80 dark:border-slate-700/80 shadow-lg overflow-hidden">
            {[['road','🗺','Road'],['terrain','🏔','Terrain'],['satellite','🛰','Sat']].map(([type,icon,label])=>(
              <button key={type} onClick={()=>setMapType(type)}
                className={`px-2.5 py-1.5 text-xs font-display font-semibold transition-colors flex items-center gap-1 ${mapType===type?'bg-blue-600 text-white':'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
                <span>{icon}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>
          {/* Edit + Traffic row */}
          <div className="flex gap-1.5">
            <button onClick={()=>setEditMode(e=>!e)}
              className={`h-8 px-2.5 rounded-full backdrop-blur border shadow-lg text-xs font-display font-semibold transition-colors flex items-center gap-1 ${editMode?'bg-amber-500 border-amber-400 text-white':'bg-white/95 dark:bg-slate-800/95 border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
              ✏️ {editMode?'Done':'Edit Pins'}
            </button>
            <button onClick={()=>setShowTraffic(t=>!t)}
              className={`h-8 px-2.5 rounded-full backdrop-blur border shadow-lg text-xs font-display font-semibold transition-colors flex items-center gap-1 ${showTraffic?'bg-red-500 border-red-400 text-white':'bg-white/95 dark:bg-slate-800/95 border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
              🚦 Traffic
            </button>
          </div>
        </div>

        {/* Toast */}
        {toast&&(
          <div className={`absolute bottom-36 left-1/2 -translate-x-1/2 z-[1100] flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white shadow-xl whitespace-nowrap ${toast.ok?'bg-emerald-500':'bg-red-500'}`}>
            {toast.ok?'✓':'✗'} {toast.msg}
          </div>
        )}

        {/* Mobile bottom sheet — z-[1050] covers the bottom nav when open */}
        <div className={`bottom-sheet lg:hidden fixed bottom-0 left-0 right-0 z-[1050] bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl pb-16 ${selected?'open':''}`}
          onClick={e=>e.stopPropagation()}>
          {selected&&(
            <>
              <div className="flex justify-center pt-3 pb-0">
                <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700"/>
              </div>
              <button onClick={()=>setSelected(null)}
                className="absolute top-3.5 right-4 w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 font-bold text-sm">×</button>
              <StationCard station={selected} onBorrow={handleBorrow} dark={isDark}/>
            </>
          )}
        </div>
      </div>

      {/* ── Desktop sidebar ── */}
      <aside className="hidden lg:flex flex-col w-80 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 overflow-hidden">

        {/* Sidebar header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <div className="flex items-center justify-between mb-1">
            <p className="font-display font-bold text-base">Stations near VIT</p>
            <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-semibold">{totalAvail} ☂ available</span>
          </div>
          <p className="text-xs opacity-75">{filtered.length} of {stations.length} stations · {userPos?'sorted by distance':'sorted by availability'}</p>

          {/* Rain info in sidebar */}
          <div className="mt-3 bg-white/15 rounded-xl px-3 py-2 flex items-center gap-2">
            <span>🌧</span>
            <div>
              <p className="text-xs font-semibold">Rain tonight — 70% chance</p>
              <p className="text-xs opacity-75">Vellore district forecast</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="px-3 pt-3 pb-2 space-y-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex gap-1.5">
            {[['all','All'],['avail','Available'],['full','Not available']].map(([v,l])=>(
              <button key={v} onClick={()=>setFilter(v)}
                className={`flex-1 py-1.5 rounded-full text-xs font-display font-semibold border transition-colors ${filter===v?'bg-blue-600 border-blue-600 text-white':'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >{l}</button>
            ))}
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {[['all','All types'],['campus','Campus'],['transit','Transit'],['hospital','Hospital'],['street','Street']].map(([v,l])=>(
              <button key={v} onClick={()=>setTypeFilter(v)}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-display font-semibold border transition-colors ${typeFilter===v?'bg-slate-800 dark:bg-slate-200 border-slate-800 dark:border-slate-200 text-white dark:text-slate-900':'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >{l}</button>
            ))}
          </div>
        </div>

        {/* Station list */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length===0&&(
            <div className="text-center py-10 text-slate-400 dark:text-slate-500 text-sm">No stations match filters</div>
          )}
          {filtered.map(s=>{
            const dist=distTo(s)
            const isSelected=selected?.id===s.id
            const color=s.avail===0?'bg-red-500':s.avail<=2?'bg-amber-400':'bg-emerald-500'
            const badge=s.avail===0?'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400':s.avail<=2?'text-amber-600 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400':'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-400'
            return(
              <div key={s.id} onClick={()=>selectStation(s)}
                className={`flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-slate-100 dark:border-slate-800 hover:bg-blue-50/60 dark:hover:bg-slate-800/60 transition-colors ${isSelected?'bg-blue-50 dark:bg-blue-900/20 border-l-2 border-l-blue-500':''}`}>
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${color}`}/>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">{s.name}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{dist?fmtDist(dist)+' away':''} 🌬️ 2 dryers</p>
                </div>
                <span className={`text-xs font-display font-bold px-2 py-0.5 rounded-full shrink-0 ${badge}`}>
                  {s.avail===0?'Not available':s.avail<=2?`${s.avail} left`:`${s.avail}`}
                </span>
              </div>
            )
          })}
        </div>

        {/* Nearest button */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800">
          <button onClick={goNearest}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-semibold text-sm transition-colors flex items-center justify-center gap-2">
            <span>☂</span> Go to nearest available
          </button>
        </div>
      </aside>
    </div>
  )
}
