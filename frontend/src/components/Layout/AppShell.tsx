import React, { useState } from 'react'
import { useDemo } from '../../context/DemoContext'
import { useTheme } from '../../context/ThemeContext'
import type { NotificationItem, PageKey } from '../../types'
import { DemoGuideOverlay } from '../demo/DemoGuideOverlay'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

interface AppShellProps {
  activePage: PageKey
  onNavigate: (page: PageKey) => void
  searchQuery: string
  onSearchChange: (q: string) => void
  onSearchSubmit: (q: string) => void
  notifications: NotificationItem[]
  unreadCount: number
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
  onSelectRequest: (id: string) => void
  onDataChanged: () => void
  children: React.ReactNode
}

export function AppShell({
  activePage,
  onNavigate,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  onSelectRequest,
  onDataChanged,
  children,
}: AppShellProps) {
  const { backdrop } = useTheme()
  const { demoActive } = useDemo()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen flex relative">
      {/* Persistent full-screen supplied LAUNDRYX background */}
      <div
        className={`laundryx-bg-layer ${
          backdrop === 'interior' ? 'interior-variant' : ''
        }`}
      />
      <div className="laundryx-overlay" />

      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        unreadNotifications={unreadCount}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          activePage={activePage}
          onNavigate={onNavigate}
          onOpenMobileMenu={() => setMobileOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          onSearchSubmit={onSearchSubmit}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={onMarkRead}
          onMarkAllRead={onMarkAllRead}
        />

        <main
          className={`flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto ${
            demoActive ? 'pb-40' : 'pb-10'
          }`}
        >
          {children}
        </main>
      </div>

      <DemoGuideOverlay
        onNavigate={onNavigate}
        onSelectRequest={onSelectRequest}
        onDataChanged={onDataChanged}
      />
    </div>
  )
}
