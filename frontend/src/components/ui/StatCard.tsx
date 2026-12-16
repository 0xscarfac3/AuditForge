import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/utils/cn'

type StatTone = 'primary' | 'critical' | 'high' | 'success' | 'neutral'

const TONE_STYLES: Record<StatTone, string> = {
  primary: 'bg-blue-50 text-primary',
  critical: 'bg-red-50 text-critical',
  high: 'bg-orange-50 text-high',
  success: 'bg-green-50 text-success',
  neutral: 'bg-slate-100 text-muted',
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = 'primary',
  className,
}: {
  label: string
  value: string | number
  icon: LucideIcon
  hint?: ReactNode
  tone?: StatTone
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-line bg-surface p-4 shadow-card sm:p-5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg', TONE_STYLES[tone])}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-ink">{value}</p>
      {hint ? <div className="mt-1 text-[11px] leading-relaxed text-muted">{hint}</div> : null}
    </div>
  )
}
