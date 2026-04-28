import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'

const journeys = [
  {
    to: '/freelance/jobs',
    accent: 'blue',
    label: 'Freelancer',
    title: 'Explorer les missions',
    description: 'Trouvez des projets campus, proposez vos compétences et construisez un portfolio visible par la communauté FSM.',
    action: 'Voir le marché',
    stats: ['Missions campus', 'Pitch rapide', 'Portfolio actif']
  },
  {
    to: '/freelance/client',
    accent: 'emerald',
    label: 'Client',
    title: 'Recruter un talent',
    description: 'Publiez un besoin, comparez les candidatures et contactez directement les étudiants les plus adaptés à votre projet.',
    action: 'Ouvrir le studio',
    stats: ['Brief guidé', 'Candidatures triées', 'Suivi simple']
  }
]

const IconBriefcase = () => (
  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10 6V5a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v1m-9 4.5A22.8 22.8 0 0 0 12 12a22.8 22.8 0 0 0 7-1.5M6 6h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a2 2 0 0 1 2-2Z" />
  </svg>
)

const IconUsers = () => (
  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 19c0-2.2-1.8-4-4-4s-4 1.8-4 4m8-10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm3.5 9.5c1-.7 1.5-1.7 1.5-3 0-1.9-1.1-3.5-2.7-4.2M4.5 18.5c-1-.7-1.5-1.7-1.5-3 0-1.9 1.1-3.5 2.7-4.2" />
  </svg>
)

const IconNetwork = () => (
  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 14a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM7 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10-14a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM9.6 6.5l4.8 11M14.4 6.5l-4.8 11" />
  </svg>
)

const iconByAccent = {
  blue: <IconBriefcase />,
  emerald: <IconUsers />
}

