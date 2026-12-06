import { ChevronLeft, ChevronRight, LogOut, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import type { PageKey } from '../../types'
import { BrandLogo } from '../BrandLogo'
import { NAV_SECTIONS } from './navConfig'

interface SidebarProps {
  activePage: PageKey
  onNavigate: (page: PageKey) => void
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  unreadNotifications: number
}

export function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  unreadNotifications,
}: SidebarProps) {
  const { user, logout } = useAuth()
  if (!user) return null

  const roleBadge =
    user.role === 'admin'
      ? 'Administrator'
      : user.role === 'staff'
      ? 'Laundry Staff'
      : 'Student'

  const handleSelect = (key: PageKey) => {
    onNavigate(key)
    onCloseMobile()
  }

  const sidebarContent = (isMobile: boolean) => {
    const isCollapsed = isMobile ? false : collapsed
    return (
      <div className="h-full flex flex-col">
        {/* Top brand header */}
        <div className="px-4 py-4 flex items-center justify-between border-b border-slate-300/20 dark:border-white/10">
          <BrandLogo size="sm" collapsed={isCollapsed} />
          {isMobile ? (
            <button
              onClick={onCloseMobile}
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-[#35C6E8]/15 hover:text-[#35C6E8] transition"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_SECTIONS.map((section) => {
            const visibleItems = section.items.filter((item) =>
              item.roles.includes(user.role)
            )
            if (visibleItems.length === 0) return null

            return (
              <div key={section.title}>
                {!isCollapsed && (
                  <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-[#80D8EF]/70">
                    {section.title}
                  </p>
                )}
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon
                    const isActive = activePage === item.key
                    return (
                      <button
                        key={item.key}
                        onClick={() => handleSelect(item.key)}
                        title={isCollapsed ? item.label : undefined}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition relative group ${
                          isActive
                            ? 'bg-gradient-to-r from-[#35C6E8]/22 to-[#35C6E8]/5 text-slate-900 dark:text-white border border-[#35C6E8]/40 shadow-[0_0_16px_rgba(53,198,232,0.16)]'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-white/10 hover:text-slate-900 dark:hover:text-white border border-transparent'
                        }`}
                      >
                        {isActive && (
                          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#35C6E8]" />
                        )}
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive
                              ? 'text-[#35C6E8]'
                              : 'text-slate-500 dark:text-slate-400 group-hover:text-[#35C6E8]'
                          }`}
                        />
                        {!isCollapsed && (
                          <span className="truncate flex-1 text-left">{item.label}</span>
                        )}
                        {!isCollapsed &&
                          item.key === 'notifications' &&
                          unreadNotifications > 0 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#35C6E8] text-[#071525]">
                              {unreadNotifications}
                            </span>
                          )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        {/* Bottom user profile section */}
        <div className="p-3 border-t border-slate-300/20 dark:border-white/10">
          <div
            className={`rounded-xl p-2.5 bg-white/5 border border-white/10 flex items-center ${
              isCollapsed ? 'justify-center' : 'justify-between gap-2.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#35C6E8] to-[#173B5E] text-white font-bold text-xs flex items-center justify-center shrink-0">
                {user.avatar_initials}
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {user.name.replace(' (Demo Student)', '').replace(' (Demo Staff)', '')}
                  </p>
                  <p className="text-[11px] text-[#35C6E8] font-semibold truncate">
                    {roleBadge}
                  </p>
                </div>
              )}
            </div>
            {!isCollapsed && (
              <button
                onClick={logout}
                title="Sign out"
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-[#EF6461]/20 hover:text-[#EF6461] transition shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:block shrink-0 glass-sidebar transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#071525]/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] h-full glass-sidebar z-10 shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
