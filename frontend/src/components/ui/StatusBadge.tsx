import type { ReportStatus, ScanStatus, VulnerabilityStatus } from '@/types'
import { cn } from '@/utils/cn'

type AnyStatus = ScanStatus | VulnerabilityStatus | ReportStatus

const STATUS_CONFIG: Record<
  AnyStatus,
  { label: string; className: string; dotClassName: string; pulse?: boolean }
> = {
  queued: {
    label: 'Queued',
    className: 'bg-amber-50 text-amber-800 ring-amber-200',
    dotClassName: 'bg-medium',
  },
  scanning: {
    label: 'Scanning',
    className: 'bg-blue-50 text-blue-700 ring-blue-200',
    dotClassName: 'bg-primary',
    pulse: true,
  },
  completed: {
    label: 'Completed',
    className: 'bg-green-50 text-green-700 ring-green-200',
    dotClassName: 'bg-success',
  },
  failed: {
    label: 'Failed',
    className: 'bg-red-50 text-red-700 ring-red-200',
    dotClassName: 'bg-critical',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-slate-100 text-slate-600 ring-slate-200',
    dotClassName: 'bg-info',
  },
  open: {
    label: 'Open',
    className: 'bg-orange-50 text-orange-800 ring-orange-200',
    dotClassName: 'bg-high',
  },
  'in-progress': {
    label: 'In progress',
    className: 'bg-blue-50 text-blue-700 ring-blue-200',
    dotClassName: 'bg-primary',
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-green-50 text-green-700 ring-green-200',
    dotClassName: 'bg-success',
  },
  'false-positive': {
    label: 'False positive',
    className: 'bg-slate-100 text-slate-600 ring-slate-200',
    dotClassName: 'bg-info',
  },
  ready: {
    label: 'Ready',
    className: 'bg-green-50 text-green-700 ring-green-200',
    dotClassName: 'bg-success',
  },
  generating: {
    label: 'Generating',
    className: 'bg-blue-50 text-blue-700 ring-blue-200',
    dotClassName: 'bg-primary',
    pulse: true,
  },
}

export function StatusBadge({
  status,
  className,
}: {
  status: AnyStatus
  className?: string
}) {
  const config = STATUS_CONFIG[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ring-1 ring-inset',
        config.className,
        className,
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 shrink-0 rounded-full',
          config.dotClassName,
          config.pulse && 'animate-pulse',
        )}
        aria-hidden="true"
      />
      {config.label}
    </span>
  )
}
