import { Link, Outlet, useLocation } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import TitleBar from '../components/TitleBar' // <-- ADD THIS IMPORT

export default function FreelanceLayout() {
  const { theme } = useTheme()
  const { profile } = useAuth()
  const location = useLocation()
  const isDark = theme === 'dark'

  const isActive = (path) => location.pathname === path

  return (
    // 1. Changed the root to flex-col to stack the TitleBar and Workspace
    <div className={`h-screen w-full flex flex-col overflow-hidden ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      
      {/* 2. ADD THE TITLE BAR AT THE VERY TOP */}
      <TitleBar />

      {/* 3. Wrap your existing sidebar and main content in a flex-1 row */}
      <div className="flex-1 w-full flex overflow-hidden relative">
        {/* THE EXPANDABLE NAV (Left Column) */}
        <nav className={`group w-20 hover:w-64 h-full shrink-0 flex flex-col py-8 border-r relative z-20 transition-all duration-300 ease-in-out ${isDark ? 'bg-[#0B0E14] border-gray-800/60' : 'bg-white border-gray-200'}`}>
          
          {/* Logo / Retour Campus */}
          <div className="px-4 mb-10 flex items-center overflow-hidden">
            <Link to="/feed" title="Retour au Campus Social" className="w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br from-[var(--accent)] to-blue-600 flex items-center justify-center text-white hover:scale-105 transition-transform shadow-lg shadow-[var(--accent-glow)]/20">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </Link>
            <div className="max-w-0 opacity-0 group-hover:max-w-[150px] group-hover:opacity-100 transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden">
              <span className="ml-3 font-bold font-syne text-lg tracking-wide">Campus</span>
            </div>
          </div>

          {/* Navigation Icons */}
          <div className="flex flex-col gap-4 flex-1 w-full px-4">
            <NavItem to="/freelance" icon={<GatewayIcon />} label="Portail" active={isActive('/freelance')} isDark={isDark} />
            
            <div className={`w-full h-px opacity-20 my-1 ${isDark ? 'bg-white' : 'bg-black'}`}></div>
            
            <NavItem to="/freelance/jobs" icon={<JobsIcon />} label="Marché" active={isActive('/freelance/jobs')} isDark={isDark} />
            <NavItem to="/freelance/hub" icon={<HubIcon />} label="Hub Pro" active={isActive('/freelance/hub')} isDark={isDark} />
            <NavItem to="/freelance/client" icon={<ClientIcon />} label="Studio Client" active={isActive('/freelance/client')} isDark={isDark} />
          </div>

          {/* Profil Icon (Bottom) */}
          <div className="mt-auto px-4 flex items-center overflow-hidden">
            <Link to="/profile" className="w-12 h-12 shrink-0 rounded-full bg-gray-500 flex items-center justify-center font-bold text-white overflow-hidden border-2 border-transparent hover:border-[var(--accent)] transition-all">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                profile?.full_name?.charAt(0).toUpperCase() || 'U'
              )}
            </Link>
            <div className="max-w-0 opacity-0 group-hover:max-w-[150px] group-hover:opacity-100 transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden flex flex-col justify-center ml-3">
              <span className="text-sm font-bold leading-tight truncate">{profile?.full_name?.split(' ')[0] || 'Profil'}</span>
              <span className="text-[10px] opacity-60 uppercase tracking-wider">Paramètres</span>
            </div>
          </div>
        </nav>

        {/* THE DYNAMIC WORKSPACE */}
        <main className="flex-1 h-full overflow-y-auto overflow-x-hidden relative">
          <div className="absolute top-0 left-0 w-full h-96 bg-[var(--accent)]/5 blur-[120px] pointer-events-none -z-10"></div>
          <Outlet />
        </main>
      </div>

    </div>
  )
}

// --- Composants UI Internes ---
function NavItem({ to, icon, label, active, isDark }) {
  return (
    <Link to={to} className={`relative flex items-center rounded-2xl transition-all duration-300 ${active ? (isDark ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'bg-[var(--accent)]/10 text-[var(--accent)]') : (isDark ? 'text-gray-500 hover:text-white hover:bg-white/5' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100')}`}>
      {active && <div className="absolute -left-4 w-1 h-8 bg-[var(--accent)] rounded-r-full shadow-[0_0_10px_var(--accent)]"></div>}
      <div className="w-12 h-12 shrink-0 flex items-center justify-center">{icon}</div>
      <div className="max-w-0 opacity-0 group-hover:max-w-[150px] group-hover:opacity-100 transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden">
        <span className="font-bold text-sm ml-1 pr-4">{label}</span>
      </div>
    </Link>
  )
}

// Icônes SVG
const GatewayIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
const JobsIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
const HubIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
const ClientIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>