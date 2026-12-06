import { CheckCircle2 } from 'lucide-react'
import { GlassCard } from '../components/common/GlassCard'
import { StatusBadge } from '../components/common/StatusBadge'
import type { Complaint } from '../types'

interface ResolutionHistoryPageProps {
  complaints: Complaint[]
}

export function ResolutionHistoryPage({ complaints }: ResolutionHistoryPageProps) {
  const resolved = complaints.filter(
    (c) => c.status === 'Resolved' || c.status === 'Closed'
  )

  return (
    <div className="space-y-6">
      <GlassCard className="flex items-center gap-3">
        <CheckCircle2 className="w-5 h-5 text-[#35C98B]" />
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Chronological Dispute Resolution History ({resolved.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Audited record of resolved and closed hostel laundry complaints
          </p>
        </div>
      </GlassCard>

      <div className="space-y-4">
        {resolved.map((cmp) => (
          <GlassCard key={cmp.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-[#35C6E8]">
                    {cmp.id}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    ({cmp.request_id})
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    · {cmp.category}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Student: {cmp.student_name} · Resolved:{' '}
                  {(cmp.resolved_at || cmp.updated_at).replace('T', ' ').replace('Z', '')}
                </p>
              </div>
              <StatusBadge status={cmp.status} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <p className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[10px] mb-1">
                  Original Complaint
                </p>
                <p className="text-slate-800 dark:text-slate-200">{cmp.description}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#35C98B]/10 border border-[#35C98B]/30">
                <p className="font-bold text-[#35C98B] uppercase text-[10px] mb-1">
                  Verified Resolution
                </p>
                <p className="text-slate-800 dark:text-slate-100">
                  {cmp.resolution_details || cmp.investigation_notes || 'Closed cleanly'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
              {cmp.dispute_history.map((h, i) => (
                <span
                  key={i}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-600 dark:text-slate-300"
                >
                  <strong>{h.action}</strong> · {h.actor}
                </span>
              ))}
            </div>
          </GlassCard>
        ))}

        {resolved.length === 0 && (
          <GlassCard className="py-12 text-center text-sm text-slate-400">
            No resolved disputes recorded yet.
          </GlassCard>
        )}
      </div>
    </div>
  )
}
