import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import TitleBar from '../components/TitleBar' // <-- IMPORTED HERE

export default function ResetPassword() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]  = useState('')
  const [error, setError]      = useState(null)
  const [success, setSuccess]  = useState(false)
  const [loading, setLoading]  = useState(false)
  
  const navigate = useNavigate()
  const { theme, toggle } = useTheme()

  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    setError(null)
    
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.")
      return
    }
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.")
      return
    }

    setLoading(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    
    if (updateError) setError("Erreur lors de la mise à jour: " + updateError.message)
    else setSuccess(true)
    
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      position: 'relative', overflow: 'hidden', padding: '16px',
      transition: 'background 0.3s',
    }}>
      
      {/* 🚨 THE TITLE BAR */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', zIndex: 999 }}>
        <TitleBar />
      </div>

      {/* Background Orbs */}
      <div className="uni-orb uni-orb-blue"   style={{ width: 600, height: 600, top: -200, left: -200 }} />
      <div className="uni-orb uni-orb-orange" style={{ width: 400, height: 400, bottom: -120, right: -80 }} />
      <div className="uni-orb uni-orb-violet" style={{ width: 280, height: 280, top: '40%', left: '58%' }} />
      <div className="uni-grid" />

      {/* Moved down slightly to accommodate TitleBar */}
      <button className="uni-theme-btn" onClick={toggle} title="Changer le thème" style={{ position: 'fixed', top: 40, right: 16, zIndex: 100 }}>
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>

      <div className="uni-card uni-card-anim" style={{ width: '100%', maxWidth: 400, padding: '32px 32px 28px' }}>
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
        </div>

        {/* FIXED: Cleaned up the JSX syntax in the success block */}
        {success ? (
          <div className="animate-smooth-appear" style={{ textAlign: 'center' }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: 24, height: 24 }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 24, color: 'var(--text)', marginBottom: 8 }}>Mot de passe modifié !</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
              Votre mot de passe a été réinitialisé avec succès. Vous pouvez maintenant accéder à votre espace.
            </p>
            <button onClick={() => navigate('/feed')} className="uni-btn uni-btn-primary" style={{ width: '100%' }}>
              Aller au Feed →
            </button>
          </div>
        ) : (
          <div className="animate-smooth-appear">
            <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 28, letterSpacing: '-0.04em', color: 'var(--text)', marginBottom: 4, lineHeight: 1.15 }}>
              Nouveau mot de passe
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24 }}>
              Veuillez saisir votre nouveau mot de passe ci-dessous.
            </p>

            <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="uni-label">Nouveau mot de passe</label>
                <input type="password" className="uni-input" placeholder="8+ caractères" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
              </div>
              <div>
                <label className="uni-label">Confirmer le mot de passe</label>
                <input type="password" className="uni-input" placeholder="••••••••" value={confirm} onChange={e => setConfirm(e.target.value)} required minLength={8} />
              </div>

              {error && <div className="uni-error">{error}</div>}

              <button type="submit" disabled={loading} className="uni-btn uni-btn-primary" style={{ marginTop: 4 }}>
                {loading ? 'Mise à jour...' : 'Réinitialiser le mot de passe'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}