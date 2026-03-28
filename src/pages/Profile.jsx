import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const MODULES = [
  {
    icon: '💬', label: 'Forum Entraide',
    desc: 'Pose tes questions, partage tes cours et révise en groupe.',
    color: '#4B7BFF', path: '/forum',
  },
  {
    icon: '🚨', label: 'Signalement',
    desc: 'Signale une panne, une salle fermée ou une absence.',
    color: '#FF5B37', path: '/signalement',
  },
  {
    icon: '💼', label: 'Freelance',
    desc: 'Propose tes services ou trouve une petite mission étudiante.',
    color: '#A855F7', path: '/freelance',
  },
]

export default function Profile() {
  const { user }       = useAuth()
  const { theme, toggle } = useTheme()
  const navigate       = useNavigate()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/')
  }

  const meta     = user?.user_metadata || {}
  const fullName = meta.full_name || user?.email?.split('@')[0] || 'Étudiant'
  const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  const filiere  = meta.filiere || '—'
  const niveau   = meta.niveau  || '—'

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', position: 'relative', overflow: 'hidden', transition: 'background 0.3s' }}>

      {/* Background orbs */}
      <div className="uni-orb uni-orb-blue"   style={{ width: 500, height: 500, top: -200, right: -100 }} />
      <div className="uni-orb uni-orb-orange" style={{ width: 350, height: 350, bottom: -100, left: -100 }} />
      <div className="uni-grid" />

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 10,
        background: theme === 'dark' ? 'rgba(7,9,15,0.85)' : 'rgba(240,242,250,0.85)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border)',
        padding: '0 28px', height: 58,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        transition: 'background 0.3s',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8, background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 15, color: '#fff',
          }}>U</div>
          <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>
            UniPlatform
          </span>
        </div>

        {/* Right actions */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Theme toggle */}
          <button className="uni-theme-btn" onClick={toggle} title="Changer le thème">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {/* Logout */}
          <button onClick={handleLogout} className="uni-btn uni-btn-ghost"
            style={{ width: 'auto', padding: '6px 18px', fontSize: 13 }}>
            Déconnexion
          </button>
        </div>
      </nav>

      {/* ── Main ── */}
      <main style={{ maxWidth: 920, margin: '0 auto', padding: '40px 24px', position: 'relative', zIndex: 1 }}>

        {/* Profile card */}
        <div className="uni-card" style={{
          padding: '28px 32px', marginBottom: 28,
          display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap',
          animation: 'fadeUp 0.4s ease both',
        }}>
          {/* Avatar */}
          <div style={{
            width: 72, height: 72, borderRadius: 20, flexShrink: 0,
            background: 'linear-gradient(135deg, var(--accent), var(--violet))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 26, color: '#fff',
            boxShadow: '0 0 28px var(--accent-glow)',
          }}>{initials}</div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 180 }}>
            <h2 style={{
              fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 22,
              color: 'var(--text)', marginBottom: 4,
            }}>{fullName}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 12 }}>{user?.email}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span style={{
                fontSize: 12, padding: '3px 12px', borderRadius: 99,
                background: 'var(--accent-dim)', color: 'var(--accent)',
                fontFamily: 'Syne, sans-serif', fontWeight: 700,
              }}>{filiere}</span>
              <span style={{
                fontSize: 12, padding: '3px 12px', borderRadius: 99,
                background: 'var(--violet-dim)', color: 'var(--violet)',
                fontFamily: 'Syne, sans-serif', fontWeight: 700,
              }}>{niveau}</span>
            </div>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
            {[['Posts', '0'], ['Réponses', '0'], ['Services', '0']].map(([label, val]) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{
                  fontFamily: 'Syne, sans-serif', fontWeight: 800,
                  fontSize: 26, color: 'var(--text)',
                }}>{val}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Modules grid */}
        <p style={{
          fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 11,
          color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1.2px',
          marginBottom: 16,
        }}>Modules disponibles</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {MODULES.map(({ icon, label, desc, color, path }) => (
            <Link to={path} key={label} style={{ textDecoration: 'none' }}>
              <div className="uni-card" style={{ padding: '26px', cursor: 'pointer', transition: 'all 0.2s', height: '100%' }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = color
                  e.currentTarget.style.transform = 'translateY(-3px)'
                  e.currentTarget.style.boxShadow = `0 8px 32px ${color}22`
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border)'
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = 'none'
                }}
              >
                <div style={{
                  width: 46, height: 46, borderRadius: 12,
                  background: `${color}20`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 22, marginBottom: 16,
                }}>{icon}</div>
                <h4 style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 16, color: 'var(--text)', marginBottom: 8 }}>
                  {label}
                </h4>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 20 }}>{desc}</p>
                <span style={{ fontSize: 12, color, fontFamily: 'Syne, sans-serif', fontWeight: 700 }}>
                  Bientôt disponible →
                </span>
              </div>
            </Link>
          ))}
        </div>

      </main>
    </div>
  )
}