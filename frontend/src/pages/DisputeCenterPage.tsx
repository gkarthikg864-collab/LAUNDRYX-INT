import { useState } from 'react'
import { MessageSquareWarning, ShieldCheck } from 'lucide-react'
import { api, UPLOAD_BASE } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { Modal } from '../components/common/Modal'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import { useAuth } from '../context/AuthContext'
import type { Complaint, PageKey } from '../types'

interface DisputeCenterPageProps {
  complaints: Complaint[]
  onNavigate: (page: PageKey) => void
  onRefresh: () => void
}

export function DisputeCenterPage({
  complaints,
  onNavigate,
  onRefresh,
}: DisputeCenterPageProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'RESOLVED'>('ALL')
  const [activeCmp, setActiveCmp] = useState<Complaint | null>(null)
  const [nextStatus, setNextStatus] = useState<Complaint['status']>('Under Investigation')
  const [notes, setNotes] = useState('')
  const [resolution, setResolution] = useState('')
  const [busy, setBusy] = useState(false)

  const filtered = complaints.filter((c) => {
    if (statusFilter === 'ACTIVE')
      return c.status !== 'Resolved' && c.status !== 'Closed'
    if (statusFilter === 'RESOLVED')
      return c.status === 'Resolved' || c.status === 'Closed'
    return true
  })

  const openManage = (cmp: Complaint) => {
    setActiveCmp(cmp)
    setNextStatus(cmp.status === 'Open' ? 'Under Investigation' : cmp.status)
    setNotes(cmp.investigation_notes || '')
    setResolution(cmp.resolution_details || '')
  }

  const handleUpdateComplaint = async () => {
    if (!activeCmp) return
    setBusy(true)
    try {
      await api.updateComplaint(activeCmp.id, {
        status: nextStatus,
        investigation_notes: notes,
        resolution_details: resolution,
        note: resolution || notes || `Updated status to ${nextStatus}`,
      })
      showToast(`Complaint ${activeCmp.id} updated to ${nextStatus}`, 'success')
      setActiveCmp(null)
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <GlassCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <MessageSquareWarning className="w-5 h-5 text-[#F2B84B]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Complaint & Dispute Resolution Center ({filtered.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              End-to-end investigation workflow with chronological evidence & resolution logs
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'ACTIVE', 'RESOLVED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                statusFilter === tab
                  ? 'bg-[#35C6E8] text-[#071525] border-[#35C6E8]'
                  : 'bg-white/5 border-white/15 text-slate-700 dark:text-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
          {user?.role !== 'staff' && (
            <button
              onClick={() => onNavigate('report-issue')}
              className="px-3.5 py-1.5 rounded-xl bg-[#F2B84B] text-[#071525] text-xs font-extrabold"
            >
              + Report Issue
            </button>
          )}
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((cmp) => (
          <GlassCard key={cmp.id} className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-[#35C6E8]">
                    {cmp.id}
                  </span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-900/10 dark:bg-white/10 text-[#102A43] dark:text-slate-200">
                    {cmp.request_id}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                  {cmp.category} ({cmp.affected_item_count} item(s))
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {cmp.student_name} · {cmp.hostel_block || ''} {cmp.room_number || ''}
                </p>
              </div>
              <StatusBadge status={cmp.status} />
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed p-3 rounded-xl bg-white/5 border border-white/10">
              {cmp.description}
            </p>

            {cmp.evidence_image_url && (
              <div>
                <p className="text-[11px] font-bold text-[#80D8EF] mb-1">
                  Uploaded Photo Evidence
                </p>
                <img
                  src={`${UPLOAD_BASE}${cmp.evidence_image_url}`}
                  alt="Complaint evidence"
                  className="max-h-36 rounded-xl border border-white/15 object-cover"
                />
              </div>
            )}

            {(cmp.investigation_notes || cmp.resolution_details) && (
              <div className="space-y-1.5 text-xs p-3 rounded-xl bg-[#35C6E8]/10 border border-[#35C6E8]/25">
                {cmp.investigation_notes && (
                  <p className="text-slate-700 dark:text-slate-200">
                    <strong>Investigation:</strong> {cmp.investigation_notes}
                  </p>
                )}
                {cmp.resolution_details && (
                  <p className="text-emerald-800 dark:text-[#35C98B]">
                    <strong>Resolution:</strong> {cmp.resolution_details}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5 pt-2 border-t border-white/10">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Chronological Dispute Trail
              </p>
              {cmp.dispute_history.map((h, i) => (
                <div key={i} className="text-[11px] flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#35C6E8] mt-1.5 shrink-0" />
                  <p className="text-slate-600 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">{h.action}</strong>{' '}
                    ({h.actor}): {h.note}
                  </p>
                </div>
              ))}
            </div>

            {user && (user.role === 'staff' || user.role === 'admin') && (
              <button
                onClick={() => openManage(cmp)}
                className="w-full py-2.5 rounded-xl bg-[#35C6E8]/18 hover:bg-[#35C6E8]/30 border border-[#35C6E8]/40 text-[#35C6E8] text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <ShieldCheck className="w-4 h-4" />
                Investigate / Update Resolution
              </button>
            )}
          </GlassCard>
        ))}
      </div>

      {/* Staff Investigation & Resolution Modal */}
      <Modal
        open={Boolean(activeCmp)}
        title={`Resolve Dispute · ${activeCmp?.id || ''}`}
        subtitle={`Linked Request: ${activeCmp?.request_id || ''}`}
        onClose={() => setActiveCmp(null)}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Complaint Status
            </label>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as Complaint['status'])}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              <option value="Open">Open</option>
              <option value="Under Investigation">Under Investigation</option>
              <option value="Action Taken">Action Taken</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Investigation Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              placeholder="Machine log check, tag scan results, sorting desk review..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Resolution Details
            </label>
            <textarea
              rows={2}
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              placeholder="Item returned, repair completed, or compensation issued..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => setActiveCmp(null)}
              className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdateComplaint}
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
            >
              {busy ? 'Saving...' : 'Commit Dispute Update'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
