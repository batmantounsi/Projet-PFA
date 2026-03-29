import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Login    from './pages/Login'
import Register from './pages/Register'
import Profile  from './pages/Profile'
import Feed     from './pages/Feed'
import Incidents from './pages/Incidents' 
import Freelance from './pages/Freelance' 
import Messages from './pages/Messages'

function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenSpinner />
  return user ? <Navigate to="/profile" replace /> : children
}


function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenSpinner />
  return user ? children : <Navigate to="/" replace />
}

function FullScreenSpinner() {
  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div className="uni-spinner" />
    </div>
  )
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={
          <PublicRoute><Login /></PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute><Register /></PublicRoute>
        } />
        <Route path="/profile" element={
          <PrivateRoute><Profile /></PrivateRoute>
        } />
        <Route path="/feed" element={
          <PrivateRoute><Feed /></PrivateRoute>
        } />
        
        <Route path="/incidents" element={
          <PrivateRoute><Incidents /></PrivateRoute>
        } />
        <Route path="/freelance" element={
          <PrivateRoute><Freelance /></PrivateRoute>
        } />

        <Route path="/messages" element={<PrivateRoute><Messages /></PrivateRoute>} />
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  )
}