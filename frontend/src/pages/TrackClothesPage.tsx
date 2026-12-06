import { useEffect, useState } from 'react'
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Wrench,
} from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { Modal } from '../components/common/Modal'
import { QRLabelPreview } from '../components/common/QRLabelPreview'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import { useAuth } from '../context/AuthContext'
import { LAUNDRY_STAGES, type LaundryRequest } from '../types'

interface TrackClothesPageProps {
  requests: LaundryRequest[]
  selectedRequestId: string | null
  onSelectRequest: (id: string) => void
  onRefresh: () => void
}

export function TrackClothesPage({
  requests,
  selectedRequestId,
  onSelectRequest,
  onRefresh,
}: TrackClothesPageProps) {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [lookupId, setLookupId] = useState('')
  const [activeReq, setActiveReq] = useState<LaundryRequest | null>(null)
  const [issueModal, setIssueModal] = useState<'missing' | 'damaged' | null>(null)
  const [issueDesc, setIssueDesc] = useState('')
  const [issueCount, setIssueCount] = useState(1)
  const [issueItemId, setIssueItemId] = useState<string>('')
  const [staffStage, setStaffStage] = useState<string>(LAUNDRY_STAGES[0])
  const [staffNote, setStaffNote] = useState('')
  const [staffDelayed, setStaffDelayed] = useState(false)
  const [staffDelayReason, setStaffDelayReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const found =
      requests.find((r) => r.id === selectedRequestId) || requests[0] || null
    setActiveReq(found)
    if (found) {
      setStaffStage(found.current_stage)
      setStaffDelayed(found.is_delayed)
      setStaffDelayReason(found.delay_reason)
    }
  }, [selectedRequestId, requests])

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lookupId.trim()) return
    try {
      const res = await api.getRequest(lookupId.trim())
      setActiveReq(res)
      onSelectRequest(res.id)
      showToast(`Loaded tracking profile for ${res.id}`, 'info')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Request not found', 'error')
    }
  }

  const handleFlagIssue = async () => {
    if (!activeReq || !issueModal) return
    setBusy(true)
    try {
      const res = await api.flagRequestIssue(activeReq.id, {
        issue_type: issueModal,
        item_id: issueItemId || undefined,
        description: issueDesc,
        affected_count: issueCount,
      })
      setActiveReq(res.request)
      setIssueModal(null)
      setIssueDesc('')
      onRefresh()
      showToast(
        `Reported ${issueModal} item(s). Dispute ticket ${res.complaint_id} opened.`,
        'success'
      )
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to flag issue', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleStaffAdvance = async () => {
    if (!activeReq) return
    setBusy(true)
    try {
      const updated = await api.updateRequestStage(activeReq.id, {
        stage: staffStage,
        note: staffNote,
        is_delayed: staffDelayed,
        delay_reason: staffDelayReason,
      })
      setActiveReq(updated)
      setStaffNote('')
      onRefresh()
      showToast(`Updated ${updated.id} to ${updated.current_stage}`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Stage update failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Selector & Search */}
      <GlassCard className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#80D8EF]">
            Select Order:
          </label>
          <select
            value={activeReq?.id || ''}
            onChange={(e) => onSelectRequest(e.target.value)}
            className="glass-input rounded-xl px-3.5 py-2 text-sm min-w-[240px]"
          >
            {requests.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} — {r.student_name.split(' ')[0]} ({r.current_stage})
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleLookup} className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="Enter Request ID (e.g. LX-2026-1001)"
              className="glass-input rounded-xl pl-9 pr-3 py-2 text-xs w-64"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
          >
            Locate
          </button>
        </form>
      </GlassCard>

      {activeReq ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left 8 cols: Summary, Delayed Alert, 8-Stage Timeline, Processing History */}
          <div className="xl:col-span-8 space-y-6">
            {activeReq.is_delayed && (
              <div className="glass-panel rounded-2xl p-4 border border-[#F2B84B]/50 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#F2B84B] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-800 dark:text-[#F2B84B]">
                    Delayed Laundry Notice
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-200 mt-0.5">
                    {activeReq.delay_reason ||
                      'High weekend load extended processing turnaround. Updated SLA applied.'}
                  </p>
                </div>
              </div>
            )}

            <GlassCard>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-mono text-2xl font-extrabold text-[#35C6E8]">
                      {activeReq.id}
                    </h2>
                    <StatusBadge
                      status={activeReq.current_stage}
                      delayed={activeReq.is_delayed}
                      size="md"
                    />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
                    {activeReq.student_name} · Reg{' '}
                    <span className="font-mono">{activeReq.student_id}</span> ·{' '}
                    {activeReq.hostel_block} ({activeReq.room_number})
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Batch ID
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {activeReq.batch_id || 'Pending Batch'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Garments
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {activeReq.verified_count ?? activeReq.clothes_count} /{' '}
                      {activeReq.clothes_count} pcs
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Est. Turnaround
                    </span>
                    <span className="font-bold text-[#35C6E8]">
                      {activeReq.estimated_turnaround}
                    </span>
                  </div>
                </div>
              </div>

              {/* 8-Stage Vertical / Horizontal Progress Timeline */}
              <div className="mt-6 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                  8-Stage Live Processing Timeline
                </h3>

                <div className="relative space-y-3">
                  {LAUNDRY_STAGES.map((stageName, idx) => {
                    const reached = idx <= activeReq.stage_index
                    const isCurrent = idx === activeReq.stage_index
                    const histEntry = activeReq.status_history.find(
                      (h) => h.stage === stageName
                    )

                    return (
                      <div
                        key={stageName}
                        className={`rounded-xl p-3.5 border flex items-start gap-3.5 transition ${
                          isCurrent
                            ? 'bg-[#35C6E8]/18 border-[#35C6E8]/60 shadow-[0_0_20px_rgba(53,198,232,0.16)]'
                            : reached
                            ? 'bg-[#35C98B]/10 border-[#35C98B]/35'
                            : 'bg-white/5 border-white/10 opacity-55'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-extrabold ${
                            isCurrent
                              ? 'bg-[#35C6E8] text-[#071525]'
                              : reached
                              ? 'bg-[#35C98B] text-[#071525]'
                              : 'bg-white/15 text-slate-400'
                          }`}
                        >
                          {reached && !isCurrent ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            idx + 1
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">
                              {stageName}
                            </p>
                            {histEntry ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-600 dark:text-[#80D8EF]">
                                <Clock className="w-3 h-3" />
                                {histEntry.created_at.replace('T', ' ').replace('Z', ' UTC')}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                Pending stage
                              </span>
                            )}
                          </div>
                          {histEntry && (
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                              {histEntry.note} ·{' '}
                              <span className="text-[#35C6E8] font-semibold">
                                {histEntry.updated_by}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </GlassCard>

            {/* Quick Staff Stage Controls */}
            {user && (user.role === 'staff' || user.role === 'admin') && (
              <GlassCard className="border-[#35C6E8]/35 space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Staff Stage Update Controls
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Target Stage
                    </label>
                    <select
                      value={staffStage}
                      onChange={(e) => setStaffStage(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      {LAUNDRY_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Transition Note
                    </label>
                    <input
                      value={staffNote}
                      onChange={(e) => setStaffNote(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                      placeholder="e.g. Folded & placed on shelf B"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={staffDelayed}
                      onChange={(e) => setStaffDelayed(e.target.checked)}
                      className="rounded accent-[#F2B84B]"
                    />
                    Flag Request as Delayed
                  </label>
                  {staffDelayed && (
                    <input
                      value={staffDelayReason}
                      onChange={(e) => setStaffDelayReason(e.target.value)}
                      placeholder="Delay explanation..."
                      className="glass-input flex-1 min-w-[200px] rounded-xl px-3 py-1.5 text-xs"
                    />
                  )}
                  <button
                    onClick={handleStaffAdvance}
                    disabled={busy}
                    className="px-4 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
                  >
                    {busy ? 'Updating...' : 'Apply Stage Update'}
                  </button>
                </div>
              </GlassCard>
            )}
          </div>

          {/* Right 4 cols: Mock QR Label, Issue Reporting, Tagged Items */}
          <div className="xl:col-span-4 space-y-6">
            <QRLabelPreview
              title="TRACKER QR & PICKUP SLIP"
              code={activeReq.pickup_code}
              requestId={activeReq.id}
              studentName={activeReq.student_name}
              metaLine={`${activeReq.hostel_block} · ${activeReq.room_number} · Batch ${
                activeReq.batch_id || 'TBD'
              }`}
              badge={activeReq.current_stage}
              payloadData={{ qr_token: activeReq.qr_token }}
            />

            <GlassCard className="space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Item Accountability Actions
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Spot a missing or damaged garment? Report it directly to create an
                audited dispute ticket.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => {
                    setIssueItemId(activeReq.items[0]?.id || '')
                    setIssueModal('missing')
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#F2B84B]/18 border border-[#F2B84B]/45 text-amber-800 dark:text-[#F2B84B] text-xs font-bold hover:bg-[#F2B84B]/28 transition"
                >
                  <AlertOctagon className="w-4 h-4" />
                  Report Missing
                </button>
                <button
                  onClick={() => {
                    setIssueItemId(activeReq.items[0]?.id || '')
                    setIssueModal('damaged')
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#EF6461]/18 border border-[#EF6461]/45 text-rose-700 dark:text-[#EF6461] text-xs font-bold hover:bg-[#EF6461]/28 transition"
                >
                  <Wrench className="w-4 h-4" />
                  Report Damaged
                </button>
              </div>
            </GlassCard>

            <GlassCard className="space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Tagged Garment Breakdown ({activeReq.items.length})
              </h3>
              <div className="space-y-2.5">
                {activeReq.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#35C6E8]">
                        {item.tag_code}
                      </span>
                      <StatusBadge status={item.verification_status} />
                    </div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {item.item_name} ({item.verified_quantity}/{item.quantity} verified)
                    </p>
                    {item.condition_notes && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.condition_notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      ) : (
        <GlassCard className="py-12 text-center text-sm text-slate-400">
          No requests available to track.
        </GlassCard>
      )}

      {/* Report Missing / Damaged Modal */}
      <Modal
        open={Boolean(issueModal)}
        title={
          issueModal === 'missing'
            ? `Report Missing Item · ${activeReq?.id || ''}`
            : `Report Damaged Item · ${activeReq?.id || ''}`
        }
        subtitle="Automatically flags the order and creates a Dispute Center ticket"
        onClose={() => setIssueModal(null)}
      >
        <div className="space-y-4">
          {activeReq && activeReq.items.length > 0 && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Affected Garment Tag
              </label>
              <select
                value={issueItemId}
                onChange={(e) => setIssueItemId(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {activeReq.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.tag_code} — {item.item_name} ({item.quantity} pcs)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Affected Item Count
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={issueCount}
              onChange={(e) => setIssueCount(Number(e.target.value))}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Description *
            </label>
            <textarea
              rows={3}
              required
              value={issueDesc}
              onChange={(e) => setIssueDesc(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              placeholder="Describe missing item color/brand or visible damage..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => setIssueModal(null)}
              className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              onClick={handleFlagIssue}
              disabled={busy || issueDesc.trim().length < 3}
              className="px-4 py-2 rounded-xl bg-[#EF6461] text-white text-xs font-extrabold disabled:opacity-50"
            >
              {busy ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
