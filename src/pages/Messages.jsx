import { useState, useEffect, useRef } from 'react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import Navbar from '../components/Navbar'

export default function Messages() {
  const { theme } = useTheme()
  const { user } = useAuth()
  const isDark = theme === 'dark'

  const [chats, setChats] = useState([])
  const [activeChat, setActiveChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [messageInput, setMessageInput] = useState('')
  const [loading, setLoading] = useState(true)

  // 🚨 NOUVEAU: États pour l'indicateur de frappe
  const [isOtherTyping, setIsOtherTyping] = useState(false)
  const typingTimeoutRef = useRef(null)
  const channelRef = useRef(null) // Pour garder accès au WebSocket et envoyer des events
  const messagesEndRef = useRef(null)

  // 1. Fetch all conversations AND unread counts
  useEffect(() => {
    if (!user) return

    const fetchChats = async () => {
      const { data: chatsData, error: chatsError } = await supabase
        .from('direct_chats')
        .select('*')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .order('last_message_time', { ascending: false })

      if (chatsError || !chatsData.length) {
        setLoading(false)
        return
      }

      const otherUserIds = chatsData.map(c => c.user1_id === user.id ? c.user2_id : c.user1_id)
      const chatIds = chatsData.map(c => c.id)

      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url')
        .in('id', otherUserIds)

      const { data: unreadData } = await supabase
        .from('direct_messages')
        .select('chat_id')
        .in('chat_id', chatIds)
        .neq('sender_id', user.id)
        .eq('is_read', false)

      const unreadCounts = unreadData?.reduce((acc, msg) => {
        acc[msg.chat_id] = (acc[msg.chat_id] || 0) + 1;
        return acc;
      }, {}) || {};

      const formattedChats = chatsData.map(chat => {
        const otherUserId = chat.user1_id === user.id ? chat.user2_id : chat.user1_id
        const otherProfile = profilesData?.find(p => p.id === otherUserId) || {}
        
        return {
          id: chat.id,
          otherUserId: otherUserId,
          name: otherProfile.full_name || 'Utilisateur inconnu',
          username: otherProfile.username || 'user',
          avatar: otherProfile.avatar_url,
          lastMessage: chat.last_message || 'Nouvelle discussion',
          time: new Date(chat.last_message_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          unread: unreadCounts[chat.id] || 0
        }
      })

      setChats(formattedChats)
      setLoading(false)
    }

    fetchChats()
  }, [user])

  // 2. Fetch messages AND Mark as Read AND Listen to Typing events
  useEffect(() => {
    if (!activeChat) return

    setIsOtherTyping(false) // Reset state when changing chats

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('direct_messages')
        .select('*')
        .eq('chat_id', activeChat.id)
        .order('created_at', { ascending: true })

      if (!error && data) setMessages(data)

      if (activeChat.unread > 0) {
        await supabase.from('direct_messages').update({ is_read: true })
          .eq('chat_id', activeChat.id)
          .neq('sender_id', user.id)
          .eq('is_read', false)

        setChats(prevChats => prevChats.map(c => 
          c.id === activeChat.id ? { ...c, unread: 0 } : c
        ))
      }
    }

    fetchMessages()

    // 🚨 INIT WEBSOCKET
    const channel = supabase.channel(`chat_${activeChat.id}`)
      
      // Écouter la base de données (Messages)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'direct_messages',
        filter: `chat_id=eq.${activeChat.id}`
      }, async (payload) => {
        if (payload.eventType === 'INSERT') {
          const newMsg = payload.new
          setMessages(prev => [...prev, newMsg])
          if (newMsg.sender_id !== user.id) {
            await supabase.from('direct_messages').update({ is_read: true }).eq('id', newMsg.id)
            setIsOtherTyping(false) // S'il envoie le msg, il a fini de taper
          }
        } 
        else if (payload.eventType === 'UPDATE') {
          setMessages(prev => prev.map(msg => msg.id === payload.new.id ? payload.new : msg))
        }
      })
      
      // 🚨 NOUVEAU: Écouter les événements "Broadcast" (En train d'écrire)
      .on('broadcast', { event: 'typing' }, (payload) => {
        if (payload.payload.userId !== user.id) {
          setIsOtherTyping(payload.payload.isTyping)
        }
      })
      .subscribe()

    channelRef.current = channel // Sauvegarder la réf pour l'utiliser lors de la frappe

    return () => {
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [activeChat])

  // Auto-scroll
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'auto', block: 'end' })
    }
  }, [messages, isOtherTyping]) // Scroll aussi quand les bulles de frappe apparaissent !

  // 🚨 NOUVEAU: Logique de frappe
  const handleTyping = (e) => {
    setMessageInput(e.target.value)

    if (!channelRef.current || !activeChat) return

    // 1. On dit à l'autre "Je tape !"
    channelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: user.id, isTyping: true }
    })

    // 2. On nettoie l'ancien chrono
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)

    // 3. On crée un chrono : Si on ne tape rien pendant 2 secondes, on dit "J'ai arrêté"
    typingTimeoutRef.current = setTimeout(() => {
      channelRef.current.send({
        type: 'broadcast',
        event: 'typing',
        payload: { userId: user.id, isTyping: false }
      })
    }, 2000)
  }

  // 3. Send a new message
  const handleSendMessage = async (e) => {
    e?.preventDefault()
    if (!messageInput.trim() || !activeChat) return

    const textToSend = messageInput.trim()
    setMessageInput('') 

    // Dire immédiatement qu'on ne tape plus
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'typing',
        payload: { userId: user.id, isTyping: false }
      })
    }

    // Insert message
    await supabase.from('direct_messages').insert({
      chat_id: activeChat.id,
      sender_id: user.id,
      content: textToSend
    })

    // Update the conversation's last message
    await supabase.from('direct_chats').update({
      last_message: textToSend,
      last_message_time: new Date().toISOString()
    }).eq('id', activeChat.id)

    setChats(prevChats => {
      const updated = prevChats.map(c => 
        c.id === activeChat.id 
          ? { ...c, lastMessage: textToSend, time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }
          : c
      )
      return updated.sort((a, b) => a.id === activeChat.id ? -1 : b.id === activeChat.id ? 1 : 0)
    })
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden relative" style={{ background: 'var(--bg)' }}>
      <Navbar />

      <div className="uni-orb uni-orb-blue" style={{ width: 500, height: 500, top: '10%', right: -100, opacity: 0.4 }} />
      <div className="uni-orb uni-orb-violet" style={{ width: 400, height: 400, bottom: -100, left: -50, opacity: 0.3 }} />

      <div className="flex flex-1 overflow-hidden relative z-10">
        
        {/* LEFT SIDEBAR */}
        <div className={`w-[350px] flex flex-col flex-shrink-0 border-r transition-colors ${isDark ? 'border-gray-800/60 bg-[#07090F]/80 backdrop-blur-md' : 'border-gray-200 bg-white/80 backdrop-blur-md'}`}>
          <div className="p-5">
            <h2 className="text-2xl font-bold font-syne tracking-tight mb-5">Discussions</h2>
            <div className="relative group">
              <svg className="w-4 h-4 absolute left-3.5 top-3 text-gray-400 group-focus-within:text-[var(--accent)] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <input 
                type="text" 
                placeholder="Rechercher..." 
                className={`w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${isDark ? 'bg-[#11131A] text-white placeholder-gray-500 border border-gray-800/50' : 'bg-gray-100 text-gray-900 placeholder-gray-500 border border-transparent'}`}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
            {loading ? (
              <div className="flex justify-center p-4"><div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div></div>
            ) : chats.length === 0 ? (
              <p className="text-center text-sm text-gray-500 mt-4">Aucune discussion.</p>
            ) : (
              chats.map(contact => {
                const isActive = activeChat?.id === contact.id;
                return (
                  <button 
                    key={contact.id}
                    onClick={() => setActiveChat(contact)}
                    className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all text-left group ${isActive ? (isDark ? 'bg-gray-800 shadow-md shadow-black/20' : 'bg-white shadow-md shadow-gray-200/50 border border-gray-100') : (isDark ? 'hover:bg-gray-800/50' : 'hover:bg-gray-100')}`}
                  >
                    <div className={`relative w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-lg overflow-hidden ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'} ${isActive && 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-transparent'}`}>
                      {contact.avatar ? (
                        <img src={contact.avatar} alt={contact.name} className="w-full h-full object-cover" />
                      ) : (
                        contact.name.charAt(0)
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-1">
                        <h3 className={`font-bold text-sm truncate ${isActive ? (isDark ? 'text-white' : 'text-gray-900') : (isDark ? 'text-gray-200' : 'text-gray-700')}`}>
                          {contact.name}
                        </h3>
                        <span className={`text-[10px] font-bold flex-shrink-0 ml-2 ${isActive ? 'text-[var(--accent)]' : 'text-gray-400'}`}>
                          {contact.time}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <p className={`text-xs truncate pr-2 ${contact.unread > 0 ? 'font-bold text-[var(--accent)]' : 'text-gray-500 dark:text-gray-400 font-medium'}`}>
                          {contact.lastMessage}
                        </p>
                        {contact.unread > 0 && (
                          <span className="bg-[var(--accent)] text-white text-[10px] font-black px-2 py-0.5 rounded-full flex-shrink-0 shadow-sm shadow-[var(--accent-glow)]">
                            {contact.unread > 9 ? '9+' : contact.unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* RIGHT AREA: Chat Window */}
        {activeChat ? (
          <div className="flex-1 flex flex-col bg-transparent relative">
            <div className={`px-6 py-4 flex items-center justify-between border-b ${isDark ? 'border-gray-800/60 bg-[#07090F]/80 backdrop-blur-md' : 'border-gray-200/60 bg-white/80 backdrop-blur-md'} z-20`}>
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg overflow-hidden ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-gray-100 text-[var(--accent)]'}`}>
                  {activeChat.avatar ? <img src={activeChat.avatar} className="w-full h-full object-cover" /> : activeChat.name.charAt(0)}
                </div>
                <div>
                  <h2 className="font-bold text-md leading-tight">{activeChat.name}</h2>
                  <p className="text-xs font-medium text-gray-500">@{activeChat.username}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-3 z-10 relative">
              {messages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
                  Dites bonjour ! 👋
                </div>
              ) : (
                messages.map((msg, index) => {
                  const isMe = msg.sender_id === user?.id
                  const nextMsg = messages[index + 1]
                  const isLastInGroup = !nextMsg || nextMsg.sender_id !== msg.sender_id
                  const timeStr = new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

                  return (
                    <div key={msg.id} className={`flex flex-col max-w-[70%] ${isMe ? 'self-end items-end' : 'self-start items-start'} animate-smooth-appear`}>
                      <div className={`px-5 py-2.5 text-sm leading-relaxed shadow-sm
                        ${isMe 
                          ? `bg-[var(--accent)] text-white ${isLastInGroup ? 'rounded-2xl rounded-br-sm' : 'rounded-2xl'}` 
                          : isDark 
                            ? `bg-[#11131A] text-gray-100 border border-gray-800 ${isLastInGroup ? 'rounded-2xl rounded-bl-sm' : 'rounded-2xl'}` 
                            : `bg-white text-gray-800 border border-gray-100 ${isLastInGroup ? 'rounded-2xl rounded-bl-sm' : 'rounded-2xl'}`
                        }`}
                      >
                        {msg.content}
                      </div>
                      {isLastInGroup && (
                        <span className="text-[10px] font-medium text-gray-400 mt-1 mx-1 flex items-center gap-1">
                          {timeStr}
                          {isMe && (
                            <svg className={`w-3 h-3 ${msg.is_read ? 'text-[var(--accent)]' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={msg.is_read ? "M5 13l4 4L19 7 M5 18l4 4L19 12" : "M5 13l4 4L19 7"} />
                            </svg>
                          )}
                        </span>
                      )}
                    </div>
                  )
                })
              )}
              
              {/* 🚨 THE TYPING INDICATOR UI */}
              {isOtherTyping && (
                <div className="flex items-end gap-2 text-gray-500 mt-2 animate-smooth-appear self-start">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] overflow-hidden ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-gray-100 text-[var(--accent)]'}`}>
                    {activeChat.avatar ? <img src={activeChat.avatar} className="w-full h-full object-cover" /> : activeChat.name.charAt(0)}
                  </div>
                  <div className={`px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-1.5 shadow-sm ${isDark ? 'bg-[#11131A] border border-gray-800' : 'bg-white border border-gray-100'}`}>
                    <span className="w-1.5 h-1.5 bg-gray-400/80 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-gray-400/80 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-gray-400/80 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 z-20">
              <div className={`max-w-4xl mx-auto flex items-end gap-3 p-2 rounded-3xl shadow-lg backdrop-blur-xl border ${isDark ? 'bg-[#11131A]/80 border-gray-800/60' : 'bg-white/80 border-gray-200/60'}`}>
                
                {/* 🚨 REMPLACER le onChange par notre nouvelle fonction handleTyping */}
                <textarea 
                  value={messageInput}
                  onChange={handleTyping} 
                  placeholder="Écrivez un message..." 
                  className={`flex-1 resize-none h-[44px] max-h-[120px] py-3 pl-4 text-sm bg-transparent focus:outline-none scrollbar-hide ${isDark ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'}`}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim()}
                  className={`h-[44px] w-[44px] rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200 ${messageInput.trim() ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)] hover:scale-105' : isDark ? 'bg-gray-800 text-gray-600' : 'bg-gray-200 text-gray-400'}`}
                >
                  <svg className="w-5 h-5 translate-x-[-1px] translate-y-[1px]" fill="currentColor" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                </button>
              </div>
            </div>

          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center relative z-10">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 shadow-xl ${isDark ? 'bg-gray-800/50' : 'bg-white'}`}>
              <svg className="w-10 h-10 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            </div>
            <h3 className="text-xl font-bold font-syne mb-2">Vos Messages</h3>
            <p className="text-sm text-gray-500 font-medium">Sélectionnez un contact pour commencer à discuter.</p>
          </div>
        )}
      </div>
    </div>
  )
}