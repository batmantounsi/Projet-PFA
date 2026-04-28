import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const categoryMeta = {
  'Développement': {
    desc: 'Sites, apps, API, dashboards',
    tone: 'blue',
    tags: ['React', 'Supabase', 'Tailwind', 'API', 'Node.js']
  },
  Design: {
    desc: 'Identité, UI/UX, supports visuels',
    tone: 'violet',
    tags: ['Figma', 'UI/UX', 'Logo', 'Branding', 'Photoshop']
  },
  Rédaction: {
    desc: 'Articles, traduction, SEO',
    tone: 'amber',
    tags: ['Copywriting', 'SEO', 'Traduction', 'Documentation', 'Content']
  },
  Soutien: {
    desc: 'Cours, devoirs, accompagnement',
    tone: 'emerald',
    tags: ['Maths', 'Physique', 'Programmation', 'Langues', 'Mentorat']
  },
  Autre: {
    desc: 'Recherche, conseil, gestion',
    tone: 'slate',
    tags: ['Recherche', 'Conseil', 'Organisation', 'Présentation', 'Support']
  }
}

const categories = Object.entries(categoryMeta).map(([name, meta]) => ({ name, ...meta }))

const toneClasses = {
  blue: {
    icon: 'bg-blue-500/10 text-blue-400',
    border: 'hover:border-blue-400/50',
    glow: 'hover:shadow-blue-950/20',
    pill: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
  },
  violet: {
    icon: 'bg-violet-500/10 text-violet-400',
    border: 'hover:border-violet-400/50',
    glow: 'hover:shadow-violet-950/20',
    pill: 'bg-violet-500/10 text-violet-400 border-violet-500/20'
  },
  amber: {
    icon: 'bg-amber-500/10 text-amber-400',
    border: 'hover:border-amber-400/50',
    glow: 'hover:shadow-amber-950/20',
    pill: 'bg-amber-500/10 text-amber-500 border-amber-500/20'
  },
  emerald: {
    icon: 'bg-emerald-500/10 text-emerald-400',
    border: 'hover:border-emerald-400/50',
    glow: 'hover:shadow-emerald-950/20',
    pill: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  },
  slate: {
    icon: 'bg-slate-500/10 text-slate-300',
    border: 'hover:border-slate-400/50',
    glow: 'hover:shadow-slate-950/20',
    pill: 'bg-slate-500/10 text-slate-300 border-slate-500/20'
  }
}

const formatBudget = (value) => {
  const amount = Number(value || 0)
  return `${amount.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} DT`
}

const getTags = (category, title = '') => {
  const baseTags = categoryMeta[category]?.tags || categoryMeta.Autre.tags
  const seed = Array.from(title || category).reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return [0, 1, 2].map(offset => baseTags[(seed + offset) % baseTags.length])
}

const timeAgo = (dateString) => {
  const date = new Date(dateString)
  const seconds = Math.round((new Date() - date) / 1000)
  const minutes = Math.round(seconds / 60)
  const hours = Math.round(minutes / 60)
  const days = Math.round(hours / 24)

  if (seconds < 60) return "à l'instant"
  if (minutes < 60) return `${minutes} min`
  if (hours < 24) return `${hours} h`
  if (days === 1) return 'Hier'
  return date.toLocaleDateString('fr-FR')
}

