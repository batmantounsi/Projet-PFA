import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useNavigate, Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'

const FILIERES = [
  'Licence Informatique',
  'Licence Mathématiques',
  'Licence Physique',
  'Licence Chimie',
  'Licence Sciences de la Vie',
  'Master Informatique',
  'Master Mathématiques',
  'Autre',
]
const NIVEAUX = ['L1', 'L2', 'L3', 'M1', 'M2']

export default function Register() {
  const [prenom,   setPrenom]   = useState('')
  const [nom,      setNom]      = useState('')
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [filiere,  setFiliere]  = useState('')
  const [niveau,   setNiveau]   = useState('')
  const [error,    setError]    = useState(null)
  const [success,  setSuccess]  = useState(false)
  const [loading,  setLoading]  = useState(false)
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()

  const handleRegister = async (e) => {
    e.preventDefault()
    if (password !== confirm)   { setError('Les mots de passe ne correspondent pas.'); return }
    if (!filiere || !niveau)    { setError('Veuillez sélectionner ta filière et ton niveau.'); return }
    setLoading(true); setError(null)

    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: `${prenom} ${nom}`, filiere, niveau } },
    })

    if (error) setError(error.message)
    else setSuccess(true)
    setLoading(false)
  }

  /* ── Success screen ── */
  if (success) return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '20px', position: 'relative', overflow: 'hidden',
    }}>
      <div className="uni-orb uni-orb-blue"   style={{ width: 500, height: 500, top: -150, left: -150 }} />
      <div className="uni-orb uni-orb-orange" style={{ width: 350, height: 350, bottom: -100, right: -100 }} />
      <div className="uni-grid" />
      <button className="uni-theme-btn" onClick={toggle}
        title="Changer le thème"
        style={{ position: 'fixed', top: 16, right: 16, zIndex: 100 }}>
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>
      <div className="uni-card uni-card-anim" style={{ width: '100%', maxWidth: 420, padding: '48px 40px', textAlign: 'center' }}>
        <div style={{ fontSize: 52, marginBottom: 20 }}>🎉</div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 24, color: 'var(--text)', marginBottom: 10 }}>
          Compte créé !
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6, marginBottom: 28 }}>
          Un email de confirmation a été envoyé à{' '}
          <strong style={{ color: 'var(--text)' }}>{email}</strong>.
          Vérifie ta boîte mail pour activer ton compte.
        </p>
        <button onClick={() => navigate('/')} className="uni-btn uni-btn-primary">
          Aller à la connexion →
        </button>
      </div>
    </div>
  )

  /* ── Register form ── */
  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '28px 20px', position: 'relative', overflow: 'hidden',
    }}>
      <div className="uni-orb uni-orb-blue"   style={{ width: 550, height: 550, top: -180, right: -100 }} />
      <div className="uni-orb uni-orb-orange" style={{ width: 380, height: 380, bottom: -100, left: -80  }} />
      <div className="uni-orb uni-orb-violet" style={{ width: 260, height: 260, top: '30%', left: '62%'  }} />
      <div className="uni-grid" />

      <button className="uni-theme-btn" onClick={toggle}
        title="Changer le thème"
        style={{ position: 'fixed', top: 16, right: 16, zIndex: 100 }}>
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>

      <div className="uni-card uni-card-anim" style={{ width: '100%', maxWidth: 480, padding: '40px 40px 36px' }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, color: '#fff',
            boxShadow: '0 0 18px var(--accent-glow)',
          }}>U</div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17 }}>UniPlatform</span>
        </div>

        <h1 style={{
          fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 28,
          color: 'var(--text)', marginBottom: 6, lineHeight: 1.15,
        }}>Créer un compte ✨</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 28 }}>
          Rejoins la communauté étudiante de la FSM
        </p>

        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Prénom + Nom */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="uni-label">Prénom</label>
              <input type="text" className="uni-input"
                placeholder="Mohamed" value={prenom}
                onChange={e => setPrenom(e.target.value)} required />
            </div>
            <div>
              <label className="uni-label">Nom</label>
              <input type="text" className="uni-input"
                placeholder="Ben Ali" value={nom}
                onChange={e => setNom(e.target.value)} required />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="uni-label">Email universitaire</label>
            <input type="email" className="uni-input"
              placeholder="prenom.nom@fsm.rnu.tn"
              value={email} onChange={e => setEmail(e.target.value)} required />
          </div>

          {/* Filière + Niveau */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="uni-label">Filière</label>
              <select className="uni-input" value={filiere} onChange={e => setFiliere(e.target.value)} required>
                <option value="">Choisir...</option>
                {FILIERES.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="uni-label">Niveau</label>
              <select className="uni-input" value={niveau} onChange={e => setNiveau(e.target.value)} required>
                <option value="">Choisir...</option>
                {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="uni-label">Mot de passe</label>
            <input type="password" className="uni-input"
              placeholder="8 caractères minimum"
              value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
          </div>

          {/* Confirm */}
          <div>
            <label className="uni-label">Confirmer le mot de passe</label>
            <input type="password" className="uni-input"
              placeholder="••••••••"
              value={confirm} onChange={e => setConfirm(e.target.value)} required />
          </div>

          {error && <div className="uni-error">{error}</div>}

          <button type="submit" disabled={loading} className="uni-btn uni-btn-primary" style={{ marginTop: 6 }}>
            {loading ? 'Création du compte...' : 'Créer mon compte →'}
          </button>

        </form>

        <div className="uni-divider" />

        <p style={{ textAlign: 'center', fontSize: 14, color: 'var(--text-muted)' }}>
          Déjà un compte ?{' '}
          <Link to="/" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>
            Se connecter
          </Link>
        </p>

      </div>
    </div>
  )
}