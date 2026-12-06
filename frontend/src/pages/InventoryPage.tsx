import { useEffect, useState } from 'react'
import { ClipboardList, QrCode, Search } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { Modal } from '../components/common/Modal'
import { QRLabelPreview } from '../components/common/QRLabelPreview'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import type { LaundryItem } from '../types'

export function InventoryPage() {
  const { showToast } = useToast()
  const [items, setItems] = useState<LaundryItem[]>([])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selectedItem, setSelectedItem] = useState<LaundryItem | null>(null)

  const loadItems = async () => {
    try {
      const params: Record<string, string> = {}
      if (statusFilter !== 'ALL') params.status_filter = statusFilter
      if (search.trim()) params.search = search.trim()
      const res = await api.listItems(params)
      setItems(res.items)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load items', 'error')
    }
  }

  useEffect(() => {
    loadItems()
  }, [statusFilter])

  const missingCount = items.filter((i) => i.verification_status === 'Missing').length
  const damagedCount = items.filter((i) => i.verification_status === 'Damaged').length

  return (
    <div className="space-y-6">
      <GlassCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ClipboardList className="w-5 h-5 text-[#35C6E8]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Garment Inventory & Tag Registry ({items.length} entries)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {missingCount} missing flag(s) · {damagedCount} damaged flag(s) tracked at item granularity
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadItems()}
              placeholder="Search TAG, Item ID, Student..."
              className="glass-input rounded-xl pl-9 pr-3 py-2 text-xs w-56"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="glass-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="Verified">Verified</option>
            <option value="Pending">Pending</option>
            <option value="Missing">Missing</option>
            <option value="Damaged">Damaged</option>
          </select>
          <button
            onClick={loadItems}
            className="px-3.5 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
          >
            Filter
          </button>
        </div>
      </GlassCard>

      <GlassCard>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 pr-3">Item ID / QR Tag</th>
                <th className="py-3 pr-3">Student</th>
                <th className="py-3 pr-3">Request / Batch</th>
                <th className="py-3 pr-3">Garment & Category</th>
                <th className="py-3 pr-3">Verified Qty</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 text-right">QR & History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-white/5">
                  <td className="py-3 pr-3">
                    <p className="font-mono font-bold text-[#35C6E8]">{item.tag_code}</p>
                    <p className="text-[10px] font-mono text-slate-400">{item.id}</p>
                  </td>
                  <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">
                    {item.student_name}
                  </td>
                  <td className="py-3 pr-3 font-mono">
                    <span className="block text-slate-800 dark:text-slate-200">
                      {item.request_id}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {item.batch_id || 'Unbatched'}
                    </span>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {item.item_name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.clothing_category}
                    </p>
                  </td>
                  <td className="py-3 pr-3 font-mono font-bold">
                    {item.verified_quantity} / {item.quantity} pcs
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={item.verification_status} />
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => setSelectedItem(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#35C6E8]/15 text-[#35C6E8] font-bold hover:bg-[#35C6E8]/25"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Label & Audit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <Modal
        open={Boolean(selectedItem)}
        title={`Garment Tag & Audit History · ${selectedItem?.tag_code || ''}`}
        onClose={() => setSelectedItem(null)}
      >
        {selectedItem && (
          <div className="space-y-4">
            <QRLabelPreview
              title="GARMENT ITEM QR LABEL"
              code={selectedItem.tag_code}
              requestId={selectedItem.request_id}
              studentName={selectedItem.student_name}
              metaLine={`${selectedItem.item_name} · ${selectedItem.clothing_category} (${selectedItem.quantity} pcs)`}
              badge={selectedItem.verification_status}
              payloadData={{ item_id: selectedItem.id, batch_id: selectedItem.batch_id }}
            />

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#80D8EF] mb-2">
                Item Audit History
              </h4>
              <div className="space-y-2">
                {selectedItem.item_history.map((h, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs"
                  >
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {h.event}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {h.actor} · {h.timestamp.replace('T', ' ').replace('Z', '')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
