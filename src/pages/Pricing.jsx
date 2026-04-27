import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'

const PLANS = [
  {
    id: 'plus',
    name: 'Plus',
    price: '4.99 TND',
    period: '/mois',
    description: 'Pour garder un assistant IA fiable dans votre routine.',
    highlight: 'Le bon départ',
    credits: 50,
    features: ['50 requêtes IA par jour', 'Réponses rapides', 'Historique des conversations', 'Badge Plus sur le profil']
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '9.99 TND',
    period: '/mois',
    description: 'Le meilleur équilibre pour travailler plus vite.',
    highlight: 'Meilleur choix',
    credits: 200,
    isPopular: true,
    features: ['200 requêtes IA par jour', 'Analyse de PDF avancée', 'Modèles IA ultra-rapides', 'Badge Pro exclusif']
  },
  {
    id: 'promax',
    name: 'Pro Max',
    price: '19.99 TND',
    period: '/mois',
    description: 'La puissance absolue sans limites.',
    highlight: 'Sans plafond',
    credits: 9999,
    features: ['Requêtes illimitées', 'Accès prioritaire aux serveurs', 'Support 24/7', 'Badge Pro Max VIP']
  }
]

const PLAN_SIGNALS = ['Crédits instantanés', 'Chat + PDF', 'Historique synchronisé']

