import { useState, useEffect, cloneElement } from 'react'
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
  
  const [content, setContent] = useState('')
  const [isPosting, setIsPosting] = useState(false)
  const [expandedPosts, setExpandedPosts] = useState({})

  const currentLevel = Math.floor((profile?.xp || 0) / 100)
  const equippedBadge = BADGES.find(b => b.id === profile?.selected_badge)

  useEffect(() => {
    fetchProPosts()
    fetchSuggestedTalents()
    
    const sub = supabase.channel('pro-hub')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_posts' }, fetchProPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_votes' }, fetchProPosts)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_comments' }, fetchProPosts)
      .subscribe()
      
    return () => supabase.removeChannel(sub)
  }, [user])

  async function fetchProPosts() {
    const { data, error } = await supabase
      .from('pro_posts')
      .select('*, profiles!author_id(full_name, username, avatar_url, is_verified, filiere, niveau, selected_badge), pro_votes(user_id, vote_type), pro_comments(id)')
      .order('created_at', { ascending: false })

    if (!error && data) setPosts(data)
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

  const handleQuickAdd = async (receiverId) => {
    setSuggestedTalents(current => current.filter(u => u.id !== receiverId))
    await supabase.from('friendships').insert([
      { requester_id: user.id, receiver_id: receiverId }
    ])
  }

  async function handlePost(e) {
    e.preventDefault()
    if (!content.trim()) return
    setIsPosting(true)

    const { error } = await supabase.from('pro_posts').insert([
      { author_id: user.id, content: content.trim() }
    ])

    if (!error) {
      await supabase.rpc('increment_xp', { user_id: user.id, amount: 10 })
      setProfile(prev => ({ ...prev, xp: (prev?.xp || 0) + 10 }))
      setContent('')
      fetchProPosts()
    }
    setIsPosting(false)
  }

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

  const toggleComments = (postId) => {
    setExpandedPosts(prev => ({ ...prev, [postId]: !prev[postId] }))
  }

  // --- SKELETON COMPONENTS ---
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

  return (
    <div className="h-full w-full overflow-y-auto custom-scrollbar animate-smooth-appear bg-transparent">
      <div className="max-w-5xl mx-auto px-4 py-8 flex justify-center gap-8">
        
        {/* ========================================= */}
        {/* COLONNE CENTRE : Le Feed Principal */}
        {/* ========================================= */}
        <main className="flex-1 max-w-2xl w-full flex flex-col gap-6">
          
          <div className={`p-5 rounded-[1.5rem] border transition-all ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-sm'}`}>
            <div className="flex gap-4 mb-3">
              <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold text-lg">
                {profile?.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" /> : profile?.full_name?.charAt(0).toUpperCase()}
              </div>
              <form onSubmit={handlePost} className="flex-1">
                <textarea 
                  placeholder="Partagez une actualité, une recherche ou un projet pro..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className={`w-full p-4 rounded-xl border focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-glow)] resize-none text-sm transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white placeholder-gray-500' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-500'}`}
                  rows={content.length > 0 ? "3" : "1"}
                  style={{ minHeight: content.length > 0 ? '90px' : '52px' }}
                />
                
                {content.length > 0 && (
                  <div className="flex justify-between items-center mt-3 animate-smooth-appear">
                    <div className="flex gap-2">
                      <button type="button" className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-white/10 text-blue-400' : 'hover:bg-blue-50 text-blue-500'}`} title="Ajouter une image"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></button>
                      <button type="button" className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-white/10 text-emerald-400' : 'hover:bg-emerald-50 text-emerald-500'}`} title="Ajouter un lien"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg></button>
                    </div>
                    <button type="submit" disabled={isPosting} className="bg-[var(--accent)] text-white px-6 py-2 rounded-full text-sm font-bold hover:brightness-110 disabled:opacity-50 transition-all shadow-md shadow-[var(--accent-glow)] active:scale-95">
                      {isPosting ? 'Envoi...' : 'Publier'}
                    </button>
                  </div>
                )}
              </form>
            </div>
            
            {content.length === 0 && (
              <div className="flex justify-around items-center ml-16 mt-1">
                <button className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isDark ? 'hover:bg-white/5 text-blue-400' : 'hover:bg-gray-100 text-blue-600'}`}>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 14H7v-2h10v2zm0-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
                  <span>Article</span>
                </button>
                <button className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isDark ? 'hover:bg-white/5 text-emerald-400' : 'hover:bg-gray-100 text-emerald-600'}`}>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M21 3H3C2 3 1 4 1 5v14c0 1.1.9 2 2 2h18c1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 9l-4-3v6l4-3zm7 5H5V7h14v10z"/></svg>
                  <span>Vidéo</span>
                </button>
                <button className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isDark ? 'hover:bg-white/5 text-purple-400' : 'hover:bg-gray-100 text-purple-600'}`}>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
                  <span>Projet</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between px-2 my-1">
             <div className={`h-px flex-1 ${isDark ? 'bg-gray-800' : 'bg-gray-300'}`}></div>
             <span className={`text-[11px] uppercase tracking-widest px-3 font-bold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Fil d'actualité : <strong className={isDark ? 'text-[var(--accent)]' : 'text-[var(--accent)]'}>Réseau Pro</strong></span>
             <div className={`h-px flex-1 ${isDark ? 'bg-gray-800' : 'bg-gray-300'}`}></div>
          </div>

          {/* Posts Feed */}
          <div className="flex flex-col gap-6 pb-20">
            {loading ? (
              <>
                <PostSkeleton />
                <PostSkeleton />
                <PostSkeleton />
              </>
            ) : posts.length === 0 ? (
              <div className="text-center py-20 opacity-40 font-medium">Le réseau professionnel est calme aujourd'hui.</div>
            ) : posts.map(post => {
              
              const score = post.pro_votes?.reduce((acc, vote) => acc + vote.vote_type, 0) || 0;
              const userVote = post.pro_votes?.find(v => v.user_id === user?.id)?.vote_type || 0;
              const commentCount = post.pro_comments?.length || 0;
              const isExpanded = expandedPosts[post.id];

              return (
                <article key={post.id} className={`rounded-[1.5rem] border transition-all ${isDark ? 'bg-[#11131A] border-gray-800/60 hover:border-gray-700' : 'bg-white border-gray-200 shadow-sm hover:border-[var(--accent)]/30'}`}>
                  
                  {/* Post Header */}
                  <div className="p-5 flex items-start gap-4">
                    <Link to={`/profile/@${post.profiles?.username}`} className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold text-lg border hover:border-[var(--accent)] transition-colors">
                      {post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} className="w-full h-full object-cover" /> : post.profiles?.full_name?.charAt(0).toUpperCase()}
                    </Link>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <Link to={`/profile/@${post.profiles?.username}`} className="font-bold text-[15px] hover:text-[var(--accent)] hover:underline flex items-center gap-1">
                            {post.profiles?.full_name} {post.profiles?.is_verified && <VerifiedBadge />}
                          </Link>
                          <p className={`text-xs mt-0.5 line-clamp-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {post.profiles?.filiere || 'Étudiant FSM'}
                          </p>
                          <p className={`text-[10px] flex items-center gap-1 mt-1 font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            {timeAgo(post.created_at)} • <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/></svg>
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Post Content */}
                  <div className="px-5 pb-3">
                    <p className={`text-[15px] leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                      {post.content}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className={`px-3 py-2 border-t flex justify-between items-center ${isDark ? 'border-gray-800/60' : 'border-gray-100'}`}>
                    
                    <div className="flex flex-1 items-center gap-1 p-2">
                      <button onClick={() => handleVote(post.id, userVote, 1)} className={`p-2 rounded-full transition-colors active:scale-90 ${userVote === 1 ? 'text-[var(--accent)] bg-[var(--accent-dim)]' : 'hover:text-[var(--accent)] hover:bg-[var(--accent-dim)]'}`}>
                        <svg className="w-5 h-5" fill={userVote === 1 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" /></svg>
                      </button>
                      <span className={`text-sm font-bold min-w-[20px] text-center ${userVote === 1 ? 'text-[var(--accent)]' : ''}`}>{score}</span>
                    </div>

                    <button onClick={() => toggleComments(post.id)} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-colors ${isExpanded ? 'text-[var(--accent)] bg-[var(--accent-dim)]' : isDark ? 'text-gray-400 hover:bg-white/5' : 'text-gray-600 hover:bg-gray-100'}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                      Commenter {commentCount > 0 && `(${commentCount})`}
                    </button>

                    <button className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-colors ${isDark ? 'text-gray-400 hover:bg-white/5' : 'text-gray-600 hover:bg-gray-100'}`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                      Partager
                    </button>
                  </div>

                  {/* Comments Section Dropdown */}
                  <div className={`px-5 grid transition-all duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr] opacity-100 pb-5' : 'grid-rows-[0fr] opacity-0'}`}>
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
        <aside className="hidden lg:flex w-80 shrink-0 flex-col gap-6">
          
          <div className={`p-6 rounded-[1.5rem] border sticky top-8 ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-200 shadow-sm'}`}>
            <h3 className="font-bold font-syne mb-5 flex items-center justify-between text-base">
              Talents à suivre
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
                    
                    <Link to={`/profile/@${talent.username}`} className="w-12 h-12 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold overflow-hidden shrink-0 border border-transparent hover:border-[var(--accent)] transition-all">
                      {talent.avatar_url ? <img src={talent.avatar_url} className="w-full h-full object-cover" /> : talent.full_name?.charAt(0).toUpperCase()}
                    </Link>
                    
                    <div className="flex-1 min-w-0">
                      <Link to={`/profile/@${talent.username}`} className="text-sm font-bold truncate hover:text-[var(--accent)] hover:underline transition-colors flex items-center gap-1">
                        {talent.full_name.split(' ')[0]} {talent.is_verified && <VerifiedBadge />}
                      </Link>
                      <p className="text-[10px] opacity-60 truncate mt-0.5">{talent.filiere || 'Étudiant FSM'}</p>
                    </div>
                    
                    <button 
                      onClick={() => handleQuickAdd(talent.id)}
                      title="Ajouter en ami"
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all active:scale-90 ${isDark ? 'bg-gray-800 text-gray-300 hover:bg-[var(--accent)] hover:text-white' : 'bg-gray-100 text-gray-600 hover:bg-[var(--accent)] hover:text-white shadow-sm'}`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                    </button>

                  </div>
                ))}
              </div>
            )}
          </div>

        </aside>

      </div>
    </div>
  )
}