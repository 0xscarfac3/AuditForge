import type { SeverityCounts as SeverityCountsRecord } from '@/types'
import { SEVERITIES, SEVERITY_COLORS, SEVERITY_LABELS, totalCount } from '@/utils/severity'
import { cn } from '@/utils/cn'

export function SeverityCounts({
  counts,
  className,
  emptyLabel = 'No findings',
  showZero = false,
}: {
  counts: SeverityCountsRecord
  className?: string
  emptyLabel?: string
  showZero?: boolean
}) {
  const total = totalCount(counts)
  if (total === 0 && !showZero) {
    return <span className={cn('text-[11px] text-subtle', className)}>{emptyLabel}</span>
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      {SEVERITIES.filter((severity) => showZero || counts[severity] > 0).map((severity) => (
        <span
          key={severity}
          className="inline-flex items-center gap-1.5 text-[11px] leading-none text-muted"
          title={`${counts[severity]} ${SEVERITY_LABELS[severity].toLowerCase()}`}
        >
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: SEVERITY_COLORS[severity] }}
            aria-hidden="true"
          />
          <span className="font-medium text-ink">{counts[severity]}</span>
          <span className="sr-only">{SEVERITY_LABELS[severity]}</span>
        </span>
      ))}
    </div>
  )
}
