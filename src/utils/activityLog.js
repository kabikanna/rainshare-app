// All activity stored as JSON arrays in localStorage

export function logUserLogin(user) {
  try {
    const users = JSON.parse(localStorage.getItem('kudago_users') || '[]')
    const idx = users.findIndex(u => u.email === user.email)
    if (idx >= 0) {
      users[idx].lastSeen = Date.now()
      users[idx].loginCount = (users[idx].loginCount || 1) + 1
    } else {
      users.unshift({ uid: user.uid, name: user.name, email: user.email, loginAt: Date.now(), lastSeen: Date.now(), loginCount: 1 })
    }
    localStorage.setItem('kudago_users', JSON.stringify(users.slice(0, 100)))
  } catch {}
}

export function logActivity(uid, name, action, details = {}) {
  try {
    const log = JSON.parse(localStorage.getItem('kudago_activity') || '[]')
    log.unshift({
      uid, name, action, ...details,
      timestamp: Date.now(),
      date: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    })
    localStorage.setItem('kudago_activity', JSON.stringify(log.slice(0, 200)))
  } catch {}
}

export function getAllUsers() {
  try { return JSON.parse(localStorage.getItem('kudago_users') || '[]') } catch { return [] }
}

export function getAllActivity() {
  try { return JSON.parse(localStorage.getItem('kudago_activity') || '[]') } catch { return [] }
}
