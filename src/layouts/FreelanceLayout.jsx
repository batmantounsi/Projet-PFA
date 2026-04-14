import { Link, Outlet, useLocation } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'

export default function FreelanceLayout() {
  const { theme } = useTheme()
  const location = useLocation()
  const isDark = theme === 'dark'

  // Fonction pour savoir quel onglet est actif
  const isActive = (path) => location.pathname === path

  return (
    <div className={`h-screen w-full flex overflow-hidden ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      
      {/* 1. THE SLIM NAV (Left Column) - App-within-an-App vibe */}
      <nav className={`w-20 h-full shrink-0 flex flex-col items-center py-8 border-r relative z-10 transition-colors ${isDark ? 'bg-[#0B0E14] border-gray-800/60' : 'bg-white border-gray-200'}`}>
        
        {/* Logo / Retour Campus */}
        <Link to="/feed" title="Retour au Campus Social" className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--accent)] to-blue-600 flex items-center justify-center text-white mb-10 hover:scale-105 transition-transform shadow-lg shadow-[var(--accent-glow)]/20">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
        </Link>

        {/* Navigation Icons */}
        <div className="flex flex-col gap-6 flex-1 w-full px-3">
          <NavItem to="/freelance" icon={<GatewayIcon />} active={isActive('/freelance')} tooltip="Portail" isDark={isDark} />
          <div className={`w-full h-px opacity-20 my-2 ${isDark ? 'bg-white' : 'bg-black'}`}></div>
          <NavItem to="/freelance/jobs" icon={<JobsIcon />} active={isActive('/freelance/jobs')} tooltip="Marché" isDark={isDark} />
          <NavItem to="/freelance/hub" icon={<HubIcon />} active={isActive('/freelance/hub')} tooltip="Hub Pro" isDark={isDark} />
          <NavItem to="/freelance/client" icon={<ClientIcon />} active={isActive('/freelance/client')} tooltip="Studio Client" isDark={isDark} />
        </div>

        {/* Profil Icon (Bottom) */}
        <div className="mt-auto">
          <button className="w-10 h-10 rounded-full bg-gray-500 overflow-hidden border-2 border-transparent hover:border-[var(--accent)] transition-all">
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="Profile" className="w-full h-full object-cover" />
          </button>
        </div>
      </nav>

      {/* 2. THE DYNAMIC WORKSPACE (Center & Right Columns via Outlet) */}
      <main className="flex-1 h-full overflow-y-auto overflow-x-hidden relative">
        <div className="absolute top-0 left-0 w-full h-96 bg-[var(--accent)]/5 blur-[120px] pointer-events-none -z-10"></div>
        {/* L'Outlet de React Router va injecter le composant enfant ici (ex: FreelanceJobs, FreelanceHub) */}
        <Outlet />
      </main>

    </div>
  )
}

// --- Composants UI Internes (Icônes et Boutons) ---

function NavItem({ to, icon, active, tooltip, isDark }) {
  return (
    <Link to={to} className="relative group w-full aspect-square flex items-center justify-center">
      {active && (
        <div className="absolute left-0 w-1 h-8 bg-[var(--accent)] rounded-r-full shadow-[0_0_10px_var(--accent)]"></div>
      )}
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${active ? (isDark ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'bg-[var(--accent)]/10 text-[var(--accent)]') : (isDark ? 'text-gray-500 hover:text-white hover:bg-white/5' : 'text-gray-400 hover:text-gray-900 hover:bg-gray-100')}`}>
        {icon}
      </div>
      {/* Tooltip Hover */}
      <div className={`absolute left-16 px-3 py-1.5 rounded-lg text-xs font-bold opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all pointer-events-none whitespace-nowrap z-50 ${isDark ? 'bg-gray-800 text-white' : 'bg-black text-white'}`}>
        {tooltip}
      </div>
    </Link>
  )
}

// Icônes SVG simplifiées pour la lisibilité
const GatewayIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
const JobsIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
const HubIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
const ClientIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>