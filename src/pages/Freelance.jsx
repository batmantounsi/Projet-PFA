import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'

export default function Freelance() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div className={`h-screen flex flex-col relative overflow-hidden transition-colors duration-700 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      
      {/* --- CUSTOM SCOPED ANIMATIONS --- */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-12px) rotate(2deg); }
        }
        @keyframes floatReverse {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(12px) rotate(-2deg); }
        }
        .animate-gradient-text {
          background-size: 200% auto;
          animation: gradientShift 4s ease infinite;
        }
        .animate-float {
          animation: float 5s ease-in-out infinite;
        }
        .animate-float-delayed {
          animation: floatReverse 6s ease-in-out infinite;
        }
      `}} />

      <Navbar />

      {/* --- PREMIUM BACKGROUND EFFECTS --- */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="uni-grid opacity-30"></div>
        {/* Floating, pulsing orbs */}
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[var(--accent)]/15 blur-[100px] rounded-full mix-blend-screen animate-float"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-emerald-500/15 blur-[100px] rounded-full mix-blend-screen animate-float-delayed"></div>
      </div>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-2 w-full max-w-5xl mx-auto relative z-10">
        
        {/* --- HEADER SECTION --- */}
        <div className="text-center mb-8 animate-smooth-appear">
          <div className="inline-flex items-center justify-center p-1 rounded-full mb-4 border backdrop-blur-md shadow-sm hover:scale-105 transition-transform duration-500 cursor-default" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.5)' }}>
            <span className="px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-full bg-[var(--accent)] text-white shadow-[0_0_15px_rgba(var(--accent-rgb),0.4)]">
              Nouveau
            </span>
            <span className={`px-3 text-[11px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              UniPlatform Studio
            </span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-black font-syne mb-3 tracking-tighter leading-[1.1]">
            Le Talent FSM, <br />
            {/* Shimmering Animated Gradient Text */}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] via-cyan-400 to-[var(--accent)] drop-shadow-sm animate-gradient-text inline-block">
              Sans Limites.
            </span>
          </h1>
          <p className={`text-sm md:text-base max-w-lg mx-auto font-medium leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Là où les amateurs lâchent, les pros prennent le contrôle
            </p>
          <p className={`text-sm md:text-base max-w-lg mx-auto font-medium leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            L'écosystème professionnel exclusif aux étudiants de la FSM. 
            Choisissez votre voie pour commencer.
          </p>
        </div>

        {/* --- INTERACTIVE CARDS GRID --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full max-w-4xl animate-smooth-appear" style={{ animationDelay: '0.1s' }}>
          
          {/* CARD 1: FREELANCER */}
          <Link 
            to="/freelance/jobs" 
            className={`group relative p-6 rounded-[1.5rem] border backdrop-blur-xl overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(var(--accent-rgb),0.15)] ${isDark ? 'bg-[#11131A]/60 border-gray-800 hover:border-[var(--accent)]/50' : 'bg-white/60 border-gray-200 hover:border-[var(--accent)]/50'}`}
          >
            {/* Corner Glow that expands on hover */}
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-[var(--accent)]/20 rounded-full blur-2xl group-hover:bg-[var(--accent)]/30 group-hover:scale-150 transition-all duration-700 ease-out"></div>
            
            <div className="relative z-10 flex flex-col h-full">
              {/* Floating Icon Container */}
              <div className="w-12 h-12 rounded-xl bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center mb-4 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-500 shadow-inner animate-float">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              </div>
              
              <h2 className="text-xl font-bold font-syne mb-2 group-hover:text-[var(--accent)] transition-colors duration-300">
                Explorer les Missions
              </h2>
              <p className={`text-[13px] leading-relaxed mb-6 flex-grow transition-opacity duration-300 group-hover:opacity-90 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Parcourez les offres du campus, monétisez vos compétences et enrichissez votre portfolio.
              </p>
              
              <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--accent)] mt-auto">
                <span className="relative overflow-hidden pb-0.5">
                  Accéder au marché
                  <span className="absolute left-0 bottom-0 w-full h-[2px] bg-[var(--accent)] -translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-out"></span>
                </span>
                {/* Arrow bounces to the right on hover */}
                <svg className="w-4 h-4 transform group-hover:translate-x-2 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              </div>
            </div>
          </Link>

          {/* CARD 2: CLIENT */}
          <Link 
            to="/freelance/client" 
            className={`group relative p-6 rounded-[1.5rem] border backdrop-blur-xl overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(16,185,129,0.15)] ${isDark ? 'bg-[#11131A]/60 border-gray-800 hover:border-emerald-500/50' : 'bg-white/60 border-gray-200 hover:border-emerald-500/50'}`}
          >
            {/* Corner Glow that expands on hover */}
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl group-hover:bg-emerald-500/30 group-hover:scale-150 transition-all duration-700 ease-out"></div>
            
            <div className="relative z-10 flex flex-col h-full">
              {/* Floating Icon Container */}
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-inner animate-float-delayed">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              </div>
              
              <h2 className="text-xl font-bold font-syne mb-2 group-hover:text-emerald-500 transition-colors duration-300">
                Recruter un Talent
              </h2>
              <p className={`text-[13px] leading-relaxed mb-6 flex-grow transition-opacity duration-300 group-hover:opacity-90 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Publiez vos besoins, comparez les candidatures et trouvez l'étudiant parfait pour votre projet.
              </p>
              
              <div className="flex items-center gap-2 text-[13px] font-bold text-emerald-500 mt-auto">
                <span className="relative overflow-hidden pb-0.5">
                  Ouvrir le studio client
                  <span className="absolute left-0 bottom-0 w-full h-[2px] bg-emerald-500 -translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-out"></span>
                </span>
                <svg className="w-4 h-4 transform group-hover:translate-x-2 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              </div>
            </div>
          </Link>

        </div>

        {/* --- THE MISSING LINK: HUB PRO --- */}
        <div className="mt-8 animate-smooth-appear" style={{ animationDelay: '0.2s' }}>
          <Link 
            to="/freelance/hub" 
            className={`group flex items-center gap-3 px-5 py-2.5 rounded-full text-[13px] font-bold transition-all border backdrop-blur-md overflow-hidden relative ${isDark ? 'bg-white/5 border-white/10 text-gray-300 hover:text-white hover:border-white/30 hover:shadow-[0_0_20px_rgba(255,255,255,0.1)]' : 'bg-black/5 border-black/10 text-gray-600 hover:text-black hover:border-black/30 hover:shadow-[0_0_20px_rgba(0,0,0,0.05)]'}`}
          >
            {/* Shimmer effect that sweeps across the button on hover */}
            <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none z-0"></div>
            
            <svg className="w-4 h-4 opacity-70 group-hover:text-[var(--accent)] transition-colors relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
            <span className="relative z-10">Ou rejoignez directement le Réseau Pro</span>
            <span className="transform group-hover:translate-x-1 transition-transform relative z-10">→</span>
          </Link>
        </div>

      </main>
    </div>
  )
}