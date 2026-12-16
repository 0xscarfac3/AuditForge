import type { AppNotification, User } from '@/types'
import { MOCK_SCANS, refreshScanFindingCounts } from './scans'
import { MOCK_VULNERABILITIES } from './vulnerabilities'
import { MOCK_REPORTS } from './reports'
import { MOCK_AI_ANALYSES } from './analyses'

refreshScanFindingCounts(MOCK_VULNERABILITIES)

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

export const DEMO_CREDENTIALS = {
  email: 'demo@auditforge.dev',
  password: 'auditforge-demo',
} as const

export const MOCK_USER: User = {
  id: 'usr_demo_alex',
  name: 'Alex Morgan',
  email: DEMO_CREDENTIALS.email,
  role: 'Security Engineer',
  organization: 'Northwind Labs',
  initials: 'AM',
  createdAt: hoursAgo(24 * 240),
}

export const MOCK_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'ntf_01',
    title: 'Critical finding requires review',
    description: 'SQL injection in product search was reported in Production web app.',
    createdAt: hoursAgo(25),
    read: false,
    href: '/vulnerabilities/vuln_sqli_product_search',
  },
  {
    id: 'ntf_02',
    title: 'Scan completed',
    description: 'Customer portal pre-release finished with 3 findings.',
    createdAt: hoursAgo(30),
    read: false,
    href: '/scans?scan=scan_7c81de',
  },
  {
    id: 'ntf_03',
    title: 'Report ready',
    description: 'The Billing API v2 security report is ready to preview.',
    createdAt: hoursAgo(49),
    read: true,
    href: '/reports/rep_af_2192',
  },
  {
    id: 'ntf_04',
    title: 'AI analysis generated',
    description: 'An advisory explanation is available for the open redirect finding.',
    createdAt: hoursAgo(70),
    read: true,
    href: '/ai-analysis?vuln=vuln_open_redirect_callback',
  },
]

export { MOCK_SCANS, MOCK_VULNERABILITIES, MOCK_REPORTS, MOCK_AI_ANALYSES }
