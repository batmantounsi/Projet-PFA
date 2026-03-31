import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function CommentSection({ postId, user, isDark }) {
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState(null) // Stocke l'ID et le nom de la personne à qui on répond
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Lazy Loading: S'exécute uniquement quand le composant est affiché
  useEffect(() => {
    fetchComments()
    // Listen ONLY for comments belonging to this specific post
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
      setComments([...comments, data]) // Mise à jour Optimiste locale
      setText('')
      setReplyTo(null)
    }
    setIsSubmitting(false)
  }

  // Séparation des commentaires principaux et des réponses
  const rootComments = comments.filter(c => !c.parent_id)
  const getReplies = (parentId) => comments.filter(c => c.parent_id === parentId)

  // Composant Récursif pour l'affichage imbriqué
  const CommentNode = ({ comment, depth = 0 }) => (
    <div className={`mt-4 ${depth > 0 ? `ml-4 sm:ml-8 border-l-2 pl-4 ${isDark ? 'border-gray-800' : 'border-gray-200'}` : ''}`}>
      <div className="flex items-start gap-3">
         <div className={`w-8 h-8 mt-1 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-xs shadow-inner ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
            {comment.profiles?.full_name?.charAt(0).toUpperCase() || 'E'}
         </div>
         <div className="flex-1">
           <div className={`p-3.5 rounded-2xl inline-block max-w-full ${isDark ? 'bg-[#07090F] border border-gray-800' : 'bg-gray-50 border border-gray-100'}`}>
             <p className="font-bold text-sm mb-1">{comment.profiles?.full_name}</p>
             <p className={`text-[14px] leading-relaxed whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{comment.content}</p>
           </div>
           <div className="flex gap-4 mt-1.5 ml-2">
             <button onClick={() => setReplyTo({id: comment.id, name: comment.profiles?.full_name})} className="text-[13px] font-bold opacity-50 hover:opacity-100 hover:text-purple-500 transition">
               Répondre
             </button>
             <span className="text-[12px] font-medium opacity-40 mt-0.5">
               {new Date(comment.created_at).toLocaleDateString('fr-FR')}
             </span>
           </div>
         </div>
      </div>
      {/* Appel récursif pour afficher les enfants de ce commentaire */}
      {getReplies(comment.id).map(reply => <CommentNode key={reply.id} comment={reply} depth={depth + 1} />)}
    </div>
  )

  return (
    <div className="mt-4 pt-5 border-t border-gray-200 dark:border-gray-800 animate-fade-in">
      
      {/* Zone de saisie */}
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

      {/* Liste des commentaires */}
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