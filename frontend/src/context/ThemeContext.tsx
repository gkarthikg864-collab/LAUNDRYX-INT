import React, { createContext, useContext, useEffect, useState } from 'react'
import type { ThemeMode } from '../types'

type BackdropVariant = 'brand' | 'interior'

interface ThemeContextValue {
  theme: ThemeMode
  resolvedTheme: 'dark' | 'light'
  backdrop: BackdropVariant
  setTheme: (mode: ThemeMode) => void
  toggleTheme: () => void
  setBackdrop: (variant: BackdropVariant) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const THEME_STORAGE_KEY = 'laundryx_theme'
const BACKDROP_STORAGE_KEY = 'laundryx_backdrop'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved
    return 'dark'
  })

  const [backdrop, setBackdropState] = useState<BackdropVariant>(() => {
    const saved = localStorage.getItem(BACKDROP_STORAGE_KEY)
    return saved === 'interior' ? 'interior' : 'brand'
  })

  const [systemDark, setSystemDark] = useState(() =>
    window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : true
  )

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const resolvedTheme: 'dark' | 'light' =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useEffect(() => {
    const root = document.documentElement
    if (resolvedTheme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [resolvedTheme])

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode)
    localStorage.setItem(THEME_STORAGE_KEY, mode)
  }

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
  }

  const setBackdrop = (variant: BackdropVariant) => {
    setBackdropState(variant)
    localStorage.setItem(BACKDROP_STORAGE_KEY, variant)
  }

  return (
    <ThemeContext.Provider
      value={{ theme, resolvedTheme, backdrop, setTheme, toggleTheme, setBackdrop }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