export default function Pricing() {
  const { user, profile, setProfile } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'

  const [processingPlan, setProcessingPlan] = useState(null)
  const [statusMessage, setStatusMessage] = useState('')

  const handleSubscribe = async (plan) => {
    if (!user?.id || processingPlan) return

    setProcessingPlan(plan.id)
    setStatusMessage('')

    await new Promise(resolve => setTimeout(resolve, 900))

    const { error } = await supabase
      .from('profiles')
      .update({
        subscription_plan: plan.id,
        ai_credits: plan.credits
      })
      .eq('id', user.id)

    if (!error) {
      setProfile({ ...profile, subscription_plan: plan.id, ai_credits: plan.credits })
      setStatusMessage(`Forfait ${plan.name} activé avec succès.`)
      setTimeout(() => navigate('/chat'), 700)
    } else {
      setStatusMessage("Erreur lors de l'activation du forfait.")
    }

    setProcessingPlan(null)
  }

  return (
    <div className={`h-screen flex flex-col relative overflow-hidden transition-colors duration-700 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideUpFade {
          0% { opacity: 0; transform: translateY(28px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes neonPulse {
          0%, 100% { box-shadow: 0 18px 55px rgba(var(--accent-rgb), 0.16), inset 0 1px 0 rgba(255,255,255,0.08); border-color: rgba(var(--accent-rgb), 0.45); }
          50% { box-shadow: 0 24px 70px rgba(var(--accent-rgb), 0.28), inset 0 1px 0 rgba(255,255,255,0.14); border-color: rgba(var(--accent-rgb), 0.9); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg) scale(1); }
          50% { transform: translateY(-15px) rotate(2deg) scale(1.05); }
        }
        @keyframes floatReverse {
          0%, 100% { transform: translateY(0px) rotate(0deg) scale(1); }
          50% { transform: translateY(15px) rotate(-2deg) scale(1.05); }
        }
        .animate-pricing-card {
          animation: slideUpFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .animate-neon-pulse {
          animation: neonPulse 3s ease-in-out infinite;
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        .animate-float-delayed {
          animation: floatReverse 7s ease-in-out infinite;
        }
      `}} />

      <Navbar />

      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="uni-grid opacity-25"></div>
        <div
          className="absolute inset-0 opacity-80"
          style={{
            background: isDark
              ? 'radial-gradient(circle at 24% 18%, rgba(var(--accent-rgb),0.18), transparent 28%), radial-gradient(circle at 76% 86%, rgba(34,211,238,0.12), transparent 30%), linear-gradient(180deg, rgba(255,255,255,0.035), transparent 38%)'
              : 'radial-gradient(circle at 24% 18%, rgba(var(--accent-rgb),0.12), transparent 30%), radial-gradient(circle at 76% 86%, rgba(14,165,233,0.10), transparent 32%), linear-gradient(180deg, rgba(255,255,255,0.8), transparent 44%)'
          }}
        />
      </div>

      {processingPlan && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-16 h-16 mb-6">
            <div className="absolute inset-0 border-4 border-white/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center text-white">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M13 2 4 14h7l-1 8 10-13h-7l0-7Z" />
              </svg>
            </div>
          </div>
          <p className="text-white font-black font-syne text-2xl tracking-wide animate-pulse">Activation en cours...</p>
          <p className="text-white/60 text-sm mt-3 font-medium">Préparation de vos crédits UniAssistant</p>
        </div>
      )}

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-3 w-full relative z-10">
        <div className="text-center mb-4 lg:mb-5 animate-smooth-appear max-w-3xl mx-auto">
          <div className="inline-flex items-center justify-center p-1 rounded-full mb-3 border backdrop-blur-md shadow-sm hover:scale-105 transition-transform duration-500 cursor-default" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.5)' }}>
            <span className="px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-full bg-purple-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]">
              Intelligence Artificielle
            </span>
            <span className={`px-3 text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              UniAssistant V2
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl xl:text-5xl font-black font-syne mb-2 leading-[1.02] tracking-tight hover:scale-[1.02] transition-transform duration-500 origin-center cursor-default">
            Passez à la vitesse supérieure avec <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] via-purple-400 to-[var(--accent)] bg-[length:200%_auto] animate-[gradientShift_4s_ease_infinite] drop-shadow-sm inline-block pb-1">
              UniAssistant
            </span>
          </h1>
          <p className={`text-xs md:text-sm font-medium leading-relaxed max-w-xl mx-auto ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Débloquez plus de requêtes, gardez votre historique et accélérez vos révisions avec un assistant IA intégré à UniPlatform.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {PLAN_SIGNALS.map((signal) => (
              <span
                key={signal}
                className={`rounded-full border px-2.5 py-0.5 text-[9px] font-black uppercase tracking-[0.16em] backdrop-blur-md ${
                  isDark
                    ? 'border-white/10 bg-white/[0.04] text-white/60'
                    : 'border-black/10 bg-white/70 text-black/50'
                }`}
              >
                {signal}
              </span>
            ))}
          </div>
          {statusMessage && (
            <p className={`mx-auto mt-3 w-fit rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur-md ${statusMessage.includes('Erreur') ? 'border-red-500/20 bg-red-500/10 text-red-400' : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'}`}>
              {statusMessage}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 lg:gap-4 items-stretch max-w-5xl mx-auto w-full relative">
          {PLANS.map((plan, index) => {
            const isCurrentPlan = profile?.subscription_plan === plan.id

            return (
              <div
                key={plan.id}
                style={{ animationDelay: `${index * 0.15}s` }}
                className="animate-pricing-card h-full relative z-10 hover:z-50"
              >
                <div
                  className={`group/card relative p-4 lg:p-5 h-full rounded-[1.25rem] border backdrop-blur-xl flex flex-col transition-all duration-500 ease-out transform hover:scale-[1.018] hover:-translate-y-1.5 hover:shadow-[0_24px_60px_rgba(0,0,0,0.32)] will-change-transform origin-bottom ${
                    plan.isPopular
                      ? `md:-translate-y-2 animate-neon-pulse hover:border-[var(--accent)] ${isDark ? 'bg-[#11131A]/95' : 'bg-white/95'}`
                      : `${isDark ? 'bg-[#11131A]/70 border-white/10 hover:bg-[#11131A]/95 hover:border-[var(--accent)]/45' : 'bg-white/75 border-black/10 hover:bg-white/95 hover:border-[var(--accent)]/45'}`
                  }`}
                >
                  {!plan.isPopular && (
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/50 to-transparent opacity-80" />
                  )}
                  <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[var(--accent)]/10 blur-2xl transition-opacity duration-500 group-hover/card:opacity-100 opacity-40" />

                  {plan.isPopular && (
                    <div className={`absolute -top-3 left-1/2 z-20 transform -translate-x-1/2 bg-gradient-to-r from-[var(--accent)] to-purple-500 text-white text-[8px] font-black uppercase tracking-widest py-1 px-4 rounded-full shadow-[0_0_15px_rgba(var(--accent-rgb),0.5)] ring-4 ${isDark ? 'ring-[#080A10]' : 'ring-[#FAFAFA]'} flex items-center gap-1.5 group-hover/card:-translate-y-0.5 transition-transform duration-500`}>
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="m12 2.5 2.84 5.76 6.36.92-4.6 4.49 1.09 6.33L12 17.01 6.31 20l1.09-6.33-4.6-4.49 6.36-.92L12 2.5Z" />
                      </svg>
                      Le plus populaire
                    </div>
                  )}

                  <div className="mb-3 relative">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div>
                        <p className="mb-1 text-[9px] font-black uppercase tracking-[0.16em] text-[var(--accent)]/80">{plan.highlight}</p>
                        <h3 className={`text-xl lg:text-2xl font-black font-syne transition-colors duration-300 ${plan.isPopular ? 'text-[var(--accent)]' : 'group-hover/card:text-[var(--accent)]'}`}>
                          {plan.name}
                        </h3>
                      </div>
                      <div className={`rounded-full border px-2.5 py-1 text-[10px] font-black ${isDark ? 'border-white/10 bg-white/[0.04] text-white/60' : 'border-black/10 bg-black/[0.03] text-black/50'}`}>
                        {plan.credits === 9999 ? '∞' : plan.credits}
                      </div>
                    </div>
                    <p className={`text-[11px] min-h-[34px] leading-relaxed transition-opacity duration-300 group-hover/card:opacity-100 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {plan.description}
                    </p>
                  </div>

                  <div className="flex items-baseline gap-1 mb-4 pb-4 border-b border-gray-500/10 transform origin-left transition-transform duration-300 group-hover/card:translate-x-1">
                    <span className={`text-3xl lg:text-[2.35rem] font-black tracking-tight transition-colors duration-300 ${plan.isPopular ? (isDark ? 'text-white' : 'text-gray-950') : isDark ? 'group-hover/card:text-white' : 'group-hover/card:text-gray-950'}`}>{plan.price.split(' ')[0]}</span>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-bold text-[var(--accent)]">{plan.price.split(' ')[1]}</span>
                      <span className="text-[9px] font-medium uppercase tracking-wider opacity-50">{plan.period}</span>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col gap-2.5 text-xs lg:text-[13px] font-medium text-left mb-5">
                    {plan.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-2 group/feature cursor-default">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 transition-all duration-300 ${plan.isPopular ? 'bg-[var(--accent)] text-white shadow-md group-hover/card:shadow-[0_0_15px_rgba(var(--accent-rgb),0.5)]' : 'bg-[var(--accent-dim)] text-[var(--accent)] group-hover/feature:scale-125 group-hover/feature:bg-[var(--accent)] group-hover/feature:text-white'}`}>
                          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <span className={`leading-relaxed transition-all duration-300 group-hover/feature:translate-x-1 ${isDark ? 'text-gray-300 group-hover/feature:text-white' : 'text-gray-600 group-hover/feature:text-black'}`}>
                          {feature}
                        </span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handleSubscribe(plan)}
                    aria-busy={processingPlan === plan.id}
                    disabled={isCurrentPlan || Boolean(processingPlan)}
                    className={`w-full py-2.5 mt-auto rounded-xl text-sm font-bold transition-all duration-300 overflow-hidden relative flex items-center justify-center min-h-[42px] ${
                      isCurrentPlan
                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 cursor-default'
                        : plan.isPopular
                          ? 'bg-[var(--accent)] hover:brightness-110 text-white shadow-[0_10px_20px_rgba(var(--accent-rgb),0.3)] active:scale-95 group-hover/card:shadow-[0_15px_30px_rgba(var(--accent-rgb),0.5)] group-hover/card:scale-105'
                          : isDark
                            ? 'bg-white/5 hover:bg-white/10 text-white border border-white/10 active:scale-95 group-hover/card:bg-[var(--accent)] group-hover/card:border-[var(--accent)] group-hover/card:shadow-[0_10px_20px_rgba(var(--accent-rgb),0.3)]'
                            : 'bg-black/5 hover:bg-black/10 text-gray-900 border border-black/10 active:scale-95 group-hover/card:bg-[var(--accent)] group-hover/card:text-white group-hover/card:border-[var(--accent)] group-hover/card:shadow-[0_10px_20px_rgba(var(--accent-rgb),0.3)]'
                    }`}
                  >
                    {!isCurrentPlan && !processingPlan && (
                      <div className="absolute inset-0 -translate-x-full group-hover/card:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none z-0"></div>
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      {isCurrentPlan ? (
                        <>
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
                          </svg>
                          Forfait actuel
                        </>
                      ) : (
                        'Choisir ce forfait'
                      )}
                      {!isCurrentPlan && <svg className="w-3.5 h-3.5 transform group-hover/card:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>}
                    </span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <p className="mt-4 text-[10px] font-medium opacity-45 max-w-lg mx-auto text-center hover:opacity-100 transition-opacity duration-300">
          Vos crédits sont activés instantanément sur votre compte UniPlatform.
        </p>
      </main>
    </div>
  )
}
