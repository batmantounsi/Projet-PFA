import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useNavigate, Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import TitleBar from '../components/TitleBar'

export default function Register() {
  const [username, setUsername] = useState('')
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [error,    setError]    = useState(null)
  const [success,  setSuccess]  = useState(false)
  const [loading,  setLoading]  = useState(false)
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()

  // 🚨 DETECTION DESKTOP
  const isElectron = window.location.protocol === 'file:' || window.electronAPI !== undefined;

  const handleRegister = async (e) => {
    e.preventDefault()
    if (password !== confirm) { setError('Les mots de passe ne correspondent pas.'); return }
    setLoading(true); setError(null)

    const formattedUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')

    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: username, username: formattedUsername } },
    })

    if (error) setError(error.message)
    else setSuccess(true)
    setLoading(false)
  }

  const handleGoogleLogin = async () => {
    setError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/feed`
      }
    })
    if (error) setError(error.message)
  }

  if (success) return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '16px', position: 'relative', overflow: 'hidden',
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
      
      <div className="uni-card uni-card-anim" style={{ width: '100%', maxWidth: 400, padding: '40px 32px', textAlign: 'center', marginTop: '20px' }}>
        <h2 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 28, letterSpacing: '-0.04em', color: 'var(--text)', marginBottom: 8 }}>
          Compte créé.
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6, marginBottom: 28 }}>
          Un email de confirmation a été envoyé à{' '}
          <strong style={{ color: 'var(--text)' }}>{email}</strong>.
          Veuillez vérifier votre boîte de réception pour activer votre compte.
        </p>
        <button onClick={() => navigate('/')} className="uni-btn uni-btn-primary">
          Aller à la connexion →
        </button>
      </div>
    </div>
  )

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '16px', position: 'relative', overflow: 'hidden',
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

      <div className="uni-card uni-card-anim" style={{ width: '100%', maxWidth: 420, padding: '32px 32px 28px', marginTop: '20px' }}>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 18, color: '#fff',
            boxShadow: '0 0 16px var(--accent-glow)',
          }}>U</div>
          <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 17, letterSpacing: '-0.02em' }}>UniPlatform</span>
        </div>

        <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 28, letterSpacing: '-0.04em', color: 'var(--text)', marginBottom: 4, lineHeight: 1.15 }}>
          Créer un compte
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24 }}>
          Rejoignez la communauté étudiante de la FSM.
        </p>

        {/* 🚨 AFFICHAGE CONDITIONNEL GOOGLE */}
        {!isElectron && (
          <>
            <button type="button" onClick={handleGoogleLogin} className="uni-btn uni-btn-ghost" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '20px', fontFamily: 'DM Sans, sans-serif', fontWeight: 600 }}>
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              S'inscrire avec Google
            </button>

            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              <span style={{ margin: '0 12px', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 1 }}>Ou via Email</span>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            </div>
          </>
        )}

        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          
          <div>
            <label className="uni-label">Nom d'utilisateur</label>
            <input type="text" className="uni-input" placeholder="Ex: amine_fsm" value={username} onChange={e => setUsername(e.target.value)} required />
          </div>

          <div>
            <label className="uni-label">Email universitaire</label>
            <input type="email" className="uni-input" placeholder="prenom.nom@fsm.rnu.tn" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="uni-label">Mot de passe</label>
              <input type="password" className="uni-input" placeholder="8+ car." value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
            </div>
            <div>
              <label className="uni-label">Confirmer</label>
              <input type="password" className="uni-input" placeholder="••••••••" value={confirm} onChange={e => setConfirm(e.target.value)} required />
            </div>
          </div>

          {error && <div className="uni-error">{error}</div>}

          <button type="submit" disabled={loading} className="uni-btn uni-btn-primary" style={{ marginTop: 4 }}>
            {loading ? 'Création...' : 'Créer mon compte →'}
          </button>
        </form>

        <div className="uni-divider" style={{ margin: '20px 0' }} />

        <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
          Déjà un compte ?{' '}
          <Link to="/" style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none' }}>
            Se connecter
          </Link>
        </p>

      </div>
    </div>
  )
}