import React, { createContext, useContext, useState } from 'react'
import type { PageKey, UserRole } from '../types'

export interface DemoStepSpec {
  step: number
  title: string
  actorRole: UserRole
  targetPage: PageKey
  instruction: string
  actionHint: string
}

export const DEMO_WORKFLOW_STEPS: DemoStepSpec[] = [
  {
    step: 1,
    title: 'Student Submits Laundry Request',
    actorRole: 'student',
    targetPage: 'new-request',
    instruction:
      'As Aarav Sharma (Student), fill or submit the pre-configured laundry request form to solve uncertain collection timing.',
    actionHint: 'Click "Run Step Action" or submit the New Laundry Request form.',
  },
  {
    step: 2,
    title: 'Unique Request ID & QR Tags Generated',
    actorRole: 'student',
    targetPage: 'my-laundry',
    instruction:
      'Inspect the newly generated Request ID (LX-2026-xxxx), pickup code, and garment item tags persisted in SQLite.',
    actionHint: 'View your active request card and generated QR garment tags.',
  },
  {
    step: 3,
    title: 'Staff Receives Incoming Request',
    actorRole: 'staff',
    targetPage: 'batches',
    instruction:
      'Switch to Laundry Staff (Rajesh Kumar) to view incoming student requests queued for machine assignment.',
    actionHint: 'Inspect Unassigned Incoming Requests at the top of Laundry Batches.',
  },
  {
    step: 4,
    title: 'Staff Creates Batch & Assigns Request',
    actorRole: 'staff',
    targetPage: 'batches',
    instruction:
      'Create a washing batch (e.g., WM-06) and assign the student request so clothes are grouped cleanly by block.',
    actionHint: 'Click "Run Step Action" to create a live batch and assign the demo request.',
  },
  {
    step: 5,
    title: 'Clothes Tagged & Item Count Verified',
    actorRole: 'staff',
    targetPage: 'tag-verification',
    instruction:
      'Verify physical garment quantities against QR tag labels to prevent lost or mixed-up clothes.',
    actionHint: 'Verify item counts or trigger auto-verification for the demo request.',
  },
  {
    step: 6,
    title: 'Laundry Status Updated (Washing -> Drying)',
    actorRole: 'staff',
    targetPage: 'batches',
    instruction:
      'Advance the batch through Tagging -> Washing -> Drying -> Quality Inspection with timestamped audit logs.',
    actionHint: 'Advance the batch stage to Quality Inspection.',
  },
  {
    step: 7,
    title: 'Student Tracks 8-Stage Progress',
    actorRole: 'student',
    targetPage: 'track-clothes',
    instruction:
      'Switch back to Student view to inspect the live 8-stage progress timeline with timestamps and QR label preview.',
    actionHint: 'Review the visual timeline and timestamp log for your tracked order.',
  },
  {
    step: 8,
    title: 'Student Submits Missing-Clothes Complaint',
    actorRole: 'student',
    targetPage: 'report-issue',
    instruction:
      'Demonstrate accountability: report 1 missing item on the active request with structured category tracking.',
    actionHint: 'Submit a Missing clothes complaint or run the guided step action.',
  },
  {
    step: 9,
    title: 'Staff Investigates & Resolves Dispute',
    actorRole: 'staff',
    targetPage: 'dispute-center',
    instruction:
      'Staff reviews the open dispute, adds investigation notes, resolves the issue, and logs it in Resolution History.',
    actionHint: 'Add investigation notes and mark the complaint Resolved.',
  },
  {
    step: 10,
    title: 'Laundry Marked Ready for Pickup',
    actorRole: 'staff',
    targetPage: 'batches',
    instruction:
      'Advance the request/batch to "Ready for Pickup", generating a verified pickup handover slip.',
    actionHint: 'Set status to Ready for Pickup.',
  },
  {
    step: 11,
    title: 'Student & Staff Confirm Pickup',
    actorRole: 'student',
    targetPage: 'pickup-delivery',
    instruction:
      'Confirm receipt using the unique Pickup Verification Code so handover is permanently timestamped.',
    actionHint: 'Click "Confirm Collection" on the Ready-for-Pickup slip.',
  },
  {
    step: 12,
    title: 'Dashboard Analytics & CSV Update',
    actorRole: 'admin',
    targetPage: 'analytics',
    instruction:
      'Inspect live Recharts visualizations and export CSV data reflecting the completed end-to-end cycle.',
    actionHint: 'Review updated KPIs, turnaround charts, and CSV export.',
  },
]

interface DemoContextValue {
  demoActive: boolean
  currentStepIndex: number
  demoRequestId: string | null
  demoBatchId: string | null
  demoComplaintId: string | null
  startDemo: () => void
  stopDemo: () => void
  setStepIndex: (idx: number) => void
  setDemoRequestId: (id: string | null) => void
  setDemoBatchId: (id: string | null) => void
  setDemoComplaintId: (id: string | null) => void
}

const DemoContext = createContext<DemoContextValue | null>(null)

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [demoActive, setDemoActive] = useState(false)
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [demoRequestId, setDemoRequestId] = useState<string | null>(null)
  const [demoBatchId, setDemoBatchId] = useState<string | null>(null)
  const [demoComplaintId, setDemoComplaintId] = useState<string | null>(null)

  const startDemo = () => {
    setDemoActive(true)
    setCurrentStepIndex(0)
  }

  const stopDemo = () => {
    setDemoActive(false)
  }

  return (
    <DemoContext.Provider
      value={{
        demoActive,
        currentStepIndex,
        demoRequestId,
        demoBatchId,
        demoComplaintId,
        startDemo,
        stopDemo,
        setStepIndex: setCurrentStepIndex,
        setDemoRequestId,
        setDemoBatchId,
        setDemoComplaintId,
      }}
    >
      {children}
    </DemoContext.Provider>
  )
}

export function useDemo() {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider')
  return ctx
}
