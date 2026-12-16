import type { Confidence, Severity, SeverityCounts } from '@/types'

export const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low', 'informational']

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  informational: 'Informational',
}

export const SEVERITY_RANK: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  informational: 4,
}

export const SEVERITY_COLORS: Record<Severity, string> = {
  critical: '#DC2626',
  high: '#EA580C',
  medium: '#D97706',
  low: '#2563EB',
  informational: '#64748B',
}

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

export function emptySeverityCounts(): SeverityCounts {
  return { critical: 0, high: 0, medium: 0, low: 0, informational: 0 }
}

export function countSeverities(
  findings: ReadonlyArray<{ severity: Severity }>,
): SeverityCounts {
  const counts = emptySeverityCounts()
  for (const finding of findings) {
    counts[finding.severity] += 1
  }
  return counts
}

export function totalCount(counts: SeverityCounts): number {
  return SEVERITIES.reduce((sum, severity) => sum + counts[severity], 0)
}

export function activeSeverityCounts(
  findings: ReadonlyArray<{ severity: Severity; status: string }>,
): SeverityCounts {
  return countSeverities(
    findings.filter((finding) => finding.status !== 'resolved' && finding.status !== 'false-positive'),
  )
}
