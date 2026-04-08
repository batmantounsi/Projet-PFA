import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'

export default function Settings() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  
  // Verification State
  const [verificationStatus, setVerificationStatus] = useState(null) // null, 'pending', 'rejected', 'approved'
  const [reason, setReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!user) return

    const fetchSettingsData = async () => {
      // 1. Fetch Profile (to check if already verified)
      const { data: profileData } = await supabase
        .from('profiles')
        .select('is_verified')
        .eq('id', user.id)
        .single()
      
      setProfile(profileData)

      // 2. Fetch existing verification request
      const { data: requestData } = await supabase
        .from('verification_requests')
        .select('status, reason')
        .eq('user_id', user.id)
        .single()
      
      if (profileData?.is_verified) {
        setVerificationStatus('approved')
      } else if (requestData) {
        setVerificationStatus(requestData.status)
      }
      
      setLoading(false)
    }

    fetchSettingsData()
  }, [user])

  const handleRequestVerification = async (e) => {
    e.preventDefault()
    if (!reason.trim()) return
    setIsSubmitting(true)

    const { error } = await supabase
      .from('verification_requests')
      .insert([{ user_id: user.id, reason: reason }])

    if (!error) {
      setVerificationStatus('pending')
    } else {
      alert("Erreur lors de l'envoi de la demande: " + error.message)
    }
    setIsSubmitting(false)
  }

  if (loading) {
    return (
      <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
        <Navbar />
        <div className="flex justify-center py-20"><div className="animate-pulse opacity-50 font-bold">Chargement des paramètres...</div></div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />
      
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 w-full animate-smooth-appear">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-syne mb-2">Paramètres</h1>
          <p className="opacity-60 text-sm">Gérez vos préférences et paramètres de compte.</p>
        </div>

        <div className="flex flex-col gap-6">
          
          {/* --- VERIFICATION CARD --- */}
          <div className={`p-6 sm:p-8 rounded-3xl border transition-all ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
            <div className="flex items-center gap-4 mb-6">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${verificationStatus === 'approved' ? 'bg-[var(--accent-dim)] text-[var(--accent)]' : isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <div>
                <h2 className="text-xl font-bold font-syne">Badge de Vérification</h2>
                <p className="opacity-60 text-sm">Demandez un badge officiel pour votre profil.</p>
              </div>
            </div>

            {verificationStatus === 'approved' ? (
              <div className="p-4 rounded-2xl bg-[var(--accent-dim)] border border-[var(--accent)]/20 flex items-start gap-3">
                <svg className="w-5 h-5 text-[var(--accent)] mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                <div>
                  <p className="font-bold text-[var(--accent)] text-sm mb-1">Votre compte est vérifié</p>
                  <p className="text-xs opacity-70">Vous possédez le badge de vérification officiel d'UniPlatform. Ce badge est visible sur votre profil et vos publications.</p>
                </div>
              </div>
            ) : verificationStatus === 'pending' ? (
              <div className={`p-4 rounded-2xl border ${isDark ? 'bg-gray-800/40 border-gray-700' : 'bg-gray-50 border-gray-200'} flex items-start gap-3`}>
                <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin flex-shrink-0 mt-0.5"></div>
                <div>
                  <p className="font-bold text-sm mb-1">Demande en cours d'examen</p>
                  <p className="text-xs opacity-70">Votre demande a été envoyée aux administrateurs. Vous recevrez une réponse sous peu.</p>
                </div>
              </div>
            ) : verificationStatus === 'rejected' ? (
               <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                 <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                 <div>
                   <p className="font-bold text-red-500 text-sm mb-1">Demande refusée</p>
                   <p className="text-xs text-red-400">Votre demande de vérification a été refusée par l'administration. Assurez-vous de fournir des informations valides si vous soumettez une nouvelle demande.</p>
                 </div>
               </div>
            ) : (
              <form onSubmit={handleRequestVerification} className="flex flex-col gap-4 mt-2">
                <p className="text-sm opacity-80 mb-2 leading-relaxed">
                  Pour obtenir le badge vérifié, veuillez expliquer brièvement pourquoi votre compte nécessite cette distinction (ex: Membre du conseil étudiant, Professeur, Créateur de contenu FSM).
                </p>
                <textarea 
                  placeholder="Expliquez votre rôle ou statut..." 
                  value={reason} 
                  onChange={e => setReason(e.target.value)} 
                  rows={3}
                  required
                  className={`w-full p-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-[var(--accent-dim)] focus:border-[var(--accent)] transition resize-none text-sm ${isDark ? 'bg-[#07090F] border-gray-800 text-white placeholder-gray-600' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'}`}
                />
                <div className="flex justify-end">
                  <button type="submit" disabled={isSubmitting || !reason.trim()} className="bg-[var(--accent)] hover:brightness-110 active:scale-95 disabled:opacity-50 text-white px-6 py-2.5 rounded-full font-bold transition-all shadow-lg shadow-[var(--accent-glow)] flex items-center justify-center min-w-[140px]">
                    {isSubmitting ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Soumettre'}
                  </button>
                </div>
              </form>
            )}
          </div>
          
          {/* Placeholder for future settings */}
          <div className={`p-6 sm:p-8 rounded-3xl border flex items-center justify-center py-12 text-center transition-all opacity-50 ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100'}`}>
            <p className="text-sm font-bold uppercase tracking-widest">Plus d'options bientôt</p>
          </div>

        </div>
      </main>
    </div>
  )
}