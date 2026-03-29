// src/components/Navbar.jsx
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { supabase } from '../supabaseClient'

export default function Navbar() {
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const location = useLocation() // 👈 Tells us which page we are currently on

  const isDark = theme === 'dark'

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/')
  }

  // Helper function to check if a link is active
  const isActive = (path) => location.pathname === path

  return (
    <nav className={`sticky top-0 z-50 backdrop-blur-md border-b transition-colors duration-200 ${isDark ? 'border-gray-800 bg-[#07090F]/80' : 'border-gray-200 bg-white/80'}`}>
      {/* We lock the width to 5xl everywhere so it NEVER jumps */}
      <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
        
        <div className="flex items-center gap-6">
          <h1 className="text-xl font-bold font-syne tracking-wide text-purple-500">UniPlatform</h1>
          
          {/* Dynamic Feed Link */}
          <Link 
            to="/feed" 
            className={`transition font-medium ${isActive('/feed') ? 'font-bold border-b-2 border-purple-500 pb-1 text-purple-500' : 'opacity-60 hover:opacity-100'}`}
          >
            Feed
          </Link>
          
          {/* Dynamic Profile Link */}
          <Link 
            to="/profile" 
            className={`transition font-medium ${isActive('/profile') ? 'font-bold border-b-2 border-purple-500 pb-1 text-purple-500' : 'opacity-60 hover:opacity-100'}`}
          >
            Profil
          </Link>
        </div>

        <div className="flex gap-4 items-center">
          <button onClick={toggle} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition text-xl">
            {isDark ? '☀️' : '🌙'}
          </button>
          <button onClick={handleLogout} className="text-sm font-bold text-red-500 hover:text-red-400 transition">
            Déconnexion
          </button>
        </div>

      </div>
    </nav>
  )
}