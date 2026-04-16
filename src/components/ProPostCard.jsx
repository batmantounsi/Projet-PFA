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

export default function ProPostCard({ post, user, isDark, onVote, onRepost, onDelete, isRepostContext, reposterName }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef(null)

  // FIX: Robust click-outside detection for the dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const score = post.pro_votes?.reduce((acc, vote) => acc + vote.vote_type, 0) || 0
  const userVote = post.pro_votes?.find(v => v.user_id === user?.id)?.vote_type || 0
  const commentCount = post.pro_comments?.length || 0

  return (
    <div className="flex flex-col gap-2 relative">
      {isRepostContext && (
        <div className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-gray-400 ml-4 mt-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 14l2 2 4-4" /></svg>
          {reposterName} a republié
        </div>
      )}

      <article className={`rounded-[1.5rem] border transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_rgb(0,0,0,0.12)] group ${isDark ? 'bg-[#11131A] border-gray-800/60 hover:border-gray-700' : 'bg-white border-gray-200 shadow-sm hover:border-[var(--accent)]/30'}`}>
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

        <div className="px-5 pb-4">
          <p className={`text-[15px] leading-relaxed whitespace-pre-wrap transition-colors ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{post.content}</p>
        </div>

        <div className={`px-2 py-1.5 border-t flex justify-between items-center transition-colors ${isDark ? 'border-gray-800/60' : 'border-gray-100'}`}>
          <button onClick={() => onVote(post.id, userVote, 1)} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all hover:scale-[1.02] active:scale-95 ${userVote === 1 ? 'text-[var(--accent)] bg-[var(--accent-dim)]' : isDark ? 'text-gray-400 hover:bg-white/5 hover:text-gray-200' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
            <svg className="w-5 h-5" fill={userVote === 1 ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" /></svg>
            <span className="hidden sm:inline">J'aime</span> {score > 0 && <span>({score})</span>}
          </button>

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
            {isExpanded && <CommentSection postId={post.id} user={user} isDark={isDark} tableName="pro_comments" />}
          </div>
        </div>

      </article>
    </div>
  )
}