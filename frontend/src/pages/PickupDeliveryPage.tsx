import { useEffect, useState } from 'react'
import { CheckCircle2, KeyRound, PackageCheck, ShieldCheck } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import { useAuth } from '../context/AuthContext'
import type { PickupRecord } from '../types'

interface PickupDeliveryPageProps {
  onRefresh: () => void
}

export function PickupDeliveryPage({ onRefresh }: PickupDeliveryPageProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [pickups, setPickups] = useState<PickupRecord[]>([])
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({})
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)

  const loadPickups = async () => {
    try {
      const res = await api.listPickups()
      setPickups(res.pickups)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load pickups', 'error')
    }
  }

  useEffect(() => {
    loadPickups()
  }, [])

  const handleStudentConfirm = async (requestId: string) => {
    setBusyId(requestId)
    try {
      await api.studentConfirmPickup(requestId)
      showToast(`Collection confirmed for ${requestId}!`, 'success')
      await loadPickups()
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Confirmation failed', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const handleStaffVerify = async (rec: PickupRecord) => {
    const code = codeInputs[rec.request_id] || ''
    setBusyId(rec.request_id)
    try {
      await api.staffVerifyPickup(rec.request_id, {
        pickup_code: code,
        handover_notes: noteInputs[rec.request_id] || '',
      })
      showToast(`Handover verified for ${rec.request_id}`, 'success')
      await loadPickups()
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid pickup code', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const readyList = pickups.filter((p) => !p.staff_verified)
  const completedList = pickups.filter((p) => p.staff_verified)

  return (
    <div className="space-y-6">
      <GlassCard>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <PackageCheck className="w-5 h-5 text-[#35C6E8]" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Ready for Pickup Queue ({readyList.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verify unique handover codes to ensure zero mis-deliveries
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {readyList.map((rec) => (
            <div
              key={rec.id}
              className="p-4 rounded-2xl bg-white/5 border border-[#35C6E8]/35 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-base font-extrabold text-[#35C6E8]">
                    {rec.request_id}
                  </span>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {rec.student_name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {rec.hostel_block} · Room {rec.room_number} · {rec.clothes_count || '-'} pcs
                  </p>
                </div>
                <StatusBadge
                  status={rec.student_confirmed ? 'Student Confirmed' : 'Ready for Pickup'}
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-900/5 dark:bg-[#071525]/45 border border-slate-300/30 dark:border-white/10 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                    Pickup Verification Code
                  </span>
                  <span className="font-mono text-lg font-extrabold text-[#173B5E] dark:text-[#35C6E8] tracking-wider">
                    {rec.pickup_code}
                  </span>
                </div>
                <div className="text-right text-xs text-slate-700 dark:text-slate-300">
                  <span className="block text-slate-500 dark:text-slate-400">Window</span>
                  <span>{rec.pickup_schedule}</span>
                </div>
              </div>

              {user?.role === 'student' ? (
                <button
                  onClick={() => handleStudentConfirm(rec.request_id)}
                  disabled={busyId === rec.request_id || rec.student_confirmed}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {rec.student_confirmed
                    ? 'Receipt Confirmed'
                    : busyId === rec.request_id
                    ? 'Confirming...'
                    : 'Confirm Collection'}
                </button>
              ) : (
                <div className="space-y-2 pt-1">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={codeInputs[rec.request_id] || ''}
                        onChange={(e) =>
                          setCodeInputs((p) => ({ ...p, [rec.request_id]: e.target.value }))
                        }
                        placeholder={`Enter ${rec.pickup_code}`}
                        className="glass-input w-full rounded-xl pl-8 pr-3 py-2 text-xs font-mono"
                      />
                    </div>
                    <button
                      onClick={() => handleStaffVerify(rec)}
                      disabled={busyId === rec.request_id}
                      className="px-4 py-2 rounded-xl bg-[#35C98B] text-[#071525] text-xs font-extrabold flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Verify Handover
                    </button>
                  </div>
                  <input
                    value={noteInputs[rec.request_id] || ''}
                    onChange={(e) =>
                      setNoteInputs((p) => ({ ...p, [rec.request_id]: e.target.value }))
                    }
                    placeholder="Optional handover notes (e.g. counter rack B)"
                    className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {readyList.length === 0 && (
          <p className="text-center py-8 text-xs text-slate-400">
            No pending pickups at the moment.
          </p>
        )}
      </GlassCard>

      {/* Handover Timestamp History */}
      <GlassCard>
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
          Completed Handover Log ({completedList.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3">Request ID</th>
                <th className="py-2.5 pr-3">Student</th>
                <th className="py-2.5 pr-3">Pickup Code</th>
                <th className="py-2.5 pr-3">Verified By</th>
                <th className="py-2.5 pr-3">Collected Timestamp</th>
                <th className="py-2.5">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {completedList.map((rec) => (
                <tr key={rec.id} className="hover:bg-white/5">
                  <td className="py-3 pr-3 font-mono font-bold text-[#35C6E8]">
                    {rec.request_id}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">
                    {rec.student_name} ({rec.hostel_block})
                  </td>
                  <td className="py-3 pr-3 font-mono">{rec.pickup_code}</td>
                  <td className="py-3 pr-3">{rec.verified_by || 'Student Self-Confirm'}</td>
                  <td className="py-3 pr-3 font-mono text-slate-500 dark:text-slate-300">
                    {rec.collected_at
                      ? rec.collected_at.replace('T', ' ').replace('Z', '')
                      : 'Confirmed'}
                  </td>
                  <td className="py-3 text-slate-500 dark:text-slate-400">
                    {rec.handover_notes || 'Clean handover'}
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
