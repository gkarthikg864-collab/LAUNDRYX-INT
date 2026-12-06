import { useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3, Download, Filter } from 'lucide-react'
import { api } from '../api/client'
import { GlassCard } from '../components/common/GlassCard'
import { KpiCard } from '../components/common/KpiCard'
import { useToast } from '../components/common/Toast'
import type { AnalyticsData } from '../types'

const STATUS_COLORS = ['#35C98B', '#35C6E8', '#80D8EF', '#F2B84B', '#EF6461']

export function AnalyticsPage() {
  const { showToast } = useToast()
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [block, setBlock] = useState('ALL')

  const loadAnalytics = async () => {
    try {
      const params: Record<string, string> = {}
      if (startDate) params.start_date = startDate
      if (endDate) params.end_date = endDate
      if (block !== 'ALL') params.hostel_block = block
      const res = await api.getAnalytics(params)
      setData(res)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load analytics', 'error')
    }
  }

  useEffect(() => {
    loadAnalytics()
  }, [])

  const handleExportCsv = async () => {
    try {
      const params: Record<string, string> = {}
      if (startDate) params.start_date = startDate
      if (endDate) params.end_date = endDate
      if (block !== 'ALL') params.hostel_block = block
      const csv = await api.exportCsv(params)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'laundryx-analytics-export.csv'
      a.click()
      URL.revokeObjectURL(url)
      showToast('Downloaded live SQLite analytics CSV', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'CSV export failed', 'error')
    }
  }

  const tooltipStyle = {
    backgroundColor: 'rgba(7, 21, 37, 0.94)',
    border: '1px solid rgba(53, 198, 232, 0.35)',
    borderRadius: '12px',
    color: '#F8FAFC',
    fontSize: '12px',
  }

  return (
    <div className="space-y-6">
      {/* Filter & Export Controls */}
      <GlassCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-[#35C6E8]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Live Hostel Laundry Analytics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All 8 visualizations computed dynamically from SQLite records
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="glass-input rounded-xl px-3 py-1.5 text-xs"
            aria-label="Start date"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="glass-input rounded-xl px-3 py-1.5 text-xs"
            aria-label="End date"
          />
          <select
            value={block}
            onChange={(e) => setBlock(e.target.value)}
            className="glass-input rounded-xl px-3 py-1.5 text-xs"
          >
            <option value="ALL">All Blocks</option>
            {['BH-1', 'BH-2', 'BH-3', 'GH-1', 'GH-2'].map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <button
            onClick={loadAnalytics}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#35C6E8] text-[#071525] text-xs font-extrabold"
          >
            <Filter className="w-3.5 h-3.5" />
            Apply
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#35C98B]/20 text-[#35C98B] border border-[#35C98B]/40 text-xs font-extrabold"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </GlassCard>

      {data && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Total Requests"
              value={data.summary.total_requests}
              subtitle={`${data.summary.total_clothes_processed} total garments`}
              icon={BarChart3}
              tone="cyan"
            />
            <KpiCard
              label="Avg Turnaround"
              value={`${data.summary.avg_turnaround_hours} hrs`}
              subtitle="Target SLA: 24 hrs"
              icon={BarChart3}
              tone="success"
            />
            <KpiCard
              label="Delayed Orders"
              value={data.summary.delayed_requests}
              subtitle="Flagged across batches"
              icon={BarChart3}
              tone="warning"
            />
            <KpiCard
              label="Slot Capacity Load"
              value={`${data.summary.overall_capacity_pct}%`}
              subtitle={`${data.summary.resolved_complaints}/${data.summary.total_complaints} disputes closed`}
              icon={BarChart3}
              tone="cyan"
            />
          </div>

          {/* 8 Recharts Visualizations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Daily Laundry Requests */}
            <GlassCard>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                1. Daily Laundry Requests & Clothes Load
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.daily_requests}>
                    <defs>
                      <linearGradient id="lxCyan" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#35C6E8" stopOpacity={0.55} />
                        <stop offset="95%" stopColor="#35C6E8" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="clothes"
                      name="Clothes Count"
                      stroke="#35C6E8"
                      fill="url(#lxCyan)"
                    />
                    <Area
                      type="monotone"
                      dataKey="requests"
                      name="Requests"
                      stroke="#80D8EF"
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* 2. Weekly Laundry Volume */}
            <GlassCard>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                2. Weekly Laundry Volume (Weekday vs Weekend)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weekly_volume}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="clothes" name="Garments" radius={[6, 6, 0, 0]}>
                      {data.weekly_volume.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.peak ? '#F2B84B' : '#35C6E8'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* 3. Completed vs Pending Requests */}
            <GlassCard>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                3. Completed vs Active Status Breakdown
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.completed_vs_pending}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={4}
                    >
                      {data.completed_vs_pending.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* 4. Average Turnaround Time */}
            <GlassCard>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                4. Average Turnaround Hours vs 24h SLA
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.turnaround_by_category}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="category" stroke="#94A3B8" fontSize={10} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="avg_hours" name="Avg Hours" fill="#35C6E8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="sla_target" name="SLA Target (24h)" fill="#35C98B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* 5. Delayed Laundry Batches & Machine Load */}
            <GlassCard>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                5. Batch Machine Utilization & Delay Monitor
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.delayed_batches} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis type="number" domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
                    <YAxis type="category" dataKey="batch_id" stroke="#94A3B8" fontSize={11} width={96} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="utilization_pct" name="Load %" radius={[0, 6, 6, 0]}>
                      {data.delayed_batches.map((b, i) => (
                        <Cell key={i} fill={b.is_delayed ? '#EF6461' : '#35C6E8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* 6. Complaint Categories */}
            <GlassCard>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                6. Complaint Categories Distribution
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.complaint_categories}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="category" stroke="#94A3B8" fontSize={10} />
                    <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="Complaints" fill="#F2B84B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* 7. Complaint Resolution Status */}
            <GlassCard>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                7. Complaint Resolution Status
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.complaint_resolution.filter((c) => c.count > 0)}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={48}
                      outerRadius={84}
                      paddingAngle={4}
                    >
                      {data.complaint_resolution
                        .filter((c) => c.count > 0)
                        .map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={STATUS_COLORS[idx % STATUS_COLORS.length]}
                          />
                        ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* 8. Capacity Utilization */}
            <GlassCard>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                8. Weekly Collection Slot Capacity Utilization (%)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.capacity_utilization}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="slot" stroke="#94A3B8" fontSize={10} />
                    <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="utilization_pct"
                      name="Slot Load %"
                      stroke="#35C6E8"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#80D8EF' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>
        </>
      )}
    </div>
  )
}
