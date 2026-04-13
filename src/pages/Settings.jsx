import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'

export default function Settings() {
  const { user, profile, setProfile } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'
  
  const [loading, setLoading] = useState(true)
  
  // UI State
  const [activeTab, setActiveTab] = useState('verification') // 'verification', 'security', 'subscription', 'preferences'

  // Verification State
  const [verificationStatus, setVerificationStatus] = useState(null)
  const [reason, setReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Security State
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' })

  // Subscription State
  const [isCancelling, setIsCancelling] = useState(false)

  useEffect(() => {
    if (!user) return

    const fetchSettingsData = async () => {
      // CRITICAL FIX: Use maybeSingle() instead of single() to prevent 406 console errors
      const { data: requestData } = await supabase
        .from('verification_requests')
        .select('status, reason')
        .eq('user_id', user.id)
        .maybeSingle() 
      
      if (profile?.is_verified) {
        setVerificationStatus('approved')
      } else if (requestData) {
        setVerificationStatus(requestData.status)
      }
      
      setLoading(false)
    }

    fetchSettingsData()
  }, [user, profile])

  // --- ACTIONS ---

  const handleRequestVerification = async (e) => {
    e.preventDefault()
    if (!reason.trim()) return
    setIsSubmitting(true)
    const { error } = await supabase.from('verification_requests').insert([{ user_id: user.id, reason: reason }])
    if (!error) setVerificationStatus('pending')
    else alert("Erreur: " + error.message)
    setIsSubmitting(false)
  }

  const handleResetRequest = async () => {
    await supabase.from('verification_requests').delete().eq('user_id', user.id)
    setVerificationStatus(null)
    setReason('')
  }

  const handleSendResetLink = async () => {
    setPasswordLoading(true)
    setPasswordMessage({ type: '', text: '' })

    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    
    if (error) {
      setPasswordMessage({ type: 'error', text: "Erreur lors de l'envoi: " + error.message })
    } else {
      setPasswordMessage({ type: 'success', text: 'Un lien de réinitialisation sécurisé a été envoyé à votre adresse email.' })
    }
    setPasswordLoading(false)
  }

  // --- NEW: Cancel Subscription Logic ---
  const handleCancelSubscription = async () => {
    if (!window.confirm("Voulez-vous vraiment résilier votre abonnement ? Vous repasserez au forfait Gratuit (10 requêtes par jour).")) return
    setIsCancelling(true)

    const { error } = await supabase.from('profiles').update({
      subscription_plan: 'free',
      ai_credits: 10
    }).eq('id', user.id)

    if (!error) {
      setProfile({ ...profile, subscription_plan: 'free', ai_credits: 10 })
      alert("Votre abonnement a été résilié avec succès.")
    } else {
      alert("Erreur lors de la résiliation.")
    }
    setIsCancelling(false)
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
      
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full flex flex-col md:flex-row gap-8 animate-smooth-appear">
        
        {/* --- SETTINGS SIDEBAR --- */}
        <aside className="w-full md:w-64 flex-shrink-0 flex flex-col gap-2">
          <div className="mb-6 px-3">
            <h1 className="text-3xl font-bold font-syne">Paramètres</h1>
            <p className="opacity-60 text-sm mt-1">Gérez votre compte FSM.</p>
          </div>

          <button 
            onClick={() => setActiveTab('verification')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${activeTab === 'verification' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Vérification
          </button>

          <button 
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${activeTab === 'security' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            Sécurité
          </button>

          {/* NEW: Subscription Tab */}
          <button 
            onClick={() => setActiveTab('subscription')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${activeTab === 'subscription' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            Abonnement
          </button>

          <button 
            onClick={() => setActiveTab('preferences')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${activeTab === 'preferences' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            Préférences
          </button>
        </aside>

        {/* --- MAIN CONTENT AREA --- */}
        <div className="flex-1 flex flex-col gap-6">
          
          {/* TAB 1: VERIFICATION */}
          {activeTab === 'verification' && (
            <div className={`p-6 sm:p-8 rounded-3xl border transition-all animate-smooth-appear ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
              <div className="flex items-center gap-4 mb-6">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${verificationStatus === 'approved' ? 'bg-[var(--accent-dim)] text-[var(--accent)]' : isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold font-syne">Badge de Vérification</h2>
                  <p className="opacity-60 text-sm">Demandez un badge officiel pour votre profil.</p>
                </div>
              </div>

              {verificationStatus === 'approved' ? (
                <div className="p-4 rounded-2xl bg-[var(--accent-dim)] border border-[var(--accent)]/20 flex items-start gap-3">
                  <svg className="w-5 h-5 text-[var(--accent)] mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                  <div>
                    <p className="font-bold text-[var(--accent)] text-sm mb-1">Votre compte est vérifié</p>
                    <p className="text-xs opacity-70">Vous possédez le badge de vérification officiel d'UniPlatform. Ce badge est visible sur votre profil et vos publications.</p>
                  </div>
                </div>
              ) : verificationStatus === 'pending' ? (
                <div className="flex flex-col gap-4">
                  <div className={`p-4 rounded-2xl border ${isDark ? 'bg-gray-800/40 border-gray-700' : 'bg-gray-50 border-gray-200'} flex items-start gap-3`}>
                    <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin flex-shrink-0 mt-0.5"></div>
                    <div>
                      <p className="font-bold text-sm mb-1">Demande en cours d'examen</p>
                      <p className="text-xs opacity-70">Votre demande a été envoyée aux administrateurs. Vous recevrez une réponse sous peu.</p>
                    </div>
                  </div>
                  <button 
                    onClick={handleResetRequest}
                    className={`self-start px-5 py-2.5 rounded-xl font-bold text-sm transition-all active:scale-95 ${isDark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-200/60 text-gray-600 hover:bg-gray-300/60'}`}
                  >
                    Annuler la demande
                  </button>
                </div>
              ) : verificationStatus === 'rejected' ? (
                 <div className="flex flex-col gap-4">
                   <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                     <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                     <div>
                       <p className="font-bold text-red-500 text-sm mb-1">Demande refusée</p>
                       <p className="text-xs text-red-400">Votre demande de vérification a été refusée par l'administration. Vous pouvez soumettre une nouvelle demande.</p>
                     </div>
                   </div>
                   <button 
                     onClick={handleResetRequest}
                     className={`self-start px-5 py-2.5 rounded-xl font-bold text-sm transition-all active:scale-95 ${isDark ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                   >
                     Faire une nouvelle demande
                   </button>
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
          )}

          {/* TAB 2: SECURITY */}
          {activeTab === 'security' && (
            <div className={`p-6 sm:p-8 rounded-3xl border transition-all animate-smooth-appear ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
              <div className="flex items-center gap-4 mb-6">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold font-syne">Mot de passe</h2>
                  <p className="opacity-60 text-sm">Gérez la sécurité de votre compte.</p>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                <p className="text-sm opacity-80 leading-relaxed">
                  Pour des raisons de sécurité, la modification de votre mot de passe s'effectue via un lien de réinitialisation unique. Ce lien sera envoyé directement à votre adresse email : <br/>
                  <strong className="text-[var(--accent)]">{user?.email}</strong>
                </p>

                {passwordMessage.text && (
                  <div className={`p-3 rounded-xl text-sm font-medium ${passwordMessage.type === 'error' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'}`}>
                    {passwordMessage.text}
                  </div>
                )}

                <div className="flex justify-start mt-2">
                  <button 
                    onClick={handleSendResetLink} 
                    disabled={passwordLoading} 
                    className="bg-[var(--accent)] hover:brightness-110 active:scale-95 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-[var(--accent-glow)] flex items-center justify-center min-w-[240px]"
                  >
                    {passwordLoading ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                        Recevoir le lien de réinitialisation
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* NEW TAB: SUBSCRIPTION */}
          {activeTab === 'subscription' && (
            <div className={`p-6 sm:p-8 rounded-3xl border transition-all animate-smooth-appear ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
              <div className="flex items-center gap-4 mb-8">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-600'}`}>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold font-syne">Abonnement IA</h2>
                  <p className="opacity-60 text-sm">Gérez votre forfait UniAssistant et vos crédits.</p>
                </div>
              </div>

              <div className={`p-6 rounded-2xl border ${isDark ? 'bg-[#07090F] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                  <div>
                    <p className="text-sm opacity-60 font-bold uppercase tracking-wider mb-1">Forfait actuel</p>
                    <div className="flex items-center gap-3">
                      <p className="text-3xl font-black font-syne capitalize text-[var(--accent)]">
                        {profile?.subscription_plan === 'promax' ? 'Pro Max' : profile?.subscription_plan || 'Gratuit'}
                      </p>
                      {(!profile?.subscription_plan || profile?.subscription_plan === 'free') && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-500/10 text-gray-500">Limité</span>
                      )}
                    </div>
                  </div>
                  <div className="md:text-right">
                    <p className="text-sm opacity-60 font-bold uppercase tracking-wider mb-1">Énergie restante</p>
                    <p className="text-3xl font-black">
                      {profile?.ai_credits || 0} 
                      <span className="text-[var(--accent)] ml-1">⚡</span>
                    </p>
                  </div>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3">
                  <button 
                    onClick={() => navigate('/pricing')}
                    className="flex-1 bg-[var(--accent)] hover:brightness-110 active:scale-95 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-[var(--accent-glow)] flex items-center justify-center"
                  >
                    Voir les forfaits
                  </button>

                  {profile?.subscription_plan && profile?.subscription_plan !== 'free' && (
                    <button 
                      onClick={handleCancelSubscription}
                      disabled={isCancelling}
                      className={`flex-1 px-6 py-3 rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center ${isDark ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                    >
                      {isCancelling ? (
                        <div className="w-5 h-5 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        'Résilier mon abonnement'
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PREFERENCES */}
          {activeTab === 'preferences' && (
            <div className={`p-6 sm:p-8 rounded-3xl border transition-all animate-smooth-appear ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
              <div className="flex items-center gap-4 mb-8">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /></svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold font-syne">Préférences</h2>
                  <p className="opacity-60 text-sm">Personnalisez votre expérience.</p>
                </div>
              </div>

              <div className={`flex items-center justify-between p-4 rounded-2xl border ${isDark ? 'bg-[#07090F] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-gray-800 text-gray-300' : 'bg-white text-gray-600 shadow-sm'}`}>
                    {isDark ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-sm">Thème Sombre</p>
                    <p className="text-xs opacity-60">Protégez vos yeux la nuit.</p>
                  </div>
                </div>

                <button 
                  onClick={toggle}
                  className={`w-12 h-6 rounded-full transition-colors relative flex items-center px-1 focus:outline-none ${isDark ? 'bg-[var(--accent)]' : 'bg-gray-300'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-300 ${isDark ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </button>
              </div>

            </div>
          )}

        </div>
      </main>
    </div>
  )
}