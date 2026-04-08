import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { supabase } from '../supabaseClient'

export default function Navbar() {
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  
  // Search States
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  
  const searchContainerRef = useRef(null)
  const isDark = theme === 'dark'

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/')
  }

  const isActive = (path) => location.pathname === path

  // --- Real-time Search Logic ---
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      setShowDropdown(false)
      return
    }

    const fetchSearchResults = async () => {
      setIsSearching(true)
      setShowDropdown(true)
      
      // Search both username and full_name using .ilike (case-insensitive)
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, filiere')
        .or(`username.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%`)
        .limit(5) // Limit to top 5 results to keep the UI clean

      if (!error && data) {
        setSearchResults(data)
      }
      setIsSearching(false)
    }

    // Debounce: Wait 300ms after user stops typing before hitting the database
    const debounceTimer = setTimeout(() => {
      fetchSearchResults()
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  // --- Close dropdown when clicking outside ---
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Helper to clear search when a user is clicked
  const handleResultClick = () => {
    setSearchQuery('')
    setShowDropdown(false)
  }

  return (
    <nav className={`sticky top-0 z-50 backdrop-blur-md border-b transition-colors duration-200 ${isDark ? 'border-gray-800 bg-[#07090F]/80' : 'border-gray-200 bg-white/80'}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex justify-between items-center gap-4">
        
        {/* LEFT: Logo & Nav Links */}
        <div className="flex items-center gap-6 flex-1">
          <h1 className="text-xl font-bold font-syne tracking-wide text-[var(--accent)]">
            UniPlatform
          </h1>
          
          <div className="hidden sm:flex items-center gap-6">
            <Link 
              to="/feed" 
              className={`transition font-medium text-sm ${isActive('/feed') ? 'font-bold border-b-2 border-[var(--accent)] pb-1 text-[var(--accent)]' : 'opacity-60 hover:opacity-100'}`}
            >
              Feed
            </Link>
            
            <Link 
              to="/profile" 
              className={`transition font-medium text-sm ${isActive('/profile') ? 'font-bold border-b-2 border-[var(--accent)] pb-1 text-[var(--accent)]' : 'opacity-60 hover:opacity-100'}`}
            >
              Profil
            </Link>
          </div>
        </div>

        {/* CENTER: Functional Search Bar */}
        <div className="flex-1 max-w-md hidden md:block relative" ref={searchContainerRef}>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <svg 
                className="w-4 h-4 text-gray-400 group-focus-within:text-[var(--accent)] transition-colors duration-300" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Rechercher un utilisateur..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => { if (searchQuery.trim()) setShowDropdown(true) }}
              className={`w-full pl-10 pr-4 py-2 rounded-full border text-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[var(--accent-dim)] focus:border-[var(--accent)] ${
                isDark 
                  ? 'bg-[#11131A] border-gray-800 text-white placeholder-gray-500' 
                  : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              }`}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-red-500 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            )}
          </div>

          {/* SEARCH RESULTS DROPDOWN */}
          {showDropdown && (
            <div className={`absolute top-full left-0 right-0 mt-2 rounded-2xl shadow-xl border overflow-hidden animate-modal-pop z-50 ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-200'}`}>
              {isSearching ? (
                <div className="p-4 flex items-center justify-center gap-2 text-sm font-medium opacity-60">
                  <div className="w-4 h-4 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div>
                  Recherche...
                </div>
              ) : searchResults.length > 0 ? (
                <div className="flex flex-col">
                  {searchResults.map((result) => (
                    <Link 
                      key={result.id}
                      to={`/profile/@${result.username}`}
                      onClick={handleResultClick}
                      className={`flex items-center gap-3 p-3 transition-colors ${isDark ? 'hover:bg-gray-800/50' : 'hover:bg-gray-50'}`}
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm overflow-hidden flex-shrink-0 ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
                        {result.avatar_url ? (
                          <img src={result.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          result.full_name?.charAt(0).toUpperCase() || 'U'
                        )}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-bold truncate">{result.full_name}</span>
                        <div className="flex items-center gap-2 text-xs opacity-60 truncate">
                          <span>@{result.username}</span>
                          {result.filiere && (
                            <>
                              <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                              <span className="truncate">{result.filiere}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center text-sm font-medium opacity-60">
                  Aucun utilisateur trouvé pour "{searchQuery}"
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Actions */}
        <div className="flex gap-3 items-center flex-1 justify-end">
          <button 
            onClick={toggle} 
            className={`p-2 rounded-full transition-colors flex items-center justify-center ${isDark ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-gray-100 text-gray-600'}`}
            title="Changer le thème"
          >
            {isDark ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
            )}
          </button>
          
          <button 
            onClick={handleLogout} 
            className={`text-sm font-bold px-4 py-2 rounded-full transition-all ${isDark ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
          >
            Déconnexion
          </button>
        </div>

      </div>
    </nav>
  )
}