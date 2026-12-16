import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Bug,
  FilterX,
  Plus,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react'
import type { Scan, Severity, Vulnerability, VulnerabilityStatus } from '@/types'
import { scansService } from '@/services/scans'
import { vulnerabilitiesService } from '@/services/vulnerabilities'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Card } from '@/components/ui/Card'
import { Button, buttonClasses } from '@/components/ui/Button'
import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import {
  CONFIDENCE_LABELS,
  SEVERITIES,
  SEVERITY_COLORS,
  SEVERITY_LABELS,
  SEVERITY_RANK,
  countSeverities,
} from '@/utils/severity'
import { formatRelativeTime, getHostname, getPathname, pluralize } from '@/utils/format'
import { cn } from '@/utils/cn'

const PAGE_SIZE = 10

type SortOption = 'severity' | 'newest' | 'oldest' | 'title'

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'severity', label: 'Highest severity' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title', label: 'Title A–Z' },
]

const STATUS_OPTIONS: { value: VulnerabilityStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'false-positive', label: 'False positive' },
]

interface VulnerabilitiesData {
  findings: Vulnerability[]
  scans: Scan[]
}

export function VulnerabilitiesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { data, loading, error, reload } = useAsyncData<VulnerabilitiesData>(async () => {
    const [findings, scans] = await Promise.all([
      vulnerabilitiesService.list(),
      scansService.list(),
    ])
    return { findings, scans }
  }, [])

  const severityParam = searchParams.get('severity')
  const selectedSeverity: Severity | 'all' = SEVERITIES.includes(severityParam as Severity)
    ? (severityParam as Severity)
    : 'all'
  const scanFilter = searchParams.get('scan')

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<VulnerabilityStatus | 'all'>('all')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState<SortOption>('severity')
  const [page, setPage] = useState(1)

  const findings = useMemo(() => data?.findings ?? [], [data])
  const scanName = useMemo(() => {
    if (!scanFilter || !data) return null
    return data.scans.find((scan) => scan.id === scanFilter)?.name ?? null
  }, [data, scanFilter])

  const scopeFindings = useMemo(
    () =>
      scanFilter ? findings.filter((finding) => finding.scanId === scanFilter) : findings,
    [findings, scanFilter],
  )

  const categories = useMemo(
    () => Array.from(new Set(scopeFindings.map((finding) => finding.category))).sort(),
    [scopeFindings],
  )
  const severityCounts = useMemo(() => countSeverities(scopeFindings), [scopeFindings])

  useEffect(() => {
    setPage(1)
  }, [query, status, category, sort, selectedSeverity, scanFilter])

  const filteredFindings = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const matching = scopeFindings.filter((finding) => {
      if (selectedSeverity !== 'all' && finding.severity !== selectedSeverity) return false
      if (status !== 'all' && finding.status !== status) return false
      if (category !== 'all' && finding.category !== category) return false
      if (!normalizedQuery) return true
      return (
        finding.title.toLowerCase().includes(normalizedQuery) ||
        finding.affectedUrl.toLowerCase().includes(normalizedQuery) ||
        finding.category.toLowerCase().includes(normalizedQuery) ||
        finding.description.toLowerCase().includes(normalizedQuery) ||
        (finding.cwe?.toLowerCase().includes(normalizedQuery) ?? false)
      )
    })

    return matching.sort((first, second) => {
      if (sort === 'newest') {
        return new Date(second.detectedAt).getTime() - new Date(first.detectedAt).getTime()
      }
      if (sort === 'oldest') {
        return new Date(first.detectedAt).getTime() - new Date(second.detectedAt).getTime()
      }
      if (sort === 'title') return first.title.localeCompare(second.title)
      const severityDifference = SEVERITY_RANK[first.severity] - SEVERITY_RANK[second.severity]
      if (severityDifference !== 0) return severityDifference
      return new Date(second.detectedAt).getTime() - new Date(first.detectedAt).getTime()
    })
  }, [scopeFindings, query, status, category, sort, selectedSeverity])

  const pageCount = Math.max(1, Math.ceil(filteredFindings.length / PAGE_SIZE))
  const visibleFindings = filteredFindings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  const setSeverity = (severity: Severity | 'all') => {
    const next = new URLSearchParams(searchParams)
    if (severity === 'all') next.delete('severity')
    else next.set('severity', severity)
    setSearchParams(next)
  }

  const clearScanFilter = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('scan')
    setSearchParams(next)
  }

  const hasFilters =
    Boolean(query.trim()) ||
    status !== 'all' ||
    category !== 'all' ||
    sort !== 'severity' ||
    selectedSeverity !== 'all' ||
    Boolean(scanFilter)

  const resetFilters = () => {
    setQuery('')
    setStatus('all')
    setCategory('all')
    setSort('severity')
    setPage(1)
    const next = new URLSearchParams(searchParams)
    next.delete('severity')
    next.delete('scan')
    setSearchParams(next)
  }

  if (loading && !data) return <VulnerabilitiesSkeleton />

  if (error) {
    return (
      <ErrorState
        title="Findings could not be loaded"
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
          <p className="text-[11px] font-medium text-muted">Scanner-reported results</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
            Vulnerabilities
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
            Triage findings by severity and status, then open the evidence before confirming
            impact. Scanner observations are not proof of exploitability.
          </p>
        </div>
        <Link to="/scans/new" className={buttonClasses('primary', 'md', 'self-start')}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New scan
        </Link>
      </div>

      {scanFilter ? (
        <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 leading-relaxed text-blue-900">
            <ScanSearch className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Showing findings from{' '}
              <span className="font-semibold">{scanName ?? scanFilter}</span>. This filter is
              applied to the sample dataset.
            </span>
          </p>
          <div className="flex shrink-0 items-center gap-2 pl-6 sm:pl-0">
            <Link
              to="/scans"
              className="rounded px-1.5 py-1 font-medium text-blue-800 hover:bg-surface/70"
            >
              Scan history
            </Link>
            <button
              type="button"
              onClick={clearScanFilter}
              className="rounded px-1.5 py-1 font-semibold text-primary hover:bg-surface"
            >
              Clear filter
            </button>
          </div>
        </div>
      ) : null}

      <Card className="mt-5 overflow-hidden">
        <div className="border-b border-line p-4 sm:p-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder="Search title, URL, category, or CWE…"
                ariaLabel="Search vulnerabilities"
                className="lg:max-w-sm"
              />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:ml-auto lg:flex">
                <Select
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as VulnerabilityStatus | 'all')
                  }
                  aria-label="Filter by finding status"
                  className="h-9 text-xs"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
                <Select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  aria-label="Filter by category"
                  className="h-9 text-xs"
                >
                  <option value="all">All categories</option>
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
                <Select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortOption)}
                  aria-label="Sort findings"
                  className="col-span-2 h-9 text-xs sm:col-span-1"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" aria-label="Filter by severity">
              <SeverityChip
                label="All severities"
                count={scopeFindings.length}
                selected={selectedSeverity === 'all'}
                onClick={() => setSeverity('all')}
              />
              {SEVERITIES.map((severity) => (
                <SeverityChip
                  key={severity}
                  label={SEVERITY_LABELS[severity]}
                  count={severityCounts[severity]}
                  color={SEVERITY_COLORS[severity]}
                  selected={selectedSeverity === severity}
                  onClick={() => setSeverity(severity)}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[11px] text-muted">
                <Bug className="h-3.5 w-3.5" aria-hidden="true" />
                {pluralize(filteredFindings.length, 'finding')} shown
                {selectedSeverity !== 'all' ? ` · ${SEVERITY_LABELS[selectedSeverity]} only` : ''}
              </p>
              {hasFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded text-[11px] font-medium text-primary hover:underline"
                >
                  <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear all filters
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {loading ? (
          <FindingsSkeleton />
        ) : filteredFindings.length === 0 ? (
          <EmptyState
            icon={hasFilters ? ShieldQuestion : ShieldCheck}
            title={
              hasFilters
                ? 'No findings match these filters'
                : 'No vulnerabilities in this workspace'
            }
            description={
              hasFilters
                ? 'Try clearing the severity, status, category, or search filters to see more findings.'
                : 'Completed scans will place scanner-reported findings here. The demo dataset currently has no findings.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Reset filters
                </Button>
              ) : (
                <Link to="/scans/new" className={buttonClasses('primary', 'sm')}>
                  <ScanSearch className="h-4 w-4" aria-hidden="true" />
                  Configure a scan
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="grid gap-3 p-4 sm:p-5 xl:grid-cols-2">
              {visibleFindings.map((finding) => (
                <FindingCard key={finding.id} finding={finding} />
              ))}
            </div>
            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
              totalItems={filteredFindings.length}
              pageSize={PAGE_SIZE}
              itemLabel="findings"
            />
          </>
        )}
      </Card>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-[11px] leading-relaxed text-muted shadow-card">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-medium" aria-hidden="true" />
        <p>
          Findings shown here are scanner-reported demo data unless marked reviewed. Validate
          each observation against the application before treating it as a confirmed
          vulnerability.
        </p>
      </div>
    </div>
  )
}

function SeverityChip({
  label,
  count,
  color,
  selected,
  onClick,
}: {
  label: string
  count: number
  color?: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors',
        selected
          ? 'border-primary bg-blue-50 text-primary'
          : 'border-line bg-surface text-muted hover:border-line-strong hover:bg-slate-50 hover:text-ink',
      )}
    >
      {color ? (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
      ) : null}
      {label}
      <span
        className={cn(
          'rounded px-1 py-px text-[10px] tabular-nums',
          selected ? 'bg-surface text-primary' : 'bg-slate-100 text-muted',
        )}
      >
        {count}
      </span>
    </button>
  )
}

function FindingCard({ finding }: { finding: Vulnerability }) {
  return (
    <Link
      to={`/vulnerabilities/${encodeURIComponent(finding.id)}`}
      className="group relative flex flex-col rounded-xl border border-line bg-surface p-4 transition-all hover:border-blue-200 hover:shadow-raised focus-visible:border-primary"
    >
      <div
        className="absolute top-4 bottom-4 left-0 w-0.5 rounded-r-full opacity-70"
        style={{ backgroundColor: SEVERITY_COLORS[finding.severity] }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <SeverityBadge severity={finding.severity} />
          <StatusBadge status={finding.status} />
        </div>
        <ArrowRight
          className="mt-1 h-4 w-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>

      <h3 className="mt-2.5 pr-2 text-[14px] leading-snug font-semibold text-ink group-hover:text-primary">
        {finding.title}
      </h3>

      <p className="mt-1 flex min-w-0 items-center gap-1 font-mono text-[11px] text-muted">
        <span className="truncate">{getHostname(finding.affectedUrl)}</span>
        <span className="shrink-0 truncate text-subtle">{getPathname(finding.affectedUrl)}</span>
      </p>

      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted">{finding.description}</p>

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line pt-3 text-[10px] text-muted">
        <span className="font-medium text-ink">{finding.category}</span>
        {finding.cwe ? <span className="font-mono">{finding.cwe}</span> : null}
        {finding.affectedParameter ? (
          <span className="max-w-[150px] truncate">
            Param: <span className="font-mono text-ink">{finding.affectedParameter}</span>
          </span>
        ) : null}
        <span>{CONFIDENCE_LABELS[finding.confidence]} confidence</span>
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {finding.verification === 'scanner-detected' ? (
            <Badge variant="neutral">Unverified</Badge>
          ) : (
            <Badge variant="success">Reviewed</Badge>
          )}
          <span>{formatRelativeTime(finding.detectedAt)}</span>
        </span>
      </div>
    </Link>
  )
}

function VulnerabilitiesSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading vulnerabilities">
      <div className="space-y-2">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 max-w-2xl w-full" />
      </div>
      <Card className="mt-5 p-5">
        <Skeleton className="h-10 w-full lg:max-w-sm" />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-7 w-24" />
          ))}
        </div>
        <FindingsSkeleton />
      </Card>
    </div>
  )
}

function FindingsSkeleton() {
  return (
    <div className="grid gap-3 p-4 sm:p-5 xl:grid-cols-2" aria-busy="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="rounded-xl border border-line p-4">
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-12" />
          </div>
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
          <Skeleton className="mt-3 h-3 w-full" />
          <Skeleton className="mt-1.5 h-3 w-4/5" />
          <div className="mt-4 flex justify-between border-t border-line pt-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      ))}
    </div>
  )
}
