import type {
  AIAnalysis,
  AIConfiguration,
  AIProviderId,
  AIProviderOption,
  Vulnerability,
} from '@/types'
import { apiRequest, ApiError, USE_MOCK_API } from '@/lib/api-client'
import { mockDelay } from './mocks/async'
import { MOCK_AI_ANALYSES } from './mocks/analyses'
import { MOCK_VULNERABILITIES } from './mocks/vulnerabilities'

export const AI_PROVIDERS: AIProviderOption[] = [
  {
    id: 'anthropic',
    name: 'Anthropic',
    description: 'Strong evidence reasoning and clear remediation guidance.',
    requiresKey: true,
    models: [
      { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5' },
      { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5' },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'Broad model lineup with fast analysis options.',
    requiresKey: true,
    models: [
      { id: 'gpt-4.1', label: 'GPT-4.1' },
      { id: 'o4-mini', label: 'o4-mini' },
    ],
  },
  {
    id: 'google',
    name: 'Google',
    description: 'Gemini models for long evidence context and analysis.',
    requiresKey: true,
    models: [
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
    ],
  },
  {
    id: 'local',
    name: 'Local gateway',
    description: 'Use a self-hosted model through your organization’s gateway.',
    requiresKey: false,
    models: [
      { id: 'llama-3.3-70b', label: 'Llama 3.3 70B' },
      { id: 'mistral-small', label: 'Mistral Small' },
    ],
  },
]

const DEFAULT_CONFIG: AIConfiguration = {
  providerId: 'anthropic',
  model: 'claude-sonnet-4-5',
  status: 'configured',
  updatedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
}

let mockConfiguration: AIConfiguration = { ...DEFAULT_CONFIG }

export function getProvider(providerId: AIProviderId): AIProviderOption {
  const provider = AI_PROVIDERS.find((candidate) => candidate.id === providerId)
  if (!provider) throw new ApiError('Unknown AI provider.', 400)
  return provider
}

export function getModelLabel(providerId: AIProviderId, modelId: string): string {
  const provider = AI_PROVIDERS.find((candidate) => candidate.id === providerId)
  return provider?.models.find((model) => model.id === modelId)?.label ?? modelId
}

export interface SaveAIConfigurationInput {
  providerId: AIProviderId
  model: string
  apiKey?: string
}

function buildGeneratedAnalysis(vulnerability: Vulnerability, configuration: AIConfiguration): AIAnalysis {
  const provider = getProvider(configuration.providerId)
  return {
    id: `ai_demo_${Date.now().toString(36)}`,
    vulnerabilityId: vulnerability.id,
    providerId: configuration.providerId,
    providerLabel: provider.name,
    model: getModelLabel(configuration.providerId, configuration.model),
    generatedAt: new Date().toISOString(),
    explanation: [
      `The scanner reported ${vulnerability.title.toLowerCase()} at ${vulnerability.affectedUrl}. ${vulnerability.description}`,
      `This AI advisory was generated from the captured scanner evidence and finding metadata. It has not been validated by the AI provider against application source code, infrastructure, or a manual test, so treat it as a starting point for review rather than independent verification.`,
    ],
    potentialImpact: [
      vulnerability.potentialImpact,
      'This is a possible impact based on the scanner’s observation. Compensating controls and the actual code path may change the realistic severity.',
    ],
    remediation: [
      ...vulnerability.remediation,
      'Add a regression test that reproduces the scanner observation safely, then re-scan the affected flow after the fix.',
    ],
    limitations: [
      'The model did not receive source code, logs, or production configuration.',
      'The scanner evidence is intentionally bounded and may not cover every affected route.',
      'A human reviewer is responsible for confirming the finding before closure.',
    ],
  }
}

async function mockGetAnalysis(vulnerabilityId: string): Promise<AIAnalysis | null> {
  await mockDelay(280)
  const analysis = MOCK_AI_ANALYSES.find(
    (candidate) => candidate.vulnerabilityId === vulnerabilityId,
  )
  return analysis ? { ...analysis } : null
}

async function mockGenerateAnalysis(vulnerabilityId: string): Promise<AIAnalysis> {
  await mockDelay(1_350)
  if (mockConfiguration.status !== 'configured') {
    throw new ApiError(
      'No AI provider is configured. Add or connect a provider in Settings before generating an analysis.',
      409,
    )
  }
  const vulnerability = MOCK_VULNERABILITIES.find((candidate) => candidate.id === vulnerabilityId)
  if (!vulnerability) throw new ApiError('That vulnerability could not be found.', 404)

  const analysis = buildGeneratedAnalysis(vulnerability, mockConfiguration)
  const existingIndex = MOCK_AI_ANALYSES.findIndex(
    (candidate) => candidate.vulnerabilityId === vulnerabilityId,
  )
  if (existingIndex >= 0) {
    MOCK_AI_ANALYSES.splice(existingIndex, 1, analysis)
  } else {
    MOCK_AI_ANALYSES.unshift(analysis)
  }
  return { ...analysis }
}

export const aiService = {
  providers: AI_PROVIDERS,

  async getConfiguration(): Promise<AIConfiguration> {
    if (USE_MOCK_API) {
      await mockDelay(260)
      return { ...mockConfiguration }
    }
    return apiRequest<AIConfiguration>('/api/settings/ai')
  },

  async saveConfiguration(input: SaveAIConfigurationInput): Promise<AIConfiguration> {
    if (USE_MOCK_API) {
      await mockDelay(550)
      const provider = getProvider(input.providerId)
      if (!provider.models.some((model) => model.id === input.model)) {
        throw new ApiError('Choose a model that is supported by the selected provider.', 400)
      }
      const alreadyConnected =
        mockConfiguration.status === 'configured' &&
        mockConfiguration.providerId === input.providerId
      if (provider.requiresKey && !alreadyConnected && !input.apiKey?.trim()) {
        throw new ApiError('Enter an API key to connect this provider.', 400)
      }

      // The mock never stores the submitted key. Only non-secret configuration
      // is retained for the duration of the browser session.
      mockConfiguration = {
        providerId: provider.id,
        model: input.model,
        status: 'configured',
        updatedAt: new Date().toISOString(),
      }
      return { ...mockConfiguration }
    }

    return apiRequest<AIConfiguration>('/api/settings/ai', {
      method: 'PUT',
      body: {
        provider_id: input.providerId,
        model: input.model,
        ...(input.apiKey ? { api_key: input.apiKey } : {}),
      },
    })
  },

  async removeCredential(): Promise<AIConfiguration> {
    if (USE_MOCK_API) {
      await mockDelay(450)
      mockConfiguration = {
        ...mockConfiguration,
        status: 'not-configured',
        updatedAt: new Date().toISOString(),
      }
      return { ...mockConfiguration }
    }
    return apiRequest<AIConfiguration>('/api/settings/ai/credential', { method: 'DELETE' })
  },

  async getAnalysis(vulnerabilityId: string): Promise<AIAnalysis | null> {
    if (USE_MOCK_API) return mockGetAnalysis(vulnerabilityId)
    try {
      return await apiRequest<AIAnalysis>(
        `/api/vulnerabilities/${encodeURIComponent(vulnerabilityId)}/analysis`,
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  },

  async generateAnalysis(vulnerabilityId: string): Promise<AIAnalysis> {
    if (USE_MOCK_API) return mockGenerateAnalysis(vulnerabilityId)
    return apiRequest<AIAnalysis>(
      `/api/vulnerabilities/${encodeURIComponent(vulnerabilityId)}/analysis`,
      { method: 'POST' },
    )
  },
}
