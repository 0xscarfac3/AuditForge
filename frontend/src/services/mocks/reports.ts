import type { Report, SeverityCounts } from '@/types'
import { countSeverities, totalCount } from '@/utils/severity'
import { MOCK_VULNERABILITIES } from './vulnerabilities'

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

export function summaryForScan(scanId: string): SeverityCounts & { total: number } {
  const counts = countSeverities(MOCK_VULNERABILITIES.filter((finding) => finding.scanId === scanId))
  return { ...counts, total: totalCount(counts) }
}

export const MOCK_REPORTS: Report[] = [
  {
    id: 'rep_af_2201',
    name: 'Production Web App - Security Assessment',
    scanId: 'scan_9f42a1',
    generatedAt: hoursAgo(24),
    status: 'ready',
    findingSummary: summaryForScan('scan_9f42a1'),
    version: 1,
    failureReason: null,
  },
  {
    id: 'rep_af_2198',
    name: 'Customer Portal Pre-Release Review',
    scanId: 'scan_7c81de',
    generatedAt: hoursAgo(29),
    status: 'ready',
    findingSummary: summaryForScan('scan_7c81de'),
    version: 1,
    failureReason: null,
  },
  {
    id: 'rep_af_2192',
    name: 'Billing API v2 - Security Report',
    scanId: 'scan_3b6a02',
    generatedAt: hoursAgo(50),
    status: 'ready',
    findingSummary: summaryForScan('scan_3b6a02'),
    version: 2,
    failureReason: null,
  },
  {
    id: 'rep_af_2187',
    name: 'Admin Console Findings Summary',
    scanId: 'scan_5e2d77',
    generatedAt: hoursAgo(72),
    status: 'ready',
    findingSummary: summaryForScan('scan_5e2d77'),
    version: 1,
    failureReason: null,
  },
  {
    id: 'rep_af_2174',
    name: 'Marketing Site - Monthly Check',
    scanId: 'scan_6d0f18',
    generatedAt: hoursAgo(120),
    status: 'ready',
    findingSummary: summaryForScan('scan_6d0f18'),
    version: 1,
    failureReason: null,
  },
  {
    id: 'rep_af_2169',
    name: 'Identity Service Assessment',
    scanId: 'scan_8e7c31',
    generatedAt: hoursAgo(170),
    status: 'failed',
    findingSummary: summaryForScan('scan_8e7c31'),
    version: 1,
    failureReason: 'PDF rendering timed out while streaming the evidence appendix.',
  },
]
