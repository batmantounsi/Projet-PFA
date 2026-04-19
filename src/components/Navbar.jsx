import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import TitleBar from './TitleBar'

const timeAgo = (dateString) => {
  const date = new Date(dateString);
  const seconds = Math.round((new Date() - date) / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);

  if (seconds < 60) return "À l'instant";
  if (minutes < 60) return `${minutes} min`;
  if (hours < 24) return `${hours} h`;
  if (days === 1) return "Hier";
  return date.toLocaleDateString('fr-FR');
}

export default function Navbar() {
  const { theme, toggle } = useTheme()
  const { user, profile } = useAuth()
  
  const navigate = useNavigate()
  const location = useLocation()
  
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  
  const [showProfileMenu, setShowProfileMenu] = useState(false)

  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifMenu, setShowNotifMenu] = useState(false)

  // 🚨 NOUVEAU: Compteur global de messages non lus
  const [unreadMsgCount, setUnreadMsgCount] = useState(0)
  
  const searchContainerRef = useRef(null)
  const profileMenuRef = useRef(null)
  const notifMenuRef = useRef(null) 
  const isDark = theme === 'dark'

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/')
  }

  const isActive = (path) => location.pathname === path

  // 1. Fetch System Notifications
  useEffect(() => {
    if (!user) return;
    
    const fetchNotifications = async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select(`id, type, is_read, created_at, actor_id, actor:profiles!actor_id(full_name, username, avatar_url)`)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20)

      if (!error && data) {
        setNotifications(data)
        setUnreadCount(data.filter(n => !n.is_read).length)
      }
    }

    fetchNotifications()

    const sub = supabase.channel('navbar_notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => {
        fetchNotifications() 
      })
      .subscribe()

    return () => supabase.removeChannel(sub)
  }, [user])

  // 🚨 NOUVEAU : Fetch des Messages Non Lus (Chat)
  useEffect(() => {
    if (!user) return;

    const fetchUnreadMessages = async () => {
      // Étape 1 : Récupérer les IDs des chats de l'utilisateur
      const { data: userChats } = await supabase.from('direct_chats').select('id').or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`);
      if (!userChats || userChats.length === 0) return;

      const chatIds = userChats.map(c => c.id);

      // Étape 2 : Compter les messages non lus dans ces chats, envoyés par l'autre personne
      const { count } = await supabase
        .from('direct_messages')
        .select('*', { count: 'exact', head: true })
        .in('chat_id', chatIds)
        .neq('sender_id', user.id)
        .eq('is_read', false);

      setUnreadMsgCount(count || 0);
    }

    fetchUnreadMessages();

    // S'abonner aux changements de messages pour mettre à jour la pastille en direct
    const msgSub = supabase.channel('navbar_messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, () => {
        fetchUnreadMessages();
      })
      .subscribe();

    return () => supabase.removeChannel(msgSub);
  }, [user, location.pathname]); // On rafraîchit la pastille si l'utilisateur change de page (ex: sort de Messages.jsx)

  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); setShowDropdown(false); return; }

    const fetchSearchResults = async () => {
      setIsSearching(true); setShowDropdown(true)
      const { data, error } = await supabase.from('profiles').select('id, username, full_name, avatar_url, filiere')
        .or(`username.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%`).limit(5)
      if (!error && data) setSearchResults(data)
      setIsSearching(false)
    }

    const debounceTimer = setTimeout(() => { fetchSearchResults() }, 300)
    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) setShowDropdown(false)
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) setShowProfileMenu(false)
      if (notifMenuRef.current && !notifMenuRef.current.contains(event.target)) setShowNotifMenu(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleOpenNotifications = async () => {
    setShowNotifMenu(!showNotifMenu)
    setShowProfileMenu(false)
    
    if (!showNotifMenu && unreadCount > 0) {
      await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false)
      setUnreadCount(0)
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    }
  }

  const initialChar = profile?.full_name?.charAt(0).toUpperCase() || 'U'

  return (
    <div className="sticky top-0 z-50 flex flex-col w-full">
      <TitleBar /> 
      
      <nav className={`w-full backdrop-blur-md border-b transition-colors duration-200 ${isDark ? 'border-gray-800 bg-[#07090F]/80' : 'border-gray-200 bg-white/80'}`}>
        <div className="w-full px-4 sm:px-8 py-3 flex justify-between items-center gap-4">
          
          {/* LEFT: Logo & Nav Links */}
          <div className="flex items-center gap-6 flex-1">
            <h1 className="text-xl font-bold font-syne tracking-wide text-[var(--accent)]">UniPlatform</h1>
            <div className="hidden sm:flex items-center gap-6">
              <Link to="/feed" className={`transition font-medium text-sm ${isActive('/feed') ? 'font-bold border-b-2 border-[var(--accent)] pb-1 text-[var(--accent)]' : 'opacity-60 hover:opacity-100'}`}>Feed</Link>
              <Link to="/freelance" className={`transition font-medium text-sm ${isActive('/freelance') ? 'font-bold border-b-2 border-[var(--accent)] pb-1 text-[var(--accent)]' : 'opacity-60 hover:opacity-100'}`}>Freelance</Link>
            </div>
          </div>

          {/* CENTER: Search Bar */}
          <div className="flex-1 max-w-xl hidden md:block relative" ref={searchContainerRef}>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-gray-400 group-focus-within:text-[var(--accent)] transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>
              <input type="text" placeholder="Rechercher un utilisateur..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onFocus={() => { if (searchQuery.trim()) setShowDropdown(true) }} className={`w-full pl-10 pr-4 py-2 rounded-full border text-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[var(--accent-dim)] focus:border-[var(--accent)] ${isDark ? 'bg-[#11131A] border-gray-800 text-white placeholder-gray-500' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'}`} />
              {searchQuery && (
                <button onClick={() => { setSearchQuery(''); setShowDropdown(false); }} className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-red-500 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              )}
            </div>

            {/* SEARCH RESULTS */}
            {showDropdown && (
              <div className={`absolute top-full left-0 right-0 mt-2 rounded-2xl shadow-xl border overflow-hidden animate-modal-pop z-50 ${isDark ? 'bg-[#1a1d2d] border-gray-800' : 'bg-white border-gray-100'}`}>
                {isSearching ? (
                  <div className="p-4 flex items-center justify-center gap-2 text-sm font-medium opacity-60"><div className="w-4 h-4 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div>Recherche...</div>
                ) : searchResults.length > 0 ? (
                  <div className="flex flex-col">
                    {searchResults.map((result) => (
                      <Link key={result.id} to={`/profile/@${result.username}`} onClick={() => { setSearchQuery(''); setShowDropdown(false); }} className={`flex items-center gap-3 p-3 transition-colors ${isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'}`}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm overflow-hidden flex-shrink-0 ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
                          {result.avatar_url ? <img src={result.avatar_url} alt="Avatar" className="w-full h-full object-cover" /> : result.full_name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-bold truncate">{result.full_name}</span>
                          <div className="flex items-center gap-2 text-xs opacity-60 truncate">
                            <span>@{result.username}</span>
                            {result.filiere && <><span className="w-1 h-1 rounded-full bg-gray-400"></span><span className="truncate">{result.filiere}</span></>}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : <div className="p-4 text-center text-sm font-medium opacity-60">Aucun utilisateur trouvé pour "{searchQuery}"</div>}
              </div>
            )}
          </div>

          {/* RIGHT: Actions */}
          <div className="flex gap-2 sm:gap-3 items-center flex-1 justify-end">
            <button onClick={toggle} className={`p-2 rounded-full transition-colors flex items-center justify-center ${isDark ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-gray-100 text-gray-600'}`} title="Changer le thème">
              {isDark ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg> : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>}
            </button>

            {/* MESSAGES ICON avec pastille dynamique */}
            <Link to="/messages" className={`p-2 rounded-full transition-colors relative flex items-center justify-center ${isDark ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-gray-100 text-gray-600'}`} title="Messages">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
              {unreadMsgCount > 0 && (
                <span className={`absolute top-1 right-0.5 w-4 h-4 flex items-center justify-center text-[10px] font-bold text-white bg-[var(--accent)] rounded-full shadow-sm`}>
                  {unreadMsgCount > 9 ? '9+' : unreadMsgCount}
                </span>
              )}
            </Link>

            {/* NOTIFICATION BELL */}
            <div className="relative" ref={notifMenuRef}>
              <button onClick={handleOpenNotifications} className={`p-2 rounded-full transition-colors relative flex items-center justify-center ${isDark ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-gray-100 text-gray-600'}`}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                {unreadCount > 0 && <span className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 ${isDark ? 'border-[#07090F]' : 'border-white'}`}></span>}
              </button>

              {showNotifMenu && (
                <div className={`absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl shadow-xl border overflow-hidden animate-modal-pop z-50 ${isDark ? 'bg-[#1a1d2d] border-gray-800' : 'bg-white border-gray-100'}`}>
                  <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'border-gray-800 bg-[#11131A]' : 'border-gray-100 bg-gray-50'}`}>
                    <h3 className="font-bold text-sm">Notifications</h3>
                  </div>
                  <div className="max-h-[400px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-sm font-medium opacity-50 flex flex-col items-center gap-2">
                        <svg className="w-8 h-8 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                        Aucune notification
                      </div>
                    ) : (
                      notifications.map(notif => (
                        <Link to={notif.actor?.username ? `/profile/@${notif.actor.username}` : '#'} key={notif.id} onClick={() => setShowNotifMenu(false)} className={`flex items-start gap-3 p-4 border-b last:border-0 transition-colors ${!notif.is_read ? (isDark ? 'bg-[var(--accent)]/10' : 'bg-[var(--accent)]/5') : ''} ${isDark ? 'border-gray-800 hover:bg-white/5' : 'border-gray-100 hover:bg-black/5'}`}>
                          <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-sm overflow-hidden ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
                            {notif.actor?.avatar_url ? <img src={notif.actor.avatar_url} alt="Avatar" className="w-full h-full object-cover" /> : notif.actor?.full_name?.charAt(0).toUpperCase() || 'S'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm leading-snug ${!notif.is_read ? 'font-medium' : 'opacity-80'}`}>
                              {notif.actor && <span className="font-bold">{notif.actor.full_name}</span>}
                              {notif.type === 'friend_request' && " vous a envoyé une demande d'ami."}
                              {notif.type === 'friend_accepted' && " a accepté votre demande d'ami."}
                              {notif.type === 'verification_approved' && " Votre badge de vérification a été approuvé ! 🎉"}
                              {notif.type === 'verification_rejected' && " Votre demande de vérification a été refusée."}
                            </p>
                            <p className={`text-xs mt-1.5 ${!notif.is_read ? 'text-[var(--accent)] font-bold' : 'opacity-50'}`}>{timeAgo(notif.created_at)}</p>
                          </div>
                          {!notif.is_read && <div className="w-2 h-2 rounded-full bg-[var(--accent)] mt-2 flex-shrink-0"></div>}
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            
            {/* PROFILE MENU */}
            <div className="relative ml-1 sm:ml-2" ref={profileMenuRef}>
              <button 
                onClick={() => { setShowProfileMenu(!showProfileMenu); setShowNotifMenu(false); }}
                className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold text-sm overflow-hidden transition-all active:scale-95 ${showProfileMenu ? `border-[var(--accent)] shadow-md shadow-[var(--accent-glow)]` : `border-transparent hover:border-[var(--accent)]/50 ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}`}
              >
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className={`text-[var(--accent)] ${isDark ? '' : 'opacity-80'}`}>{initialChar}</span>
                )}
              </button>

              {showProfileMenu && (
                <div className={`absolute right-0 mt-3 w-56 rounded-2xl shadow-xl border overflow-hidden animate-modal-pop z-50 ${isDark ? 'bg-[#1a1d2d] border-gray-800' : 'bg-white border-gray-100'}`}>
                  <div className={`p-4 border-b ${isDark ? 'border-gray-800 bg-[#11131A]' : 'border-gray-100 bg-gray-50'}`}>
                    <p className="font-bold text-sm truncate">{profile?.full_name || 'Chargement...'}</p>
                    <p className="text-xs opacity-60 truncate">@{profile?.username || 'user'}</p>
                  </div>
                  <div className="p-2">
                    <Link to="/profile" onClick={() => setShowProfileMenu(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                      <svg className="w-4 h-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg> Mon Profil
                    </Link>
                    <Link to="/settings" onClick={() => setShowProfileMenu(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                      <svg className="w-4 h-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg> Paramètres
                    </Link>
                    <div className={`my-1 border-t ${isDark ? 'border-gray-800' : 'border-gray-100'}`}></div>
                    <button onClick={() => { setShowProfileMenu(false); handleLogout(); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-red-500 transition-colors ${isDark ? 'hover:bg-red-500/10' : 'hover:bg-red-50'}`}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg> Déconnexion
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
    </div>
  )
}