import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  FileText,
  LayoutDashboard,
  ScanSearch,
  SearchX,
  Settings,
  ShieldAlert,
  Sparkles,
  Bug,
  History,
} from 'lucide-react'
import type { Report, Scan, Vulnerability } from '@/types'
import { scansService } from '@/services/scans'
import { vulnerabilitiesService } from '@/services/vulnerabilities'
import { reportsService } from '@/services/reports'
import { SearchInput } from '@/components/ui/SearchInput'
import { Modal } from '@/components/ui/Modal'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { EmptyState } from '@/components/ui/EmptyState'
import { getHostname, formatShortDate } from '@/utils/format'
import { SEVERITY_RANK } from '@/utils/severity'

interface SearchDialogProps {
  open: boolean
  onClose: () => void
}

interface SearchData {
  scans: Scan[]
  vulnerabilities: Vulnerability[]
  reports: Report[]
}

const QUICK_LINKS = [
  { label: 'Dashboard', description: 'Security overview and recent activity', to: '/dashboard', icon: LayoutDashboard },
  { label: 'New scan', description: 'Configure an authorized target', to: '/scans/new', icon: ScanSearch },
  { label: 'Scan history', description: 'Review previous scan runs', to: '/scans', icon: History },
  { label: 'Vulnerabilities', description: 'Browse all scanner findings', to: '/vulnerabilities', icon: Bug },
  { label: 'AI analysis', description: 'Open evidence-based explanations', to: '/ai-analysis', icon: Sparkles },
  { label: 'Reports', description: 'Preview and export PDF reports', to: '/reports', icon: FileText },
  { label: 'Settings', description: 'Profile, security, and AI configuration', to: '/settings', icon: Settings },
]

function resultRowClasses(): string {
  return 'group flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-50 focus-visible:bg-slate-50'
}

