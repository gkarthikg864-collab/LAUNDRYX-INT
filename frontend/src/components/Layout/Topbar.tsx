import React, { useState } from 'react'
import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  Presentation,
  Search,
  Settings as SettingsIcon,
  Sun,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useDemo } from '../../context/DemoContext'
import { useTheme } from '../../context/ThemeContext'
import type { NotificationItem, PageKey } from '../../types'
import { ALL_NAV_ITEMS } from './navConfig'

interface TopbarProps {
  activePage: PageKey
  onNavigate: (page: PageKey) => void
  onOpenMobileMenu: () => void
  searchQuery: string
  onSearchChange: (q: string) => void
  onSearchSubmit: (q: string) => void
  notifications: NotificationItem[]
  unreadCount: number
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
}

export function Topbar({
  activePage,
  onNavigate,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
}: TopbarProps) {
  const { user, logout } = useAuth()
  const { resolvedTheme, toggleTheme } = useTheme()
  const { demoActive, startDemo, stopDemo } = useDemo()
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  if (!user) return null

  const currentNav =
    ALL_NAV_ITEMS.find((n) => n.key === activePage) || ALL_NAV_ITEMS[0]

  const handleSearchForm = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      onSearchSubmit(searchQuery.trim())
    }
  }

  return (
    <header className="sticky top-0 z-30 glass-topbar px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between gap-3">
        {/* Left: mobile trigger + page title & breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-xl glass-card text-slate-700 dark:text-white"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#80D8EF]/80">
              <span>LAUNDRYX</span>
              <ChevronRight className="w-3 h-3" />
              <span className="hidden sm:inline">{currentNav.section}</span>
              <ChevronRight className="w-3 h-3 hidden sm:inline" />
              <span className="text-[#35C6E8] truncate">{currentNav.label}</span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
              {currentNav.label}
            </h1>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Search input */}
          <form onSubmit={handleSearchForm} className="hidden md:block relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Request ID or Tag..."
              className="glass-input rounded-xl pl-9 pr-3 py-1.5 text-sm w-56 lg:w-64"
            />
          </form>

          {/* Faculty / Hackathon Guided Demo toggle */}
          <button
            onClick={() => (demoActive ? stopDemo() : startDemo())}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              demoActive
                ? 'bg-[#35C6E8] text-[#071525] border-[#35C6E8] shadow-[0_0_16px_rgba(53,198,232,0.4)]'
                : 'bg-[#35C6E8]/15 text-sky-800 dark:text-[#80D8EF] border-[#35C6E8]/35 hover:bg-[#35C6E8]/25'
            }`}
            title="Interactive 12-Step LPU INT Demonstration Mode"
          >
            <Presentation className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {demoActive ? 'Demo Active' : 'Faculty Demo'}
            </span>
          </button>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl glass-card text-slate-700 dark:text-sky-200 hover:text-[#35C6E8]"
            title={`Switch to ${resolvedTheme === 'dark' ? 'Light' : 'Dark'} theme`}
            aria-label="Toggle theme"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#F2B84B]" />
            ) : (
              <Moon className="w-4 h-4 text-[#102A43]" />
            )}
          </button>

          {/* Notifications popover */}
          <div className="relative">
            <button
              onClick={() => {
                setNotifOpen((v) => !v)
                setProfileOpen(false)
              }}
              className="p-2 rounded-xl glass-card text-slate-700 dark:text-sky-200 relative"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#35C6E8] text-[#071525] text-[10px] font-extrabold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-panel rounded-2xl p-4 shadow-2xl z-50">
                <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Notifications ({unreadCount} unread)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={onMarkAllRead}
                      className="text-xs font-semibold text-[#35C6E8] hover:underline"
                    >
                      Mark all read
                    </button>
                    <button
                      onClick={() => {
                        setNotifOpen(false)
                        onNavigate('notifications')
                      }}
                      className="text-xs font-semibold text-slate-500 dark:text-slate-300 hover:underline"
                    >
                      View all
                    </button>
                  </div>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-white/10 mt-1">
                  {notifications.slice(0, 5).map((n) => (
                    <button
                      key={n.id}
                      onClick={() => onMarkRead(n.id)}
                      className={`w-full text-left py-2.5 px-2 rounded-lg hover:bg-white/5 transition flex items-start gap-2.5 ${
                        n.is_read ? 'opacity-65' : ''
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          n.is_read ? 'bg-slate-500' : 'bg-[#35C6E8]'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {n.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                          {n.message}
                        </p>
                      </div>
                    </button>
                  ))}
                  {notifications.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">
                      No notifications yet.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setProfileOpen((v) => !v)
                setNotifOpen(false)
              }}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl glass-card"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#35C6E8] to-[#173B5E] text-white text-xs font-bold flex items-center justify-center">
                {user.avatar_initials}
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-white max-w-[110px] truncate">
                {user.name.split(' ')[0]}
              </span>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 glass-panel rounded-2xl p-2 shadow-2xl z-50">
                <div className="px-3 py-2 border-b border-white/10">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {user.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#80D8EF]/80 truncate">
                    {user.email}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setProfileOpen(false)
                    onNavigate('settings')
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/10 mt-1"
                >
                  <SettingsIcon className="w-3.5 h-3.5 text-[#35C6E8]" />
                  Profile & Settings
                </button>
                <button
                  onClick={() => {
                    setProfileOpen(false)
                    logout()
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#EF6461] hover:bg-[#EF6461]/15"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
