import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

export default function SuggestedUsers() {
  const { user, profile } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return

    const fetchSuggestions = async () => {
      // 1. Fetch current user's existing connections (accepted & pending)
      const { data: connections } = await supabase
        .from('friendships')
        .select('requester_id, receiver_id')
        .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)

      // 2. Extract those IDs into an array
      const excludeIds = [user.id]
      if (connections) {
        connections.forEach(conn => {
          excludeIds.push(conn.requester_id === user.id ? conn.receiver_id : conn.requester_id)
        })
      }

      // 3. Fetch users who are NOT in that exclude list
      // We prioritize people in the same 'filiere' (Major) if the user has one
      let query = supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, filiere, is_verified')
        
      if (profile?.filiere) {
        // Order by matching filiere first (creates a smart recommendation)
        query = query.order('filiere', { ascending: profile.filiere === true })
      }

      const { data } = await query.limit(20)

      if (data) {
        // Filter out the excluded IDs in memory and take the top 8
        const filtered = data.filter(u => !excludeIds.includes(u.id)).slice(0, 8)
        setSuggestions(filtered)
      }
      setLoading(false)
    }

    fetchSuggestions()
  }, [user, profile])

  const handleQuickAdd = async (receiverId) => {
    // Optimistically remove the user from suggestions for a snappy UI
    setSuggestions(current => current.filter(u => u.id !== receiverId))
    
    await supabase.from('friendships').insert([
      { requester_id: user.id, receiver_id: receiverId }
    ])
  }

  if (loading || suggestions.length === 0) return null

  return (
    <div className="mb-8 animate-smooth-appear w-full overflow-hidden">
      <div className="flex items-center justify-between mb-4 px-1">
        <h3 className="font-bold font-syne text-lg flex items-center gap-2">
          <span className="text-xl">✨</span> Connaissez-vous...
        </h3>
        <span className="text-xs font-bold opacity-50 uppercase tracking-wider">Suggestions</span>
      </div>

      {/* Horizontal Scroll Container */}
      <div className="flex overflow-x-auto gap-4 pb-4 snap-x hide-scrollbar" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        {suggestions.map(suggestion => (
          <div 
            key={suggestion.id} 
            className={`snap-start flex-shrink-0 w-40 sm:w-48 p-4 rounded-3xl border flex flex-col items-center text-center transition-all hover:shadow-lg ${
              isDark 
                ? 'bg-[#11131A] border-gray-800/60 hover:border-gray-700' 
                : 'bg-white border-gray-100 hover:border-gray-200 shadow-sm'
            }`}
          >
            <Link to={`/profile/@${suggestion.username}`} className="flex flex-col items-center group w-full mb-3">
              <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full mb-3 flex items-center justify-center font-bold text-xl overflow-hidden border-2 transition-transform duration-300 group-hover:scale-105 ${
                isDark ? 'bg-gray-800 border-gray-700 text-[var(--accent)]' : 'bg-[var(--accent-dim)] border-white shadow-sm text-[var(--accent)]'
              }`}>
                {suggestion.avatar_url ? (
                  <img src={suggestion.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  suggestion.full_name?.charAt(0).toUpperCase() || 'U'
                )}
              </div>
              
              <p className="font-bold text-sm w-full truncate group-hover:text-[var(--accent)] transition-colors flex items-center justify-center">
                {suggestion.full_name.split(' ')[0]}
                {suggestion.is_verified && (
                  <svg className="w-3.5 h-3.5 ml-1 text-[var(--accent)] flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                  </svg>
                )}
              </p>
              <p className="text-xs opacity-50 truncate w-full">@{suggestion.username}</p>
            </Link>

            <button 
              onClick={() => handleQuickAdd(suggestion.id)}
              className={`w-full py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                isDark 
                  ? 'bg-white/10 hover:bg-[var(--accent)] text-white hover:shadow-lg hover:shadow-[var(--accent-glow)]' 
                  : 'bg-gray-100 hover:bg-[var(--accent)] text-gray-900 hover:text-white'
              }`}
            >
              Ajouter
            </button>
          </div>
        ))}
      </div>

      {/* Hide Scrollbar CSS injection */}
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
      `}} />
    </div>
  )
}