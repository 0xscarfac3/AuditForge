import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  Eye,
  History,
  MoreHorizontal,
  Plus,
  Radar,
  RefreshCw,
  ScanSearch,
  SearchX,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react'
import type { Scan, ScanStatus } from '@/types'
import { scansService } from '@/services/scans'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useToast } from '@/context/ToastContext'
import { Card } from '@/components/ui/Card'
import { Button, buttonClasses } from '@/components/ui/Button'
import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Select'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SeverityCounts } from '@/components/ui/SeverityCounts'
import { StatCard } from '@/components/ui/StatCard'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table'
import { Dropdown, DropdownItem } from '@/components/ui/Dropdown'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { ScanDetailModal } from '@/components/scans/ScanDetailModal'
import { SCAN_MODE_OPTIONS, getScanModeLabel } from '@/utils/scan-options'
import {
  formatDateTime,
  formatDuration,
  formatNumber,
  formatRelativeTime,
  getHostname,
} from '@/utils/format'
import { totalCount } from '@/utils/severity'
import { cn } from '@/utils/cn'

const PAGE_SIZE = 8

const STATUS_OPTIONS: { value: ScanStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'scanning', label: 'Scanning' },
  { value: 'queued', label: 'Queued' },
]

type SortOption = 'newest' | 'oldest' | 'name' | 'findings'

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'findings', label: 'Most findings' },
  { value: 'name', label: 'Name A–Z' },
]

function scanSortValue(scan: Scan): number {
  return new Date(scan.startedAt).getTime()
}

