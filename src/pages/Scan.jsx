import { useRef, useState, useEffect } from 'react'
import jsQR from 'jsqr'
import { STATIONS } from '../data/stations'
import { useBorrows } from '../hooks/useBorrows'
import { useNavigate } from 'react-router-dom'

export default function Scan() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const rafRef = useRef(null)
  const streamRef = useRef(null)
  const [cameraOn, setCameraOn] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanned, setScanned] = useState(null) // station
  const [manualCode, setManualCode] = useState('')
  const [toast, setToast] = useState(null)
  const { borrow, active } = useBorrows()
  const navigate = useNavigate()

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok }); setTimeout(() => setToast(null), 3500)
  }

  // QR scan loop
  const scanLoop = () => {
    const v = videoRef.current, c = canvasRef.current
    if (!v || !c || v.readyState !== v.HAVE_ENOUGH_DATA) {
      rafRef.current = requestAnimationFrame(scanLoop); return
    }
    c.width = v.videoWidth; c.height = v.videoHeight
    const ctx = c.getContext('2d')
    ctx.drawImage(v, 0, 0)
    const img = ctx.getImageData(0, 0, c.width, c.height)
    const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })
    if (code?.data?.startsWith('RAINSHARE:')) {
      handleCode(code.data.replace('RAINSHARE:', ''))
      return
    }
    rafRef.current = requestAnimationFrame(scanLoop)
  }

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 640 } } })
      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setCameraOn(true); setScanning(true)
      rafRef.current = requestAnimationFrame(scanLoop)
    } catch {
      showToast('Camera permission denied. Use demo scan instead.', false)
    }
  }

  const stopCamera = () => {
    setScanning(false); setCameraOn(false)
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    if (videoRef.current) videoRef.current.srcObject = null
  }

  useEffect(() => () => stopCamera(), [])

  const handleCode = (id) => {
    setScanning(false)
    cancelAnimationFrame(rafRef.current)
    const s = STATIONS.find(x => x.id === id)
    if (!s) { showToast('Unknown station code', false); return }
    setScanned(s)
  }

  const confirmBorrow = () => {
    if (!scanned) return
    if (active) { showToast('Return your current umbrella first', false); return }
    const ok = borrow(scanned.id)
    if (ok) {
      setScanned(null); stopCamera()
      showToast('Umbrella borrowed! Return within 72 hours.')
      setTimeout(() => navigate('/borrows'), 1200)
    } else {
      showToast('No umbrellas available at this station', false)
    }
  }

  const handleManual = (e) => {
    e.preventDefault()
    const id = manualCode.trim().toUpperCase().replace('RS-', '')
    handleCode(id)
    setManualCode('')
  }

  const pct = scanned ? Math.round((scanned.avail / scanned.cap) * 100) : 0

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900">
      <div className="max-w-md mx-auto px-4 py-6 flex flex-col gap-5">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-800 dark:text-slate-100">Scan to Borrow</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Point camera at the station QR code</p>
        </div>

        {/* Camera box */}
        <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-black shadow-xl">
          {!cameraOn && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-100 dark:bg-slate-800">
              <svg className="w-14 h-14 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              <span className="text-sm text-slate-400 dark:text-slate-500 text-center px-6">Tap "Start Camera" to scan a station QR code</span>
            </div>
          )}
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          <canvas ref={canvasRef} className="hidden" />

          {/* Scan frame */}
          {cameraOn && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-56 h-56">
                {/* Corners */}
                <div className="absolute top-0 left-0 w-6 h-6 border-t-3 border-l-3 border-white rounded-tl-sm opacity-90" style={{ borderTopWidth: 3, borderLeftWidth: 3 }} />
                <div className="absolute top-0 right-0 w-6 h-6 border-t-3 border-r-3 border-white rounded-tr-sm opacity-90" style={{ borderTopWidth: 3, borderRightWidth: 3 }} />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-3 border-l-3 border-white rounded-bl-sm opacity-90" style={{ borderBottomWidth: 3, borderLeftWidth: 3 }} />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-3 border-r-3 border-white rounded-br-sm opacity-90" style={{ borderBottomWidth: 3, borderRightWidth: 3 }} />
                {/* Scan line */}
                <div className="scan-line absolute left-1 right-1 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent" />
              </div>
            </div>
          )}
          {cameraOn && (
            <div className="absolute bottom-3 left-0 right-0 text-center text-xs text-white/70">
              Align QR code inside frame
            </div>
          )}
        </div>

        {/* Camera controls */}
        <div className="flex gap-2">
          {!cameraOn
            ? <button onClick={startCamera} className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-semibold text-sm flex items-center justify-center gap-2 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                Start Camera
              </button>
            : <button onClick={stopCamera} className="flex-1 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-display font-semibold text-sm transition-colors">
                Stop Camera
              </button>
          }
        </div>

        {/* Scan result */}
        {scanned && (
          <div className={`bg-white dark:bg-slate-800 rounded-2xl border-2 ${scanned.avail > 0 ? 'border-emerald-400 dark:border-emerald-600' : 'border-red-300 dark:border-red-700'} shadow-md p-4`}>
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-display font-bold text-slate-800 dark:text-slate-100">{scanned.name}</h3>
              <span className={`text-xs font-display font-bold px-2 py-0.5 rounded-full ${scanned.avail === 0 ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400' : scanned.avail <= 2 ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'}`}>
                {scanned.avail === 0 ? 'Full' : `${scanned.avail} available`}
              </span>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-3">{scanned.addr}</p>
            <div className="flex items-center gap-2 mb-4">
              <span className="font-display font-bold text-2xl" style={{ color: scanned.avail === 0 ? '#dc2626' : scanned.avail <= 2 ? '#d97706' : '#15a057' }}>{scanned.avail}</span>
              <div className="flex-1">
                <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: pct + '%' }} />
                </div>
                <p className="text-xs text-slate-400 mt-0.5">of {scanned.cap} · {scanned.hours}</p>
              </div>
            </div>
            <div className="flex gap-2">
              {scanned.avail > 0
                ? <button onClick={confirmBorrow} className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-semibold text-sm transition-colors">
                    Confirm Borrow — ₹0 first hour
                  </button>
                : <div className="flex-1 py-2.5 text-center text-sm text-red-500">No umbrellas available here</div>
              }
              <button onClick={() => setScanned(null)} className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-display font-semibold text-sm transition-colors hover:bg-slate-200 dark:hover:bg-slate-600">
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Manual entry */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs font-display font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-3">Enter station code manually</p>
          <form onSubmit={handleManual} className="flex gap-2">
            <input
              value={manualCode}
              onChange={e => setManualCode(e.target.value)}
              placeholder="e.g. RS-S001"
              className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-sm outline-none focus:border-blue-400 placeholder:text-slate-300 dark:placeholder:text-slate-500"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-display font-semibold text-sm transition-colors">Go</button>
          </form>
        </div>

        {/* Demo chips */}
        <div>
          <p className="text-xs font-display font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-2.5">Demo — tap to simulate a scan</p>
          <div className="flex flex-wrap gap-2">
            {STATIONS.slice(0, 6).map(s => (
              <button
                key={s.id}
                onClick={() => handleCode(s.id)}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-display font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {s.id}: {s.name.split(' ').slice(0, 2).join(' ')}
              </button>
            ))}
          </div>
        </div>

        {toast && (
          <div className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium text-white shadow-lg whitespace-nowrap ${toast.ok ? 'bg-emerald-600' : 'bg-red-500'}`}>
            {toast.ok ? '✓' : '✗'} {toast.msg}
          </div>
        )}
      </div>
    </div>
  )
}
