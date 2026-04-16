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
    description: 'Idéal pour une utilisation régulière.',
    credits: 50,
    features: ['50 requêtes IA par jour', 'Temps de réponse rapide', 'Historique des conversations', 'Badge Plus sur le profil']
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '9.99 TND',
    period: '/mois',
    description: 'Pour les étudiants exigeants.',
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
    credits: 9999,
    features: ['Requêtes illimitées (∞)', 'Accès prioritaire aux serveurs', 'Support 24/7', 'Badge Pro Max VIP']
  }
]

export default function Pricing() {
  const { user, profile, setProfile } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'

  const [processingPlan, setProcessingPlan] = useState(null)

  const handleSubscribe = async (plan) => {
    setProcessingPlan(plan.id)
    
    await new Promise(resolve => setTimeout(resolve, 2000))

    const { error } = await supabase
      .from('profiles')
      .update({ 
        subscription_plan: plan.id,
        ai_credits: plan.credits 
      })
      .eq('id', user.id)

    if (!error) {
      setProfile({ ...profile, subscription_plan: plan.id, ai_credits: plan.credits })
      alert(`🎉 Félicitations ! Vous êtes maintenant abonné au forfait ${plan.name}.`)
      navigate('/chat')
    } else {
      alert("Erreur lors de l'abonnement.")
    }
    setProcessingPlan(null)
  }

  return (
    <div className={`h-screen flex flex-col relative overflow-hidden transition-colors duration-700 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      
      {/* --- CUSTOM SCOPED ANIMATIONS --- */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideUpFade {
          0% { opacity: 0; transform: translateY(40px) scale(0.95); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes neonPulse {
          0%, 100% { box-shadow: 0 0 10px rgba(var(--accent-rgb), 0.2), inset 0 0 5px rgba(var(--accent-rgb), 0.1); border-color: rgba(var(--accent-rgb), 0.4); }
          50% { box-shadow: 0 0 30px rgba(var(--accent-rgb), 0.5), inset 0 0 15px rgba(var(--accent-rgb), 0.2); border-color: rgba(var(--accent-rgb), 1); }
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

      {/* --- PREMIUM BACKGROUND EFFECTS --- */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="uni-grid opacity-30"></div>
        <div className="absolute top-0 left-1/4 w-[400px] h-[400px] bg-purple-500/10 blur-[100px] rounded-full mix-blend-screen animate-float"></div>
        <div className="absolute bottom-0 right-1/4 w-[300px] h-[300px] bg-[var(--accent)]/10 blur-[100px] rounded-full mix-blend-screen animate-float-delayed" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* LOADING OVERLAY */}
      {processingPlan && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
           <div className="relative w-16 h-16 mb-6">
             <div className="absolute inset-0 border-4 border-white/20 rounded-full"></div>
             <div className="absolute inset-0 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div>
             <div className="absolute inset-0 flex items-center justify-center text-white">⚡</div>
           </div>
           <p className="text-white font-black font-syne text-2xl tracking-wide animate-pulse">Activation en cours...</p>
           <p className="text-white/60 text-sm mt-3 font-medium">Préparation de vos crédits UniAssistant 🎓</p>
        </div>
      )}

      {/* ZERO-SCROLL MAIN CONTAINER */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 w-full h-full relative z-10">
        
        {/* HEADER */}
        <div className="text-center mb-8 lg:mb-10 animate-smooth-appear max-w-3xl mx-auto">
          <div className="inline-flex items-center justify-center p-1 rounded-full mb-4 border backdrop-blur-md shadow-sm hover:scale-105 transition-transform duration-500 cursor-default" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.5)' }}>
            <span className="px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-full bg-purple-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]">
              Intelligence Artificielle
            </span>
            <span className={`px-3 text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              UniAssistant V2
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl font-black font-syne mb-3 leading-[1.1] tracking-tighter hover:scale-105 transition-transform duration-500 origin-center cursor-default">
            Passez à la vitesse supérieure avec <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] via-purple-400 to-[var(--accent)] bg-[length:200%_auto] animate-[gradientShift_4s_ease_infinite] drop-shadow-sm inline-block pb-1">
              UniAssistant
            </span>
          </h1>
          <p className={`text-sm md:text-base font-medium leading-relaxed max-w-xl mx-auto ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Débloquez tout le potentiel de l'intelligence artificielle pour vos études. Choisissez le forfait qui correspond à votre ambition.
          </p>
        </div>

        {/* PRICING GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6 items-stretch max-w-5xl mx-auto w-full relative">
          
          {PLANS.map((plan, index) => {
            const isCurrentPlan = profile?.subscription_plan === plan.id;
            
            return (
              // 🚨 THE FIX: A dedicated wrapper div handles the entrance animation, 
              // freeing the inner card to use standard Tailwind transform/hover!
              <div 
                key={plan.id}
                style={{ animationDelay: `${index * 0.15}s` }}
                className="animate-pricing-card h-full relative z-10 hover:z-50"
              >
                <div 
                  className={`group/card relative p-5 lg:p-6 h-full rounded-[1.5rem] lg:rounded-[2rem] border backdrop-blur-xl flex flex-col transition-all duration-500 ease-out transform hover:scale-[1.06] hover:-translate-y-3 hover:shadow-[0_30px_60px_rgba(0,0,0,0.4)] will-change-transform origin-bottom ${
                    plan.isPopular 
                      ? `md:-translate-y-2 animate-neon-pulse hover:border-[var(--accent)] ${isDark ? 'bg-[#11131A]/95' : 'bg-white/95'}` 
                      : `${isDark ? 'bg-[#11131A]/60 border-gray-800 hover:bg-[#11131A]/95 hover:border-[var(--accent)]/50' : 'bg-white/60 border-gray-200 hover:bg-white/95 hover:border-[var(--accent)]/50'}`
                  }`}
                >
                  
                  {/* Popular Badge */}
                  {plan.isPopular && (
                    <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-[var(--accent)] to-purple-500 text-white text-[9px] font-black uppercase tracking-widest py-1 px-4 rounded-full shadow-[0_0_15px_rgba(var(--accent-rgb),0.5)] flex items-center gap-1 group-hover/card:scale-110 group-hover/card:-translate-y-1 transition-transform duration-500">
                      <span className="animate-pulse">⭐</span> Le plus populaire
                    </div>
                  )}

                  {/* Plan Header */}
                  <div className="mb-4">
                    <h3 className={`text-2xl font-black font-syne mb-1 transition-colors duration-300 ${plan.isPopular ? 'text-[var(--accent)]' : 'group-hover/card:text-[var(--accent)]'}`}>
                      {plan.name}
                    </h3>
                    <p className={`text-xs min-h-[36px] leading-relaxed transition-opacity duration-300 group-hover/card:opacity-100 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {plan.description}
                    </p>
                  </div>
                  
                  {/* Price Tag (Zooms explicitly on hover) */}
                  <div className="flex items-baseline gap-1 mb-5 pb-5 border-b border-gray-500/10 transform origin-left transition-transform duration-300 group-hover/card:scale-110">
                    <span className={`text-3xl lg:text-4xl font-black tracking-tight transition-colors duration-300 ${plan.isPopular ? 'text-white' : 'group-hover/card:text-white'}`}>{plan.price.split(' ')[0]}</span>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-bold text-[var(--accent)]">{plan.price.split(' ')[1]}</span>
                      <span className="text-[9px] font-medium uppercase tracking-wider opacity-50">{plan.period}</span>
                    </div>
                  </div>

                  {/* Features List */}
                  <div className="flex-1 flex flex-col gap-3 text-[13px] font-medium text-left mb-6">
                    {plan.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-2 group/feature cursor-default">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 transition-all duration-300 ${plan.isPopular ? 'bg-[var(--accent)] text-white shadow-md group-hover/card:shadow-[0_0_15px_rgba(var(--accent-rgb),0.5)]' : 'bg-[var(--accent-dim)] text-[var(--accent)] group-hover/feature:scale-125 group-hover/feature:bg-[var(--accent)] group-hover/feature:text-white'}`}>
                          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <span className={`leading-relaxed transition-all duration-300 group-hover/feature:translate-x-1 ${isDark ? 'text-gray-300 group-hover/feature:text-white' : 'text-gray-600 group-hover/feature:text-black'}`}>
                          {feature}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* CTA Button */}
                  <button 
                    onClick={() => handleSubscribe(plan)}
                    disabled={isCurrentPlan || processingPlan}
                    className={`w-full py-3 mt-auto rounded-xl text-sm font-bold transition-all duration-300 overflow-hidden relative flex items-center justify-center ${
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
                      {isCurrentPlan ? '✓ Forfait Actuel' : 'Choisir ce forfait'}
                      {!isCurrentPlan && <svg className="w-3.5 h-3.5 transform group-hover/card:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>}
                    </span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Footer Note */}
        <p className="mt-8 text-[10px] font-medium opacity-40 max-w-lg mx-auto text-center hover:opacity-100 transition-opacity duration-300">
          Paiement sécurisé. Vous pouvez annuler votre abonnement à tout moment. L'énergie non utilisée ne se reporte pas au mois suivant.
        </p>

      </main>
    </div>
  )
}