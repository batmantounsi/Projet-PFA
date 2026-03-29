import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom' // 👈 Added this for routing
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function Freelance() {
  const { user } = useAuth()
  const navigate = useNavigate() // 
  
 
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [budget, setBudget] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

 
  const [jobs, setJobs] = useState([])
  const [fetching, setFetching] = useState(true)

  
  useEffect(() => {
    fetchJobs()

    const channel = supabase
      .channel('freelance_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'freelance_jobs' }, () => {
        fetchJobs()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const fetchJobs = async () => {
    setFetching(true)
    const { data, error } = await supabase
      .from('freelance_jobs')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false })

    if (!error) setJobs(data)
    setFetching(false)
  }

  
  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    if (!title.trim() || !description.trim() || !budget) {
      setMessage({ type: 'error', text: 'Veuillez remplir tous les champs.' })
      setLoading(false)
      return
    }

    const { error } = await supabase.from('freelance_jobs').insert([{
      user_id: user.id, title: title.trim(), description: description.trim(), budget: parseFloat(budget)
    }])

    if (error) {
      setMessage({ type: 'error', text: "Une erreur est survenue." })
    } else {
      setMessage({ type: 'success', text: 'Mission publiée !' })
      setTitle(''); setDescription(''); setBudget('')
    }
    setLoading(false)
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      
      {/* HEADER */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-syne text-purple-500 mb-2">Espace Freelance</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Proposez vos services ou trouvez des étudiants pour réaliser vos petites missions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: THE FORM */}
        <div className="lg:col-span-1">
          <div className="bg-white/50 dark:bg-[#0f1219]/60 backdrop-blur-md border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg sticky top-24">
            <h2 className="text-xl font-bold font-syne text-gray-900 dark:text-white mb-4">Publier une Mission</h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titre..." className="px-3 py-2 rounded-xl bg-white dark:bg-black/20 border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-purple-500 text-gray-900 dark:text-white" />
              <input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Budget (DT)..." className="px-3 py-2 rounded-xl bg-white dark:bg-black/20 border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-purple-500 text-gray-900 dark:text-white" />
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description..." rows="3" className="px-3 py-2 rounded-xl bg-white dark:bg-black/20 border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-purple-500 text-gray-900 dark:text-white resize-none" />
              {message.text && <div className={`p-2 rounded-xl text-sm ${message.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>{message.text}</div>}
              <button type="submit" disabled={loading} className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-2 rounded-xl transition-colors disabled:opacity-50">
                {loading ? 'Publication...' : 'Publier'}
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: THE JOB BOARD */}
        <div className="lg:col-span-2">
          <div className="bg-white/50 dark:bg-[#0f1219]/60 backdrop-blur-md border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg min-h-[500px]">
            <h2 className="text-xl font-bold font-syne text-gray-900 dark:text-white mb-6">Missions Disponibles 💼</h2>
            
            {fetching ? <div className="flex justify-center py-10"><div className="uni-spinner" /></div> : jobs.length === 0 ? <p className="text-center text-gray-500 py-10">Aucune mission.</p> : (
              <div className="flex flex-col gap-4">
                {jobs.map((job) => (
                  <div key={job.id} className="p-5 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/40 dark:bg-black/20 group">
                    
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-purple-500">{job.title}</h3>
                        <p className="text-sm text-gray-500">Par <span className="font-semibold text-gray-700 dark:text-gray-300">{job.profiles?.full_name || 'Étudiant'}</span></p>
                      </div>
                      <span className="text-lg font-bold text-green-600 bg-green-100 dark:bg-green-900/30 px-3 py-1 rounded-xl">{job.budget} DT</span>
                    </div>
                    
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 whitespace-pre-wrap">{job.description}</p>
                    
                    <div className="flex justify-between items-center text-xs border-t border-gray-100 dark:border-gray-800 pt-4 mt-2">
                      <span className="text-gray-500">Il y a {Math.round((new Date() - new Date(job.created_at)) / (1000 * 60 * 60 * 24))} jours</span>
                      
                      {/* 👇 HERE IS THE MESSAGE BUTTON 👇 */}
                      {user.id !== job.user_id && (
                        <button 
                          onClick={() => navigate('/messages', { state: { newContact: { id: job.user_id, full_name: job.profiles?.full_name || 'Étudiant' } } })}
                          className="px-4 py-2 bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400 font-bold rounded-lg hover:bg-purple-200 transition-colors"
                        >
                          Message
                        </button>
                      )}
                      {/* 👆 IT LIVES PERFECTLY INSIDE THE CARD NOW 👆 */}

                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}