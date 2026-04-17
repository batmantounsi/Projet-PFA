import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { useNavigate, Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import TitleBar from '../components/TitleBar'

export default function Login() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState(null)
  const [loading,  setLoading]  = useState(false)
  
  const [isResetView, setIsResetView] = useState(false)
  const [resetMessage, setResetMessage] = useState(null)

  const navigate   = useNavigate()
  const { theme, toggle } = useTheme()
  const { user, banDetails, setBanDetails } = useAuth()

  // 🚨 DETECTION DESKTOP
  const isElectron = window.location.protocol === 'file:' || window.electronAPI !== undefined;

  useEffect(() => {
    if (user) navigate('/feed')
  }, [user, navigate])

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true); setError(null); setBanDetails(null);
    
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) {
      setError(authError.message)
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setError(null); setBanDetails(null);
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/feed`
      }
    })
    if (authError) setError(authError.message)
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!email.trim()) {
      setError("Veuillez saisir votre email universitaire.")
      return
    }
    
    setLoading(true); setError(null); setResetMessage(null);
    
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`, 
    })
    
    if (resetError) {
      setError(resetError.message)
    } else {
      setResetMessage("Un lien de réinitialisation a été envoyé à votre adresse email.")
    }
    setLoading(false)
  }

  const formatBanDate = (isoString) => {
    const d = new Date(isoString)
    if (d.getFullYear() > 2090) return "définitivement"
    return `jusqu'au ${d.toLocaleDateString('fr-FR')} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
  }

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      position: 'relative', overflow: 'hidden', padding: '16px',
      transition: 'background 0.3s',
    }}>
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', zIndex: 999 }}>
        <TitleBar />
      </div>

      <div className="uni-orb uni-orb-blue"   style={{ width: 600, height: 600, top: -200, left: -200 }} />
      <div className="uni-orb uni-orb-orange" style={{ width: 400, height: 400, bottom: -120, right: -80 }} />
      <div className="uni-orb uni-orb-violet" style={{ width: 280, height: 280, top: '40%', left: '58%' }} />
      <div className="uni-grid" />

      <button className="uni-theme-btn" onClick={toggle} title="Changer le thème" style={{ position: 'fixed', top: 40, right: 16, zIndex: 100 }}>
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>

      <div className="uni-card uni-card-anim" style={{ width: '100%', maxWidth: 400, padding: '32px 32px 28px', marginTop: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 18, color: '#fff',
            boxShadow: '0 0 16px var(--accent-glow)',
          }}>U</div>
          <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 17, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            UniPlatform
          </span>
          <span style={{
            marginLeft: 'auto', fontSize: 11, padding: '3px 10px', borderRadius: 99,
            background: 'var(--accent-dim)', color: 'var(--accent)',
            fontFamily: 'Syne, sans-serif', fontWeight: 700,
          }}>FSM</span>
        </div>

        <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 28, letterSpacing: '-0.04em', color: 'var(--text)', marginBottom: 4, lineHeight: 1.15 }}>
          {isResetView ? 'Mot de passe oublié' : 'Bon retour'}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24 }}>
          {isResetView 
            ? "Saisissez votre email universitaire pour recevoir un lien de réinitialisation sécurisé."
            : "Connecte-toi à ton espace universitaire."}
        </p>

        {banDetails && !isResetView && (
          <div className="mb-6 p-4 rounded-xl border border-red-500/30 bg-red-500/10 animate-smooth-appear">
            <div className="flex items-center gap-2 font-bold text-red-500 mb-1">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              Compte Suspendu
            </div>
            <p className="text-sm text-red-400 mb-3 leading-relaxed">
              Votre accès a été restreint {formatBanDate(banDetails.until)}.
            </p>
            {banDetails.reason && (
              <div className="bg-black/20 p-2.5 rounded-lg border border-red-500/20">
                <p className="text-xs font-medium text-red-300 italic">Raison : "{banDetails.reason}"</p>
              </div>
            )}
          </div>
        )}

        {isResetView ? (
          <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} className="animate-smooth-appear">
            <div>
              <label className="uni-label">Email universitaire</label>
              <input type="email" className="uni-input" placeholder="prenom.nom@fsm.rnu.tn" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>

            {error && <div className="uni-error">{error}</div>}
            {resetMessage && <div className="uni-error" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.2)' }}>{resetMessage}</div>}

            <button type="submit" disabled={loading} className="uni-btn uni-btn-primary" style={{ marginTop: 4 }}>
              {loading ? 'Envoi en cours...' : 'Envoyer le lien →'}
            </button>

            <button 
              type="button" 
              onClick={() => { setIsResetView(false); setError(null); setResetMessage(null); }} 
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 13, marginTop: 12, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontWeight: 600, transition: 'color 0.2s' }}
            >
              ← Retour à la connexion
            </button>
          </form>
        ) : (
          <div className="animate-smooth-appear">
            
            {/* 🚨 AFFICHAGE CONDITIONNEL GOOGLE */}
            {!isElectron && (
              <>
                <button type="button" onClick={handleGoogleLogin} className="uni-btn uni-btn-ghost" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '20px', fontFamily: 'DM Sans, sans-serif', fontWeight: 600, width: '100%' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  Continuer avec Google
                </button>

                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
                  <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                  <span style={{ margin: '0 12px', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 1 }}>Ou</span>
                  <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                </div>
              </>
            )}

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="uni-label">Email universitaire</label>
                <input type="email" className="uni-input" placeholder="prenom.nom@fsm.rnu.tn" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="uni-label">Mot de passe</label>
                  <button 
                    type="button" 
                    onClick={() => { setIsResetView(true); setError(null); }}
                    style={{ background: 'none', border: 'none', padding: 0, color: 'var(--accent)', fontSize: 12, fontWeight: 700, cursor: 'pointer', marginBottom: 6 }}
                  >
                    Oublié ?
                  </button>
                </div>
                <input type="password" className="uni-input" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
              </div>

              {error && <div className="uni-error">{error}</div>}

              <button type="submit" disabled={loading} className="uni-btn uni-btn-primary" style={{ marginTop: 4 }}>
                {loading ? 'Connexion...' : 'Se connecter →'}
              </button>
            </form>

            <div className="uni-divider" style={{ margin: '20px 0' }} />

            <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              Pas encore de compte ?{' '}
              <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none' }}>
                S'inscrire
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}