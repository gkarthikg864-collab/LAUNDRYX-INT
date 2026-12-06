import { useEffect, useState } from 'react'
import { UserCog } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import type { User, UserRole } from '../types'

export function UserManagementPage() {
  const { showToast } = useToast()
  const [users, setUsers] = useState<User[]>([])

  const loadUsers = async () => {
    try {
      const res = await api.listUsers()
      setUsers(res.users)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load users', 'error')
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const updateUserRole = async (u: User, role: UserRole) => {
    try {
      await api.adminUpdateUser(u.id, { role })
      showToast(`Updated ${u.name} role to ${role}`, 'success')
      loadUsers()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error')
    }
  }

  const toggleActive = async (u: User) => {
    try {
      await api.adminUpdateUser(u.id, { is_active: !u.is_active })
      showToast(`${u.name} ${!u.is_active ? 'activated' : 'deactivated'}`, 'info')
      loadUsers()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <GlassCard className="flex items-center gap-3">
        <UserCog className="w-5 h-5 text-[#35C6E8]" />
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Campus User & Role Management ({users.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage students, laundry operators, wardens, and account activation status
          </p>
        </div>
      </GlassCard>

      <GlassCard>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 pr-3">User</th>
                <th className="py-3 pr-3">Email</th>
                <th className="py-3 pr-3">Hostel / Zone</th>
                <th className="py-3 pr-3">Role</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-white/5">
                  <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">
                    {u.name}
                    {u.is_demo && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-[#35C6E8]">
                        DEMO
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-3 font-mono">{u.email}</td>
                  <td className="py-3 pr-3">
                    {u.hostel_block
                      ? `${u.hostel_block} · ${u.room_number}`
                      : u.assigned_zone || '-'}
                  </td>
                  <td className="py-3 pr-3">
                    <select
                      value={u.role}
                      onChange={(e) => updateUserRole(u, e.target.value as UserRole)}
                      className="glass-input rounded-lg px-2 py-1 text-xs"
                    >
                      <option value="student">student</option>
                      <option value="staff">staff</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={u.is_active ? 'Available' : 'Paused'} />
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => toggleActive(u)}
                      className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
                    >
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  )
}
