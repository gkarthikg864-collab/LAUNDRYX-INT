import { useEffect, useState } from 'react'
import { Download, FileSpreadsheet, Printer } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { useToast } from '../components/common/Toast'
import type { AnalyticsData, Complaint, LaundryRequest } from '../types'

interface ReportsPageProps {
  requests: LaundryRequest[]
  complaints: Complaint[]
}

export function ReportsPage({ requests, complaints }: ReportsPageProps) {
  const { showToast } = useToast()
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)

  useEffect(() => {
    api.getAnalytics().then(setAnalytics).catch(() => {})
  }, [])

  const downloadCsv = async (block?: string) => {
    try {
      const csv = await api.exportCsv(block ? { hostel_block: block } : undefined)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = block ? `laundryx-${block}.csv` : 'laundryx-master-report.csv'
      a.click()
      URL.revokeObjectURL(url)
      showToast('CSV report exported successfully', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <GlassCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <FileSpreadsheet className="w-5 h-5 text-[#35C6E8]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Operational & Accountability Reports
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate downloadable CSV audits and printable summaries for hostel wardens
            </p>
          </div>
        </div>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-800 dark:text-white"
        >
          <Printer className="w-4 h-4 text-[#35C6E8]" />
          Print Summary
        </button>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <GlassCard className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Master Campus Laundry CSV
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All {requests.length} requests with stage history, turnaround estimates,
            pickup codes, and verified garment counts.
          </p>
          <button
            onClick={() => downloadCsv()}
            className="w-full py-2.5 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download Master CSV
          </button>
        </GlassCard>

        <GlassCard className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Boys Hostel Wing (BH-2) CSV
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Block-filtered audit export for BH-2 warden review and collection logs.
          </p>
          <button
            onClick={() => downloadCsv('BH-2')}
            className="w-full py-2.5 rounded-xl bg-[#35C6E8]/20 text-[#35C6E8] border border-[#35C6E8]/40 text-xs font-extrabold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download BH-2 CSV
          </button>
        </GlassCard>

        <GlassCard className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Girls Hostel Wing (GH-1) CSV
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Block-filtered audit export for GH-1 turnaround and complaint tracking.
          </p>
          <button
            onClick={() => downloadCsv('GH-1')}
            className="w-full py-2.5 rounded-xl bg-[#35C6E8]/20 text-[#35C6E8] border border-[#35C6E8]/40 text-xs font-extrabold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download GH-1 CSV
          </button>
        </GlassCard>
      </div>

      {analytics && (
        <GlassCard>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Warden Executive SLA Summary
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 block">Total Requests</span>
              <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                {analytics.summary.total_requests}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 block">Completion Rate</span>
              <span className="text-xl font-extrabold text-[#35C98B]">
                {Math.round(
                  (analytics.summary.completed_requests /
                    Math.max(1, analytics.summary.total_requests)) *
                    100
                )}
                %
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 block">Disputes Logged</span>
              <span className="text-xl font-extrabold text-[#F2B84B]">
                {complaints.length}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 block">Avg Turnaround</span>
              <span className="text-xl font-extrabold text-[#35C6E8]">
                {analytics.summary.avg_turnaround_hours} hrs
              </span>
            </div>
          </div>
        </GlassCard>
      )}
    </div>
  )
}
