import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import CommentSection from '../components/CommentSection'
import SuggestedUsers from '../components/SuggestedUsers'

// Premium Verification Badge SVG
const VerifiedBadge = ({ className = "w-4 h-4 inline-block ml-1 text-[var(--accent)]" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
  </svg>
)
//--------------------------------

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

const isImage = (url) => {
  if (!url) return false;
  return url.match(/\.(jpeg|jpg|gif|png|webp)(\?.*)?$/i) != null;
}

export default function Feed() {
  // NEW: Added setProfile to update XP instantly
  const { user, setProfile } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState('recent') 
  
  const [posts, setPosts] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [file, setFile] = useState(null)
  const [isSubmittingPost, setIsSubmittingPost] = useState(false)
  const [isComposingPost, setIsComposingPost] = useState(false)
  const fileInputRef = useRef(null)
  const [expandedPosts, setExpandedPosts] = useState({})

  const [activeDropdown, setActiveDropdown] = useState(null)

  const [reports, setReports] = useState([])
  const [reportType, setReportType] = useState('Hardware Failure')
  const [reportTitle, setReportTitle] = useState('')
  const [reportDescription, setReportDescription] = useState('')
  const [isSubmittingReport, setIsSubmittingReport] = useState(false)
  const [isComposingReport, setIsComposingReport] = useState(false)

  const toggleComments = (postId) => {
    setExpandedPosts(prev => ({ ...prev, [postId]: !prev[postId] }))
  }

  useEffect(() => {
    fetchPosts()
    fetchReports()

    const closeDropdown = () => setActiveDropdown(null)
    document.addEventListener('click', closeDropdown)

    const subscription = supabase
      .channel('global_feed_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => { fetchReports() })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'report_votes' }, () => { fetchReports() })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => { fetchPosts() })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, () => { fetchPosts() })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, () => { fetchPosts() })
      .subscribe()

    return () => {
      document.removeEventListener('click', closeDropdown)
      supabase.removeChannel(subscription)
    }
  }, [])

  const fetchPosts = async () => {
    const { data, error } = await supabase
      .from('posts')
      .select(`*, profiles:author_id (full_name, username, filiere, avatar_url, is_verified), votes (user_id, vote_type), comments (id)`)
      .order('created_at', { ascending: false })
    if (!error) setPosts(data || [])
    setTimeout(() => setLoading(false), 300)
  }

  const fetchReports = async () => {
    const { data, error } = await supabase
      .from('reports')
      .select(`*, profiles:author_id (full_name, username, avatar_url, is_verified), report_votes (user_id, vote_type)`)
      .order('created_at', { ascending: false })
    if (!error) setReports(data || [])
  }

  const handleCreatePost = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setIsSubmittingPost(true)
    let fileUrl = null

    if (file) {
      const fileExt = file.name.split('.').pop().toLowerCase()
      const fileName = `${Math.random()}.${fileExt}`
      const filePath = `${user.id}/${fileName}`
      const { error: uploadError } = await supabase.storage.from('post_files').upload(filePath, file)
      if (uploadError) { alert("Erreur d'upload."); setIsSubmittingPost(false); return }
      const { data: publicUrlData } = supabase.storage.from('post_files').getPublicUrl(filePath)
      fileUrl = publicUrlData.publicUrl
    }

    const { error } = await supabase.from('posts').insert([{ author_id: user.id, title, content, file_url: fileUrl }])
    if (!error) {
      // NEW: Award 15 XP for posting
      await supabase.rpc('increment_xp', { user_id: user.id, amount: 15 })
      setProfile(prev => ({ ...prev, xp: (prev?.xp || 0) + 15 }))

      setTitle(''); setContent(''); setFile(null); setIsComposingPost(false);
      if (fileInputRef.current) fileInputRef.current.value = ''
      setLoading(true); fetchPosts();
    }
    setIsSubmittingPost(false)
  }

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Es-tu sûr de vouloir supprimer ce post ?")) return;
    setPosts(currentPosts => currentPosts.filter(p => p.id !== postId));
    
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (error) {
      alert("Erreur lors de la suppression du post.");
      fetchPosts(); 
    }
  }

  const handleVote = async (postId, currentVote, voteValue) => {
    setPosts(currentPosts => currentPosts.map(post => {
      if (post.id !== postId) return post;
      let newVotes = [...(post.votes || [])];
      const existingVoteIndex = newVotes.findIndex(v => v.user_id === user.id);
      if (currentVote === voteValue) { if (existingVoteIndex > -1) newVotes.splice(existingVoteIndex, 1); } 
      else if (currentVote !== 0) { if (existingVoteIndex > -1) newVotes[existingVoteIndex].vote_type = voteValue; } 
      else { newVotes.push({ user_id: user.id, vote_type: voteValue }); }
      return { ...post, votes: newVotes };
    }));

    if (currentVote === voteValue) await supabase.from('votes').delete().match({ post_id: postId, user_id: user.id });
    else if (currentVote !== 0) await supabase.from('votes').update({ vote_type: voteValue }).match({ post_id: postId, user_id: user.id });
    else await supabase.from('votes').insert({ post_id: postId, user_id: user.id, vote_type: voteValue });
  }

  const handleCreateReport = async (e) => {
    e.preventDefault()
    if (!reportTitle.trim() || !reportDescription.trim()) return
    setIsSubmittingReport(true)
    const { error } = await supabase.from('reports').insert([{
      author_id: user.id, 
      type: reportType, 
      title: reportTitle, 
      description: reportDescription
    }])
    if (!error) {
      // NEW: Award 15 XP for creating a report
      await supabase.rpc('increment_xp', { user_id: user.id, amount: 15 })
      setProfile(prev => ({ ...prev, xp: (prev?.xp || 0) + 15 }))

      setReportTitle(''); 
      setReportDescription(''); 
      setReportType('Hardware Failure'); 
      setIsComposingReport(false);
    }
    setIsSubmittingReport(false)
  }

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm("Es-tu sûr de vouloir supprimer ce signalement ?")) return;
    setReports(currentReports => currentReports.filter(r => r.id !== reportId));
    
    const { error } = await supabase.from('reports').delete().eq('id', reportId);
    if (error) {
      alert("Erreur lors de la suppression.");
      fetchReports(); 
    }
  }

  const handleReportVote = async (reportId, currentVote, voteValue) => {
    setReports(currentReports => currentReports.map(report => {
      if (report.id !== reportId) return report;
      let newVotes = [...(report.report_votes || [])];
      const existingVoteIndex = newVotes.findIndex(v => v.user_id === user.id);
      
      if (currentVote === voteValue) {
        if (existingVoteIndex > -1) newVotes.splice(existingVoteIndex, 1);
      } else if (currentVote !== null) {
        if (existingVoteIndex > -1) newVotes[existingVoteIndex].vote_type = voteValue;
      } else {
        newVotes.push({ user_id: user.id, vote_type: voteValue });
      }
      return { ...report, report_votes: newVotes };
    }));

    if (currentVote === voteValue) await supabase.from('report_votes').delete().match({ report_id: reportId, user_id: user.id });
    else if (currentVote !== null) await supabase.from('report_votes').update({ vote_type: voteValue }).match({ report_id: reportId, user_id: user.id });
    else await supabase.from('report_votes').insert({ report_id: reportId, user_id: user.id, vote_type: voteValue });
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

  const PostSkeleton = () => (
    <div className={`relative overflow-hidden p-6 sm:p-8 rounded-3xl border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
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
    </div>
  );

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10 w-full flex flex-col gap-8 animate-smooth-appear">
        
        {/* --- DYNAMIC COMPOSE BOX --- */}
        <div className={`rounded-3xl border transition-all duration-300 overflow-hidden ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
          {sortBy !== 'reports' ? (
            <form onSubmit={handleCreatePost} className="flex flex-col">
              <input 
                type="text" placeholder="Partage une question, un cours, ou une idée..." value={title}
                onFocus={() => setIsComposingPost(true)} onChange={(e) => setTitle(e.target.value)}
                className={`w-full p-6 text-lg font-medium focus:outline-none bg-transparent transition-colors ${isDark ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'}`}
              />
              <div className={`transition-[max-height,opacity,padding] duration-500 ease-out px-6 ${isComposingPost || title ? 'max-h-[500px] opacity-100 pb-6' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                <textarea 
                  placeholder="Ajoute du contexte ou des détails..." value={content} onChange={(e) => setContent(e.target.value)} rows={3}
                  className={`w-full p-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-[var(--accent-glow)] focus:border-[var(--accent)] transition resize-none text-sm mb-4 ${isDark ? 'bg-[#07090F] border-gray-800 text-gray-300 placeholder-gray-600' : 'bg-gray-50 border-gray-200 text-gray-700 placeholder-gray-400'}`}
                />
                <div className="flex justify-between items-center flex-wrap gap-4">
                  <div className="flex items-center gap-2">
                    
                    <input type="file" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files[0])} ref={fileInputRef} className="hidden" id="file-upload" />
                    
                    <label htmlFor="file-upload" className="cursor-pointer px-4 py-2.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 bg-[var(--accent-dim)] text-[var(--accent)] hover:bg-[var(--accent-glow)] active:scale-95">
                      {file && file.type.startsWith('image/') ? (
                        <img src={URL.createObjectURL(file)} alt="Preview" className="w-5 h-5 rounded object-cover animate-modal-pop" />
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                      )}
                      <span className="truncate max-w-[150px]">{file ? file.name : 'Photo ou PDF'}</span>
                    </label>
                    
                    {file && <button type="button" onClick={() => setFile(null)} className="text-gray-400 hover:text-red-500 p-2 rounded-full transition hover:bg-red-500/10">✕</button>}
                  </div>
                  <div className="flex items-center gap-3">
                    {isComposingPost && !title && <button type="button" onClick={() => setIsComposingPost(false)} className="text-sm font-medium opacity-50 hover:opacity-100 transition">Annuler</button>}
                    <button type="submit" disabled={isSubmittingPost || !title.trim()} className="bg-[var(--accent)] disabled:opacity-50 text-white px-6 py-2.5 rounded-full font-bold transition-all shadow-lg shadow-[var(--accent-glow)] hover:brightness-110 active:scale-95">
                      {isSubmittingPost ? 'Envoi...' : 'Publier'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
          <form onSubmit={handleCreateReport} className="flex flex-col">
            <div className="flex items-center gap-3 p-6">
                 <div className={`flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 ${isDark ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-600'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                 </div>
                 <input 
                    type="text" placeholder="Signaler un incident..." 
                    value={reportTitle}
                    onFocus={() => setIsComposingReport(true)} 
                    onChange={(e) => setReportTitle(e.target.value)}
                    className={`w-full text-lg font-medium focus:outline-none bg-transparent transition-colors ${isDark ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'}`}
                 />
              </div>

              <div className={`transition-[max-height,opacity,padding] duration-500 ease-out px-6 ${isComposingReport || reportTitle ? 'max-h-[500px] opacity-100 pb-6' : 'max-h-0 opacity-0 overflow-hidden'}`}>
               <div className="flex flex-col sm:flex-row gap-4 mb-4">
                  <select 
                    value={reportType} onChange={(e) => setReportType(e.target.value)}
                    className={`sm:w-1/3 p-3.5 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-all cursor-pointer text-sm font-medium ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                  >
                    <option value="Hardware Failure">Problème Matériel</option>
                    <option value="Teacher Absence">Absence Professeur</option>
                    <option value="Campus Issue">Problème Campus</option>
                    <option value="Other">Autre</option>
                 </select>
                 <textarea 
                    placeholder="Décris brièvement le problème..." value={reportDescription} onChange={(e) => setReportDescription(e.target.value)} rows={1}
                    className={`flex-1 p-3.5 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition resize-none text-sm ${isDark ? 'bg-[#07090F] border-gray-800 text-gray-300 placeholder-gray-600' : 'bg-gray-50 border-gray-200 text-gray-700 placeholder-gray-400'}`}
                 />
               </div>
               
               <div className="flex justify-end items-center gap-3">
                  {isComposingReport && !reportTitle && <button type="button" onClick={() => setIsComposingReport(false)} className="text-sm font-medium opacity-50 hover:opacity-100 transition">Annuler</button>}
                  <button type="submit" disabled={isSubmittingReport || !reportTitle.trim() || !reportDescription.trim()} className="bg-red-500 hover:brightness-110 disabled:opacity-50 text-white px-6 py-2.5 rounded-full font-bold transition-all shadow-lg shadow-red-500/20 active:scale-95">
                    {isSubmittingReport ? 'Envoi...' : 'Signaler'}
                  </button>
               </div>
            </div>
          </form>
          )}
        </div>

        <SuggestedUsers />

        {/* --- SEGMENTED CONTROL (FILTER TABS) --- */}
        <div className={`flex p-1 rounded-2xl w-full sm:w-auto self-start ${isDark ? 'bg-[#11131A] border border-gray-800/60' : 'bg-gray-100/70 border border-gray-200/50'}`}>
          <button 
            onClick={() => setSortBy('recent')} 
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${sortBy === 'recent' ? 'bg-[var(--accent-dim)] text-[var(--accent)] shadow-sm' : 'opacity-60 hover:opacity-100'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Récent
          </button>
          
          <button 
            onClick={() => setSortBy('popular')} 
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${sortBy === 'popular' ? 'bg-[var(--accent-dim)] text-[var(--accent)] shadow-sm' : 'opacity-60 hover:opacity-100'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
            Populaire
          </button>
          
          <div className={`w-px my-2 mx-1 ${isDark ? 'bg-gray-800' : 'bg-gray-300'}`}></div>
          
          <button 
            onClick={() => setSortBy('reports')} 
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${sortBy === 'reports' ? 'bg-red-500/15 text-red-500 shadow-sm' : 'opacity-60 hover:opacity-100'}`}
          >
            <span className="relative flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${sortBy === 'reports' ? 'bg-red-400' : 'bg-gray-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${sortBy === 'reports' ? 'bg-red-500' : 'bg-gray-500'}`}></span>
            </span>
            Radar FSM
          </button>
        </div>

        {/* --- DYNAMIC FEED LIST --- */}
        <div key={sortBy} className="flex flex-col gap-6 animate-smooth-appear">
          {loading ? (
            <><PostSkeleton /><PostSkeleton /><PostSkeleton /></>
          ) : sortBy === 'reports' ? (
            
            reports.length === 0 ? (
               <div className={`p-10 rounded-3xl text-center border-2 border-dashed ${isDark ? 'border-gray-800 bg-gray-900/20' : 'border-gray-200 bg-gray-50'}`}>
                 <p className="font-medium opacity-60">Tout est calme ! Aucun incident signalé.</p>
               </div>
            ) : (
              reports.map(report => {
                const yesVotes = report.report_votes?.filter(v => v.vote_type === true).length || 0;
                const noVotes = report.report_votes?.filter(v => v.vote_type === false).length || 0;
                const totalVotes = yesVotes + noVotes;
                const yesPercent = totalVotes > 0 ? Math.round((yesVotes / totalVotes) * 100) : 0;
                const noPercent = totalVotes > 0 ? Math.round((noVotes / totalVotes) * 100) : 0;
                
                const userVoteObj = report.report_votes?.find(v => v.user_id === user?.id);
                const userVote = userVoteObj ? userVoteObj.vote_type : null; 

                return (
                  <article key={report.id} className={`relative overflow-hidden p-6 sm:p-8 rounded-3xl border transition-all ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)]'}`}>
                    
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <span className="text-sm font-bold text-red-500 opacity-90">{report.type}</span>
                        </div>
                        <h3 className="text-xl font-bold font-syne leading-tight mt-1">{report.title}</h3>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium opacity-40">{timeAgo(report.created_at)}</span>
                        
                        <div className="relative">
                          <button 
                            onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === report.id ? null : report.id); }} 
                            className="text-gray-400 hover:text-[var(--accent)] p-1 rounded-full transition-colors active:scale-95"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                          </button>
                          
                          {activeDropdown === report.id && (
                            <div className={`absolute right-0 mt-2 w-48 rounded-xl shadow-xl border z-50 overflow-hidden animate-modal-pop ${isDark ? 'bg-[#1a1d2d] border-gray-800' : 'bg-white border-gray-100'}`} onClick={(e) => e.stopPropagation()}>
                              <button className={`w-full text-left px-4 py-3 text-sm font-medium transition-colors flex items-center gap-2 ${isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'}`}>
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                                Partager
                              </button>
                              {report.author_id === user.id && (
                                <button 
                                  onClick={() => { handleDeleteReport(report.id); setActiveDropdown(null); }} 
                                  className={`w-full text-left px-4 py-3 text-sm font-bold text-red-500 transition-colors flex items-center gap-2 ${isDark ? 'hover:bg-red-500/10' : 'hover:bg-red-50'}`}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  Supprimer
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{report.description}</p>
                    
                    <Link to={`/profile/@${report.profiles?.username}`} className="flex items-center gap-2 text-xs font-medium opacity-60 hover:opacity-100 mb-6 transition-opacity w-fit group">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold overflow-hidden transition-all group-hover:ring-2 ring-[var(--accent)] ${isDark ? 'bg-[var(--accent-dim)] text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
                        {report.profiles?.avatar_url ? (
                            <img src={report.profiles.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                            report.profiles?.full_name?.charAt(0).toUpperCase() || 'A'
                        )}
                      </div>
                      <span className="flex items-center">
                        Signalé par 
                        <span className="font-bold ml-1 group-hover:text-[var(--accent)] transition-colors">
                          {report.profiles?.full_name || 'Anonyme'}
                        </span>
                        {/* The Verification Badge */}
                        {report.profiles?.is_verified && (
                          <VerifiedBadge className="w-3.5 h-3.5 ml-1 text-[var(--accent)]" />
                        )}
                      </span>
                    </Link>

                    <div className={`mt-2 p-5 rounded-2xl border ${isDark ? 'bg-[#07090F] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="flex justify-between items-center text-[11px] font-bold uppercase tracking-wider opacity-60 mb-4">
                         <span>Vérification Communautaire</span>
                         <span>{totalVotes} Votes</span>
                      </div>
                      
                      {totalVotes > 0 && (
                         <div className={`w-full h-2 rounded-full flex overflow-hidden mb-4 ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`}>
                             <div style={{ width: `${yesPercent}%` }} className="bg-emerald-500 transition-all duration-700 ease-out"></div>
                             <div style={{ width: `${noPercent}%` }} className="bg-red-500 transition-all duration-700 ease-out"></div>
                         </div>
                      )}

                      <div className="flex items-center gap-3">
                         <button 
                            onClick={() => handleReportVote(report.id, userVote, true)} 
                            className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all border active:scale-95 ${userVote === true ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/20' : isDark ? 'bg-emerald-500/5 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/10' : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'}`}
                          >
                            OUI {totalVotes > 0 && `(${yesPercent}%)`}
                         </button>
                         <button 
                            onClick={() => handleReportVote(report.id, userVote, false)} 
                            className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all border active:scale-95 ${userVote === false ? 'bg-red-500 text-white border-red-500 shadow-md shadow-red-500/20' : isDark ? 'bg-red-500/5 text-red-500 border-red-500/20 hover:bg-red-500/10' : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'}`}
                          >
                            NON {totalVotes > 0 && `(${noPercent}%)`}
                         </button>
                      </div>
                    </div>
                  </article>
                )
              })
            )
          ) : (
            // POSTS RENDERING
            sortedPosts.length === 0 ? (
              <div className="text-center py-20 opacity-40 font-medium">Le fil d'actualité est vide. Lance la première discussion !</div>
            ) : (
              sortedPosts.map(post => {
                const score = post.votes?.reduce((acc, vote) => acc + vote.vote_type, 0) || 0;
                const userVote = post.votes?.find(v => v.user_id === user?.id)?.vote_type || 0;
                const isExpanded = expandedPosts[post.id];
                
                const commentCount = post.comments?.length || 0;
                const commentText = commentCount > 0 ? `${commentCount} Commentaire${commentCount > 1 ? 's' : ''}` : 'Commenter';

                return (
                  <article key={post.id} className={`p-6 sm:p-8 rounded-3xl border transition-all duration-300 hover:shadow-lg ${isDark ? 'bg-[#11131A] border-gray-800/60 hover:border-gray-700' : 'bg-white border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] hover:border-gray-200'}`}>
                    
                    <div className="flex justify-between items-start mb-5">
                      
                      <Link to={`/profile/@${post.profiles?.username}`} className="flex items-center gap-3 group">
                        <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-lg shadow-inner overflow-hidden transition-transform group-hover:scale-105 bg-gradient-to-br from-[var(--accent-dim)] to-blue-500/20 text-[var(--accent)] border ${isDark ? 'border-white/5' : 'border-black/5'}`}>
                          {post.profiles?.avatar_url ? (
                            <img src={post.profiles.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                          ) : (
                            post.profiles?.full_name?.charAt(0).toUpperCase() || 'E'
                          )}
                        </div>

                        <div>
                          <p className="font-bold text-[15px] group-hover:text-[var(--accent)] transition-colors flex items-center">
                            {post.profiles?.full_name || 'Utilisateur Inconnu'}
                            {/* NEW: Render Badge */}
                            {post.profiles?.is_verified && <VerifiedBadge />}
                          </p>
                          <p className="text-xs font-medium opacity-50">{post.profiles?.filiere || 'Filière non spécifiée'}</p>
                        </div>
                      </Link>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium opacity-40">{timeAgo(post.created_at)}</span>
                        
                        {/* 3-Dots Dropdown for Posts */}
                        <div className="relative">
                          <button 
                            onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === post.id ? null : post.id); }} 
                            className="text-gray-400 hover:text-[var(--accent)] p-1 rounded-full transition-colors active:scale-95"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                          </button>
                          
                          {activeDropdown === post.id && (
                            <div className={`absolute right-0 mt-2 w-48 rounded-xl shadow-xl border z-50 overflow-hidden animate-modal-pop ${isDark ? 'bg-[#1a1d2d] border-gray-800' : 'bg-white border-gray-100'}`} onClick={(e) => e.stopPropagation()}>
                              <button className={`w-full text-left px-4 py-3 text-sm font-medium transition-colors flex items-center gap-2 ${isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'}`}>
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                                Partager
                              </button>
                              {post.author_id === user.id && (
                                <button 
                                  onClick={() => { handleDeletePost(post.id); setActiveDropdown(null); }} 
                                  className={`w-full text-left px-4 py-3 text-sm font-bold text-red-500 transition-colors flex items-center gap-2 ${isDark ? 'hover:bg-red-500/10' : 'hover:bg-red-50'}`}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  Supprimer
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                      </div>
                    </div>

                    <h3 className="text-xl font-bold font-syne mb-3 leading-tight">{post.title}</h3>
                    {post.content && <p className={`text-[15px] leading-relaxed mb-5 whitespace-pre-wrap ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{post.content}</p>}

                    {/* Dynamic Image OR PDF Rendering */}
                    {post.file_url && (
                      isImage(post.file_url) ? (
                        <div className={`mb-5 rounded-2xl overflow-hidden border flex justify-center items-center ${isDark ? 'border-gray-800 bg-black/30' : 'border-gray-200 bg-gray-50'}`}>
                          <img src={post.file_url} alt="Contenu du post" className="max-w-full max-h-[500px] object-contain rounded-2xl" loading="lazy" />
                        </div>
                      ) : (
                        <a href={post.file_url} target="_blank" rel="noopener noreferrer" className={`mb-5 p-4 rounded-2xl border flex items-center gap-4 transition-all group ${isDark ? 'bg-[#07090F] border-gray-800 hover:border-[var(--accent)]/30' : 'bg-gray-50 border-gray-200 hover:border-[var(--accent)]/40 hover:bg-[var(--accent-dim)]/30'}`}>
                          <div className="p-3 rounded-xl bg-[var(--accent-dim)] text-[var(--accent)] group-hover:scale-105 transition-transform">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                          </div>
                          <div>
                            <p className="text-sm font-bold group-hover:text-[var(--accent)] transition-colors">Pièce jointe (PDF)</p>
                            <p className="text-xs opacity-50 mt-0.5">Cliquez pour voir ou télécharger</p>
                          </div>
                        </a>
                      )
                    )}

                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-6">
                        <div className={`flex items-center rounded-full border ${isDark ? 'bg-[#07090F] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                          <button onClick={() => handleVote(post.id, userVote, 1)} className={`p-2 px-3 transition-colors rounded-l-full active:scale-90 ${userVote === 1 ? 'text-emerald-500 bg-emerald-500/10' : 'hover:text-emerald-500 hover:bg-emerald-500/5'}`}>
                            <svg className="w-5 h-5" fill={userVote === 1 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7"></path></svg>
                          </button>
                          <span className={`font-bold text-sm px-1 min-w-[24px] text-center ${userVote === 1 ? 'text-emerald-500' : userVote === -1 ? 'text-red-500' : ''}`}>
                            {score}
                          </span>
                          <button onClick={() => handleVote(post.id, userVote, -1)} className={`p-2 px-3 transition-colors rounded-r-full active:scale-90 ${userVote === -1 ? 'text-red-500 bg-red-500/10' : 'hover:text-red-500 hover:bg-red-500/5'}`}>
                            <svg className="w-5 h-5" fill={userVote === -1 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"></path></svg>
                          </button>
                        </div>
                        
                        <button onClick={() => toggleComments(post.id)} className={`flex items-center gap-2 transition-all text-sm font-semibold active:scale-95 ${isExpanded ? 'opacity-100 text-[var(--accent)]' : 'opacity-60 hover:opacity-100 hover:text-[var(--accent)]'}`}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                            {commentText}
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
            )
          )}
        </div>
      </main>
    </div>
  )
}