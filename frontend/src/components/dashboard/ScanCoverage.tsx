import { Link } from 'react-router-dom'
import { Gauge, Plus } from 'lucide-react'
import type { Scan } from '@/types'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { buttonClasses } from '@/components/ui/Button'
import { formatNumber, formatRelativeTime } from '@/utils/format'
import { cn } from '@/utils/cn'

const STATUS_COLORS = {
  completed: 'bg-success',
  failed: 'bg-critical',
  cancelled: 'bg-slate-400',
  scanning: 'bg-primary',
  queued: 'bg-medium',
} as const

export function ScanCoverage({ scans }: { scans: Scan[] }) {
  const total = scans.length
  const completed = scans.filter((scan) => scan.status === 'completed').length
  const failed = scans.filter((scan) => scan.status === 'failed').length
  const cancelled = scans.filter((scan) => scan.status === 'cancelled').length
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0
  const totalPages = scans.reduce((sum, scan) => sum + scan.pagesCrawled, 0)
  const totalRequests = scans.reduce((sum, scan) => sum + scan.requestsSent, 0)
  const latestScan = [...scans].sort(
    (first, second) =>
      new Date(second.startedAt).getTime() - new Date(first.startedAt).getTime(),
  )[0]

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div>
          <CardTitle>Scan coverage</CardTitle>
          <CardDescription>Completion and crawl totals across all runs.</CardDescription>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-primary">
          <Gauge className="h-4 w-4" aria-hidden="true" />
        </span>
      </CardHeader>

      <div className="flex-1 p-5 sm:p-6">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-2xl font-semibold tracking-tight text-ink">{completionRate}%</p>
            <p className="mt-0.5 text-[11px] text-muted">scans completed successfully</p>
          </div>
          <p className="text-[11px] text-muted">
            {completed} of {total}
          </p>
        </div>

        <div
          className="mt-3 flex h-2 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={completionRate}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Scan completion rate"
        >
          <span className="bg-success" style={{ width: `${(completed / Math.max(total, 1)) * 100}%` }} />
          <span className="bg-critical" style={{ width: `${(failed / Math.max(total, 1)) * 100}%` }} />
          <span
            className="bg-slate-300"
            style={{ width: `${(cancelled / Math.max(total, 1)) * 100}%` }}
          />
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-line py-4">
          <div>
            <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">Completed</dt>
            <dd className="mt-1 text-sm font-semibold text-ink">{completed}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">Pages</dt>
            <dd className="mt-1 text-sm font-semibold text-ink">{formatNumber(totalPages)}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">Requests</dt>
            <dd className="mt-1 text-sm font-semibold text-ink">{formatNumber(totalRequests)}</dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          {(['completed', 'failed', 'cancelled'] as const).map((status) => (
            <span key={status} className="flex items-center gap-1.5 text-[11px] text-muted capitalize">
              <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_COLORS[status])} aria-hidden="true" />
              {status} {status === 'completed' ? completed : status === 'failed' ? failed : cancelled}
            </span>
          ))}
        </div>

        {latestScan ? (
          <p className="mt-4 text-[11px] leading-relaxed text-muted">
            Latest run: <span className="font-medium text-ink">{latestScan.name}</span> ·{' '}
            {formatRelativeTime(latestScan.startedAt)}
          </p>
        ) : null}
      </div>

      <div className="border-t border-line p-4 sm:px-5">
        <div className="flex flex-wrap gap-2">
          <Link to="/scans/new" className={buttonClasses('secondary', 'sm', 'flex-1')}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New scan
          </Link>
          <Link to="/scans" className={buttonClasses('ghost', 'sm', 'flex-1')}>
            Scan history
          </Link>
        </div>
      </div>
    </Card>
  )
}