export function SearchDialog({ open, onClose }: SearchDialogProps) {
  const [query, setQuery] = useState('')
  const [data, setData] = useState<SearchData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) {
      setQuery('')
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    Promise.all([
      scansService.list(),
      vulnerabilitiesService.list(),
      reportsService.list(),
    ])
      .then(([scans, vulnerabilities, reports]) => {
        if (cancelled) return
        setData({ scans, vulnerabilities, reports })
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Search data could not be loaded. Please try again.',
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, reloadKey])

  const normalizedQuery = query.trim().toLowerCase()

  const results = useMemo(() => {
    if (!data) {
      return { scans: [], vulnerabilities: [], reports: [], pages: [] }
    }
    if (!normalizedQuery) {
      return { scans: [], vulnerabilities: [], reports: [], pages: [] }
    }

    const scans = data.scans
      .filter(
        (scan) =>
          scan.name.toLowerCase().includes(normalizedQuery) ||
          scan.targetUrl.toLowerCase().includes(normalizedQuery),
      )
      .slice(0, 4)

    const vulnerabilities = data.vulnerabilities
      .filter(
        (finding) =>
          finding.title.toLowerCase().includes(normalizedQuery) ||
          finding.affectedUrl.toLowerCase().includes(normalizedQuery) ||
          finding.category.toLowerCase().includes(normalizedQuery) ||
          finding.severity.includes(normalizedQuery),
      )
      .sort((first, second) => SEVERITY_RANK[first.severity] - SEVERITY_RANK[second.severity])
      .slice(0, 5)

    const reports = data.reports
      .filter((report) => report.name.toLowerCase().includes(normalizedQuery))
      .slice(0, 3)

    const pages = QUICK_LINKS.filter(
      (page) =>
        page.label.toLowerCase().includes(normalizedQuery) ||
        page.description.toLowerCase().includes(normalizedQuery),
    ).slice(0, 4)

    return { scans, vulnerabilities, reports, pages }
  }, [data, normalizedQuery])

  const criticalFindings = useMemo(
    () =>
      data?.vulnerabilities
        .filter(
          (finding) =>
            finding.severity === 'critical' &&
            finding.status !== 'resolved' &&
            finding.status !== 'false-positive',
        )
        .slice(0, 3) ?? [],
    [data],
  )

  const resultCount =
    results.scans.length + results.vulnerabilities.length + results.reports.length + results.pages.length

  const close = () => {
    onClose()
    setQuery('')
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Search AuditForge"
      description="Find scans, findings, reports, and workspace pages."
      size="lg"
      initialFocusRef={inputRef}
      bodyClassName="px-3 pb-3 sm:px-4 sm:pb-4"
    >
      <SearchInput
        value={query}
        onChange={setQuery}
        inputRef={inputRef}
        placeholder="Search scans, findings, reports…"
        ariaLabel="Search scans, findings, reports, and pages"
      />

      <div className="mt-2 min-h-[220px]" aria-live="polite">
        {loading ? (
          <div className="space-y-2 p-3" aria-busy="true" aria-label="Loading search data">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : error ? (
          <ErrorState
            title="Search is unavailable"
            message={error}
            onRetry={() => setReloadKey((key) => key + 1)}
            className="m-3"
          />
        ) : !normalizedQuery ? (
          <div className="p-1">
            <p className="px-3 py-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
              Quick links
            </p>
            <div className="grid gap-0.5 sm:grid-cols-2">
              {QUICK_LINKS.map((page) => {
                const Icon = page.icon
                return (
                  <Link key={page.to} to={page.to} onClick={close} className={resultRowClasses()}>
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-muted group-hover:bg-surface group-hover:text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-ink">{page.label}</span>
                      <span className="block truncate text-xs text-muted">{page.description}</span>
                    </span>
                  </Link>
                )
              })}
            </div>

            {criticalFindings.length > 0 ? (
              <div className="mt-3 border-t border-line pt-2">
                <p className="px-3 py-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
                  Needs attention
                </p>
                {criticalFindings.map((finding) => (
                  <Link
                    key={finding.id}
                    to={`/vulnerabilities/${finding.id}`}
                    onClick={close}
                    className={resultRowClasses()}
                  >
                    <SeverityBadge severity={finding.severity} className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {finding.title}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {getHostname(finding.affectedUrl)}
                      </span>
                    </span>
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-subtle" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        ) : resultCount === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No matches found"
            description={`Nothing matched “${query.trim()}”. Try a target hostname, finding title, or report name.`}
          />
        ) : (
          <div className="space-y-3 p-1">
            <p className="px-3 pt-1 text-xs text-muted">
              {resultCount} {resultCount === 1 ? 'result' : 'results'}
            </p>

            {results.pages.length > 0 ? (
              <SearchSection title="Pages">
                {results.pages.map((page) => {
                  const Icon = page.icon
                  return (
                    <Link key={page.to} to={page.to} onClick={close} className={resultRowClasses()}>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-muted">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium text-ink">{page.label}</span>
                        <span className="block truncate text-xs text-muted">{page.description}</span>
                      </span>
                    </Link>
                  )
                })}
              </SearchSection>
            ) : null}

            {results.scans.length > 0 ? (
              <SearchSection title="Scans">
                {results.scans.map((scan) => (
                  <Link
                    key={scan.id}
                    to={`/scans?scan=${encodeURIComponent(scan.id)}`}
                    onClick={close}
                    className={resultRowClasses()}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-primary">
                      <ScanSearch className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">{scan.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {getHostname(scan.targetUrl)} · {formatShortDate(scan.startedAt)}
                      </span>
                    </span>
                    <StatusBadge status={scan.status} className="mt-0.5" />
                  </Link>
                ))}
              </SearchSection>
            ) : null}

            {results.vulnerabilities.length > 0 ? (
              <SearchSection title="Vulnerabilities">
                {results.vulnerabilities.map((finding) => (
                  <Link
                    key={finding.id}
                    to={`/vulnerabilities/${finding.id}`}
                    onClick={close}
                    className={resultRowClasses()}
                  >
                    <SeverityBadge severity={finding.severity} className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {finding.title}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {getHostname(finding.affectedUrl)}
                      </span>
                    </span>
                    <ShieldAlert
                      className="mt-1 h-3.5 w-3.5 shrink-0 text-subtle"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </SearchSection>
            ) : null}

            {results.reports.length > 0 ? (
              <SearchSection title="Reports">
                {results.reports.map((report) => (
                  <Link
                    key={report.id}
                    to={`/reports/${report.id}`}
                    onClick={close}
                    className={resultRowClasses()}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-muted">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {report.name}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {report.findingSummary.total} findings ·{' '}
                        {report.generatedAt ? formatShortDate(report.generatedAt) : 'Pending'}
                      </span>
                    </span>
                    <StatusBadge status={report.status} className="mt-0.5" />
                  </Link>
                ))}
              </SearchSection>
            ) : null}
          </div>
        )}
      </div>
    </Modal>
  )
}

function SearchSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="px-3 py-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
        {title}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  )
}
