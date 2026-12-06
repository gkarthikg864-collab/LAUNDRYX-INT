import { useState } from 'react'
import { Download, History, Search } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { StatusBadge } from '../components/common/StatusBadge'
import { useToast } from '../components/common/Toast'
import type { LaundryRequest, PageKey } from '../types'

interface LaundryHistoryPageProps {
  requests: LaundryRequest[]
  onSelectRequest: (id: string) => void
  onNavigate: (page: PageKey) => void
}

export function LaundryHistoryPage({
  requests,
  onSelectRequest,
  onNavigate,
}: LaundryHistoryPageProps) {
  const { showToast } = useToast()
  const [search, setSearch] = useState('')
  const [block, setBlock] = useState('ALL')

  const filtered = requests.filter((r) => {
    const matchesBlock = block === 'ALL' || r.hostel_block === block
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      r.id.toLowerCase().includes(q) ||
      r.student_name.toLowerCase().includes(q) ||
      r.laundry_category.toLowerCase().includes(q)
    return matchesBlock && matchesSearch
  })

  const handleExportCsv = async () => {
    try {
      const csv = await api.exportCsv(
        block !== 'ALL' ? { hostel_block: block } : undefined
      )
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'laundryx-history.csv'
      a.click()
      URL.revokeObjectURL(url)
      showToast('Exported laundry history CSV', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <GlassCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <History className="w-5 h-5 text-[#35C6E8]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Complete Laundry Archive ({filtered.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Audit every historical order, item count, turnaround time, and pickup status
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, student, category..."
              className="glass-input rounded-xl pl-9 pr-3 py-2 text-xs w-56"
            />
          </div>
          <select
            value={block}
            onChange={(e) => setBlock(e.target.value)}
            className="glass-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="ALL">All Blocks</option>
            {['BH-1', 'BH-2', 'BH-3', 'BH-4', 'GH-1', 'GH-2'].map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#35C6E8]/20 text-[#35C6E8] border border-[#35C6E8]/35 text-xs font-bold hover:bg-[#35C6E8]/30 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </GlassCard>

      <GlassCard>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 pr-3">Request ID</th>
                <th className="py-3 pr-3">Student</th>
                <th className="py-3 pr-3">Block / Room</th>
                <th className="py-3 pr-3">Category</th>
                <th className="py-3 pr-3">Clothes</th>
                <th className="py-3 pr-3">Date & Slot</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((req) => (
                <tr key={req.id} className="hover:bg-white/5 transition">
                  <td className="py-3 pr-3 font-mono font-bold text-[#35C6E8]">
                    {req.id}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">
                    {req.student_name}
                  </td>
                  <td className="py-3 pr-3">
                    {req.hostel_block} · {req.room_number}
                  </td>
                  <td className="py-3 pr-3">{req.laundry_category}</td>
                  <td className="py-3 pr-3 font-bold">
                    {req.verified_count ?? req.clothes_count} / {req.clothes_count} pcs
                  </td>
                  <td className="py-3 pr-3">
                    {req.collection_date} · {req.preferred_slot}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={req.current_stage} delayed={req.is_delayed} />
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => {
                        onSelectRequest(req.id)
                        onNavigate('track-clothes')
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#35C6E8]/20 text-[#35C6E8] font-bold"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  )
}
