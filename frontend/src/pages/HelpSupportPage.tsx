import { HelpCircle, ShieldAlert } from 'lucide-react'
import { GlassCard } from '../components/common/GlassCard'

const FAQS = [
  {
    q: 'How does LAUNDRYX prevent mixed-up or lost hostel clothes?',
    a: 'Every submitted laundry request generates a unique Request ID (LX-2026-xxxx), individual garment item IDs, and QR tag codes (TAG-xxxx-xx). Laundry staff scan and verify counts before and after washing.',
  },
  {
    q: 'Why do weekend collection slots warn about 36-hour turnaround?',
    a: 'Weekend morning slots historically face peak load across hostels. LAUNDRYX detects slot saturation automatically and recommends lower-load weekday slots for predictable 24-hour delivery.',
  },
  {
    q: 'What happens if a garment is missing or damaged?',
    a: 'Students can report missing or damaged items directly from Track My Clothes or Report an Issue (with optional photo evidence). Tickets move through Open -> Under Investigation -> Action Taken -> Resolved -> Closed with chronological notes.',
  },
  {
    q: 'How is pickup handover verified?',
    a: 'Each request generates a unique 4-digit Pickup Verification Code (e.g. LX-7392). Both student confirmation and staff desk verification log an immutable timestamp.',
  },
]

export function HelpSupportPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <GlassCard className="space-y-3">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="w-5 h-5 text-[#35C6E8]" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              LAUNDRYX Help Center & Academic Prototype Guide
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lovely Professional University (LPU) Integrated Project · Problem P21
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
          LAUNDRYX replaces informal paper registers and unpredictable hostel wash cycles
          with end-to-end accountability: digital collection scheduling, garment QR tagging,
          8-stage progress visibility, and verified pickup handovers.
        </p>
      </GlassCard>

      <div className="space-y-3">
        {FAQS.map((item) => (
          <GlassCard key={item.q} className="space-y-1.5">
            <h3 className="text-sm font-bold text-[#35C6E8]">{item.q}</h3>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              {item.a}
            </p>
          </GlassCard>
        ))}
      </div>

      <GlassCard className="border-[#F2B84B]/40 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#F2B84B] shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
          <p className="font-bold text-slate-900 dark:text-white">
            Academic Integrity & Prototype Scope Notice
          </p>
          <p>
            QR scanning and hardware machine telemetry are simulated inside this software
            prototype using SQLite persistence and mock QR previews. No fabricated campus
            survey numbers or production security claims are included.
          </p>
        </div>
      </GlassCard>
    </div>
  )
}
