import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

// Badge de vérification
const VerifiedBadge = () => (
  <svg className="w-4 h-4 inline-block ml-1 text-[var(--accent)]" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
  </svg>
)

export default function FreelanceHub() {
  const { user, profile } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [content, setContent] = useState('')
  const [isPosting, setIsPosting] = useState(false)

  useEffect(() => {
    fetchProPosts()
    const sub = supabase.channel('pro-hub').on('postgres_changes', { event: '*', schema: 'public', table: 'pro_posts' }, fetchProPosts).subscribe()
    return () => supabase.removeChannel(sub)
  }, [])

  async function fetchProPosts() {
    const { data, error } = await supabase
      .from('pro_posts')
      .select('*, profiles(full_name, username, avatar_url, is_verified)')
      .order('created_at', { ascending: false })

    // Ajout de fausses stats pour le design (likes, comments) si elles ne sont pas encore en BDD
    if (!error && data) {
      const enhancedData = data.map(post => ({
        ...post,
        likesCount: Math.floor(Math.random() * 50) + 1,
        commentsCount: Math.floor(Math.random() * 15)
      }))
      setPosts(enhancedData)
    }
    setLoading(false)
  }

  async function handlePost(e) {
    e.preventDefault()
    if (!content.trim()) return
    setIsPosting(true)

    const { error } = await supabase.from('pro_posts').insert([
      { author_id: user.id, content: content.trim() }
    ])

    if (!error) {
      setContent('')
      fetchProPosts()
    }
    setIsPosting(false)
  }

  return (
    // Conteneur principal qui s'adapte au Layout
    <div className="h-full w-full overflow-y-auto custom-scrollbar animate-smooth-appear bg-transparent">
      
      {/* Grille en 3 colonnes (LinkedIn Style) */}
      <div className="max-w-7xl mx-auto px-4 py-8 flex justify-center gap-6">
        
        {/* ========================================= */}
        {/* COLONNE GAUCHE : Identity Card */}
        {/* ========================================= */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className={`rounded-2xl border overflow-hidden sticky top-8 transition-all ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
            {/* Cover Photo */}
            <div className="h-16 bg-gradient-to-r from-[var(--accent)] to-blue-600"></div>
            
            {/* Avatar & Info */}
            <div className="px-4 pb-4 relative text-center">
              <div className="w-16 h-16 mx-auto rounded-full border-4 -mt-8 mb-3 overflow-hidden bg-gray-500 flex items-center justify-center font-bold text-xl text-white shadow-md" style={{ borderColor: isDark ? '#11131A' : '#ffffff' }}>
                {profile?.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" /> : profile?.full_name?.charAt(0) || 'U'}
              </div>
              <h2 className="font-bold text-sm leading-tight hover:underline cursor-pointer">
                {profile?.full_name} {profile?.is_verified && <VerifiedBadge />}
              </h2>
              <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Étudiant(e) & Talent Indépendant <br/> Campus Universitaire
              </p>
            </div>

            {/* Stats */}
            <div className={`border-t py-3 px-4 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
              <div className="flex justify-between items-center mb-2 cursor-pointer group">
                <span className={`text-xs font-medium group-hover:text-[var(--accent)] ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Vues du profil</span>
                <span className="text-xs font-bold text-[var(--accent)]">42</span>
              </div>
              <div className="flex justify-between items-center cursor-pointer group">
                <span className={`text-xs font-medium group-hover:text-[var(--accent)] ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Impressions de vos posts</span>
                <span className="text-xs font-bold text-[var(--accent)]">128</span>
              </div>
            </div>

            {/* Premium Upsell (Optional touch of realism) */}
            <div className={`border-t py-3 px-4 cursor-pointer hover:bg-black/5 transition-colors ${isDark ? 'border-gray-800 hover:bg-white/5' : 'border-gray-100'}`}>
              <p className="text-[10px] opacity-60 mb-1">Accédez à des outils exclusifs</p>
              <p className="text-xs font-bold flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-yellow-500 block"></span>
                Essayer Premium Pro
              </p>
            </div>
          </div>
        </aside>

        {/* ========================================= */}
        {/* COLONNE CENTRE : Le Feed Principal */}
        {/* ========================================= */}
        <main className="flex-1 max-w-2xl w-full flex flex-col gap-4">
          
          {/* Composant de Création de Post (LinkedIn Style) */}
          <div className={`p-4 rounded-2xl border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div className="flex gap-3 mb-3">
              <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-gray-500">
                {profile?.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-white font-bold">{profile?.full_name?.charAt(0)}</div>}
              </div>
              <form onSubmit={handlePost} className="flex-1">
                <textarea 
                  placeholder="Commencer un post pro (portfolio, avis, recherche)..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className={`w-full p-3 rounded-xl border focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] resize-none text-sm transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white placeholder-gray-500' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-500'}`}
                  rows={content.length > 0 ? "3" : "1"}
                  style={{ minHeight: content.length > 0 ? '80px' : '48px' }}
                />
                
                {/* Actions Bar (Appears when typing) */}
                {content.length > 0 && (
                  <div className="flex justify-between items-center mt-3 animate-smooth-appear">
                    <div className="flex gap-2">
                      <button type="button" className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-white/10 text-blue-400' : 'hover:bg-blue-50 text-blue-500'}`} title="Ajouter une image"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></button>
                      <button type="button" className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-white/10 text-emerald-400' : 'hover:bg-emerald-50 text-emerald-500'}`} title="Ajouter un lien"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg></button>
                    </div>
                    <button type="submit" disabled={isPosting} className="bg-[var(--accent)] text-white px-5 py-1.5 rounded-full text-sm font-bold hover:brightness-110 disabled:opacity-50 transition-all shadow-md">
                      {isPosting ? 'Envoi...' : 'Publier'}
                    </button>
                  </div>
                )}
              </form>
            </div>

            {/* Quick Actions (If not typing) */}
            {content.length === 0 && (
              <div className="flex justify-around items-center ml-14">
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
             <span className={`text-xs px-3 font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Classer par : <strong className={isDark ? 'text-gray-300' : 'text-gray-700'}>Pertinence</strong></span>
          </div>

          {/* Posts Feed */}
          <div className="flex flex-col gap-4 pb-20">
            {loading ? (
              <div className="flex justify-center py-10"><div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div></div>
            ) : posts.map(post => (
              <article key={post.id} className={`rounded-2xl border transition-all ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
                
                {/* Post Header (Author Info) */}
                <div className="p-4 flex items-start gap-3">
                  <Link to={`/profile/${post.profiles?.username}`} className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-gray-200 block">
                    {post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold">{post.profiles?.full_name?.charAt(0)}</div>}
                  </Link>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <Link to={`/profile/${post.profiles?.username}`} className="font-bold text-sm hover:text-[var(--accent)] hover:underline flex items-center gap-1">
                          {post.profiles?.full_name} {post.profiles?.is_verified && <VerifiedBadge />}
                        </Link>
                        <p className={`text-xs line-clamp-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Talent Indépendant • Développement Web</p>
                        <p className={`text-[10px] flex items-center gap-1 mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          {new Date(post.created_at).toLocaleDateString('fr-FR')} • <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/></svg>
                        </p>
                      </div>
                      <button className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-colors ${isDark ? 'text-blue-400 hover:bg-blue-400/10' : 'text-blue-600 hover:bg-blue-50'}`}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                        Suivre
                      </button>
                    </div>
                  </div>
                </div>

                {/* Post Content */}
                <div className="px-4 pb-2">
                  <p className={`text-sm leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                    {post.content}
                  </p>
                </div>

                {/* Social Counts */}
                <div className={`px-4 py-2 flex justify-between items-center text-[11px] ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  <div className="flex items-center gap-1">
                    <span className="w-4 h-4 rounded-full bg-[var(--accent)] flex items-center justify-center text-white"><svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 24 24"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg></span>
                    <span>{post.likesCount}</span>
                  </div>
                  <div className="flex gap-3 hover:underline cursor-pointer">
                    <span>{post.commentsCount} commentaires</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className={`px-2 py-1 border-t flex justify-between items-center ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                  <button className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold transition-colors ${isDark ? 'text-gray-400 hover:bg-white/5' : 'text-gray-600 hover:bg-gray-100'}`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" /></svg>
                    Recommander
                  </button>
                  <button className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold transition-colors ${isDark ? 'text-gray-400 hover:bg-white/5' : 'text-gray-600 hover:bg-gray-100'}`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                    Commenter
                  </button>
                  <button className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold transition-colors ${isDark ? 'text-gray-400 hover:bg-white/5' : 'text-gray-600 hover:bg-gray-100'}`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                    Partager
                  </button>
                </div>
              </article>
            ))}
          </div>
        </main>

        {/* ========================================= */}
        {/* COLONNE DROITE : Widgets (Actualités & Suggestions) */}
        {/* ========================================= */}
        <aside className="hidden xl:block w-80 shrink-0 flex flex-col gap-4">
          
          {/* Widget 1: Trending News */}
          <div className={`p-4 rounded-2xl border sticky top-8 ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
            <h3 className="font-bold font-syne mb-4 flex items-center justify-between">
              Actualités du Hub 
              <svg className="w-4 h-4 text-[var(--accent)]" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
            </h3>
            <ul className="flex flex-col gap-3">
              <li className="cursor-pointer group">
                <p className="text-sm font-bold group-hover:text-[var(--accent)] group-hover:underline line-clamp-2">Lancement de la nouvelle plateforme de l'université.</p>
                <p className={`text-[10px] mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Il y a 1 jour • 420 lecteurs</p>
              </li>
              <li className="cursor-pointer group">
                <p className="text-sm font-bold group-hover:text-[var(--accent)] group-hover:underline line-clamp-2">Les langages de programmation les plus demandés en 2026.</p>
                <p className={`text-[10px] mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Il y a 3 heures • 185 lecteurs</p>
              </li>
              <li className="cursor-pointer group">
                <p className="text-sm font-bold group-hover:text-[var(--accent)] group-hover:underline line-clamp-2">Comment tarifer son premier projet freelance ?</p>
                <p className={`text-[10px] mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Top Actualité • 65 réponses</p>
              </li>
            </ul>
            <button className={`text-xs font-bold mt-4 flex items-center gap-1 hover:underline ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Voir plus <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
          </div>

          {/* Widget 2: Suggestions */}
          <div className={`p-4 rounded-2xl border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
            <h3 className="font-bold font-syne mb-4">Talents à suivre</h3>
            <div className="flex flex-col gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden shrink-0">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=Pro${i}`} className="w-full h-full" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">Étudiant Expert {i}</h4>
                    <p className={`text-xs mb-1 line-clamp-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Développeur Full-Stack React & Node.js</p>
                    <button className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${isDark ? 'border-gray-600 text-gray-300 hover:border-white hover:bg-white/5' : 'border-gray-400 text-gray-700 hover:bg-gray-50 hover:border-gray-600'}`}>
                      + Suivre
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
        </aside>

      </div>
    </div>
  )
}