/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  startTransition,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

async function syncProfile(user) {
  if (!supabase || !user?.id || !user?.email) {
    return
  }

  const profile = {
    id: user.id,
    email: user.email,
    full_name:
      user.user_metadata?.full_name ??
      user.user_metadata?.name ??
      user.email.split('@')[0],
  }

  const { error } = await supabase.from('profiles').upsert(profile, {
    onConflict: 'id',
  })

  if (error) {
    throw error
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(supabase))

  useEffect(() => {
    if (!supabase) {
      return undefined
    }

    let mounted = true

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error(error)
      }

      if (!mounted) {
        return
      }

      setSession(data.session ?? null)

      if (data.session?.user) {
        startTransition(() => {
          syncProfile(data.session.user).catch((profileError) => {
            console.error(profileError)
          })
        })
      }

      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null)
      setLoading(false)

      if (nextSession?.user) {
        startTransition(() => {
          syncProfile(nextSession.user).catch((profileError) => {
            console.error(profileError)
          })
        })
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      signIn: async ({ email, password }) => {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) {
          throw error
        }
      },
      signUp: async ({ email, password, fullName }) => {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        })

        if (error) {
          throw error
        }

        if (data.user) {
          await syncProfile(data.user)
        }
      },
      signOut: async () => {
        const { error } = await supabase.auth.signOut()
        if (error) {
          throw error
        }
      },
    }),
    [loading, session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
