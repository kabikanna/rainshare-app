import { createContext, useContext, useState, useCallback } from 'react'
import { logUserLogin, logActivity } from '../utils/activityLog'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { const s = localStorage.getItem('rs_user'); return s ? JSON.parse(s) : null }
    catch { return null }
  })

  const loginDemo = useCallback((name, email) => {
    const profile = {
      uid: 'u_' + Math.random().toString(36).slice(2),
      name, email,
      picture: null,
      givenName: name.split(' ')[0],
    }
    setUser(profile)
    try { localStorage.setItem('rs_user', JSON.stringify(profile)) } catch {}
    logUserLogin(profile)
    logActivity(profile.uid, profile.name, 'login', { email: profile.email })
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    try { localStorage.removeItem('rs_user') } catch {}
  }, [])

  return (
    <AuthContext.Provider value={{ user, loginDemo, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() { return useContext(AuthContext) }
