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
  
  // UI State
  const [activeTab, setActiveTab] = useState('reports') // 'reports' or 'users'
  const [reportFilter, setReportFilter] = useState('All') // 'All' or specific type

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
      
    if (error) {
      console.error("🚨 Error fetching admin reports:", error.message)
    } else {
      setReports(data || [])
    }
  }

  // Admin action: Delete report
  const handleDeleteReport = async (reportId) => {
    if (!window.confirm("Are you sure you want to permanently delete this report?")) return

    const { error } = await supabase.from('reports').delete().eq('id', reportId)
    if (!error) {
      setReports(current => current.filter(r => r.id !== reportId))
    } else {
      alert("Failed to delete report.")
    }
  }

  // Derived State: Apply Filter
  const filteredReports = reportFilter === 'All' 
    ? reports 
    : reports.filter(r => r.type === reportFilter)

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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full flex flex-col md:flex-row gap-8 animate-smooth-appear">
        
        {/* LEFT SIDEBAR NAVIGATION */}
        <aside className="w-full md:w-64 flex-shrink-0 flex flex-col gap-2">
          <div className="mb-6 px-3">
            <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-purple-500/10 text-purple-500 mb-2 inline-block">
              Command Center
            </span>
            <h1 className="text-2xl font-bold font-syne">Admin</h1>
          </div>

          <button 
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all text-left ${
              activeTab === 'reports' 
                ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20' 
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
                ? 'bg-blue-500 text-white shadow-md shadow-blue-500/20' 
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
              
              {/* Header & Controls */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className={`px-5 py-3 rounded-2xl border flex items-center gap-4 ${isDark ? 'bg-[#11131A] border-gray-800/60' : 'bg-white border-gray-100 shadow-sm'}`}>
                  <span className="font-bold text-sm opacity-60 uppercase tracking-wider">Active Incidents</span>
                  <span className="font-black text-2xl text-red-500">{filteredReports.length}</span>
                </div>

                {/* Filter Dropdown */}
                <select 
                  value={reportFilter}
                  onChange={(e) => setReportFilter(e.target.value)}
                  className={`px-4 py-2.5 rounded-xl font-medium text-sm border focus:outline-none transition-colors ${
                    isDark 
                      ? 'bg-[#11131A] border-gray-800 text-white focus:border-purple-500' 
                      : 'bg-white border-gray-200 text-gray-900 focus:border-purple-500'
                  }`}
                >
                  {reportTypes.map(type => (
                    <option key={type} value={type}>{type === 'All' ? 'All Report Types' : type}</option>
                  ))}
                </select>
              </div>

              {/* Data Table */}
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
                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all"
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

          {/* TAB 2: USER ACCOUNTS (Placeholder) */}
          {activeTab === 'users' && (
            <div className={`animate-smooth-appear rounded-3xl border border-dashed flex flex-col items-center justify-center py-24 px-6 text-center ${isDark ? 'border-gray-800 bg-[#11131A]/50' : 'border-gray-300 bg-white/50'}`}>
              <div className="w-16 h-16 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              </div>
              <h2 className="text-xl font-bold font-syne mb-2">User Management</h2>
              <p className="opacity-60 text-sm max-w-sm">
                Moderation tools to suspend accounts, reset passwords, and manage platform roles are coming in the next update.
              </p>
              <span className="mt-6 px-4 py-1.5 rounded-full text-xs font-bold bg-blue-500 text-white shadow-lg shadow-blue-500/20">
                Coming Soon
              </span>
            </div>
          )}

        </div>
      </main>
    </div>
  )
}