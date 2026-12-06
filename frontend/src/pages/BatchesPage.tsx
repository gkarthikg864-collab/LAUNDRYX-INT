import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  Plus,
  Radar,
  ShieldCheck,
} from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { Modal } from '../components/common/Modal'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import {
  LAUNDRY_STAGES,
  type Complaint,
  type LaundryBatch,
  type LaundryRequest,
  type PageKey,
  type StaffMember,
} from '../types'

interface BatchesPageProps {
  requests: LaundryRequest[]
  batches: LaundryBatch[]
  complaints: Complaint[]
  staff: StaffMember[]
  onSelectRequest: (id: string) => void
  onNavigate: (page: PageKey) => void
  onRefresh: () => void
}

const REQUEST_FILTERS = [
  'All',
  'Pending',
  'Processing',
  'Delayed',
  'Ready',
  'Completed',
  'Disputed',
] as const

export function BatchesPage({
  requests,
  batches,
  complaints,
  staff,
  onSelectRequest,
  onNavigate,
  onRefresh,
}: BatchesPageProps) {
  const { showToast } = useToast()
  const [filter, setFilter] = useState<(typeof REQUEST_FILTERS)[number]>('All')
  const [selectedReqIds, setSelectedReqIds] = useState<string[]>([])
  const [targetBatchId, setTargetBatchId] = useState<string>(batches[0]?.id || '')
  const [createOpen, setCreateOpen] = useState(false)
  const [batchName, setBatchName] = useState('BH-2 Evening Wash Batch')
  const [batchBlock, setBatchBlock] = useState('BH-2')
  const [machineNo, setMachineNo] = useState('WM-05')
  const [staffId, setStaffId] = useState(staff[0]?.staff_id || 'STF-001')
  const [capacityLimit, setCapacityLimit] = useState(80)
  const [estCompletion, setEstCompletion] = useState('Tomorrow 10:00 AM')
  const [busy, setBusy] = useState(false)

  const openComplaintReqIds = new Set(
    complaints
      .filter((c) => c.status !== 'Resolved' && c.status !== 'Closed')
      .map((c) => c.request_id)
  )

  const filteredRequests = requests.filter((r) => {
    if (filter === 'Pending')
      return (
        r.current_stage === 'Request Submitted' ||
        r.current_stage === 'Clothes Collected'
      )
    if (filter === 'Processing')
      return [
        'Tagging and Verification',
        'Washing',
        'Drying',
        'Quality Inspection',
      ].includes(r.current_stage)
    if (filter === 'Delayed') return r.is_delayed
    if (filter === 'Ready') return r.current_stage === 'Ready for Pickup'
    if (filter === 'Completed') return r.current_stage === 'Successfully Collected'
    if (filter === 'Disputed') return openComplaintReqIds.has(r.id)
    return true
  })

  const toggleSelect = (id: string) => {
    setSelectedReqIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleCreateBatch = async () => {
    setBusy(true)
    try {
      const created = await api.createBatch({
        batch_name: batchName,
        hostel_block: batchBlock,
        machine_no: machineNo,
        assigned_staff_id: staffId || null,
        capacity_limit: capacityLimit,
        estimated_completion: estCompletion,
        request_ids: selectedReqIds,
      })
      showToast(`Created batch ${created.id}`, 'success')
      setCreateOpen(false)
      setSelectedReqIds([])
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Batch creation failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleAssignSelected = async () => {
    if (!targetBatchId || selectedReqIds.length === 0) {
      showToast('Select at least one request and a target batch.', 'error')
      return
    }
    setBusy(true)
    try {
      await api.assignToBatch(targetBatchId, selectedReqIds)
      showToast(
        `Assigned ${selectedReqIds.length} request(s) to ${targetBatchId}`,
        'success'
      )
      setSelectedReqIds([])
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Assignment failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleBatchStage = async (
    batchId: string,
    stage: string,
    isDelayed?: boolean
  ) => {
    setBusy(true)
    try {
      await api.updateBatchStage(batchId, {
        stage,
        note: `Batch operator updated stage to ${stage}`,
        is_delayed: isDelayed,
        delay_reason: isDelayed ? 'High batch load delay' : undefined,
      })
      showToast(`Batch ${batchId} updated to ${stage}`, 'success')
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Batch update failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleQuickRequestStage = async (req: LaundryRequest, stage: string) => {
    setBusy(true)
    try {
      await api.updateRequestStage(req.id, {
        stage,
        note: `Staff processed stage update -> ${stage}`,
      })
      showToast(`${req.id} moved to ${stage}`, 'success')
      onRefresh()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Batch Overview Cards */}
      <GlassCard>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-[#35C6E8]" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Active Machine Batches ({batches.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Group incoming student laundry by hostel block & machine cycle
              </p>
            </div>
          </div>

          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-xs"
          >
            <Plus className="w-4 h-4" />
            Create New Batch
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {batches.map((b) => {
            const pct = Math.min(
              100,
              Math.round((b.total_clothes / Math.max(1, b.capacity_limit)) * 100)
            )
            return (
              <div
                key={b.id}
                className="p-4 rounded-2xl bg-white/5 border border-white/15 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#35C6E8]">
                        {b.id}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900/10 dark:bg-white/10 text-[#102A43] dark:text-sky-200">
                        {b.machine_no} · {b.hostel_block}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {b.batch_name}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Operator: {b.assigned_staff_name || 'Unassigned'} · ETA:{' '}
                      {b.estimated_completion}
                    </p>
                  </div>
                  <StatusBadge status={b.stage} delayed={b.is_delayed} />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-500 dark:text-slate-300">
                      Load: {b.total_requests} requests · {b.total_clothes}/{b.capacity_limit}{' '}
                      clothes
                    </span>
                    <span className="font-mono font-bold text-[#35C6E8]">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct > 90 ? 'bg-[#F2B84B]' : 'bg-[#35C6E8]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    value={b.stage}
                    disabled={busy}
                    onChange={(e) => handleBatchStage(b.id, e.target.value)}
                    className="glass-input rounded-xl px-2.5 py-1.5 text-xs flex-1"
                  >
                    {LAUNDRY_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleBatchStage(b.id, 'Ready for Pickup', false)}
                    disabled={busy}
                    className="px-3 py-1.5 rounded-xl bg-[#35C98B]/20 text-[#35C98B] border border-[#35C98B]/35 text-xs font-bold hover:bg-[#35C98B]/30"
                  >
                    Mark Ready
                  </button>
                  <button
                    onClick={() => handleBatchStage(b.id, b.stage, !b.is_delayed)}
                    disabled={busy}
                    className="px-2.5 py-1.5 rounded-xl bg-[#F2B84B]/18 text-[#F2B84B] border border-[#F2B84B]/35 text-xs font-bold"
                    title="Toggle Delay Flag"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </GlassCard>

      {/* Incoming & Active Request Queue with Required Filters */}
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {REQUEST_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  filter === f
                    ? 'bg-[#35C6E8] text-[#071525] border-[#35C6E8]'
                    : 'bg-white/5 border-white/15 text-slate-700 dark:text-slate-200 hover:bg-white/10'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={targetBatchId}
              onChange={(e) => setTargetBatchId(e.target.value)}
              className="glass-input rounded-xl px-3 py-1.5 text-xs"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.id} ({b.machine_no})
                </option>
              ))}
            </select>
            <button
              onClick={handleAssignSelected}
              disabled={busy || selectedReqIds.length === 0}
              className="px-3.5 py-1.5 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold disabled:opacity-45"
            >
              Assign Selected ({selectedReqIds.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-2">Pick</th>
                <th className="py-2.5 pr-3">Request ID</th>
                <th className="py-2.5 pr-3">Student & Room</th>
                <th className="py-2.5 pr-3">Count</th>
                <th className="py-2.5 pr-3">Batch</th>
                <th className="py-2.5 pr-3">Stage</th>
                <th className="py-2.5 text-right">Quick Staff Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredRequests.map((req) => (
                <tr key={req.id} className="hover:bg-white/5">
                  <td className="py-3 pr-2">
                    <input
                      type="checkbox"
                      checked={selectedReqIds.includes(req.id)}
                      onChange={() => toggleSelect(req.id)}
                      className="rounded accent-[#35C6E8]"
                    />
                  </td>
                  <td className="py-3 pr-3 font-mono font-bold text-[#35C6E8]">
                    {req.id}
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {req.student_name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {req.hostel_block} · {req.room_number} · {req.contact_number}
                    </p>
                  </td>
                  <td className="py-3 pr-3 font-bold">
                    {req.verified_count ?? req.clothes_count} / {req.clothes_count}
                  </td>
                  <td className="py-3 pr-3 font-mono text-[#173B5E] dark:text-sky-200">
                    {req.batch_id || 'Unassigned'}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={req.current_stage} delayed={req.is_delayed} />
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {req.current_stage !== 'Ready for Pickup' &&
                        req.current_stage !== 'Successfully Collected' && (
                          <button
                            onClick={() =>
                              handleQuickRequestStage(req, 'Ready for Pickup')
                            }
                            disabled={busy}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#35C98B]/18 text-[#35C98B] font-bold hover:bg-[#35C98B]/30"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Ready
                          </button>
                        )}
                      {req.current_stage === 'Ready for Pickup' && (
                        <button
                          onClick={() => onNavigate('pickup-delivery')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#35C6E8]/20 text-[#35C6E8] font-bold"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          Handover
                        </button>
                      )}
                      <button
                        onClick={() => {
                          onSelectRequest(req.id)
                          onNavigate('track-clothes')
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-800 dark:text-white font-semibold"
                      >
                        <Radar className="w-3 h-3 text-[#35C6E8]" />
                        Inspect
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Create Batch Modal */}
      <Modal
        open={createOpen}
        title="Create New Laundry Batch"
        subtitle="Assign machine, capacity threshold, and selected student requests"
        onClose={() => setCreateOpen(false)}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Batch Name</label>
              <input
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Hostel Block</label>
              <select
                value={batchBlock}
                onChange={(e) => setBatchBlock(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              >
                {['BH-1', 'BH-2', 'BH-3', 'GH-1', 'GH-2', 'All Blocks'].map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Machine ID</label>
              <input
                value={machineNo}
                onChange={(e) => setMachineNo(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Assigned Staff</label>
              <select
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              >
                {staff.map((s) => (
                  <option key={s.staff_id} value={s.staff_id}>
                    {s.name} ({s.employee_code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Clothes Capacity Limit
              </label>
              <input
                type="number"
                min={10}
                max={300}
                value={capacityLimit}
                onChange={(e) => setCapacityLimit(Number(e.target.value))}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Estimated Completion
              </label>
              <input
                value={estCompletion}
                onChange={(e) => setEstCompletion(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateBatch}
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
            >
              {busy ? 'Creating...' : 'Create Batch'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
