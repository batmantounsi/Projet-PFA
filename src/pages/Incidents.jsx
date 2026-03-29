import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function Incidents() {
  const { user } = useAuth()
  
  
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Panne')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  
  const [incidents, setIncidents] = useState([])
  const [fetching, setFetching] = useState(true)

  
  useEffect(() => {
    fetchIncidents()

    
    const channel = supabase
      .channel('incidents_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, (payload) => {
        console.log('Changement détecté en temps réel!', payload)
        fetchIncidents() 
      })
      .subscribe()

    
    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const fetchIncidents = async () => {
    setFetching(true)
    
    const { data, error } = await supabase
      .from('incidents')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false })

    if (error) {
      console.error("Erreur lors de la récupération :", error)
    } else {
      setIncidents(data)
    }
    setFetching(false)
  }

  
  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    if (!title.trim() || !description.trim()) {
      setMessage({ type: 'error', text: 'Veuillez remplir tous les champs obligatoires.' })
      setLoading(false)
      return
    }

    const { error } = await supabase
      .from('incidents')
      .insert([
        {
          user_id: user.id,
          title: title.trim(),
          category,
          description: description.trim(),
          status: 'En attente'
        }
      ])

    if (error) {
      console.error("Erreur d'insertion:", error)
      setMessage({ type: 'error', text: "Une erreur est survenue lors de l'envoi." })
    } else {
      setMessage({ type: 'success', text: 'Votre signalement a été envoyé avec succès !' })
      setTitle('')
      setDescription('')
      setCategory('Panne')
      
    }
    
    setLoading(false)
  }

  
  const getStatusColor = (status) => {
    if (status === 'Résolu') return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-syne text-purple-500 mb-2">Signaler un Incident</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Aidez-nous à améliorer la faculté en signalant les pannes, absences ou autres problèmes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
       
        <div className="lg:col-span-1">
          <div className="bg-white/50 dark:bg-[#0f1219]/60 backdrop-blur-md border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg sticky top-24">
            <h2 className="text-xl font-bold font-syne text-gray-900 dark:text-white mb-4">Nouveau Signalement</h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Titre *</label>
                <input 
                  type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Projecteur en panne en amphi A"
                  className="px-3 py-2 rounded-xl bg-white dark:bg-black/20 border border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Catégorie *</label>
                <select 
                  value={category} onChange={(e) => setCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-black/20 border border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all text-gray-900 dark:text-white appearance-none"
                >
                  <option value="Panne">Panne matérielle</option>
                  <option value="Absence">Absence enseignant</option>
                  <option value="Infrastructure">Infrastructure</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Description *</label>
                <textarea 
                  value={description} onChange={(e) => setDescription(e.target.value)}
                  placeholder="Détails..." rows="3"
                  className="px-3 py-2 rounded-xl bg-white dark:bg-black/20 border border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all text-gray-900 dark:text-white resize-none"
                />
              </div>

              {message.text && (
                <div className={`p-3 rounded-xl text-sm font-medium ${message.type === 'error' ? 'bg-red-100 text-red-600 dark:bg-red-900/30' : 'bg-green-100 text-green-600 dark:bg-green-900/30'}`}>
                  {message.text}
                </div>
              )}

              <button 
                type="submit" disabled={loading}
                className="mt-2 w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-2 rounded-xl transition-colors disabled:opacity-50"
              >
                {loading ? 'Envoi...' : 'Signaler'}
              </button>
            </form>
          </div>
        </div>

        
        <div className="lg:col-span-2">
          <div className="bg-white/50 dark:bg-[#0f1219]/60 backdrop-blur-md border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg min-h-[500px]">
            <h2 className="text-xl font-bold font-syne text-gray-900 dark:text-white mb-6 flex items-center gap-2">
              Radar des Incidents 📡
            </h2>

            {fetching ? (
              <div className="flex justify-center py-10">
                <div className="uni-spinner" /> 
              </div>
            ) : incidents.length === 0 ? (
              <p className="text-center text-gray-500 dark:text-gray-400 py-10">
                Aucun incident signalé pour le moment. Tout va bien ! 🎉
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {incidents.map((incident) => (
                  <div key={incident.id} className="p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/40 dark:bg-black/20 hover:border-purple-500/50 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                        {incident.title}
                      </h3>
                      <span className={`text-xs font-bold px-3 py-1 rounded-full ${getStatusColor(incident.status)}`}>
                        {incident.status}
                      </span>
                    </div>
                    
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-4">
                      {incident.description}
                    </p>
                    
                    <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 border-t border-gray-100 dark:border-gray-800 pt-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-md">
                          {incident.category}
                        </span>
                        <span>• Signalé par {incident.profiles?.full_name || 'Étudiant'}</span>
                      </div>
                      <span>
                        {new Date(incident.created_at).toLocaleDateString('fr-FR', {
                          day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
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