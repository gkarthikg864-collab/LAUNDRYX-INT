import { useState } from 'react'
import { AlertTriangle, CalendarClock, Sparkles } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { Modal } from '../components/common/Modal'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import { useAuth } from '../context/AuthContext'
import type { PageKey, ScheduleSlot } from '../types'

interface SchedulePageProps {
  slots: ScheduleSlot[]
  alternatives: ScheduleSlot[]
  onNavigate: (page: PageKey) => void
  onRefresh: () => void
}

export function SchedulePage({
  slots,
  alternatives,
  onNavigate,
  onRefresh,
}: SchedulePageProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [editSlot, setEditSlot] = useState<ScheduleSlot | null>(null)
  const [maxCap, setMaxCap] = useState(10)
  const [turnHours, setTurnHours] = useState(24)
  const [isPeak, setIsPeak] = useState(false)
  const [busy, setBusy] = useState(false)

  const openEdit = (slot: ScheduleSlot) => {
    setEditSlot(slot)
    setMaxCap(slot.max_capacity)
    setTurnHours(slot.estimated_turnaround_hours)
    setIsPeak(slot.is_peak)
  }

  const handleSaveSlot = async () => {
    if (!editSlot) return
    setBusy(true)
    try {
      await api.updateScheduleSlot(editSlot.id, {
        max_capacity: maxCap,
        estimated_turnaround_hours: turnHours,
        is_peak: isPeak,
      })
      showToast(`Updated capacity for ${editSlot.day_of_week}`, 'success')
      setEditSlot(null)
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const fullOrPeakSlots = slots.filter(
    (s) => s.status === 'Full' || s.status === 'Filling Fast'
  )

  return (
    <div className="space-y-6">
      {/* Peak Load Warning & Smart Alternative Banner */}
      {fullOrPeakSlots.length > 0 && (
        <GlassCard className="border-[#F2B84B]/45 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#F2B84B] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-amber-800 dark:text-[#F2B84B]">
                Weekend / Peak Load Advisory ({fullOrPeakSlots.length} high-demand slot(s))
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                High congestion on weekend mornings extends turnaround to 36 hrs.
                Choose recommended off-peak slots for predictable 24-hour delivery.
              </p>
            </div>
          </div>

          {alternatives.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#35C6E8]">
                <Sparkles className="w-3.5 h-3.5" />
                Recommended Low-Load Slots:
              </span>
              {alternatives.map((alt) => (
                <button
                  key={alt.id}
                  onClick={() => onNavigate('new-request')}
                  className="px-3 py-1.5 rounded-xl bg-[#35C6E8]/15 border border-[#35C6E8]/35 text-xs font-bold text-[#35C6E8] hover:bg-[#35C6E8]/25 transition"
                >
                  {alt.day_of_week} · {alt.slot_label} ({alt.remaining_capacity} free)
                </button>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* Weekly Calendar Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {slots.map((slot) => (
          <GlassCard key={slot.id} className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#35C6E8]" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {slot.day_of_week}
                  </h3>
                  {slot.is_peak && (
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#F2B84B]/20 text-[#F2B84B] border border-[#F2B84B]/40">
                      Peak Load
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-[#35C6E8] mt-1">
                  {slot.slot_label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Block: {slot.hostel_block} · Est. Turnaround:{' '}
                  {slot.estimated_turnaround_hours} hrs
                </p>
              </div>
              <StatusBadge status={slot.status} />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600 dark:text-slate-300">
                  Booked Requests: {slot.booked_count} / {slot.max_capacity}
                </span>
                <span className="font-mono font-bold text-[#35C6E8]">
                  {slot.utilization_pct}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    slot.utilization_pct >= 100
                      ? 'bg-[#EF6461]'
                      : slot.utilization_pct >= 75
                      ? 'bg-[#F2B84B]'
                      : 'bg-[#35C98B]'
                  }`}
                  style={{ width: `${Math.min(100, slot.utilization_pct)}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {slot.remaining_capacity} slot(s) remaining
              </span>
              {user && (user.role === 'staff' || user.role === 'admin') ? (
                <button
                  onClick={() => openEdit(slot)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#35C6E8]/20 text-xs font-bold text-slate-800 dark:text-white"
                >
                  Tune Capacity
                </button>
              ) : (
                <button
                  onClick={() => onNavigate('new-request')}
                  className="px-3 py-1.5 rounded-xl bg-[#35C6E8]/20 text-[#35C6E8] text-xs font-bold"
                >
                  Book Slot
                </button>
              )}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Edit Slot Capacity Modal */}
      <Modal
        open={Boolean(editSlot)}
        title={`Configure Slot Capacity · ${editSlot?.day_of_week || ''}`}
        subtitle={editSlot?.slot_label}
        onClose={() => setEditSlot(null)}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Max Batch Capacity (Requests)
            </label>
            <input
              type="number"
              min={2}
              max={50}
              value={maxCap}
              onChange={(e) => setMaxCap(Number(e.target.value))}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Estimated Turnaround (Hours)
            </label>
            <input
              type="number"
              min={6}
              max={96}
              value={turnHours}
              onChange={(e) => setTurnHours(Number(e.target.value))}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={isPeak}
              onChange={(e) => setIsPeak(e.target.checked)}
              className="rounded accent-[#F2B84B]"
            />
            Flag as Peak-Load Window
          </label>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setEditSlot(null)}
              className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveSlot}
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
            >
              {busy ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
