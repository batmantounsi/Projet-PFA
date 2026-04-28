import { useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ReactLenis } from 'lenis/react'
import 'lenis/dist/lenis.css'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// --- 1. DONNÉES & COMPOSANTS UTILITAIRES ---
const TIMELINE_SLIDES = [
  {
    num: "01.", title: "Connecter.", color: "text-[var(--accent)]", glow: "bg-[var(--accent)]/20",
    desc: "Une infrastructure sociale ultra-performante. WebSockets natifs pour une messagerie instantanée à latence zéro.",
    content: (
      <div className="flex gap-3 sm:gap-4 mt-6 sm:mt-8 relative z-10">
        <div className="p-3 sm:p-4 bg-[#11131A] border border-white/10 rounded-xl sm:rounded-2xl shadow-xl"><svg className="w-6 h-6 sm:w-8 sm:h-8 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg></div>
        <div className="p-3 sm:p-4 bg-[#11131A] border border-white/10 rounded-xl sm:rounded-2xl shadow-xl"><svg className="w-6 h-6 sm:w-8 sm:h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg></div>
      </div>
    )
  },
  {
    num: "02.", title: "Travailler.", color: "text-emerald-500", glow: "bg-emerald-500/20",
    desc: "Le Hub Freelance. Un écosystème exclusif permettant aux étudiants de décrocher des contrats professionnels réels.",
    content: (
      <div className="flex flex-wrap gap-2 sm:gap-3 mt-6 sm:mt-8 relative z-10">
        <span className="px-4 py-2 sm:px-5 sm:py-3 rounded-lg sm:rounded-xl bg-[#11131A] border border-white/10 text-xs sm:text-sm font-bold text-gray-300 shadow-lg">Dev Web</span>
        <span className="px-4 py-2 sm:px-5 sm:py-3 rounded-lg sm:rounded-xl bg-[#11131A] border border-white/10 text-xs sm:text-sm font-bold text-gray-300 shadow-lg">UI/UX Design</span>
        <span className="px-4 py-2 sm:px-5 sm:py-3 rounded-lg sm:rounded-xl bg-[#11131A] border border-white/10 text-xs sm:text-sm font-bold text-gray-300 shadow-lg">Data Science</span>
      </div>
    )
  },
  {
    num: "03.", title: "Améliorer.", color: "text-red-500", glow: "bg-red-500/20",
    desc: "Le Radar FSM. Un système communautaire de signalement et de vote démocratique pour résoudre les problèmes logistiques.",
    content: (
      <div className="bg-[#11131A] border border-gray-800 rounded-xl sm:rounded-2xl p-4 sm:p-5 w-full max-w-sm mt-6 sm:mt-8 relative z-10 shadow-lg">
        <p className="text-xs sm:text-sm font-bold text-white mb-2 sm:mb-3">Panne Matériel Labo 4</p>
        <div className="flex gap-2">
          <div className="flex-1 h-1.5 sm:h-2 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
          <div className="w-1/4 h-1.5 sm:h-2 bg-red-500 rounded-full"></div>
        </div>
      </div>
    )
  },
  {
    num: "04.", title: "Assister.", color: "text-purple-500", glow: "bg-purple-500/20",
    desc: "L'intelligence artificielle contextuelle intégrée (Llama 3.1) capable de vous guider et de résumer vos cours.",
    content: (
      <div className="bg-[#11131A] rounded-xl border border-gray-800 p-4 sm:p-5 w-full max-w-sm mt-6 sm:mt-8 relative z-10 shadow-lg">
         <p className="text-[10px] sm:text-xs font-mono text-purple-400 opacity-80">
            &gt; <span className="inline-block border-r-2 border-purple-400 animate-[typing_2s_steps(20,end)_infinite] overflow-hidden whitespace-nowrap align-bottom">Génération de la réponse...</span>
         </p>
      </div>
    )
  }
]

const FEATURE_PILLARS = [
  {
    label: 'Campus Feed',
    title: 'Le quotidien étudiant, enfin centralisé',
    desc: 'Questions, ressources PDF, votes, commentaires, reposts et profils se synchronisent en direct pour donner au campus un vrai fil vivant.',
    accent: 'from-blue-500/25 to-cyan-400/10',
    border: 'border-blue-400/20',
    stat: 'Social realtime'
  },
  {
    label: 'Radar FSM',
    title: 'Les problèmes ne restent plus invisibles',
    desc: 'Pannes matérielles, absences et incidents campus deviennent des signalements clairs, vérifiés par la communauté.',
    accent: 'from-red-500/25 to-orange-400/10',
    border: 'border-red-400/20',
    stat: 'Vérification'
  },
  {
    label: 'Freelance Space',
    title: 'Des opportunités dans le même écosystème',
    desc: 'Missions, candidatures, profils talent et posts professionnels transforment UniPlatform en espace d’action, pas seulement de discussion.',
    accent: 'from-emerald-500/25 to-lime-400/10',
    border: 'border-emerald-400/20',
    stat: 'Missions'
  },
  {
    label: 'UniAssistant',
    title: 'Une IA utile parce qu’elle connaît le campus',
    desc: 'L’assistant combine crédits quotidiens, contexte Radar récent et réponses en français pour accompagner les étudiants sans sortir de la plateforme.',
    accent: 'from-violet-500/25 to-fuchsia-400/10',
    border: 'border-violet-400/20',
    stat: 'IA contextuelle'
  }
]

const ENGINEERING_LAYERS = [
  { title: 'Identity & RLS', detail: 'Les comptes Auth sont reliés aux profils, avec rôles, badges, suspensions et règles de propriété côté base.', signal: 'Base sécurisée' },
  { title: 'Realtime UX', detail: 'Feed, votes Radar, notifications, messages et missions freelance réagissent sans rafraîchir la page.', signal: 'Produit vivant' },
  { title: 'Native Delivery', detail: 'Electron embarque l’app React dans un client desktop avec fenêtre custom, splash updater et pipeline de release.', signal: 'Web + desktop' },
  { title: 'Documentation', detail: 'Le schéma, le setup et l’architecture sont documentés pour rendre le projet lisible, maintenable et transmissible.', signal: 'Projet clair' }
]

