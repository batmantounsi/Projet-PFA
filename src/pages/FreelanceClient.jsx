import { useState, useEffect, cloneElement } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { Link, useNavigate } from 'react-router-dom'
import { BADGES } from '../constants/Badges'

// Premium Verification Badge SVG
const VerifiedBadge = ({ className = "w-4 h-4 inline-block ml-1 text-[var(--accent)]" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
  </svg>
)

export default function FreelanceClient() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'

  // Form States
  const [isPosting, setIsPosting] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [budget, setBudget] = useState('')
  const [category, setCategory] = useState('Développement')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Data States
  const [myJobs, setMyJobs] = useState([])
  const [loading, setLoading] = useState(true)

  // NEW: Applicant Management States
  const [viewingJob, setViewingJob] = useState(null)
  const [isUpdatingApp, setIsUpdatingApp] = useState(null)

  useEffect(() => {
    fetchMyJobs()
    const sub = supabase.channel('my-jobs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs', filter: `author_id=eq.${user?.id}` }, fetchMyJobs)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'job_applications' }, fetchMyJobs)
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [user])

  async function fetchMyJobs() {
    if (!user) return
    
    // 1. Fetch Jobs
    const { data: jobs, error: jobsError } = await supabase
      .from('jobs')
      .select('*')
      .eq('author_id', user.id)
      .order('created_at', { ascending: false })

    if (!jobsError && jobs) {
      if (jobs.length > 0) {
        // 2. Fetch Applications for these jobs, including Applicant Profile Data
        const { data: apps } = await supabase
          .from('job_applications')
          .select('*, profiles:applicant_id(id, full_name, username, avatar_url, is_verified, filiere, niveau, selected_badge, xp)')
          .in('job_id', jobs.map(j => j.id))
          .order('created_at', { ascending: false })

        // 3. Attach applications to their respective jobs
        const enhancedJobs = jobs.map(job => ({
          ...job,
          applications: apps ? apps.filter(a => a.job_id === job.id) : []
        }))
        setMyJobs(enhancedJobs)

        // If a modal is open, update its data seamlessly
        if (viewingJob) {
          const updatedViewingJob = enhancedJobs.find(j => j.id === viewingJob.id)
          if (updatedViewingJob) setViewingJob(updatedViewingJob)
        }
      } else {
        setMyJobs([])
      }
    }
    setLoading(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim() || !description.trim() || !budget) return
    setIsSubmitting(true)

    const { error } = await supabase.from('jobs').insert([{
      author_id: user.id, title: title.trim(), description: description.trim(), budget: parseFloat(budget), category
    }])

    if (!error) {
      setTitle(''); setDescription(''); setBudget(''); setIsPosting(false)
      fetchMyJobs()
    }
    setIsSubmitting(false)
  }

  async function handleDelete(jobId) {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette mission ?")) return
    await supabase.from('jobs').delete().eq('id', jobId)
    if (viewingJob?.id === jobId) setViewingJob(null)
  }

  // NEW: Update Application Status (Accept/Reject)
  const handleUpdateAppStatus = async (appId, newStatus) => {
    setIsUpdatingApp(appId)
    const { error } = await supabase.from('job_applications').update({ status: newStatus }).eq('id', appId)
    
    if (!error) {
      fetchMyJobs() // Refresh the UI
    } else {
      alert("Erreur lors de la mise à jour : " + error.message)
    }
    setIsUpdatingApp(null)
  }

  const totalBudget = myJobs.reduce((acc, job) => acc + (job.budget || 0), 0)

  return (
    <>
      {/* ========================================= */}
      {/* APPLICANT MANAGEMENT MODAL */}
      {/* ========================================= */}
      {viewingJob && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setViewingJob(null)}>
          <div className={`w-full max-w-3xl rounded-[2rem] p-6 sm:p-8 shadow-2xl relative animate-modal-pop max-h-[90vh] flex flex-col ${isDark ? 'bg-[#11131A] border border-gray-800' : 'bg-white border border-gray-100'}`} onClick={e => e.stopPropagation()}>
            
            <button onClick={() => setViewingJob(null)} className={`absolute top-6 right-6 p-2 rounded-full transition-transform hover:scale-105 ${isDark ? 'bg-gray-800 text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-500 hover:text-gray-900'}`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>

            <div className="mb-6 border-b pb-4 border-dashed border-gray-800/20">
              <h2 className="text-sm font-bold uppercase tracking-widest opacity-50 mb-1">Gestion des candidats</h2>
              <h3 className="text-2xl font-black font-syne text-[var(--accent)] line-clamp-1">{viewingJob.title}</h3>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 flex flex-col gap-4">
              {viewingJob.applications?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 opacity-50">
                  <svg className="w-12 h-12 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                  <p className="font-bold">Aucune candidature pour le moment.</p>
                </div>
              ) : (
                viewingJob.applications.map(app => {
                  const applicantLevel = Math.floor((app.profiles?.xp || 0) / 100)
                  const appBadge = BADGES.find(b => b.id === app.profiles?.selected_badge)

                  return (
                    <div key={app.id} className={`p-5 rounded-2xl border transition-all ${isDark ? 'bg-[#07090F] border-gray-800 hover:border-gray-700' : 'bg-gray-50 border-gray-200 hover:border-gray-300'}`}>
                      
                      <div className="flex justify-between items-start mb-4 gap-4">
                        <div className="flex gap-4">
                          <Link to={`/profile/@${app.profiles?.username}`} className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-gray-500 border-2 border-transparent hover:border-[var(--accent)] transition-colors">
                            {app.profiles?.avatar_url ? <img src={app.profiles.avatar_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-white font-bold">{app.profiles?.full_name?.charAt(0)}</div>}
                          </Link>
                          
                          <div>
                            <Link to={`/profile/@${app.profiles?.username}`} className="font-bold text-base hover:text-[var(--accent)] hover:underline flex items-center">
                              {app.profiles?.full_name} {app.profiles?.is_verified && <VerifiedBadge />}
                            </Link>
                            <p className="text-xs opacity-60 mb-1.5">{app.profiles?.filiere || 'Filière non spécifiée'} • {app.profiles?.niveau || 'Niveau non spécifié'}</p>
                            
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-[var(--accent-dim)] text-[var(--accent)] uppercase tracking-wider">
                                Niveau {applicantLevel}
                              </span>
                              {appBadge && (
                                <span className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-300 bg-white'}`}>
                                  {cloneElement(appBadge.icon, { className: "w-3 h-3" })} {appBadge.name}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className="shrink-0">
                          {app.status === 'accepted' && <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">Retenu 🎉</span>}
                          {app.status === 'rejected' && <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-500 border border-red-500/20">Refusé</span>}
                          {app.status === 'pending' && <span className="px-3 py-1 rounded-full text-xs font-bold bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">En attente</span>}
                        </div>
                      </div>

                      {/* Cover Letter */}
                      <div className={`p-4 rounded-xl text-sm leading-relaxed mb-4 whitespace-pre-wrap shadow-inner ${isDark ? 'bg-[#11131A] text-gray-300 border border-gray-800/50' : 'bg-white text-gray-700 border border-gray-100'}`}>
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-40 block mb-2">Message du candidat</span>
                        {app.cover_letter}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2 justify-end items-center mt-2 border-t pt-4 border-dashed border-gray-800/20">
                        <button 
                          onClick={() => navigate(`/messages?to=${app.profiles.id}`)} 
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${isDark ? 'bg-white/5 hover:bg-white/10 text-white' : 'bg-black/5 hover:bg-black/10 text-black'}`}
                        >
                          Contacter
                        </button>
                        
                        {app.status === 'pending' && (
                          <>
                            <button 
                              onClick={() => handleUpdateAppStatus(app.id, 'rejected')} 
                              disabled={isUpdatingApp === app.id}
                              className="px-4 py-2 rounded-xl text-xs font-bold bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all active:scale-95 disabled:opacity-50"
                            >
                              Refuser
                            </button>
                            <button 
                              onClick={() => handleUpdateAppStatus(app.id, 'accepted')} 
                              disabled={isUpdatingApp === app.id}
                              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#14A800] text-white hover:brightness-110 shadow-md shadow-[#14A800]/20 transition-all active:scale-95 disabled:opacity-50"
                            >
                              {isUpdatingApp === app.id ? '...' : 'Accepter'}
                            </button>
                          </>
                        )}
                      </div>

                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================= */}
      {/* MAIN DASHBOARD LAYOUT */}
      {/* ========================================= */}
      <div className="h-full w-full flex flex-col lg:flex-row gap-6 p-6 lg:p-8 max-w-7xl mx-auto animate-smooth-appear overflow-y-auto custom-scrollbar">
        
        {/* CENTER COLUMN: The Management Suite */}
        <div className="flex-1 flex flex-col min-w-0">
          
          <header className="mb-8">
            <h1 className="text-3xl font-black font-syne mb-1">Talent Studio</h1>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Gérez vos missions actives et recrutez les talents du campus.</p>
          </header>

          {/* Action Area: Post a Mission (SaaS Toggle Form) */}
          <div className={`mb-8 p-1 rounded-[1.5rem] border transition-all ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
            {!isPosting ? (
              <button onClick={() => setIsPosting(true)} className="w-full p-6 flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[var(--accent)] text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-lg shadow-[var(--accent-glow)]/30">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  </div>
                  <div className="text-left">
                    <h3 className="font-bold font-syne text-lg">Publier une Mission</h3>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Trouvez l'étudiant idéal pour réaliser votre projet.</p>
                  </div>
                </div>
                <svg className="w-5 h-5 opacity-40 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
              </button>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 animate-smooth-appear">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-bold font-syne text-lg">Détails de la mission</h3>
                  <button type="button" onClick={() => setIsPosting(false)} className="text-xs font-bold opacity-50 hover:opacity-100">Annuler</button>
                </div>
                
                <input type="text" placeholder="Titre de la mission (ex: Design d'un logo)" value={title} onChange={(e) => setTitle(e.target.value)} required className={`w-full p-4 rounded-xl border focus:outline-none focus:ring-2 focus:border-[var(--accent)] text-sm transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
                
                <div className="flex gap-4">
                  <input type="number" placeholder="Budget (DT)" value={budget} onChange={(e) => setBudget(e.target.value)} required min="0" className={`w-1/2 p-4 rounded-xl border focus:outline-none focus:ring-2 focus:border-[var(--accent)] text-sm transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className={`w-1/2 p-4 rounded-xl border focus:outline-none focus:ring-2 focus:border-[var(--accent)] text-sm transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}>
                    <option value="Développement">Développement</option>
                    <option value="Design">Design</option>
                    <option value="Rédaction">Rédaction</option>
                    <option value="Soutien">Soutien Scolaire</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                <textarea placeholder="Décrivez exactement ce dont vous avez besoin..." value={description} onChange={(e) => setDescription(e.target.value)} required rows="3" className={`w-full p-4 rounded-xl border focus:outline-none focus:ring-2 focus:border-[var(--accent)] text-sm resize-none transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
                
                <button type="submit" disabled={isSubmitting} className="w-full bg-[var(--accent)] text-white py-4 rounded-xl font-black transition-all hover:brightness-110 active:scale-95 mt-2">
                  {isSubmitting ? 'Publication...' : 'Publier la mission'}
                </button>
              </form>
            )}
          </div>

          {/* Active Projects List */}
          <h2 className="text-sm font-bold uppercase tracking-widest opacity-50 mb-4">Vos Projets Actifs</h2>
          <div className="flex flex-col gap-4 pb-20">
            {loading ? (
               <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div></div>
            ) : myJobs.length === 0 ? (
              <div className={`p-10 rounded-[1.5rem] text-center border-2 border-dashed ${isDark ? 'border-gray-800 bg-[#11131A]' : 'border-gray-200 bg-white'}`}>
                <p className="font-medium opacity-60">Aucune mission active.</p>
                <p className="text-sm opacity-40 mt-1">Publiez une mission pour commencer à recevoir des propositions.</p>
              </div>
            ) : (
              myJobs.map((job) => {
                const appCount = job.applications?.length || 0
                const unreadCount = job.applications?.filter(a => a.status === 'pending').length || 0

                return (
                  <article key={job.id} className={`p-6 rounded-[1.5rem] border transition-all ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold font-syne group-hover:text-[var(--accent)]">{job.title}</h3>
                        <span className={`text-[10px] font-black uppercase tracking-widest opacity-60 mt-1 block`}>{job.category}</span>
                      </div>
                      <span className="text-lg font-black text-emerald-500">{job.budget} DT</span>
                    </div>
                    
                    <div className="flex items-center justify-between pt-4 border-t border-gray-800/10 mt-4 flex-wrap gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        <span className="text-xs font-bold opacity-70">Réception des candidatures</span>
                      </div>
                      <div className="flex gap-2">
                        {/* UPDATED: Dynamic Applicant Button */}
                        <button 
                          onClick={() => setViewingJob(job)}
                          className={`relative px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${appCount > 0 ? (isDark ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : 'bg-[var(--accent)] text-white shadow-md') : (isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10')}`}
                        >
                          Voir les candidats ({appCount})
                          {unreadCount > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-[#11131A]"></span>}
                        </button>
                        
                        <button onClick={() => handleDelete(job.id)} className="px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl text-xs font-bold transition-all active:scale-95">
                          Fermer
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: The Intelligence Widget */}
        <aside className="w-full lg:w-80 shrink-0 flex flex-col gap-6">
          
          {/* Widget 1: Project Health */}
          <div className={`p-6 rounded-[1.5rem] border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
            <h3 className="font-bold text-sm mb-5 flex items-center gap-2">
              <svg className="w-4 h-4 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
              Aperçu du Studio
            </h3>
            
            <div className="flex flex-col gap-4">
              <div className={`p-4 rounded-xl flex justify-between items-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <span className="text-xs font-bold opacity-60 uppercase">Missions Actives</span>
                <span className="text-xl font-black text-[var(--accent)]">{myJobs.length}</span>
              </div>
              <div className={`p-4 rounded-xl flex justify-between items-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <span className="text-xs font-bold opacity-60 uppercase">Budget Engagé</span>
                <span className="text-xl font-black text-emerald-500">{totalBudget} DT</span>
              </div>
            </div>
          </div>

          {/* Widget 2: Featured Talent */}
          <div className={`p-6 rounded-[1.5rem] border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
            <h3 className="font-bold text-sm mb-4">Talents FSM à découvrir</h3>
            <p className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Étudiants les mieux notés de la plateforme.</p>
            
            <div className="flex flex-col gap-3">
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 group cursor-pointer">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=Talent${i}`} className="w-10 h-10 rounded-full bg-[var(--accent-dim)]" />
                  <div>
                    <h4 className="text-sm font-bold group-hover:text-[var(--accent)] transition-colors">Talent FSM {i}</h4>
                    <span className="text-[10px] opacity-50">Développeur Expert</span>
                  </div>
                </div>
              ))}
            </div>
            <button className="w-full mt-4 py-2 text-xs font-bold text-[var(--accent)] hover:underline">Voir le classement</button>
          </div>

        </aside>
      </div>
    </>
  )
}