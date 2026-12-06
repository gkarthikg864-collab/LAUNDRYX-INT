import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { QRLabelPreview } from '../components/common/QRLabelPreview'
import { useToast } from '../components/common/Toast'
import { useAuth } from '../context/AuthContext'
import type { LaundryRequest, PageKey, ScheduleSlot } from '../types'

interface NewRequestPageProps {
  slots: ScheduleSlot[]
  onCreated: (req: LaundryRequest) => void
  onNavigate: (page: PageKey) => void
}

const CATEGORIES = [
  'Regular Wash & Fold',
  'Whites & Uniforms',
  'Heavy Bedding & Towels',
  'Delicate / Express',
]

const CLOTHING_GROUPS = [
  'Tops & Shirts',
  'Bottoms & Denim',
  'Bedding & Linen',
  'Towels',
  'Uniforms / Formals',
  'Delicates',
]

export function NewRequestPage({
  slots,
  onCreated,
  onNavigate,
}: NewRequestPageProps) {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [studentName, setStudentName] = useState(user?.name || '')
  const [studentId, setStudentId] = useState(user?.registration_no || '12214501')
  const [hostelBlock, setHostelBlock] = useState(user?.hostel_block || 'BH-2')
  const [roomNumber, setRoomNumber] = useState(user?.room_number || 'B-408')
  const [contactNumber, setContactNumber] = useState(user?.phone || '+91 98765 11001')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [clothesCount, setClothesCount] = useState(8)
  const [collectionDate, setCollectionDate] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    slots[0]?.id || 'SLOT-MON-AM'
  )
  const [specialInstructions, setSpecialInstructions] = useState('')
  const [itemLines, setItemLines] = useState([
    { item_name: 'Casual T-Shirts', clothing_category: 'Tops & Shirts', quantity: 5 },
    { item_name: 'Jeans & Track Pants', clothing_category: 'Bottoms & Denim', quantity: 3 },
  ])

  const [slotWarning, setSlotWarning] = useState<string | null>(null)
  const [alternatives, setAlternatives] = useState<ScheduleSlot[]>([])
  const [busy, setBusy] = useState(false)
  const [submittedReq, setSubmittedReq] = useState<LaundryRequest | null>(null)

  useEffect(() => {
    if (!selectedSlotId) return
    api
      .suggestSlots(selectedSlotId)
      .then((res) => {
        setSlotWarning(res.warning)
        setAlternatives(res.alternatives)
      })
      .catch(() => {})
  }, [selectedSlotId])

  const selectedSlot = slots.find((s) => s.id === selectedSlotId)

  const addItemLine = () => {
    setItemLines((prev) => [
      ...prev,
      { item_name: 'Cotton Towels', clothing_category: 'Towels', quantity: 2 },
    ])
  }

  const removeItemLine = (idx: number) => {
    setItemLines((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!studentName.trim() || !studentId.trim() || clothesCount < 1) {
      showToast('Please complete all required student and garment fields.', 'error')
      return
    }
    setBusy(true)
    try {
      const created = await api.createRequest({
        student_name: studentName,
        student_id: studentId,
        hostel_block: hostelBlock,
        room_number: roomNumber,
        contact_number: contactNumber,
        laundry_category: category,
        clothes_count: Number(clothesCount),
        special_instructions: specialInstructions,
        collection_date: collectionDate,
        preferred_slot: selectedSlot
          ? `${selectedSlot.day_of_week} · ${selectedSlot.slot_label}`
          : '08:00 AM - 10:00 AM',
        slot_id: selectedSlotId || null,
        items: itemLines.filter((l) => l.item_name.trim() && l.quantity > 0),
      })
      setSubmittedReq(created)
      onCreated(created)
      showToast(
        `Laundry Request ${created.id} submitted! Pickup code: ${created.pickup_code}`,
        'success'
      )
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  if (submittedReq) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <GlassCard className="border-[#35C98B]/45 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-[#35C98B] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Laundry Request Confirmed · {submittedReq.id}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Saved to SQLite database and queued for hostel collection staff.
                Estimated turnaround:{' '}
                <strong className="text-[#35C6E8]">
                  {submittedReq.estimated_turnaround}
                </strong>
                .
              </p>
            </div>
          </div>

          {submittedReq.capacity_warning && (
            <div className="p-3 rounded-xl bg-[#F2B84B]/15 border border-[#F2B84B]/40 text-xs text-amber-800 dark:text-[#F2B84B] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {submittedReq.capacity_warning}
            </div>
          )}

          <QRLabelPreview
            title="NEW REQUEST MASTER TAG"
            code={submittedReq.pickup_code}
            requestId={submittedReq.id}
            studentName={submittedReq.student_name}
            metaLine={`${submittedReq.hostel_block} (${submittedReq.room_number}) · ${submittedReq.clothes_count} garments`}
            badge={submittedReq.current_stage}
          />

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => onNavigate('track-clothes')}
              className="px-4 py-2.5 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
            >
              Track Request Live
            </button>
            <button
              onClick={() => setSubmittedReq(null)}
              className="px-4 py-2.5 rounded-xl glass-card text-xs font-bold text-slate-800 dark:text-white"
            >
              Submit Another Request
            </button>
          </div>
        </GlassCard>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-5xl mx-auto space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-7 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Student & Collection Details
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All fields are validated and tagged directly to your hostel room
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Student Name *</label>
              <input
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Student ID / Reg No. *</label>
              <input
                required
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Hostel Block *</label>
              <select
                value={hostelBlock}
                onChange={(e) => setHostelBlock(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {['BH-1', 'BH-2', 'BH-3', 'BH-4', 'GH-1', 'GH-2'].map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Room Number *</label>
              <input
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                placeholder="e.g. B-408"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Contact Number *</label>
              <input
                required
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Laundry Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Number of Clothes *</label>
              <input
                type="number"
                min={1}
                max={60}
                required
                value={clothesCount}
                onChange={(e) => setClothesCount(Number(e.target.value))}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Collection Date *</label>
              <input
                type="date"
                required
                value={collectionDate}
                onChange={(e) => setCollectionDate(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Preferred Collection Slot *
            </label>
            <select
              value={selectedSlotId}
              onChange={(e) => setSelectedSlotId(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              {slots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.day_of_week} · {s.slot_label} ({s.booked_count}/{s.max_capacity} booked —{' '}
                  {s.status})
                </option>
              ))}
            </select>
          </div>

          {slotWarning && (
            <div className="p-3.5 rounded-xl bg-[#F2B84B]/15 border border-[#F2B84B]/40 space-y-2">
              <div className="flex items-start gap-2 text-xs font-semibold text-amber-800 dark:text-[#F2B84B]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{slotWarning}</span>
              </div>
              {alternatives.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#35C6E8]" />
                    Faster alternatives:
                  </span>
                  {alternatives.map((alt) => (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => setSelectedSlotId(alt.id)}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#35C6E8]/20 text-[#35C6E8] hover:bg-[#35C6E8]/35 transition"
                    >
                      {alt.day_of_week.slice(0, 3)} {alt.slot_label} ({alt.remaining_capacity} left)
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Special Instructions
            </label>
            <textarea
              rows={3}
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              placeholder="e.g. Cold wash on woolen hoodie, light starch on lab coat..."
            />
          </div>
        </GlassCard>

        {/* Right 5 cols: Garment Tagging Manifest */}
        <GlassCard className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Garment Tag Manifest
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pre-generate individual item QR tags to eliminate lost clothes
                </p>
              </div>
              <button
                type="button"
                onClick={addItemLine}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#35C6E8]/15 text-[#35C6E8] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {itemLines.map((line, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={line.item_name}
                      onChange={(e) => {
                        const val = e.target.value
                        setItemLines((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, item_name: val } : it))
                        )
                      }}
                      className="glass-input flex-1 rounded-lg px-2.5 py-1.5 text-xs"
                      placeholder="Garment description"
                    />
                    {itemLines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItemLine(idx)}
                        className="p-1.5 rounded-lg text-[#EF6461] hover:bg-[#EF6461]/15"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={line.clothing_category}
                      onChange={(e) => {
                        const val = e.target.value
                        setItemLines((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, clothing_category: val } : it
                          )
                        )
                      }}
                      className="glass-input rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      {CLOTHING_GROUPS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={line.quantity}
                      onChange={(e) => {
                        const val = Number(e.target.value)
                        setItemLines((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, quantity: val } : it))
                        )
                      }}
                      className="glass-input rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Manifested vs Declared Total
              </span>
              <span className="font-mono font-bold text-[#35C6E8]">
                {itemLines.reduce((acc, i) => acc + i.quantity, 0)} / {clothesCount} pcs
              </span>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition shadow-glow disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {busy ? 'Submitting Request...' : 'Submit Laundry Request'}
            </button>
          </div>
        </GlassCard>
      </div>
    </form>
  )
}
