import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'

export default function Admin() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const navigate = useNavigate()

  // Access & Data State
  const [isAdmin, setIsAdmin] = useState(false)
  const [loadingAccess, setLoadingAccess] = useState(true)
  const [reports, setReports] = useState([])
  const [users, setUsers] = useState([])
  
  // UI State
  const [activeTab, setActiveTab] = useState('reports') // 'reports' or 'users'
  const [reportFilter, setReportFilter] = useState('All')
  
  // Ban Modal State
  const [isBanModalOpen, setIsBanModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [banDuration, setBanDuration] = useState('1') // Days, or 'permanent'
  const [banReason, setBanReason] = useState('')
  const [isBanning, setIsBanning] = useState(false)

  const reportTypes = ['All', 'Hardware Failure', 'Teacher Absence', 'Campus Issue', 'Other']

  // 1. Check Admin Access
  useEffect(() => {
    const checkAdminStatus = async () => {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session?.user) {
        navigate('/')
        return
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single()

      if (error || data?.role !== 'admin') {
        navigate('/')
      } else {
        setIsAdmin(true)
        fetchAdminReports()
        fetchUsers() // Fetch users on load as well
      }
      setLoadingAccess(false)
    }

    checkAdminStatus()
  }, [navigate])

  // 2. Fetch Reports
  const fetchAdminReports = async () => {
    const { data, error } = await supabase
      .from('reports')
      .select(`
        *, 
        profiles:author_id (full_name, email), 
        report_votes (vote_type)
      `)
      .order('created_at', { ascending: false })
      
    if (error) console.error("🚨 Error fetching admin reports:", error.message)
    else setReports(data || [])
  }

  // 3. Fetch Users
  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, username, email, role, avatar_url, banned_until, ban_reason')
      .order('created_at', { ascending: false })
      
    if (error) console.error("🚨 Error fetching users:", error.message)
    else setUsers(data || [])
  }

  // --- ACTIONS ---

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm("Are you sure you want to permanently delete this report?")) return
    const { error } = await supabase.from('reports').delete().eq('id', reportId)
    if (!error) setReports(current => current.filter(r => r.id !== reportId))
    else alert("Failed to delete report.")
  }

  const openBanModal = (targetUser) => {
    setSelectedUser(targetUser)
    setBanDuration('1')
    setBanReason('')
    setIsBanModalOpen(true)
  }

  const handleBanUser = async (e) => {
    e.preventDefault()
    setIsBanning(true)

    let bannedUntilDate = null
    if (banDuration === 'permanent') {
      bannedUntilDate = new Date('2099-12-31').toISOString() // Far future for permanent
    } else {
      const date = new Date()
      date.setDate(date.getDate() + parseInt(banDuration))
      bannedUntilDate = date.toISOString()
    }

    const { error } = await supabase
      .from('profiles')
      .update({ 
        banned_until: bannedUntilDate, 
        ban_reason: banReason.trim() || 'Violation of community guidelines.' 
      })
      .eq('id', selectedUser.id)

    if (!error) {
      setUsers(current => current.map(u => 
        u.id === selectedUser.id 
          ? { ...u, banned_until: bannedUntilDate, ban_reason: banReason } 
          : u
      ))
      setIsBanModalOpen(false)
    } else {
      alert("Error applying ban: " + error.message)
    }
    setIsBanning(false)
  }

  const handleUnbanUser = async (userId) => {
    if (!window.confirm("Are you sure you want to lift the suspension for this user?")) return
    
    const { error } = await supabase
      .from('profiles')
      .update({ banned_until: null, ban_reason: null })
      .eq('id', userId)

    if (!error) {
      setUsers(current => current.map(u => 
        u.id === userId ? { ...u, banned_until: null, ban_reason: null } : u
      ))
    } else {
      alert("Error lifting ban: " + error.message)
    }
  }

  // Derived State
  const filteredReports = reportFilter === 'All' ? reports : reports.filter(r => r.type === reportFilter)
  
  // Helper to check if currently banned
  const isUserBanned = (bannedUntil) => {
    if (!bannedUntil) return false
    return new Date(bannedUntil) > new Date()
  }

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

      {/* --- BAN MODAL --- */}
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
                <select 
                  value={banDuration} 
                  onChange={e => setBanDuration(e.target.value)}
                  className={`w-full p-3.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-all text-sm font-medium ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                >
                  <option value="1">24 Heures</option>
                  <option value="3">3 Jours</option>
                  <option value="7">1 Semaine</option>
                  <option value="30">1 Mois</option>
                  <option value="permanent">Permanent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-60 mb-2">Raison (Optionnel)</label>
                <textarea 
                  placeholder="Ex: Spam, Harcèlement..." 
                  value={banReason} 
                  onChange={e => setBanReason(e.target.value)} 
                  rows={3}
                  className={`w-full p-3.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-all resize-none text-sm ${isDark ? 'bg-[#07090F] border-gray-800 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                />
              </div>

              <div className="flex gap-3 mt-4">
                <button type="button" onClick={() => setIsBanModalOpen(false)} disabled={isBanning} className={`flex-1 py-3 rounded-xl font-bold transition-all ${isDark ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}>
                  Annuler
                </button>
                <button type="submit" disabled={isBanning} className="flex-1 py-3 rounded-xl font-bold transition-all bg-red-500 hover:bg-red-600 active:scale-95 text-white shadow-lg shadow-red-500/25 flex justify-center items-center">
                  {isBanning ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Confirmer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full flex flex-col md:flex-row gap-8 animate-smooth-appear">
        
        {/* LEFT SIDEBAR NAVIGATION */}
        <aside className="w-full md:w-64 flex-shrink-0 flex flex-col gap-2">
          <div className="mb-6 px-3">
            <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-[var(--accent-dim)] text-[var(--accent)] mb-2 inline-block">
              Command Center
            </span>
            <h1 className="text-2xl font-bold font-syne">Admin</h1>
          </div>

          <button 
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${
              activeTab === 'reports' 
                ? 'bg-red-500 text-white shadow-md shadow-red-500/20' 
                : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            Campus Radar
          </button>

          <button 
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${
              activeTab === 'users' 
                ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' 
                : `opacity-60 hover:opacity-100 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            User Accounts
          </button>
        </aside>

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 flex flex-col gap-6">
          
          {/* TAB 1: REPORTS */}
          {activeTab === 'reports' && (
            <div className="animate-smooth-appear flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className={`px-5 py-3 rounded-2xl border flex items-center gap-4 ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
                  <span className="font-bold text-sm opacity-60 uppercase tracking-wider">Active Incidents</span>
                  <span className="font-black text-2xl text-red-500">{filteredReports.length}</span>
                </div>

                <select 
                  value={reportFilter}
                  onChange={(e) => setReportFilter(e.target.value)}
                  className={`px-4 py-2.5 rounded-xl font-medium text-sm border focus:outline-none transition-colors ${
                    isDark 
                      ? 'bg-[#11131A] border-gray-800 text-white focus:border-[var(--accent)]' 
                      : 'bg-white border-gray-200 text-gray-900 focus:border-[var(--accent)]'
                  }`}
                >
                  {reportTypes.map(type => (
                    <option key={type} value={type}>{type === 'All' ? 'All Report Types' : type}</option>
                  ))}
                </select>
              </div>

              <div className={`rounded-3xl border overflow-hidden ${isDark ? 'border-gray-800/60 bg-[#11131A]' : 'border-gray-200 bg-white shadow-sm'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`text-[11px] uppercase tracking-wider opacity-60 border-b ${isDark ? 'border-gray-800 bg-[#07090F]' : 'border-gray-200 bg-gray-50'}`}>
                        <th className="p-4 font-bold">Type</th>
                        <th className="p-4 font-bold">Title / Details</th>
                        <th className="p-4 font-bold">Author</th>
                        <th className="p-4 font-bold text-center">Votes (Y/N)</th>
                        <th className="p-4 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReports.map(report => {
                        const yesVotes = report.report_votes?.filter(v => v.vote_type === true).length || 0;
                        const noVotes = report.report_votes?.filter(v => v.vote_type === false).length || 0;

                        return (
                          <tr key={report.id} className={`border-b last:border-0 transition-colors ${isDark ? 'border-gray-800 hover:bg-white/[0.02]' : 'border-gray-100 hover:bg-black/[0.02]'}`}>
                            <td className="p-4">
                              <span className="text-xs font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded-md whitespace-nowrap">
                                {report.type}
                              </span>
                            </td>
                            <td className="p-4">
                              <p className="font-bold text-sm mb-1">{report.title}</p>
                              <p className="text-xs opacity-60 truncate max-w-[200px]">{report.description}</p>
                            </td>
                            <td className="p-4">
                              <p className="font-bold text-sm">{report.profiles?.full_name}</p>
                              <p className="text-xs opacity-50">{report.profiles?.email}</p>
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center gap-2 text-xs font-bold">
                                <span className="text-emerald-500">{yesVotes}</span>
                                <span className="opacity-30">/</span>
                                <span className="text-red-500">{noVotes}</span>
                              </div>
                            </td>
                            <td className="p-4 text-right">
                              <button 
                                onClick={() => handleDeleteReport(report.id)}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all active:scale-95"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                      {filteredReports.length === 0 && (
                        <tr>
                          <td colSpan="5" className="p-12 text-center opacity-50">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <svg className="w-8 h-8 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                              <span className="font-medium text-sm">No reports match this filter.</span>
                            </div>
                          </td>
                        </tr>
                      )}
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
                                  {u.avatar_url ? (
                                    <img src={u.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                                  ) : (
                                    u.full_name?.charAt(0).toUpperCase() || 'U'
                                  )}
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-bold text-sm">{u.full_name}</span>
                                  <span className="text-xs opacity-50 truncate">@{u.username} • {u.email}</span>
                                </div>
                              </div>
                            </td>
                            
                            <td className="p-4">
                              {u.role === 'admin' ? (
                                <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-md whitespace-nowrap">Admin</span>
                              ) : (
                                <span className="text-xs font-bold opacity-60 bg-gray-500/10 px-2 py-1 rounded-md whitespace-nowrap">User</span>
                              )}
                            </td>

                            <td className="p-4">
                              {isBanned ? (
                                <div className="flex flex-col">
                                  <span className="text-xs font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded-md whitespace-nowrap w-fit">
                                    {isPermanent ? 'Permanent Ban' : 'Suspended'}
                                  </span>
                                  {u.ban_reason && <span className="text-[10px] opacity-50 mt-1 max-w-[150px] truncate" title={u.ban_reason}>Reason: {u.ban_reason}</span>}
                                </div>
                              ) : (
                                <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-md whitespace-nowrap">Active</span>
                              )}
                            </td>

                            <td className="p-4 text-right">
                              {u.role === 'admin' ? (
                                <span className="text-xs font-bold opacity-40 italic">Protected</span>
                              ) : isBanned ? (
                                <button 
                                  onClick={() => handleUnbanUser(u.id)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all active:scale-95"
                                >
                                  Unban
                                </button>
                              ) : (
                                <button 
                                  onClick={() => openBanModal(u)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 ${isDark ? 'bg-white/5 hover:bg-red-500/20 text-red-400' : 'bg-black/5 hover:bg-red-50 text-red-600'}`}
                                >
                                  Suspendre
                                </button>
                              )}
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

        </div>
      </main>
    </div>
  )
}