export default function Freelance() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div className={`min-h-screen flex flex-col overflow-x-hidden transition-colors duration-500 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#F6F8FC] text-gray-950'}`}>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes freelanceGradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes freelancePanelIn {
          from { opacity: 0; transform: translateY(18px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes freelanceSheen {
          from { transform: translateX(-120%); }
          to { transform: translateX(120%); }
        }
        .freelance-gradient-text {
          background-size: 220% auto;
          animation: freelanceGradient 7s ease infinite;
        }
        .freelance-panel-in {
          opacity: 0;
          animation: freelancePanelIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .freelance-sheen {
          animation: freelanceSheen 1.2s ease;
        }
      ` }} />

      <Navbar />

      <main className="relative flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 uni-grid opacity-50" />
          <div className={`absolute inset-0 ${isDark ? 'bg-[linear-gradient(135deg,rgba(75,123,255,0.13),transparent_34%,rgba(16,185,129,0.09)_68%,transparent)]' : 'bg-[linear-gradient(135deg,rgba(58,106,255,0.12),transparent_36%,rgba(16,185,129,0.11)_72%,transparent)]'}`} />
          <div className={`absolute inset-x-0 top-0 h-40 ${isDark ? 'bg-gradient-to-b from-[#07090F] to-transparent' : 'bg-gradient-to-b from-[#F6F8FC] to-transparent'}`} />
        </div>

        <section className="relative z-10 mx-auto flex min-h-[calc(100vh-9rem)] w-full max-w-6xl flex-col justify-center gap-8">
          <div className="freelance-panel-in max-w-3xl" style={{ animationDelay: '0.02s' }}>
            <div className={`mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-black uppercase tracking-widest backdrop-blur-xl ${isDark ? 'border-white/10 bg-white/[0.04] text-gray-300' : 'border-black/10 bg-white/70 text-gray-600 shadow-sm'}`}>
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.75)]" />
              UniPlatform Studio
            </div>

            <h1 className="font-syne text-4xl font-black leading-[1.04] tracking-normal sm:text-5xl lg:text-7xl">
              Le talent FSM,
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] via-cyan-400 to-emerald-400 freelance-gradient-text">
                prêt à travailler.
              </span>
            </h1>

            <p className={`mt-5 max-w-2xl text-base font-medium leading-8 sm:text-lg ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              Un espace plus direct pour trouver une mission, publier un besoin ou rejoindre le réseau pro des étudiants.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_1fr_0.76fr] lg:items-stretch">
            {journeys.map((item, index) => {
              const isEmerald = item.accent === 'emerald'
              const accentClass = isEmerald ? 'text-emerald-400' : 'text-[var(--accent)]'
              const bgClass = isEmerald ? 'bg-emerald-500/10' : 'bg-[var(--accent-dim)]'
              const hoverBorder = isEmerald ? 'hover:border-emerald-400/50 hover:shadow-emerald-950/20' : 'hover:border-[var(--accent)]/50 hover:shadow-blue-950/20'

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`group freelance-panel-in relative min-h-[320px] overflow-hidden rounded-2xl border p-6 shadow-xl shadow-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${hoverBorder} ${isDark ? 'border-white/10 bg-[#10141E]/80' : 'border-gray-200 bg-white/85'}`}
                  style={{ animationDelay: `${0.12 + index * 0.08}s` }}
                >
                  <div className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <div className="freelance-sheen absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                  </div>

                  <div className="relative flex h-full flex-col">
                    <div className="mb-7 flex items-start justify-between gap-4">
                      <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${bgClass} ${accentClass} transition-transform duration-300 group-hover:scale-105`}>
                        {iconByAccent[item.accent]}
                      </div>
                      <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${isDark ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
                        {item.label}
                      </span>
                    </div>

                    <h2 className="font-syne text-2xl font-black tracking-normal transition-colors duration-300 group-hover:text-[var(--accent)]">
                      {item.title}
                    </h2>
                    <p className={`mt-3 flex-1 text-sm font-medium leading-7 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {item.description}
                    </p>

                    <div className="mt-6 flex flex-wrap gap-2">
                      {item.stats.map(stat => (
                        <span key={stat} className={`rounded-full border px-3 py-1 text-[11px] font-bold ${isDark ? 'border-white/10 bg-white/[0.03] text-gray-300' : 'border-gray-200 bg-gray-50 text-gray-600'}`}>
                          {stat}
                        </span>
                      ))}
                    </div>

                    <div className={`mt-8 flex items-center justify-between border-t pt-5 ${isDark ? 'border-white/10' : 'border-gray-100'}`}>
                      <span className={`text-sm font-black ${isEmerald ? 'text-emerald-400' : 'text-[var(--accent)]'}`}>
                        {item.action}
                      </span>
                      <span className={`flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 group-hover:translate-x-1 ${isEmerald ? 'bg-emerald-500 text-white' : 'bg-[var(--accent)] text-white'}`}>
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 12h14m-6-6 6 6-6 6" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}

            <Link
              to="/freelance/hub"
              className={`group freelance-panel-in relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 ${isDark ? 'border-white/10 bg-white/[0.04] hover:border-white/25' : 'border-gray-200 bg-white/70 shadow-sm hover:border-gray-300'}`}
              style={{ animationDelay: '0.3s' }}
            >
              <div className="flex h-full min-h-[240px] flex-col">
                <div className={`mb-6 flex h-12 w-12 items-center justify-center rounded-2xl ${isDark ? 'bg-white/5 text-gray-200' : 'bg-gray-100 text-gray-700'}`}>
                  <IconNetwork />
                </div>
                <span className={`text-[11px] font-black uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  Réseau pro
                </span>
                <h2 className="mt-3 font-syne text-2xl font-black tracking-normal">
                  Rejoindre le Hub
                </h2>
                <p className={`mt-3 flex-1 text-sm font-medium leading-7 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Partagez vos projets, trouvez des profils à suivre et restez visible dans l’écosystème freelance.
                </p>
                <div className="mt-6 flex items-center gap-2 text-sm font-black text-[var(--accent)]">
                  Ouvrir le réseau
                  <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </div>
              </div>
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