const PRODUCT_SIGNALS = [
  'Authentification sécurisée',
  'RLS Supabase',
  'Realtime feed',
  'Radar FSM',
  'Messagerie directe',
  'Espace freelance',
  'Assistant IA',
  'Client desktop'
]

const FadeIn = ({ children, delay = 0, yOffset = 40 }) => (
  <motion.div
    initial={{ opacity: 0, y: yOffset }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    className="h-full relative"
  >
    {children}
  </motion.div>
)

const TechNode = ({ icon, title, subtitle, desc, delay }) => (
  <FadeIn delay={delay}>
    <div className="relative group p-8 rounded-[2rem] border border-white/5 bg-[#0A0D14]/80 backdrop-blur-xl hover:bg-white/[0.04] transition-all duration-700 overflow-hidden flex flex-col items-center text-center h-full shadow-2xl hover:-translate-y-2">
      <div className="absolute inset-0 bg-gradient-to-b from-[var(--accent)]/0 to-[var(--accent)]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"></div>
      <div className="text-5xl mb-5 relative z-10 filter grayscale-[30%] group-hover:grayscale-0 group-hover:scale-110 group-hover:-translate-y-1 transition-all duration-500 drop-shadow-[0_0_15px_rgba(255,255,255,0.1)] group-hover:drop-shadow-[0_0_25px_var(--accent-glow)]">{icon}</div>
      <h4 className="text-xl font-bold font-syne text-white relative z-10 group-hover:text-[var(--accent)] transition-colors">{title}</h4>
      <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent)] mt-1 mb-4 relative z-10">{subtitle}</span>
      <p className="text-sm font-medium text-gray-400 relative z-10 leading-relaxed">{desc}</p>
    </div>
  </FadeIn>
)

