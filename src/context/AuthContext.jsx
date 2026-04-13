import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

const AuthContext = createContext({})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  
  // NEW: Global profile state
  const [profile, setProfile] = useState(null) 
  
  const [loading, setLoading] = useState(true)
  const [banDetails, setBanDetails] = useState(null)

  useEffect(() => {
    const verifyBanStatus = async (sessionUser) => {
      if (!sessionUser) {
        setUser(null)
        setProfile(null)
        setLoading(false)
        return
      }

      // CRITICAL FIX: Select '*' so we get subscription_plan and ai_credits!
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', sessionUser.id)
        .single()

      if (!error && data?.banned_until && new Date(data.banned_until) > new Date()) {
        await supabase.auth.signOut() 
        setUser(null)
        setProfile(null)
        setBanDetails({
          until: data.banned_until,
          reason: data.ban_reason
        })
      } else {
        setUser(sessionUser)
        setProfile(data) // The profile now contains the subscription data!
        setBanDetails(null)
      }
      setLoading(false)
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      verifyBanStatus(session?.user)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (_event === 'SIGNED_IN') {
         verifyBanStatus(session?.user)
      } else if (_event === 'SIGNED_OUT') {
         setUser(null)
         setProfile(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    // Expose `profile` and `setProfile` so any component can read or update it instantly
    <AuthContext.Provider value={{ user, profile, setProfile, loading, banDetails, setBanDetails }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)