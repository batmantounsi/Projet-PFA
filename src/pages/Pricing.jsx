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
    
    // Simulation d'un délai de paiement (2 secondes)
    await new Promise(resolve => setTimeout(resolve, 2000))

    // Mise à jour de la base de données
    const { error } = await supabase
      .from('profiles')
      .update({ 
        subscription_plan: plan.id,
        ai_credits: plan.credits // On lui donne ses nouveaux crédits immédiatement !
      })
      .eq('id', user.id)

    if (!error) {
      // Mise à jour du state global
      setProfile({ ...profile, subscription_plan: plan.id, ai_credits: plan.credits })
      alert(`🎉 Félicitations ! Vous êtes maintenant abonné au forfait ${plan.name}.`)
      navigate('/chat')
    } else {
      alert("Erreur lors de l'abonnement.")
    }
    setProcessingPlan(null)
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />

      {processingPlan && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
           <div className="w-12 h-12 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin mb-4"></div>
           <p className="text-white font-bold font-syne text-xl tracking-wide">Simulation du paiement...</p>
           <p className="text-white/60 text-sm mt-2">Ceci est un projet universitaire 🎓</p>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-16 w-full animate-smooth-appear text-center">
        <h1 className="text-4xl md:text-5xl font-black font-syne mb-6 leading-tight">
          Passez à la vitesse supérieure avec <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] to-purple-500">UniAssistant</span>
        </h1>
        <p className="text-lg opacity-60 mb-16 max-w-2xl mx-auto">
          Débloquez tout le potentiel de l'intelligence artificielle pour vos études. Choisissez le forfait qui correspond à vos besoins.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center max-w-5xl mx-auto">
          {PLANS.map((plan) => {
            const isCurrentPlan = profile?.subscription_plan === plan.id;
            return (
              <div 
                key={plan.id} 
                className={`relative p-8 rounded-3xl border flex flex-col transition-all duration-300 ${
                  plan.isPopular 
                    ? `transform md:-translate-y-4 shadow-2xl ${isDark ? 'bg-[#11131A] border-[var(--accent)]' : 'bg-white border-[var(--accent)]'}` 
                    : `${isDark ? 'bg-[#0E1220] border-gray-800' : 'bg-gray-50 border-gray-200'}`
                }`}
              >
                {plan.isPopular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-[var(--accent)] text-white text-xs font-bold uppercase tracking-wider py-1.5 px-4 rounded-full shadow-lg shadow-[var(--accent-glow)]">
                    Le plus populaire
                  </div>
                )}

                <h3 className="text-2xl font-bold font-syne mb-2">{plan.name}</h3>
                <p className="text-sm opacity-60 mb-6 min-h-[40px]">{plan.description}</p>
                
                <div className="flex items-baseline justify-center gap-1 mb-8">
                  <span className="text-4xl font-black">{plan.price}</span>
                  <span className="text-sm opacity-50 font-medium">{plan.period}</span>
                </div>

                <div className="flex-1 flex flex-col gap-4 text-sm font-medium text-left mb-8">
                  {plan.features.map((feature, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center flex-shrink-0">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      </div>
                      <span className="opacity-80">{feature}</span>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={() => handleSubscribe(plan)}
                  disabled={isCurrentPlan || processingPlan}
                  className={`w-full py-3.5 rounded-xl font-bold transition-all active:scale-95 ${
                    isCurrentPlan
                      ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 cursor-default'
                      : plan.isPopular
                        ? 'bg-[var(--accent)] hover:brightness-110 text-white shadow-lg shadow-[var(--accent-glow)]'
                        : isDark
                          ? 'bg-gray-800 hover:bg-gray-700 text-white'
                          : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                  }`}
                >
                  {isCurrentPlan ? 'Forfait Actuel' : 'Choisir ce forfait'}
                </button>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}