"use client"

import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChange, getCurrentUser } from '../services/auth-service'
import { useRouter } from 'next/navigation'

const AuthContext = createContext({
  user: null,
  session: null,
  loading: true,
  signOut: async () => {}
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    async function loadUser() {
      const result = await getCurrentUser()
      if (result.success && result.data) {
        setUser(result.data)
      }
      setLoading(false)
    }

    loadUser()

    const subscription = onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event)
      
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)

      if (event === 'SIGNED_IN') {
        router.push('/')
      } else if (event === 'SIGNED_OUT') {
        router.push('/login')
      }
    })

    return () => {
      subscription?.unsubscribe()
    }
  }, [router])

  const handleSignOut = async () => {
    const { signOut } = await import('../services/auth-service')
    await signOut()
  }

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut: handleSignOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
