import { useState, useRef, useEffect } from 'react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown' // NEW: For beautiful text formatting

export default function ChatWidget() {
  const { theme } = useTheme()
  // NEW: We need `user` to get the ID for the credit system
  const { user, profile } = useAuth() 
  const isDark = theme === 'dark'
  
  const [isOpen, setIsOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const navigate = useNavigate()
  
  // Initial greeting message
  const [messages, setMessages] = useState([
    { 
      role: 'assistant', 
      content: `Bonjour ${profile?.full_name?.split(' ')[0] || ''} ! Je suis l'assistant IA d'UniPlatform. Comment puis-je t'aider aujourd'hui ?` 
    }
  ])

  const messagesEndRef = useRef(null)

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }
  useEffect(() => { scrollToBottom() }, [messages, isTyping, isOpen])

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!inputValue.trim()) return

    const userMessage = inputValue.trim()
    setInputValue('')
    
    // 1. Add user message to UI immediately
    const newMessages = [...messages, { role: 'user', content: userMessage }]
    setMessages(newMessages)
    setIsTyping(true)
    
    try {
      // 2. Format the message history for OpenAI
      const apiMessages = newMessages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))

      // 3. Call our secure Supabase Edge Function!
      const { data, error } = await supabase.functions.invoke('chat', {
        body: { 
          messages: apiMessages,
          userContext: {
            id: user?.id, // CRITICAL FIX: The Gatekeeper needs this to deduct credits!
            name: profile?.full_name,
            filiere: profile?.filiere
          }
        }
      })

      if (error) {
        const errorData = await error.context?.json().catch(() => null)
        throw new Error(errorData?.error || error.message)
      }

      // 4. Add the AI's reply to the UI
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: data.reply 
      }])

    } catch (error) {
      console.error("Erreur du Chatbot:", error)
      
      // NEW: Handle Out of Credits error gracefully
      let errorMessage = "Désolé, je rencontre des difficultés techniques pour le moment. 🔌"
      if (error.message?.includes('OUT_OF_CREDITS')) {
        errorMessage = "⚡ **Énergie épuisée !** Tu as utilisé tes 10 requêtes pour aujourd'hui. Reviens demain !"
      }

      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: errorMessage 
      }])
    } finally {
      setIsTyping(false)
    }
  }

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      
      {/* --- THE CHAT WINDOW --- */}
      <div 
        className={`absolute bottom-16 right-0 overflow-hidden flex flex-col transition-all duration-300 origin-bottom-right ${
          isOpen ? 'scale-100 opacity-100 pointer-events-auto' : 'scale-0 opacity-0 pointer-events-none'
        } ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-white border-gray-200'} border rounded-3xl shadow-2xl w-[350px] sm:w-[400px] h-[500px] max-h-[80vh]`}
      >
        {/* Header */}
        <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'bg-[#11131A] border-gray-800' : 'bg-[var(--accent)] border-transparent text-white rounded-t-2xl'}`}>
          <div className="flex items-center gap-3">
            <div className="relative flex-shrink-0">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shadow-inner">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09l2.846.813-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.428-1.428L13.5 18.75l1.178-.394a2.25 2.25 0 001.428-1.428l.394-1.178.394 1.178a2.25 2.25 0 001.428 1.428l1.178.394-1.178.394a2.25 2.25 0 00-1.428 1.428z" />
                </svg>
              </div>
              <div className={`absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 rounded-full border-2 ${isDark ? 'border-[#11131A]' : 'border-[var(--accent)]'}`}></div>
            </div>
            
            <div>
              <h3 className="font-bold font-syne text-sm leading-tight flex items-center gap-2">
                UniAssistant
              </h3>
              <p className="text-[10px] opacity-80 font-medium">Propulsé par Llama 3.1</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            <button 
              onClick={() => { setIsOpen(false); navigate('/chat'); }} 
              className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
              title="Ouvrir en plein écran"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
            </button>
            <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {messages.map((msg, index) => (
            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed prose prose-sm max-w-none ${msg.role === 'user' || isDark ? 'prose-invert' : ''} ${
                  msg.role === 'user' 
                    ? 'bg-[var(--accent)] text-white rounded-br-sm shadow-md shadow-[var(--accent-glow)]' 
                    : isDark 
                      ? 'bg-gray-800/60 text-gray-200 rounded-bl-sm border border-gray-700/50' 
                      : 'bg-gray-100 text-gray-800 rounded-bl-sm border border-gray-200'
                }`}
              >
                {/* NEW: Render with Markdown! */}
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            </div>
          ))}
          
          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex justify-start animate-fade-in">
              <div className={`px-4 py-3.5 rounded-2xl rounded-bl-sm border flex gap-1 ${isDark ? 'bg-gray-800/60 border-gray-700/50' : 'bg-gray-100 border-gray-200'}`}>
                <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className={`p-3 border-t ${isDark ? 'border-gray-800 bg-[#07090F]' : 'border-gray-100 bg-white'}`}>
          <form onSubmit={handleSendMessage} className="relative flex items-center">
            <input 
              type="text" 
              placeholder="Posez une question..." 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isTyping}
              className={`w-full pl-4 pr-12 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--accent-dim)] focus:border-[var(--accent)] transition-all text-sm ${
                isDark ? 'bg-[#11131A] border-gray-800 text-white placeholder-gray-600' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
              } disabled:opacity-50`}
            />
            <button 
              type="submit" 
              disabled={!inputValue.trim() || isTyping}
              className="absolute right-2 p-1.5 bg-[var(--accent)] text-white rounded-lg disabled:opacity-50 disabled:bg-gray-400 transition-all hover:scale-105 active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" /></svg>
            </button>
          </form>
        </div>
      </div>

      {/* --- THE FLOATING BUTTON --- */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-xl hover:scale-110 active:scale-95 transition-all duration-300 ${
          isOpen ? 'bg-gray-800 rotate-90 scale-90' : 'bg-gradient-to-br from-[var(--accent)] to-purple-600 shadow-[var(--accent-glow)]'
        }`}
      >
        {isOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        ) : (
          <svg className="w-6 h-6 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
        )}
      </button>

    </div>
  )
}