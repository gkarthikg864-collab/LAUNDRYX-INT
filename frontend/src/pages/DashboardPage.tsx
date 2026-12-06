import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Layers,
  PackageCheck,
  PlusCircle,
  Radar,
  Shirt,
  Sparkles,
} from 'lucide-react'
import { GlassCard } from '../components/common/GlassCard'
import { KpiCard } from '../components/common/KpiCard'
import { StatusBadge } from '../components/common/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useDemo } from '../context/DemoContext'
import {
  LAUNDRY_STAGES,
  type Complaint,
  type LaundryRequest,
  type NotificationItem,
  type PageKey,
  type ScheduleSlot,
} from '../types'

interface DashboardPageProps {
  requests: LaundryRequest[]
  complaints: Complaint[]
  slots: ScheduleSlot[]
  notifications: NotificationItem[]
  onNavigate: (page: PageKey) => void
  onSelectRequest: (id: string) => void
}

export function DashboardPage({
  requests,
  complaints,
  slots,
  notifications,
  onNavigate,
  onSelectRequest,
}: DashboardPageProps) {
  const { user } = useAuth()
  const { startDemo } = useDemo()
  if (!user) return null

  const totalRequests = requests.length
  const processingCount = requests.filter(
    (r) =>
      r.current_stage !== 'Ready for Pickup' &&
      r.current_stage !== 'Successfully Collected'
  ).length
  const readyCount = requests.filter(
    (r) => r.current_stage === 'Ready for Pickup'
  ).length
  const completedCount = requests.filter(
    (r) => r.current_stage === 'Successfully Collected'
  ).length
  const openComplaints = complaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Closed'
  ).length

  const activeRequests = requests.filter(
    (r) => r.current_stage !== 'Successfully Collected'
  )
  const historyRequests = requests.filter(
    (r) => r.current_stage === 'Successfully Collected'
  )

  const recentActivities = requests
    .flatMap((r) =>
      r.status_history.map((h) => ({
        ...h,
        request_id: r.id,
        student_name: r.student_name,
      }))
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6)

  const featuredRequest = activeRequests[0] || requests[0]

  return (
    <div className="space-y-6">
      {/* Welcome / Role Banner */}
      <GlassCard className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-[#35C6E8]/30">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#35C6E8]/20 text-[#35C6E8] border border-[#35C6E8]/35">
              {user.role === 'student'
                ? `STUDENT · ${user.hostel_block || 'HOSTEL'} ${user.room_number || ''}`
                : user.role === 'staff'
                ? `STAFF · ${user.assigned_zone || 'LAUNDRY WING'}`
                : 'ADMIN & WARDEN OVERSIGHT'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-slate-600 dark:text-sky-200 border border-white/15">
              Demonstration Dataset Active
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            Welcome back, {user.name.replace(' (Demo Student)', '').replace(' (Demo Staff)', '')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            Every Cloth Accounted For. Every Laundry Day Predictable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === 'student' ? (
            <>
              <button
                onClick={() => onNavigate('new-request')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-sm hover:brightness-105 transition shadow-glow"
              >
                <PlusCircle className="w-4 h-4" />
                New Laundry Request
              </button>
              <button
                onClick={() => onNavigate('track-clothes')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card text-sm font-bold text-slate-800 dark:text-white hover:border-[#35C6E8]"
              >
                <Radar className="w-4 h-4 text-[#35C6E8]" />
                Track My Clothes
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onNavigate('batches')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#35C6E8] to-[#80D8EF] text-[#071525] font-extrabold text-sm hover:brightness-105 transition shadow-glow"
              >
                <Layers className="w-4 h-4" />
                Manage Batches
              </button>
              <button
                onClick={() => onNavigate('dispute-center')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card text-sm font-bold text-slate-800 dark:text-white"
              >
                <AlertTriangle className="w-4 h-4 text-[#F2B84B]" />
                Dispute Center ({openComplaints})
              </button>
            </>
          )}
          <button
            onClick={startDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-[#35C6E8]/20 text-xs font-bold text-[#35C6E8] border border-[#35C6E8]/35 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Guided Demo
          </button>
        </div>
      </GlassCard>

      {/* 5 Required KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          label="Total Laundry Requests"
          value={totalRequests}
          subtitle={`${requests.reduce((a, r) => a + r.clothes_count, 0)} total garments`}
          icon={Shirt}
          tone="cyan"
          onClick={() => onNavigate(user.role === 'student' ? 'my-laundry' : 'batches')}
        />
        <KpiCard
          label="Currently Processing"
          value={processingCount}
          subtitle="Across washing & QC"
          icon={Clock}
          tone="warning"
          onClick={() => onNavigate('track-clothes')}
        />
        <KpiCard
          label="Ready for Pickup"
          value={readyCount}
          subtitle="Awaiting handover code"
          icon={PackageCheck}
          tone="cyan"
          onClick={() => onNavigate('pickup-delivery')}
        />
        <KpiCard
          label="Completed Orders"
          value={completedCount}
          subtitle="Verified collections"
          icon={CheckCircle2}
          tone="success"
          onClick={() => onNavigate('laundry-history')}
        />
        <KpiCard
          label="Open Complaints"
          value={openComplaints}
          subtitle="Active accountability cases"
          icon={AlertTriangle}
          tone={openComplaints > 0 ? 'danger' : 'success'}
          onClick={() => onNavigate('dispute-center')}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 cols: Active Laundry Requests & Featured Live Progress */}
        <div className="xl:col-span-8 space-y-6">
          {/* Featured Laundry Progress */}
          {featuredRequest && (
            <GlassCard>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#35C6E8]">
                    Live Laundry Progress
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
                    <span className="font-mono">{featuredRequest.id}</span>
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      · {featuredRequest.clothes_count} items ({featuredRequest.laundry_category})
                    </span>
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    status={featuredRequest.current_stage}
                    delayed={featuredRequest.is_delayed}
                    size="md"
                  />
                  <button
                    onClick={() => {
                      onSelectRequest(featuredRequest.id)
                      onNavigate('track-clothes')
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#35C6E8] hover:underline"
                  >
                    Full Tracker
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                {LAUNDRY_STAGES.map((stage, idx) => {
                  const done = idx <= featuredRequest.stage_index
                  const current = idx === featuredRequest.stage_index
                  return (
                    <div
                      key={stage}
                      className={`rounded-xl p-2.5 border text-center transition ${
                        current
                          ? 'bg-[#35C6E8]/20 border-[#35C6E8] shadow-[0_0_12px_rgba(53,198,232,0.2)]'
                          : done
                          ? 'bg-[#35C98B]/15 border-[#35C98B]/40'
                          : 'bg-white/5 border-white/10 opacity-55'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full mx-auto text-[10px] font-extrabold flex items-center justify-center mb-1.5 ${
                          current
                            ? 'bg-[#35C6E8] text-[#071525]'
                            : done
                            ? 'bg-[#35C98B] text-[#071525]'
                            : 'bg-white/15 text-slate-400'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <p className="text-[10px] font-semibold leading-tight text-slate-800 dark:text-slate-100">
                        {stage}
                      </p>
                    </div>
                  )
                })}
              </div>
            </GlassCard>
          )}

          {/* Active Laundry Requests */}
          <GlassCard>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Active Laundry Requests
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Orders currently moving through collection, washing, QC, or ready desk
                </p>
              </div>
              <button
                onClick={() =>
                  onNavigate(user.role === 'student' ? 'my-laundry' : 'batches')
                }
                className="text-xs font-bold text-[#35C6E8] hover:underline"
              >
                View All
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3">Request ID</th>
                    <th className="py-2.5 pr-3">Block / Room</th>
                    <th className="py-2.5 pr-3">Items</th>
                    <th className="py-2.5 pr-3">Stage</th>
                    <th className="py-2.5 pr-3">Turnaround</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {activeRequests.slice(0, 6).map((req) => (
                    <tr key={req.id} className="hover:bg-white/5 transition">
                      <td className="py-3 pr-3 font-mono font-bold text-[#35C6E8]">
                        {req.id}
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-700 dark:text-slate-200">
                        {req.hostel_block} · {req.room_number}
                      </td>
                      <td className="py-3 pr-3 text-xs font-semibold text-slate-900 dark:text-white">
                        {req.clothes_count} pcs
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge
                          status={req.current_stage}
                          delayed={req.is_delayed}
                        />
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600 dark:text-slate-300">
                        {req.estimated_turnaround}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => {
                            onSelectRequest(req.id)
                            onNavigate('track-clothes')
                          }}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#35C6E8]/15 text-[#35C6E8] hover:bg-[#35C6E8]/25 transition"
                        >
                          Track
                        </button>
                      </td>
                    </tr>
                  ))}
                  {activeRequests.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                        No active laundry requests. Submit a new request to begin!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </GlassCard>

          {/* Laundry History Preview */}
          <GlassCard>
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Completed Laundry History
              </h3>
              <button
                onClick={() => onNavigate('laundry-history')}
                className="text-xs font-bold text-[#35C6E8] hover:underline"
              >
                Full History
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {historyRequests.slice(0, 3).map((req) => (
                <div
                  key={req.id}
                  onClick={() => {
                    onSelectRequest(req.id)
                    onNavigate('track-clothes')
                  }}
                  className="p-3.5 rounded-xl bg-white/5 border border-white/10 hover:border-[#35C6E8]/40 cursor-pointer transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#35C6E8]">
                      {req.id}
                    </span>
                    <StatusBadge status="Successfully Collected" />
                  </div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white mt-2">
                    {req.clothes_count} items · {req.laundry_category}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Collected · {req.collection_date}
                  </p>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Right 4 cols: Activities, Schedules, Notifications */}
        <div className="xl:col-span-4 space-y-6">
          {/* Upcoming Collection Schedules */}
          <GlassCard>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#35C6E8]" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Upcoming Collection Slots
                </h3>
              </div>
              <button
                onClick={() => onNavigate('schedule-management')}
                className="text-xs font-bold text-[#35C6E8] hover:underline"
              >
                Calendar
              </button>
            </div>
            <div className="space-y-2.5">
              {slots.slice(0, 4).map((slot) => (
                <div
                  key={slot.id}
                  className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {slot.day_of_week} · {slot.slot_label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {slot.hostel_block} · ~{slot.estimated_turnaround_hours}h turnaround
                    </p>
                  </div>
                  <StatusBadge status={slot.status} />
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Recent Activities */}
          <GlassCard>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">
              Recent Activity Feed
            </h3>
            <div className="space-y-3">
              {recentActivities.map((act, i) => (
                <div
                  key={`${act.request_id}-${act.id}-${i}`}
                  className="flex items-start gap-3 text-xs"
                >
                  <span className="w-2 h-2 rounded-full bg-[#35C6E8] mt-1.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      <span className="font-mono text-[#35C6E8]">{act.request_id}</span> ·{' '}
                      {act.stage}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 truncate">
                      {act.note}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Recent Notifications */}
          <GlassCard>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#35C6E8]" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Recent Notifications
                </h3>
              </div>
              <button
                onClick={() => onNavigate('notifications')}
                className="text-xs font-bold text-[#35C6E8] hover:underline"
              >
                All Alerts
              </button>
            </div>
            <div className="space-y-2.5">
              {notifications.slice(0, 4).map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-xl border ${
                    n.is_read
                      ? 'bg-white/5 border-white/10 opacity-75'
                      : 'bg-[#35C6E8]/10 border-[#35C6E8]/35'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {n.title}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                    {n.message}
                  </p>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  )
}
