import { Link } from 'react-router-dom'
import { ArrowRight, Bug, ChevronRight } from 'lucide-react'
import type { Vulnerability } from '@/types'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { getHostname, formatRelativeTime } from '@/utils/format'

export function RecentFindings({ findings }: { findings: Vulnerability[] }) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div>
          <CardTitle>Recent vulnerability findings</CardTitle>
          <CardDescription>Scanner-reported findings ordered by detection time.</CardDescription>
        </div>
        <Link
          to="/vulnerabilities"
          className="rounded text-xs font-medium text-primary transition-colors hover:text-primary-hover hover:underline"
        >
          View all
        </Link>
      </CardHeader>

      {findings.length === 0 ? (
        <EmptyState
          icon={Bug}
          title="No findings yet"
          description="Complete a scan to populate this list with scanner-reported findings."
        />
      ) : (
        <div className="flex-1 divide-y divide-line">
          {findings.map((finding) => (
            <Link
              key={finding.id}
              to={`/vulnerabilities/${finding.id}`}
              className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50/70 sm:px-5"
            >
              <span className="shrink-0">
                <SeverityBadge severity={finding.severity} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-ink group-hover:text-primary">
                  {finding.title}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
                  <span className="truncate">{getHostname(finding.affectedUrl)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(finding.detectedAt)}</span>
                </span>
              </span>
              <span className="hidden shrink-0 md:block">
                <StatusBadge status={finding.status} />
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-subtle" aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}

      <div className="border-t border-line px-4 py-3 sm:px-5">
        <Link
          to="/vulnerabilities"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-blue-50"
        >
          Open vulnerability workspace
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  )
}
