import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useNavigate, Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'

export default function Login() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState(null)
  const [loading,  setLoading]  = useState(false)
  const navigate   = useNavigate()
  const { theme, toggle } = useTheme()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true); setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    else navigate('/profile')
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      position: 'relative', overflow: 'hidden', padding: '20px',
      transition: 'background 0.3s',
    }}>
      {/* Orbs */}
      <div className="uni-orb uni-orb-blue"   style={{ width: 600, height: 600, top: -200, left: -200 }} />
      <div className="uni-orb uni-orb-orange" style={{ width: 400, height: 400, bottom: -120, right: -80 }} />
      <div className="uni-orb uni-orb-violet" style={{ width: 280, height: 280, top: '40%', left: '58%' }} />
      <div className="uni-grid" />

      {/* Theme toggle — top right corner */}
      <button className="uni-theme-btn" onClick={toggle}
        title="Changer le thème"
        style={{ position: 'fixed', top: 16, right: 16, zIndex: 100 }}>
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>

      <div className="uni-card uni-card-anim" style={{ width: '100%', maxWidth: 420, padding: '40px 40px 36px' }}>

        {/* Logo row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 34 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 18, color: '#fff',
            boxShadow: '0 0 18px var(--accent-glow)',
          }}>U</div>
          <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 17, color: 'var(--text)' }}>
            UniPlatform
          </span>
          <span style={{
            marginLeft: 'auto', fontSize: 11, padding: '3px 10px', borderRadius: 99,
            background: 'var(--accent-dim)', color: 'var(--accent)',
            fontFamily: 'Syne, sans-serif', fontWeight: 700,
          }}>FSM</span>
        </div>

        <h1 style={{
          fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 30,
          color: 'var(--text)', marginBottom: 6, lineHeight: 1.15,
        }}>Bon retour 👋</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 30 }}>
          Connecte-toi à ton espace universitaire
        </p>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="uni-label">Email universitaire</label>
            <input type="email" className="uni-input"
              placeholder="prenom.nom@fsm.rnu.tn"
              value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="uni-label">Mot de passe</label>
            <input type="password" className="uni-input"
              placeholder="••••••••"
              value={password} onChange={e => setPassword(e.target.value)} required />
          </div>

          {error && <div className="uni-error">{error}</div>}

          <button type="submit" disabled={loading} className="uni-btn uni-btn-primary" style={{ marginTop: 6 }}>
            {loading ? 'Connexion...' : 'Se connecter →'}
          </button>
        </form>

        <div className="uni-divider" />

        <p style={{ textAlign: 'center', fontSize: 14, color: 'var(--text-muted)' }}>
          Pas encore de compte ?{' '}
          <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>
            S'inscrire gratuitement
          </Link>
        </p>
      </div>
    </div>
  )
}