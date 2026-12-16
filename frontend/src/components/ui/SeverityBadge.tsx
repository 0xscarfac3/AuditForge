import type { Severity } from '@/types'
import { SEVERITY_LABELS } from '@/utils/severity'
import { cn } from '@/utils/cn'

const SEVERITY_STYLES: Record<Severity, string> = {
  critical: 'bg-red-50 text-red-700 ring-red-200',
  high: 'bg-orange-50 text-orange-800 ring-orange-200',
  medium: 'bg-amber-50 text-amber-800 ring-amber-200',
  low: 'bg-blue-50 text-blue-700 ring-blue-200',
  informational: 'bg-slate-100 text-slate-600 ring-slate-200',
}

const DOT_STYLES: Record<Severity, string> = {
  critical: 'bg-critical',
  high: 'bg-high',
  medium: 'bg-medium',
  low: 'bg-low',
  informational: 'bg-info',
}

export function SeverityBadge({
  severity,
  className,
  showDot = true,
}: {
  severity: Severity
  className?: string
  showDot?: boolean
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ring-1 ring-inset',
        SEVERITY_STYLES[severity],
        className,
      )}
    >
      {showDot ? (
        <span
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', DOT_STYLES[severity])}
          aria-hidden="true"
        />
      ) : null}
      {SEVERITY_LABELS[severity]}
    </span>
  )
}
