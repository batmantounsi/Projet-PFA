import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useNavigate } from 'react-router-dom' 
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'

// Reusable time formatting function (same as Feed)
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

export default function Profile() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  
  const [postCount, setPostCount] = useState(0)
  
  // Activity Feed States
  const [activeTab, setActiveTab] = useState('posts') // 'posts' or 'comments'
  const [userPosts, setUserPosts] = useState([])
  const [userComments, setUserComments] = useState([])
  const [loadingActivity, setLoadingActivity] = useState(true)

  const isDark = theme === 'dark'

  useEffect(() => {
    if (!user) return;

    const fetchProfileData = async () => {
      setLoadingActivity(true);

      // 1. Fetch Post Count
      const { count, error: countError } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('author_id', user.id)
      if (!countError && count !== null) setPostCount(count);

      // 2. Fetch User's Posts (with their votes)
      const { data: postsData } = await supabase
        .from('posts')
        .select('*, votes(vote_type)')
        .eq('author_id', user.id)
        .order('created_at', { ascending: false });
      if (postsData) setUserPosts(postsData);

      // 3. Fetch User's Comments (and the post title they replied to)
      const { data: commentsData } = await supabase
        .from('comments')
        .select('*, posts(title)')
        .eq('author_id', user.id)
        .order('created_at', { ascending: false });
      if (commentsData) setUserComments(commentsData);

      setLoadingActivity(false);
    }
    
    fetchProfileData()
  }, [user])

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full animate-smooth-appear">
        {/* Cover Photo */}
        <div className="w-full h-48 sm:h-56 rounded-3xl overflow-hidden relative shadow-lg">
          <div className={`absolute inset-0 ${isDark ? 'bg-gradient-to-r from-blue-900 via-purple-900 to-[#07090F]' : 'bg-gradient-to-r from-blue-200 via-indigo-200 to-purple-200'}`}>
            <div className="absolute -top-20 -left-20 w-64 h-64 bg-white/20 rounded-full blur-3xl"></div>
          </div>
        </div>

        {/* Profile Info */}
        <div className="px-4 sm:px-8 relative">
          <div className="relative -mt-16 sm:-mt-20 flex justify-between items-end">
            <div className={`w-32 h-32 sm:w-40 sm:h-40 rounded-full border-8 flex items-center justify-center text-5xl font-bold shadow-xl ${isDark ? 'border-[#07090F] bg-gray-800 text-white' : 'border-[#FAFAFA] bg-white text-gray-800'}`}>
              {user?.user_metadata?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'E'}
            </div>
            
            <div className="hidden sm:flex gap-8 mb-4">
               <div className="text-center">
                 <span className="block text-3xl font-bold font-syne text-purple-500">{postCount}</span>
                 <span className="text-xs uppercase tracking-wider opacity-60 font-semibold">Posts Publiés</span>
               </div>
            </div>
          </div>

          <div className="mt-6 mb-10">
            <h2 className="text-3xl font-bold font-syne mb-1">{user?.user_metadata?.full_name || 'Étudiant'}</h2>
            <p className="opacity-60 text-sm mb-5 font-medium">{user?.email}</p>
            
            <div className="flex gap-3 flex-wrap">
              <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${isDark ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-purple-100 text-purple-700 border border-purple-200'}`}>🏷️ FSM Label</span>
              <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${isDark ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-blue-100 text-blue-700 border border-blue-200'}`}>🎓 {user?.user_metadata?.filiere || 'Filière'}</span>
              <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`}>📈 {user?.user_metadata?.niveau || 'Niveau'}</span>
            </div>
          </div>

          <hr className={`my-8 ${isDark ? 'border-gray-800/60' : 'border-gray-200'}`} />

          {/* ACTIVITY SECTION */}
          <div className="mb-12">
            
            {/* Tabs */}
            <div className="flex items-center gap-6 border-b mb-6 border-gray-200 dark:border-gray-800">
              <button 
                onClick={() => setActiveTab('posts')}
                className={`pb-3 text-lg font-bold transition-all ${activeTab === 'posts' ? 'border-b-2 border-purple-500 text-purple-500' : 'opacity-50 hover:opacity-100'}`}
              >
                Mes Posts ({userPosts.length})
              </button>
              <button 
                onClick={() => setActiveTab('comments')}
                className={`pb-3 text-lg font-bold transition-all ${activeTab === 'comments' ? 'border-b-2 border-purple-500 text-purple-500' : 'opacity-50 hover:opacity-100'}`}
              >
                Mes Commentaires ({userComments.length})
              </button>
            </div>

            {/* Content Area */}
            {loadingActivity ? (
              <div className="text-center py-10 opacity-40 font-medium animate-pulse">Chargement de l'activité...</div>
            ) : (
              <div className="flex flex-col gap-4">
                
                {/* --- POSTS TAB --- */}
                {activeTab === 'posts' && (
                  userPosts.length === 0 ? (
                    <div className="text-center py-10 opacity-40 font-medium">Tu n'as encore rien publié.</div>
                  ) : (
                    userPosts.map(post => {
                      const score = post.votes?.reduce((acc, vote) => acc + vote.vote_type, 0) || 0;
                      return (
                        <div key={post.id} className={`p-5 rounded-2xl border transition-all ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-100'}`}>
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-lg leading-tight">{post.title}</h3>
                            <span className="text-xs opacity-50 whitespace-nowrap ml-4">{timeAgo(post.created_at)}</span>
                          </div>
                          {post.content && <p className="text-sm opacity-70 line-clamp-2 mb-3">{post.content}</p>}
                          <div className="flex items-center gap-4 text-xs font-bold opacity-60">
                            <span className={score > 0 ? 'text-emerald-500 opacity-100' : score < 0 ? 'text-red-500 opacity-100' : ''}>
                              {score} Vote{Math.abs(score) !== 1 ? 's' : ''}
                            </span>
                            {post.file_url && <span>📎 PDF Joint</span>}
                          </div>
                        </div>
                      )
                    })
                  )
                )}

                {/* --- COMMENTS TAB --- */}
                {activeTab === 'comments' && (
                  userComments.length === 0 ? (
                    <div className="text-center py-10 opacity-40 font-medium">Tu n'as encore rien commenté.</div>
                  ) : (
                    userComments.map(comment => (
                       <div key={comment.id} className={`p-5 rounded-2xl border transition-all ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-100'}`}>
                          <p className="text-sm opacity-60 mb-2">
                            A commenté sur : <span className="font-bold opacity-100">"{comment.posts?.title || 'Post supprimé'}"</span>
                          </p>
                          <p className="text-[15px] font-medium leading-relaxed mb-3">{comment.content}</p>
                          <span className="text-xs opacity-50">{timeAgo(comment.created_at)}</span>
                       </div>
                    ))
                  )
                )}

              </div>
            )}
          </div>
          
        </div>
      </main>
    </div>
  )
}