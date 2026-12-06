import React from 'react'

interface StatusBadgeProps {
  status: string
  delayed?: boolean
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, delayed = false, size = 'sm' }: StatusBadgeProps) {
  let colorClasses =
    'bg-[#35C6E8]/15 text-[#35C6E8] border-[#35C6E8]/35 dark:text-[#80D8EF]'

  if (
    status === 'Successfully Collected' ||
    status === 'Verified' ||
    status === 'Resolved' ||
    status === 'Closed' ||
    status === 'Available'
  ) {
    colorClasses =
      'bg-[#35C98B]/15 text-emerald-700 dark:text-[#35C98B] border-[#35C98B]/40'
  } else if (
    status === 'Ready for Pickup' ||
    status === 'Action Taken'
  ) {
    colorClasses =
      'bg-[#35C6E8]/20 text-sky-800 dark:text-[#35C6E8] border-[#35C6E8]/45'
  } else if (
    delayed ||
    status === 'Delayed' ||
    status === 'Filling Fast' ||
    status === 'Under Investigation' ||
    status === 'Pending' ||
    status === 'Request Submitted'
  ) {
    colorClasses =
      'bg-[#F2B84B]/18 text-amber-800 dark:text-[#F2B84B] border-[#F2B84B]/45'
  } else if (
    status === 'Missing' ||
    status === 'Damaged' ||
    status === 'Open' ||
    status === 'Full' ||
    status === 'Paused'
  ) {
    colorClasses =
      'bg-[#EF6461]/18 text-rose-700 dark:text-[#EF6461] border-[#EF6461]/45'
  }

  const padClass = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${padClass} ${colorClasses}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {delayed && status !== 'Delayed' ? `${status} (Delayed)` : status}
    </span>
  )
}
