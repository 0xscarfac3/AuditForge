import type { ScanMode } from '@/types'

export const CHECK_CATEGORIES = [
  'Injection & input handling',
  'Cross-site scripting',
  'Access & authorization',
  'Security configuration',
  'Transport & cookies',
] as const

export interface ScanModeOption {
  id: ScanMode
  label: string
  description: string
  maxPages: number
  recommended?: boolean
}

export const SCAN_MODE_OPTIONS: ScanModeOption[] = [
  {
    id: 'surface',
    label: 'Surface check',
    description: 'Fast review of entry points and security headers.',
    maxPages: 30,
  },
  {
    id: 'standard',
    label: 'Standard',
    description: 'Balanced crawl and safe input testing.',
    maxPages: 100,
    recommended: true,
  },
  {
    id: 'deep',
    label: 'Deep review',
    description: 'Broader discovery for larger applications.',
    maxPages: 150,
  },
]

export function getScanModeLabel(mode: ScanMode): string {
  return SCAN_MODE_OPTIONS.find((option) => option.id === mode)?.label ?? mode
}

export function getScanModeDefaults(mode: ScanMode): number {
  return SCAN_MODE_OPTIONS.find((option) => option.id === mode)?.maxPages ?? 100
}
