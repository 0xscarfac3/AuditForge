import type { ScanProgressUpdate, SimulatedScanOutcome } from '@/types'
import { isPrivateHost } from '@/utils/validation'

interface SimulationOptions {
  targetUrl: string
  onProgress: (update: ScanProgressUpdate) => void
  signal?: AbortSignal
}

const STAGES: Array<{
  until: number
  stage: string
  detail: string
}> = [
  { until: 8, stage: 'Validating target', detail: 'Checking URL syntax and scope rules.' },
  { until: 20, stage: 'Establishing session', detail: 'Connecting to the target and inspecting response headers.' },
  { until: 42, stage: 'Crawling', detail: 'Discovering pages, forms, and application endpoints.' },
  { until: 64, stage: 'Testing inputs', detail: 'Running safe, bounded checks against discovered inputs.' },
  { until: 82, stage: 'Reviewing configuration', detail: 'Inspecting headers, cookies, and transport settings.' },
  { until: 94, stage: 'Prioritizing findings', detail: 'Grouping and scoring scanner observations.' },
  { until: 100, stage: 'Finalizing simulation', detail: 'Preparing the demo result summary.' },
]

function sleep(milliseconds: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Simulation cancelled', 'AbortError'))
      return
    }

    const timeout = window.setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort)
      resolve()
    }, milliseconds)

    const handleAbort = () => {
      window.clearTimeout(timeout)
      reject(new DOMException('Simulation cancelled', 'AbortError'))
    }

    signal?.addEventListener('abort', handleAbort, { once: true })
  })
}

function stageFor(percent: number): { stage: string; detail: string } {
  const match = STAGES.find((item) => percent <= item.until) ?? STAGES[STAGES.length - 1]
  return { stage: match.stage, detail: match.detail }
}

/**
 * Client-only demo runner. It never sends network traffic to the target and
 * exists solely so the progress and failure UI can be explored in mock mode.
 */
export async function runMockScanSimulation(options: SimulationOptions): Promise<SimulatedScanOutcome> {
  const parsed = new URL(options.targetUrl)
  const shouldFail = parsed.hostname.endsWith('.invalid') || isPrivateHost(parsed.hostname)
  const failureAt = shouldFail ? 42 : 101

  for (let percent = 3; percent <= 100; percent += 3) {
    if (percent >= failureAt) {
      options.onProgress({
        percent: failureAt,
        stage: 'Scan failed',
        detail: 'The simulated target could not be reached. No live requests were sent.',
      })
      await sleep(380, options.signal)
      return {
        status: 'failed',
        failureReason: shouldFail
          ? 'The demo simulation could not reach the target. In a live scan, the backend would report the connection or validation failure here.'
          : 'The demo simulation was interrupted.',
        pagesCrawled: 0,
        requestsSent: 3,
      }
    }

    const { stage, detail } = stageFor(percent)
    options.onProgress({ percent, stage, detail })
    await sleep(78, options.signal)
  }

  return {
    status: 'completed',
    failureReason: null,
    pagesCrawled: shouldFail ? 0 : 34,
    requestsSent: shouldFail ? 3 : 412,
  }
}
