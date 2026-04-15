import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
// NEW: Imported useAuth so we can update XP on comment creation
import { useAuth } from '../context/AuthContext'

export default function CommentSection({ postId, user, isDark }) {
  // Destructured setProfile from AuthContext to award XP locally
  const { setProfile } = useAuth()
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetchComments()
    const subscription = supabase
      .channel(`comments_channel_${postId}`)
      .on(
        'postgres_changes', 
        { event: '*', schema: 'public', table: 'comments', filter: `post_id=eq.${postId}` }, 
        () => {
          fetchComments()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [postId])

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from('comments')
      .select(`*, profiles:author_id(full_name, avatar_url)`)
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
    
    if (!error) setComments(data || [])
    setLoading(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    setIsSubmitting(true)
    
    const { data, error } = await supabase.from('comments').insert([{
      post_id: postId,
      author_id: user.id,
      content: text,
      parent_id: replyTo ? replyTo.id : null
    }]).select('*, profiles:author_id(full_name, avatar_url)').single()

    if (!error && data) {
      // NEW: Award 5 XP for commenting
      await supabase.rpc('increment_xp', { user_id: user.id, amount: 5 })
      setProfile(prev => ({ ...prev, xp: (prev?.xp || 0) + 5 }))

      setComments([...comments, data]) // Optimistic UI update
      setText('')
      setReplyTo(null)
    }
    setIsSubmitting(false)
  }

  // --- Handle Comment Deletion ---
  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Supprimer ce commentaire ?")) return;
    
    // Optimistic UI update
    setComments(currentComments => currentComments.filter(c => c.id !== commentId));
    
    const { error } = await supabase.from('comments').delete().eq('id', commentId);
    if (error) {
      alert("Erreur lors de la suppression.");
      fetchComments(); // Revert if failed
    }
  }

  const rootComments = comments.filter(c => !c.parent_id)
  const getReplies = (parentId) => comments.filter(c => c.parent_id === parentId)

  const CommentNode = ({ comment, depth = 0 }) => (
    <div className={`mt-4 ${depth > 0 ? `ml-4 sm:ml-8 border-l-2 pl-4 ${isDark ? 'border-gray-800' : 'border-gray-200'}` : ''}`}>
      <div className="flex items-start gap-3">
         <div className={`w-8 h-8 mt-1 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-xs shadow-inner overflow-hidden ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
            {comment.profiles?.avatar_url ? (
              <img src={comment.profiles.avatar_url} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              comment.profiles?.full_name?.charAt(0).toUpperCase() || 'E'
            )}
         </div>
         <div className="flex-1 w-full">
           <div className={`p-3.5 rounded-2xl inline-block max-w-full ${isDark ? 'bg-[#07090F] border border-gray-800' : 'bg-gray-50 border border-gray-100'}`}>
             <p className="font-bold text-sm mb-1">{comment.profiles?.full_name}</p>
             <p className={`text-[14px] leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{comment.content}</p>
           </div>
           
           <div className="flex gap-4 mt-1.5 ml-2 items-center">
             <button onClick={() => setReplyTo({id: comment.id, name: comment.profiles?.full_name})} className="text-[13px] font-bold opacity-50 hover:opacity-100 hover:text-purple-500 transition">
               Répondre
             </button>
             <span className="text-[12px] font-medium opacity-40 mt-0.5">
               {new Date(comment.created_at).toLocaleDateString('fr-FR')}
             </span>
             
             {comment.author_id === user.id && (
               <button 
                 onClick={() => handleDeleteComment(comment.id)} 
                 className="text-gray-400 hover:text-red-500 transition-colors ml-auto p-1"
                 title="Supprimer"
               >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
               </button>
             )}
           </div>
         </div>
      </div>
      {getReplies(comment.id).map(reply => <CommentNode key={reply.id} comment={reply} depth={depth + 1} />)}
    </div>
  )

  return (
    <div className="mt-4 pt-5 border-t border-gray-200 dark:border-gray-800 animate-fade-in">
      <form onSubmit={handleSubmit} className="mb-6">
        {replyTo && (
          <div className="flex items-center justify-between bg-purple-500/10 text-purple-500 text-sm px-4 py-2 rounded-t-xl font-medium">
            <span>En réponse à {replyTo.name}...</span>
            <button type="button" onClick={() => setReplyTo(null)} className="hover:text-red-500 transition">✕</button>
          </div>
        )}
        <div className="flex gap-3">
          <input 
            type="text" 
            placeholder={replyTo ? "Écris ta réponse..." : "Ajouter un commentaire..."}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`flex-1 p-3 px-5 rounded-full border focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition text-sm ${replyTo ? 'rounded-tl-none border-t-0' : ''} ${isDark ? 'bg-[#07090F] border-gray-800 text-white placeholder-gray-500' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'}`}
          />
          <button type="submit" disabled={isSubmitting || !text.trim()} className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white px-5 rounded-full font-bold transition-all">
            {isSubmitting ? '...' : 'Envoyer'}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="text-center py-4 opacity-40 text-sm font-medium">Chargement des commentaires...</div>
      ) : rootComments.length === 0 ? (
        <div className="text-center py-4 opacity-40 text-sm font-medium">Aucun commentaire pour l'instant.</div>
      ) : (
        <div className="flex flex-col gap-2">
          {rootComments.map(comment => <CommentNode key={comment.id} comment={comment} />)}
        </div>
      )}
    </div>
  )
}