import { useState } from 'react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar' // 🚨 IMPORTING THE NAVBAR!

// Dummy Data
const DUMMY_CONTACTS = [
  { id: 1, name: 'Amine Ben Ali', username: 'amine_ba', avatar: null, lastMessage: 'Tu as le cours de React ?', time: '10:30', unread: 2 },
  { id: 2, name: 'Sarah Mansour', username: 'sarah_m', avatar: null, lastMessage: 'On se voit à la buvette !', time: 'Hier', unread: 0 },
  { id: 3, name: 'Dr. Youssef', username: 'prof_youssef', avatar: null, lastMessage: 'Projet validé.', time: 'Lun', unread: 0 },
]

const DUMMY_MESSAGES = [
  { id: 1, senderId: 1, text: 'Salut !', time: '10:25' },
  { id: 2, senderId: 'me', text: 'Hey Amine, ça va ?', time: '10:28' },
  { id: 3, senderId: 1, text: 'Ça va super. J\'essaie de finir ce projet Electron 😅. Tu as le cours de React ?', time: '10:30' },
]

export default function Messages() {
  const { theme } = useTheme()
  const { profile } = useAuth()
  const isDark = theme === 'dark'

  const [activeChat, setActiveChat] = useState(DUMMY_CONTACTS[0])
  const [messageInput, setMessageInput] = useState('')

  return (
    // Outer container: Full screen height, no scrolling on the body
    <div className="flex flex-col h-screen overflow-hidden relative" style={{ background: 'var(--bg)' }}>
      
      {/* 1. THE NAVBAR */}
      <Navbar />

      {/* BACKGROUND ORBS FOR PREMIUM FEEL */}
      <div className="uni-orb uni-orb-blue" style={{ width: 500, height: 500, top: '10%', right: -100, opacity: 0.4 }} />
      <div className="uni-orb uni-orb-violet" style={{ width: 400, height: 400, bottom: -100, left: -50, opacity: 0.3 }} />

      {/* 2. MAIN LAYOUT (Sidebar + Chat) */}
      <div className="flex flex-1 overflow-hidden relative z-10">
        
        {/* LEFT SIDEBAR: Contacts List */}
        <div className={`w-[350px] flex flex-col flex-shrink-0 border-r transition-colors ${isDark ? 'border-gray-800/60 bg-[#07090F]/80 backdrop-blur-md' : 'border-gray-200 bg-white/80 backdrop-blur-md'}`}>
          
          {/* Sidebar Header & Search */}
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

          {/* Contact List */}
          <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
            {DUMMY_CONTACTS.map(contact => {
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
                    {/* Online indicator dot */}
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-[#07090F] rounded-full"></span>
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
                          {contact.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* RIGHT AREA: Chat Window */}
        {activeChat ? (
          <div className="flex-1 flex flex-col bg-transparent relative">
            
            {/* Chat Header */}
            <div className={`px-6 py-4 flex items-center justify-between border-b ${isDark ? 'border-gray-800/60 bg-[#07090F]/80 backdrop-blur-md' : 'border-gray-200/60 bg-white/80 backdrop-blur-md'} z-20`}>
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-gray-100 text-[var(--accent)]'}`}>
                  {activeChat.name.charAt(0)}
                </div>
                <div>
                  <h2 className="font-bold text-md leading-tight">{activeChat.name}</h2>
                  <p className="text-xs font-medium text-gray-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> En ligne
                  </p>
                </div>
              </div>
              <button className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-600'}`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5 z-10 relative scroll-smooth">
              {/* Date Separator */}
              <div className="flex justify-center my-2">
                <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${isDark ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-200/50 text-gray-500'}`}>
                  Aujourd'hui
                </span>
              </div>

              {DUMMY_MESSAGES.map((msg, index) => {
                const isMe = msg.senderId === 'me'
                // Tiny logic to group messages from the same sender
                const nextMsg = DUMMY_MESSAGES[index + 1]
                const isLastInGroup = !nextMsg || nextMsg.senderId !== msg.senderId

                return (
                  <div key={msg.id} className={`flex flex-col max-w-[70%] ${isMe ? 'self-end items-end' : 'self-start items-start'} animate-smooth-appear`}>
                    <div className={`px-5 py-3 text-sm leading-relaxed shadow-sm
                      ${isMe 
                        ? `bg-[var(--accent)] text-white ${isLastInGroup ? 'rounded-2xl rounded-br-sm' : 'rounded-2xl'}` 
                        : isDark 
                          ? `bg-[#11131A] text-gray-100 border border-gray-800 ${isLastInGroup ? 'rounded-2xl rounded-bl-sm' : 'rounded-2xl'}` 
                          : `bg-white text-gray-800 border border-gray-100 ${isLastInGroup ? 'rounded-2xl rounded-bl-sm' : 'rounded-2xl'}`
                      }`}
                    >
                      {msg.text}
                    </div>
                    {isLastInGroup && (
                      <span className="text-[10px] font-medium text-gray-400 mt-1.5 mx-1 flex items-center gap-1">
                        {msg.time}
                        {isMe && <svg className="w-3 h-3 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Floating Input Area */}
            <div className="p-4 z-20">
              <div className={`max-w-4xl mx-auto flex items-end gap-3 p-2 rounded-3xl shadow-lg backdrop-blur-xl border ${isDark ? 'bg-[#11131A]/80 border-gray-800/60' : 'bg-white/80 border-gray-200/60'}`}>
                
                {/* Attachment button */}
                <button className={`p-3 rounded-full transition-colors flex-shrink-0 ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                </button>

                <textarea 
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Écrivez un message..." 
                  className={`flex-1 resize-none h-[44px] max-h-[120px] py-3 text-sm bg-transparent focus:outline-none scrollbar-hide ${isDark ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'}`}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); /* send msg logic later */ } }}
                />
                
                {/* Send Button */}
                <button 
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