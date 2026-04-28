import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import CommentSection from '../components/CommentSection'
import { BADGES } from '../constants/Badges'

const VerifiedBadge = () => (
  <svg className="w-4 h-4 inline-block ml-1 text-[var(--accent)]" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
  </svg>
)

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

export default function FreelanceHub() {
  const { user, profile, setProfile } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  
  const [suggestedTalents, setSuggestedTalents] = useState([])
  const [loadingTalents, setLoadingTalents] = useState(true)
  
  // Post Creation States
  const [content, setContent] = useState('')
  const [isPosting, setIsPosting] = useState(false)
  const [attachedImage, setAttachedImage] = useState(null)
  const [attachedLink, setAttachedLink] = useState('')
  const fileInputRef = useRef(null)

  // Interaction States
  const [expandedPosts, setExpandedPosts] = useState({})
  const [savedPosts, setSavedPosts] = useState([]) 
  const [showSavedOnly, setShowSavedOnly] = useState(false)
  const [loadingSavedPosts, setLoadingSavedPosts] = useState(true)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })

  const currentLevel = Math.floor((profile?.xp || 0) / 100)
  const equippedBadge = BADGES.find(b => b.id === profile?.selected_badge)

  useEffect(() => {
    if (!user) return

    fetchProPosts()
    fetchSavedPosts()
    fetchSuggestedTalents()
    
    const sub = supabase.channel('pro-hub')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_posts' }, fetchProPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_votes' }, fetchProPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_comments' }, fetchProPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_saved_posts', filter: `user_id=eq.${user.id}` }, fetchSavedPosts)
      .subscribe()
      
    return () => supabase.removeChannel(sub)
  }, [user])

  async function fetchSavedPosts() {
    if (!user) return

    setLoadingSavedPosts(true)
    const { data, error } = await supabase
      .from('pro_saved_posts')
      .select('post_id')
      .eq('user_id', user.id)

    if (!error && data) {
      setSavedPosts(data.map(item => item.post_id))
    } else if (error) {
      console.error('Erreur lors du chargement des posts enregistrés:', error)
    }

    setLoadingSavedPosts(false)
  }

  async function fetchProPosts() {
    const { data, error } = await supabase
      .from('pro_posts')
      .select('*, profiles!author_id(full_name, username, avatar_url, is_verified, filiere, niveau, selected_badge), pro_votes(user_id, vote_type), pro_comments(id)')
      .order('created_at', { ascending: false })

    if (!error && data) {
      // VRAIE logique basée sur la nouvelle colonne `reposted_by`
      const enhancedData = data.map(post => ({
        ...post,
        reposted_by: post.reposted_by || [], // Sécurité si la colonne est vide
        repostCount: (post.reposted_by || []).length, 
        isReposted: (post.reposted_by || []).includes(user?.id) 
      }))
      setPosts(enhancedData)
    }
    setLoading(false)
  }

  async function fetchSuggestedTalents() {
    if (!user) return

    const { data: connections } = await supabase
      .from('friendships')
      .select('requester_id, receiver_id')
      .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)

    const excludeIds = [user.id]
    if (connections) {
      connections.forEach(conn => {
        excludeIds.push(conn.requester_id === user.id ? conn.receiver_id : conn.requester_id)
      })
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url, filiere, is_verified')
      .limit(20)

    if (!error && data) {
      const filtered = data.filter(u => !excludeIds.includes(u.id)).slice(0, 5)
      setSuggestedTalents(filtered)
    }
    setLoadingTalents(false)
  }

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500)
  }

  const handleQuickAdd = async (talent) => {
    setSuggestedTalents(current => current.filter(u => u.id !== talent.id))
    await supabase.from('friendships').insert([{ requester_id: user.id, receiver_id: talent.id }])
    showToast(`Demande envoyée à ${talent.full_name}`, 'success')
  }

  // --- ACTIONS DU POST CREATOR ---
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) setAttachedImage(file.name);
  }

  const handleLinkPrompt = () => {
    const url = window.prompt("Entrez l'URL à attacher :");
    if (url) setAttachedLink(url);
  }

  async function handlePost(e) {
    e.preventDefault()
    if (!content.trim() && !attachedImage && !attachedLink) return
    setIsPosting(true)

    let finalContent = content.trim();
    if (attachedLink) finalContent += `\n\n🔗 Lien externe: ${attachedLink}`;
    if (attachedImage) finalContent += `\n\n📸 [Image attachée: ${attachedImage}]`;

    const { error } = await supabase.from('pro_posts').insert([
      { author_id: user.id, content: finalContent }
    ])

    if (!error) {
      await supabase.rpc('increment_xp', { user_id: user.id, amount: 10 })
      setProfile(prev => ({ ...prev, xp: (prev?.xp || 0) + 10 }))
      setContent('')
      setAttachedImage(null)
      setAttachedLink('')
      fetchProPosts()
      showToast("Votre post est en ligne !", 'success')
    }
    setIsPosting(false)
  }

  // --- INTERACTIVITÉ DES POSTS ---
  const handleVote = async (postId, currentVote, voteValue) => {
    setPosts(currentPosts => currentPosts.map(post => {
      if (post.id !== postId) return post;
      let newVotes = [...(post.pro_votes || [])];
      const existingVoteIndex = newVotes.findIndex(v => v.user_id === user.id);
      if (currentVote === voteValue) { if (existingVoteIndex > -1) newVotes.splice(existingVoteIndex, 1); } 
      else if (currentVote !== 0) { if (existingVoteIndex > -1) newVotes[existingVoteIndex].vote_type = voteValue; } 
      else { newVotes.push({ user_id: user.id, vote_type: voteValue }); }
      return { ...post, pro_votes: newVotes };
    }));

    if (currentVote === voteValue) await supabase.from('pro_votes').delete().match({ post_id: postId, user_id: user.id });
    else if (currentVote !== 0) await supabase.from('pro_votes').update({ vote_type: voteValue }).match({ post_id: postId, user_id: user.id });
    else await supabase.from('pro_votes').insert({ post_id: postId, user_id: user.id, vote_type: voteValue });
  }

  const toggleSavePost = async (postId) => {
    if (!user) return

    const isAlreadySaved = savedPosts.includes(postId)
    const nextSavedPosts = isAlreadySaved
      ? savedPosts.filter(id => id !== postId)
      : [...savedPosts, postId]

    setSavedPosts(nextSavedPosts)

    const { error } = isAlreadySaved
      ? await supabase
        .from('pro_saved_posts')
        .delete()
        .match({ user_id: user.id, post_id: postId })
      : await supabase
        .from('pro_saved_posts')
        .insert([{ user_id: user.id, post_id: postId }])

    if (error) {
      console.error('Erreur sauvegarde post:', error)
      setSavedPosts(savedPosts)
      showToast("Impossible de synchroniser l'enregistrement", 'error')
      return
    }

    if (isAlreadySaved) {
      showToast("Post retiré de vos éléments enregistrés", 'info')
    } else {
      showToast("Post enregistré avec succès", 'success')
    }
  }

  // LA NOUVELLE FONCTION REPOST INTELLIGENTE
  const handleRepostToggle = async (postId) => {
    // 1. Trouver le post actuel
    const post = posts.find(p => p.id === postId)
    if (!post) return
    
    // 2. Préparer le nouveau tableau pour l'UI Optimiste
    const currentReposters = post.reposted_by || []
    const isCurrentlyReposted = currentReposters.includes(user.id)
    
    let newReposters;
    
    if (isCurrentlyReposted) {
      newReposters = currentReposters.filter(id => id !== user.id)
      showToast("Republication annulée", 'info')
    } else {
      newReposters = [...currentReposters, user.id]
      showToast("Post republié sur votre réseau", 'success')
    }

    // 3. Mise à jour "Optimiste" de l'interface (Instantané pour l'utilisateur)
    setPosts(currentPosts => currentPosts.map(p => {
      if (p.id === postId) {
        return { 
          ...p, 
          reposted_by: newReposters,
          isReposted: !isCurrentlyReposted, 
          repostCount: newReposters.length 
        };
      }
      return p;
    }));

    // 4. Appel de notre fonction SQL (RPC) !
    const { error } = await supabase.rpc('toggle_repost', {
      p_post_id: postId,
      p_user_id: user.id
    });

    if (error) {
      console.error("Erreur lors du repost:", error)
      showToast("Erreur de synchronisation", 'error')
      // Si ça échoue, on recharge la liste pour corriger l'erreur visuelle
      fetchProPosts()
    }
  }

  const handleSend = () => showToast("Ouverture de la messagerie...", 'info')
  const handleFeatureNotReady = (feature) => showToast(`Le module "${feature}" sera disponible bientôt.`, 'info')

  const toggleComments = (postId) => {
    setExpandedPosts(prev => ({ ...prev, [postId]: !prev[postId] }))
  }

  // --- SKELETONS ---
  const PostSkeleton = () => (
    <div className={`relative overflow-hidden p-5 rounded-[1.5rem] border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
      <div className={`absolute inset-0 z-10 animate-shimmer ${isDark ? 'bg-gradient-to-r from-transparent via-white/[0.03] to-transparent' : 'bg-gradient-to-r from-transparent via-black/[0.03] to-transparent'}`}></div>
      <div className="flex items-center gap-4 mb-4 relative z-0">
        <div className={`w-12 h-12 rounded-full flex-shrink-0 ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
        <div className="flex flex-col gap-2 w-full">
          <div className={`h-3 w-1/3 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
          <div className={`h-2 w-1/4 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
        </div>
      </div>
      <div className={`h-3 w-full rounded-full mb-2 relative z-0 ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
      <div className={`h-3 w-5/6 rounded-full mb-4 relative z-0 ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
      <div className={`h-12 w-full rounded-xl relative z-0 ${isDark ? 'bg-gray-800/30' : 'bg-gray-100/50'}`}></div>
    </div>
  )

  const TalentSkeleton = () => (
    <div className="flex items-center gap-3 relative overflow-hidden">
      <div className={`absolute inset-0 z-10 animate-shimmer ${isDark ? 'bg-gradient-to-r from-transparent via-white/[0.03] to-transparent' : 'bg-gradient-to-r from-transparent via-black/[0.03] to-transparent'}`}></div>
      <div className={`w-12 h-12 rounded-full shrink-0 relative z-0 ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
      <div className="flex-1 min-w-0 flex flex-col gap-2 relative z-0">
        <div className={`h-3 w-2/3 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
        <div className={`h-2 w-1/2 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
      </div>
      <div className={`w-8 h-8 rounded-full shrink-0 relative z-0 ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
    </div>
  )

  const displayedPosts = showSavedOnly
    ? posts.filter(post => savedPosts.includes(post.id))
    : posts

  return (
    <div className="h-full w-full overflow-y-auto custom-scrollbar animate-smooth-appear bg-transparent">
      
      {/* TOAST NOTIFICATION WIDGET */}
      <div className={`fixed bottom-8 right-8 z-[100] transform transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${toast.show ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-10 opacity-0 scale-95 pointer-events-none'}`}>
        <div className={`flex items-center gap-4 px-6 py-4 rounded-2xl shadow-2xl border backdrop-blur-xl ${isDark ? 'bg-[#1a1d24]/90 border-gray-700 shadow-black/50' : 'bg-white/90 border-gray-200 shadow-gray-300/50'}`}>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${toast.type === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'}`}>
            {toast.type === 'success' ? (
              <svg className="w-6 h-6 animate-[ping_1.5s_cubic-bezier(0,0,0.2,1)_1]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            )}
          </div>
          <div>
            <p className={`text-sm font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{toast.message}</p>
            <p className={`text-[10px] uppercase tracking-wider font-bold opacity-60 mt-0.5`}>{toast.type === 'success' ? 'Succès' : 'Information'}</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 flex justify-center gap-6 lg:gap-8">
        
        {/* ========================================= */}
        {/* COLONNE GAUCHE */}
        {/* ========================================= */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-6">
           {/* Carte Profil */}
           <div className={`rounded-[1.5rem] border overflow-hidden sticky top-8 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 ${isDark ? 'bg-[#11131A] border-gray-800/60 hover:border-gray-700 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-200 hover:border-gray-300 shadow-sm'}`}>
             <div className="h-20 bg-gradient-to-br from-[var(--accent)] to-blue-600 relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
             </div>
             
             <div className="px-5 pb-5 relative text-center">
                <Link to="/profile" className="block w-20 h-20 mx-auto rounded-full border-[5px] -mt-10 mb-3 overflow-hidden bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold text-2xl shadow-lg transition-transform duration-300 hover:scale-105 cursor-pointer" style={{ borderColor: isDark ? '#11131A' : '#ffffff' }}>
                  {profile?.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" /> : profile?.full_name?.charAt(0)}
                </Link>
                <Link to="/profile" className="font-bold text-[16px] font-syne leading-tight hover:text-[var(--accent)] transition-colors cursor-pointer block">
                  {profile?.full_name} {profile?.is_verified && <VerifiedBadge />}
                </Link>
                <p className={`text-xs mt-1 mb-5 line-clamp-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {profile?.filiere || 'Étudiant & Créateur'} • Campus Actif
                </p>
                
                <div className={`flex flex-col gap-3 border-t pt-4 text-left ${isDark ? 'border-gray-800/60' : 'border-gray-100'}`}>
                   <div className="flex justify-between items-center text-xs group cursor-pointer transition-all hover:bg-[var(--accent)]/5 p-2 rounded-lg -mx-2">
                      <span className={`font-medium group-hover:text-[var(--accent)] transition-colors ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Vues du profil</span>
                      <span className="font-bold text-[var(--accent)]">42</span>
                   </div>
                   <div className="flex justify-between items-center text-xs group cursor-pointer transition-all hover:bg-[var(--accent)]/5 p-2 rounded-lg -mx-2">
                      <span className={`font-medium group-hover:text-[var(--accent)] transition-colors ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Impressions posts</span>
                      <span className="font-bold text-[var(--accent)]">128</span>
                   </div>
                </div>
             </div>
           </div>

           {/* Menu LinkedIn / Reddit Style */}
           <div className={`rounded-[1.5rem] border overflow-hidden sticky top-[380px] transition-all duration-300 ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-lg' : 'bg-white border-gray-200 shadow-sm'}`}>
              <div className="flex flex-col p-2">
                <button onClick={() => setShowSavedOnly(current => !current)} className={`flex items-center justify-between p-3 rounded-xl text-sm font-bold transition-all active:scale-95 ${showSavedOnly ? 'bg-[var(--accent-dim)] text-[var(--accent)]' : isDark ? 'hover:bg-white/5 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`}>
                  <span className="flex items-center gap-3"><svg className={`w-5 h-5 ${showSavedOnly ? 'text-[var(--accent)]' : 'text-gray-400'}`} fill="currentColor" viewBox="0 0 24 24"><path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg> Éléments enregistrés</span>
                  <span className={`${savedPosts.length > 0 ? 'bg-[var(--accent)] text-white' : isDark ? 'bg-white/5 text-gray-500' : 'bg-gray-100 text-gray-400'} text-[10px] px-2 py-0.5 rounded-full`}>
                    {loadingSavedPosts ? '...' : savedPosts.length}
                  </span>
                </button>
                <button onClick={() => handleFeatureNotReady('Groupes')} className={`flex items-center justify-between p-3 rounded-xl text-sm font-bold transition-all active:scale-95 ${isDark ? 'hover:bg-white/5 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`}>
                  <span className="flex items-center gap-3"><svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 12.75c1.63 0 3.07.39 4.24.9 1.08.48 1.76 1.56 1.76 2.73V18H6v-1.61c0-1.18.68-2.26 1.76-2.73 1.17-.52 2.61-.91 4.24-.91zM12 11c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z"/></svg> Groupes</span>
                </button>
                <button onClick={() => handleFeatureNotReady('Newsletters')} className={`flex items-center justify-between p-3 rounded-xl text-sm font-bold transition-all active:scale-95 ${isDark ? 'hover:bg-white/5 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`}>
                  <span className="flex items-center gap-3"><svg className="w-5 h-5 text-purple-500" fill="currentColor" viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg> Newsletters</span>
                </button>
                <button onClick={() => handleFeatureNotReady('Événements')} className={`flex items-center justify-between p-3 rounded-xl text-sm font-bold transition-all active:scale-95 ${isDark ? 'hover:bg-white/5 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`}>
                  <span className="flex items-center gap-3"><svg className="w-5 h-5 text-emerald-500" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/></svg> Événements</span>
                  <span className="bg-emerald-500/10 text-emerald-500 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">Actif</span>
                </button>
              </div>
              <div className={`p-3 text-center border-t text-xs font-bold cursor-pointer transition-colors ${isDark ? 'border-gray-800/60 hover:bg-white/5 text-gray-400' : 'border-gray-100 hover:bg-gray-50 text-gray-600'}`}>
                Voir plus
              </div>
           </div>
        </aside>

        {/* ========================================= */}
        {/* COLONNE CENTRE : Le Feed Principal */}
        {/* ========================================= */}
        <main className="flex-1 max-w-2xl w-full flex flex-col gap-6">
          
          {/* Post Creation Studio */}
          <div className={`p-5 rounded-[1.5rem] border transition-all duration-300 hover:shadow-lg ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:border-gray-700' : 'bg-white border-gray-100 shadow-sm hover:border-gray-200'}`}>
            <div className="flex gap-4 mb-3">
              <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold text-lg">
                {profile?.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" /> : profile?.full_name?.charAt(0).toUpperCase()}
              </div>
              <form onSubmit={handlePost} className="flex-1">
                
                <input type="file" ref={fileInputRef} onChange={handleImageSelect} accept="image/*" className="hidden" />
                
                {(attachedImage || attachedLink) && (
                  <div className="flex flex-wrap gap-2 mb-2 animate-smooth-appear">
                    {attachedImage && (
                      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border ${isDark ? 'bg-gray-800/50 border-gray-700 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-600'}`}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        {attachedImage}
                        <button type="button" onClick={() => setAttachedImage(null)} className="hover:text-red-500 ml-1">✕</button>
                      </div>
                    )}
                    {attachedLink && (
                      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border ${isDark ? 'bg-gray-800/50 border-gray-700 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'}`}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                        Lien externe attaché
                        <button type="button" onClick={() => setAttachedLink('')} className="hover:text-red-500 ml-1">✕</button>
                      </div>
                    )}
                  </div>
                )}

                <textarea 
                  placeholder="Partagez une actualité, une recherche ou un projet pro..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className={`w-full p-4 rounded-xl border focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-glow)] resize-none text-sm transition-all duration-300 ${isDark ? 'bg-[#07090F] border-gray-800 text-white placeholder-gray-500' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-500'}`}
                  rows={content.length > 0 || attachedImage || attachedLink ? "3" : "1"}
                  style={{ minHeight: content.length > 0 || attachedImage || attachedLink ? '90px' : '52px' }}
                />
                
                {(content.length > 0 || attachedImage || attachedLink) && (
                  <div className="flex justify-between items-center mt-3 animate-smooth-appear">
                    <div className="flex gap-2">
                      <button type="button" onClick={() => fileInputRef.current?.click()} className={`p-2 rounded-full transition-colors active:scale-90 ${isDark ? 'hover:bg-white/10 text-blue-400' : 'hover:bg-blue-50 text-blue-500'}`} title="Ajouter une image"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></button>
                      <button type="button" onClick={handleLinkPrompt} className={`p-2 rounded-full transition-colors active:scale-90 ${isDark ? 'hover:bg-white/10 text-emerald-400' : 'hover:bg-emerald-50 text-emerald-500'}`} title="Ajouter un lien"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg></button>
                    </div>
                    <button type="submit" disabled={isPosting} className="bg-[var(--accent)] text-white px-6 py-2 rounded-full text-sm font-bold hover:brightness-110 hover:shadow-lg disabled:opacity-50 transition-all duration-300 shadow-md shadow-[var(--accent-glow)] active:scale-95">
                      {isPosting ? 'Envoi...' : 'Publier'}
                    </button>
                  </div>
                )}
              </form>
            </div>
            
            {content.length === 0 && !attachedImage && !attachedLink && (
              <div className="flex justify-around items-center ml-16 mt-1">
                <button onClick={() => handleFeatureNotReady('Rédaction Article')} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 active:scale-95 ${isDark ? 'hover:bg-white/5 text-blue-400' : 'hover:bg-gray-100 text-blue-600'}`}>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 14H7v-2h10v2zm0-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
                  <span>Article</span>
                </button>
                <button onClick={() => fileInputRef.current?.click()} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 active:scale-95 ${isDark ? 'hover:bg-white/5 text-emerald-400' : 'hover:bg-gray-100 text-emerald-600'}`}>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M21 3H3C2 3 1 4 1 5v14c0 1.1.9 2 2 2h18c1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 9l-4-3v6l4-3zm7 5H5V7h14v10z"/></svg>
                  <span>Média</span>
                </button>
                <button onClick={() => handleFeatureNotReady('Portfolio Projet')} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 active:scale-95 ${isDark ? 'hover:bg-white/5 text-purple-400' : 'hover:bg-gray-100 text-purple-600'}`}>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
                  <span>Projet</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between px-2 my-1">
             <div className={`h-px flex-1 transition-colors ${isDark ? 'bg-gray-800' : 'bg-gray-300'}`}></div>
             <span className={`text-[11px] uppercase tracking-widest px-3 font-bold transition-colors ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
               {showSavedOnly ? 'Vue : ' : "Fil d'actualité : "}
               <strong className="text-[var(--accent)]">{showSavedOnly ? 'Éléments enregistrés' : 'Réseau Pro'}</strong>
             </span>
             <div className={`h-px flex-1 transition-colors ${isDark ? 'bg-gray-800' : 'bg-gray-300'}`}></div>
          </div>

          {/* Posts Feed */}
          <div className="flex flex-col gap-6 pb-20">
            {loading ? (
              <>
                <PostSkeleton />
                <PostSkeleton />
                <PostSkeleton />
              </>
            ) : displayedPosts.length === 0 ? (
              <div className="text-center py-20 opacity-40 font-medium">
                {showSavedOnly ? "Aucun post enregistré pour le moment." : "Le réseau professionnel est calme aujourd'hui."}
              </div>
            ) : displayedPosts.map(post => {
              
              const score = post.pro_votes?.reduce((acc, vote) => acc + vote.vote_type, 0) || 0;
              const userVote = post.pro_votes?.find(v => v.user_id === user?.id)?.vote_type || 0;
              const commentCount = post.pro_comments?.length || 0;
              const isExpanded = expandedPosts[post.id];
              const isSaved = savedPosts.includes(post.id);

              return (
                <article key={post.id} className={`rounded-[1.5rem] border transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_rgb(0,0,0,0.12)] group ${isDark ? 'bg-[#11131A] border-gray-800/60 hover:border-gray-700' : 'bg-white border-gray-200 shadow-sm hover:border-[var(--accent)]/30'}`}>
                  
                  {/* Post Header */}
                  <div className="p-5 flex items-start gap-4 relative">
                    
                    {/* BOUTONS ACTIONS SUPÉRIEURS (Save) */}
                    <div className="absolute top-5 right-5 flex items-center gap-2">
                      <button onClick={() => toggleSavePost(post.id)} className={`p-1.5 rounded-full transition-colors active:scale-90 ${isSaved ? 'text-[var(--accent)]' : isDark ? 'text-gray-500 hover:bg-white/10 hover:text-gray-300' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'}`} title={isSaved ? "Retirer des éléments" : "Enregistrer pour plus tard"}>
                        <svg className="w-5 h-5" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                      </button>
                    </div>

                    <Link to={`/profile/@${post.profiles?.username}`} className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold text-lg border border-transparent hover:border-[var(--accent)] transition-all duration-300 hover:scale-105">
                      {post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} className="w-full h-full object-cover" /> : post.profiles?.full_name?.charAt(0).toUpperCase()}
                    </Link>
                    
                    <div className="flex-1 pr-20">
                      <div className="flex justify-between items-start">
                        <div>
                          <Link to={`/profile/@${post.profiles?.username}`} className="font-bold text-[15px] hover:text-[var(--accent)] hover:underline flex items-center gap-1 transition-colors">
                            {post.profiles?.full_name} {post.profiles?.is_verified && <VerifiedBadge />}
                          </Link>
                          <p className={`text-xs mt-0.5 line-clamp-1 transition-colors ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {post.profiles?.filiere || 'Étudiant FSM'}
                          </p>
                          <div className={`text-[10px] flex items-center gap-1 mt-1 font-medium transition-colors ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            {timeAgo(post.created_at)} • <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/></svg>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Post Content */}
                  <div className="px-5 pb-4">
                    <p className={`text-[15px] leading-relaxed whitespace-pre-wrap transition-colors ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                      {post.content}
                    </p>
                  </div>

                  {/* BOUTONS D'ACTION INTÉRACTIFS (Like, Comment, Repost, Send) */}
                  <div className={`px-2 py-1.5 border-t flex justify-between items-center transition-colors ${isDark ? 'border-gray-800/60' : 'border-gray-100'}`}>
                    
                    <button onClick={() => handleVote(post.id, userVote, 1)} className={`flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 py-2 rounded-xl text-xs font-bold transition-all duration-300 hover:scale-[1.02] active:scale-95 ${userVote === 1 ? 'text-[var(--accent)] bg-[var(--accent-dim)]' : isDark ? 'text-gray-400 hover:bg-white/5 hover:text-gray-200' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                      <svg className="w-5 h-5" fill={userVote === 1 ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" /></svg>
                      <span className="hidden sm:inline">J'aime</span> {score > 0 && <span className="ml-1">({score})</span>}
                    </button>

                    <button onClick={() => toggleComments(post.id)} className={`flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 py-2 rounded-xl text-xs font-bold transition-all duration-300 hover:scale-[1.02] active:scale-95 ${isExpanded ? 'text-[var(--accent)] bg-[var(--accent-dim)]' : isDark ? 'text-gray-400 hover:bg-white/5 hover:text-gray-200' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                      <span className="hidden sm:inline">Commenter</span> {commentCount > 0 && <span className="ml-1">({commentCount})</span>}
                    </button>

                    {/* LE BOUTON REPUBLIER AVEC LA COCHE */}
                    <button onClick={() => handleRepostToggle(post.id)} className={`flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 py-2 rounded-xl text-xs font-bold transition-all duration-300 hover:scale-[1.02] active:scale-95 ${post.isReposted ? 'text-emerald-500 bg-emerald-500/10' : isDark ? 'text-gray-400 hover:bg-white/5 hover:text-gray-200' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        {post.isReposted && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 14l2 2 4-4" />}
                      </svg>
                      <span className="hidden sm:inline">Republier</span> {post.repostCount > 0 && <span className="ml-1">({post.repostCount})</span>}
                    </button>

                    <button onClick={handleSend} className={`flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 py-2 rounded-xl text-xs font-bold transition-all duration-300 hover:scale-[1.02] active:scale-95 ${isDark ? 'text-gray-400 hover:bg-white/5 hover:text-gray-200' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                      <span className="hidden sm:inline">Envoyer</span>
                    </button>
                  </div>

                  {/* Smooth Comments Section Dropdown */}
                  <div className={`px-5 grid transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${isExpanded ? 'grid-rows-[1fr] opacity-100 pb-5 pt-2' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className="overflow-hidden">
                       <CommentSection postId={post.id} user={user} isDark={isDark} tableName="pro_comments" />
                    </div>
                  </div>

                </article>
              )
            })}
          </div>
        </main>

        {/* ========================================= */}
        {/* COLONNE DROITE : Widgets (Talents à suivre) */}
        {/* ========================================= */}
        <aside className="hidden xl:flex w-80 shrink-0 flex-col gap-6">
          <div className={`p-6 rounded-[1.5rem] border sticky top-8 transition-all duration-300 hover:shadow-2xl ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:border-gray-700' : 'bg-white border-gray-200 shadow-sm hover:border-gray-300'}`}>
            <h3 className="font-bold font-syne mb-5 flex items-center justify-between text-base">
              Talents à suivre
              <svg className="w-5 h-5 text-[var(--accent)]" fill="currentColor" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
            </h3>
            
            {loadingTalents ? (
              <div className="flex flex-col gap-5">
                <TalentSkeleton />
                <TalentSkeleton />
                <TalentSkeleton />
              </div>
            ) : suggestedTalents.length === 0 ? (
              <div className="text-center opacity-50 text-xs py-4 font-medium">Pas de nouvelles suggestions pour le moment.</div>
            ) : (
              <div className="flex flex-col gap-5">
                {suggestedTalents.map(talent => (
                  <div key={talent.id} className="flex items-center gap-3 group animate-smooth-appear">
                    
                    <Link to={`/profile/@${talent.username}`} className="w-12 h-12 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold overflow-hidden shrink-0 border border-transparent hover:border-[var(--accent)] transition-all duration-300 hover:scale-105 shadow-sm">
                      {talent.avatar_url ? <img src={talent.avatar_url} className="w-full h-full object-cover" /> : talent.full_name?.charAt(0).toUpperCase()}
                    </Link>
                    
                    <div className="flex-1 min-w-0">
                      <Link to={`/profile/@${talent.username}`} className="text-sm font-bold truncate hover:text-[var(--accent)] hover:underline transition-colors flex items-center gap-1">
                        {talent.full_name.split(' ')[0]} {talent.is_verified && <VerifiedBadge />}
                      </Link>
                      <p className="text-[10px] opacity-60 truncate mt-0.5">{talent.filiere || 'Étudiant FSM'}</p>
                    </div>
                    
                    <button 
                      onClick={() => handleQuickAdd(talent)}
                      title="Ajouter au réseau"
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-90 ${isDark ? 'bg-gray-800 text-gray-300 hover:bg-[var(--accent)] hover:text-white hover:shadow-[0_0_15px_var(--accent-glow)]' : 'bg-gray-100 text-gray-600 hover:bg-[var(--accent)] hover:text-white shadow-sm hover:shadow-md'}`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                    </button>

                  </div>
                ))}
              </div>
            )}
            
            <button onClick={() => handleFeatureNotReady('Voir toutes les suggestions')} className={`w-full mt-6 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${isDark ? 'bg-white/5 hover:bg-white/10 text-gray-300' : 'bg-black/5 hover:bg-black/10 text-gray-700'}`}>
              Voir plus de suggestions
            </button>
          </div>
        </aside>

      </div>
    </div>
  )
}
