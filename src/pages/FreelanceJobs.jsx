import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

// --- Mock Data Generators for the "Upwork" feel ---
const generateTags = (category) => {
  const tags = {
    'Développement': ['React', 'Next.js', 'Supabase', 'Tailwind', 'API'],
    'Design': ['Figma', 'Illustrator', 'UI/UX', 'Logo Design', 'Photoshop'],
    'Rédaction': ['Copywriting', 'SEO', 'Translation', 'Content Creation'],
    'Soutien': ['Mathematics', 'Physics', 'Programming', 'Language'],
    'Autre': ['Project Management', 'Consulting', 'Research']
  }
  const available = tags[category] || tags['Autre']
  return available.sort(() => 0.5 - Math.random()).slice(0, 3)
}

const getExperienceLevel = (budget) => {
  if (budget < 100) return 'Débutant'
  if (budget < 500) return 'Intermédiaire'
  return 'Expert'
}

export default function FreelanceJobs() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'

  const [activeCategory, setActiveCategory] = useState(null)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Application Modal States
  const [applyingJob, setApplyingJob] = useState(null)
  const [coverLetter, setCoverLetter] = useState('')
  const [isSubmittingApp, setIsSubmittingApp] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  const categories = [
    { name: 'Développement', icon: '💻', desc: 'Web, Mobile, Logiciel' },
    { name: 'Design', icon: '🎨', desc: 'Logos, UI/UX, Illustration' },
    { name: 'Rédaction', icon: '✍️', desc: 'Articles, Traduction, SEO' },
    { name: 'Soutien', icon: '📚', desc: 'Cours, Aide aux devoirs' },
    { name: 'Autre', icon: '🚀', desc: 'Tout le reste' }
  ]

  useEffect(() => {
    if (activeCategory) fetchJobs()
  }, [activeCategory])

  async function fetchJobs() {
    setLoading(true)
    let query = supabase
      .from('jobs')
      .select('*, profiles:author_id(full_name, username, avatar_url, is_verified)')
      .order('created_at', { ascending: false })
    
    if (activeCategory !== 'Tous') {
      query = query.eq('category', activeCategory)
    }
    
    const { data, error } = await query
    
    if (!error && data) {
      const enhancedData = data.map(job => ({
        ...job,
        tags: generateTags(job.category),
        experience: getExperienceLevel(job.budget)
      }))
      setJobs(enhancedData)
    }
    setLoading(false)
  }

  // Handle Application Submission
  const handleApply = async (e) => {
    e.preventDefault()
    if (!coverLetter.trim() || !applyingJob) return
    setIsSubmittingApp(true)

    const { error } = await supabase.from('job_applications').insert([{
      job_id: applyingJob.id,
      applicant_id: user.id,
      cover_letter: coverLetter.trim(),
      status: 'pending'
    }])

    if (!error) {
      setSuccessMessage(`Votre candidature pour "${applyingJob.title}" a été envoyée avec succès !`)
      setApplyingJob(null)
      setCoverLetter('')
      setTimeout(() => setSuccessMessage(''), 5000) 
    } else {
      alert("Erreur lors de l'envoi de la candidature : " + error.message)
    }
    setIsSubmittingApp(false)
  }

  const filteredJobs = jobs.filter(j => j.title.toLowerCase().includes(search.toLowerCase()))

  // ==========================================
  // VIEW 1: CATEGORY SELECTION
  // ==========================================
  if (!activeCategory) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center p-6 animate-smooth-appear relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[var(--accent)]/5 blur-[100px] rounded-full pointer-events-none"></div>
        
        <div className="text-center mb-12 relative z-10">
          <h1 className="text-4xl md:text-5xl font-black font-syne mb-4">Trouvez votre prochaine <span className="text-[var(--accent)]">Mission.</span></h1>
          <p className={`text-lg font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Dans quel domaine souhaitez-vous proposer vos services aujourd'hui ?</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl w-full relative z-10">
          {categories.map(cat => (
            <button 
              key={cat.name} 
              onClick={() => setActiveCategory(cat.name)}
              className={`group text-left p-8 rounded-[2rem] border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${isDark ? 'bg-[#11131A] border-gray-800 hover:border-[var(--accent)]/50 hover:shadow-[var(--accent-glow)]/10' : 'bg-white border-gray-200 hover:border-[var(--accent)]/50'}`}
            >
              <div className="text-4xl mb-4 transform group-hover:scale-110 transition-transform origin-left">{cat.icon}</div>
              <h3 className="text-xl font-bold font-syne mb-2 group-hover:text-[var(--accent)] transition-colors">{cat.name}</h3>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{cat.desc}</p>
            </button>
          ))}
          <button 
            onClick={() => setActiveCategory('Tous')}
            className={`group text-left p-8 rounded-[2rem] border border-dashed transition-all duration-300 hover:-translate-y-1 ${isDark ? 'border-gray-700 bg-transparent hover:border-[var(--accent)] hover:bg-[var(--accent)]/5' : 'border-gray-300 bg-transparent hover:border-[var(--accent)] hover:bg-gray-50'}`}
          >
            <div className="text-4xl mb-4 opacity-50 group-hover:opacity-100 transition-opacity">🌍</div>
            <h3 className="text-xl font-bold font-syne mb-2 group-hover:text-[var(--accent)] transition-colors">Tout explorer</h3>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Voir toutes les annonces du campus.</p>
          </button>
        </div>
      </div>
    )
  }

  // ==========================================
  // VIEW 2: THE UPWORK-STYLE FEED
  // ==========================================
  return (
    <>
      {/* CRITICAL FIX: 
        The Toast and Modal are now OUTSIDE the transformed container.
        This ensures 'position: fixed' correctly covers the entire viewport 
        and doesn't get clipped by the 'animate-smooth-appear' transform. 
      */}
      
      {/* SUCCESS TOAST NOTIFICATION */}
      {successMessage && (
        <div className="fixed top-8 right-8 z-[300] bg-[#14A800] text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-modal-pop border border-[#14A800]/50">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          <span className="font-bold text-sm">{successMessage}</span>
          <button onClick={() => setSuccessMessage('')} className="ml-4 opacity-70 hover:opacity-100 transition-opacity">✕</button>
        </div>
      )}

      {/* APPLICATION MODAL */}
      {applyingJob && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 animate-backdrop-fade" onClick={() => !isSubmittingApp && setApplyingJob(null)}>
          <div className={`w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl relative animate-modal-pop ${isDark ? 'bg-[#11131A] border border-gray-800' : 'bg-white border border-gray-100'}`} onClick={e => e.stopPropagation()}>
            <button onClick={() => setApplyingJob(null)} className={`absolute top-4 right-4 p-2 rounded-full transition-transform hover:scale-105 ${isDark ? 'bg-gray-800 text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-500 hover:text-gray-900'}`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            
            <h2 className="text-2xl font-black font-syne mb-2 leading-tight">Postuler à la mission</h2>
            <p className="text-sm font-bold text-[var(--accent)] mb-6 truncate">"{applyingJob.title}"</p>

            <form onSubmit={handleApply} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-60 mb-2">Lettre de motivation / Pitch</label>
                <textarea 
                  placeholder="Bonjour ! Je suis très intéressé(e) par votre projet parce que..." 
                  value={coverLetter} 
                  onChange={(e) => setCoverLetter(e.target.value)} 
                  required 
                  rows="6" 
                  className={`w-full p-4 rounded-2xl border focus:outline-none focus:ring-2 focus:border-[#14A800] text-sm resize-none transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white shadow-inner' : 'bg-gray-50 border-gray-200 text-gray-900 shadow-inner'}`}
                />
                <p className={`text-[10px] mt-2 opacity-50 font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Le client verra votre profil FSM (Filière, Niveau, et Badges) ainsi que ce message.</p>
              </div>
              
              <button type="submit" disabled={isSubmittingApp || !coverLetter.trim()} className="w-full mt-2 bg-[#14A800] disabled:opacity-50 text-white py-4 rounded-xl font-black transition-all hover:brightness-110 active:scale-95 shadow-lg shadow-[#14A800]/20 flex items-center justify-center">
                {isSubmittingApp ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Envoyer ma candidature'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* FEED CONTAINER (With transform animations) */}
      <div className="h-full w-full flex flex-col p-6 lg:p-10 max-w-7xl mx-auto animate-smooth-appear overflow-y-auto custom-scrollbar relative">
        <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b pb-8 border-dashed border-gray-800/20">
          <div>
            <button onClick={() => setActiveCategory(null)} className="text-xs font-bold opacity-50 hover:opacity-100 hover:text-[var(--accent)] mb-4 flex items-center gap-2 transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              Changer de catégorie
            </button>
            <h1 className="text-3xl font-black font-syne">
              Missions en <span className="text-[var(--accent)]">{activeCategory}</span>
            </h1>
            <p className={`text-sm mt-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Explorez les meilleures annonces postées par les étudiants.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input 
              type="text" placeholder="Rechercher un mot-clé..." value={search} onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-10 pr-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:border-[var(--accent)] text-sm transition-all ${isDark ? 'bg-[#11131A] border-gray-800 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
            />
          </div>
        </header>

        {/* JOB GRID */}
        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div></div>
        ) : filteredJobs.length === 0 ? (
          <div className="text-center py-20 opacity-40 font-medium">Aucune mission trouvée pour cette recherche.</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
            {filteredJobs.map(job => (
              <article key={job.id} className={`flex flex-col p-6 lg:p-8 rounded-[1.5rem] border transition-all hover:shadow-lg group ${isDark ? 'bg-[#11131A] border-gray-800/60 hover:border-gray-700' : 'bg-white border-gray-200 shadow-sm hover:border-[var(--accent)]/30'}`}>
                
                <div className="mb-4">
                  <h2 className="text-xl font-bold font-syne mb-3 group-hover:text-[var(--accent)] transition-colors leading-tight line-clamp-2">
                    {job.title}
                  </h2>
                  <div className="flex items-center gap-3 text-xs font-medium">
                    <span className="bg-blue-500 text-white px-2.5 py-0.5 rounded-full font-bold">New</span>
                    <span className={`opacity-60 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Prix Fixe • Par {job.profiles?.full_name}</span>
                  </div>
                </div>

                <div className="flex items-center gap-8 mb-5">
                  <div>
                    <div className="flex items-center gap-1.5 opacity-60 mb-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      <span className="text-xs font-bold uppercase">Budget</span>
                    </div>
                    <span className="text-lg font-black text-[var(--accent)]">{job.budget} DT</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 opacity-60 mb-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                      <span className="text-xs font-bold uppercase">Niveau</span>
                    </div>
                    <span className="text-sm font-bold">{job.experience}</span>
                  </div>
                </div>

                <p className={`text-sm leading-relaxed mb-6 line-clamp-3 flex-grow ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {job.description}
                </p>

                <div className="flex flex-wrap gap-2 mb-6">
                  {job.tags.map(tag => (
                    <span key={tag} className={`px-3 py-1 rounded-full text-xs font-medium ${isDark ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-auto pt-4 border-t border-gray-800/10">
                  <button 
                    onClick={() => setApplyingJob(job)} 
                    className={`w-fit px-6 py-2.5 rounded-full text-sm font-bold transition-all active:scale-95 ${isDark ? 'bg-[#14A800] text-white hover:bg-[#14A800]/90' : 'bg-[#14A800] text-white hover:bg-[#14A800]/90 shadow-md'}`}
                  >
                    Postuler
                  </button>
                </div>

              </article>
            ))}
          </div>
        )}
      </div>
    </>
  )
}