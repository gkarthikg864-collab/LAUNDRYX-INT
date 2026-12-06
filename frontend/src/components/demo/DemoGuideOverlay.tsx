import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'
import { api } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { DEMO_WORKFLOW_STEPS, useDemo } from '../../context/DemoContext'
import type { PageKey, UserRole } from '../../types'
import { useToast } from '../common/Toast'

interface DemoGuideOverlayProps {
  onNavigate: (page: PageKey) => void
  onSelectRequest?: (id: string) => void
  onDataChanged: () => void
}

const ROLE_CREDENTIALS: Record<UserRole, { email: string; password: string }> = {
  student: { email: 'aarav.student@lpu.demo', password: 'Student@123' },
  staff: { email: 'rajesh.staff@lpu.demo', password: 'Staff@123' },
  admin: { email: 'admin@lpu.demo', password: 'Admin@123' },
}

export function DemoGuideOverlay({
  onNavigate,
  onSelectRequest,
  onDataChanged,
}: DemoGuideOverlayProps) {
  const { user, login } = useAuth()
  const {
    demoActive,
    currentStepIndex,
    demoRequestId,
    demoBatchId,
    demoComplaintId,
    stopDemo,
    setStepIndex,
    setDemoRequestId,
    setDemoBatchId,
    setDemoComplaintId,
  } = useDemo()
  const { showToast } = useToast()
  const [busy, setBusy] = useState(false)

  if (!demoActive || !user) return null

  const step = DEMO_WORKFLOW_STEPS[currentStepIndex]

  const ensureRole = async (targetRole: UserRole) => {
    if (user.role === targetRole) return
    const creds = ROLE_CREDENTIALS[targetRole]
    await login(creds.email, creds.password)
    showToast(`Demo switched role to ${targetRole.toUpperCase()}`, 'info')
  }

  const goToStep = async (nextIdx: number) => {
    const bounded = Math.max(0, Math.min(DEMO_WORKFLOW_STEPS.length - 1, nextIdx))
    const target = DEMO_WORKFLOW_STEPS[bounded]
    setStepIndex(bounded)
    setBusy(true)
    try {
      await ensureRole(target.actorRole)
      onNavigate(target.targetPage)
    } finally {
      setBusy(false)
    }
  }

  const runCurrentStepAction = async () => {
    setBusy(true)
    try {
      await ensureRole(step.actorRole)

      if (step.step === 1) {
        const created = await api.createRequest({
          student_name: 'Aarav Sharma (Demo Student)',
          student_id: '12214501',
          hostel_block: 'BH-2',
          room_number: 'B-408',
          contact_number: '+91 98765 11001',
          laundry_category: 'Regular Wash & Fold',
          clothes_count: 8,
          special_instructions: 'Guided Faculty Demo Request — separate whites',
          collection_date: new Date().toISOString().slice(0, 10),
          preferred_slot: '08:00 AM - 10:00 AM',
          slot_id: 'SLOT-TUE-AM',
          items: [
            { item_name: 'Demo Polo Shirts', clothing_category: 'Tops & Shirts', quantity: 5 },
            { item_name: 'Demo Denim Jeans', clothing_category: 'Bottoms & Denim', quantity: 3 },
          ],
        })
        setDemoRequestId(created.id)
        onSelectRequest?.(created.id)
        showToast(`Step 1 Done: Generated ${created.id} (Simulated Demo)`, 'success')
      } else if (step.step === 2) {
        onNavigate('my-laundry')
        showToast(
          `Step 2 Done: Request ${demoRequestId || 'LX-2026-1001'} QR tags active`,
          'info'
        )
      } else if (step.step === 3) {
        onNavigate('batches')
        showToast('Step 3 Done: Staff viewing incoming request queue', 'info')
      } else if (step.step === 4) {
        const targetReq = demoRequestId || 'LX-2026-1005'
        const batch = await api.createBatch({
          batch_name: 'Faculty Demo Express Batch',
          hostel_block: 'BH-2',
          machine_no: 'WM-06',
          assigned_staff_id: 'STF-001',
          capacity_limit: 80,
          estimated_completion: 'Today 06:00 PM',
          request_ids: [targetReq],
        })
        await api.assignToBatch(batch.id, [targetReq])
        setDemoBatchId(batch.id)
        setDemoRequestId(targetReq)
        showToast(`Step 4 Done: Created ${batch.id} & assigned ${targetReq}`, 'success')
      } else if (step.step === 5) {
        const reqId = demoRequestId || 'LX-2026-1005'
        const req = await api.getRequest(reqId)
        for (const item of req.items) {
          await api.verifyItem(item.id, {
            verified_quantity: item.quantity,
            verification_status: 'Verified',
            condition_notes: 'Verified during Faculty Demo inspection',
          })
        }
        await api.updateRequestStage(reqId, {
          stage: 'Tagging and Verification',
          note: 'All garment tags scanned & matched count',
          verified_count: req.clothes_count,
        })
        showToast(`Step 5 Done: Verified ${req.items.length} garment tags`, 'success')
      } else if (step.step === 6) {
        const reqId = demoRequestId || 'LX-2026-1005'
        await api.updateRequestStage(reqId, {
          stage: 'Washing',
          note: 'Washing cycle running in WM-06',
        })
        await api.updateRequestStage(reqId, {
          stage: 'Drying',
          note: 'Moved to tumble dryer cycle',
        })
        showToast(`Step 6 Done: ${reqId} progressed through Washing & Drying`, 'success')
      } else if (step.step === 7) {
        const reqId = demoRequestId || 'LX-2026-1005'
        onSelectRequest?.(reqId)
        onNavigate('track-clothes')
        showToast(`Step 7 Done: Tracking timeline opened for ${reqId}`, 'info')
      } else if (step.step === 8) {
        const reqId = demoRequestId || 'LX-2026-1005'
        const fd = new FormData()
        fd.append('request_id', reqId)
        fd.append('category', 'Missing clothes')
        fd.append(
          'description',
          'Faculty Demo check: 1 navy polo shirt flagged missing at drying unload.'
        )
        fd.append('affected_item_count', '1')
        const cmp = await api.createComplaint(fd)
        setDemoComplaintId(cmp.id)
        showToast(`Step 8 Done: Logged dispute ${cmp.id}`, 'success')
      } else if (step.step === 9) {
        if (demoComplaintId) {
          await api.updateComplaint(demoComplaintId, {
            status: 'Resolved',
            investigation_notes: 'Checked dryer drum WM-06 and located tagged navy polo.',
            resolution_details: 'Returned missing polo shirt to student pack before folding.',
            note: 'Resolved via QR tag verification',
          })
          showToast(`Step 9 Done: Resolved dispute ${demoComplaintId}`, 'success')
        } else {
          showToast('Step 9: Open Dispute Center to resolve an active ticket', 'info')
        }
      } else if (step.step === 10) {
        const reqId = demoRequestId || 'LX-2026-1005'
        await api.updateRequestStage(reqId, {
          stage: 'Ready for Pickup',
          note: 'Quality verified & packed for handover',
        })
        showToast(`Step 10 Done: ${reqId} marked Ready for Pickup`, 'success')
      } else if (step.step === 11) {
        const reqId = demoRequestId || 'LX-2026-1005'
        await api.studentConfirmPickup(reqId)
        showToast(`Step 11 Done: Pickup confirmed for ${reqId}`, 'success')
      } else if (step.step === 12) {
        onNavigate('analytics')
        showToast('Step 12 Done: Analytics dashboard refreshed from SQLite', 'success')
      }

      onDataChanged()
      if (currentStepIndex < DEMO_WORKFLOW_STEPS.length - 1) {
        const nextIdx = currentStepIndex + 1
        setStepIndex(nextIdx)
        const nextStep = DEMO_WORKFLOW_STEPS[nextIdx]
        await ensureRole(nextStep.actorRole)
        onNavigate(nextStep.targetPage)
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Demo step failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleResetDemo = async () => {
    setBusy(true)
    try {
      await api.resetDemo()
      setDemoRequestId(null)
      setDemoBatchId(null)
      setDemoComplaintId(null)
      setStepIndex(0)
      await ensureRole('student')
      onNavigate('dashboard')
      onDataChanged()
      showToast('Demo data reset to clean academic baseline', 'info')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reset failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 lg:left-72 z-40 pointer-events-none">
      <div className="max-w-4xl mx-auto pointer-events-auto glass-panel rounded-2xl p-4 border border-[#35C6E8]/45 shadow-[0_12px_40px_rgba(7,21,37,0.75)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#35C6E8] text-[#071525]">
              <Sparkles className="w-3 h-3" />
              GUIDED DEMONSTRATION MODE (SIMULATED)
            </span>
            <span className="text-xs font-mono text-[#80D8EF]">
              Step {step.step} / {DEMO_WORKFLOW_STEPS.length}
            </span>
            {demoRequestId && (
              <span className="hidden sm:inline text-xs font-mono px-2 py-0.5 rounded bg-slate-900/10 dark:bg-white/10 text-slate-900 dark:text-white">
                Active ID: {demoRequestId}
              </span>
            )}
            {demoBatchId && (
              <span className="hidden md:inline text-xs font-mono px-2 py-0.5 rounded bg-slate-900/10 dark:bg-white/10 text-[#173B5E] dark:text-sky-200">
                Batch: {demoBatchId}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetDemo}
              disabled={busy}
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-900/10 dark:bg-white/10 hover:bg-white/20 text-slate-800 dark:text-slate-200 transition"
              title="Restore initial demonstration records"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Demo
            </button>
            <button
              onClick={stopDemo}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              title="Close Guided Demo Mode"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {step.step}. {step.title}
              </h4>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#35C6E8]/20 text-[#35C6E8] border border-[#35C6E8]/30">
                Role: {step.actorRole}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {step.instruction}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => goToStep(currentStepIndex - 1)}
              disabled={busy || currentStepIndex === 0}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-slate-800 dark:text-white transition"
              title="Previous Step"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              onClick={runCurrentStepAction}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#35C6E8] hover:bg-[#80D8EF] text-[#071525] text-xs font-extrabold transition disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5" />
              {busy ? 'Running...' : 'Run Step & Advance'}
            </button>
            <button
              onClick={() => goToStep(currentStepIndex + 1)}
              disabled={busy || currentStepIndex === DEMO_WORKFLOW_STEPS.length - 1}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-slate-800 dark:text-white transition"
              title="Next Step"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
