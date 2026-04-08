import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

const AuthContext = createContext({})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  
  // NEW: Global state to hold ban information
  const [banDetails, setBanDetails] = useState(null)

  useEffect(() => {
    // Interceptor: Fetches the profile and checks the ban date
    const verifyBanStatus = async (sessionUser) => {
      if (!sessionUser) {
        setUser(null)
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('banned_until, ban_reason')
        .eq('id', sessionUser.id)
        .single()

      // If banned_until exists AND is in the future
      if (!error && data?.banned_until && new Date(data.banned_until) > new Date()) {
        await supabase.auth.signOut() // Instantly kill the session!
        setUser(null)
        setBanDetails({
          until: data.banned_until,
          reason: data.ban_reason
        })
      } else {
        setUser(sessionUser)
        setBanDetails(null)
      }
      setLoading(false)
    }

    // 1. Initial Check on load
    supabase.auth.getSession().then(({ data: { session } }) => {
      verifyBanStatus(session?.user)
    })

    // 2. Listen for Auth events (Login, Logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (_event === 'SIGNED_IN') {
         verifyBanStatus(session?.user)
      } else if (_event === 'SIGNED_OUT') {
         setUser(null)
         // Notice: We purposefully DO NOT clear banDetails here 
         // so the login page can display the reason after they are kicked out!
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    // Expose banDetails so the Login page can read it
    <AuthContext.Provider value={{ user, loading, banDetails, setBanDetails }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)