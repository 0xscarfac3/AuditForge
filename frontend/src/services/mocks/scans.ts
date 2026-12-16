import type { Scan, ScanConfiguration, SeverityCounts } from '@/types'
import { emptySeverityCounts, countSeverities } from '@/utils/severity'
import { CHECK_CATEGORIES } from '@/utils/scan-options'

function buildConfig(overrides: Partial<ScanConfiguration> = {}): ScanConfiguration {
  return {
    mode: 'standard',
    maxPages: 100,
    checks: [...CHECK_CATEGORIES],
    respectRobotsTxt: true,
    authenticated: false,
    ...overrides,
  }
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

interface ScanSeed extends Omit<Scan, 'startedAt' | 'completedAt' | 'findingCounts'> {
  startedHoursAgo: number
}

function buildScan(seed: ScanSeed): Scan {
  const { startedHoursAgo, ...rest } = seed
  const startedAt = hoursAgo(startedHoursAgo)
  const completedAt =
    rest.durationSeconds === null
      ? null
      : new Date(new Date(startedAt).getTime() + rest.durationSeconds * 1000).toISOString()
  const emptyCounts: SeverityCounts = emptySeverityCounts()

  return {
    ...rest,
    startedAt,
    completedAt,
    findingCounts: emptyCounts,
  }
}

const scanSeeds: ScanSeed[] = [
  {
    id: 'scan_9f42a1',
    name: 'Production web app',
    targetUrl: 'https://app.northwindlabs.com/',
    status: 'completed',
    startedHoursAgo: 26,
    durationSeconds: 252,
    pagesCrawled: 148,
    requestsSent: 2410,
    initiatedBy: 'Alex Morgan',
    configuration: buildConfig({ mode: 'deep', maxPages: 150 }),
    failureReason: null,
  },
  {
    id: 'scan_7c81de',
    name: 'Customer portal pre-release',
    targetUrl: 'https://portal.northwindlabs.com/',
    status: 'completed',
    startedHoursAgo: 31,
    durationSeconds: 184,
    pagesCrawled: 76,
    requestsSent: 1208,
    initiatedBy: 'Alex Morgan',
    configuration: buildConfig({ mode: 'standard', authenticated: true }),
    failureReason: null,
  },
  {
    id: 'scan_3b6a02',
    name: 'Billing API v2',
    targetUrl: 'https://api.northwindlabs.com/v2/',
    status: 'completed',
    startedHoursAgo: 53,
    durationSeconds: 96,
    pagesCrawled: 34,
    requestsSent: 890,
    initiatedBy: 'Priya Raman',
    configuration: buildConfig({ mode: 'surface', maxPages: 50 }),
    failureReason: null,
  },
  {
    id: 'scan_5e2d77',
    name: 'Admin console',
    targetUrl: 'https://admin.northwindlabs.com/',
    status: 'completed',
    startedHoursAgo: 75,
    durationSeconds: 318,
    pagesCrawled: 63,
    requestsSent: 1466,
    initiatedBy: 'Alex Morgan',
    configuration: buildConfig({ mode: 'deep', authenticated: true, maxPages: 120 }),
    failureReason: null,
  },
  {
    id: 'scan_1a9c44',
    name: 'Staging environment',
    targetUrl: 'https://staging.northwindlabs.com/',
    status: 'failed',
    startedHoursAgo: 99,
    durationSeconds: 18,
    pagesCrawled: 0,
    requestsSent: 3,
    initiatedBy: 'Jordan Lee',
    configuration: buildConfig({ mode: 'standard' }),
    failureReason: 'The target refused the connection (ECONNREFUSED) before crawling could begin.',
  },
  {
    id: 'scan_6d0f18',
    name: 'Marketing website',
    targetUrl: 'https://www.northwindlabs.com/',
    status: 'completed',
    startedHoursAgo: 128,
    durationSeconds: 141,
    pagesCrawled: 41,
    requestsSent: 612,
    initiatedBy: 'Priya Raman',
    configuration: buildConfig({ mode: 'standard', authenticated: false }),
    failureReason: null,
  },
  {
    id: 'scan_8e7c31',
    name: 'Identity service',
    targetUrl: 'https://auth.northwindlabs.com/',
    status: 'completed',
    startedHoursAgo: 173,
    durationSeconds: 207,
    pagesCrawled: 29,
    requestsSent: 735,
    initiatedBy: 'Jordan Lee',
    configuration: buildConfig({ mode: 'deep', maxPages: 80 }),
    failureReason: null,
  },
  {
    id: 'scan_2f4b95',
    name: 'Partner API sandbox',
    targetUrl: 'https://sandbox-api.northwindlabs.com/',
    status: 'cancelled',
    startedHoursAgo: 197,
    durationSeconds: 44,
    pagesCrawled: 6,
    requestsSent: 51,
    initiatedBy: 'Alex Morgan',
    configuration: buildConfig({ mode: 'surface', maxPages: 40 }),
    failureReason: 'Scan cancelled by the operator.',
  },
  {
    id: 'scan_4c1b80',
    name: 'Developer documentation',
    targetUrl: 'https://docs.northwindlabs.com/',
    status: 'completed',
    startedHoursAgo: 224,
    durationSeconds: 67,
    pagesCrawled: 122,
    requestsSent: 486,
    initiatedBy: 'Priya Raman',
    configuration: buildConfig({ mode: 'surface', maxPages: 150 }),
    failureReason: null,
  },
  {
    id: 'scan_0d6e55',
    name: 'Public status page',
    targetUrl: 'https://status.northwindlabs.com/',
    status: 'completed',
    startedHoursAgo: 268,
    durationSeconds: 52,
    pagesCrawled: 12,
    requestsSent: 143,
    initiatedBy: 'Jordan Lee',
    configuration: buildConfig({ mode: 'surface', maxPages: 30 }),
    failureReason: null,
  },
  {
    id: 'scan_a2187f',
    name: 'Legacy dashboard',
    targetUrl: 'https://legacy.northwindlabs.com/',
    status: 'failed',
    startedHoursAgo: 317,
    durationSeconds: 30,
    pagesCrawled: 0,
    requestsSent: 2,
    initiatedBy: 'Alex Morgan',
    configuration: buildConfig({ mode: 'standard' }),
    failureReason: 'TLS handshake timed out. The backend could not negotiate a secure connection.',
  },
  {
    id: 'scan_bb6304',
    name: 'Mobile API beta',
    targetUrl: 'https://mobile-api.northwindlabs.com/v1/',
    status: 'completed',
    startedHoursAgo: 365,
    durationSeconds: 111,
    pagesCrawled: 28,
    requestsSent: 704,
    initiatedBy: 'Priya Raman',
    configuration: buildConfig({ mode: 'standard', maxPages: 70 }),
    failureReason: null,
  },
  {
    id: 'scan_ce17d9',
    name: 'Developer portal',
    targetUrl: 'https://developers.northwindlabs.com/',
    status: 'completed',
    startedHoursAgo: 437,
    durationSeconds: 178,
    pagesCrawled: 54,
    requestsSent: 811,
    initiatedBy: 'Jordan Lee',
    configuration: buildConfig({ mode: 'standard' }),
    failureReason: null,
  },
  {
    id: 'scan_72aa10',
    name: 'Support hub',
    targetUrl: 'https://support.northwindlabs.com/',
    status: 'completed',
    startedHoursAgo: 506,
    durationSeconds: 163,
    pagesCrawled: 47,
    requestsSent: 638,
    initiatedBy: 'Alex Morgan',
    configuration: buildConfig({ mode: 'standard' }),
    failureReason: null,
  },
]

export const MOCK_SCANS: Scan[] = scanSeeds.map(buildScan)

export function refreshScanFindingCounts(vulnerabilities: ReadonlyArray<{ scanId: string; severity: 'critical' | 'high' | 'medium' | 'low' | 'informational' }>): void {
  for (const scan of MOCK_SCANS) {
    scan.findingCounts = countSeverities(vulnerabilities.filter((finding) => finding.scanId === scan.id))
  }
}
