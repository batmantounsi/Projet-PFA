import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'
import AdminFreelance from '../components/AdminFreelance'

// Premium Verification Badge SVG
const VerifiedBadge = ({ className = "w-4 h-4 inline-block ml-1 text-[var(--accent)]" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
  </svg>
)

export default function Admin() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const navigate = useNavigate()

  const [isAdmin, setIsAdmin] = useState(false)
  const [loadingAccess, setLoadingAccess] = useState(true)
  const [reports, setReports] = useState([])
  const [users, setUsers] = useState([])
  const [verifications, setVerifications] = useState([]) 
  
  // 🚨 NEW: Release Notes State
  const [releaseNotes, setReleaseNotes] = useState([])
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false)
  const [noteForm, setNoteForm] = useState({ id: null, version: '', title: '', content: '', is_published: false })
  const [isSavingNote, setIsSavingNote] = useState(false)
  
  const [activeTab, setActiveTab] = useState('reports') 
  const [reportFilter, setReportFilter] = useState('All')
  
  const [isBanModalOpen, setIsBanModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [banDuration, setBanDuration] = useState('1')
  const [banReason, setBanReason] = useState('')
  const [isBanning, setIsBanning] = useState(false)

  const reportTypes = ['All', 'Hardware Failure', 'Teacher Absence', 'Campus Issue', 'Other']

  useEffect(() => {
    const checkAdminStatus = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) { navigate('/'); return }
      const { data, error } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()

      if (error || data?.role !== 'admin') {
        navigate('/')
      } else {
        setIsAdmin(true)
        fetchAdminReports()
        fetchUsers()
        fetchVerifications()
        fetchReleaseNotes() // 🚨 Fetch updates
      }
      setLoadingAccess(false)
    }
    checkAdminStatus()
  }, [navigate])

  const fetchAdminReports = async () => {
    const { data } = await supabase.from('reports').select(`*, profiles:author_id (full_name, email), report_votes (vote_type)`).order('created_at', { ascending: false })
    setReports(data || [])
  }

  const fetchUsers = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name, username, email, role, avatar_url, banned_until, ban_reason, is_verified').order('created_at', { ascending: false })
    setUsers(data || [])
  }

  const fetchVerifications = async () => {
    const { data } = await supabase.from('verification_requests').select(`*, profiles:user_id (full_name, username, avatar_url)`).eq('status', 'pending').order('created_at', { ascending: true })
    setVerifications(data || [])
  }

  // 🚨 NEW: Fetch Release Notes
  const fetchReleaseNotes = async () => {
    const { data } = await supabase.from('release_notes').select('*').order('created_at', { ascending: false })
    setReleaseNotes(data || [])
  }

  // 🚨 NEW: Handle Save Release Note
  const handleSaveNote = async (e) => {
    e.preventDefault()
    setIsSavingNote(true)
    
    const payload = {
      version: noteForm.version,
      title: noteForm.title,
      content: noteForm.content,
      is_published: noteForm.is_published
    }

    if (noteForm.id) {
      // Update
      await supabase.from('release_notes').update(payload).eq('id', noteForm.id)
    } else {
      // Insert
      await supabase.from('release_notes').insert(payload)
    }

    await fetchReleaseNotes()
    setIsNoteModalOpen(false)
    setIsSavingNote(false)
  }

  const handleDeleteNote = async (id) => {
    if (!window.confirm("Supprimer cette note de mise à jour ?")) return
    await supabase.from('release_notes').delete().eq('id', id)
    setReleaseNotes(current => current.filter(n => n.id !== id))
  }

  const handleTogglePublish = async (id, currentStatus) => {
    await supabase.from('release_notes').update({ is_published: !currentStatus }).eq('id', id)
    setReleaseNotes(current => current.map(n => n.id === id ? { ...n, is_published: !currentStatus } : n))
  }

  const openNoteModal = (note = null) => {
    if (note) {
      setNoteForm(note)
    } else {
      setNoteForm({ id: null, version: '', title: '', content: '', is_published: false })
    }
    setIsNoteModalOpen(true)
  }

  const handleVerificationAction = async (requestId, userId, action) => {
    if (action === 'approved') {
      await supabase.from('profiles').update({ is_verified: true }).eq('id', userId)
      await supabase.from('verification_requests').update({ status: 'approved' }).eq('id', requestId)
      setUsers(current => current.map(u => u.id === userId ? { ...u, is_verified: true } : u))
    } else {
      await supabase.from('verification_requests').update({ status: 'rejected' }).eq('id', requestId)
    }
    setVerifications(current => current.filter(v => v.id !== requestId))
  }

  const handleRevokeVerification = async (userId) => {
    if (!window.confirm("Voulez-vous vraiment révoquer le badge de cet utilisateur ?")) return
    const { error } = await supabase.from('profiles').update({ is_verified: false }).eq('id', userId)
    if (!error) {
      await supabase.from('verification_requests').delete().eq('user_id', userId)
      setUsers(current => current.map(u => u.id === userId ? { ...u, is_verified: false } : u))
    }
  }

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm("Are you sure you want to permanently delete this report?")) return
    const { error } = await supabase.from('reports').delete().eq('id', reportId)
    if (!error) setReports(current => current.filter(r => r.id !== reportId))
  }

  const openBanModal = (targetUser) => { setSelectedUser(targetUser); setBanDuration('1'); setBanReason(''); setIsBanModalOpen(true); }

  const handleBanUser = async (e) => {
    e.preventDefault(); setIsBanning(true)
    let bannedUntilDate = null
    if (banDuration === 'permanent') { bannedUntilDate = new Date('2099-12-31').toISOString() } 
    else { const date = new Date(); date.setDate(date.getDate() + parseInt(banDuration)); bannedUntilDate = date.toISOString() }

    const { error } = await supabase.from('profiles').update({ banned_until: bannedUntilDate, ban_reason: banReason.trim() || 'Violation of community guidelines.' }).eq('id', selectedUser.id)

    if (!error) {
      setUsers(current => current.map(u => u.id === selectedUser.id ? { ...u, banned_until: bannedUntilDate, ban_reason: banReason } : u ))
      setIsBanModalOpen(false)
    } else { alert("Error applying ban: " + error.message) }
    setIsBanning(false)
  }

  const handleUnbanUser = async (userId) => {
    if (!window.confirm("Are you sure you want to lift the suspension for this user?")) return
    const { error } = await supabase.from('profiles').update({ banned_until: null, ban_reason: null }).eq('id', userId)
    if (!error) setUsers(current => current.map(u => u.id === userId ? { ...u, banned_until: null, ban_reason: null } : u))
  }

  const filteredReports = reportFilter === 'All' ? reports : reports.filter(r => r.type === reportFilter)
  const isUserBanned = (bannedUntil) => { if (!bannedUntil) return false; return new Date(bannedUntil) > new Date() }

  if (loadingAccess) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
        <div className="animate-pulse font-bold tracking-widest uppercase opacity-50">Verifying Credentials...</div>
      </div>
    )
  }

  if (!isAdmin) return null

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />

      {/* 🚨 RELEASE NOTE MODAL */}
      {isNoteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 animate-backdrop-fade">
          <div className={`w-full max-w-lg p-6 sm:p-8 rounded-3xl shadow-2xl transform transition-all animate-modal-pop ${isDark ? 'bg-[#11131A] border border-gray-800' : 'bg-white border border-gray-200'}`}>
            <h3 className="text-xl font-bold font-syne mb-6">{noteForm.id ? 'Modifier la mise à jour' : 'Nouvelle mise à jour'}</h3>
            <form onSubmit={handleSaveNote} className="flex flex-col gap-4">
              <div className="flex gap-4">
                <div className="w-1/3">
                  <label className="block text-xs font-bold uppercase tracking-wider opacity-60 mb-2">Version</label>
                  <input required placeholder="ex: 1.1.0" value={noteForm.version} onChange={e => setNoteForm({...noteForm, version: e.target.value})} className={`w-full p-3.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-all text-sm font-medium ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
                </div>
                <div className="w-2/3">
                  <label className="block text-xs font-bold uppercase tracking-wider opacity-60 mb-2">Titre</label>
                  <input required placeholder="Quoi de neuf ?" value={noteForm.title} onChange={e => setNoteForm({...noteForm, title: e.target.value})} className={`w-full p-3.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-all text-sm font-medium ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-60 mb-2">Contenu</label>
                <textarea required placeholder="Détails de la mise à jour..." value={noteForm.content} onChange={e => setNoteForm({...noteForm, content: e.target.value})} rows={5} className={`w-full p-3.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-all resize-none text-sm ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
              </div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={noteForm.is_published} onChange={e => setNoteForm({...noteForm, is_published: e.target.checked})} className="w-5 h-5 rounded accent-[var(--accent)]" />
                <span className="text-sm font-bold">Publier immédiatement aux utilisateurs</span>
              </label>
              <div className="flex gap-3 mt-4">
                <button type="button" onClick={() => setIsNoteModalOpen(false)} disabled={isSavingNote} className={`flex-1 py-3 rounded-xl font-bold transition-all ${isDark ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}>Annuler</button>
                <button type="submit" disabled={isSavingNote} className="flex-1 py-3 rounded-xl font-bold transition-all bg-[var(--accent)] hover:brightness-110 active:scale-95 text-white shadow-lg shadow-[var(--accent-glow)] flex justify-center items-center">
                  {isSavingNote ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BAN MODAL (Existing) */}
      {isBanModalOpen && selectedUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 animate-backdrop-fade">
          <div className={`w-full max-w-md p-6 sm:p-8 rounded-3xl shadow-2xl transform transition-all animate-modal-pop ${isDark ? 'bg-[#11131A] border border-gray-800' : 'bg-white border border-gray-200'}`}>
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <div>
                <h3 className="text-xl font-bold font-syne text-red-500">Suspendre l'utilisateur</h3>
                <p className="text-sm opacity-60">@{selectedUser.username}</p>
              </div>
            </div>
            
            <form onSubmit={handleBanUser} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-60 mb-2">Durée</label>
                <select value={banDuration} onChange={e => setBanDuration(e.target.value)} className={`w-full p-3.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-all text-sm font-medium ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}>
                  <option value="1">24 Heures</option><option value="3">3 Jours</option><option value="7">1 Semaine</option><option value="30">1 Mois</option><option value="permanent">Permanent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-60 mb-2">Raison (Optionnel)</label>
                <textarea placeholder="Ex: Spam, Harcèlement..." value={banReason} onChange={e => setBanReason(e.target.value)} rows={3} className={`w-full p-3.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-all resize-none text-sm ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
              </div>
              <div className="flex gap-3 mt-4">
                <button type="button" onClick={() => setIsBanModalOpen(false)} disabled={isBanning} className={`flex-1 py-3 rounded-xl font-bold transition-all ${isDark ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}>Annuler</button>
                <button type="submit" disabled={isBanning} className="flex-1 py-3 rounded-xl font-bold transition-all bg-red-500 hover:bg-red-600 active:scale-95 text-white shadow-lg shadow-red-500/25 flex justify-center items-center">
                  {isBanning ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Confirmer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full flex flex-col md:flex-row gap-8 animate-smooth-appear">
        
        <aside className="w-full md:w-64 flex-shrink-0 flex flex-col gap-2">
          <div className="mb-6 px-3">
            <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-[var(--accent-dim)] text-[var(--accent)] mb-2 inline-block">Command Center</span>
            <h1 className="text-2xl font-bold font-syne">Admin</h1>
          </div>

          <button onClick={() => setActiveTab('reports')} className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${activeTab === 'reports' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}`}>
            <div className="flex items-center gap-3"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg> Radar FSM</div>
            {reports.length > 0 && <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === 'reports' ? 'bg-white/20' : 'bg-red-500 text-white'}`}>{reports.length}</span>}
          </button>

          <button onClick={() => setActiveTab('users')} className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${activeTab === 'users' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg> Utilisateurs
          </button>

          <button onClick={() => setActiveTab('verifications')} className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${activeTab === 'verifications' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}`}>
            <div className="flex items-center gap-3"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> Vérifications</div>
            {verifications.length > 0 && <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === 'verifications' ? 'bg-white/20' : 'bg-blue-500 text-white'}`}>{verifications.length}</span>}
          </button>

          {/* 🚨 NEW: RELEASE NOTES TAB */}
          <button onClick={() => setActiveTab('updates')} className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${activeTab === 'updates' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}`}>
            <div className="flex items-center gap-3"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg> Mises à jour</div>
          </button>

          <button onClick={() => setActiveTab('freelance')} className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all text-left mt-4 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'} pt-4 ${activeTab === 'freelance' ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg> Espace Freelance
          </button>

        </aside>

        <div className="flex-1 flex flex-col gap-6">
          
          {/* TAB 1: REPORTS */}
          {activeTab === 'reports' && (
             <div className="animate-smooth-appear flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className={`px-5 py-3 rounded-2xl border flex items-center gap-4 ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
                  <span className="font-bold text-sm opacity-60 uppercase tracking-wider">Active Incidents</span>
                  <span className="font-black text-2xl text-red-500">{filteredReports.length}</span>
                </div>
                <select value={reportFilter} onChange={(e) => setReportFilter(e.target.value)} className={`px-4 py-2.5 rounded-xl font-medium text-sm border focus:outline-none transition-colors ${isDark ? 'bg-[#11131A] border-gray-800 text-white focus:border-[var(--accent)]' : 'bg-white border-gray-200 text-gray-900 focus:border-[var(--accent)]'}`}>
                  {reportTypes.map(type => <option key={type} value={type}>{type === 'All' ? 'All Report Types' : type}</option>)}
                </select>
              </div>
              <div className={`rounded-3xl border overflow-hidden ${isDark ? 'border-gray-800/60 bg-[#11131A]' : 'border-gray-200 bg-white shadow-sm'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`text-[11px] uppercase tracking-wider opacity-60 border-b ${isDark ? 'border-gray-800 bg-[#07090F]' : 'border-gray-200 bg-gray-50'}`}>
                        <th className="p-4 font-bold">Type</th><th className="p-4 font-bold">Title / Details</th><th className="p-4 font-bold">Author</th><th className="p-4 font-bold text-center">Votes (Y/N)</th><th className="p-4 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReports.map(report => {
                        const yesVotes = report.report_votes?.filter(v => v.vote_type === true).length || 0;
                        const noVotes = report.report_votes?.filter(v => v.vote_type === false).length || 0;
                        return (
                          <tr key={report.id} className={`border-b last:border-0 transition-colors ${isDark ? 'border-gray-800 hover:bg-white/[0.02]' : 'border-gray-100 hover:bg-black/[0.02]'}`}>
                            <td className="p-4"><span className="text-xs font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded-md whitespace-nowrap">{report.type}</span></td>
                            <td className="p-4"><p className="font-bold text-sm mb-1">{report.title}</p><p className="text-xs opacity-60 truncate max-w-[200px]">{report.description}</p></td>
                            <td className="p-4"><p className="font-bold text-sm">{report.profiles?.full_name}</p><p className="text-xs opacity-50">{report.profiles?.email}</p></td>
                            <td className="p-4 text-center"><div className="flex items-center justify-center gap-2 text-xs font-bold"><span className="text-emerald-500">{yesVotes}</span><span className="opacity-30">/</span><span className="text-red-500">{noVotes}</span></div></td>
                            <td className="p-4 text-right"><button onClick={() => handleDeleteReport(report.id)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all active:scale-95">Delete</button></td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: USER ACCOUNTS */}
          {activeTab === 'users' && (
            <div className="animate-smooth-appear flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className={`px-5 py-3 rounded-2xl border flex items-center gap-4 ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
                  <span className="font-bold text-sm opacity-60 uppercase tracking-wider">Registered Users</span>
                  <span className="font-black text-2xl text-[var(--accent)]">{users.length}</span>
                </div>
              </div>

              <div className={`rounded-3xl border overflow-hidden ${isDark ? 'border-gray-800/60 bg-[#11131A]' : 'border-gray-200 bg-white shadow-sm'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`text-[11px] uppercase tracking-wider opacity-60 border-b ${isDark ? 'border-gray-800 bg-[#07090F]' : 'border-gray-200 bg-gray-50'}`}>
                        <th className="p-4 font-bold">User</th>
                        <th className="p-4 font-bold">Role</th>
                        <th className="p-4 font-bold">Status</th>
                        <th className="p-4 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(u => {
                        const isBanned = isUserBanned(u.banned_until);
                        const isPermanent = u.banned_until && u.banned_until.includes('2099')

                        return (
                          <tr key={u.id} className={`border-b last:border-0 transition-colors ${isDark ? 'border-gray-800 hover:bg-white/[0.02]' : 'border-gray-100 hover:bg-black/[0.02]'}`}>
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm overflow-hidden flex-shrink-0 ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
                                  {u.avatar_url ? <img src={u.avatar_url} alt="Avatar" className="w-full h-full object-cover" /> : u.full_name?.charAt(0).toUpperCase() || 'U'}
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-bold text-sm flex items-center">
                                    {u.full_name}
                                    {u.is_verified && <VerifiedBadge />}
                                  </span>
                                  <span className="text-xs opacity-50 truncate">@{u.username} • {u.email}</span>
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              {u.role === 'admin' ? <span className="text-xs font-bold text-[var(--accent)] bg-[var(--accent-dim)] px-2 py-1 rounded-md whitespace-nowrap">Admin</span> : <span className="text-xs font-bold opacity-60 bg-gray-500/10 px-2 py-1 rounded-md whitespace-nowrap">User</span>}
                            </td>
                            <td className="p-4">
                              {isBanned ? (
                                <div className="flex flex-col">
                                  <span className="text-xs font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded-md whitespace-nowrap w-fit">{isPermanent ? 'Permanent Ban' : 'Suspended'}</span>
                                  {u.ban_reason && <span className="text-[10px] opacity-50 mt-1 max-w-[150px] truncate" title={u.ban_reason}>Reason: {u.ban_reason}</span>}
                                </div>
                              ) : <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-md whitespace-nowrap">Active</span>}
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {u.is_verified && (
                                  <button onClick={() => handleRevokeVerification(u.id)} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 ${isDark ? 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500 hover:text-white' : 'bg-yellow-50 text-yellow-600 hover:bg-yellow-100'}`}>
                                    Révoquer Badge
                                  </button>
                                )}
                                {u.role === 'admin' ? <span className="text-xs font-bold opacity-40 italic px-2">Protected</span> : isBanned ? (
                                  <button onClick={() => handleUnbanUser(u.id)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all active:scale-95">Unban</button>
                                ) : (
                                  <button onClick={() => openBanModal(u)} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 ${isDark ? 'bg-white/5 hover:bg-red-500/20 text-red-400' : 'bg-black/5 hover:bg-red-50 text-red-600'}`}>Suspendre</button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: VERIFICATIONS */}
          {activeTab === 'verifications' && (
             <div className="animate-smooth-appear flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className={`px-5 py-3 rounded-2xl border flex items-center gap-4 ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
                  <span className="font-bold text-sm opacity-60 uppercase tracking-wider">Demandes en attente</span>
                  <span className="font-black text-2xl text-[var(--accent)]">{verifications.length}</span>
                </div>
              </div>
              <div className={`rounded-3xl border overflow-hidden ${isDark ? 'border-gray-800/60 bg-[#11131A]' : 'border-gray-200 bg-white shadow-sm'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`text-[11px] uppercase tracking-wider opacity-60 border-b ${isDark ? 'border-gray-800 bg-[#07090F]' : 'border-gray-200 bg-gray-50'}`}>
                        <th className="p-4 font-bold">Utilisateur</th><th className="p-4 font-bold">Justification Fournie</th><th className="p-4 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {verifications.map(req => (
                        <tr key={req.id} className={`border-b last:border-0 transition-colors ${isDark ? 'border-gray-800 hover:bg-white/[0.02]' : 'border-gray-100 hover:bg-black/[0.02]'}`}>
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm overflow-hidden flex-shrink-0 ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
                                {req.profiles?.avatar_url ? <img src={req.profiles.avatar_url} alt="Avatar" className="w-full h-full object-cover" /> : req.profiles?.full_name?.charAt(0).toUpperCase() || 'U'}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-bold text-sm">{req.profiles?.full_name}</span>
                                <span className="text-xs opacity-50 truncate">@{req.profiles?.username}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4"><p className="text-sm opacity-80 max-w-md">{req.reason}</p></td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => handleVerificationAction(req.id, req.user_id, 'approved')} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 text-white hover:brightness-110 shadow-md shadow-emerald-500/20 transition-all active:scale-95">Accepter</button>
                              <button onClick={() => handleVerificationAction(req.id, req.user_id, 'rejected')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 ${isDark ? 'bg-white/5 hover:bg-red-500/20 text-red-400' : 'bg-black/5 hover:bg-red-50 text-red-600'}`}>Refuser</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {verifications.length === 0 && (
                        <tr><td colSpan="3" className="p-12 text-center opacity-50"><div className="flex flex-col items-center justify-center gap-2"><svg className="w-8 h-8 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" /></svg><span className="font-medium text-sm">Aucune demande en attente.</span></div></td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 🚨 NEW TAB 4: RELEASE NOTES */}
          {activeTab === 'updates' && (
             <div className="animate-smooth-appear flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className={`px-5 py-3 rounded-2xl border flex items-center gap-4 ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
                  <span className="font-bold text-sm opacity-60 uppercase tracking-wider">Mises à jour</span>
                  <span className="font-black text-2xl text-[var(--accent)]">{releaseNotes.length}</span>
                </div>
                <button onClick={() => openNoteModal()} className="px-5 py-2.5 rounded-xl font-bold text-sm bg-[var(--accent)] text-white hover:brightness-110 shadow-md shadow-[var(--accent-glow)] transition-all active:scale-95">
                  + Créer une note
                </button>
              </div>

              <div className={`rounded-3xl border overflow-hidden ${isDark ? 'border-gray-800/60 bg-[#11131A]' : 'border-gray-200 bg-white shadow-sm'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`text-[11px] uppercase tracking-wider opacity-60 border-b ${isDark ? 'border-gray-800 bg-[#07090F]' : 'border-gray-200 bg-gray-50'}`}>
                        <th className="p-4 font-bold">Version</th><th className="p-4 font-bold">Titre</th><th className="p-4 font-bold text-center">Status</th><th className="p-4 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {releaseNotes.map(note => (
                        <tr key={note.id} className={`border-b last:border-0 transition-colors ${isDark ? 'border-gray-800 hover:bg-white/[0.02]' : 'border-gray-100 hover:bg-black/[0.02]'}`}>
                          <td className="p-4"><span className="text-xs font-bold px-2 py-1 rounded-md bg-gray-500/10">v{note.version}</span></td>
                          <td className="p-4"><p className="font-bold text-sm">{note.title}</p></td>
                          <td className="p-4 text-center">
                            <button onClick={() => handleTogglePublish(note.id, note.is_published)} className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all ${note.is_published ? 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20' : 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20'}`}>
                              {note.is_published ? 'Publié (Live)' : 'Brouillon'}
                            </button>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => openNoteModal(note)} className={`p-2 rounded-lg transition-all ${isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-black/5 text-gray-600'}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button>
                              <button onClick={() => handleDeleteNote(note.id)} className={`p-2 rounded-lg transition-all text-red-500 ${isDark ? 'hover:bg-red-500/20' : 'hover:bg-red-50'}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {releaseNotes.length === 0 && (
                        <tr><td colSpan="4" className="p-12 text-center opacity-50"><span className="font-medium text-sm">Aucune note de mise à jour.</span></td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: FREELANCE */}
          {activeTab === 'freelance' && (
            <AdminFreelance isDark={isDark} />
          )}

        </div>
      </main>
    </div>
  )
}