const FeaturePillar = ({ feature, index }) => (
  <FadeIn delay={index * 0.08}>
    <article className={`group relative min-h-[330px] overflow-hidden rounded-[1.75rem] border ${feature.border} bg-[#080B12] p-6 sm:p-8 shadow-[0_20px_70px_rgba(0,0,0,0.35)] transition-all duration-500 hover:-translate-y-2 hover:border-white/20`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${feature.accent} opacity-80 transition-opacity duration-500 group-hover:opacity-100`} />
      <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full border border-white/10" />
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full border border-white/10" />
      <div className="relative z-10 flex h-full flex-col justify-between gap-10">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            {feature.label}
          </div>
          <h3 className="max-w-sm font-syne text-3xl font-black leading-tight text-white sm:text-4xl">{feature.title}</h3>
          <p className="mt-5 max-w-md text-sm font-medium leading-relaxed text-gray-300 sm:text-base">{feature.desc}</p>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 pt-5">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-white/50">Built layer</span>
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-black">{feature.stat}</span>
        </div>
      </div>
    </article>
  </FadeIn>
)

const EngineeringLayer = ({ layer, index }) => (
  <FadeIn delay={index * 0.07} yOffset={24}>
    <div className="group relative grid gap-4 border-t border-white/10 py-7 sm:grid-cols-[0.4fr_1fr_0.35fr] sm:items-center">
      <div className="font-mono text-xs font-bold uppercase tracking-[0.24em] text-[var(--accent)]">0{index + 1}</div>
      <div>
        <h3 className="font-syne text-2xl font-black text-white sm:text-3xl">{layer.title}</h3>
        <p className="mt-3 max-w-2xl text-sm font-medium leading-relaxed text-gray-400 sm:text-base">{layer.detail}</p>
      </div>
      <div className="justify-self-start rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-gray-300 sm:justify-self-end">
        {layer.signal}
      </div>
    </div>
  </FadeIn>
)

const CraftShowcase = () => (
  <section className="relative z-20 overflow-hidden bg-[#020203] px-4 py-24 sm:px-8 sm:py-32">
    <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:72px_72px] opacity-30 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_45%,#000_20%,transparent_80%)]" />
    <div className="relative mx-auto max-w-7xl">
      <FadeIn>
        <div className="mb-16 max-w-3xl">
          <span className="mb-5 inline-flex rounded-full border border-fuchsia-400/20 bg-fuchsia-400/10 px-4 py-2 text-[10px] font-black uppercase tracking-[0.24em] text-fuchsia-300">
            Le travail derrière l'écran
          </span>
          <h2 className="font-syne text-4xl font-black leading-[1.05] text-white sm:text-6xl">
            Chaque détail ajoute une vraie sensation de produit fini.
          </h2>
        </div>
      </FadeIn>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <FadeIn>
          <div className="relative min-h-[520px] overflow-hidden rounded-[2rem] border border-white/10 bg-[#090D15] p-6 sm:p-8">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(75,123,255,0.22),transparent_30%),radial-gradient(circle_at_80%_30%,rgba(236,72,153,0.16),transparent_30%)]" />
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--accent)]">Live campus operating layer</p>
                  <h3 className="mt-2 font-syne text-2xl font-black text-white">UniPlatform Core</h3>
                </div>
                <div className="h-3 w-3 rounded-full bg-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.8)]" />
              </div>

              <div className="grid gap-4 py-8 sm:grid-cols-2">
                {['Profiles', 'Posts', 'Reports', 'Jobs', 'Messages', 'AI credits'].map((item, index) => (
                  <div key={item} className="rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
                    <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-fuchsia-400" style={{ width: `${58 + index * 7}%` }} />
                    </div>
                    <div className="font-syne text-xl font-black text-white">{item}</div>
                    <p className="mt-2 text-sm font-medium text-gray-400">Synced through Supabase and protected by app rules.</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-center">
                <div>
                  <div className="font-syne text-3xl font-black text-emerald-300">19+</div>
                  <div className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-500">tables</div>
                </div>
                <div>
                  <div className="font-syne text-3xl font-black text-blue-300">6</div>
                  <div className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-500">channels</div>
                </div>
                <div>
                  <div className="font-syne text-3xl font-black text-amber-300">1</div>
                  <div className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-500">desktop</div>
                </div>
              </div>
            </div>
          </div>
        </FadeIn>

        <div className="grid gap-5">
          <FadeIn delay={0.08}>
            <div className="rounded-[2rem] border border-white/10 bg-white/[0.035] p-6 sm:p-8">
              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-red-300">Radar workflow</p>
              <h3 className="mt-3 font-syne text-3xl font-black text-white">Signaler. Vérifier. Agir.</h3>
              <div className="mt-7 space-y-4">
                {['Incident publié', 'Votes communautaires', 'Admin Command Center'].map((step, index) => (
                  <div key={step} className="flex items-center gap-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/15 text-sm font-black text-red-300">{index + 1}</div>
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="text-sm font-bold text-gray-300">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </FadeIn>
          <FadeIn delay={0.16}>
            <div className="rounded-[2rem] border border-white/10 bg-white/[0.035] p-6 sm:p-8">
              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-emerald-300">Student economy</p>
              <h3 className="mt-3 font-syne text-3xl font-black text-white">Le freelance n'est pas un extra.</h3>
              <p className="mt-4 text-sm font-medium leading-relaxed text-gray-400">
                Missions, candidatures et profils talent donnent à UniPlatform une dimension professionnelle directement liée à la vie étudiante.
              </p>
            </div>
          </FadeIn>
        </div>
      </div>
    </div>
  </section>
)

const VerifiedBadge = ({ className = "w-3.5 h-3.5 inline-block ml-1 text-[var(--accent)]" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
)

// --- 2. HIGH-FIDELITY UI MOCKUPS ---
const RealTitleBar = () => (
  <div className="h-8 shrink-0 flex justify-between items-center select-none w-full bg-[#0B0E14] text-gray-400 border-b border-white/5 rounded-t-[1.25rem] sm:rounded-t-[2rem] relative z-20">
    <div className="flex items-center gap-2 pl-4">
      <div className="w-3.5 h-3.5 rounded-[4px] bg-[var(--accent)] text-white flex items-center justify-center text-[7px] font-black">U</div>
      <span className="text-[10px] font-bold font-syne tracking-widest uppercase opacity-80 mt-0.5">UniPlatform</span>
    </div>
    <div className="flex h-full">
      <div className="px-4 h-full flex items-center justify-center opacity-50"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M20 14H4v-2h16v2z"/></svg></div>
      <div className="px-4 h-full flex items-center justify-center opacity-50"><svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="1" ry="1"/></svg></div>
      <div className="px-4 h-full flex items-center justify-center opacity-50"><svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"/></svg></div>
    </div>
  </div>
)

const RealNavbar = () => (
  <div className="w-full shrink-0 px-6 py-2.5 flex justify-between items-center gap-4 bg-[#07090F]/90 border-b border-white/5 backdrop-blur-xl relative z-20">
    <div className="flex items-center gap-6 flex-1">
      <h1 className="text-lg font-bold font-syne tracking-wide text-[var(--accent)]">UniPlatform</h1>
      <div className="hidden sm:flex items-center gap-6">
        <span className="font-bold border-b-2 border-[var(--accent)] pb-1 text-[var(--accent)] text-sm mt-1">Feed</span>
        <span className="font-medium text-sm opacity-60 text-white mt-1">Freelance</span>
      </div>
    </div>
    <div className="flex-1 max-w-sm hidden md:block relative">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center"><svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></div>
      <div className="w-full pl-9 pr-4 py-2 rounded-full border text-xs bg-[#11131A] border-gray-800 text-gray-500">Rechercher...</div>
    </div>
    <div className="flex gap-4 items-center flex-1 justify-end">
      <div className="w-8 h-8 rounded-full bg-gray-800/50 hidden sm:flex items-center justify-center text-gray-400"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg></div>
      <div className="w-8 h-8 rounded-full bg-gray-800/50 hidden sm:flex items-center justify-center text-gray-400 relative"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg><span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border border-[#07090F]"></span></div>
      <img src="/aziz.png" onError={(e) => e.target.src="https://api.dicebear.com/7.x/avataaars/svg?seed=Aziz"} className="w-8 h-8 rounded-full border-2 border-transparent object-cover" alt="Profile" />
    </div>
  </div>
)

const RealFeedContent = () => (
  <div className="flex-1 w-full max-w-2xl mx-auto py-6 px-4 flex flex-col gap-6 overflow-hidden relative z-20">
    <div className="rounded-3xl shrink-0 border bg-[#11131A] border-gray-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)] p-5">
       <div className="text-gray-500 text-sm sm:text-base font-medium mb-4">Partage une question, un cours, ou une idée...</div>
       <div className="flex justify-between items-center">
         <div className="px-4 py-2 rounded-full text-xs font-semibold bg-[var(--accent-dim)] text-[var(--accent)] flex items-center gap-2">
           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg> Photo/PDF
         </div>
         <div className="bg-[var(--accent)] text-white px-5 py-2 rounded-full text-sm font-bold opacity-50">Publier</div>
       </div>
    </div>
    <article className="rounded-[1.5rem] shrink-0 border bg-[#11131A] border-gray-800/60 p-5 shadow-lg relative">
      <div className="flex items-start gap-4">
        <img src="/malek.png" onError={(e) => e.target.src="https://api.dicebear.com/7.x/avataaars/svg?seed=Malek"} className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border border-gray-700 bg-gray-800" alt="Malek" />
        <div>
          <div className="font-bold text-sm sm:text-[15px] text-white flex items-center gap-1">Malek B. <VerifiedBadge /></div>
          <p className="text-[10px] sm:text-xs mt-0.5 text-gray-400">Ingénierie Logicielle (FSM)</p>
          <div className="text-[9px] sm:text-[10px] flex items-center gap-1 mt-1 font-medium text-gray-500">À l'instant • <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/></svg></div>
        </div>
      </div>
      <div className="mt-4">
        <h3 className="text-base sm:text-lg font-bold font-syne mb-2 text-white leading-tight">V1.1.0 Déployée ! 🔥</h3>
        <p className="text-xs sm:text-sm text-gray-300 leading-relaxed mb-4">L'Auto-Updater Delta fonctionne à merveille. Le client Desktop télécharge désormais uniquement les octets modifiés en tâche de fond. Le campus n'a jamais été aussi rapide.</p>
      </div>
      <div className="pt-2 border-t border-gray-800/60 flex justify-between items-center">
         <div className="flex-1 flex justify-center items-center gap-2 py-2 text-emerald-500 bg-emerald-500/10 rounded-xl text-xs font-bold"><svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7"></path></svg> 124</div>
         <div className="flex-1 flex justify-center items-center gap-2 py-2 text-gray-400 rounded-xl text-xs font-bold"><svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg> <span className="hidden sm:inline">Commenter</span> (12)</div>
      </div>
    </article>
  </div>
)

// --- 3. LE COMPOSANT PAGE PRINCIPAL ---
export default function Home() {
  const { user } = useAuth()

  // --- LOGIQUE TÉLÉCHARGEMENT SÉCURISÉ ---
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadMsg, setDownloadMsg] = useState("Télécharger l'App")

  const handleDownload = (e) => {
    e.preventDefault()
    if (isDownloading) return
    setIsDownloading(true)
    setDownloadMsg("Génération du lien sécurisé...")
    
    setTimeout(() => {
      setDownloadMsg("Téléchargement...")
      // Lien Dropbox avec téléchargement forcé (?dl=1)
      window.location.href = `https://www.dropbox.com/scl/fi/dewgck2zg7pyqc6wp88yv/UniPlatform-Setup-1.1.1.exe?rlkey=4pedr0s7i5rs11mo5xl6xami1&st=c97k3pr7&dl=1`
      setTimeout(() => {
        setIsDownloading(false)
        setDownloadMsg("Télécharger l'App")
      }, 1500)
    }, 1500) 
  }

  // --- Refs de Défilement (Scroll) ---
  const heroRef = useRef(null)
  const horizontalRef = useRef(null)
  const parallaxRef = useRef(null)
  const architectureRef = useRef(null)

  // Hooks Hero
  const { scrollYProgress: heroScroll } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const textOpacity = useTransform(heroScroll, [0, 0.3], [1, 0])
  const textY = useTransform(heroScroll, [0, 0.3], ['0vh', '-10vh'])
  const heroScale = useTransform(heroScroll, [0, 0.5], [0.94, 0.85])
  const heroRotateX = useTransform(heroScroll, [0, 0.5], [0, 22]) 
  const heroY = useTransform(heroScroll, [0, 0.5], ['58vh', '8vh']) 
  const heroOpacity = useTransform(heroScroll, [0.6, 0.9], [1, 0]) 
  const heroBlur = useTransform(heroScroll, v => `blur(${v > 0.6 ? (v - 0.6) * 40 : 0}px)`)
  const heroOverlay = useTransform(heroScroll, [0, 0.8], [0, 0.8])

  // Hooks Scroll Horizontal
  const { scrollYProgress: horizScroll } = useScroll({ target: horizontalRef, offset: ["start start", "end end"] })
  const xTransform = useTransform(horizScroll, [0, 1], ["0%", "-75%"])

  // Hooks Parallax
  const { scrollYProgress: parallaxScroll } = useScroll({ target: parallaxRef, offset: ['start end', 'end start'] })
  const yFast = useTransform(parallaxScroll, [0, 1], [200, -800])
  const yMedium = useTransform(parallaxScroll, [0, 1], [100, -400])
  const ySlow = useTransform(parallaxScroll, [0, 1], [50, -200])

  // Hooks Architecture 3D
  const { scrollYProgress: archScroll } = useScroll({ target: architectureRef, offset: ['start end', 'end start'] })
  const archLayer1Z = useTransform(archScroll, [0.3, 0.6], [0, -350])
  const archLayer2Z = useTransform(archScroll, [0.3, 0.6], [0, 0])
  const archLayer3Z = useTransform(archScroll, [0.3, 0.6], [0, 350])
  const archLayer3Y = useTransform(archScroll, [0.3, 0.6], [0, -100])
  const archLayer3X = useTransform(archScroll, [0.3, 0.6], [0, -80])
  const archTextOpacity = useTransform(archScroll, [0.3, 0.6], [0, 1])

  return (
    <ReactLenis root options={{ lerp: 0.05, smoothWheel: true }}>
      <div className="bg-[#030407] text-white min-h-screen selection:bg-[var(--accent)] selection:text-white font-sans relative overflow-clip">
        
        <div className="fixed inset-0 z-0 opacity-[0.12] pointer-events-none bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,#000_20%,transparent_100%)]"></div>
        
        <nav className="fixed top-0 w-full z-50 px-4 sm:px-10 py-4 sm:py-5 flex justify-between items-center bg-[#030407]/70 backdrop-blur-xl border-b border-white/5 transition-all">
          <div className="text-xl sm:text-2xl font-black font-syne flex items-center gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-[10px] bg-gradient-to-br from-[var(--accent)] to-[#8b5cf6] text-white flex items-center justify-center sm:text-xl shadow-[0_0_25px_rgba(75,123,255,0.4)] border border-white/20">U</div>
            <span className="tracking-widest hidden sm:inline text-gray-100">niPlatform</span>
          </div>
          <div className="flex gap-2 sm:gap-4 items-center">
            {user ? (
              <Link to="/feed" className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full font-bold text-xs sm:text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-colors border border-transparent hover:border-white/10">Mon Espace</Link>
            ) : (
              <Link to="/login" className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full font-bold text-xs sm:text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-colors border border-transparent hover:border-white/10">Connexion</Link>
            )}
            <button onClick={handleDownload} disabled={isDownloading} className="relative group px-4 sm:px-6 py-2 sm:py-2.5 rounded-full font-bold text-xs sm:text-sm bg-white text-black overflow-hidden shadow-[0_0_30px_rgba(255,255,255,0.15)] transition-all hover:scale-105 active:scale-95 flex items-center gap-2 disabled:opacity-70 disabled:hover:scale-100">
                {isDownloading ? (
                    <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-black border-t-transparent rounded-full animate-spin hidden sm:block"></div>
                ) : (
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                )}
                {downloadMsg}
            </button>
          </div>
        </nav>

        {/* --- 1. HERO CINEMATIQUE --- */}
        <section ref={heroRef} className="relative h-[250vh] w-full z-10 bg-[#030407]">
          <div className="sticky top-0 h-screen w-full flex flex-col items-center justify-center perspective-[2000px] overflow-hidden">
            
            <motion.div style={{ opacity: heroOpacity }} className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/4 left-[10%] w-[60vw] h-[60vw] max-w-[800px] bg-[var(--accent)]/15 rounded-full blur-[150px] mix-blend-screen animate-[pulse_8s_infinite]" />
              <div className="absolute bottom-1/4 right-[10%] w-[50vw] h-[50vw] max-w-[700px] bg-purple-600/15 rounded-full blur-[150px] mix-blend-screen animate-[pulse_10s_infinite]" />
            </motion.div>

            <motion.div style={{ opacity: textOpacity, y: textY }} className="absolute z-20 flex flex-col items-center text-center px-4 pointer-events-none mt-[-19vh] sm:mt-[-24vh]">
              <div className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)] text-[9px] sm:text-xs font-bold tracking-[0.2em] uppercase mb-6 sm:mb-8 backdrop-blur-md flex items-center gap-2 shadow-[0_0_20px_var(--accent-glow)]">
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[var(--accent)] animate-pulse"></span> Projet de Fin d'Études • FSM 2026
              </div>
              <h1 className="max-w-6xl text-4xl sm:text-6xl lg:text-[4.9rem] xl:text-[5.8rem] font-black font-syne tracking-tighter mb-4 sm:mb-6 drop-shadow-2xl leading-[1.05]">
                Le Campus Digital,<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4B7BFF] via-[#8b5cf6] to-[#ec4899] filter drop-shadow-[0_0_30px_rgba(139,92,246,0.3)]">
                  sans compromis.
                </span>
              </h1>
              <p className="max-w-3xl text-sm sm:text-xl font-medium leading-relaxed text-gray-300">
                Une plateforme PFA complète: communauté, Radar FSM, freelance, messagerie, IA, modération et client desktop.
              </p>
              <div className="mt-8 hidden flex-wrap items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-white/55 sm:flex">
                {PRODUCT_SIGNALS.slice(0, 5).map((signal) => (
                  <span key={signal} className="border-b border-white/20 px-1 pb-1">{signal}</span>
                ))}
              </div>
            </motion.div>

            {/* LE MOCKUP PC */}
            <motion.div 
              style={{ scale: heroScale, y: heroY, rotateX: heroRotateX, opacity: heroOpacity, filter: heroBlur, transformOrigin: "50% 50%" }}
              className="absolute z-10 w-[94vw] max-w-5xl xl:max-w-6xl aspect-[16/10] rounded-t-[1.5rem] sm:rounded-t-[2.5rem] border border-gray-800 bg-[#07090F] shadow-[0_50px_100px_rgba(0,0,0,0.9),inset_0_1px_1px_rgba(255,255,255,0.1)] flex flex-col transform-gpu preserve-3d ring-1 ring-white/5 will-change-transform"
            >
              <motion.div style={{ opacity: heroOverlay }} className="absolute inset-0 bg-black z-50 pointer-events-none rounded-t-[1.5rem] sm:rounded-t-[2.5rem]"></motion.div>
              
              <RealTitleBar />
              <RealNavbar />
              
              <div className="flex-1 bg-[#030407] flex overflow-hidden">
                <div className="w-56 sm:w-64 bg-[#07090F] border-r border-white/5 hidden md:flex flex-col gap-6 p-4 sm:p-6 pt-6 sm:pt-8 shrink-0">
                   <div className="bg-[#11131A] border border-gray-800/80 rounded-[1.5rem] overflow-hidden flex flex-col shadow-lg pointer-events-none shrink-0">
                     <div className="h-16 bg-gradient-to-br from-[var(--accent)] to-purple-600"></div>
                     <div className="px-4 pb-4 relative text-center flex flex-col items-center">
                       <img src="/aziz.png" alt="Aziz" onError={(e) => e.target.src = "https://api.dicebear.com/7.x/avataaars/svg?seed=Aziz"} className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-4 border-[#11131A] -mt-8 mb-2 bg-gray-800 object-cover" />
                       <h4 className="text-xs sm:text-sm font-bold text-white flex items-center justify-center gap-1">Aziz B. <VerifiedBadge /></h4>
                       <p className="text-[9px] sm:text-[10px] text-gray-500 mb-3">Licence Informatique</p>
                     </div>
                   </div>
                   <div className="flex flex-col gap-2 shrink-0">
                     <div className="px-4 py-3 bg-[var(--accent)]/10 text-[var(--accent)] font-bold text-xs rounded-xl flex items-center gap-3"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg> Feed Campus</div>
                     <div className="px-4 py-3 text-gray-500 font-bold text-xs rounded-xl flex items-center gap-3"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg> Freelance Hub</div>
                   </div>
                </div>
                <RealFeedContent />
              </div>
            </motion.div>
          </div>
        </section>

        {/* --- PRODUCT PROOF --- */}
        <section className="relative z-20 bg-[#030407] px-4 py-24 sm:px-8 sm:py-32">
          <div className="mx-auto max-w-7xl">
            <FadeIn>
              <div className="mb-14 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <span className="mb-5 inline-flex rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-[10px] font-black uppercase tracking-[0.24em] text-emerald-300">
                    Travail visible
                  </span>
                  <h2 className="max-w-4xl font-syne text-4xl font-black leading-[1.05] text-white sm:text-6xl lg:text-7xl">
                    Une plateforme pensée comme un vrai produit.
                  </h2>
                </div>
                <p className="max-w-xl text-base font-medium leading-relaxed text-gray-400 sm:text-lg">
                  Chaque écran raconte une partie du système: communauté, signalement, opportunités, messagerie, modération, IA et livraison desktop.
                </p>
              </div>
            </FadeIn>

            <FadeIn delay={0.05}>
              <div className="mb-12 flex flex-wrap gap-3">
                {PRODUCT_SIGNALS.map((signal) => (
                  <span key={signal} className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-[10px] font-black uppercase tracking-[0.18em] text-gray-300">
                    {signal}
                  </span>
                ))}
              </div>
            </FadeIn>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {FEATURE_PILLARS.map((feature, index) => (
                <FeaturePillar key={feature.label} feature={feature} index={index} />
              ))}
            </div>
          </div>
        </section>

        {/* --- BUILD STORY --- */}
        <section className="relative z-20 overflow-hidden border-y border-white/10 bg-[#080B12] px-4 py-24 sm:px-8 sm:py-32">
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_15%_20%,rgba(34,197,94,0.12),transparent_30%),radial-gradient(circle_at_85%_15%,rgba(244,63,94,0.12),transparent_30%),radial-gradient(circle_at_50%_90%,rgba(75,123,255,0.12),transparent_35%)]" />
          <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <FadeIn>
              <div>
                <span className="mb-5 inline-flex rounded-full border border-blue-400/20 bg-blue-400/10 px-4 py-2 text-[10px] font-black uppercase tracking-[0.24em] text-blue-300">
                  Architecture produit
                </span>
                <h2 className="font-syne text-4xl font-black leading-[1.05] text-white sm:text-6xl">
                  Le projet gagne en force quand on voit ses couches.
                </h2>
                <p className="mt-6 max-w-xl text-base font-medium leading-relaxed text-gray-400 sm:text-lg">
                  Derrière l’interface, UniPlatform assemble identité sécurisée, synchronisation realtime, gouvernance admin, assistance IA et distribution native.
                </p>
              </div>
            </FadeIn>

            <div>
              {ENGINEERING_LAYERS.map((layer, index) => (
                <EngineeringLayer key={layer.title} layer={layer} index={index} />
              ))}
            </div>
          </div>
        </section>

        <CraftShowcase />

        {/* --- SCROLL HORIZONTAL TIMELINE (OPTIMISÉ AVEC DRY MAP) --- */}
        <section ref={horizontalRef} className="relative h-[400vh] w-full bg-[#020203] z-20 border-t border-white/5">
          <div className="sticky top-0 h-screen w-full flex items-center overflow-hidden">
            <motion.div style={{ x: xTransform }} className="flex w-[400vw] h-full items-center">
              
              {TIMELINE_SLIDES.map((slide, index) => (
                <div key={index} className="w-screen h-full flex items-center justify-center px-4 sm:px-10">
                  <div className="w-full max-w-5xl h-[60vh] sm:h-[70vh] rounded-[2rem] sm:rounded-[3rem] border border-white/10 bg-[#0A0D14] p-6 sm:p-16 flex flex-col justify-between relative overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
                    <div className={`absolute top-0 right-0 w-[200px] h-[200px] sm:w-[500px] sm:h-[500px] ${slide.glow} rounded-full blur-[120px] pointer-events-none`}></div>
                    <div className="relative z-10">
                      <h2 className="text-4xl sm:text-6xl md:text-7xl font-black font-syne mb-4 sm:mb-6 text-white leading-none">{slide.num}<br/><span className={slide.color}>{slide.title}</span></h2>
                      <p className="text-base sm:text-2xl text-gray-400 font-medium leading-relaxed max-w-lg">{slide.desc}</p>
                    </div>
                    {slide.content}
                  </div>
                </div>
              ))}

            </motion.div>
          </div>
        </section>

        {/* --- PARALLAX ECOSYSTEM --- */}
        <section ref={parallaxRef} className="relative h-[120vh] sm:h-[150vh] w-full overflow-hidden bg-[#030407] flex items-center justify-center border-y border-white/5 z-20">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(75,123,255,0.1)_0%,transparent_70%)] pointer-events-none"></div>
          
          <div className="relative z-20 text-center max-w-3xl px-4">
            <h2 className="text-4xl sm:text-5xl md:text-7xl font-black font-syne mb-6">Un écosystème <br/>vivant.</h2>
            <p className="text-lg sm:text-xl text-gray-400 font-medium">Tout ce dont un étudiant a besoin, réuni dans une seule architecture.</p>
          </div>

          <motion.div style={{ y: yFast }} className="absolute top-[80%] left-[5%] sm:left-[10%] z-10 hidden sm:block">
            <motion.div animate={{ y: [0, -15, 0] }} transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }} className="p-3 sm:p-4 bg-[#11131A]/90 backdrop-blur-xl border border-gray-800 rounded-2xl shadow-2xl flex items-center gap-3">
              <img src="/malek.png" onError={(e) => e.target.src="https://api.dicebear.com/7.x/avataaars/svg?seed=Malek"} className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-[var(--accent)] object-cover" alt="Malek" />
              <div><p className="text-xs sm:text-sm font-bold text-white">Malek B.</p><p className="text-[9px] sm:text-[10px] text-[var(--accent)] font-bold">Niveau 12</p></div>
            </motion.div>
          </motion.div>

          <motion.div style={{ y: yMedium }} className="absolute top-[60%] right-[5%] sm:right-[15%] z-30 hidden sm:block">
            <motion.div animate={{ y: [0, 15, 0] }} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }} className="p-4 sm:p-5 bg-gradient-to-br from-emerald-500/20 to-[#11131A] border border-emerald-500/30 rounded-xl sm:rounded-2xl shadow-2xl backdrop-blur-xl max-w-[200px] sm:max-w-xs">
              <p className="text-[10px] sm:text-xs font-bold text-emerald-400 mb-1.5 sm:mb-2">Contrat Décroché 🎉</p>
              <p className="text-xs sm:text-sm text-white font-medium">Refonte UI Startup Tunis</p>
            </motion.div>
          </motion.div>

          <motion.div style={{ y: ySlow }} className="absolute top-[30%] left-[10%] sm:left-[20%] z-20">
            <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }} className="w-16 h-16 sm:w-20 sm:h-20 bg-purple-500/20 border-2 border-purple-500/40 rounded-full flex items-center justify-center text-2xl sm:text-3xl shadow-[0_0_30px_rgba(168,85,247,0.4)] backdrop-blur-xl">🤖</motion.div>
          </motion.div>

          <motion.div style={{ y: yFast }} className="absolute top-[90%] right-[10%] sm:right-[25%] z-10 hidden md:block">
            <motion.div animate={{ y: [0, -20, 0] }} transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }} className="bg-[var(--accent)] text-white p-3 sm:p-4 rounded-xl sm:rounded-2xl rounded-br-sm shadow-2xl text-xs sm:text-sm max-w-[200px] sm:max-w-xs">
              L'Auto-Updater fonctionne parfaitement en arrière-plan ! 🚀
            </motion.div>
          </motion.div>
        </section>

        {/* --- EXPLODING ARCHITECTURE --- */}
        <section ref={architectureRef} className="py-40 sm:py-64 px-4 sm:px-6 relative z-20 border-b border-white/5 bg-gradient-to-b from-[#030407] to-[#0A0D14]">
           <FadeIn>
              <div className="text-center mb-32 max-w-4xl mx-auto">
                 <span className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-full border border-gray-700 bg-gray-800/50 text-gray-300 text-[10px] sm:text-xs font-bold tracking-widest uppercase mb-6 sm:mb-8 inline-block shadow-lg">Architecture Système</span>
                 <h2 className="text-4xl sm:text-5xl md:text-6xl font-black font-syne mb-6 sm:mb-8 leading-[1.1]">La profondeur<br/>du Client Lourd.</h2>
                 <p className="text-sm sm:text-xl text-gray-400 leading-relaxed max-w-2xl mx-auto">
                   L'application native encapsule la logique React dans un processus <strong className="text-white">Electron</strong>, offrant des performances et une intégration OS inégalées.
                 </p>
              </div>
           </FadeIn>

           <div className="relative h-[400px] sm:h-[800px] max-w-5xl mx-auto w-full perspective-[2000px] flex items-center justify-center">
              
              {/* Layer 1: Supabase */}
              <motion.div 
                style={{ rotateX: 30, rotateY: -20, z: archLayer1Z }}
                className="absolute w-full max-w-[90%] sm:max-w-3xl aspect-[16/9] bg-[#07090F] rounded-[1.5rem] sm:rounded-[3rem] border border-white/5 shadow-2xl flex flex-col items-center justify-center border-b-4 border-b-green-500/20 transform-gpu preserve-3d will-change-transform"
              >
                 <span className="text-3xl sm:text-[90px] opacity-[0.05] font-black font-syne tracking-widest pointer-events-none">SUPABASE</span>
                 <motion.p style={{ opacity: archTextOpacity }} className="text-green-500/50 font-mono text-[10px] sm:text-sm mt-6 sm:mt-12 pointer-events-none">PostgreSQL • Row Level Security</motion.p>
              </motion.div>

              {/* Layer 2: React */}
              <motion.div 
                style={{ rotateX: 30, rotateY: -20, z: archLayer2Z }}
                className="absolute w-full max-w-[90%] sm:max-w-3xl aspect-[16/9] bg-[#0A0D14]/90 backdrop-blur-xl rounded-[1.25rem] sm:rounded-[2.5rem] border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.6)] flex flex-col p-4 sm:p-8 pointer-events-none transform-gpu preserve-3d will-change-transform"
              >
                 <div className="h-6 sm:h-10 border-b border-white/5 w-full mb-4 sm:mb-8"></div>
                 <div className="flex gap-4 sm:gap-8 h-full">
                    <div className="w-16 sm:w-56 bg-white/5 rounded-xl sm:rounded-2xl h-full border border-white/5"></div>
                    <div className="flex-1 bg-gradient-to-br from-[var(--accent)]/5 to-transparent rounded-xl sm:rounded-2xl border border-[var(--accent)]/20 shadow-inner"></div>
                 </div>
                 <motion.p style={{ opacity: archTextOpacity }} className="absolute bottom-4 right-4 sm:bottom-8 sm:right-8 text-[var(--accent)]/50 font-mono text-[10px] sm:text-sm">React 19 • Framer Motion</motion.p>
              </motion.div>

              {/* Layer 3: Electron */}
              <motion.div 
                style={{ rotateX: 30, rotateY: -20, z: archLayer3Z, x: archLayer3X, y: archLayer3Y }}
                className="absolute top-1/4 right-0 sm:right-10 w-[240px] sm:w-[450px] bg-white/5 backdrop-blur-3xl rounded-xl sm:rounded-[2rem] border border-white/20 shadow-[0_40px_80px_rgba(0,0,0,0.9)] p-4 sm:p-8 border-t-2 sm:border-t-4 border-t-[var(--accent)] pointer-events-none transform-gpu preserve-3d will-change-transform"
              >
                 <div className="flex items-center gap-3 sm:gap-6 mb-4 sm:mb-8">
                    <div className="w-8 h-8 sm:w-14 sm:h-14 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shadow-[0_0_20px_var(--accent-glow)] flex-shrink-0">
                       <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    </div>
                    <div>
                       <h4 className="text-[10px] sm:text-lg font-bold text-white mb-0.5 sm:mb-1">Auto-Updater .blockmap</h4>
                       <p className="text-[8px] sm:text-xs font-bold text-[var(--accent)]">Téléchargement Delta...</p>
                    </div>
                 </div>
                 <div className="h-1.5 sm:h-3 w-full bg-black/50 rounded-full overflow-hidden">
                    <div className="h-full bg-[var(--accent)] w-[75%] shadow-[0_0_15px_var(--accent-glow)] relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]"></div>
                    </div>
                 </div>
              </motion.div>
           </div>
        </section>

        {/* --- STACK TECHNIQUE --- */}
        <section className="py-32 sm:py-40 px-6 sm:px-12 max-w-7xl mx-auto relative z-20">
          <FadeIn>
            <div className="text-center mb-16 sm:mb-24">
              <h2 className="text-4xl sm:text-5xl md:text-6xl font-black font-syne mb-6">Ingénierie de Pointe</h2>
              <p className="text-base sm:text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed">Une architecture technique rigoureuse, pensée pour la sécurité, la scalabilité, et une expérience utilisateur sans friction.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
               <TechNode 
                 delay={0.1} icon="⚛️" title="React 19" subtitle="Frontend UI"
                 desc="Composants de dernière génération, Context API, et animations fluides (Framer Motion)." 
               />
               <TechNode 
                 delay={0.2} icon="⚡" title="Electron" subtitle="Client Desktop"
                 desc="Exécution native OS, pont IPC sécurisé, et mises à jour invisibles (Delta)." 
               />
               <TechNode 
                 delay={0.3} icon="🗄️" title="Supabase" subtitle="BaaS & DB"
                 desc="Base PostgreSQL relationnelle robuste. Sécurisation totale via Row Level Security (RLS)." 
               />
               <TechNode 
                 delay={0.4} icon="📡" title="WebSockets" subtitle="Real-Time Sync"
                 desc="Canaux Broadcast permettant de synchroniser états, messages et notifications à la milliseconde." 
               />
            </div>
          </FadeIn>
        </section>

        {/* --- MEET THE CREATORS --- */}
        <section className="py-32 sm:py-48 px-6 sm:px-12 max-w-5xl mx-auto relative z-20 border-t border-white/5">
          <FadeIn>
            <div className="text-center mb-20 sm:mb-24">
              <span className="px-5 py-2 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-400 text-xs font-bold tracking-widest uppercase mb-6 inline-block">L'Équipe</span>
              <h2 className="text-4xl md:text-6xl font-black font-syne mb-6">Conçu et Développé par</h2>
              <p className="text-sm sm:text-lg text-gray-400 font-medium tracking-wide">Étudiants à la Faculté des Sciences de Monastir • PFA 2026</p>
            </div>
            
            <div className="flex flex-col md:flex-row justify-center items-center gap-16 md:gap-32">
              
              <div className="flex flex-col items-center group w-full max-w-[300px]">
                <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-full overflow-hidden border-[4px] border-white/10 bg-[#11131A] mb-8 group-hover:border-[var(--accent)] transition-colors duration-500 shadow-[0_10px_40px_rgba(0,0,0,0.5)] group-hover:shadow-[0_20px_60px_rgba(75,123,255,0.4)] relative">
                  <img src="/aziz.png" alt="Aziz" loading="lazy" onError={(e) => e.target.src = "https://api.dicebear.com/7.x/avataaars/svg?seed=Aziz"} className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700" />
                </div>
                <h3 className="text-3xl font-bold font-syne text-white mb-2">Aziz Battikh</h3>
                <p className="text-[var(--accent)] text-xs sm:text-sm font-bold uppercase tracking-widest mt-1 mb-6">Lead Architect / Développeur</p>
              </div>

              <div className="flex flex-col items-center group w-full max-w-[300px]">
                <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-full overflow-hidden border-[4px] border-white/10 bg-[#11131A] mb-8 group-hover:border-emerald-500 transition-colors duration-500 shadow-[0_10px_40px_rgba(0,0,0,0.5)] group-hover:shadow-[0_20px_60px_rgba(16,185,129,0.3)] relative">
                  <img src="/malek.png" alt="Malek" loading="lazy" onError={(e) => e.target.src = "https://api.dicebear.com/7.x/avataaars/svg?seed=Malek"} className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700" />
                </div>
                <h3 className="text-3xl font-bold font-syne text-white mb-2">Malek Ghozzi</h3>
                <p className="text-emerald-400 text-xs sm:text-sm font-bold uppercase tracking-widest mt-1 mb-6">Développeur / Co-Créateur</p>
              </div>

            </div>
          </FadeIn>
        </section>

        {/* --- FINAL VOID CTA --- */}
        <section className="relative py-32 sm:py-48 overflow-hidden flex items-center justify-center border-t border-white/5 bg-[#020203]">
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-[100vw] h-[100vw] max-w-[1000px] max-h-[1000px] bg-gradient-to-b from-[var(--accent)]/15 to-purple-900/15 rounded-full blur-[150px] animate-[pulse_8s_ease-in-out_infinite]"></div>
          </div>
          
          <div className="relative z-10 flex flex-col items-center text-center px-4 w-full max-w-4xl">
            <FadeIn>
               <h2 className="text-5xl sm:text-6xl md:text-[6rem] font-black font-syne mb-10 sm:mb-14 drop-shadow-[0_0_20px_rgba(255,255,255,0.1)] tracking-tight leading-tight">
                  L'aventure commence ici.
               </h2>
               
               <button onClick={handleDownload} disabled={isDownloading} className="group relative inline-flex items-center justify-center px-10 sm:px-14 py-5 sm:py-6 rounded-full font-black text-lg sm:text-xl bg-white text-black overflow-hidden transition-transform duration-300 hover:scale-105 active:scale-95 shadow-[0_0_50px_rgba(255,255,255,0.3)] disabled:opacity-70 disabled:hover:scale-100">
                    <span className="relative z-10 flex items-center gap-3">
                        {isDownloading ? (
                            <div className="w-6 h-6 sm:w-7 sm:h-7 border-[3px] border-black border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <svg className="w-6 h-6 sm:w-7 sm:h-7 group-hover:-translate-y-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        )}
                        {downloadMsg}
                    </span>
                </button>

               <div className="mt-12 sm:mt-16 flex flex-col gap-6 text-gray-500 font-medium">
                  <p className="text-base sm:text-lg">
                     Ou <Link to="/login" className="text-[var(--accent)] hover:text-white transition-colors hover:underline">accédez directement à la version Web</Link>
                  </p>
                  
                  <div className="flex flex-wrap justify-center gap-2 sm:gap-4 mt-6 sm:mt-8 pt-6 sm:pt-8 border-t border-white/10 text-[9px] sm:text-[11px] font-bold tracking-widest uppercase opacity-50">
                     <span>Projet de Fin d'Études (PFA)</span> • 
                     <span>Faculté des Sciences de Monastir</span> • 
                     <span>2025/2026</span>
                  </div>
               </div>
            </FadeIn>
          </div>
        </section>

      </div>
    </ReactLenis>
  )
}
