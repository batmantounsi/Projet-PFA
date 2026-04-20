import { useState, useEffect } from 'react'
import { BrowserRouter, HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider, useTheme } from './context/ThemeContext'

// 🚨 NOUVEL IMPORT DE LA PAGE HOME
import Home from './pages/Home'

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
  return user ? children : <Navigate to="/login" replace />
}

function FullScreenSpinner() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="uni-spinner" />
    </div>
  )
}

// --- 4. GLOBAL OVERLAYS MANAGER ---
function GlobalOverlays() {
  const { user } = useAuth()
  const location = useLocation()

  if (!user || location.pathname === '/messages' || location.pathname === '/chat') {
    return <UpdatePopup />;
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
  // On détecte si on est sur l'app de bureau ou sur le Web
  const isElectron = window.location.protocol === 'file:' || window.electronAPI !== undefined;

  return (
    <SmartRouter>
      <Routes>
        
        {/* 🚨 LOGIQUE DE LA PAGE D'ACCUEIL */}
        {/* Si on est sur le Web -> On affiche la Landing Page Cinématique */}
        {!isElectron && (
          <Route path="/" element={<Home />} />
        )}
        
        {/* Si on est sur le Desktop -> Pas de Landing Page, on redirige vers Login */}
        {isElectron && (
          <Route path="/" element={<Navigate to="/login" replace />} />
        )}

        {/* 🚨 Les routes d'authentification habituelles */}
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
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
         <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  )
}