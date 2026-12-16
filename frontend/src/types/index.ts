export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'informational'

export type SeverityCounts = Record<Severity, number>

export type ScanStatus = 'queued' | 'scanning' | 'completed' | 'failed' | 'cancelled'

export type VulnerabilityStatus = 'open' | 'in-progress' | 'resolved' | 'false-positive'

export type ReportStatus = 'ready' | 'generating' | 'failed'

export type VerificationStatus = 'scanner-detected' | 'manually-reviewed'

export type ScanMode = 'surface' | 'standard' | 'deep'

export type Confidence = 'high' | 'medium' | 'low'

export type AIProviderId = 'anthropic' | 'openai' | 'google' | 'local'

export type AIProviderStatus = 'configured' | 'not-configured'

export interface User {
  id: string
  name: string
  email: string
  role: string
  organization: string
  initials: string
  createdAt: string
}

export interface ScanConfiguration {
  mode: ScanMode
  maxPages: number
  checks: string[]
  respectRobotsTxt: boolean
  authenticated: boolean
}

export interface Scan {
  id: string
  name: string
  targetUrl: string
  status: ScanStatus
  startedAt: string
  completedAt: string | null
  durationSeconds: number | null
  pagesCrawled: number
  requestsSent: number
  initiatedBy: string
  configuration: ScanConfiguration
  findingCounts: SeverityCounts
  failureReason: string | null
}

export interface Evidence {
  request: string
  response: string
  observed: string
}

export interface Vulnerability {
  id: string
  scanId: string
  title: string
  category: string
  severity: Severity
  confidence: Confidence
  affectedUrl: string
  affectedParameter: string | null
  cwe: string | null
  owasp: string | null
  detectedAt: string
  status: VulnerabilityStatus
  description: string
  detectionMethod: string
  evidence: Evidence
  potentialImpact: string
  reproductionSteps: string[]
  remediation: string[]
  verification: VerificationStatus
}

export interface ScanResult {
  scanId: string
  endpointsDiscovered: number
  technologies: string[]
  findings: Vulnerability[]
}

export interface AIAnalysis {
  id: string
  vulnerabilityId: string
  providerId: AIProviderId
  providerLabel: string
  model: string
  generatedAt: string
  explanation: string[]
  potentialImpact: string[]
  remediation: string[]
  limitations: string[]
}

export interface Report {
  id: string
  name: string
  scanId: string
  generatedAt: string | null
  status: ReportStatus
  findingSummary: SeverityCounts & { total: number }
  version: number
  failureReason: string | null
}

export interface ReportPreview {
  report: Report
  scan: Scan
  findings: Vulnerability[]
}

export interface AIConfiguration {
  providerId: AIProviderId
  model: string
  status: AIProviderStatus
  updatedAt: string | null
}

export interface AIProviderModel {
  id: string
  label: string
}

export interface AIProviderOption {
  id: AIProviderId
  name: string
  description: string
  models: AIProviderModel[]
  requiresKey: boolean
}

export interface Preferences {
  notifyOnScanComplete: boolean
  notifyOnCriticalFindings: boolean
  weeklyDigest: boolean
}

export interface AppNotification {
  id: string
  title: string
  description: string
  createdAt: string
  read: boolean
  href: string
}

export interface ScanStartInput {
  targetUrl: string
  name: string
  configuration: ScanConfiguration
}

export interface ScanProgressUpdate {
  percent: number
  stage: string
  detail: string
}

export interface SimulatedScanOutcome {
  status: 'completed' | 'failed'
  failureReason: string | null
  pagesCrawled: number
  requestsSent: number
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
}

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}

export interface UpdateProfileInput {
  name: string
  email: string
  role: string
  organization: string
}
