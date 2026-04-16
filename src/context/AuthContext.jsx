import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

const AuthContext = createContext({})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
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

      // MERGED FIX: Select '*' to get both Prestige (XP/Badges) and AI (Credits/Subscription)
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
        setProfile(data) // Profile now contains full unified data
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
    <AuthContext.Provider value={{ user, profile, setProfile, loading, banDetails, setBanDetails }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)