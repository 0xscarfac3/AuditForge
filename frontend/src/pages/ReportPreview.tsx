import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Printer,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import type { ReportPreview, Vulnerability } from '@/types'
import { reportsService } from '@/services/reports'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useToast } from '@/context/ToastContext'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { Badge } from '@/components/ui/Badge'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { getErrorMessage } from '@/utils/errors'
import {
  SEVERITIES,
  SEVERITY_COLORS,
  SEVERITY_LABELS,
  SEVERITY_RANK,
  totalCount,
} from '@/utils/severity'
import { getScanModeLabel } from '@/utils/scan-options'
import {
  formatDateTime,
  formatDuration,
  formatNumber,
  getHostname,
  pluralize,
} from '@/utils/format'

export function ReportPreviewPage() {
  const { reportId } = useParams<{ reportId: string }>()
  const id = reportId ?? ''
  const toast = useToast()
  const { data, loading, error, reload } = useAsyncData<ReportPreview>(
    () => reportsService.getPreview(id),
    [id],
  )
  const [regenerating, setRegenerating] = useState(false)

  const regenerate = async () => {
    if (!data || regenerating) return
    setRegenerating(true)
    try {
      await reportsService.regenerate(data.report.id)
      toast.success('Report regenerated', 'The updated sample report is ready to preview.')
      reload()
    } catch (regenerateError) {
      toast.error('Report could not be regenerated', getErrorMessage(regenerateError))
    } finally {
      setRegenerating(false)
    }
  }

  if (loading && !data) return <ReportPreviewSkeleton />

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl">
        <ErrorState
          title="Report preview unavailable"
          message={error ?? 'This report or its source scan is no longer available.'}
          onRetry={reload}
          action={
            <Link to="/reports" className={buttonClasses('secondary', 'sm')}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to reports
            </Link>
          }
        />
      </div>
    )
  }

  const { report } = data

  if (report.status !== 'ready') {
    return (
      <div className="mx-auto max-w-2xl">
        <Link
          to="/reports"
          className="no-print inline-flex items-center gap-1.5 rounded text-[11px] font-medium text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to reports
        </Link>
        <Card className="mt-3">
          <div className="p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-critical ring-1 ring-red-200">
              {report.status === 'generating' ? (
                <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <h1 className="mt-4 text-lg font-semibold text-ink">
              {report.status === 'generating' ? 'Report is still generating' : 'Report generation failed'}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              {report.failureReason ??
                'The report is not ready to preview yet. Try again in a moment or regenerate it.'}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              {report.status === 'failed' ? (
                <Button onClick={() => void regenerate()} isLoading={regenerating}>
                  {!regenerating ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null}
                  Retry generation
                </Button>
              ) : null}
              <Link to="/reports" className={buttonClasses('secondary', 'md')}>
                Back to reports
              </Link>
            </div>
            <p className="mt-5 text-[11px] text-muted">
              Demo mode: regeneration updates a local sample report record.
            </p>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <div className="no-print flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 rounded text-[11px] font-medium text-muted transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to reports
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={report.status} />
            <Badge variant="neutral">Version {report.version}</Badge>
            <Badge variant="warning">Demo dataset</Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <p className="hidden max-w-48 text-right text-[10px] leading-relaxed text-subtle lg:block">
            Choose “Save as PDF” in your browser’s print dialog.
          </p>
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / Save as PDF
          </Button>
        </div>
      </div>

      <ReportDocument preview={data} />
    </div>
  )
}

function ReportDocument({ preview }: { preview: ReportPreview }) {
  const { report, scan, findings } = preview
  const sortedFindings = useMemo(
    () =>
      [...findings].sort(
        (first, second) =>
          SEVERITY_RANK[first.severity] - SEVERITY_RANK[second.severity] ||
          first.title.localeCompare(second.title),
      ),
    [findings],
  )
  const activeCritical = sortedFindings.filter(
    (finding) =>
      finding.severity === 'critical' &&
      finding.status !== 'resolved' &&
      finding.status !== 'false-positive',
  ).length
  const activeHigh = sortedFindings.filter(
    (finding) =>
      finding.severity === 'high' &&
      finding.status !== 'resolved' &&
      finding.status !== 'false-positive',
  ).length

  return (
    <article className="report-paper print-color-exact mx-auto mt-4 max-w-[900px] rounded-xl border border-line bg-surface p-6 shadow-card sm:p-9">
      <header className="flex flex-col justify-between gap-5 border-b-2 border-ink/85 pb-6 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm leading-tight font-semibold tracking-tight text-ink">
                AuditForge
              </span>
              <span className="block text-[9px] font-medium tracking-[0.12em] text-muted uppercase">
                Security assessment
              </span>
            </span>
          </div>
          <p className="mt-5 text-[10px] font-semibold tracking-[0.16em] text-primary uppercase">
            Web application security report
          </p>
          <h1 className="mt-1 text-2xl leading-tight font-semibold tracking-tight text-ink">
            {report.name}
          </h1>
          <p className="mt-1 font-mono text-[11px] break-all text-muted">{scan.targetUrl}</p>
        </div>
        <dl className="shrink-0 text-left text-[10px] text-muted sm:text-right">
          <div>
            <dt className="font-medium tracking-wide uppercase">Generated</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatDateTime(report.generatedAt)}
            </dd>
          </div>
          <div className="mt-2">
            <dt className="font-medium tracking-wide uppercase">Report version</dt>
            <dd className="mt-0.5 font-medium text-ink">v{report.version} · {report.id}</dd>
          </div>
          <div className="mt-2">
            <dt className="font-medium tracking-wide uppercase">Assessment</dt>
            <dd className="mt-0.5 font-medium text-ink">{scan.name}</dd>
          </div>
          <div className="mt-2 inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800">
            DEMO DATASET
          </div>
        </dl>
      </header>

      <section className="mt-6">
        <h2 className="text-[13px] font-semibold tracking-wide text-ink uppercase">
          Executive summary
        </h2>
        <div className="mt-2 space-y-2 text-[11px] leading-relaxed text-muted">
          <p>
            AuditForge assessed <span className="font-medium text-ink">{scan.name}</span> at{' '}
            <span className="font-mono text-[10px] text-ink">{scan.targetUrl}</span> using the{' '}
            {getScanModeLabel(scan.configuration.mode)} profile. The run crawled{' '}
            {formatNumber(scan.pagesCrawled)} pages, sent {formatNumber(scan.requestsSent)}{' '}
            requests, and recorded {pluralize(totalCount(report.findingSummary), 'finding')}.
          </p>
          <p>
            {activeCritical + activeHigh > 0
              ? `${activeCritical} critical and ${activeHigh} high-severity findings are not marked resolved or false positive. Prioritize those findings for human review and validation.`
              : 'No unresolved critical or high-severity findings are recorded in this report.'}{' '}
            Findings in this document are scanner-reported unless explicitly marked manually
            reviewed. Scanner observations are not proof of exploitability and must be validated
            in the affected application before remediation decisions are finalized.
          </p>
          <p>
            This preview uses the AuditForge sample dataset. It contains no live customer data and
            describes no live network traffic from this browser.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {SEVERITIES.map((severity) => (
            <div
              key={severity}
              className="rounded-lg border border-line px-3 py-2.5"
              style={{ borderTopColor: SEVERITY_COLORS[severity], borderTopWidth: '2px' }}
            >
              <p className="flex items-center gap-1.5 text-[9px] font-semibold tracking-wide text-muted uppercase">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: SEVERITY_COLORS[severity] }}
                  aria-hidden="true"
                />
                {SEVERITY_LABELS[severity]}
              </p>
              <p className="mt-1 text-lg leading-none font-semibold text-ink">
                {report.findingSummary[severity]}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 print-avoid-break">
        <h2 className="text-[13px] font-semibold tracking-wide text-ink uppercase">
          Scope and methodology
        </h2>
        <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2 border-y border-line py-3 text-[10px] sm:grid-cols-4">
          <ReportMeta label="Target" value={getHostname(scan.targetUrl)} />
          <ReportMeta label="Profile" value={getScanModeLabel(scan.configuration.mode)} />
          <ReportMeta label="Page limit" value={`${scan.configuration.maxPages} pages`} />
          <ReportMeta
            label="Session"
            value={scan.configuration.authenticated ? 'Authenticated' : 'Anonymous'}
          />
          <ReportMeta label="Started" value={formatDateTime(scan.startedAt)} />
          <ReportMeta label="Duration" value={formatDuration(scan.durationSeconds)} />
          <ReportMeta label="Pages crawled" value={formatNumber(scan.pagesCrawled)} />
          <ReportMeta label="Requests sent" value={formatNumber(scan.requestsSent)} />
        </dl>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {scan.configuration.checks.map((check) => (
            <span
              key={check}
              className="rounded border border-line px-1.5 py-0.5 text-[9px] font-medium text-muted"
            >
              {check}
            </span>
          ))}
        </div>
        <p className="mt-2.5 text-[10px] leading-relaxed text-muted">
          Checks were performed with bounded, non-destructive requests and the configured
          robots.txt preference
          {scan.configuration.respectRobotsTxt ? ' enabled' : ' disabled'}. Private address ranges
          and unapproved redirects are rejected by the backend SSRF guard. Results may be
          influenced by gateways, web application firewalls, and the test environment.
        </p>
      </section>

      <section className="mt-7">
        <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink/85 pb-2">
          <h2 className="text-[13px] font-semibold tracking-wide text-ink uppercase">
            Findings
          </h2>
          <p className="text-[10px] text-muted">
            {formatNumber(sortedFindings.length)} findings · ordered by severity
          </p>
        </div>

        {sortedFindings.length === 0 ? (
          <p className="mt-4 text-[11px] text-muted">
            No findings were recorded for this scan.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {sortedFindings.map((finding, index) => (
              <ReportFinding key={finding.id} finding={finding} index={index} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-7 print-avoid-break">
        <h2 className="text-[13px] font-semibold tracking-wide text-ink uppercase">
          Limitations and handling
        </h2>
        <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-muted">
          <li>
            Findings are automated observations, not confirmed exploits. Impact, compensating
            controls, and business context require human review.
          </li>
          <li>
            Evidence values may be redacted. AI-generated advisory content is intentionally not
            included in this report because it is not independently verified.
          </li>
          <li>
            This report may contain security-sensitive information. Store and share it only with
            authorized recipients under your organization’s handling policy.
          </li>
          <li>
            Re-test the affected flows after remediation and retain the original scan evidence
            for comparison.
          </li>
        </ul>
      </section>

      <footer className="mt-7 flex flex-col justify-between gap-2 border-t border-line pt-3 text-[9px] leading-relaxed text-subtle sm:flex-row sm:items-center">
        <p>
          AuditForge · Demo security assessment ·{' '}
          {report.generatedAt ? formatDateTime(report.generatedAt) : 'Not generated'}
        </p>
        <p>Only assess systems you are authorized to test.</p>
      </footer>
    </article>
  )
}

function ReportMeta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-medium tracking-wide text-muted uppercase">{label}</dt>
      <dd className="mt-0.5 truncate font-medium text-ink" title={value}>
        {value}
      </dd>
    </div>
  )
}

function ReportFinding({ finding, index }: { finding: Vulnerability; index: number }) {
  return (
    <article className="print-avoid-break rounded-lg border border-line p-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 text-[10px] font-semibold text-muted">
            {(index + 1).toString().padStart(2, '0')}
          </span>
          <div className="min-w-0">
            <h3 className="text-[13px] leading-snug font-semibold text-ink">{finding.title}</h3>
            <p className="mt-0.5 font-mono text-[9px] break-all text-muted">
              {finding.affectedUrl}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-8 sm:justify-end sm:pl-0">
          <SeverityBadge severity={finding.severity} />
          <StatusBadge status={finding.status} />
        </div>
      </div>

      <div className="mt-2.5 grid gap-x-5 gap-y-1 border-y border-line py-2 text-[9px] text-muted sm:grid-cols-4">
        <span>
          Category: <span className="font-medium text-ink">{finding.category}</span>
        </span>
        <span>
          CWE: <span className="font-mono font-medium text-ink">{finding.cwe ?? '—'}</span>
        </span>
        <span>
          Confidence: <span className="font-medium text-ink capitalize">{finding.confidence}</span>
        </span>
        <span>
          Verification:{' '}
          <span className="font-medium text-ink">
            {finding.verification === 'manually-reviewed' ? 'Manually reviewed' : 'Scanner-reported'}
          </span>
        </span>
      </div>

      <div className="mt-3 space-y-2.5">
        <p className="text-[10px] leading-relaxed text-muted">{finding.description}</p>
        <div>
          <h4 className="text-[9px] font-semibold tracking-wide text-ink uppercase">
            Scanner observation
          </h4>
          <p className="mt-1 rounded border border-line bg-slate-50 px-2.5 py-2 text-[10px] leading-relaxed text-muted">
            {finding.evidence.observed}
          </p>
        </div>
        <div>
          <h4 className="text-[9px] font-semibold tracking-wide text-ink uppercase">
            Recommended remediation
          </h4>
          <ul className="mt-1 space-y-1">
            {finding.remediation.map((item) => (
              <li
                key={item}
                className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted"
              >
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  )
}

function ReportPreviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading report preview">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-9 w-40" />
      </div>
      <div className="mx-auto mt-4 max-w-[900px] rounded-xl border border-line bg-surface p-9 shadow-card">
        <Skeleton className="h-10 w-52" />
        <Skeleton className="mt-4 h-7 w-3/4" />
        <Skeleton className="mt-2 h-3 w-1/2" />
        <Skeleton className="mt-8 h-4 w-40" />
        <Skeleton className="mt-3 h-3 w-full" />
        <Skeleton className="mt-2 h-3 w-full" />
        <Skeleton className="mt-2 h-3 w-4/5" />
        <div className="mt-6 grid grid-cols-5 gap-2">
          {SEVERITIES.map((severity) => (
            <Skeleton key={severity} className="h-16 rounded-lg" />
          ))}
        </div>
        <Skeleton className="mt-8 h-40 rounded-lg" />
        <Skeleton className="mt-4 h-40 rounded-lg" />
      </div>
    </div>
  )
}
