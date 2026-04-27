import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Navbar from '../components/Navbar'

const PLAN_LIMITS = {
  free: 10,
  plus: 50,
  pro: 200,
  promax: Infinity
}

const PROMPTS = [
  'Résume-moi un cours difficile en points simples',
  'Quels incidents sont signalés sur le campus ?',
  'Aide-moi à préparer une réponse professionnelle',
  'Explique-moi ce concept comme à un étudiant'
]

const formatDate = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
}

export default function ChatPage() {
  const { user, profile, setProfile } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'

  const [conversations, setConversations] = useState([])
  const [activeChatId, setActiveChatId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [errorBanner, setErrorBanner] = useState('')

  const messagesEndRef = useRef(null)
  const activeChat = conversations.find(chat => chat.id === activeChatId)
  const planId = profile?.subscription_plan || 'free'
  const creditLimit = PLAN_LIMITS[planId] ?? 10
  const creditsCount = profile?.ai_credits ?? 0
  const creditPercent = creditLimit === Infinity ? 100 : Math.min((creditsCount / creditLimit) * 100, 100)
  const isLowCredits = creditLimit !== Infinity && creditsCount <= 2

  const sortedConversations = useMemo(
    () => [...conversations].sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at)),
    [conversations]
  )

  const createNewChat = useCallback(async () => {
    if (!user?.id) return null

    const { data, error } = await supabase
      .from('conversations')
      .insert([{ user_id: user.id, title: 'Nouvelle discussion' }])
      .select()
      .single()

    if (error) {
      setErrorBanner("Impossible de créer une nouvelle discussion.")
      return null
    }

    setConversations(prev => [data, ...prev])
    setActiveChatId(data.id)
    setMessages([])
    setErrorBanner('')
    return data
  }, [user?.id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  useEffect(() => {
    if (!user?.id) return

    const fetchConversations = async () => {
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })

      if (error) {
        setErrorBanner("Impossible de charger l'historique.")
        return
      }

      setConversations(data || [])
      if (data?.length) setActiveChatId(data[0].id)
      else createNewChat()
    }

    fetchConversations()
  }, [createNewChat, user?.id])

  useEffect(() => {
    if (!activeChatId) return

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', activeChatId)
        .order('created_at', { ascending: true })

      if (error) {
        setErrorBanner('Impossible de charger les messages.')
        return
      }

      setMessages(data || [])
      setErrorBanner('')
    }

    fetchMessages()
  }, [activeChatId])

  const handleDeleteChat = async (e, chatId) => {
    e.stopPropagation()
    if (!window.confirm('Supprimer cette discussion ?')) return

    const nextConversations = conversations.filter(chat => chat.id !== chatId)
    setConversations(nextConversations)

    if (activeChatId === chatId) {
      if (nextConversations.length) setActiveChatId(nextConversations[0].id)
      else await createNewChat()
    }

    const { error } = await supabase.from('conversations').delete().eq('id', chatId)
    if (error) {
      setErrorBanner("La suppression n'a pas pu être synchronisée.")
    }
  }

  const sendMessage = async (e, promptOverride = '') => {
    e.preventDefault()
    const messageText = (promptOverride || input).trim()
    if (!messageText || isLoading || !activeChatId || !user?.id) return

    setInput('')
    setIsLoading(true)
    setErrorBanner('')

    const userMessage = { conversation_id: activeChatId, role: 'user', content: messageText }
    const previousMessages = messages
    setMessages(prev => [...prev, userMessage])

    const { error: insertError } = await supabase.from('messages').insert([userMessage])
    if (insertError) {
      setMessages(previousMessages)
      setErrorBanner("Ton message n'a pas pu être envoyé.")
      setIsLoading(false)
      return
    }

    const chatHistory = [...previousMessages, userMessage].map(msg => ({
      role: msg.role,
      content: msg.content
    }))

    try {
      const { data, error } = await supabase.functions.invoke('chat', {
        body: {
          messages: chatHistory,
          userContext: {
            id: user.id,
            name: profile?.full_name || user.user_metadata?.full_name,
            filiere: profile?.filiere
          }
        }
      })

      if (error) {
        const errorData = await error.context?.json?.().catch(() => null)
        throw new Error(errorData?.error || error.message)
      }

      const aiMessage = { conversation_id: activeChatId, role: 'assistant', content: data.reply }
      setMessages(prev => [...prev, aiMessage])
      await supabase.from('messages').insert([aiMessage])

      const titlePatch = previousMessages.length === 0
        ? { title: messageText.slice(0, 36) + (messageText.length > 36 ? '...' : ''), updated_at: new Date().toISOString() }
        : { updated_at: new Date().toISOString() }

      await supabase.from('conversations').update(titlePatch).eq('id', activeChatId)
      setConversations(prev => prev.map(chat => chat.id === activeChatId ? { ...chat, ...titlePatch } : chat))

      const { data: updatedProfile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (updatedProfile) setProfile(updatedProfile)
    } catch (err) {
      const isOutOfCredits = err.message?.includes('OUT_OF_CREDITS')
      const content = isOutOfCredits
        ? "⚡ **Énergie épuisée.** Tu as utilisé tes requêtes IA disponibles pour aujourd'hui. Reviens demain ou passe à un forfait supérieur."
        : "Désolé, je rencontre une difficulté technique. Réessaie dans un instant."

      setMessages(prev => [...prev, { role: 'assistant', content }])
      if (isOutOfCredits) setErrorBanner('Crédits IA épuisés pour aujourd’hui.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={`h-screen flex flex-col overflow-hidden transition-colors duration-300 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#F4F6FB] text-gray-900'}`}>
      <Navbar />

      <main className="relative flex flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/3 top-10 h-80 w-80 rounded-full bg-[var(--accent)]/10 blur-[120px]" />
          <div className="absolute bottom-10 right-10 h-72 w-72 rounded-full bg-purple-500/10 blur-[120px]" />
        </div>

        <aside className={`relative z-20 flex w-80 flex-shrink-0 flex-col border-r transition-all duration-300 ${isSidebarOpen ? 'ml-0' : '-ml-80'} ${isDark ? 'border-white/10 bg-[#0B0E16]/95' : 'border-gray-200 bg-white/95'}`}>
          <div className="p-5">
            <button onClick={createNewChat} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-4 py-3 text-sm font-black text-white shadow-lg shadow-[var(--accent-glow)] transition hover:brightness-110 active:scale-95">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
              Nouvelle discussion
            </button>
          </div>

          <div className="px-5 pb-3">
            <div className={`rounded-3xl border p-4 ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-gray-100 bg-gray-50'}`}>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50">Énergie IA</p>
                  <p className="mt-1 text-sm font-bold">{planId === 'free' ? 'Forfait gratuit' : `Forfait ${planId.toUpperCase()}`}</p>
                </div>
                <span className={`text-sm font-black ${isLowCredits ? 'text-red-500' : 'text-[var(--accent)]'}`}>
                  {creditLimit === Infinity ? '∞' : `${creditsCount}/${creditLimit}`}
                </span>
              </div>
              <div className={`h-2 overflow-hidden rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                <div className={`h-full rounded-full transition-all duration-700 ${isLowCredits ? 'bg-red-500' : 'bg-[var(--accent)]'}`} style={{ width: `${creditPercent}%` }} />
              </div>
              {planId === 'free' && (
                <button onClick={() => navigate('/pricing')} className="mt-4 w-full rounded-xl border border-purple-400/30 bg-purple-500/10 px-3 py-2 text-xs font-black text-purple-300 transition hover:bg-purple-500/20">
                  Booster mes crédits
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-5">
            <p className="px-2 py-3 text-[10px] font-black uppercase tracking-[0.22em] opacity-40">Historique</p>
            <div className="space-y-2">
              {sortedConversations.map(chat => (
                <button key={chat.id} onClick={() => setActiveChatId(chat.id)} className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${activeChatId === chat.id ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)]' : isDark ? 'text-gray-400 hover:bg-white/[0.05] hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                  <div className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${activeChatId === chat.id ? 'bg-white/20' : isDark ? 'bg-white/[0.06]' : 'bg-white'}`}>
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{chat.title}</p>
                    <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider opacity-50">{formatDate(chat.updated_at || chat.created_at)}</p>
                  </div>
                  <span onClick={(e) => handleDeleteChat(e, chat.id)} className="rounded-lg p-2 opacity-0 transition hover:bg-red-500/20 hover:text-red-300 group-hover:opacity-100" title="Supprimer">
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M4 7h16" /></svg>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="relative z-10 flex min-w-0 flex-1 flex-col">
          <header className={`flex items-center justify-between border-b px-4 py-4 sm:px-6 ${isDark ? 'border-white/10 bg-[#07090F]/70' : 'border-gray-200 bg-white/70'} backdrop-blur-xl`}>
            <div className="flex items-center gap-3">
              <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className={`rounded-xl border p-2 transition ${isDark ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                <svg className="h-5 w-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--accent)]">UniAssistant</p>
                <h1 className="font-syne text-xl font-black sm:text-2xl">{activeChat?.title || 'Nouvelle discussion'}</h1>
              </div>
            </div>
            <button onClick={() => navigate('/pricing')} className={`hidden rounded-2xl border px-4 py-2 text-xs font-black uppercase tracking-[0.16em] transition sm:flex ${isDark ? 'border-purple-400/30 bg-purple-500/10 text-purple-200 hover:bg-purple-500/20' : 'border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100'}`}>
              Plans IA
            </button>
          </header>

          {errorBanner && (
            <div className="mx-auto mt-4 w-[calc(100%-2rem)] max-w-3xl rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-300">
              {errorBanner}
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            {messages.length === 0 ? (
              <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-center py-10">
                <div className="mb-10 text-center">
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--accent)] text-white shadow-xl shadow-[var(--accent-glow)]">
                    <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09l2.846.813-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
                  </div>
                  <h2 className="font-syne text-4xl font-black sm:text-5xl">Comment je peux t’aider ?</h2>
                  <p className="mx-auto mt-4 max-w-2xl text-sm font-medium leading-relaxed opacity-60 sm:text-base">
                    Pose une question sur tes cours, demande un résumé, prépare un message, ou vérifie rapidement ce qui se passe sur le campus.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {PROMPTS.map(prompt => (
                    <button key={prompt} onClick={(e) => sendMessage(e, prompt)} className={`rounded-3xl border p-5 text-left text-sm font-bold transition hover:-translate-y-1 ${isDark ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.07]' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-8">
                {messages.map((msg, index) => (
                  <div key={`${msg.role}-${index}`} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.role === 'assistant' && (
                      <div className="mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-white">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.813 15.904L9 18.75l-.813-2.846A4.5 4.5 0 005.096 12L2.25 12l2.846-.813A4.5 4.5 0 008.187 8.096L9 5.25l.813 2.846A4.5 4.5 0 0012.904 11.187L15.75 12l-2.846.813a4.5 4.5 0 00-3.091 3.091z" /></svg>
                      </div>
                    )}
                    <div className={`prose prose-sm max-w-[85%] rounded-3xl px-5 py-4 leading-relaxed shadow-sm ${msg.role === 'user' ? 'prose-invert rounded-br-md bg-[var(--accent)] text-white shadow-[var(--accent-glow)]' : isDark ? 'prose-invert rounded-bl-md border border-white/10 bg-white/[0.05] text-gray-200' : 'rounded-bl-md border border-gray-200 bg-white text-gray-800'}`}>
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-3">
                    <div className="mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-white">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    </div>
                    <div className={`flex items-center gap-1.5 rounded-3xl rounded-bl-md border px-5 py-4 ${isDark ? 'border-white/10 bg-white/[0.05]' : 'border-gray-200 bg-white'}`}>
                      <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:0.15s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:0.3s]" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          <footer className={`border-t p-4 sm:p-5 ${isDark ? 'border-white/10 bg-[#07090F]/90' : 'border-gray-200 bg-white/90'} backdrop-blur-xl`}>
            <form onSubmit={sendMessage} className={`mx-auto flex max-w-3xl items-end gap-3 rounded-3xl border p-2 shadow-xl ${isDark ? 'border-white/10 bg-white/[0.04]' : 'border-gray-200 bg-gray-50'}`}>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendMessage(e)
                  }
                }}
                placeholder="Écris à UniAssistant..."
                rows={1}
                className="max-h-32 min-h-[48px] flex-1 resize-none bg-transparent px-4 py-3 text-sm outline-none"
              />
              <button type="submit" disabled={!input.trim() || isLoading} className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-white shadow-lg shadow-[var(--accent-glow)] transition hover:brightness-110 disabled:opacity-40">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </button>
            </form>
            <p className="mt-3 text-center text-[10px] font-bold uppercase tracking-[0.18em] opacity-35">Vérifie toujours les informations importantes.</p>
          </footer>
        </section>
      </main>
    </div>
  )
}