const CategoryIcon = ({ tone }) => {
  const common = 'w-7 h-7'
  if (tone === 'violet') {
    return (
      <svg className={common} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="m4 16 4.6-9.2A2 2 0 0 1 10.4 5h3.2a2 2 0 0 1 1.8 1.1L20 16m-4-4H8m10 7H6a2 2 0 0 1-2-2v-1h16v1a2 2 0 0 1-2 2Z" />
      </svg>
    )
  }
  if (tone === 'amber') {
    return (
      <svg className={common} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M5 19h14M7 17l8.8-8.8a2.1 2.1 0 0 1 3 3L10 20H7v-3Zm8-8 3 3" />
      </svg>
    )
  }
  if (tone === 'emerald') {
    return (
      <svg className={common} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 19.5V6.8A2.8 2.8 0 0 1 6.8 4H20v14H6.8A2.8 2.8 0 0 0 4 20.8m0-1.3A2.5 2.5 0 0 0 6.5 22H20M8 8h8M8 12h6" />
      </svg>
    )
  }
  if (tone === 'slate') {
    return (
      <svg className={common} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 3v18m9-9H3m15.4-6.4L5.6 18.4m12.8 0L5.6 5.6" />
      </svg>
    )
  }
  return (
    <svg className={common} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 9 4 12l4 3m8-6 4 3-4 3M14 5l-4 14" />
    </svg>
  )
}

const JobSkeleton = ({ isDark }) => (
  <div className={`relative min-h-[340px] overflow-hidden rounded-3xl border p-6 ${isDark ? 'border-white/10 bg-[#10141E]/70' : 'border-gray-200 bg-white'}`}>
    <div className={`absolute inset-0 animate-shimmer ${isDark ? 'bg-gradient-to-r from-transparent via-white/[0.035] to-transparent' : 'bg-gradient-to-r from-transparent via-black/[0.035] to-transparent'}`} />
    <div className={`h-7 w-32 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-100'}`} />
    <div className={`mt-5 h-7 w-3/4 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-100'}`} />
    <div className={`mt-3 h-4 w-1/2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-100'}`} />
    <div className={`mt-8 h-24 rounded-2xl ${isDark ? 'bg-white/5' : 'bg-gray-50'}`} />
    <div className="mt-6 flex gap-2">
      <div className={`h-8 w-20 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-100'}`} />
      <div className={`h-8 w-24 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-100'}`} />
      <div className={`h-8 w-16 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-100'}`} />
    </div>
  </div>
)

