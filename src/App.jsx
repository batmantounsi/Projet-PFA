import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Login    from './pages/Login'
import Register from './pages/Register'
import Profile  from './pages/Profile'
import Feed from './pages/Feed'
import Admin from './pages/Admin'
import Settings from './pages/Settings'
import ResetPassword from './pages/ResetPassword'
import Freelance from './pages/Freelance'
import FreelanceJobs from './pages/FreelanceJobs'
import FreelanceHub from './pages/FreelanceHub'
import FreelanceClient from './pages/FreelanceClient'
import FreelanceLayout from './layouts/FreelanceLayout'

// Redirects to /feed if already logged in
function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenSpinner />
  return user ? <Navigate to="/feed" replace /> : children 
}

// Redirects to / if not logged in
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
        <Route path="/" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        
        {/* Our authenticated routes */}
        <Route path="/feed" element={<PrivateRoute><Feed /></PrivateRoute>} />
        <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
        {/* FIXED: Removed the @ from the route path definition */}
        <Route path="/profile/:username" element={<PrivateRoute><Profile /></PrivateRoute>} /> 
        <Route path="/admin" element={<Admin />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        
        {/* --- L'ÉCOSYSTÈME FREELANCE --- */}
        
        {/* 1. The Cinematic Gateway (NO Sidebar) */}
        <Route path="/freelance" element={<PrivateRoute><Freelance /></PrivateRoute>} />
        
        {/* 2. The SaaS Workspace (WITH Sidebar) */}
        <Route element={<PrivateRoute><FreelanceLayout /></PrivateRoute>}>
          <Route path="/freelance/jobs" element={<FreelanceJobs />} />
          <Route path="/freelance/hub" element={<FreelanceHub />} />
          <Route path="/freelance/client" element={<FreelanceClient />} />
        </Route>
        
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