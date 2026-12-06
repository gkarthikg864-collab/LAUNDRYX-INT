import React from 'react'
import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'

interface KpiCardProps {
  label: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  tone?: 'cyan' | 'success' | 'warning' | 'danger'
  onClick?: () => void
}

const toneStyles: Record<NonNullable<KpiCardProps['tone']>, string> = {
  cyan: 'from-[#35C6E8]/25 to-[#80D8EF]/5 text-[#35C6E8] border-[#35C6E8]/35',
  success: 'from-[#35C98B]/25 to-[#35C98B]/5 text-[#35C98B] border-[#35C98B]/35',
  warning: 'from-[#F2B84B]/25 to-[#F2B84B]/5 text-[#F2B84B] border-[#F2B84B]/35',
  danger: 'from-[#EF6461]/25 to-[#EF6461]/5 text-[#EF6461] border-[#EF6461]/35',
}

export function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = 'cyan',
  onClick,
}: KpiCardProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      onClick={onClick}
      className={`glass-card rounded-2xl p-5 flex items-start justify-between gap-4 ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300/80">
          {label}
        </p>
        <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tracking-tight">
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-slate-600 dark:text-[#80D8EF]/85 mt-1.5 leading-snug">
            {subtitle}
          </p>
        )}
      </div>
      <div
        className={`w-11 h-11 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${toneStyles[tone]}`}
      >
        <Icon className="w-5 h-5" />
      </div>
    </motion.div>
  )
}
