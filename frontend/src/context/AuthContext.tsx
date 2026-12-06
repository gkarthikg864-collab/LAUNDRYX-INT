import React, { createContext, useContext, useEffect, useState } from 'react'
import { api, getStoredToken, setStoredToken } from '../api/client'
import type { User } from '../types'
import { useTheme } from './ThemeContext'

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (payload: {
    name: string
    email: string
    password: string
    role: 'student' | 'staff' | 'admin'
    phone: string
    registration_no: string
    hostel_block: string
    room_number: string
    preferred_slot: string
  }) => Promise<User>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  setUserDirect: (u: User) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const { setTheme } = useTheme()

  const syncUserTheme = (u: User) => {
    if (u.theme_preference && localStorage.getItem('laundryx_theme') === null) {
      setTheme(u.theme_preference)
    }
  }

  useEffect(() => {
    let active = true
    async function hydrate() {
      const token = getStoredToken()
      if (!token) {
        setTimeout(() => {
          if (active) setLoading(false)
        }, 420)
        return
      }
      try {
        const me = await api.me()
        if (active) {
          setUser(me)
          syncUserTheme(me)
        }
      } catch {
        setStoredToken(null)
        if (active) setUser(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    hydrate()
    return () => {
      active = false
    }
  }, [])

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password)
    setStoredToken(res.token)
    setUser(res.user)
    syncUserTheme(res.user)
    return res.user
  }

  const register = async (payload: Parameters<AuthContextValue['register']>[0]) => {
    const res = await api.register(payload)
    setStoredToken(res.token)
    setUser(res.user)
    return res.user
  }

  const logout = async () => {
    try {
      await api.logout()
    } catch {
      // Clear local session regardless
    }
    setStoredToken(null)
    setUser(null)
  }

  const refreshUser = async () => {
    const me = await api.me()
    setUser(me)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        setUserDirect: setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
