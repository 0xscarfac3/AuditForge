import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowUpRight, Info, RefreshCw, ShieldAlert } from 'lucide-react'
import type { Scan } from '@/types'
import { Modal } from '@/components/ui/Modal'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SeverityCounts } from '@/components/ui/SeverityCounts'
import { Badge } from '@/components/ui/Badge'
import { buttonClasses } from '@/components/ui/Button'
import { getScanModeLabel } from '@/utils/scan-options'
import {
  formatDateTime,
  formatDuration,
  formatNumber,
  formatRelativeTime,
} from '@/utils/format'
import { totalCount } from '@/utils/severity'

export function ScanDetailModal({
  scan,
  open,
  onClose,
}: {
  scan: Scan | null
  open: boolean
  onClose: () => void
}) {
  const findings = scan ? totalCount(scan.findingCounts) : 0

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={scan?.name ?? 'Scan details'}
      description={scan?.targetUrl}
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonClasses('ghost', 'md')}>
            Close
          </button>
          {scan ? (
            <>
              <Link
                to={`/scans/new?target=${encodeURIComponent(scan.targetUrl)}`}
                className={buttonClasses('secondary', 'md')}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Rescan target
              </Link>
              <Link
                to={`/vulnerabilities?scan=${encodeURIComponent(scan.id)}`}
                className={buttonClasses('primary', 'md')}
              >
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                View findings
              </Link>
            </>
          ) : null}
        </>
      }
    >
      {scan ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={scan.status} />
            <Badge variant="neutral">{getScanModeLabel(scan.configuration.mode)} profile</Badge>
            <Badge variant="neutral">{formatNumber(findings)} findings</Badge>
            <span className="text-[11px] text-muted">
              Started {formatRelativeTime(scan.startedAt)}
            </span>
          </div>

          {scan.failureReason ? (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  {scan.status === 'cancelled' ? 'Scan cancelled' : 'Scan did not complete'}
                </p>
                <p className="mt-0.5">{scan.failureReason}</p>
              </div>
            </div>
          ) : null}

          <div>
            <h3 className="text-[13px] font-semibold text-ink">Finding breakdown</h3>
            <div className="mt-2 rounded-lg border border-line bg-slate-50/70 px-4 py-3.5">
              <SeverityCounts counts={scan.findingCounts} showZero emptyLabel="No findings reported" />
              <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
                Scanner-reported counts. Findings remain unverified until reviewed by your team.
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-[13px] font-semibold text-ink">Scan details</h3>
            <dl className="mt-2 grid gap-x-6 gap-y-3.5 rounded-lg border border-line p-4 sm:grid-cols-2">
              <DetailItem label="Target" value={scan.targetUrl} mono />
              <DetailItem label="Scan ID" value={scan.id} mono />
              <DetailItem label="Initiated by" value={scan.initiatedBy} />
              <DetailItem
                label="Completed"
                value={scan.completedAt ? formatDateTime(scan.completedAt) : 'Not completed'}
              />
              <DetailItem label="Started" value={formatDateTime(scan.startedAt)} />
              <DetailItem label="Duration" value={formatDuration(scan.durationSeconds)} />
              <DetailItem label="Pages crawled" value={formatNumber(scan.pagesCrawled)} />
              <DetailItem label="Requests sent" value={formatNumber(scan.requestsSent)} />
              <DetailItem
                label="Session"
                value={scan.configuration.authenticated ? 'Authenticated demo session' : 'Anonymous'}
              />
              <DetailItem
                label="robots.txt"
                value={scan.configuration.respectRobotsTxt ? 'Respected' : 'Not applied'}
              />
            </dl>
          </div>

          <div>
            <h3 className="text-[13px] font-semibold text-ink">Check categories</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {scan.configuration.checks.map((check) => (
                <Badge key={check} variant="neutral">
                  {check}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-[11px] leading-relaxed text-blue-900">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>
              Demo record. Re-running a scan opens the configuration form prefilled with this
              target; it does not copy scan data or send live traffic.
            </p>
          </div>

          <Link
            to={`/vulnerabilities?scan=${encodeURIComponent(scan.id)}`}
            className="inline-flex items-center gap-1 rounded text-xs font-medium text-primary hover:underline"
          >
            Browse findings from this scan
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <p className="text-sm text-muted">That scan is no longer available.</p>
      )}
    </Modal>
  )
}

function DetailItem({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">{label}</dt>
      <dd
        className={mono ? 'mt-1 truncate font-mono text-[11px] text-ink' : 'mt-1 text-xs text-ink'}
        title={value}
      >
        {value}
      </dd>
    </div>
  )
}
