import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import CommentSection from './CommentSection'

const VerifiedBadge = ({ className = "w-4 h-4 inline-block ml-1 text-[var(--accent)]" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
)

const timeAgo = (dateString) => {
  const date = new Date(dateString)
  const seconds = Math.round((new Date() - date) / 1000)
  const minutes = Math.round(seconds / 60)
  const hours = Math.round(minutes / 60)
  const days = Math.round(hours / 24)
  if (seconds < 60) return "À l'instant"
  if (minutes < 60) return `${minutes} min`
  if (hours < 24) return `${hours} h`
  if (days === 1) return "Hier"
  return date.toLocaleDateString('fr-FR')
}

const isImage = (url) => url && url.match(/\.(jpeg|jpg|gif|png|webp)(\?.*)?$/i) != null

export default function PostCard({ post, user, isDark, onVote, onRepost, onDelete, isRepostContext, reposterName }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const score = post.votes?.reduce((acc, vote) => acc + vote.vote_type, 0) || 0
  const userVote = post.votes?.find(v => v.user_id === user?.id)?.vote_type || 0
  const commentCount = post.comments?.length || 0

  return (
    <div className="flex flex-col gap-2 relative">
      {/* INDICATEUR DE REPOST */}
      {isRepostContext && (
        <div className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-gray-400 ml-4 mt-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 14l2 2 4-4" /></svg>
          {reposterName} a republié
        </div>
      )}

      <article className={`rounded-[1.5rem] border transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_rgb(0,0,0,0.12)] group ${isDark ? 'bg-[#11131A] border-gray-800/60 hover:border-gray-700' : 'bg-white border-gray-200 shadow-sm hover:border-[var(--accent)]/30'}`}>
        
        {/* HEADER */}
        <div className="p-5 flex items-start gap-4 relative">
          <Link to={`/profile/@${post.profiles?.username}`} className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center font-bold text-lg border border-transparent hover:border-[var(--accent)] transition-all duration-300 hover:scale-105">
            {post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} className="w-full h-full object-cover" alt="" /> : post.profiles?.full_name?.charAt(0).toUpperCase()}
          </Link>
          <div className="flex-1 pr-10">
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

          <div className="absolute top-5 right-5" ref={dropdownRef}>
            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowDropdown(!showDropdown); }} className={`p-1 rounded-full transition-colors active:scale-95 ${showDropdown ? 'text-[var(--accent)]' : 'text-gray-400 hover:text-[var(--accent)]'}`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
            </button>
            {showDropdown && (
              <div className={`absolute right-0 mt-2 w-48 rounded-xl shadow-xl border z-50 overflow-hidden animate-modal-pop ${isDark ? 'bg-[#1a1d2d] border-gray-800' : 'bg-white border-gray-100'}`} onClick={(e) => e.stopPropagation()}>
                {post.author_id === user?.id ? (
                  <button onClick={() => { onDelete(post.id); setShowDropdown(false); }} className={`w-full text-left px-4 py-3 text-sm font-bold text-red-500 transition-colors flex items-center gap-2 ${isDark ? 'hover:bg-red-500/10' : 'hover:bg-red-50'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg> Supprimer
                  </button>
                ) : (
                  <div className="p-3 text-xs opacity-50 text-center">Aucune action disponible</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* CONTENU */}
        <div className="px-5 pb-4">
          <h3 className="text-xl font-bold font-syne mb-2 leading-tight">{post.title}</h3>
          {post.content && <p className={`text-[15px] leading-relaxed whitespace-pre-wrap transition-colors ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{post.content}</p>}
          
          {post.file_url && (
            isImage(post.file_url) ? (
              <div className={`mt-4 rounded-2xl overflow-hidden border flex justify-center items-center ${isDark ? 'border-gray-800 bg-black/30' : 'border-gray-200 bg-gray-50'}`}>
                <img src={post.file_url} alt="Contenu" className="max-w-full max-h-[400px] object-contain rounded-2xl" loading="lazy" />
              </div>
            ) : (
              <a href={post.file_url} target="_blank" rel="noopener noreferrer" className={`mt-4 p-3 rounded-xl border flex items-center gap-3 transition-all group w-fit ${isDark ? 'bg-[#07090F] border-gray-800 hover:border-[var(--accent)]/30' : 'bg-gray-50 border-gray-200 hover:border-[var(--accent)]/40 hover:bg-[var(--accent-dim)]/30'}`}>
                <div className="p-2 rounded-lg bg-[var(--accent-dim)] text-[var(--accent)] group-hover:scale-105 transition-transform">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                </div>
                <div>
                  <p className="text-sm font-bold group-hover:text-[var(--accent)] transition-colors">Pièce jointe (PDF)</p>
                  <p className="text-xs opacity-50 mt-0.5">Cliquez pour voir ou télécharger</p>
                </div>
              </a>
            )
          )}
        </div>

        {/* ACTIONS */}
        <div className={`px-2 py-1.5 border-t flex justify-between items-center transition-colors ${isDark ? 'border-gray-800/60' : 'border-gray-100'}`}>
          <div className="flex flex-1 items-center justify-center gap-4 py-2 border-r border-gray-200 dark:border-gray-800/50">
            <button onClick={() => onVote(post.id, userVote, 1)} className={`p-2 transition-colors rounded-full active:scale-90 ${userVote === 1 ? 'text-emerald-500 bg-emerald-500/10' : isDark ? 'text-gray-400 hover:bg-white/5 hover:text-emerald-400' : 'text-gray-600 hover:bg-gray-100 hover:text-emerald-500'}`}>
              <svg className="w-5 h-5" fill={userVote === 1 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7"></path></svg>
            </button>
            <span className={`font-bold text-sm min-w-[20px] text-center ${userVote === 1 ? 'text-emerald-500' : userVote === -1 ? 'text-red-500' : ''}`}>
              {score}
            </span>
            <button onClick={() => onVote(post.id, userVote, -1)} className={`p-2 transition-colors rounded-full active:scale-90 ${userVote === -1 ? 'text-red-500 bg-red-500/10' : isDark ? 'text-gray-400 hover:bg-white/5 hover:text-red-400' : 'text-gray-600 hover:bg-gray-100 hover:text-red-500'}`}>
              <svg className="w-5 h-5" fill={userVote === -1 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"></path></svg>
            </button>
          </div>

          <button onClick={() => setIsExpanded(!isExpanded)} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all hover:scale-[1.02] active:scale-95 ${isExpanded ? 'text-[var(--accent)] bg-[var(--accent-dim)]' : isDark ? 'text-gray-400 hover:bg-white/5 hover:text-gray-200' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            <span className="hidden sm:inline">Commenter</span> {commentCount > 0 && <span>({commentCount})</span>}
          </button>

          <button onClick={() => onRepost(post.id)} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all hover:scale-[1.02] active:scale-95 ${post.isReposted ? 'text-emerald-500 bg-emerald-500/10' : isDark ? 'text-gray-400 hover:bg-white/5 hover:text-gray-200' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              {post.isReposted && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 14l2 2 4-4" />}
            </svg>
            <span className="hidden sm:inline">Republier</span> {post.repostCount > 0 && <span>({post.repostCount})</span>}
          </button>
        </div>

        <div className={`px-5 grid transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${isExpanded ? 'grid-rows-[1fr] opacity-100 pb-5 pt-2' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden">
            {isExpanded && <CommentSection postId={post.id} user={user} isDark={isDark} tableName="comments" />}
          </div>
        </div>

      </article>
    </div>
  )
}