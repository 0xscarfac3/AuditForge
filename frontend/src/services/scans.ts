import type {
  Scan,
  ScanProgressUpdate,
  ScanResult,
  ScanStartInput,
  SimulatedScanOutcome,
} from '@/types'
import { apiRequest, ApiError, USE_MOCK_API } from '@/lib/api-client'
import { mockDelay } from './mocks/async'
import { MOCK_SCANS, refreshScanFindingCounts } from './mocks/scans'
import { MOCK_VULNERABILITIES } from './mocks/vulnerabilities'
import { MOCK_REPORTS } from './mocks/reports'
import { runMockScanSimulation } from './mocks/scan-runner'

function byNewest(first: Scan, second: Scan): number {
  return new Date(second.startedAt).getTime() - new Date(first.startedAt).getTime()
}

async function mockListScans(): Promise<Scan[]> {
  await mockDelay(420)
  return [...MOCK_SCANS].sort(byNewest)
}

async function mockGetScan(scanId: string): Promise<Scan> {
  await mockDelay(300)
  const scan = MOCK_SCANS.find((candidate) => candidate.id === scanId)
  if (!scan) throw new ApiError('That scan could not be found.', 404)
  return { ...scan }
}

async function mockDeleteScan(scanId: string): Promise<void> {
  await mockDelay(550)
  const scanIndex = MOCK_SCANS.findIndex((candidate) => candidate.id === scanId)
  if (scanIndex === -1) throw new ApiError('That scan could not be found.', 404)

  MOCK_SCANS.splice(scanIndex, 1)
  for (let index = MOCK_VULNERABILITIES.length - 1; index >= 0; index -= 1) {
    if (MOCK_VULNERABILITIES[index].scanId === scanId) MOCK_VULNERABILITIES.splice(index, 1)
  }
  for (let index = MOCK_REPORTS.length - 1; index >= 0; index -= 1) {
    if (MOCK_REPORTS[index].scanId === scanId) MOCK_REPORTS.splice(index, 1)
  }
  refreshScanFindingCounts(MOCK_VULNERABILITIES)
}

export const scansService = {
  async list(): Promise<Scan[]> {
    if (USE_MOCK_API) return mockListScans()
    return apiRequest<Scan[]>('/api/scans')
  },

  async getById(scanId: string): Promise<Scan> {
    if (USE_MOCK_API) return mockGetScan(scanId)
    return apiRequest<Scan>(`/api/scans/${encodeURIComponent(scanId)}`)
  },

  async getResult(scanId: string): Promise<ScanResult> {
    if (USE_MOCK_API) {
      await mockDelay(350)
      const scan = MOCK_SCANS.find((candidate) => candidate.id === scanId)
      if (!scan) throw new ApiError('That scan could not be found.', 404)
      return {
        scanId,
        endpointsDiscovered: scan.requestsSent,
        technologies: ['React', 'Nginx', 'PostgreSQL'],
        findings: MOCK_VULNERABILITIES.filter((finding) => finding.scanId === scanId).map((finding) => ({
          ...finding,
        })),
      }
    }
    return apiRequest<ScanResult>(`/api/scans/${encodeURIComponent(scanId)}/result`)
  },

  async delete(scanId: string): Promise<void> {
    if (USE_MOCK_API) return mockDeleteScan(scanId)
    await apiRequest<void>(`/api/scans/${encodeURIComponent(scanId)}`, { method: 'DELETE' })
  },

  async start(input: ScanStartInput): Promise<Scan> {
    if (USE_MOCK_API) {
      throw new ApiError(
        'Live scanning is disabled in demo mode. Use the simulation to preview the workflow.',
        409,
      )
    }
    return apiRequest<Scan>('/api/scans', { method: 'POST', body: input })
  },

  async simulate(
    input: ScanStartInput,
    onProgress: (update: ScanProgressUpdate) => void,
    signal?: AbortSignal,
  ): Promise<SimulatedScanOutcome> {
    if (!USE_MOCK_API) {
      throw new ApiError('Scan simulation is only available in demo mode.', 409)
    }
    return runMockScanSimulation({ targetUrl: input.targetUrl, onProgress, signal })
  },
}

export type ScansService = typeof scansService
