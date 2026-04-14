import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

export default function FreelanceClient() {
  const { user } = useAuth()
  const { theme } = useTheme()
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

  useEffect(() => {
    fetchMyJobs()
    const sub = supabase.channel('my-jobs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs', filter: `author_id=eq.${user?.id}` }, fetchMyJobs)
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [user])

  async function fetchMyJobs() {
    if (!user) return
    const { data, error } = await supabase.from('jobs').select('*').eq('author_id', user.id).order('created_at', { ascending: false })
    if (!error) setMyJobs(data || [])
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
    }
    setIsSubmitting(false)
  }

  async function handleDelete(jobId) {
    if (!window.confirm("Delete this mission permanently?")) return
    await supabase.from('jobs').delete().eq('id', jobId)
  }

  // Calculate Total Budget Spent/Committed
  const totalBudget = myJobs.reduce((acc, job) => acc + (job.budget || 0), 0)

  return (
    <div className="h-full w-full flex flex-col lg:flex-row gap-6 p-6 lg:p-8 max-w-7xl mx-auto animate-smooth-appear">
      
      {/* ========================================= */}
      {/* CENTER COLUMN: The Management Suite */}
      {/* ========================================= */}
      <div className="flex-1 flex flex-col min-w-0">
        
        <header className="mb-8">
          <h1 className="text-3xl font-black font-syne mb-1">Talent Studio</h1>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Manage your active missions and recruit campus talent.</p>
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
                  <h3 className="font-bold font-syne text-lg">Post a New Mission</h3>
                  <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Find the perfect student for your project.</p>
                </div>
              </div>
              <svg className="w-5 h-5 opacity-40 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 animate-smooth-appear">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold font-syne text-lg">Mission Details</h3>
                <button type="button" onClick={() => setIsPosting(false)} className="text-xs font-bold opacity-50 hover:opacity-100">Cancel</button>
              </div>
              
              <input type="text" placeholder="Mission Title (e.g., E-commerce Website UI)" value={title} onChange={(e) => setTitle(e.target.value)} required className={`w-full p-4 rounded-xl border focus:outline-none focus:ring-2 focus:border-[var(--accent)] text-sm transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
              
              <div className="flex gap-4">
                <input type="number" placeholder="Budget (DT)" value={budget} onChange={(e) => setBudget(e.target.value)} required min="0" className={`w-1/2 p-4 rounded-xl border focus:outline-none focus:ring-2 focus:border-[var(--accent)] text-sm transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={`w-1/2 p-4 rounded-xl border focus:outline-none focus:ring-2 focus:border-[var(--accent)] text-sm transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}>
                  <option value="Développement">Development</option>
                  <option value="Design">Design</option>
                  <option value="Rédaction">Writing</option>
                  <option value="Soutien">Tutoring</option>
                  <option value="Autre">Other</option>
                </select>
              </div>

              <textarea placeholder="Describe exactly what you need..." value={description} onChange={(e) => setDescription(e.target.value)} required rows="3" className={`w-full p-4 rounded-xl border focus:outline-none focus:ring-2 focus:border-[var(--accent)] text-sm resize-none transition-all ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
              
              <button type="submit" disabled={isSubmitting} className="w-full bg-[var(--accent)] text-white py-4 rounded-xl font-black transition-all hover:brightness-110 active:scale-95 mt-2">
                {isSubmitting ? 'Publishing...' : 'Publish Mission'}
              </button>
            </form>
          )}
        </div>

        {/* Active Projects List */}
        <h2 className="text-sm font-bold uppercase tracking-widest opacity-50 mb-4">Your Active Projects</h2>
        <div className="flex flex-col gap-4 pb-20 overflow-y-auto pr-2 custom-scrollbar">
          {loading ? (
             <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div></div>
          ) : myJobs.length === 0 ? (
            <div className={`p-10 rounded-[1.5rem] text-center border-2 border-dashed ${isDark ? 'border-gray-800 bg-[#11131A]' : 'border-gray-200 bg-white'}`}>
              <p className="font-medium opacity-60">No active missions.</p>
              <p className="text-sm opacity-40 mt-1">Post a mission to start receiving proposals.</p>
            </div>
          ) : (
            myJobs.map((job) => (
              <article key={job.id} className={`p-6 rounded-[1.5rem] border transition-all ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold font-syne group-hover:text-[var(--accent)]">{job.title}</h3>
                    <span className={`text-[10px] font-black uppercase tracking-widest opacity-60 mt-1 block`}>{job.category}</span>
                  </div>
                  <span className="text-lg font-black text-emerald-500">{job.budget} DT</span>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-gray-800/10 mt-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-xs font-bold opacity-70">Receiving Proposals</span>
                  </div>
                  <div className="flex gap-2">
                    <button className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10'}`}>
                      View Applicants (0)
                    </button>
                    <button onClick={() => handleDelete(job.id)} className="px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl text-xs font-bold transition-all">
                      Close Mission
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      {/* ========================================= */}
      {/* RIGHT COLUMN: The Intelligence Widget */}
      {/* ========================================= */}
      <aside className="w-full lg:w-80 shrink-0 flex flex-col gap-6">
        
        {/* Widget 1: Project Health */}
        <div className={`p-6 rounded-[1.5rem] border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
          <h3 className="font-bold text-sm mb-5 flex items-center gap-2">
            <svg className="w-4 h-4 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            Workspace Overview
          </h3>
          
          <div className="flex flex-col gap-4">
            <div className={`p-4 rounded-xl flex justify-between items-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
              <span className="text-xs font-bold opacity-60 uppercase">Active Missions</span>
              <span className="text-xl font-black text-[var(--accent)]">{myJobs.length}</span>
            </div>
            <div className={`p-4 rounded-xl flex justify-between items-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
              <span className="text-xs font-bold opacity-60 uppercase">Total Committed</span>
              <span className="text-xl font-black text-emerald-500">{totalBudget} DT</span>
            </div>
          </div>
        </div>

        {/* Widget 2: Featured Talent (Static Preview) */}
        <div className={`p-6 rounded-[1.5rem] border ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-200 shadow-sm'}`}>
          <h3 className="font-bold text-sm mb-4">Discover Talent</h3>
          <p className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Top rated freelancers looking for work.</p>
          
          <div className="flex flex-col gap-3">
            {[1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 group cursor-pointer">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=Talent${i}`} className="w-10 h-10 rounded-full bg-[var(--accent-dim)]" />
                <div>
                  <h4 className="text-sm font-bold group-hover:text-[var(--accent)] transition-colors">Student Talent</h4>
                  <span className="text-[10px] opacity-50">Full-Stack Developer</span>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-4 py-2 text-xs font-bold text-[var(--accent)] hover:underline">View All Profiles</button>
        </div>

      </aside>
    </div>
  )
}