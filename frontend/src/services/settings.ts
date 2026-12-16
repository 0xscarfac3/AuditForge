import type { Preferences } from '@/types'
import { apiRequest, USE_MOCK_API } from '@/lib/api-client'
import { mockDelay } from './mocks/async'

const DEFAULT_PREFERENCES: Preferences = {
  notifyOnScanComplete: true,
  notifyOnCriticalFindings: true,
  weeklyDigest: false,
}

let mockPreferences: Preferences = { ...DEFAULT_PREFERENCES }

export const settingsService = {
  async getPreferences(): Promise<Preferences> {
    if (USE_MOCK_API) {
      await mockDelay(260)
      return { ...mockPreferences }
    }
    return apiRequest<Preferences>('/api/settings/preferences')
  },

  async updatePreferences(input: Preferences): Promise<Preferences> {
    if (USE_MOCK_API) {
      await mockDelay(500)
      mockPreferences = { ...input }
      return { ...mockPreferences }
    }
    return apiRequest<Preferences>('/api/settings/preferences', {
      method: 'PUT',
      body: input,
    })
  },
}
