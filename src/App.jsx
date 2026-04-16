import { BrowserRouter,HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Login     from './pages/Login'
import Register from './pages/Register'
import Profile  from './pages/Profile'
import Feed from './pages/Feed'
import Admin from './pages/Admin'
import Settings from './pages/Settings'
import ResetPassword from './pages/ResetPassword'

// FREELANCE IMPORTS
import Freelance from './pages/Freelance'
import FreelanceJobs from './pages/FreelanceJobs'
import FreelanceHub from './pages/FreelanceHub'
import FreelanceClient from './pages/FreelanceClient'
import FreelanceLayout from './layouts/FreelanceLayout'

// AI IMPORTS
import ChatWidget from './components/ChatWidget'
import ChatPage from './pages/ChatPage'
import Pricing from './pages/Pricing'

function SmartRouter({ children }) {
  // Check if the app is running as a local file (Electron) or on a web server (Vercel)
  const isElectron = window.location.protocol === 'file:' || window.electronAPI !== undefined;

  if (isElectron) {
    return <HashRouter>{children}</HashRouter>
  }
  return <BrowserRouter>{children}</BrowserRouter>
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenSpinner />
  return user ? <Navigate to="/feed" replace /> : children 
}

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenSpinner />
  return user ? children : <Navigate to="/" replace />
}

function FullScreenSpinner() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="uni-spinner" />
    </div>
  )
}

function AppRoutes() {
  const { user } = useAuth() 

  return (
    <SmartRouter>
      <Routes>
        <Route path="/" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        
        <Route path="/feed" element={<PrivateRoute><Feed /></PrivateRoute>} />
        <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
        <Route path="/profile/:username" element={<PrivateRoute><Profile /></PrivateRoute>} /> 
        
        {/* 🚨 CRITICAL FIX: Admin and Settings MUST be PrivateRoutes! */}
        <Route path="/admin" element={<PrivateRoute><Admin /></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
        
        {/* Reset Password usually stays unprotected so users can access the token link */}
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* AI & BILLING ROUTES */}
        <Route path="/chat" element={<PrivateRoute><ChatPage /></PrivateRoute>} />
        <Route path="/pricing" element={<PrivateRoute><Pricing /></PrivateRoute>} />
        
        {/* FREELANCE ECOSYSTEM */}
        <Route path="/freelance" element={<PrivateRoute><Freelance /></PrivateRoute>} />
        <Route element={<PrivateRoute><FreelanceLayout /></PrivateRoute>}>
          <Route path="/freelance/jobs" element={<FreelanceJobs />} />
          <Route path="/freelance/hub" element={<FreelanceHub />} />
          <Route path="/freelance/client" element={<FreelanceClient />} />
        </Route>
      </Routes>
      
      {/* Unified AI Widget for the whole platform */}
      {user && <ChatWidget />}
    </SmartRouter>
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