import { useState, useEffect } from 'react'
import { BrowserRouter, HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Feed from './pages/Feed'
import Admin from './pages/Admin'
import Settings from './pages/Settings'
import ResetPassword from './pages/ResetPassword'
import UpdatePopup from './components/UpdatePopup'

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

// MESSAGES IMPORT
import Messages from './pages/Messages'

// --- 1. THE DESKTOP SPLASH SCREEN ---
function DesktopSplashScreen({ onFinish }) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  useEffect(() => {
    const timer = setTimeout(() => onFinish(), 2500)
    return () => clearTimeout(timer)
  }, [onFinish])

  return (
    <div 
      className={`h-screen w-screen flex flex-col items-center justify-center fixed inset-0 z-[99999] transition-opacity duration-500 ${isDark ? 'bg-[#07090F]' : 'bg-[#F0F2FA]'}`}
      style={{ WebkitAppRegion: 'drag' }} 
    >
      <div className="relative flex flex-col items-center animate-smooth-appear">
        <div className="relative w-24 h-24 mb-8 flex items-center justify-center animate-bounce" style={{ animationDuration: '2s' }}>
          <div className="absolute inset-0 bg-[var(--accent)] rounded-full blur-xl opacity-40 animate-pulse"></div>
          <div className="relative w-16 h-16 rounded-2xl bg-[var(--accent)] text-white flex items-center justify-center text-3xl font-black shadow-2xl">
            U
          </div>
        </div>
        <h1 className={`text-2xl font-black font-syne tracking-widest uppercase mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          UniPlatform
        </h1>
        <div className="flex items-center gap-3 opacity-60">
          <div className="w-4 h-4 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div>
          <span className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Recherche de mises à jour...
          </span>
        </div>
      </div>
    </div>
  )
}

// --- 2. SMART ROUTER ---
function SmartRouter({ children }) {
  const isElectron = window.location.protocol === 'file:' || window.electronAPI !== undefined;
  if (isElectron) {
    return <HashRouter>{children}</HashRouter>
  }
  return <BrowserRouter>{children}</BrowserRouter>
}

// --- 3. ROUTE PROTECTION ---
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

// --- 4. NEW: GLOBAL OVERLAYS MANAGER ---
// We use this component inside the Router so we have access to useLocation()
function GlobalOverlays() {
  const { user } = useAuth()
  const location = useLocation()

  // 🚨 Hide the AI bubble if the user is not logged in, OR if they are on the Messages or Chat pages!
  if (!user || location.pathname === '/messages' || location.pathname === '/chat') {
    return <UpdatePopup />;;
  }

  return (
    <>
      <ChatWidget />
      <UpdatePopup /> 
    </>
  )
}

// --- 5. APP ROUTES ---
function AppRoutes() {
  return (
    <SmartRouter>
      <Routes>
        <Route path="/" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        
        <Route path="/feed" element={<PrivateRoute><Feed /></PrivateRoute>} />
        <Route path="/messages" element={<PrivateRoute><Messages /></PrivateRoute>} />
        <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
        <Route path="/profile/:username" element={<PrivateRoute><Profile /></PrivateRoute>} /> 
        
        <Route path="/admin" element={<PrivateRoute><Admin /></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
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
      
      {/* Replaced {user && <ChatWidget />} with our smart overlays component */}
      <GlobalOverlays />
    </SmartRouter>
  )
}

// --- 6. MAIN ENTRY POINT ---
export default function App() {
  const isElectron = window.location.protocol === 'file:' || window.electronAPI !== undefined;
  const [showSplash, setShowSplash] = useState(isElectron);

  return (
    <ThemeProvider>
      <AuthProvider>
        {showSplash ? (
          <DesktopSplashScreen onFinish={() => setShowSplash(false)} />
        ) : (
          <AppRoutes />
        )}
      </AuthProvider>
    </ThemeProvider>
  )
}