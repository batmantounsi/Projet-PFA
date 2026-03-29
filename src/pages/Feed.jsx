import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'
import CommentSection from '../components/CommentSection'

const timeAgo = (dateString) => {
  const date = new Date(dateString);
  const seconds = Math.round((new Date() - date) / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);

  if (seconds < 60) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  if (hours < 24) return `Il y a ${hours}h`;
  if (days === 1) return "Hier";
  return date.toLocaleDateString('fr-FR');
}

export default function Feed() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [file, setFile] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isComposing, setIsComposing] = useState(false)
  const fileInputRef = useRef(null)
  
  const [expandedPosts, setExpandedPosts] = useState({})
  const [sortBy, setSortBy] = useState('recent') 
  
  const toggleComments = (postId) => {
    setExpandedPosts(prev => ({ ...prev, [postId]: !prev[postId] }))
  }

  useEffect(() => {
    fetchPosts()
  }, [])

  const fetchPosts = async () => {
    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        profiles:author_id (full_name, filiere, avatar_url),
        votes (user_id, vote_type)
      `)
      .order('created_at', { ascending: false })

    if (error) console.error("Erreur :", error)
    else setPosts(data || [])
    
    setTimeout(() => setLoading(false), 300)
  }

  const handleCreatePost = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setIsSubmitting(true)
    let fileUrl = null

    if (file) {
      const fileExt = file.name.split('.').pop()
      const fileName = `${Math.random()}.${fileExt}`
      const filePath = `${user.id}/${fileName}`

      const { error: uploadError } = await supabase.storage.from('post_files').upload(filePath, file)
      if (uploadError) { alert("Erreur lors de l'upload."); setIsSubmitting(false); return }
      
      const { data: publicUrlData } = supabase.storage.from('post_files').getPublicUrl(filePath)
      fileUrl = publicUrlData.publicUrl
    }

    const { error } = await supabase.from('posts').insert([{ author_id: user.id, title, content, file_url: fileUrl }])

    if (!error) {
      setTitle(''); setContent(''); setFile(null); setIsComposing(false);
      if (fileInputRef.current) fileInputRef.current.value = ''
      setLoading(true) 
      fetchPosts()
    }
    setIsSubmitting(false)
  }

  const handleVote = async (postId, currentVote, voteValue) => {
    setPosts(currentPosts =>
      currentPosts.map(post => {
        if (post.id !== postId) return post;
        let newVotes = [...(post.votes || [])];
        const existingVoteIndex = newVotes.findIndex(v => v.user_id === user.id);

        if (currentVote === voteValue) {
          if (existingVoteIndex > -1) newVotes.splice(existingVoteIndex, 1);
        } else if (currentVote !== 0) {
          if (existingVoteIndex > -1) newVotes[existingVoteIndex].vote_type = voteValue;
        } else {
          newVotes.push({ user_id: user.id, vote_type: voteValue });
        }
        return { ...post, votes: newVotes };
      })
    );

    if (currentVote === voteValue) {
      await supabase.from('votes').delete().match({ post_id: postId, user_id: user.id });
    } else if (currentVote !== 0) {
      await supabase.from('votes').update({ vote_type: voteValue }).match({ post_id: postId, user_id: user.id });
    } else {
      await supabase.from('votes').insert({ post_id: postId, user_id: user.id, vote_type: voteValue });
    }
  }

  const sortedPosts = [...posts].sort((a, b) => {
    if (sortBy === 'popular') {
      const scoreA = a.votes?.reduce((acc, v) => acc + v.vote_type, 0) || 0;
      const scoreB = b.votes?.reduce((acc, v) => acc + v.vote_type, 0) || 0;
      if (scoreB === scoreA) return new Date(b.created_at) - new Date(a.created_at);
      return scoreB - scoreA;
    }
    return new Date(b.created_at) - new Date(a.created_at);
  });

  // --- PREMIUM SKELETON WITH SHIMMER ---
  const PostSkeleton = () => (
    <div className={`relative overflow-hidden p-6 sm:p-8 rounded-3xl border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
      {/* The Shimmer Overlay */}
      <div className={`absolute inset-0 z-10 animate-shimmer ${isDark ? 'bg-gradient-to-r from-transparent via-white/[0.03] to-transparent' : 'bg-gradient-to-r from-transparent via-black/[0.03] to-transparent'}`}></div>
      
      <div className="flex items-center gap-3 mb-5 relative z-0">
        <div className={`w-11 h-11 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
        <div className="flex flex-col gap-2">
          <div className={`h-3 w-32 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
          <div className={`h-2 w-20 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
        </div>
      </div>
      <div className={`h-5 w-2/3 rounded-full mb-4 relative z-0 ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
      <div className={`h-3 w-full rounded-full mb-2 relative z-0 ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
      <div className={`h-3 w-4/5 rounded-full mb-6 relative z-0 ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
      <div className="flex gap-4 relative z-0">
        <div className={`h-8 w-20 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
        <div className={`h-8 w-28 rounded-full ${isDark ? 'bg-gray-800/50' : 'bg-gray-200/50'}`}></div>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10 w-full flex flex-col gap-8 animate-smooth-appear">
        
        {/* Compose Box */}
        <div className={`rounded-3xl border transition-all duration-300 overflow-hidden ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
          <form onSubmit={handleCreatePost} className="flex flex-col">
            <input 
              type="text" placeholder="Partage une question, un cours, une idée..." value={title}
              onFocus={() => setIsComposing(true)} onChange={(e) => setTitle(e.target.value)}
              className={`w-full p-6 text-lg font-medium focus:outline-none bg-transparent transition-colors ${isDark ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'}`}
            />
            <div className={`transition-all duration-300 ease-in-out px-6 ${isComposing || title ? 'max-h-[500px] opacity-100 pb-6' : 'max-h-0 opacity-0 overflow-hidden'}`}>
              <textarea 
                placeholder="Ajoute du contexte ou des détails..." value={content} onChange={(e) => setContent(e.target.value)} rows={3}
                className={`w-full p-4 rounded-2xl border focus:outline-none focus:ring-1 focus:ring-purple-500/50 transition resize-none text-sm mb-4 ${isDark ? 'bg-[#07090F] border-gray-800 text-gray-300 placeholder-gray-600' : 'bg-gray-50 border-gray-200 text-gray-700 placeholder-gray-400'}`}
              />
              <div className="flex justify-between items-center flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <input type="file" accept=".pdf" onChange={(e) => setFile(e.target.files[0])} ref={fileInputRef} className="hidden" id="file-upload" />
                  <label htmlFor="file-upload" className={`cursor-pointer px-4 py-2.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${isDark ? 'bg-purple-500/10 text-purple-400 hover:bg-purple-500/20' : 'bg-purple-50 text-purple-600 hover:bg-purple-100'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                    {file ? file.name : 'Joindre un PDF'}
                  </label>
                  {file && <button type="button" onClick={() => setFile(null)} className="text-gray-400 hover:text-red-500 p-2 rounded-full transition">✕</button>}
                </div>
                <div className="flex items-center gap-3">
                  {isComposing && !title && <button type="button" onClick={() => setIsComposing(false)} className="text-sm font-medium opacity-50 hover:opacity-100 transition">Annuler</button>}
                  <button type="submit" disabled={isSubmitting || !title.trim()} className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white px-6 py-2.5 rounded-full font-bold transition-all shadow-md shadow-purple-500/20">
                    {isSubmitting ? 'Publication...' : 'Publier'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* --- PREMIUM SORT CONTROLS --- */}
        <div className="flex items-center gap-2 px-2 -mb-2">
          <button onClick={() => setSortBy('recent')} className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all ${sortBy === 'recent' ? (isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700') : 'opacity-50 hover:opacity-100'}`}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Récent
          </button>
          <button onClick={() => setSortBy('popular')} className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all ${sortBy === 'popular' ? (isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700') : 'opacity-50 hover:opacity-100'}`}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
            Populaire
          </button>
        </div>

        {/* Post List */}
        <div className="flex flex-col gap-6">
          {loading ? (
            <>
              <PostSkeleton />
              <PostSkeleton />
              <PostSkeleton />
            </>
          ) : sortedPosts.length === 0 ? (
            <div className="text-center py-20 opacity-40 font-medium">Le feed est vide. Lance la première discussion !</div>
          ) : (
            sortedPosts.map(post => {
              const score = post.votes?.reduce((acc, vote) => acc + vote.vote_type, 0) || 0;
              const userVote = post.votes?.find(v => v.user_id === user?.id)?.vote_type || 0;
              const isExpanded = expandedPosts[post.id];

              return (
                <article key={post.id} className={`p-6 sm:p-8 rounded-3xl border transition-all duration-300 hover:shadow-lg ${isDark ? 'bg-[#11131A] border-gray-800/60 hover:border-gray-700' : 'bg-white border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] hover:border-gray-200'}`}>
                  
                  <div className="flex justify-between items-start mb-5">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-lg shadow-inner ${isDark ? 'bg-gradient-to-br from-purple-500/20 to-blue-500/20 text-purple-300 border border-white/5' : 'bg-gradient-to-br from-purple-100 to-blue-50 text-purple-700 border border-black/5'}`}>
                        {post.profiles?.full_name?.charAt(0).toUpperCase() || 'E'}
                      </div>
                      <div>
                        <p className="font-bold text-[15px]">{post.profiles?.full_name || 'Utilisateur inconnu'}</p>
                        <p className="text-xs font-medium opacity-50">{post.profiles?.filiere || 'Filière non précisée'}</p>
                      </div>
                    </div>
                    <span className="text-xs font-medium opacity-40">{timeAgo(post.created_at)}</span>
                  </div>

                  <h3 className="text-xl font-bold font-syne mb-3 leading-tight">{post.title}</h3>
                  {post.content && <p className={`text-[15px] leading-relaxed mb-5 whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{post.content}</p>}

                  {post.file_url && (
                    <a href={post.file_url} target="_blank" rel="noopener noreferrer" className={`mb-5 p-4 rounded-2xl border flex items-center gap-4 transition-all group ${isDark ? 'bg-[#07090F] border-gray-800 hover:border-purple-500/30' : 'bg-gray-50 border-gray-200 hover:border-purple-200 hover:bg-purple-50/50'}`}>
                      <div className={`p-3 rounded-xl ${isDark ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-100 text-purple-600'}`}>
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      </div>
                      <div>
                        <p className="text-sm font-bold group-hover:text-purple-500 transition-colors">Document PDF joint</p>
                        <p className="text-xs opacity-50 mt-0.5">Cliquer pour ouvrir et télécharger</p>
                      </div>
                    </a>
                  )}

                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-6">
                      <div className={`flex items-center rounded-full border ${isDark ? 'bg-[#07090F] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                        <button onClick={() => handleVote(post.id, userVote, 1)} className={`p-2 px-3 transition-colors rounded-l-full ${userVote === 1 ? 'text-emerald-500 bg-emerald-500/10' : 'hover:text-emerald-500 hover:bg-emerald-500/5'}`}>
                          <svg className="w-5 h-5" fill={userVote === 1 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7"></path></svg>
                        </button>
                        <span className={`font-bold text-sm px-1 min-w-[24px] text-center ${userVote === 1 ? 'text-emerald-500' : userVote === -1 ? 'text-red-500' : ''}`}>
                          {score}
                        </span>
                        <button onClick={() => handleVote(post.id, userVote, -1)} className={`p-2 px-3 transition-colors rounded-r-full ${userVote === -1 ? 'text-red-500 bg-red-500/10' : 'hover:text-red-500 hover:bg-red-500/5'}`}>
                          <svg className="w-5 h-5" fill={userVote === -1 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"></path></svg>
                        </button>
                      </div>
                      
                      <button onClick={() => toggleComments(post.id)} className={`flex items-center gap-2 transition-all text-sm font-semibold ${isExpanded ? 'opacity-100 text-purple-500' : 'opacity-60 hover:opacity-100 hover:text-blue-500'}`}>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                          Commenter
                      </button>
                    </div>

                    <div className={`transition-all duration-300 ${isExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                         <button onClick={() => toggleComments(post.id)} className="text-xs font-bold text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">Masquer</button>
                    </div>
                  </div>

                  <div className={`grid transition-all duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className="overflow-hidden">
                       {isExpanded && <CommentSection postId={post.id} user={user} isDark={isDark} />}
                    </div>
                  </div>

                </article>
              )
            })
          )}
        </div>
      </main>
    </div>
  )
}