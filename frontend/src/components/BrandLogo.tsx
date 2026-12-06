import React from 'react'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  collapsed?: boolean
  showTagline?: boolean
}

export function BrandLogo({
  size = 'md',
  collapsed = false,
  showTagline = false,
}: BrandLogoProps) {
  const iconDims =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-10 h-10'
  const textClass =
    size === 'sm'
      ? 'text-lg'
      : size === 'lg'
      ? 'text-3xl'
      : 'text-xl'

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${iconDims} shrink-0 rounded-xl bg-gradient-to-br from-[#102A43] to-[#071525] border border-[#35C6E8]/40 shadow-[0_0_20px_rgba(53,198,232,0.22)] flex items-center justify-center p-1.5`}
      >
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <rect
            x="10"
            y="8"
            width="44"
            height="48"
            rx="8"
            stroke="#FFFFFF"
            strokeWidth="3.2"
          />
          <line
            x1="10"
            y1="20"
            x2="54"
            y2="20"
            stroke="#35C6E8"
            strokeWidth="2.6"
          />
          <circle cx="19" cy="14" r="2.1" fill="#35C6E8" />
          <circle cx="26" cy="14" r="2.1" fill="#80D8EF" />
          <rect
            x="38"
            y="12.2"
            width="10"
            height="3.4"
            rx="1.7"
            fill="#FFFFFF"
            fillOpacity="0.9"
          />
          <circle
            cx="32"
            cy="37"
            r="12"
            stroke="#35C6E8"
            strokeWidth="3"
          />
          <path
            d="M23.5 37C25.8 34.4 28.9 34.4 32 37C35.1 39.6 38.2 39.6 40.5 37"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {!collapsed && (
        <div className="min-w-0">
          <div className={`${textClass} font-extrabold tracking-tight leading-none flex items-center`}>
            <span className="text-slate-900 dark:text-white">LAUNDRY</span>
            <span className="text-[#35C6E8]">X</span>
          </div>
          {showTagline ? (
            <p className="text-xs text-slate-600 dark:text-sky-200/80 mt-1 font-medium tracking-wide">
              Every Cloth Accounted For. Every Laundry Day Predictable.
            </p>
          ) : (
            <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#80D8EF]/80 mt-1 font-semibold">
              Hostel Laundry OS
            </p>
          )}
        </div>
      )}
    </div>
  )
}
