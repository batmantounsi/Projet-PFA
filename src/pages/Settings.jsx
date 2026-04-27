import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { BADGES } from '../constants/Badges'

const DEVICE_STORAGE_KEY = 'uniplatform_call_devices'
const isDesktopApp = window.location.protocol === 'file:' || window.electronAPI !== undefined

export default function Settings() {
  const { user, profile, setProfile } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'
  
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('verification')

  const [verificationStatus, setVerificationStatus] = useState(null)
  const [reason, setReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' })

  const [isCancelling, setIsCancelling] = useState(false)
  const [devices, setDevices] = useState({ audioinput: [], audiooutput: [], videoinput: [] })
  const [selectedDevices, setSelectedDevices] = useState({ audioinput: '', audiooutput: '', videoinput: '' })
  const [deviceMessage, setDeviceMessage] = useState({ type: '', text: '' })
  const [deviceLoading, setDeviceLoading] = useState(false)

  const refreshDevices = useCallback(async (requestAccess = false) => {
    if (!isDesktopApp || !navigator.mediaDevices?.enumerateDevices) return

    setDeviceLoading(true)
    setDeviceMessage({ type: '', text: '' })

    try {
      let permissionStream = null
      if (requestAccess) {
        permissionStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
      }

      const list = await navigator.mediaDevices.enumerateDevices()
      const grouped = {
        audioinput: list.filter(device => device.kind === 'audioinput'),
        audiooutput: list.filter(device => device.kind === 'audiooutput'),
        videoinput: list.filter(device => device.kind === 'videoinput')
      }

      setDevices(grouped)
      setSelectedDevices(prev => ({
        audioinput: prev.audioinput || grouped.audioinput[0]?.deviceId || '',
        audiooutput: prev.audiooutput || grouped.audiooutput[0]?.deviceId || '',
        videoinput: prev.videoinput || grouped.videoinput[0]?.deviceId || ''
      }))

      permissionStream?.getTracks().forEach(track => track.stop())
      if (requestAccess) {
        setDeviceMessage({ type: 'success', text: 'Périphériques détectés avec succès.' })
      }
    } catch (error) {
      setDeviceMessage({
        type: 'error',
        text: error?.name === 'NotAllowedError'
          ? 'Permission micro/caméra refusée.'
          : 'Impossible de lire les périphériques.'
      })
    } finally {
      setDeviceLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user) return

    const fetchSettingsData = async () => {
      // Fetch latest profile data to ensure XP/Credits are synced
      const { data: freshProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
        
      if (freshProfile) {
        setProfile(freshProfile)
      }

      const { data: requestData } = await supabase
        .from('verification_requests')
        .select('status, reason')
        .eq('user_id', user.id)
        .maybeSingle() 
      
      if (freshProfile?.is_verified) {
        setVerificationStatus('approved')
      } else if (requestData) {
        setVerificationStatus(requestData.status)
      }
      
      setLoading(false)
    }

    fetchSettingsData()
  }, [user, setProfile])

  useEffect(() => {
    if (!isDesktopApp) return

    const savedDevices = localStorage.getItem(DEVICE_STORAGE_KEY)
    if (savedDevices) {
      try {
        setSelectedDevices(JSON.parse(savedDevices))
      } catch {
        localStorage.removeItem(DEVICE_STORAGE_KEY)
      }
    }

    refreshDevices(false)
  }, [refreshDevices])

  useEffect(() => {
    if (!isDesktopApp) return
    localStorage.setItem(DEVICE_STORAGE_KEY, JSON.stringify(selectedDevices))
  }, [selectedDevices])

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
      setPasswordMessage({ type: 'error', text: "Erreur: " + error.message })
    } else {
      setPasswordMessage({ type: 'success', text: 'Lien envoyé à votre adresse email.' })
    }
    setPasswordLoading(false)
  }

  const handleCancelSubscription = async () => {
    if (!window.confirm("Résilier votre abonnement ? Retour au forfait Gratuit.")) return
    setIsCancelling(true)
    const { error } = await supabase.from('profiles').update({
      subscription_plan: 'free',
      ai_credits: 10
    }).eq('id', user.id)

    if (!error) {
      setProfile({ ...profile, subscription_plan: 'free', ai_credits: 10 })
      alert("Abonnement résilié.")
    }
    setIsCancelling(false)
  }

  if (loading) return (
    <div className={`min-h-screen ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar /><div className="flex justify-center py-20 font-bold opacity-50 animate-pulse">Chargement des paramètres...</div>
    </div>
  )

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full flex flex-col md:flex-row gap-8 animate-smooth-appear">
        
        {/* --- SIDEBAR --- */}
        <aside className="w-full md:w-64 flex-shrink-0 flex flex-col gap-2">
          <div className="mb-6 px-3"><h1 className="text-3xl font-bold font-syne">Paramètres</h1></div>
          
          <button onClick={() => setActiveTab('verification')} className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'verification' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : 'opacity-60 hover:opacity-100 hover:bg-gray-500/10'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Vérification
          </button>
          
          <button onClick={() => setActiveTab('security')} className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'security' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : 'opacity-60 hover:opacity-100 hover:bg-gray-500/10'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            Sécurité
          </button>
          
          <button onClick={() => setActiveTab('subscription')} className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'subscription' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : 'opacity-60 hover:opacity-100 hover:bg-gray-500/10'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            Abonnement
          </button>

          {isDesktopApp && (
            <button onClick={() => setActiveTab('devices')} className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'devices' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : 'opacity-60 hover:opacity-100 hover:bg-gray-500/10'}`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.55-2.28A1 1 0 0121 8.62v6.76a1 1 0 01-1.45.9L15 14M9 9v3a3 3 0 006 0V6a3 3 0 00-6 0v6zm3 10v3m-4 0h8" /></svg>
              Appels
            </button>
          )}
          
          <button onClick={() => setActiveTab('preferences')} className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'preferences' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : 'opacity-60 hover:opacity-100 hover:bg-gray-500/10'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            Préférences
          </button>
        </aside>

        {/* --- TAB CONTENT --- */}
        <div className="flex-1 flex flex-col gap-6">
          
          {/* TAB: VERIFICATION */}
          {activeTab === 'verification' && (
            <div className={`p-6 sm:p-8 rounded-3xl border transition-all animate-smooth-appear ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
              <h2 className="text-xl font-bold font-syne mb-6">Badge de Vérification</h2>
              
              {verificationStatus === 'approved' ? (
                <div className="p-4 rounded-2xl bg-[var(--accent-dim)] border border-[var(--accent)]/20 flex items-start gap-3">
                  <svg className="w-5 h-5 text-[var(--accent)] mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                  <div>
                    <p className="font-bold text-[var(--accent)] text-sm mb-1">Votre compte est vérifié</p>
                    <p className="text-xs opacity-70">Vous possédez le badge de vérification officiel d'UniPlatform.</p>
                  </div>
                </div>
              ) : verificationStatus === 'pending' ? (
                <div className={`p-4 rounded-2xl border ${isDark ? 'bg-gray-800/40 border-gray-700' : 'bg-gray-50 border-gray-200'} flex items-start gap-3 mb-4`}>
                  <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin flex-shrink-0 mt-0.5"></div>
                  <div>
                    <p className="font-bold text-sm mb-1">Demande en cours d'examen</p>
                    <p className="text-xs opacity-70 mb-3">Votre demande a été envoyée aux administrateurs. Vous recevrez une réponse sous peu.</p>
                    <button onClick={handleResetRequest} className={`px-4 py-2 rounded-xl font-bold text-xs transition-all active:scale-95 ${isDark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-200/60 text-gray-600 hover:bg-gray-300/60'}`}>Annuler la demande</button>
                  </div>
                </div>
              ) : verificationStatus === 'rejected' ? (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-start gap-3 mb-4">
                  <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <div>
                    <p className="font-bold text-red-500 text-sm mb-1">Demande refusée</p>
                    <p className="text-xs text-red-400 mb-3">Votre demande a été refusée. Vous pouvez soumettre une nouvelle demande.</p>
                    <button onClick={handleResetRequest} className={`px-4 py-2 rounded-xl font-bold text-xs transition-all active:scale-95 ${isDark ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}>Faire une nouvelle demande</button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRequestVerification} className="flex flex-col gap-4 mt-2">
                  <p className="text-sm opacity-80 mb-2 leading-relaxed">
                    Pour obtenir le badge vérifié, veuillez expliquer brièvement pourquoi votre compte nécessite cette distinction.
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

          {/* TAB: SECURITY (RESTORED) */}
          {activeTab === 'security' && (
            <div className={`p-6 sm:p-8 rounded-3xl border transition-all animate-smooth-appear ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
              <h2 className="text-xl font-bold font-syne mb-6">Mot de passe & Sécurité</h2>
              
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
                    className="bg-[var(--accent)] hover:brightness-110 active:scale-95 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-[var(--accent-glow)] flex items-center justify-center"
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

          {/* TAB: SUBSCRIPTION */}
          {activeTab === 'subscription' && (
            <div className={`p-6 sm:p-8 rounded-3xl border transition-all animate-smooth-appear ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100'}`}>
              <h2 className="text-xl font-bold font-syne mb-6">Abonnement IA</h2>
              
              <div className={`p-6 rounded-2xl border mb-6 ${isDark ? 'bg-[#07090F] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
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
                  <div className="sm:text-right">
                    <p className="text-sm opacity-60 font-bold uppercase tracking-wider mb-1">Énergie restante</p>
                    <p className="text-3xl font-black">
                      {profile?.ai_credits || 0} <span className="text-[var(--accent)] ml-1">⚡</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button onClick={() => navigate('/pricing')} className="flex-1 bg-[var(--accent)] hover:brightness-110 active:scale-95 text-white py-3 rounded-xl font-bold transition-all shadow-md shadow-[var(--accent-glow)]">
                  Voir les forfaits
                </button>
                {profile?.subscription_plan && profile?.subscription_plan !== 'free' && (
                  <button onClick={handleCancelSubscription} disabled={isCancelling} className={`flex-1 py-3 rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center ${isDark ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}>
                    {isCancelling ? <div className="w-5 h-5 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div> : 'Résilier mon abonnement'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB: DEVICES - DESKTOP ONLY */}
          {isDesktopApp && activeTab === 'devices' && (
            <div className={`p-6 sm:p-8 rounded-3xl border transition-all animate-smooth-appear ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold font-syne">Appels et périphériques</h2>
                  <p className="text-sm opacity-60 mt-1">Choisissez les périphériques utilisés par les appels UniPlatform Desktop.</p>
                </div>
                <button
                  onClick={() => refreshDevices(true)}
                  disabled={deviceLoading}
                  className="px-4 py-2.5 rounded-xl bg-[var(--accent)] text-white font-bold text-sm shadow-md shadow-[var(--accent-glow)] hover:brightness-110 active:scale-95 disabled:opacity-60 transition-all"
                >
                  {deviceLoading ? 'Détection...' : 'Détecter'}
                </button>
              </div>

              {deviceMessage.text && (
                <div className={`mb-5 rounded-2xl border px-4 py-3 text-sm font-medium ${deviceMessage.type === 'error' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'}`}>
                  {deviceMessage.text}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {[
                  { kind: 'audioinput', label: 'Microphone', hint: 'Votre voix pendant les appels', icon: 'M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm7-3v1a7 7 0 01-14 0v-1m7 8v3m-4 0h8' },
                  { kind: 'videoinput', label: 'Caméra', hint: 'Votre vidéo locale', icon: 'M15 10l4.55-2.28A1 1 0 0121 8.62v6.76a1 1 0 01-1.45.9L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z' },
                  { kind: 'audiooutput', label: 'Sortie audio', hint: 'Où écouter l’appel', icon: 'M11 5 6 9H2v6h4l5 4V5zm4.54 3.46a5 5 0 010 7.07m2.83-9.9a9 9 0 010 12.73' }
                ].map(item => (
                  <div key={item.kind} className={`rounded-2xl border p-4 ${isDark ? 'bg-[#07090F] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-white text-[var(--accent)] shadow-sm'}`}>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
                        </svg>
                      </div>
                      <div>
                        <p className="font-bold text-sm">{item.label}</p>
                        <p className="text-xs opacity-60">{item.hint}</p>
                      </div>
                    </div>
                    <select
                      value={selectedDevices[item.kind] || ''}
                      onChange={(e) => setSelectedDevices(prev => ({ ...prev, [item.kind]: e.target.value }))}
                      className={`w-full rounded-xl border px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[var(--accent-dim)] focus:border-[var(--accent)] ${isDark ? 'bg-[#11131A] border-gray-800 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
                    >
                      <option value="">Périphérique par défaut</option>
                      {devices[item.kind].map((device, index) => (
                        <option key={device.deviceId || `${item.kind}-${index}`} value={device.deviceId}>
                          {device.label || `${item.label} ${index + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className={`mt-6 rounded-2xl border p-4 ${isDark ? 'bg-blue-500/10 border-blue-400/20 text-blue-200' : 'bg-blue-50 border-blue-100 text-blue-700'}`}>
                <p className="text-sm font-bold mb-1">Note Desktop</p>
                <p className="text-xs leading-relaxed opacity-80">
                  Les noms exacts des périphériques apparaissent après autorisation micro/caméra. La sélection de sortie audio dépend du support Chromium de votre système.
                </p>
              </div>
            </div>
          )}

          {/* TAB: PREFERENCES (RESTORED SECURITY & EXPLOIT FIX) */}
          {activeTab === 'preferences' && (
             <div className={`p-6 sm:p-8 rounded-3xl border transition-all animate-smooth-appear ${isDark ? 'bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)]' : 'bg-white border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
                <h2 className="text-xl font-bold font-syne mb-6">Thème et Cosmétiques</h2>
                
                <div className={`flex justify-between items-center p-4 rounded-2xl border mb-8 ${isDark ? 'bg-[#07090F] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isDark ? 'bg-gray-800 text-gray-300' : 'bg-white text-gray-600 shadow-sm'}`}>
                      {isDark ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg> : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>}
                    </div>
                    <div>
                      <p className="font-bold text-sm">Thème Sombre</p>
                      <p className="text-xs opacity-60">Protégez vos yeux la nuit.</p>
                    </div>
                  </div>
                  <button onClick={toggle} className={`w-12 h-6 rounded-full transition-colors relative flex items-center px-1 focus:outline-none ${isDark ? 'bg-[var(--accent)]' : 'bg-gray-300'}`}>
                    <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-300 ${isDark ? 'translate-x-6' : 'translate-x-0'}`}></div>
                  </button>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-sm">Inventaire des Badges</h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {/* Unequip Button */}
                    <button 
                      onClick={async () => {
                        await supabase.from('profiles').update({ selected_badge: null }).eq('id', user.id);
                        setProfile(prev => ({ ...prev, selected_badge: null }));
                      }}
                      className={`relative p-3 rounded-2xl border-2 flex flex-col items-center justify-center text-center transition-all ${
                        !profile?.selected_badge ? `border-[var(--accent)] bg-[var(--accent-dim)]` : isDark ? 'border-gray-700/50 bg-gray-800/30 hover:border-gray-600' : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                      }`}
                    >
                      <div className="w-8 h-8 mb-1 flex items-center justify-center opacity-40">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Aucun</span>
                    </button>

                    {/* Badge Map with Exploit Fix */}
                    {BADGES.map(badge => {
                      const userLevel = Math.floor((profile?.xp || 0) / 100);
                      const isUnlocked = userLevel >= badge.reqLevel;
                      const isEquipped = profile?.selected_badge === badge.id;
                      
                      return (
                        <button 
                          key={badge.id} 
                          disabled={!isUnlocked}
                          onClick={async () => {
                            if (isUnlocked) {
                              await supabase.from('profiles').update({ selected_badge: badge.id }).eq('id', user.id);
                              setProfile({...profile, selected_badge: badge.id});
                            }
                          }} 
                          className={`relative p-3 rounded-2xl border-2 flex flex-col items-center justify-center text-center transition-all ${
                            isEquipped 
                              ? `border-[var(--accent)] ${badge.bgClass} shadow-[0_0_15px_rgba(var(--accent-rgb),0.2)]` 
                              : isUnlocked 
                                ? `${isDark ? 'border-gray-700/50 bg-gray-800/30 hover:border-gray-600' : 'border-gray-200 bg-gray-50 hover:border-gray-300'}`
                                : `opacity-50 cursor-not-allowed ${isDark ? 'border-gray-800 bg-black/20' : 'border-gray-100 bg-gray-100/50'}`
                          }`}
                        >
                          {isEquipped && (
                            <div className="absolute -top-2 -right-2 w-5 h-5 bg-[var(--accent)] rounded-full flex items-center justify-center text-white shadow-md">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                            </div>
                          )}
                          <div className={`mb-1 transition-transform duration-300 ${isUnlocked ? `${badge.colorClass} drop-shadow-md group-hover:scale-110` : 'text-gray-400'}`}>
                            {isUnlocked ? badge.icon : <svg className="w-8 h-8 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>}
                          </div>
                          <span className={`text-[10px] font-bold uppercase tracking-wider ${isUnlocked ? '' : 'opacity-50'}`}>{badge.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
             </div>
          )}
        </div>
      </main>
    </div>
  )
}
