import { useState, useEffect, useRef, useCallback } from 'react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import Navbar from '../components/Navbar'

const CALL_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' }
  ]
}

const DEVICE_STORAGE_KEY = 'uniplatform_call_devices'

const getSavedCallDevices = () => {
  try {
    return JSON.parse(localStorage.getItem(DEVICE_STORAGE_KEY) || '{}')
  } catch {
    return {}
  }
}

export default function Messages() {
  const { theme } = useTheme()
  const { user, profile } = useAuth()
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
  const userCallChannelRef = useRef(null)
  const callChannelRef = useRef(null)
  const peerConnectionRef = useRef(null)
  const localStreamRef = useRef(null)
  const remoteStreamRef = useRef(null)
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const remoteAudioRef = useRef(null)
  const messagesEndRef = useRef(null)

  const [incomingCall, setIncomingCall] = useState(null)
  const [callState, setCallState] = useState({
    status: 'idle',
    type: 'video',
    callId: null,
    peer: null,
    error: ''
  })
  const [isMuted, setIsMuted] = useState(false)
  const [isCameraOff, setIsCameraOff] = useState(false)

  const broadcastToUser = useCallback(async (targetUserId, event, payload) => {
    if (!targetUserId) return

    const channel = supabase.channel(`calls_${targetUserId}`)

    await new Promise((resolve) => {
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') resolve()
      })
    })

    await channel.send({ type: 'broadcast', event, payload })
    supabase.removeChannel(channel)
  }, [])

  const stopLocalStream = useCallback(() => {
    localStreamRef.current?.getTracks().forEach(track => track.stop())
    localStreamRef.current = null
    remoteStreamRef.current = null

    if (localVideoRef.current) localVideoRef.current.srcObject = null
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null
  }, [])

  const resetCallState = useCallback(() => {
    peerConnectionRef.current?.close()
    peerConnectionRef.current = null

    if (callChannelRef.current) {
      supabase.removeChannel(callChannelRef.current)
      callChannelRef.current = null
    }

    stopLocalStream()
    setIncomingCall(null)
    setCallState({ status: 'idle', type: 'video', callId: null, peer: null, error: '' })
    setIsMuted(false)
    setIsCameraOff(false)
  }, [stopLocalStream])

  const endCall = useCallback(async (notifyPeer = true) => {
    if (notifyPeer && callState.callId) {
      await callChannelRef.current?.send({
        type: 'broadcast',
        event: 'call-ended',
        payload: { callId: callState.callId, from: user?.id, to: callState.peer?.otherUserId }
      })

      if (callState.status === 'ringing' && callState.peer?.otherUserId) {
        await broadcastToUser(callState.peer.otherUserId, 'call-cancelled', {
          callId: callState.callId,
          from: user?.id
        })
      }
    }

    resetCallState()
  }, [broadcastToUser, callState.callId, callState.peer?.otherUserId, callState.status, resetCallState, user?.id])

  const attachLocalStream = useCallback(async (type) => {
    const savedDevices = getSavedCallDevices()
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: savedDevices.audioinput
        ? { deviceId: { exact: savedDevices.audioinput } }
        : true,
      video: type === 'video'
        ? savedDevices.videoinput
          ? { deviceId: { exact: savedDevices.videoinput } }
          : true
        : false
    })

    localStreamRef.current = stream
    if (localVideoRef.current) localVideoRef.current.srcObject = stream
    setIsMuted(false)
    setIsCameraOff(type !== 'video')
    return stream
  }, [])

  const subscribeToCallChannel = useCallback((callId) => {
    if (callChannelRef.current) {
      supabase.removeChannel(callChannelRef.current)
    }

    const channel = supabase.channel(`call_${callId}`)
      .on('broadcast', { event: 'call-answer' }, async ({ payload }) => {
        if (payload.callId !== callId || payload.to !== user?.id || !peerConnectionRef.current) return
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(payload.answer))
        setCallState(prev => ({ ...prev, status: 'connected' }))
      })
      .on('broadcast', { event: 'call-ice' }, async ({ payload }) => {
        if (payload.callId !== callId || payload.to !== user?.id || !peerConnectionRef.current || !payload.candidate) return
        try {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate))
        } catch {
          // Ignore candidates that arrive during teardown.
        }
      })
      .on('broadcast', { event: 'call-ended' }, ({ payload }) => {
        if (payload.callId === callId && payload.to === user?.id) resetCallState()
      })
      .on('broadcast', { event: 'call-rejected' }, ({ payload }) => {
        if (payload.callId === callId && payload.to === user?.id) {
          setCallState(prev => ({ ...prev, status: 'ended', error: 'Appel refusé.' }))
          setTimeout(resetCallState, 1200)
        }
      })
      .subscribe()

    callChannelRef.current = channel
    return channel
  }, [resetCallState, user?.id])

  const createPeerConnection = useCallback((callId, peerUserId) => {
    const peerConnection = new RTCPeerConnection(CALL_CONFIG)

    peerConnection.onicecandidate = (event) => {
      if (!event.candidate) return
      callChannelRef.current?.send({
        type: 'broadcast',
        event: 'call-ice',
        payload: {
          callId,
          from: user?.id,
          to: peerUserId,
          candidate: event.candidate
        }
      })
    }

    peerConnection.ontrack = (event) => {
      const [remoteStream] = event.streams
      remoteStreamRef.current = remoteStream
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream
        const savedDevices = getSavedCallDevices()
        if (savedDevices.audiooutput && typeof remoteVideoRef.current.setSinkId === 'function') {
          remoteVideoRef.current.setSinkId(savedDevices.audiooutput).catch(() => {})
        }
      }
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream
        const savedDevices = getSavedCallDevices()
        if (savedDevices.audiooutput && typeof remoteAudioRef.current.setSinkId === 'function') {
          remoteAudioRef.current.setSinkId(savedDevices.audiooutput).catch(() => {})
        }
      }
    }

    peerConnection.onconnectionstatechange = () => {
      if (['failed', 'disconnected', 'closed'].includes(peerConnection.connectionState)) {
        setCallState(prev => prev.status === 'idle' ? prev : { ...prev, status: 'ended', error: 'Appel terminé.' })
      }
      if (peerConnection.connectionState === 'connected') {
        setCallState(prev => ({ ...prev, status: 'connected' }))
      }
    }

    peerConnectionRef.current = peerConnection
    return peerConnection
  }, [user?.id])

  const startCall = async (type) => {
    if (!activeChat || !user?.id || callState.status !== 'idle') return

    const callId = `${user.id}_${activeChat.otherUserId}_${Date.now()}`
    const peer = {
      otherUserId: activeChat.otherUserId,
      name: activeChat.name,
      username: activeChat.username,
      avatar: activeChat.avatar
    }

    try {
      setCallState({ status: 'starting', type, callId, peer, error: '' })
      subscribeToCallChannel(callId)

      const stream = await attachLocalStream(type)
      const peerConnection = createPeerConnection(callId, activeChat.otherUserId)
      stream.getTracks().forEach(track => peerConnection.addTrack(track, stream))

      const offer = await peerConnection.createOffer()
      await peerConnection.setLocalDescription(offer)

      await broadcastToUser(activeChat.otherUserId, 'incoming-call', {
        callId,
        from: user.id,
        caller: {
          id: user.id,
          name: profile?.full_name || user.user_metadata?.full_name || 'Utilisateur UniPlatform',
          username: profile?.username || 'user',
          avatar: profile?.avatar_url || user.user_metadata?.avatar_url || null
        },
        chatId: activeChat.id,
        type,
        offer
      })

      setCallState(prev => ({ ...prev, status: 'ringing' }))
    } catch (error) {
      stopLocalStream()
      setCallState({
        status: 'ended',
        type,
        callId,
        peer,
        error: error?.name === 'NotAllowedError'
          ? 'Permission micro/caméra refusée.'
          : "Impossible de démarrer l'appel."
      })
      setTimeout(resetCallState, 1800)
    }
  }

  const acceptCall = async () => {
    if (!incomingCall || !user?.id || callState.status !== 'idle') return

    try {
      const peer = incomingCall.chat || {
        otherUserId: incomingCall.from,
        name: incomingCall.caller?.name || 'Utilisateur',
        username: incomingCall.caller?.username || 'user',
        avatar: incomingCall.caller?.avatar
      }

      setCallState({
        status: 'starting',
        type: incomingCall.type,
        callId: incomingCall.callId,
        peer,
        error: ''
      })
      subscribeToCallChannel(incomingCall.callId)

      const stream = await attachLocalStream(incomingCall.type)
      const peerConnection = createPeerConnection(incomingCall.callId, incomingCall.from)
      stream.getTracks().forEach(track => peerConnection.addTrack(track, stream))

      await peerConnection.setRemoteDescription(new RTCSessionDescription(incomingCall.offer))
      const answer = await peerConnection.createAnswer()
      await peerConnection.setLocalDescription(answer)

      await callChannelRef.current?.send({
        type: 'broadcast',
        event: 'call-answer',
        payload: {
          callId: incomingCall.callId,
          from: user.id,
          to: incomingCall.from,
          answer
        }
      })

      setIncomingCall(null)
      setCallState(prev => ({ ...prev, status: 'connected' }))
    } catch (error) {
      stopLocalStream()
      setCallState(prev => ({
        ...prev,
        status: 'ended',
        error: error?.name === 'NotAllowedError'
          ? 'Permission micro/caméra refusée.'
          : "Impossible de rejoindre l'appel."
      }))
      setTimeout(resetCallState, 1800)
    }
  }

  const rejectCall = async () => {
    if (!incomingCall || !user?.id) return

    const channel = supabase.channel(`call_${incomingCall.callId}`)
    await new Promise((resolve) => {
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') resolve()
      })
    })
    await channel.send({
      type: 'broadcast',
      event: 'call-rejected',
      payload: { callId: incomingCall.callId, from: user.id, to: incomingCall.from }
    })
    supabase.removeChannel(channel)
    setIncomingCall(null)
  }

  const toggleMute = () => {
    localStreamRef.current?.getAudioTracks().forEach(track => {
      track.enabled = isMuted
    })
    setIsMuted(prev => !prev)
  }

  const toggleCamera = () => {
    localStreamRef.current?.getVideoTracks().forEach(track => {
      track.enabled = isCameraOff
    })
    setIsCameraOff(prev => !prev)
  }

  useEffect(() => {
    if (!user?.id) return

    const channel = supabase.channel(`calls_${user.id}`)
      .on('broadcast', { event: 'incoming-call' }, async ({ payload }) => {
        if (payload.from === user.id) return

        if (callState.status !== 'idle' || incomingCall) {
          const busyChannel = supabase.channel(`call_${payload.callId}`)
          await new Promise((resolve) => {
            busyChannel.subscribe((status) => {
              if (status === 'SUBSCRIBED') resolve()
            })
          })
          await busyChannel.send({
            type: 'broadcast',
            event: 'call-rejected',
            payload: { callId: payload.callId, from: user.id, to: payload.from, reason: 'busy' }
          })
          supabase.removeChannel(busyChannel)
          return
        }

        setIncomingCall(payload)
      })
      .on('broadcast', { event: 'call-cancelled' }, ({ payload }) => {
        if (payload.from !== user.id) {
          setIncomingCall(prev => prev?.callId === payload.callId ? null : prev)
        }
      })
      .subscribe()

    userCallChannelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
      userCallChannelRef.current = null
    }
  }, [callState.status, incomingCall, user?.id])

  useEffect(() => {
    return () => {
      peerConnectionRef.current?.close()
      if (callChannelRef.current) supabase.removeChannel(callChannelRef.current)
      stopLocalStream()
    }
  }, [stopLocalStream])

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current
    }
    if (remoteVideoRef.current && remoteStreamRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current
      const savedDevices = getSavedCallDevices()
      if (savedDevices.audiooutput && typeof remoteVideoRef.current.setSinkId === 'function') {
        remoteVideoRef.current.setSinkId(savedDevices.audiooutput).catch(() => {})
      }
    }
    if (remoteAudioRef.current && remoteStreamRef.current) {
      remoteAudioRef.current.srcObject = remoteStreamRef.current
      const savedDevices = getSavedCallDevices()
      if (savedDevices.audiooutput && typeof remoteAudioRef.current.setSinkId === 'function') {
        remoteAudioRef.current.setSinkId(savedDevices.audiooutput).catch(() => {})
      }
    }
  }, [callState.status])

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
    if (!activeChat || !user?.id) return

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
  }, [activeChat, user?.id])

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

      {incomingCall && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-md px-4 animate-fade-in">
          <div className={`w-full max-w-sm rounded-[2rem] border p-6 text-center shadow-2xl ${isDark ? 'bg-[#11131A] border-white/10 text-white' : 'bg-white border-gray-100 text-gray-900'}`}>
            <div className={`mx-auto mb-4 w-20 h-20 rounded-full flex items-center justify-center overflow-hidden text-2xl font-black ${isDark ? 'bg-gray-800 text-[var(--accent)]' : 'bg-[var(--accent-dim)] text-[var(--accent)]'}`}>
              {incomingCall.caller?.avatar ? (
                <img src={incomingCall.caller.avatar} alt={incomingCall.caller.name} className="w-full h-full object-cover" />
              ) : (
                incomingCall.caller?.name?.charAt(0) || 'U'
              )}
            </div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--accent)]">
              {incomingCall.type === 'video' ? 'Appel vidéo entrant' : 'Appel audio entrant'}
            </p>
            <h3 className="mt-2 text-2xl font-black font-syne">{incomingCall.caller?.name || 'Utilisateur UniPlatform'}</h3>
            <p className="mt-2 text-sm text-gray-500">veut démarrer un appel avec vous.</p>

            <div className="mt-6 flex items-center justify-center gap-4">
              <button
                onClick={rejectCall}
                className="w-14 h-14 rounded-full bg-red-500 text-white flex items-center justify-center shadow-lg shadow-red-500/25 hover:scale-105 active:scale-95 transition-transform"
                title="Refuser"
              >
                <svg className="w-6 h-6 rotate-[135deg]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M22 16.92v3a2 2 0 01-2.18 2A19.79 19.79 0 013.09 5.18 2 2 0 015.11 3h3a2 2 0 012 1.72c.12.9.33 1.77.63 2.61a2 2 0 01-.45 2.11L9 10.73a16 16 0 004.27 4.27l1.29-1.29a2 2 0 012.11-.45c.84.3 1.71.51 2.61.63A2 2 0 0122 16.92z" />
                </svg>
              </button>
              <button
                onClick={acceptCall}
                className="w-14 h-14 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 hover:scale-105 active:scale-95 transition-transform"
                title="Accepter"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M22 16.92v3a2 2 0 01-2.18 2A19.79 19.79 0 013.09 5.18 2 2 0 015.11 3h3a2 2 0 012 1.72c.12.9.33 1.77.63 2.61a2 2 0 01-.45 2.11L9 10.73a16 16 0 004.27 4.27l1.29-1.29a2 2 0 012.11-.45c.84.3 1.71.51 2.61.63A2 2 0 0122 16.92z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {callState.status !== 'idle' && (
        <div className="fixed inset-0 z-[110] bg-black/70 backdrop-blur-xl flex items-center justify-center px-4 animate-fade-in">
          <div className={`relative w-full max-w-4xl overflow-hidden rounded-[2rem] border shadow-2xl ${isDark ? 'bg-[#07090F] border-white/10' : 'bg-gray-950 border-white/10'} text-white`}>
            <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
            <div className="relative aspect-video min-h-[360px] bg-[#05060A] flex items-center justify-center">
              {callState.type === 'video' ? (
                <>
                  <video ref={remoteVideoRef} autoPlay playsInline className="absolute inset-0 w-full h-full object-cover" />
                  {(callState.status === 'ringing' || callState.status === 'starting') && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#05060A]">
                      <div className="w-24 h-24 rounded-full bg-white/10 border border-white/10 flex items-center justify-center overflow-hidden text-3xl font-black text-[var(--accent)]">
                        {callState.peer?.avatar ? <img src={callState.peer.avatar} alt={callState.peer.name} className="w-full h-full object-cover" /> : callState.peer?.name?.charAt(0)}
                      </div>
                      <p className="mt-5 text-sm font-bold text-white/60">
                        {callState.status === 'ringing' ? 'Appel en cours...' : 'Préparation de la connexion...'}
                      </p>
                    </div>
                  )}
                  <video ref={localVideoRef} autoPlay playsInline muted className={`absolute right-4 top-4 w-40 aspect-video rounded-2xl border border-white/15 bg-black object-cover shadow-2xl ${isCameraOff ? 'hidden' : ''}`} />
                </>
              ) : (
                <div className="flex flex-col items-center justify-center">
                  <div className="w-28 h-28 rounded-full bg-white/10 border border-white/10 flex items-center justify-center overflow-hidden text-4xl font-black text-[var(--accent)]">
                    {callState.peer?.avatar ? <img src={callState.peer.avatar} alt={callState.peer.name} className="w-full h-full object-cover" /> : callState.peer?.name?.charAt(0)}
                  </div>
                  <h3 className="mt-5 text-3xl font-black font-syne">{callState.peer?.name}</h3>
                  <p className="mt-2 text-sm font-bold text-white/50">
                    {callState.status === 'connected' ? 'Appel audio connecté' : 'Connexion audio...'}
                  </p>
                </div>
              )}

              {callState.error && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-red-500/15 border border-red-400/20 px-4 py-2 text-sm font-bold text-red-100">
                  {callState.error}
                </div>
              )}
            </div>

            <div className="absolute left-0 right-0 bottom-0 p-5 bg-gradient-to-t from-black/80 to-transparent">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-white/45">
                    {callState.type === 'video' ? 'Appel vidéo' : 'Appel audio'}
                  </p>
                  <h3 className="truncate text-xl font-black font-syne">{callState.peer?.name || 'UniPlatform Call'}</h3>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={toggleMute}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isMuted ? 'bg-red-500 text-white' : 'bg-white/10 hover:bg-white/20 text-white'}`}
                    title={isMuted ? 'Réactiver le micro' : 'Couper le micro'}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isMuted ? 'M15 9.34V5a3 3 0 00-5.74-1.22M9 9v3a3 3 0 005.12 2.12M19 10v2a7 7 0 01-9.8 6.43M5 10v2a7 7 0 003.3 5.95M12 19v3m-4 0h8M3 3l18 18' : 'M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm7-3v1a7 7 0 01-14 0v-1m7 8v3m-4 0h8'} />
                    </svg>
                  </button>
                  {callState.type === 'video' && (
                    <button
                      onClick={toggleCamera}
                      className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isCameraOff ? 'bg-red-500 text-white' : 'bg-white/10 hover:bg-white/20 text-white'}`}
                      title={isCameraOff ? 'Activer la caméra' : 'Couper la caméra'}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isCameraOff ? 'M3 3l18 18M15 10l4.55-2.28A1 1 0 0121 8.62v6.76a1 1 0 01-.77.97M13 6H5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-1' : 'M15 10l4.55-2.28A1 1 0 0121 8.62v6.76a1 1 0 01-1.45.9L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z'} />
                      </svg>
                    </button>
                  )}
                  <button
                    onClick={() => endCall(true)}
                    className="w-14 h-14 rounded-full bg-red-500 text-white flex items-center justify-center shadow-xl shadow-red-500/25 hover:scale-105 active:scale-95 transition-transform"
                    title="Raccrocher"
                  >
                    <svg className="w-6 h-6 rotate-[135deg]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M22 16.92v3a2 2 0 01-2.18 2A19.79 19.79 0 013.09 5.18 2 2 0 015.11 3h3a2 2 0 012 1.72c.12.9.33 1.77.63 2.61a2 2 0 01-.45 2.11L9 10.73a16 16 0 004.27 4.27l1.29-1.29a2 2 0 012.11-.45c.84.3 1.71.51 2.61.63A2 2 0 0122 16.92z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

              <div className="flex items-center gap-2">
                <button
                  onClick={() => startCall('audio')}
                  disabled={callState.status !== 'idle'}
                  title="Appel audio"
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    callState.status === 'idle'
                      ? isDark ? 'bg-[#11131A] hover:bg-emerald-500/15 text-emerald-400 border border-gray-800' : 'bg-white hover:bg-emerald-50 text-emerald-600 border border-gray-200'
                      : 'bg-gray-500/10 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M22 16.92v3a2 2 0 01-2.18 2A19.79 19.79 0 013.09 5.18 2 2 0 015.11 3h3a2 2 0 012 1.72c.12.9.33 1.77.63 2.61a2 2 0 01-.45 2.11L9 10.73a16 16 0 004.27 4.27l1.29-1.29a2 2 0 012.11-.45c.84.3 1.71.51 2.61.63A2 2 0 0122 16.92z" />
                  </svg>
                </button>
                <button
                  onClick={() => startCall('video')}
                  disabled={callState.status !== 'idle'}
                  title="Appel vidéo"
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    callState.status === 'idle'
                      ? 'bg-[var(--accent)] text-white shadow-md shadow-[var(--accent-glow)] hover:scale-105'
                      : 'bg-gray-500/10 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.55-2.28A1 1 0 0121 8.62v6.76a1 1 0 01-1.45.9L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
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
