import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'

export default function Freelance() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div className={`min-h-screen flex flex-col relative overflow-hidden transition-colors duration-500 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />

      {/* --- BACKGROUND GLOW EFFECTS --- */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[var(--accent)]/10 blur-[120px] rounded-full pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 blur-[120px] rounded-full pointer-events-none animate-pulse" style={{ animationDelay: '1s' }}></div>

      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-6xl mx-auto w-full relative z-10 animate-smooth-appear">
        
        {/* Header animé */}
        <div className="text-center mb-16 transform transition-all hover:scale-105 duration-500">
          <span className="px-4 py-1.5 text-xs font-bold uppercase tracking-widest rounded-full bg-[var(--accent-dim)] text-[var(--accent)] mb-6 inline-block shadow-lg shadow-[var(--accent-glow)]/20">
            UniPlatform Pro
          </span>
          <h1 className="text-5xl md:text-6xl font-black font-syne mb-6 tracking-tight">
            Bienvenue dans <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] to-blue-500">l'Écosystème Pro.</span>
          </h1>
          <p className={`text-lg max-w-2xl mx-auto font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            L'espace où les amateurs lâchent, et les pros prennent le contrôle.<br className="hidden md:block" />
            Choisissez votre voie. Allez-vous construire l'avenir ou recruter ceux qui le feront ?
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
          
          {/* CARTE 1 : FREELANCE (Le Talent) */}
          <Link 
            to="/freelance/jobs" 
            className={`group relative p-8 md:p-10 rounded-[2.5rem] border overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl ${isDark ? 'bg-[#11131A] border-gray-800 hover:border-[var(--accent)]/50 hover:shadow-[var(--accent-glow)]/10' : 'bg-white border-gray-200 hover:border-[var(--accent)]/50 hover:shadow-gray-200/50'}`}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[var(--accent)]/0 via-[var(--accent)]/0 to-[var(--accent)]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            
            <div className="relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center mb-8 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              </div>
              <h2 className="text-3xl font-bold font-syne mb-4 group-hover:text-[var(--accent)] transition-colors duration-300">Je cherche une Mission</h2>
              <p className={`text-sm leading-relaxed mb-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Parcourez les offres, proposez vos services et construisez votre réputation professionnelle sur le campus.
              </p>
              
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--accent)]">
                Accéder au marché 
                <svg className="w-4 h-4 transform group-hover:translate-x-2 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              </div>
            </div>
          </Link>

          {/* CARTE 2 : CLIENT (Le Recruteur) */}
          <Link 
            to="/freelance/client" 
            className={`group relative p-8 md:p-10 rounded-[2.5rem] border overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl ${isDark ? 'bg-[#11131A] border-gray-800 hover:border-emerald-500/50 hover:shadow-emerald-500/10' : 'bg-white border-gray-200 hover:border-emerald-500/50 hover:shadow-gray-200/50'}`}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/0 via-emerald-500/0 to-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            
            <div className="relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-500">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              </div>
              <h2 className="text-3xl font-bold font-syne mb-4 group-hover:text-emerald-500 transition-colors duration-300">Je cherche un Freelancer</h2>
              <p className={`text-sm leading-relaxed mb-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Publiez des missions, gérez les candidatures et trouvez l'étudiant parfait pour réaliser votre projet.
              </p>
              
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-500">
                Ouvrir le studio client
                <svg className="w-4 h-4 transform group-hover:translate-x-2 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              </div>
            </div>
          </Link>

        </div>
      </main>
    </div>
  )
}