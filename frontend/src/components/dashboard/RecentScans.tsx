import { Link } from 'react-router-dom'
import { ArrowRight, ChevronRight, ScanSearch } from 'lucide-react'
import type { Scan } from '@/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { getHostname, formatRelativeTime, pluralize } from '@/utils/format'
import { totalCount } from '@/utils/severity'

export function RecentScans({ scans }: { scans: Scan[] }) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div>
          <CardTitle>Recent scan activity</CardTitle>
          <CardDescription>Latest scans across authorized workspace targets.</CardDescription>
        </div>
        <Link
          to="/scans"
          className="rounded text-xs font-medium text-primary transition-colors hover:text-primary-hover hover:underline"
        >
          View all
        </Link>
      </CardHeader>
      <div className="flex-1 divide-y divide-line">
        {scans.map((scan) => (
          <Link
            key={scan.id}
            to={`/scans?scan=${encodeURIComponent(scan.id)}`}
            className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50/70 sm:px-5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-muted group-hover:bg-surface group-hover:text-primary">
              <ScanSearch className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{scan.name}</span>
              <span className="mt-0.5 block truncate text-[11px] text-muted">
                {getHostname(scan.targetUrl)} · {pluralize(totalCount(scan.findingCounts), 'finding')}
              </span>
            </span>
            <span className="hidden shrink-0 text-right sm:block">
              <StatusBadge status={scan.status} />
              <span className="mt-1 block text-[10px] text-subtle">
                {formatRelativeTime(scan.startedAt)}
              </span>
            </span>
            <span className="shrink-0 sm:hidden">
              <StatusBadge status={scan.status} />
            </span>
            <ChevronRight
              className="hidden h-4 w-4 shrink-0 text-subtle sm:block"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>
      <div className="border-t border-line px-4 py-3 sm:px-5">
        <Link
          to="/scans"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-blue-50"
        >
          Review scan history
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  )
}
