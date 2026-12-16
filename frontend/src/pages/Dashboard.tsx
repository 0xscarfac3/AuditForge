import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  CheckCircle2,
  Plus,
  Radar,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import type { Scan, Vulnerability } from '@/types'
import { scansService } from '@/services/scans'
import { vulnerabilitiesService } from '@/services/vulnerabilities'
import { useAuth } from '@/context/AuthContext'
import { useAsyncData } from '@/hooks/useAsyncData'
import { StatCard } from '@/components/ui/StatCard'
import { ErrorState } from '@/components/ui/ErrorState'
import { buttonClasses } from '@/components/ui/Button'
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton'
import { RecentScans } from '@/components/dashboard/RecentScans'
import { RecentFindings } from '@/components/dashboard/RecentFindings'
import { SeverityChart } from '@/components/dashboard/SeverityChart'
import { ScanCoverage } from '@/components/dashboard/ScanCoverage'
import { countSeverities, SEVERITY_COLORS, totalCount } from '@/utils/severity'
import { formatPercent, formatToday, pluralize } from '@/utils/format'

interface DashboardData {
  scans: Scan[]
  findings: Vulnerability[]
}

export function DashboardPage() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useAsyncData<DashboardData>(async () => {
    const [scans, findings] = await Promise.all([
      scansService.list(),
      vulnerabilitiesService.list(),
    ])
    return { scans, findings }
  }, [])

  const derived = useMemo(() => {
    if (!data) return null
    const { scans, findings } = data
    const completed = scans.filter((scan) => scan.status === 'completed')
    const unresolved = findings.filter(
      (finding) => finding.status !== 'resolved' && finding.status !== 'false-positive',
    )
    const critical = findings.filter((finding) => finding.severity === 'critical')
    const activeCritical = critical.filter((finding) => finding.status === 'open' || finding.status === 'in-progress')
    const high = findings.filter((finding) => finding.severity === 'high')
    const activeHigh = high.filter(
      (finding) => finding.status !== 'resolved' && finding.status !== 'false-positive',
    )
    const severityCounts = countSeverities(findings)

    return {
      scans,
      findings,
      completed,
      unresolved,
      critical,
      activeCritical,
      high,
      activeHigh,
      severityCounts,
      recentScans: [...scans]
        .sort(
          (first, second) =>
            new Date(second.startedAt).getTime() - new Date(first.startedAt).getTime(),
        )
        .slice(0, 5),
      recentFindings: [...findings]
        .sort(
          (first, second) =>
            new Date(second.detectedAt).getTime() - new Date(first.detectedAt).getTime(),
        )
        .slice(0, 5),
      completionRate: scans.length > 0 ? completed.length / scans.length : 0,
    }
  }, [data])

  if (loading && !data) return <DashboardSkeleton />

  if (error) {
    return (
      <ErrorState
        title="Dashboard data could not be loaded"
        message={error}
        onRetry={reload}
      />
    )
  }

  if (!derived) return null

  const {
    scans,
    findings,
    completed,
    unresolved,
    activeCritical,
    activeHigh,
    severityCounts,
    recentScans,
    recentFindings,
    completionRate,
  } = derived

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-[11px] font-medium text-muted">
            {formatToday()} · {user?.organization ?? 'Northwind Labs'}
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
            Security posture at a glance
          </h2>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted">
            Track scan coverage, review scanner evidence, and focus remediation on the findings
            that matter most.
          </p>
        </div>
        <Link to="/scans/new" className={buttonClasses('primary', 'md', 'shrink-0')}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New scan
        </Link>
      </div>

      {activeCritical.length > 0 ? (
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-critical ring-1 ring-red-200">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-ink">
                {pluralize(activeCritical.length, 'critical finding')}{' '}
                {activeCritical.length === 1 ? 'needs' : 'need'} review
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                These are scanner-reported and unverified until reviewed by your team.
              </p>
            </div>
          </div>
          <Link
            to="/vulnerabilities?severity=critical"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md self-start px-2 py-1.5 text-xs font-semibold text-critical transition-colors hover:bg-surface sm:self-auto"
          >
            Review critical findings
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <StatCard
          label="Total scans"
          value={scans.length}
          icon={Radar}
          hint={`${completed.length} completed`}
          tone="primary"
        />
        <StatCard
          label="Completed scans"
          value={completed.length}
          icon={CheckCircle2}
          hint={`${formatPercent(completionRate)} completion rate`}
          tone="success"
        />
        <StatCard
          label="Total vulnerabilities"
          value={findings.length}
          icon={Bug}
          hint={`${unresolved.length} unresolved`}
          tone="neutral"
        />
        <StatCard
          label="High severity"
          value={severityCounts.high}
          icon={AlertTriangle}
          hint={`${activeHigh.length} unresolved`}
          tone="high"
        />
        <StatCard
          label="Critical findings"
          value={severityCounts.critical}
          icon={ShieldAlert}
          hint={`${activeCritical.length} unresolved`}
          tone="critical"
          className="col-span-2 xl:col-span-1"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentScans scans={recentScans} />
        </div>
        <SeverityChart counts={severityCounts} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentFindings findings={recentFindings} />
        </div>
        <ScanCoverage scans={scans} />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 shadow-card">
        <p className="flex items-center gap-2 text-xs text-muted">
          <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
          Only scan applications you own or have explicit written permission to assess.
        </p>
        <span
          className="flex items-center gap-1.5 text-[10px] font-medium text-muted"
          title="Findings and scans on this page come from the local sample dataset."
        >
          <span className="flex gap-1" aria-hidden="true">
            {Object.values(SEVERITY_COLORS).map((color) => (
              <span
                key={color}
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: color }}
              />
            ))}
          </span>
          Sample dataset · {totalCount(severityCounts)} findings
        </span>
      </div>
    </div>
  )
}
