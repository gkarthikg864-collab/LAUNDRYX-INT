import { QRCodeSVG } from 'qrcode.react'
import { Printer, QrCode, Tag } from 'lucide-react'

interface QRLabelPreviewProps {
  title?: string
  code: string
  requestId: string
  studentName: string
  metaLine: string
  badge?: string
  payloadData?: Record<string, string | number | null | undefined>
}

export function QRLabelPreview({
  title = 'LAUNDRYX GARMENT TAG',
  code,
  requestId,
  studentName,
  metaLine,
  badge,
  payloadData,
}: QRLabelPreviewProps) {
  const qrValue = JSON.stringify({
    app: 'LAUNDRYX-P21',
    code,
    request_id: requestId,
    student: studentName,
    ...(payloadData || {}),
  })

  return (
    <div className="glass-card rounded-2xl p-4 border border-[#35C6E8]/30 flex flex-col sm:flex-row items-center gap-4">
      <div className="bg-white p-2.5 rounded-xl shrink-0 shadow-md">
        <QRCodeSVG
          value={qrValue}
          size={92}
          bgColor="#FFFFFF"
          fgColor="#071525"
          level="M"
        />
      </div>

      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] font-bold text-[#35C6E8]">
            <Tag className="w-3 h-3" />
            {title}
          </span>
          {badge && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#35C6E8]/15 text-[#35C6E8] border border-[#35C6E8]/30">
              {badge}
            </span>
          )}
        </div>

        <p className="font-mono text-base font-bold text-slate-900 dark:text-white mt-1">
          {code}
        </p>
        <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
          {studentName} · <span className="font-mono text-[#35C6E8]">{requestId}</span>
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
          {metaLine}
        </p>

        <div className="mt-2.5 flex items-center justify-center sm:justify-start gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#35C6E8]/20 text-slate-800 dark:text-sky-200 border border-white/15 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Tag Preview
          </button>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <QrCode className="w-3.5 h-3.5 text-[#35C6E8]" />
            Mock QR Demo Label
          </span>
        </div>
      </div>
    </div>
  )
}
