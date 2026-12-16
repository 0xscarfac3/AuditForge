import { Link } from 'react-router-dom'
import { CheckCircle2, Circle, Loader2, ShieldCheck } from 'lucide-react'
import type { ScanProgressUpdate } from '@/types'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { pluralize } from '@/utils/format'
import { cn } from '@/utils/cn'

const STEPS = [
  { label: 'Validate target', from: 0, to: 15 },
  { label: 'Discover surface', from: 15, to: 45 },
  { label: 'Run safe checks', from: 45, to: 78 },
  { label: 'Prioritize results', from: 78, to: 100 },
]

export function ScanProgress({
  scanName,
  targetUrl,
  progress,
  onCancel,
}: {
  scanName: string
  targetUrl: string
  progress: ScanProgressUpdate
  onCancel: () => void
}) {
  return (
    <Card className="mx-auto max-w-3xl">
      <div className="border-b border-line px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">Simulated scan in progress</h2>
            <p className="mt-1 text-xs text-muted">
              {scanName} · <span className="font-mono text-[11px] text-ink">{targetUrl}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="warning">Demo simulation</Badge>
            <span className="flex items-center gap-1.5 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-primary ring-1 ring-blue-200 ring-inset">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Running
            </span>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-8">
        <div className="flex justify-center">
          <div
            className="relative flex h-32 w-32 items-center justify-center rounded-full"
            style={{
              background: `conic-gradient(var(--color-primary) ${progress.percent * 3.6}deg, var(--color-line) 0deg)`,
            }}
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Demo scan progress"
          >
            <div className="flex h-[104px] w-[104px] flex-col items-center justify-center rounded-full bg-surface">
              <span className="text-2xl font-semibold tracking-tight text-ink">
                {progress.percent}%
              </span>
              <span className="text-[10px] font-medium text-muted">simulated</span>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center" aria-live="polite">
          <p className="text-sm font-semibold text-ink">{progress.stage}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{progress.detail}</p>
        </div>

        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-150"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        <ol className="mt-7 grid gap-3 sm:grid-cols-2">
          {STEPS.map((step) => {
            const complete = progress.percent > step.to
            const active = progress.percent >= step.from && progress.percent <= step.to
            return (
              <li key={step.label} className="flex items-center gap-2.5">
                {complete ? (
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-success" aria-hidden="true" />
                ) : active ? (
                  <Loader2 className="h-4.5 w-4.5 shrink-0 animate-spin text-primary" aria-hidden="true" />
                ) : (
                  <Circle className="h-4.5 w-4.5 shrink-0 text-subtle" aria-hidden="true" />
                )}
                <span
                  className={cn(
                    'text-xs',
                    complete
                      ? 'font-medium text-ink'
                      : active
                        ? 'font-semibold text-ink'
                        : 'text-muted',
                  )}
                >
                  {step.label}
                </span>
              </li>
            )
          })}
        </ol>

        <div className="mt-7 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            This is a <span className="font-semibold">client-side demonstration</span>. No
            requests are sent to the target and no findings are generated. Live scanning requires
            the FastAPI backend and its authorization controls.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-muted">
            {progress.percent}% complete · {pluralize(4 - Math.ceil(progress.percent / 25), 'step')}{' '}
            remaining
          </p>
          <Button variant="secondary" size="sm" onClick={onCancel}>
            Cancel simulation
          </Button>
        </div>
      </div>

      <div className="border-t border-line bg-slate-50/60 px-5 py-3 text-[11px] text-muted sm:px-6">
        You can leave this page safely. The simulation stops and no data is created.{' '}
        <Link to="/scans" className="font-medium text-primary hover:underline">
          Return to scan history
        </Link>
      </div>
    </Card>
  )
}
