import { useState } from 'react'
import { Edit3, PlusCircle, QrCode, Radar, Trash2 } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { Modal } from '../components/common/Modal'
import { QRLabelPreview } from '../components/common/QRLabelPreview'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import type { LaundryRequest, PageKey } from '../types'

interface MyLaundryPageProps {
  requests: LaundryRequest[]
  onNavigate: (page: PageKey) => void
  onSelectRequest: (id: string) => void
  onRefresh: () => void
}

export function MyLaundryPage({
  requests,
  onNavigate,
  onSelectRequest,
  onRefresh,
}: MyLaundryPageProps) {
  const { showToast } = useToast()
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'READY' | 'COMPLETED'>('ALL')
  const [qrModalReq, setQrModalReq] = useState<LaundryRequest | null>(null)
  const [editReq, setEditReq] = useState<LaundryRequest | null>(null)
  const [editNotes, setEditNotes] = useState('')
  const [editCount, setEditCount] = useState(1)
  const [busy, setBusy] = useState(false)

  const filtered = requests.filter((r) => {
    if (filter === 'ACTIVE') return r.current_stage !== 'Successfully Collected'
    if (filter === 'READY') return r.current_stage === 'Ready for Pickup'
    if (filter === 'COMPLETED') return r.current_stage === 'Successfully Collected'
    return true
  })

  const openEdit = (req: LaundryRequest) => {
    setEditReq(req)
    setEditNotes(req.special_instructions)
    setEditCount(req.clothes_count)
  }

  const handleSaveEdit = async () => {
    if (!editReq) return
    setBusy(true)
    try {
      await api.updateRequest(editReq.id, {
        special_instructions: editNotes,
        clothes_count: editCount,
      })
      showToast(`Updated ${editReq.id}`, 'success')
      setEditReq(null)
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleCancel = async (req: LaundryRequest) => {
    setBusy(true)
    try {
      await api.deleteRequest(req.id)
      showToast(`Cancelled request ${req.id}`, 'info')
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cancel failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'ACTIVE', 'READY', 'COMPLETED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                filter === tab
                  ? 'bg-[#35C6E8] text-[#071525] border-[#35C6E8]'
                  : 'glass-card text-slate-700 dark:text-slate-200'
              }`}
            >
              {tab === 'ALL'
                ? 'All Requests'
                : tab === 'ACTIVE'
                ? 'Active Orders'
                : tab === 'READY'
                ? 'Ready for Pickup'
                : 'Completed'}
            </button>
          ))}
        </div>

        <button
          onClick={() => onNavigate('new-request')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-xs"
        >
          <PlusCircle className="w-4 h-4" />
          New Laundry Request
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((req) => {
          const canEdit =
            req.current_stage === 'Request Submitted' ||
            req.current_stage === 'Clothes Collected'
          const canDelete = req.current_stage === 'Request Submitted'

          return (
            <GlassCard key={req.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-[#35C6E8]">
                      {req.id}
                    </span>
                    {req.batch_id && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900/10 dark:bg-white/10 text-[#102A43] dark:text-sky-200">
                        {req.batch_id}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {req.laundry_category} · {req.clothes_count} garments ·{' '}
                    {req.hostel_block} ({req.room_number})
                  </p>
                </div>
                <StatusBadge status={req.current_stage} delayed={req.is_delayed} />
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs p-3 rounded-xl bg-white/5 border border-white/10">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">
                    Collection
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {req.collection_date}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">
                    Turnaround
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {req.estimated_turnaround}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">
                    Pickup Code
                  </span>
                  <span className="font-mono font-bold text-[#35C6E8]">
                    {req.pickup_code}
                  </span>
                </div>
              </div>

              {req.special_instructions && (
                <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                  Note: "{req.special_instructions}"
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      onSelectRequest(req.id)
                      onNavigate('track-clothes')
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#35C6E8]/18 text-[#35C6E8] hover:bg-[#35C6E8]/30 text-xs font-bold transition"
                  >
                    <Radar className="w-3.5 h-3.5" />
                    Track Progress
                  </button>
                  <button
                    onClick={() => setQrModalReq(req)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-800 dark:text-white text-xs font-semibold transition"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#35C6E8]" />
                    QR Tag
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {canEdit && (
                    <button
                      onClick={() => openEdit(req)}
                      className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-700 dark:text-slate-200"
                      title="Edit Request"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => handleCancel(req)}
                      disabled={busy}
                      className="p-2 rounded-lg bg-[#EF6461]/15 hover:bg-[#EF6461]/25 text-[#EF6461]"
                      title="Cancel Pending Request"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </GlassCard>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <GlassCard className="text-center py-12">
          <p className="text-sm text-slate-500 dark:text-slate-300">
            No requests match this filter.
          </p>
        </GlassCard>
      )}

      {/* QR Tag Modal */}
      <Modal
        open={Boolean(qrModalReq)}
        title={`Garment & Pickup Slip · ${qrModalReq?.id || ''}`}
        subtitle="Demo QR identification preview for hostel laundry bag tagging"
        onClose={() => setQrModalReq(null)}
      >
        {qrModalReq && (
          <div className="space-y-4">
            <QRLabelPreview
              title="LAUNDRYX BAG MASTER QR"
              code={qrModalReq.pickup_code}
              requestId={qrModalReq.id}
              studentName={qrModalReq.student_name}
              metaLine={`${qrModalReq.hostel_block} · Room ${qrModalReq.room_number} · ${qrModalReq.clothes_count} garments`}
              badge={qrModalReq.current_stage}
              payloadData={{ batch_id: qrModalReq.batch_id }}
            />
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#80D8EF]">
                Tagged Items ({qrModalReq.items.length})
              </p>
              {qrModalReq.items.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-[#35C6E8]">
                      {item.tag_code}
                    </span>{' '}
                    — {item.item_name} ({item.quantity} pcs)
                  </div>
                  <StatusBadge status={item.verification_status} />
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Request Modal */}
      <Modal
        open={Boolean(editReq)}
        title={`Edit Request · ${editReq?.id || ''}`}
        onClose={() => setEditReq(null)}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Number of Clothes
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={editCount}
              onChange={(e) => setEditCount(Number(e.target.value))}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Special Instructions
            </label>
            <textarea
              rows={3}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setEditReq(null)}
              className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveEdit}
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
            >
              {busy ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
