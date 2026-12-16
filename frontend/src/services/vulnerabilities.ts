import type { Vulnerability, VulnerabilityStatus } from '@/types'
import { apiRequest, ApiError, USE_MOCK_API } from '@/lib/api-client'
import { mockDelay } from './mocks/async'
import { MOCK_VULNERABILITIES } from './mocks/vulnerabilities'

function byNewest(first: Vulnerability, second: Vulnerability): number {
  return new Date(second.detectedAt).getTime() - new Date(first.detectedAt).getTime()
}

async function mockList(): Promise<Vulnerability[]> {
  await mockDelay(380)
  return [...MOCK_VULNERABILITIES].sort(byNewest).map((finding) => ({ ...finding }))
}

async function mockGetById(id: string): Promise<Vulnerability> {
  await mockDelay(300)
  const finding = MOCK_VULNERABILITIES.find((candidate) => candidate.id === id)
  if (!finding) throw new ApiError('That vulnerability could not be found.', 404)
  return { ...finding }
}

async function mockUpdateStatus(
  id: string,
  status: VulnerabilityStatus,
): Promise<Vulnerability> {
  await mockDelay(420)
  const finding = MOCK_VULNERABILITIES.find((candidate) => candidate.id === id)
  if (!finding) throw new ApiError('That vulnerability could not be found.', 404)
  finding.status = status
  return { ...finding }
}

export const vulnerabilitiesService = {
  async list(): Promise<Vulnerability[]> {
    if (USE_MOCK_API) return mockList()
    return apiRequest<Vulnerability[]>('/api/vulnerabilities')
  },

  async getById(id: string): Promise<Vulnerability> {
    if (USE_MOCK_API) return mockGetById(id)
    return apiRequest<Vulnerability>(`/api/vulnerabilities/${encodeURIComponent(id)}`)
  },

  async updateStatus(id: string, status: VulnerabilityStatus): Promise<Vulnerability> {
    if (USE_MOCK_API) return mockUpdateStatus(id, status)
    return apiRequest<Vulnerability>(`/api/vulnerabilities/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { status },
    })
  },
}