export function ScanHistoryPage() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const { data, loading, error, reload } = useAsyncData<Scan[]>(() => scansService.list(), [])

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ScanStatus | 'all'>('all')
  const [mode, setMode] = useState('all')
  const [sort, setSort] = useState<SortOption>('newest')
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState<Scan | null>(null)

  const scans = useMemo(() => data ?? [], [data])
  const openScanId = searchParams.get('scan')
  const openScan = useMemo(
    () => scans.find((scan) => scan.id === openScanId) ?? null,
    [scans, openScanId],
  )

  useEffect(() => {
    setPage(1)
  }, [query, status, mode, sort])

  useEffect(() => {
    if (!data || !openScanId || openScan) return
    toast.info('Scan unavailable', 'That scan may have been removed from the demo workspace.')
    const next = new URLSearchParams(searchParams)
    next.delete('scan')
    setSearchParams(next, { replace: true })
  }, [data, openScanId, openScan, searchParams, setSearchParams, toast])

  const filteredScans = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const matching = scans.filter((scan) => {
      if (status !== 'all' && scan.status !== status) return false
      if (mode !== 'all' && scan.configuration.mode !== mode) return false
      if (!normalizedQuery) return true
      return (
        scan.name.toLowerCase().includes(normalizedQuery) ||
        scan.targetUrl.toLowerCase().includes(normalizedQuery) ||
        scan.initiatedBy.toLowerCase().includes(normalizedQuery) ||
        scan.id.toLowerCase().includes(normalizedQuery)
      )
    })

    return matching.sort((first, second) => {
      if (sort === 'oldest') return scanSortValue(first) - scanSortValue(second)
      if (sort === 'name') return first.name.localeCompare(second.name)
      if (sort === 'findings') {
        return totalCount(second.findingCounts) - totalCount(first.findingCounts)
      }
      return scanSortValue(second) - scanSortValue(first)
    })
  }, [scans, query, status, mode, sort])

  const pageCount = Math.max(1, Math.ceil(filteredScans.length / PAGE_SIZE))
  const visibleScans = filteredScans.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  const completedCount = scans.filter((scan) => scan.status === 'completed').length
  const failedCount = scans.filter((scan) => scan.status === 'failed').length
  const findingTotal = scans.reduce((sum, scan) => sum + totalCount(scan.findingCounts), 0)
  const hasFilters = Boolean(query.trim()) || status !== 'all' || mode !== 'all' || sort !== 'newest'

  const openDetails = (scan: Scan) => {
    const next = new URLSearchParams(searchParams)
    next.set('scan', scan.id)
    setSearchParams(next)
  }

  const closeDetails = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('scan')
    setSearchParams(next, { replace: true })
  }

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
    setMode('all')
    setSort('newest')
    setPage(1)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    await scansService.delete(deleteTarget.id)
    if (openScanId === deleteTarget.id) closeDetails()
    setDeleteTarget(null)
    toast.success(
      'Scan deleted',
      `${deleteTarget.name} and its sample findings were removed from this demo workspace.`,
    )
    reload()
  }

  if (loading && !data) return <ScanHistorySkeleton />

  if (error) {
    return (
      <ErrorState
        title="Scan history could not be loaded"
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
          <p className="text-[11px] font-medium text-muted">Authorized assessment activity</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Scan history</h2>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted">
            Review completed runs, inspect failed or cancelled scans, and revisit the findings
            each run reported.
          </p>
        </div>
        <Link to="/scans/new" className={buttonClasses('primary', 'md', 'self-start')}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New scan
        </Link>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Total scans"
          value={scans.length}
          icon={Radar}
          hint={`${scans.filter((scan) => scan.status === 'scanning' || scan.status === 'queued').length} active or queued`}
          tone="primary"
        />
        <StatCard
          label="Completed"
          value={completedCount}
          icon={CheckCircle2}
          hint="Results available for review"
          tone="success"
        />
        <StatCard
          label="Failed or cancelled"
          value={failedCount + scans.filter((scan) => scan.status === 'cancelled').length}
          icon={XCircle}
          hint="Review run configuration"
          tone="critical"
        />
        <StatCard
          label="Scanner findings"
          value={findingTotal}
          icon={Bug}
          hint="Across all sample runs"
          tone="neutral"
        />
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="border-b border-line p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search by name, URL, operator, or scan ID…"
              ariaLabel="Search scan history"
              className="lg:max-w-sm"
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:ml-auto lg:flex">
              <Select
                value={status}
                onChange={(event) => setStatus(event.target.value as ScanStatus | 'all')}
                aria-label="Filter by scan status"
                className="h-9 text-xs"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <Select
                value={mode}
                onChange={(event) => setMode(event.target.value)}
                aria-label="Filter by scan profile"
                className="h-9 text-xs"
              >
                <option value="all">All profiles</option>
                {SCAN_MODE_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <Select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortOption)}
                aria-label="Sort scans"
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
          {hasFilters ? (
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-[11px] text-muted">
                {formatNumber(filteredScans.length)} of {formatNumber(scans.length)} scans match
                these filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="rounded text-[11px] font-medium text-primary hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : null}
        </div>

        {loading ? (
          <TableSkeleton />
        ) : filteredScans.length === 0 ? (
          <EmptyState
            icon={hasFilters ? SearchX : History}
            title={hasFilters ? 'No scans match these filters' : 'No scans yet'}
            description={
              hasFilters
                ? 'Try a different search term, status, or scan profile.'
                : 'Start an authorized assessment to build a scan history. This demo workspace does not send live traffic.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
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
            <div className="hidden md:block">
              <Table>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Scan</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Findings</TableHeaderCell>
                    <TableHeaderCell>Started</TableHeaderCell>
                    <TableHeaderCell>Duration</TableHeaderCell>
                    <TableHeaderCell className="text-right">Actions</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {visibleScans.map((scan) => (
                    <TableRow key={scan.id}>
                      <TableCell className="max-w-[300px]">
                        <Link
                          to={`/scans?scan=${encodeURIComponent(scan.id)}`}
                          className="rounded font-medium text-ink transition-colors hover:text-primary hover:underline"
                        >
                          {scan.name}
                        </Link>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
                          {getHostname(scan.targetUrl)}
                          <span className="mx-1.5 text-subtle">·</span>
                          {scan.id}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={scan.status} />
                      </TableCell>
                      <TableCell className="min-w-[150px]">
                        <SeverityCounts counts={scan.findingCounts} />
                      </TableCell>
                      <TableCell>
                        <span className="block text-xs text-ink">
                          {formatRelativeTime(scan.startedAt)}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-subtle">
                          {formatDateTime(scan.startedAt)}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted">
                        {formatDuration(scan.durationSeconds)}
                      </TableCell>
                      <TableCell className="text-right">
                        <ScanActions
                          scan={scan}
                          onOpen={() => openDetails(scan)}
                          onDelete={() => setDeleteTarget(scan)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="divide-y divide-line md:hidden">
              {visibleScans.map((scan) => (
                <div key={scan.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openDetails(scan)}
                        className="rounded text-left text-[13px] font-semibold text-ink hover:text-primary"
                      >
                        {scan.name}
                      </button>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
                        {getHostname(scan.targetUrl)}
                      </p>
                    </div>
                    <ScanActions
                      scan={scan}
                      onOpen={() => openDetails(scan)}
                      onDelete={() => setDeleteTarget(scan)}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <StatusBadge status={scan.status} />
                    <span className="text-[11px] text-muted">
                      {formatRelativeTime(scan.startedAt)} · {formatDuration(scan.durationSeconds)}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-line pt-2.5">
                    <SeverityCounts counts={scan.findingCounts} />
                    <span className="text-[10px] text-subtle">
                      {getScanModeLabel(scan.configuration.mode)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
              totalItems={filteredScans.length}
              pageSize={PAGE_SIZE}
              itemLabel="scans"
            />
          </>
        )}
      </Card>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-[11px] leading-relaxed text-muted shadow-card">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-medium" aria-hidden="true" />
        <p>
          This page shows clearly labelled demo records. Deleting a scan only changes the local
          sample dataset in this browser session.
        </p>
      </div>

      <ScanDetailModal scan={openScan} open={Boolean(openScan)} onClose={closeDetails} />

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete this scan?"
        description={
          deleteTarget
            ? `${deleteTarget.name} and its ${totalCount(deleteTarget.findingCounts)} sample findings and linked reports will be removed from this demo workspace. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete scan"
        cancelLabel="Keep scan"
        tone="danger"
      />
    </div>
  )
}

function ScanActions({
  scan,
  onOpen,
  onDelete,
}: {
  scan: Scan
  onOpen: () => void
  onDelete: () => void
}) {
  return (
    <Dropdown
      trigger={<MoreHorizontal className="h-4 w-4" aria-hidden="true" />}
      ariaLabel={`Actions for ${scan.name}`}
      triggerClassName="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-ink focus-visible:outline-offset-2"
      panelClassName="w-48"
    >
      {(close) => (
        <div>
          <DropdownItem icon={Eye} close={close} onSelect={onOpen}>
            View details
          </DropdownItem>
          <DropdownItem
            icon={ShieldAlert}
            to={`/vulnerabilities?scan=${encodeURIComponent(scan.id)}`}
            close={close}
          >
            View findings
          </DropdownItem>
          <DropdownItem
            icon={RefreshCw}
            to={`/scans/new?target=${encodeURIComponent(scan.targetUrl)}`}
            close={close}
          >
            Rescan target
          </DropdownItem>
          <DropdownItem icon={Trash2} destructive close={close} onSelect={onDelete}>
            Delete scan
          </DropdownItem>
        </div>
      )}
    </Dropdown>
  )
}

function ScanHistorySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading scan history">
      <div className="space-y-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 max-w-xl w-full" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[110px] rounded-xl" />
        ))}
      </div>
      <Card className="mt-5 p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <Skeleton className="h-10 w-full lg:max-w-sm" />
          <div className="flex gap-2 lg:ml-auto">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
        <TableSkeleton />
      </Card>
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="divide-y divide-line" aria-busy="true" aria-label="Loading scans">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className={cn('h-9 w-9 shrink-0 rounded-lg')} />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-2.5 w-28" />
          </div>
          <Skeleton className="hidden h-5 w-20 sm:block" />
          <Skeleton className="hidden h-3 w-16 lg:block" />
          <Skeleton className="h-7 w-7 rounded-lg" />
        </div>
      ))}
    </div>
  )
}
