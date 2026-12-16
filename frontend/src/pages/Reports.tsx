import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Eye,
  FileText,
  FilterX,
  Loader2,
  Plus,
  RefreshCw,
  SearchX,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import type { Report, ReportStatus, Scan } from '@/types'
import { reportsService } from '@/services/reports'
import { scansService } from '@/services/scans'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useToast } from '@/context/ToastContext'
import { Card } from '@/components/ui/Card'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Select'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SeverityCounts } from '@/components/ui/SeverityCounts'
import { StatCard } from '@/components/ui/StatCard'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Modal } from '@/components/ui/Modal'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { getErrorMessage } from '@/utils/errors'
import {
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  getHostname,
} from '@/utils/format'
import { cn } from '@/utils/cn'

const PAGE_SIZE = 6

const STATUS_OPTIONS: { value: ReportStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'ready', label: 'Ready' },
  { value: 'generating', label: 'Generating' },
  { value: 'failed', label: 'Failed' },
]

interface ReportsData {
  reports: Report[]
  scans: Scan[]
}

export function ReportsPage() {
  const toast = useToast()
  const { data, loading, error, reload } = useAsyncData<ReportsData>(async () => {
    const [reports, scans] = await Promise.all([reportsService.list(), scansService.list()])
    return { reports, scans }
  }, [])

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ReportStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Report | null>(null)
  const [retryingId, setRetryingId] = useState<string | null>(null)

  const reports = data?.reports ?? []
  const scans = useMemo(() => data?.scans ?? [], [data])
  const scanById = useMemo(() => new Map(scans.map((scan) => [scan.id, scan])), [scans])
  const completedScans = useMemo(
    () => scans.filter((scan) => scan.status === 'completed'),
    [scans],
  )

  useEffect(() => {
    setPage(1)
  }, [query, status])

  const filteredReports = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return reports.filter((report) => {
      if (status !== 'all' && report.status !== status) return false
      if (!normalized) return true
      const scanName = scanById.get(report.scanId)?.name ?? ''
      return (
        report.name.toLowerCase().includes(normalized) ||
        scanName.toLowerCase().includes(normalized) ||
        report.id.toLowerCase().includes(normalized)
      )
    })
  }, [reports, query, status, scanById])

  const pageCount = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE))
  const visibleReports = filteredReports.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  const readyCount = reports.filter((report) => report.status === 'ready').length
  const failedCount = reports.filter((report) => report.status === 'failed').length
  const hasFilters = Boolean(query.trim()) || status !== 'all'

  const resetFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const retryReport = async (report: Report) => {
    setRetryingId(report.id)
    try {
      await reportsService.regenerate(report.id)
      toast.success('Report regenerated', `${report.name} is ready to preview again.`)
      reload()
    } catch (retryError) {
      toast.error('Report could not be regenerated', getErrorMessage(retryError))
    } finally {
      setRetryingId(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    await reportsService.delete(deleteTarget.id)
    setDeleteTarget(null)
    toast.success('Report deleted', `${deleteTarget.name} was removed from this demo workspace.`)
    reload()
  }

  const handleCreated = (reportName: string) => {
    toast.success(
      'Report ready',
      `${reportName} was generated from sample scan data. No PDF was downloaded automatically.`,
    )
    setCreateOpen(false)
    reload()
  }

  if (loading && !data) return <ReportsSkeleton />

  if (error) {
    return (
      <ErrorState
        title="Reports could not be loaded"
        message={error}
        onRetry={reload}
        className="mt-2"
      />
    )
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-[11px] font-medium text-muted">Assessment deliverables</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Reports</h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
            Generate a shareable report from a completed scan, preview it in the browser, and
            print or save it as a PDF.
          </p>
        </div>
        <Button
          onClick={() => setCreateOpen(true)}
          disabled={completedScans.length === 0}
          title={
            completedScans.length === 0
              ? 'Reports can be generated from completed scans only.'
              : undefined
          }
          className="self-start"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create report
        </Button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <StatCard
          label="Reports"
          value={reports.length}
          icon={FileText}
          hint={`${readyCount} ready to preview`}
          tone="primary"
        />
        <StatCard
          label="Ready"
          value={readyCount}
          icon={ShieldCheck}
          hint="Available for review and print"
          tone="success"
        />
        <StatCard
          label="Needs attention"
          value={failedCount}
          icon={AlertTriangle}
          hint="Failed generation can be retried"
          tone={failedCount > 0 ? 'critical' : 'neutral'}
          className="col-span-2 xl:col-span-1"
        />
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="border-b border-line p-4 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search reports by name, scan, or ID…"
              ariaLabel="Search reports"
              className="sm:max-w-sm"
            />
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value as ReportStatus | 'all')}
              aria-label="Filter by report status"
              containerClassName="sm:ml-auto sm:w-44"
              className="h-9 text-xs"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          {hasFilters ? (
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-[11px] text-muted">
                {formatNumber(filteredReports.length)} of {formatNumber(reports.length)} reports
                match.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded text-[11px] font-medium text-primary hover:underline"
              >
                <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </button>
            </div>
          ) : null}
        </div>

        {loading ? (
          <ReportsListSkeleton />
        ) : filteredReports.length === 0 ? (
          <EmptyState
            icon={hasFilters ? SearchX : FileText}
            title={hasFilters ? 'No reports match these filters' : 'No reports yet'}
            description={
              hasFilters
                ? 'Try a different search term or status filter.'
                : 'Generate a report from a completed scan to preview findings and print a PDF-friendly document.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Reset filters
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                  disabled={completedScans.length === 0}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create report
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="divide-y divide-line">
              {visibleReports.map((report) => {
                const scan = scanById.get(report.scanId)
                return (
                  <ReportRow
                    key={report.id}
                    report={report}
                    scan={scan}
                    retrying={retryingId === report.id}
                    onRetry={() => void retryReport(report)}
                    onDelete={() => setDeleteTarget(report)}
                  />
                )
              })}
            </div>
            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
              totalItems={filteredReports.length}
              pageSize={PAGE_SIZE}
              itemLabel="reports"
            />
          </>
        )}
      </Card>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-[11px] leading-relaxed text-muted shadow-card">
        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        <p>
          Report preview uses your browser’s print dialog for PDF export. Choose{' '}
          <span className="font-medium text-ink">Save as PDF</span> as the destination. No file is
          uploaded or sent to a third party.
        </p>
      </div>

      <CreateReportModal
        open={createOpen}
        scans={completedScans}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete this report?"
        description={
          deleteTarget
            ? `${deleteTarget.name} will be removed from this demo workspace. The source scan and its findings will remain. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete report"
        cancelLabel="Keep report"
        tone="danger"
      />
    </div>
  )
}

function ReportRow({
  report,
  scan,
  retrying,
  onRetry,
  onDelete,
}: {
  report: Report
  scan: Scan | undefined
  retrying: boolean
  onRetry: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-50/50 sm:flex-row sm:items-center sm:px-5">
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
          report.status === 'failed'
            ? 'bg-red-50 text-critical'
            : report.status === 'generating'
              ? 'bg-blue-50 text-primary'
              : 'bg-slate-100 text-muted',
        )}
      >
        {report.status === 'generating' ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <FileText className="h-4 w-4" aria-hidden="true" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {report.status === 'ready' ? (
            <Link
              to={`/reports/${encodeURIComponent(report.id)}`}
              className="rounded text-[13px] font-semibold text-ink transition-colors hover:text-primary hover:underline"
            >
              {report.name}
            </Link>
          ) : (
            <span className="text-[13px] font-semibold text-ink">{report.name}</span>
          )}
          <Badge variant="neutral">v{report.version}</Badge>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-muted">
          {scan ? `${scan.name} · ${getHostname(scan.targetUrl)}` : 'Source scan unavailable'}
          {report.generatedAt ? ` · ${formatRelativeTime(report.generatedAt)}` : ''}
        </p>
        {report.status === 'failed' && report.failureReason ? (
          <p className="mt-1 flex items-start gap-1.5 text-[11px] leading-relaxed text-red-700">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            {report.failureReason}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-3 sm:w-44 sm:shrink-0">
        <div className="min-w-0">
          <SeverityCounts counts={report.findingSummary} />
          <p className="mt-1 text-[10px] text-subtle">
            {formatNumber(report.findingSummary.total)} total findings
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
        <div className="min-w-24">
          <StatusBadge status={report.status} />
          {report.generatedAt ? (
            <p className="mt-1 hidden text-[10px] text-subtle lg:block">
              {formatDateTime(report.generatedAt)}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5">
          {report.status === 'ready' ? (
            <Link
              to={`/reports/${encodeURIComponent(report.id)}`}
              className={buttonClasses('secondary', 'sm')}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Preview
            </Link>
          ) : report.status === 'failed' ? (
            <Button size="sm" variant="secondary" onClick={onRetry} isLoading={retrying}>
              {!retrying ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : null}
              Retry
            </Button>
          ) : (
            <span className="px-1.5 text-[11px] text-muted">Generating…</span>
          )}
          <button
            type="button"
            onClick={onDelete}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-critical"
            aria-label={`Delete ${report.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}

function CreateReportModal({
  open,
  scans,
  onClose,
  onCreated,
}: {
  open: boolean
  scans: Scan[]
  onClose: () => void
  onCreated: (reportName: string) => void
}) {
  const [name, setName] = useState('')
  const [scanId, setScanId] = useState('')
  const [nameError, setNameError] = useState<string | undefined>()
  const [scanError, setScanError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    const firstScan = scans[0]
    setScanId(firstScan?.id ?? '')
    setName(firstScan ? `${firstScan.name} — Security Report` : '')
    setNameError(undefined)
    setScanError(undefined)
    setFormError(null)
    setSubmitting(false)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const selectedScan = scans.find((scan) => scan.id === scanId)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextNameError =
      name.trim().length < 3 ? 'Enter a report name with at least 3 characters.' : undefined
    const nextScanError = scanId ? undefined : 'Select a completed scan.'
    setNameError(nextNameError)
    setScanError(nextScanError)
    if (nextNameError || nextScanError) return

    setSubmitting(true)
    setFormError(null)
    try {
      const report = await reportsService.create({ name: name.trim(), scanId })
      onCreated(report.name)
    } catch (createError) {
      setFormError(getErrorMessage(createError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={submitting ? () => undefined : onClose}
      title="Create security report"
      description="Generate a report from the findings of one completed scan."
      size="md"
      hideCloseButton={submitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-report-form"
            isLoading={submitting}
            disabled={scans.length === 0}
          >
            Generate report
          </Button>
        </>
      }
    >
      {scans.length === 0 ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
          A report requires a completed scan. Complete an authorized scan first, then return to
          this page.
        </div>
      ) : (
        <form id="create-report-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-800"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {formError}
            </div>
          ) : null}

          <Select
            label="Source scan"
            value={scanId}
            onChange={(event) => {
              setScanId(event.target.value)
              setScanError(undefined)
            }}
            error={scanError}
            required
          >
            {scans.map((scan) => (
              <option key={scan.id} value={scan.id}>
                {scan.name} · {getHostname(scan.targetUrl)}
              </option>
            ))}
          </Select>

          {selectedScan ? (
            <div className="rounded-lg border border-line bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-muted">
              <p className="font-medium text-ink">Report content</p>
              <p className="mt-1">
                {formatNumber(selectedScan.pagesCrawled)} pages crawled ·{' '}
                {selectedScan.startedAt ? formatDateTime(selectedScan.startedAt) : 'No date'} ·
                Finding data is read from this scan at generation time.
              </p>
            </div>
          ) : null}

          <Input
            label="Report name"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setNameError(undefined)
            }}
            placeholder="e.g. Production Web App - Security Assessment"
            maxLength={90}
            error={nameError}
            required
          />

          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-[11px] leading-relaxed text-blue-900">
            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>
              Demo mode creates a local sample report record. Open the preview to use your
              browser’s print or Save as PDF flow.
            </p>
          </div>
        </form>
      )}
    </Modal>
  )
}

function ReportsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading reports">
      <div className="space-y-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-4 w-full max-w-2xl" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-[110px] rounded-xl" />
        ))}
      </div>
      <Card className="mt-5 p-5">
        <Skeleton className="h-10 w-full max-w-sm" />
        <ReportsListSkeleton />
      </Card>
    </div>
  )
}

function ReportsListSkeleton() {
  return (
    <div className="divide-y divide-line" aria-busy="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-56 max-w-full" />
            <Skeleton className="h-2.5 w-40" />
          </div>
          <Skeleton className="hidden h-3 w-24 sm:block" />
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>
      ))}
    </div>
  )
}
