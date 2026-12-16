import type { Report, ReportPreview } from '@/types'
import { apiRequest, ApiError, USE_MOCK_API } from '@/lib/api-client'
import { mockDelay } from './mocks/async'
import { MOCK_REPORTS, summaryForScan } from './mocks/reports'
import { MOCK_SCANS } from './mocks/scans'
import { MOCK_VULNERABILITIES } from './mocks/vulnerabilities'

interface CreateReportInput {
  name: string
  scanId: string
}

function byNewest(first: Report, second: Report): number {
  const firstDate = first.generatedAt ? new Date(first.generatedAt).getTime() : 0
  const secondDate = second.generatedAt ? new Date(second.generatedAt).getTime() : 0
  return secondDate - firstDate
}

async function mockList(): Promise<Report[]> {
  await mockDelay(400)
  return [...MOCK_REPORTS].sort(byNewest).map((report) => ({ ...report }))
}

async function mockGetPreview(reportId: string): Promise<ReportPreview> {
  await mockDelay(480)
  const report = MOCK_REPORTS.find((candidate) => candidate.id === reportId)
  if (!report) throw new ApiError('That report could not be found.', 404)
  const scan = MOCK_SCANS.find((candidate) => candidate.id === report.scanId)
  if (!scan) throw new ApiError('The scan linked to this report is no longer available.', 404)
  return {
    report: { ...report },
    scan: { ...scan },
    findings: MOCK_VULNERABILITIES.filter((finding) => finding.scanId === report.scanId).map(
      (finding) => ({ ...finding }),
    ),
  }
}

async function mockCreate(input: CreateReportInput): Promise<Report> {
  await mockDelay(1_250)
  const scan = MOCK_SCANS.find((candidate) => candidate.id === input.scanId)
  if (!scan) throw new ApiError('Select a scan that is still available.', 404)
  if (scan.status !== 'completed') {
    throw new ApiError('A report can only be generated for a completed scan.', 409)
  }

  const report: Report = {
    id: `rep_demo_${Date.now().toString(36)}`,
    name: input.name.trim(),
    scanId: scan.id,
    generatedAt: new Date().toISOString(),
    status: 'ready',
    findingSummary: summaryForScan(scan.id),
    version: 1,
    failureReason: null,
  }
  MOCK_REPORTS.unshift(report)
  return { ...report }
}

async function mockRegenerate(reportId: string): Promise<Report> {
  await mockDelay(1_100)
  const report = MOCK_REPORTS.find((candidate) => candidate.id === reportId)
  if (!report) throw new ApiError('That report could not be found.', 404)
  report.status = 'ready'
  report.failureReason = null
  report.generatedAt = new Date().toISOString()
  report.version += 1
  report.findingSummary = summaryForScan(report.scanId)
  return { ...report }
}

async function mockDelete(reportId: string): Promise<void> {
  await mockDelay(450)
  const index = MOCK_REPORTS.findIndex((candidate) => candidate.id === reportId)
  if (index === -1) throw new ApiError('That report could not be found.', 404)
  MOCK_REPORTS.splice(index, 1)
}

export const reportsService = {
  async list(): Promise<Report[]> {
    if (USE_MOCK_API) return mockList()
    return apiRequest<Report[]>('/api/reports')
  },

  async getPreview(reportId: string): Promise<ReportPreview> {
    if (USE_MOCK_API) return mockGetPreview(reportId)
    return apiRequest<ReportPreview>(`/api/reports/${encodeURIComponent(reportId)}/preview`)
  },

  async create(input: CreateReportInput): Promise<Report> {
    if (USE_MOCK_API) return mockCreate(input)
    return apiRequest<Report>('/api/reports', { method: 'POST', body: input })
  },

  async regenerate(reportId: string): Promise<Report> {
    if (USE_MOCK_API) return mockRegenerate(reportId)
    return apiRequest<Report>(`/api/reports/${encodeURIComponent(reportId)}/regenerate`, {
      method: 'POST',
    })
  },

  async delete(reportId: string): Promise<void> {
    if (USE_MOCK_API) return mockDelete(reportId)
    await apiRequest<void>(`/api/reports/${encodeURIComponent(reportId)}`, { method: 'DELETE' })
  },
}
