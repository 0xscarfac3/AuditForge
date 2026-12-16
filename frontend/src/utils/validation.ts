export interface UrlValidationResult {
  valid: boolean
  message?: string
  normalized?: string
}

const BLOCKED_PROTOCOLS = ['javascript:', 'data:', 'file:', 'ftp:']

export function validateTargetUrl(rawValue: string): UrlValidationResult {
  const value = rawValue.trim()
  if (!value) return { valid: false, message: 'Enter the URL of an authorized target.' }

  for (const protocol of BLOCKED_PROTOCOLS) {
    if (value.toLowerCase().startsWith(protocol)) {
      return { valid: false, message: 'Only http:// and https:// targets are supported.' }
    }
  }

  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return { valid: false, message: 'Enter a full URL, for example https://app.example.com.' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, message: 'Only http:// and https:// targets are supported.' }
  }

  if (!parsed.hostname || parsed.hostname === 'localhost') {
    return {
      valid: true,
      normalized: parsed.toString(),
      message: 'Local targets require backend allowlisting before they can be scanned.',
    }
  }

  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(parsed.hostname)) {
    return {
      valid: true,
      normalized: parsed.toString(),
      message: 'Private and loopback ranges are blocked by the backend SSRF guard.',
    }
  }

  return { valid: true, normalized: parsed.toString() }
}

export function isPrivateHost(hostname: string): boolean {
  if (hostname === 'localhost') return true
  if (/^127\./.test(hostname) || /^10\./.test(hostname) || /^192\.168\./.test(hostname)) {
    return true
  }
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(hostname)) return true
  return false
}

export function validateEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function passwordChecks(password: string): {
  length: boolean
  mixedCase: boolean
  number: boolean
  symbol: boolean
} {
  return {
    length: password.length >= 10,
    mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  }
}
