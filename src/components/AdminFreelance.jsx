    import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export default function AdminFreelance({ isDark }) {
  const [stats, setStats] = useState({ totalMissions: 0, totalCapital: 0, reports: 0 })
  const [recentActions, setRecentActions] = useState([])
  const [missions, setMissions] = useState([])

  useEffect(() => {
    fetchAdminData()
    // Real-time listener for "Audit Trail" feel
    const channel = supabase.channel('admin-logs')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'jobs' }, payload => {
        addLog(`New mission posted: ${payload.new.title}`)
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  async function fetchAdminData() {
    const { data: jobs } = await supabase.from('jobs').select('*, profiles(full_name)')
    if (jobs) {
      setMissions(jobs)
      const total = jobs.reduce((acc, j) => acc + (j.budget || 0), 0)
      setStats({ totalMissions: jobs.length, totalCapital: total, reports: 0 })
    }
  }

  const addLog = (msg) => {
    setRecentActions(prev => [{ id: Date.now(), msg, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 5))
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-smooth-appear">
      
      {/* COLUMN 1 & 2: Economy & Mission Control */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        
        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className={`p-6 rounded-[2rem] border ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-100 shadow-sm'}`}>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Total Marketplace Volume</p>
            <h3 className="text-3xl font-black text-emerald-500">{stats.totalCapital} DT</h3>
          </div>
          <div className={`p-6 rounded-[2rem] border ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-100 shadow-sm'}`}>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Active Missions</p>
            <h3 className="text-3xl font-black text-[var(--accent)]">{stats.totalMissions}</h3>
          </div>
        </div>

        {/* Live Mission Monitor */}
        <div className={`flex-1 rounded-[2rem] border overflow-hidden ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-100 shadow-sm'}`}>
          <div className="p-6 border-b border-gray-800/10 flex justify-between items-center">
            <h3 className="font-bold font-syne text-sm uppercase tracking-wider">Mission Command</h3>
            <span className="flex items-center gap-2 text-[10px] font-bold text-emerald-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span> LIVE MONITOR
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className={`text-[10px] font-black uppercase opacity-40 ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                <tr>
                  <th className="p-4">Project</th>
                  <th className="p-4">Owner</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/10">
                {missions.map(m => (
                  <tr key={m.id} className="text-xs hover:bg-[var(--accent)]/5 transition-colors">
                    <td className="p-4 font-bold">{m.title}</td>
                    <td className="p-4 opacity-70">{m.profiles?.full_name}</td>
                    <td className="p-4">
                      <span className="px-2 py-1 rounded-md bg-blue-500/10 text-blue-500 font-bold text-[9px]">ACTIVE</span>
                    </td>
                    <td className="p-4 text-right">
                      <button className="text-red-500 font-black hover:underline underline-offset-4">TERMINATE</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* COLUMN 3: Intelligence & Audit Trail */}
      <div className="flex flex-col gap-6">
        
        {/* The Audit Trail (Terminal Look) */}
        <div className={`flex-1 rounded-[2rem] border p-6 font-mono ${isDark ? 'bg-black border-gray-800 text-emerald-500' : 'bg-gray-900 border-gray-800 text-emerald-400 shadow-xl'}`}>
          <h3 className="text-[10px] font-black uppercase mb-4 text-white opacity-50 tracking-widest">System Audit Trail</h3>
          <div className="flex flex-col gap-3">
            {recentActions.length === 0 && <p className="text-[10px] opacity-30 tracking-tighter">Waiting for system events...</p>}
            {recentActions.map(log => (
              <div key={log.id} className="text-[10px] leading-relaxed animate-modal-pop">
                <span className="opacity-40">[{log.time}]</span> {log.msg}
              </div>
            ))}
            <div className="mt-2 text-[10px] animate-pulse">_</div>
          </div>
        </div>

        {/* Categories Distribution */}
        <div className={`p-6 rounded-[2rem] border ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-100 shadow-sm'}`}>
          <h3 className="font-bold text-xs uppercase mb-4">Market Saturation</h3>
          <div className="flex flex-col gap-4">
             {['Dev', 'Design', 'Other'].map(cat => (
               <div key={cat}>
                 <div className="flex justify-between text-[10px] font-bold mb-1 uppercase opacity-60">
                   <span>{cat}</span>
                   <span>40%</span>
                 </div>
                 <div className={`w-full h-1.5 rounded-full ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                    <div className="h-full bg-[var(--accent)] rounded-full" style={{ width: '40%' }}></div>
                 </div>
               </div>
             ))}
          </div>
        </div>

      </div>
    </div>
  )
}