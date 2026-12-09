import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import MapView from './pages/MapView'
import Scan from './pages/Scan'
import Borrows from './pages/Borrows'
import Profile from './pages/Profile'
import Info from './pages/Info'

function Protected({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<Protected><Layout /></Protected>}>
        <Route index element={<MapView />} />
        <Route path="scan" element={<Scan />} />
        <Route path="borrows" element={<Borrows />} />
        <Route path="profile" element={<Profile />} />
        <Route path="info" element={<Info />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
