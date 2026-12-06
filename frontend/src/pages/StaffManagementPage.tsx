import { Users } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import { useAuth } from '../context/AuthContext'
import type { StaffMember } from '../types'

interface StaffManagementPageProps {
  staff: StaffMember[]
  onRefresh: () => void
}

export function StaffManagementPage({ staff, onRefresh }: StaffManagementPageProps) {
  const { user } = useAuth()
  const { showToast } = useToast()

  const toggleDuty = async (member: StaffMember) => {
    try {
      await api.adminUpdateUser(member.user_id, { is_on_duty: !member.is_on_duty })
      showToast(
        `${member.name} marked ${!member.is_on_duty ? 'On Duty' : 'Off Shift'}`,
        'info'
      )
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Admin role required', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <GlassCard className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-[#35C6E8]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Laundry Staff & Hostel Warden Directory ({staff.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shift schedules, assigned hostel wings, batch load, and dispute ownership
            </p>
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {staff.map((m) => (
          <GlassCard key={m.staff_id} className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#35C6E8] to-[#173B5E] text-white font-bold flex items-center justify-center">
                  {m.avatar_initials}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {m.name}
                  </h3>
                  <p className="text-xs text-[#35C6E8] font-semibold">{m.designation}</p>
                  <p className="text-[11px] font-mono text-slate-400">
                    {m.employee_code}
                  </p>
                </div>
              </div>
              <StatusBadge status={m.is_on_duty ? 'Available' : 'Paused'} />
            </div>

            <div className="space-y-1.5 text-xs p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="flex justify-between">
                <span className="text-slate-400">Assigned Wing</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {m.assigned_zone}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Shift Window</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {m.shift}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Active Batches</span>
                <span className="font-mono font-bold text-[#35C6E8]">
                  {m.active_batches}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Assigned Disputes</span>
                <span className="font-mono font-bold text-[#F2B84B]">
                  {m.handled_complaints}
                </span>
              </div>
            </div>

            {user?.role === 'admin' && (
              <button
                onClick={() => toggleDuty(m)}
                className="w-full py-2 rounded-xl bg-white/10 hover:bg-[#35C6E8]/20 text-xs font-bold text-slate-800 dark:text-white transition"
              >
                Toggle On-Duty Status
              </button>
            )}
          </GlassCard>
        ))}
      </div>
    </div>
  )
}
