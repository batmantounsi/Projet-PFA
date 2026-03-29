import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function Messages() {
  const { user } = useAuth()
  const location = useLocation()
  
  const [contacts, setContacts] = useState([])
  const [activeChat, setActiveChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const messagesEndRef = useRef(null)

  
  useEffect(() => {
    const fetchContacts = async () => {
     
      const { data: msgs } = await supabase
        .from('messages')
        .select('sender_id, receiver_id')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)

      if (msgs) {
        
        const uniqueOtherIds = [...new Set(msgs.map(m => m.sender_id === user.id ? m.receiver_id : m.sender_id))]
        
        if (uniqueOtherIds.length > 0) {
          
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, full_name, avatar_url')
            .in('id', uniqueOtherIds)
            
          setContacts(profiles || [])
        }
      }
    }
    
    fetchContacts()
  }, [user.id])


  useEffect(() => {
    if (location.state?.newContact) {
      const contact = location.state.newContact
      setActiveChat(contact)
      
      setContacts(prev => {
        if (!prev.find(c => c.id === contact.id)) {
          return [contact, ...prev]
        }
        return prev
      })
    }
  }, [location.state])

  
  useEffect(() => {
    let subscription;
    
    if (activeChat) {
      const fetchHistory = async () => {
        const { data } = await supabase
          .from('messages')
          .select('*')
          .or(`and(sender_id.eq.${user.id},receiver_id.eq.${activeChat.id}),and(sender_id.eq.${activeChat.id},receiver_id.eq.${user.id})`)
          .order('created_at', { ascending: true })
        if (data) setMessages(data)
      }
      
      fetchHistory()

      subscription = supabase
        .channel('chat_channel')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
          const isRelevant = 
            (payload.new.sender_id === user.id && payload.new.receiver_id === activeChat.id) ||
            (payload.new.sender_id === activeChat.id && payload.new.receiver_id === user.id);
            
          if (isRelevant) setMessages(prev => [...prev, payload.new])
        })
        .subscribe()
    }

    return () => {
      if (subscription) supabase.removeChannel(subscription)
    }
  }, [activeChat, user.id])

 
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || !activeChat) return

    const text = newMessage.trim()
    setNewMessage('') 

    await supabase.from('messages').insert([{
      sender_id: user.id,
      receiver_id: activeChat.id,
      content: text
    }])
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 h-[85vh]">
      <div className="flex h-full bg-[#111318] dark:bg-[#0a0c10] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
        
       
        <div className="w-1/3 border-r border-gray-200 dark:border-gray-800 flex flex-col bg-[#161920] dark:bg-[#0d0f14]">
          <div className="p-5 border-b border-gray-200 dark:border-gray-800">
            <h2 className="text-sm font-bold tracking-widest text-gray-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-yellow-500"></span> Massages 
            </h2>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3">
            {contacts.length === 0 ? (
              <p className="text-gray-500 text-sm text-center mt-5">Aucune conversation.</p>
            ) : (
              contacts.map(contact => (
                <button
                  key={contact.id}
                  onClick={() => setActiveChat(contact)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors mb-1 ${activeChat?.id === contact.id ? 'bg-gray-200 dark:bg-white/10' : 'hover:bg-gray-100 dark:hover:bg-white/5'}`}
                >
                  <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center text-xl overflow-hidden">
                    {contact.avatar_url ? <img src={contact.avatar_url} alt="avatar" /> : '👤'}
                  </div>
                  <span className="font-bold text-gray-900 dark:text-white truncate">{contact.full_name}</span>
                </button>
              ))
            )}
          </div>
        </div>

        
        <div className="w-2/3 flex flex-col bg-white dark:bg-[#111318]">
          {!activeChat ? (
            
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
              <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center mb-4">
                <span className="text-2xl">💬</span>
              </div>
              <p className="text-lg">Select a secure channel.</p>
            </div>
          ) : (
            <>
           
              <div className="p-5 border-b border-gray-200 dark:border-gray-800 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center overflow-hidden">
                  {activeChat.avatar_url ? <img src={activeChat.avatar_url} alt="avatar" /> : '👤'}
                </div>
                <h3 className="font-bold text-lg text-gray-900 dark:text-white">{activeChat.full_name}</h3>
              </div>

             
              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                {messages.length === 0 ? (
                  <p className="text-center text-gray-500 my-auto">Commencez la discussion avec {activeChat.full_name} !</p>
                ) : (
                  messages.map((msg, i) => {
                    const isMe = msg.sender_id === user.id;
                    return (
                      <div key={i} className={`max-w-[70%] p-3 rounded-2xl text-sm ${isMe ? 'bg-purple-600 text-white self-end rounded-tr-sm' : 'bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white self-start rounded-tl-sm'}`}>
                        {msg.content}
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

             
              <div className="p-4 border-t border-gray-200 dark:border-gray-800">
                <form onSubmit={handleSend} className="relative flex items-center">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Message..."
                    className="w-full bg-gray-100 dark:bg-white/5 text-gray-900 dark:text-white px-5 py-4 rounded-full focus:outline-none focus:ring-1 focus:ring-purple-500 pr-12"
                  />
                  <button type="submit" disabled={!newMessage.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-purple-600 hover:bg-purple-500 text-white rounded-full flex items-center justify-center disabled:opacity-50 transition-colors">
                    ➤
                  </button>
                </form>
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  )
}