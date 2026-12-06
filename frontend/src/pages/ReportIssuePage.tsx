import React, { useState } from 'react'
import { AlertOctagon, CheckCircle2, ImagePlus, Send } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { useToast } from '../components/common/Toast'
import type { Complaint, LaundryRequest, PageKey } from '../types'

interface ReportIssuePageProps {
  requests: LaundryRequest[]
  onCreated: (cmp: Complaint) => void
  onNavigate: (page: PageKey) => void
}

const COMPLAINT_CATEGORIES = [
  'Missing clothes',
  'Damaged clothes',
  'Wrong clothes returned',
  'Delayed delivery',
  'Incorrect quantity',
  'Other issues',
]

export function ReportIssuePage({
  requests,
  onCreated,
  onNavigate,
}: ReportIssuePageProps) {
  const { showToast } = useToast()
  const [requestId, setRequestId] = useState(requests[0]?.id || '')
  const [category, setCategory] = useState(COMPLAINT_CATEGORIES[0])
  const [affectedCount, setAffectedCount] = useState(1)
  const [description, setDescription] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [createdCmp, setCreatedCmp] = useState<Complaint | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setImageFile(file)
    if (file) {
      setPreviewUrl(URL.createObjectURL(file))
    } else {
      setPreviewUrl(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!requestId) {
      showToast('Select a valid laundry request ID.', 'error')
      return
    }
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('request_id', requestId)
      fd.append('category', category)
      fd.append('description', description)
      fd.append('affected_item_count', String(affectedCount))
      if (imageFile) {
        fd.append('evidence_image', imageFile)
      }
      const created = await api.createComplaint(fd)
      setCreatedCmp(created)
      onCreated(created)
      showToast(`Complaint ${created.id} logged with Dispute Center`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  if (createdCmp) {
    return (
      <GlassCard className="max-w-2xl mx-auto border-[#35C98B]/45 space-y-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-7 h-7 text-[#35C98B] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Dispute Ticket Logged · {createdCmp.id}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Linked to request{' '}
              <span className="font-mono font-bold text-[#35C6E8]">
                {createdCmp.request_id}
              </span>{' '}
              under category <strong>{createdCmp.category}</strong>. Staff and
              wardens have been notified.
            </p>
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <button
            onClick={() => onNavigate('dispute-center')}
            className="px-4 py-2.5 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
          >
            Open Dispute Center
          </button>
          <button
            onClick={() => {
              setCreatedCmp(null)
              setDescription('')
              setImageFile(null)
              setPreviewUrl(null)
            }}
            className="px-4 py-2.5 rounded-xl glass-card text-xs font-bold text-slate-800 dark:text-white"
          >
            Report Another Issue
          </button>
        </div>
      </GlassCard>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
      <GlassCard className="space-y-5">
        <div className="flex items-center gap-2.5">
          <AlertOctagon className="w-5 h-5 text-[#F2B84B]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Report a Laundry Issue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Formal complaint registration with photo evidence & traceable dispute SLA
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Request ID *</label>
            <select
              required
              value={requestId}
              onChange={(e) => setRequestId(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono"
            >
              {requests.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} — {r.laundry_category} ({r.clothes_count} pcs)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Issue Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              {COMPLAINT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Affected Item Count *
            </label>
            <input
              type="number"
              min={1}
              max={60}
              required
              value={affectedCount}
              onChange={(e) => setAffectedCount(Number(e.target.value))}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Image Evidence Upload (Optional)
            </label>
            <label className="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 cursor-pointer hover:border-[#35C6E8]">
              <ImagePlus className="w-4 h-4 text-[#35C6E8] shrink-0" />
              <span className="truncate">
                {imageFile ? imageFile.name : 'Choose PNG / JPG / WEBP photo...'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {previewUrl && (
          <div className="p-3 rounded-xl bg-white/5 border border-white/15 inline-block">
            <img
              src={previewUrl}
              alt="Evidence preview"
              className="max-h-40 rounded-lg object-contain"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Detailed Description *
          </label>
          <textarea
            rows={4}
            required
            minLength={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            placeholder="Describe the missing garment color/tag, fabric damage, or quantity mismatch..."
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition"
        >
          <Send className="w-4 h-4" />
          {busy ? 'Submitting Complaint...' : 'Submit Accountability Complaint'}
        </button>
      </GlassCard>
    </form>
  )
}