export default function FreelanceJobs() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const [activeCategory, setActiveCategory] = useState(null)
  const [jobs, setJobs] = useState([])
  const [applicationStatusByJob, setApplicationStatusByJob] = useState({})
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState(null)
  const [search, setSearch] = useState('')
  const [minBudget, setMinBudget] = useState('')
  const [maxBudget, setMaxBudget] = useState('')
  const [sortBy, setSortBy] = useState('recent')
  const [applyingJob, setApplyingJob] = useState(null)
  const [coverLetter, setCoverLetter] = useState('')
  const [isSubmittingApp, setIsSubmittingApp] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    if (!activeCategory) return

    fetchJobs({ category: activeCategory })
    const sub = supabase.channel(`freelance-jobs-${activeCategory}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, () => {
        fetchJobs({ category: activeCategory, silent: true })
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'job_applications' }, () => {
        fetchJobs({ category: activeCategory, silent: true })
      })
      .subscribe()

    return () => supabase.removeChannel(sub)
  }, [activeCategory, user?.id])

  async function fetchJobs({ category = activeCategory, silent = false } = {}) {
    if (!category) return
    if (silent) setSyncing(true)
    else setLoading(true)

    let query = supabase
      .from('jobs')
      .select('*, profiles:author_id(full_name, username, avatar_url, is_verified)')
      .order('created_at', { ascending: false })

    if (category !== 'Tous') {
      query = query.eq('category', category)
    }

    const { data, error } = await query

    if (!error && data) {
      const enhancedJobs = data.map(job => ({
        ...job,
        tags: getTags(job.category, job.title)
      }))
      setJobs(enhancedJobs)

      if (user?.id && enhancedJobs.length > 0) {
        const { data: applications } = await supabase
          .from('job_applications')
          .select('job_id, status')
          .eq('applicant_id', user.id)
          .in('job_id', enhancedJobs.map(job => job.id))

        if (applications) {
          setApplicationStatusByJob(Object.fromEntries(applications.map(app => [app.job_id, app.status])))
        }
      } else {
        setApplicationStatusByJob({})
      }

      setLastSyncedAt(new Date())
    }

    setLoading(false)
    setSyncing(false)
  }

  const handleApply = async (event) => {
    event.preventDefault()
    if (!coverLetter.trim() || !applyingJob || applicationStatusByJob[applyingJob.id]) return
    setIsSubmittingApp(true)

    const { error } = await supabase.from('job_applications').insert([{
      job_id: applyingJob.id,
      applicant_id: user.id,
      cover_letter: coverLetter.trim(),
      status: 'pending'
    }])

    if (!error) {
      setApplicationStatusByJob(current => ({ ...current, [applyingJob.id]: 'pending' }))
      setSuccessMessage(`Votre candidature pour "${applyingJob.title}" a été envoyée avec succès.`)
      setApplyingJob(null)
      setCoverLetter('')
      fetchJobs({ silent: true })
      setTimeout(() => setSuccessMessage(''), 5000)
    } else {
      alert("Erreur lors de l'envoi de la candidature : " + error.message)
    }
    setIsSubmittingApp(false)
  }

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase()
    const min = minBudget === '' ? null : Number(minBudget)
    const max = maxBudget === '' ? null : Number(maxBudget)

    return jobs
      .filter(job => {
        const budget = Number(job.budget || 0)
        const matchesSearch = !query || [
          job.title,
          job.description,
          job.category,
          job.profiles?.full_name,
          ...(job.tags || [])
        ].filter(Boolean).join(' ').toLowerCase().includes(query)
        const matchesMin = min === null || budget >= min
        const matchesMax = max === null || budget <= max
        return matchesSearch && matchesMin && matchesMax
      })
      .sort((a, b) => {
        if (sortBy === 'budget-high') return Number(b.budget || 0) - Number(a.budget || 0)
        if (sortBy === 'budget-low') return Number(a.budget || 0) - Number(b.budget || 0)
        return new Date(b.created_at) - new Date(a.created_at)
      })
  }, [jobs, search, minBudget, maxBudget, sortBy])

  const totalBudget = filteredJobs.reduce((sum, job) => sum + Number(job.budget || 0), 0)
  const averageBudget = filteredJobs.length ? Math.round(totalBudget / filteredJobs.length) : 0
  const hasActiveFilters = Boolean(search || minBudget || maxBudget || sortBy !== 'recent')

  const resetFilters = () => {
    setSearch('')
    setMinBudget('')
    setMaxBudget('')
    setSortBy('recent')
  }

  if (!activeCategory) {
    return (
      <div className="relative min-h-full w-full overflow-hidden px-4 py-8 sm:px-6 lg:px-10">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 uni-grid opacity-40" />
          <div className={`absolute inset-0 ${isDark ? 'bg-[linear-gradient(135deg,rgba(75,123,255,0.10),transparent_38%,rgba(16,185,129,0.08)_76%,transparent)]' : 'bg-[linear-gradient(135deg,rgba(58,106,255,0.10),transparent_38%,rgba(16,185,129,0.09)_76%,transparent)]'}`} />
        </div>

        <section className="relative z-10 mx-auto flex min-h-[calc(100vh-8rem)] max-w-6xl flex-col justify-center">
          <div className="mb-8 max-w-3xl animate-smooth-appear">
            <span className={`mb-4 inline-flex items-center rounded-full border px-3 py-1.5 text-[11px] font-black uppercase tracking-widest ${isDark ? 'border-white/10 bg-white/[0.04] text-gray-300' : 'border-black/10 bg-white/70 text-gray-600'}`}>
              Marché freelance
            </span>
            <h1 className="font-syne text-4xl font-black leading-tight tracking-normal sm:text-5xl lg:text-6xl">
              Choisissez le terrain de votre prochaine <span className="text-[var(--accent)]">mission.</span>
            </h1>
            <p className={`mt-4 max-w-2xl text-base font-medium leading-8 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Parcourez les annonces par domaine, trouvez les projets adaptés à vos compétences et postulez avec un pitch clair.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((category, index) => {
              const tone = toneClasses[category.tone]
              return (
                <button
                  key={category.name}
                  onClick={() => setActiveCategory(category.name)}
                  className={`group animate-smooth-appear rounded-2xl border p-6 text-left shadow-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${tone.border} ${tone.glow} ${isDark ? 'border-white/10 bg-[#10141E]/80' : 'border-gray-200 bg-white/85 shadow-lg'}`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="mb-8 flex items-start justify-between">
                    <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${tone.icon} transition-transform duration-300 group-hover:scale-105`}>
                      <CategoryIcon tone={category.tone} />
                    </div>
                    <span className={`rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-widest ${tone.pill}`}>
                      {category.tags[0]}
                    </span>
                  </div>
                  <h2 className="font-syne text-2xl font-black tracking-normal group-hover:text-[var(--accent)] transition-colors">
                    {category.name}
                  </h2>
                  <p className={`mt-2 text-sm font-medium leading-7 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {category.desc}
                  </p>
                </button>
              )
            })}

            <button
              onClick={() => setActiveCategory('Tous')}
              className={`group animate-smooth-appear rounded-2xl border border-dashed p-6 text-left transition-all duration-300 hover:-translate-y-1 ${isDark ? 'border-white/15 bg-white/[0.03] hover:border-[var(--accent)]/50 hover:bg-[var(--accent)]/5' : 'border-gray-300 bg-white/50 hover:border-[var(--accent)]/50 hover:bg-white'}`}
              style={{ animationDelay: '0.25s' }}
            >
              <div className={`mb-8 flex h-14 w-14 items-center justify-center rounded-2xl ${isDark ? 'bg-white/5 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12h18M12 3v18M5.5 5.5c4.2 2.7 8.8 2.7 13 0M5.5 18.5c4.2-2.7 8.8-2.7 13 0" />
                </svg>
              </div>
              <h2 className="font-syne text-2xl font-black tracking-normal group-hover:text-[var(--accent)] transition-colors">
                Tout explorer
              </h2>
              <p className={`mt-2 text-sm font-medium leading-7 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Voir toutes les annonces disponibles sur le campus.
              </p>
            </button>
          </div>
        </section>
      </div>
    )
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes jobsBoardOpen {
          0% { opacity: 0; transform: translateY(18px) scale(0.985); filter: blur(10px); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
        @keyframes jobsFilterOpen {
          0% { opacity: 0; transform: translateY(-8px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes jobsCardOpen {
          0% { opacity: 0; transform: translateY(18px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .jobs-board-open {
          animation: jobsBoardOpen 0.65s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .jobs-filter-open {
          animation: jobsFilterOpen 0.52s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .jobs-card-open {
          animation: jobsCardOpen 0.58s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      ` }} />

      {successMessage && (
        <div className="fixed top-8 right-8 z-[300] max-w-md rounded-2xl border border-emerald-500/30 bg-emerald-500 px-5 py-4 text-white shadow-2xl shadow-emerald-950/20 animate-modal-pop">
          <div className="flex items-center gap-3">
            <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-sm font-bold">{successMessage}</span>
            <button onClick={() => setSuccessMessage('')} className="ml-auto opacity-70 transition-opacity hover:opacity-100" aria-label="Fermer">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {applyingJob && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-backdrop-fade" onClick={() => !isSubmittingApp && setApplyingJob(null)}>
          <div className={`relative w-full max-w-xl rounded-3xl border p-6 shadow-2xl animate-modal-pop sm:p-8 ${isDark ? 'border-white/10 bg-[#11131A]' : 'border-gray-100 bg-white'}`} onClick={event => event.stopPropagation()}>
            <button onClick={() => setApplyingJob(null)} className={`absolute right-4 top-4 rounded-full p-2 transition-all hover:scale-105 ${isDark ? 'bg-white/5 text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-500 hover:text-gray-900'}`} aria-label="Fermer">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>

            <span className="text-[11px] font-black uppercase tracking-widest text-emerald-500">Candidature</span>
            <h2 className="mt-2 pr-10 font-syne text-2xl font-black leading-tight">Postuler à la mission</h2>
            <p className="mt-2 truncate text-sm font-bold text-[var(--accent)]">"{applyingJob.title}"</p>

            <form onSubmit={handleApply} className="mt-6 flex flex-col gap-4">
              <label>
                <span className="mb-2 block text-xs font-bold uppercase tracking-wider opacity-60">Lettre de motivation / Pitch</span>
                <textarea
                  placeholder="Bonjour ! Je suis intéressé(e) par votre projet parce que..."
                  value={coverLetter}
                  onChange={(event) => setCoverLetter(event.target.value)}
                  required
                  rows="7"
                  className={`w-full resize-none rounded-2xl border p-4 text-sm transition-all focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${isDark ? 'border-gray-800 bg-[#07090F] text-white placeholder-gray-500' : 'border-gray-200 bg-gray-50 text-gray-900 placeholder-gray-400'}`}
                />
              </label>
              <p className={`text-xs font-medium leading-6 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                Le client verra votre profil FSM avec ce message. Gardez-le court, précis et orienté résultat.
              </p>
              <button type="submit" disabled={isSubmittingApp || !coverLetter.trim()} className="mt-2 flex w-full items-center justify-center rounded-xl bg-emerald-500 py-4 font-black text-white shadow-lg shadow-emerald-950/20 transition-all hover:brightness-110 active:scale-95 disabled:opacity-50">
                {isSubmittingApp ? <div className="h-5 w-5 rounded-full border-2 border-white border-t-transparent animate-spin" /> : 'Envoyer ma candidature'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="relative h-full w-full overflow-y-auto custom-scrollbar">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 uni-grid opacity-30" />
          <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[var(--accent)]/10 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <header className={`jobs-board-open rounded-3xl border p-6 shadow-black/5 sm:p-8 ${isDark ? 'border-white/10 bg-[#10141E]/75' : 'border-gray-200 bg-white/85 shadow-lg'}`}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <button onClick={() => setActiveCategory(null)} className="flex items-center gap-2 text-xs font-black uppercase tracking-widest opacity-60 transition-all hover:text-[var(--accent)] hover:opacity-100">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19 3 12m0 0 7-7m-7 7h18" />
                </svg>
                Changer de catégorie
              </button>

              <div className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-black uppercase tracking-widest ${syncing ? 'text-[var(--accent)]' : isDark ? 'text-gray-400' : 'text-gray-500'} ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-gray-200 bg-gray-50'}`}>
                <span className={`h-2 w-2 rounded-full ${syncing ? 'animate-pulse bg-[var(--accent)]' : 'bg-emerald-400'}`} />
                {syncing ? 'Synchronisation...' : lastSyncedAt ? `Synchro ${timeAgo(lastSyncedAt)}` : 'Prêt'}
              </div>
            </div>

            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="font-syne text-3xl font-black tracking-normal sm:text-4xl">
                  Missions en <span className="text-[var(--accent)]">{activeCategory}</span>
                </h1>
                <p className={`mt-3 max-w-2xl text-sm font-medium leading-7 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Filtrez les missions en direct, comparez les budgets et voyez tout de suite où vous avez déjà postulé.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:min-w-[360px]">
                <div className={`rounded-2xl border px-4 py-3 ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-gray-100 bg-gray-50'}`}>
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-50">Résultats</p>
                  <p className="mt-1 text-xl font-black">{filteredJobs.length}</p>
                </div>
                <div className={`rounded-2xl border px-4 py-3 ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-gray-100 bg-gray-50'}`}>
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-50">Moyenne</p>
                  <p className="mt-1 text-xl font-black">{formatBudget(averageBudget)}</p>
                </div>
                <div className={`rounded-2xl border px-4 py-3 ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-gray-100 bg-gray-50'}`}>
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-50">Postulé</p>
                  <p className="mt-1 text-xl font-black">{Object.keys(applicationStatusByJob).length}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <div className="relative">
                <svg className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />
                </svg>
                <input
                  type="text"
                  placeholder="Rechercher par titre, compétence, description ou client..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className={`w-full rounded-2xl border py-3.5 pl-11 pr-4 text-sm font-medium transition-all focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-dim)] ${isDark ? 'border-white/10 bg-[#07090F] text-white placeholder-gray-500' : 'border-gray-200 bg-white text-gray-900 placeholder-gray-400'}`}
                />
              </div>

              <div className={`jobs-filter-open flex flex-col gap-3 rounded-2xl border p-3 md:flex-row md:items-center md:justify-between ${isDark ? 'border-white/10 bg-white/[0.025]' : 'border-gray-100 bg-gray-50/70'}`} style={{ animationDelay: '0.16s' }}>
                <div className="flex flex-wrap gap-2">
                  {['Tous', ...categories.map(category => category.name)].map(category => (
                    <button
                      key={category}
                      onClick={() => setActiveCategory(category)}
                      className={`rounded-full px-3 py-1.5 text-xs font-black transition-all active:scale-95 ${activeCategory === category ? 'bg-[var(--accent)] text-white shadow-lg shadow-[var(--accent-glow)]' : isDark ? 'bg-white/5 text-gray-300 hover:bg-white/10' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    >
                      {category}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <input value={minBudget} onChange={(event) => setMinBudget(event.target.value)} type="number" min="0" placeholder="Min DT" className={`w-24 rounded-xl border px-3 py-2 text-xs font-bold outline-none ${isDark ? 'border-white/10 bg-[#07090F] text-white placeholder-gray-500' : 'border-gray-200 bg-white text-gray-700 placeholder-gray-400'}`} />
                  <input value={maxBudget} onChange={(event) => setMaxBudget(event.target.value)} type="number" min="0" placeholder="Max DT" className={`w-24 rounded-xl border px-3 py-2 text-xs font-bold outline-none ${isDark ? 'border-white/10 bg-[#07090F] text-white placeholder-gray-500' : 'border-gray-200 bg-white text-gray-700 placeholder-gray-400'}`} />
                  <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className={`rounded-xl border px-3 py-2 text-xs font-bold outline-none ${isDark ? 'border-white/10 bg-[#07090F] text-white' : 'border-gray-200 bg-white text-gray-700'}`}>
                    <option value="recent">Plus récentes</option>
                    <option value="budget-high">Budget élevé</option>
                    <option value="budget-low">Budget bas</option>
                  </select>
                  <button onClick={() => fetchJobs({ silent: true })} className={`rounded-xl border px-3 py-2 text-xs font-black transition-all active:scale-95 ${isDark ? 'border-white/10 hover:bg-white/5' : 'border-gray-200 hover:bg-gray-50'}`}>
                    Actualiser
                  </button>
                  {hasActiveFilters && (
                    <button onClick={resetFilters} className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-black text-red-400 transition-all hover:bg-red-500 hover:text-white active:scale-95">
                      Effacer
                    </button>
                  )}
                </div>
              </div>
            </div>
          </header>

          {loading && jobs.length === 0 ? (
            <div className="grid gap-5 lg:grid-cols-2">
              {[0, 1, 2, 3].map(item => <JobSkeleton key={item} isDark={isDark} />)}
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className={`rounded-3xl border py-20 text-center ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-gray-200 bg-white'}`}>
              <p className="font-syne text-2xl font-black">Aucune mission trouvée</p>
              <p className={`mt-2 text-sm font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                Ajustez vos filtres ou changez de catégorie.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 pb-20 xl:grid-cols-2">
              {filteredJobs.map((job, index) => {
                const tone = toneClasses[categoryMeta[job.category]?.tone || 'slate']
                const applicationStatus = applicationStatusByJob[job.id]
                const hasApplied = Boolean(applicationStatus)
                return (
                  <article key={job.id} className={`jobs-card-open group flex min-h-[360px] flex-col rounded-3xl border p-6 shadow-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${isDark ? 'border-white/10 bg-[#10141E]/80 hover:border-white/20' : 'border-gray-200 bg-white shadow-lg hover:border-[var(--accent)]/30'}`} style={{ animationDelay: `${0.08 + Math.min(index, 6) * 0.055}s` }}>
                    <div className="mb-5 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-widest ${tone.pill}`}>
                            {job.category || 'Mission'}
                          </span>
                          {hasApplied && (
                            <span className="inline-flex rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-400">
                              {applicationStatus === 'accepted' ? 'Acceptée' : applicationStatus === 'rejected' ? 'Refusée' : 'Candidature envoyée'}
                            </span>
                          )}
                        </div>
                        <h2 className="line-clamp-2 font-syne text-2xl font-black leading-tight tracking-normal transition-colors group-hover:text-[var(--accent)]">
                          {job.title}
                        </h2>
                      </div>
                      <div className={`shrink-0 rounded-2xl border px-3 py-2 text-right ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-gray-100 bg-gray-50'}`}>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-50">Budget</p>
                        <p className="text-lg font-black text-[var(--accent)]">{formatBudget(job.budget)}</p>
                      </div>
                    </div>

                    <div className={`mb-5 grid grid-cols-3 gap-2 text-xs font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      <div className={`rounded-2xl border px-3 py-2 ${isDark ? 'border-white/10 bg-white/[0.025]' : 'border-gray-100 bg-gray-50'}`}>
                        <p className="text-[9px] uppercase tracking-widest opacity-50">Publié</p>
                        <p className="mt-1">{timeAgo(job.created_at)}</p>
                      </div>
                      <div className={`rounded-2xl border px-3 py-2 ${isDark ? 'border-white/10 bg-white/[0.025]' : 'border-gray-100 bg-gray-50'}`}>
                        <p className="text-[9px] uppercase tracking-widest opacity-50">Type</p>
                        <p className="mt-1">Prix fixe</p>
                      </div>
                      <div className={`rounded-2xl border px-3 py-2 ${isDark ? 'border-white/10 bg-white/[0.025]' : 'border-gray-100 bg-gray-50'}`}>
                        <p className="text-[9px] uppercase tracking-widest opacity-50">Client</p>
                        <p className="mt-1 truncate">{job.profiles?.full_name?.split(' ')[0] || 'FSM'}</p>
                      </div>
                    </div>

                    <p className={`line-clamp-4 flex-1 text-sm font-medium leading-7 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {job.description}
                    </p>

                    <div className="mt-6 flex flex-wrap gap-2">
                      {job.tags.map(tag => (
                        <span key={tag} className={`rounded-full px-3 py-1 text-xs font-bold ${isDark ? 'bg-white/5 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className={`mt-6 flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center sm:justify-between ${isDark ? 'border-white/10' : 'border-gray-100'}`}>
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--accent-dim)] text-sm font-black text-[var(--accent)]">
                          {job.profiles?.avatar_url ? <img src={job.profiles.avatar_url} alt="" className="h-full w-full object-cover" /> : job.profiles?.full_name?.charAt(0) || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black">{job.profiles?.full_name || 'Client FSM'}</p>
                          <p className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Client campus</p>
                        </div>
                      </div>

                      <button
                        onClick={() => !hasApplied && setApplyingJob(job)}
                        disabled={hasApplied}
                        className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-black shadow-lg transition-all active:scale-95 disabled:cursor-not-allowed ${hasApplied ? 'bg-white/10 text-gray-400 shadow-none' : 'bg-emerald-500 text-white shadow-emerald-950/20 hover:brightness-110'}`}
                      >
                        {hasApplied ? 'Déjà postulé' : 'Postuler'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
