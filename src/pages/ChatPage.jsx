import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import ReactMarkdown from 'react-markdown'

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
  
  const messagesEndRef = useRef(null)

  // Scroll to bottom whenever messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Fetch all user conversations on mount
  useEffect(() => {
    if (!user) return
    const fetchConversations = async () => {
      const { data } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
      
      setConversations(data || [])
      
      // Auto-select the most recent chat, or start a new one
      if (data && data.length > 0) {
        setActiveChatId(data[0].id)
      } else {
        createNewChat()
      }
    }
    fetchConversations()
  }, [user])

  // Fetch messages when a conversation is selected
  useEffect(() => {
    if (!activeChatId) return
    const fetchMessages = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', activeChatId)
        .order('created_at', { ascending: true })
      setMessages(data || [])
    }
    fetchMessages()
  }, [activeChatId])

  const createNewChat = async () => {
    const { data, error } = await supabase
      .from('conversations')
      .insert([{ user_id: user.id, title: 'Nouvelle discussion' }])
      .select()
      .single()

    if (data) {
      setConversations([data, ...conversations])
      setActiveChatId(data.id)
      setMessages([])
    }
  }

  const handleDeleteChat = async (e, chatId) => {
    e.stopPropagation() // Prevents triggering the active chat selection
    if (!window.confirm("Es-tu sûr de vouloir supprimer cette discussion ?")) return

    // Optimistic UI Update
    const updatedConversations = conversations.filter(c => c.id !== chatId)
    setConversations(updatedConversations)
    
    if (activeChatId === chatId) {
      if (updatedConversations.length > 0) {
        setActiveChatId(updatedConversations[0].id)
      } else {
        createNewChat()
      }
    }

    // Delete from Database
    const { error } = await supabase.from('conversations').delete().eq('id', chatId)
    if (error) {
      alert("Erreur lors de la suppression.")
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!input.trim() || isLoading || !activeChatId) return

    const userMessage = input.trim()
    setInput('')
    setIsLoading(true)

    // 1. Optimistic UI update & Save User Message to DB
    const newMsgObj = { conversation_id: activeChatId, role: 'user', content: userMessage }
    setMessages(prev => [...prev, newMsgObj])
    await supabase.from('messages').insert([newMsgObj])

    // 2. Call Edge Function
    const chatHistory = messages.map(m => ({ role: m.role, content: m.content }))
    chatHistory.push({ role: 'user', content: userMessage })

    try {
      const { data, error } = await supabase.functions.invoke('chat', {
        body: { 
          messages: chatHistory, 
          userContext: { id: user.id, name: user.user_metadata?.full_name } 
        }
      })

      if (error) {
        const errorData = await error.context?.json()
        throw new Error(errorData?.error || error.message)
      }

      // 3. Save AI Reply to DB & Update UI
      const aiMessage = data.reply
      const aiMsgObj = { conversation_id: activeChatId, role: 'assistant', content: aiMessage }
      
      setMessages(prev => [...prev, aiMsgObj])
      await supabase.from('messages').insert([aiMsgObj])
      
      await supabase.from('conversations').update({ updated_at: new Date() }).eq('id', activeChatId)

      if (messages.length === 0) {
        const title = userMessage.slice(0, 30) + (userMessage.length > 30 ? '...' : '')
        await supabase.from('conversations').update({ title }).eq('id', activeChatId)
        setConversations(prev => prev.map(c => c.id === activeChatId ? { ...c, title } : c))
      }

      // Refresh credits
      const { data: updatedProfile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (updatedProfile) setProfile(updatedProfile)

    } catch (err) {
      console.error(err)
      let errorMessage = "Désolé, je rencontre des difficultés techniques. Veuillez réessayer."
      if (err.message.includes('OUT_OF_CREDITS')) {
        errorMessage = "⚡ **Énergie épuisée !** Tu as utilisé tes requêtes pour aujourd'hui. Reviens demain pour continuer à discuter !"
      }
      setMessages(prev => [...prev, { role: 'assistant', content: errorMessage }])
    } finally {
      setIsLoading(false)
    }
  }

  const creditsCount = profile?.ai_credits || 0;
  const isLowCredits = creditsCount <= 2;

  return (
    <div className={`h-screen flex flex-col transition-colors duration-300 ${isDark ? 'bg-[#07090F] text-white' : 'bg-[#FAFAFA] text-gray-900'}`}>
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        
        {/* ======================================= */}
        {/* SIDEBAR (History + Credits Footer) */}
        {/* ======================================= */}
        <div className={`w-64 flex-shrink-0 flex flex-col border-r transition-all duration-300 z-20 ${isSidebarOpen ? 'ml-0' : '-ml-64'} ${isDark ? 'bg-[#0E1220] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
          
          <div className="p-4">
            <button onClick={createNewChat} className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all active:scale-95 ${isDark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-black/5 hover:bg-black/10 text-gray-900'}`}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              Nouvelle discussion
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider opacity-40 px-2 py-2 mt-2 mb-1">Historique</p>
            {conversations.map(chat => (
              <div 
                key={chat.id} 
                className={`group w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  activeChatId === chat.id 
                    ? (isDark ? 'bg-gray-800/80 text-white' : 'bg-white shadow-sm text-[var(--accent)]') 
                    : (isDark ? 'text-gray-400 hover:bg-gray-800/40' : 'text-gray-600 hover:bg-white/60')
                }`}
                onClick={() => setActiveChatId(chat.id)}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <svg className="w-4 h-4 flex-shrink-0 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                  <span className="truncate">{chat.title}</span>
                </div>
                <button 
                  onClick={(e) => handleDeleteChat(e, chat.id)}
                  className={`p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all active:scale-95 ${
                    isDark ? 'hover:bg-red-500/20 text-red-400' : 'hover:bg-red-50 text-red-600'
                  }`}
                  title="Supprimer"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            ))}
          </div>

          <div className={`p-4 mt-auto border-t ${isDark ? 'border-gray-800/80 bg-[#0E1220]' : 'border-gray-200/80 bg-gray-50'}`}>
            <div className={`p-4 rounded-2xl flex flex-col gap-2 transition-colors ${isDark ? 'bg-[#07090F] shadow-inner' : 'bg-white shadow-[0_2px_8px_rgb(0,0,0,0.04)] border border-gray-100'}`}>
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm">⚡</span>
                  <span className="text-xs font-bold opacity-70">Énergie IA</span>
                </div>
                <span className={`text-xs font-black ${isLowCredits ? 'text-red-500' : 'opacity-90'}`}>
                  {creditsCount} / {profile?.subscription_plan === 'free' || !profile?.subscription_plan ? '10' : profile?.subscription_plan === 'pro' ? '200' : '∞'}
                </span>
              </div>
              <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div 
                  className={`h-full transition-all duration-500 ${isLowCredits ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 'bg-[var(--accent)]'}`}
                  style={{ width: `${Math.min((creditsCount / (profile?.subscription_plan === 'free' || !profile?.subscription_plan ? 10 : 200)) * 100, 100)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* ======================================= */}
        {/* MAIN CHAT AREA */}
        {/* ======================================= */}
        <div className="flex-1 flex flex-col h-full bg-transparent relative min-w-0">
          
          {/* Floating Header Controls */}
          <div className="absolute top-4 left-0 right-0 px-4 flex justify-between items-center z-10 pointer-events-none">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className={`pointer-events-auto p-2 rounded-xl border transition-colors ${isDark ? 'bg-gray-800/80 border-gray-700 hover:bg-gray-700' : 'bg-white/80 border-gray-200 hover:bg-gray-50'} backdrop-blur-sm shadow-sm`}>
              <svg className="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>

            {/* NEW: Independent Top Right Upgrade Button */}
            {(!profile?.subscription_plan || profile?.subscription_plan === 'free') && (
              <button 
                onClick={() => navigate('/pricing')}
                className={`pointer-events-auto px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 border backdrop-blur-sm shadow-sm ${
                  isDark 
                    ? 'bg-purple-500/10 border-purple-500/30 text-purple-300 hover:bg-purple-500/20 hover:text-purple-200' 
                    : 'bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100 hover:text-purple-800'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                Passer au Pro
              </button>
            )}
          </div>

          {/* Added pt-16 so messages don't hide behind floating buttons */}
          <div className="flex-1 overflow-y-auto p-4 pt-20 sm:p-8 flex flex-col items-center w-full">
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center opacity-50 max-w-md text-center animate-smooth-appear -mt-10">
                <div className="w-16 h-16 rounded-3xl bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center mb-6 transform rotate-3">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09l2.846.813-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
                </div>
                <h2 className="text-2xl font-bold font-syne mb-3">Comment puis-je t'aider ?</h2>
                <p className="text-sm leading-relaxed">Je suis UniAssistant. Pose-moi une question sur tes cours, le campus de la FSM, ou demande-moi de résumer un concept complexe.</p>
              </div>
            ) : (
              <div className="w-full max-w-3xl flex flex-col gap-6">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex gap-4 w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-full bg-[var(--accent)] text-white flex items-center justify-center flex-shrink-0 shadow-sm mt-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09l2.846.813-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
                      </div>
                    )}
                    <div className={`px-5 py-4 rounded-2xl max-w-[85%] sm:max-w-[75%] prose prose-sm max-w-none break-words ${
                      msg.role === 'user' 
                        ? 'bg-[var(--accent)] text-white rounded-br-sm shadow-md shadow-[var(--accent-glow)]' 
                        : isDark 
                          ? 'bg-[#11131A] text-gray-200 rounded-bl-sm border border-gray-800' 
                          : 'bg-white text-gray-800 rounded-bl-sm border border-gray-200 shadow-sm'
                    } ${msg.role === 'user' || isDark ? 'prose-invert' : ''}`}>
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-4 justify-start w-full">
                    <div className="w-8 h-8 rounded-full bg-[var(--accent)] text-white flex items-center justify-center flex-shrink-0 shadow-sm mt-1">
                      <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    </div>
                    <div className={`px-5 py-4 rounded-2xl rounded-bl-sm border flex gap-1.5 items-center ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-200'}`}>
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce"></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} className="h-4" />
              </div>
            )}
          </div>

          <div className={`p-4 sm:p-6 border-t z-10 ${isDark ? 'bg-[#0E1220] border-gray-800' : 'bg-white border-gray-200'}`}>
            <div className="max-w-3xl mx-auto relative">
              <form onSubmit={sendMessage} className={`flex items-end gap-2 p-2 rounded-2xl border transition-colors shadow-sm ${isDark ? 'bg-[#07090F] border-gray-700 focus-within:border-[var(--accent)]' : 'bg-gray-50 border-gray-300 focus-within:border-[var(--accent)]'}`}>
                <textarea 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(e); } }}
                  placeholder="Pose une question à UniAssistant..."
                  className="w-full max-h-32 min-h-[44px] bg-transparent border-none focus:ring-0 resize-none px-3 py-2.5 text-sm"
                  rows={1}
                />
                <button 
                  type="submit" 
                  disabled={!input.trim() || isLoading}
                  className="p-3 rounded-xl bg-[var(--accent)] text-white hover:brightness-110 disabled:opacity-50 disabled:hover:brightness-100 transition-all flex-shrink-0 shadow-md shadow-[var(--accent-glow)] mb-0.5 mr-0.5 active:scale-95"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                </button>
              </form>
              <p className="text-center text-[10px] font-medium opacity-40 mt-3">
                L'IA peut faire des erreurs. Vérifiez toujours les informations critiques.
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}