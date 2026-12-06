import { useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { GlassCard } from '../components/common/GlassCard'
import type { NotificationItem } from '../types'

interface NotificationsPageProps {
  notifications: NotificationItem[]
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
}

export function NotificationsPage({
  notifications,
  onMarkRead,
  onMarkAllRead,
}: NotificationsPageProps) {
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL')
  const items =
    filter === 'UNREAD'
      ? notifications.filter((n) => !n.is_read)
      : notifications

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <GlassCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Bell className="w-5 h-5 text-[#35C6E8]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Notification Center ({notifications.filter((n) => !n.is_read).length} unread)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time alerts for submissions, stage updates, delays, pickups, and disputes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter(filter === 'ALL' ? 'UNREAD' : 'ALL')}
            className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold text-slate-800 dark:text-white"
          >
            {filter === 'ALL' ? 'Show Unread Only' : 'Show All'}
          </button>
          <button
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark All Read
          </button>
        </div>
      </GlassCard>

      <div className="space-y-3">
        {items.map((n) => (
          <GlassCard
            key={n.id}
            onClick={() => !n.is_read && onMarkRead(n.id)}
            className={`flex items-start justify-between gap-4 ${
              n.is_read
                ? 'opacity-70'
                : 'border-[#35C6E8]/45 bg-[#35C6E8]/10'
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                  n.is_read ? 'bg-slate-500' : 'bg-[#35C6E8]'
                }`}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {n.title}
                  </h3>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-white/10 text-[#35C6E8]">
                    {n.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {n.message}
                </p>
                <p className="text-[11px] font-mono text-slate-400 mt-1.5">
                  {n.created_at.replace('T', ' ').replace('Z', ' UTC')}
                </p>
              </div>
            </div>
            {!n.is_read && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onMarkRead(n.id)
                }}
                className="text-xs font-bold text-[#35C6E8] hover:underline shrink-0"
              >
                Mark Read
              </button>
            )}
          </GlassCard>
        ))}

        {items.length === 0 && (
          <GlassCard className="py-12 text-center text-sm text-slate-400">
            All caught up! No notifications in this view.
          </GlassCard>
        )}
      </div>
    </div>
  )
}
