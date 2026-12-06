import { useEffect, useState } from 'react'
import { CheckCircle2, QrCode, ScanLine } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { QRLabelPreview } from '../components/common/QRLabelPreview'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import type { LaundryItem } from '../types'

interface TagVerificationPageProps {
  onRefresh: () => void
}

export function TagVerificationPage({ onRefresh }: TagVerificationPageProps) {
  const { showToast } = useToast()
  const [items, setItems] = useState<LaundryItem[]>([])
  const [scanCode, setScanCode] = useState('TAG-1001-01')
  const [activeItem, setActiveItem] = useState<LaundryItem | null>(null)
  const [vQty, setVQty] = useState(1)
  const [vStatus, setVStatus] = useState<LaundryItem['verification_status']>('Verified')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  const loadAll = async () => {
    const res = await api.listItems()
    setItems(res.items)
    if (!activeItem && res.items[0]) {
      selectItem(res.items[0])
    }
  }

  useEffect(() => {
    loadAll().catch(() => {})
  }, [])

  const selectItem = (item: LaundryItem) => {
    setActiveItem(item)
    setScanCode(item.tag_code)
    setVQty(item.verified_quantity || item.quantity)
    setVStatus(
      item.verification_status === 'Pending' ? 'Verified' : item.verification_status
    )
    setNotes(item.condition_notes)
  }

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!scanCode.trim()) return
    try {
      const found = await api.scanTag(scanCode.trim())
      selectItem(found)
      showToast(`Scanned ${found.tag_code} (${found.item_name})`, 'info')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Tag not found', 'error')
    }
  }

  const handleSaveVerification = async () => {
    if (!activeItem) return
    setBusy(true)
    try {
      const updated = await api.verifyItem(activeItem.id, {
        verified_quantity: Number(vQty),
        verification_status: vStatus,
        condition_notes: notes,
      })
      setActiveItem(updated)
      await loadAll()
      onRefresh()
      showToast(
        `Tag ${updated.tag_code} marked ${updated.verification_status}`,
        'success'
      )
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left 5 cols: Scanner & Verification Terminal */}
      <div className="xl:col-span-5 space-y-6">
        <GlassCard className="space-y-4">
          <div className="flex items-center gap-2.5">
            <ScanLine className="w-5 h-5 text-[#35C6E8]" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Tag Scanner & Count Verifier
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Simulate QR tag scan or select an item from the queue
              </p>
            </div>
          </div>

          <form onSubmit={handleScan} className="flex gap-2">
            <input
              value={scanCode}
              onChange={(e) => setScanCode(e.target.value)}
              placeholder="Enter TAG-1001-01 or ITM-0001"
              className="glass-input flex-1 rounded-xl px-3.5 py-2 text-sm font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold flex items-center gap-1.5"
            >
              <QrCode className="w-4 h-4" />
              Scan
            </button>
          </form>

          {activeItem && (
            <div className="space-y-4 pt-2 border-t border-white/10">
              <QRLabelPreview
                title="SCANNED GARMENT TAG"
                code={activeItem.tag_code}
                requestId={activeItem.request_id}
                studentName={activeItem.student_name}
                metaLine={`${activeItem.item_name} · Declared ${activeItem.quantity} pcs`}
                badge={activeItem.verification_status}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Verified Quantity (of {activeItem.quantity})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={activeItem.quantity + 5}
                    value={vQty}
                    onChange={(e) => setVQty(Number(e.target.value))}
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Verification Status
                  </label>
                  <select
                    value={vStatus}
                    onChange={(e) =>
                      setVStatus(e.target.value as LaundryItem['verification_status'])
                    }
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="Verified">Verified</option>
                    <option value="Pending">Pending</option>
                    <option value="Missing">Missing</option>
                    <option value="Damaged">Damaged</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Inspection Notes
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                  placeholder="Condition check or discrepancy note..."
                />
              </div>

              <button
                onClick={handleSaveVerification}
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-xs flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {busy ? 'Saving...' : 'Commit Tag Verification'}
              </button>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Right 7 cols: Pending & Tagged Queue */}
      <GlassCard className="xl:col-span-7 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Garment Verification Queue ({items.length})
        </h3>
        <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => selectItem(item)}
              className={`p-3.5 rounded-xl border cursor-pointer transition flex flex-wrap items-center justify-between gap-3 ${
                activeItem?.id === item.id
                  ? 'bg-[#35C6E8]/15 border-[#35C6E8]/60'
                  : 'bg-white/5 border-white/10 hover:bg-white/10'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#35C6E8]">
                    {item.tag_code}
                  </span>
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {item.item_name}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {item.student_name} · {item.request_id} · Qty {item.verified_quantity}/
                  {item.quantity}
                </p>
              </div>
              <StatusBadge status={item.verification_status} />
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  )
}
