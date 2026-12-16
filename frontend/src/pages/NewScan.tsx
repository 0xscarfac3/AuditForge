import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Globe2,
  Info,
  Play,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import type { Scan, ScanMode, ScanProgressUpdate } from '@/types'
import { scansService } from '@/services/scans'
import { USE_MOCK_API } from '@/lib/api-client'
import { useToast } from '@/context/ToastContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Checkbox } from '@/components/ui/Checkbox'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { ErrorState } from '@/components/ui/ErrorState'
import { ScanProgress } from '@/components/scans/ScanProgress'
import {
  CHECK_CATEGORIES,
  SCAN_MODE_OPTIONS,
  getScanModeDefaults,
  getScanModeLabel,
} from '@/utils/scan-options'
import { validateTargetUrl } from '@/utils/validation'
import { getErrorMessage, isAbortError } from '@/utils/errors'
import { getHostname, pluralize } from '@/utils/format'
import { cn } from '@/utils/cn'

type PagePhase = 'form' | 'simulating' | 'completed' | 'failed' | 'submitted'

interface FormErrors {
  targetUrl?: string
  name?: string
  checks?: string
  maxPages?: string
  authorization?: string
}

export function NewScanPage() {
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const initialTarget = searchParams.get('target') ?? ''
  const [targetUrl, setTargetUrl] = useState(initialTarget)
  const [name, setName] = useState('')
  const [mode, setMode] = useState<ScanMode>('standard')
  const [maxPages, setMaxPages] = useState(100)
  const [checks, setChecks] = useState<string[]>([...CHECK_CATEGORIES])
  const [respectRobotsTxt, setRespectRobotsTxt] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [phase, setPhase] = useState<PagePhase>('form')
  const [progress, setProgress] = useState<ScanProgressUpdate>({
    percent: 0,
    stage: 'Ready',
    detail: 'Waiting to start.',
  })
  const [failureMessage, setFailureMessage] = useState('')
  const [submittedScan, setSubmittedScan] = useState<Scan | null>(null)
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const runIdRef = useRef(0)

  const targetValidation = useMemo(() => validateTargetUrl(targetUrl), [targetUrl])
  const targetHostname =
    targetValidation.valid && targetValidation.normalized
      ? getHostname(targetValidation.normalized)
      : null

  useEffect(() => {
    return () => {
      runIdRef.current += 1
      abortRef.current?.abort()
    }
  }, [])

  const toggleCheck = (check: string, checked: boolean) => {
    setChecks((current) =>
      checked ? [...current, check] : current.filter((candidate) => candidate !== check),
    )
    setErrors((current) => ({ ...current, checks: undefined }))
  }

  const handleModeChange = (nextMode: ScanMode) => {
    setMode(nextMode)
    setMaxPages(getScanModeDefaults(nextMode))
  }

  const buildConfiguration = () => ({
    mode,
    maxPages,
    checks,
    respectRobotsTxt,
    authenticated: false,
  })

  const handleStart = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: FormErrors = {}
    const urlCheck = validateTargetUrl(targetUrl)
    if (!urlCheck.valid) nextErrors.targetUrl = urlCheck.message
    if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 500) {
      nextErrors.maxPages = 'Choose a page limit between 1 and 500.'
    }
    if (checks.length === 0) nextErrors.checks = 'Select at least one check category.'
    if (!authorized) {
      nextErrors.authorization = 'Confirm your authorization before starting a scan.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const effectiveName = name.trim() || `${targetHostname ?? 'Target'} assessment`
    const input = {
      targetUrl: urlCheck.normalized ?? targetUrl.trim(),
      name: effectiveName,
      configuration: buildConfiguration(),
    }

    const runId = runIdRef.current + 1
    runIdRef.current = runId
    const controller = new AbortController()
    abortRef.current = controller
    setPhase('simulating')
    setSubmittedScan(null)
    setProgress({
      percent: 2,
      stage: 'Preparing scan',
      detail: USE_MOCK_API
        ? 'Starting the client-side demonstration.'
        : 'Submitting the target to the AuditForge backend.',
    })

    try {
      if (USE_MOCK_API) {
        const result = await scansService.simulate(
          input,
          (update) => {
            if (runIdRef.current === runId) setProgress(update)
          },
          controller.signal,
        )
        if (runIdRef.current !== runId) return
        if (result.status === 'failed') {
          setFailureMessage(result.failureReason ?? 'The demo scan could not be completed.')
          setPhase('failed')
        } else {
          setPhase('completed')
        }
      } else {
        const scan = await scansService.start(input)
        if (runIdRef.current !== runId) return
        setSubmittedScan(scan)
        setPhase('submitted')
      }
    } catch (error) {
      if (runIdRef.current !== runId) return
      if (isAbortError(error)) return
      setFailureMessage(getErrorMessage(error))
      setPhase('failed')
    } finally {
      if (runIdRef.current === runId) abortRef.current = null
    }
  }

  const handleCancelSimulation = () => {
    runIdRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
    setPhase('form')
    setAuthorized(false)
    setCancelConfirmOpen(false)
    toast.info('Simulation cancelled', 'No live requests were sent and no data was created.')
  }

  const resetToForm = () => {
    setPhase('form')
    setFailureMessage('')
    setSubmittedScan(null)
    setAuthorized(false)
  }

  if (phase === 'simulating') {
    return (
      <>
        <ScanProgress
          scanName={name.trim() || `${targetHostname ?? 'Target'} assessment`}
          targetUrl={targetValidation.normalized ?? targetUrl}
          progress={progress}
          onCancel={() => setCancelConfirmOpen(true)}
        />
        <ConfirmationDialog
          open={cancelConfirmOpen}
          onClose={() => setCancelConfirmOpen(false)}
          onConfirm={handleCancelSimulation}
          title="Cancel this simulation?"
          description="The demo progress will stop immediately. No live network traffic is sent and no scan record is created."
          confirmLabel="Cancel simulation"
          cancelLabel="Keep running"
          tone="primary"
        />
      </>
    )
  }

  if (phase === 'completed') {
    return (
      <Card className="mx-auto max-w-2xl">
        <div className="p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-success ring-1 ring-green-200">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <Badge variant="warning" className="mt-4">
            Demo simulation complete
          </Badge>
          <h2 className="mt-3 text-lg font-semibold tracking-tight text-ink">
            The scan workflow completed
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
            This was a client-side demonstration. No requests were sent to a target, no scan
            record was created, and no findings were generated.
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-3 rounded-lg border border-line bg-slate-50 p-4 text-left">
            <div>
              <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">Target</dt>
              <dd className="mt-1 truncate text-xs font-medium text-ink">
                {targetValidation.normalized ?? targetUrl}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">Profile</dt>
              <dd className="mt-1 text-xs font-medium text-ink">{getScanModeLabel(mode)}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">
                Live requests
              </dt>
              <dd className="mt-1 text-xs font-medium text-ink">0</dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">
                Generated findings
              </dt>
              <dd className="mt-1 text-xs font-medium text-ink">0</dd>
            </div>
          </dl>

          <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-left text-xs leading-relaxed text-blue-900">
            <p className="font-medium">Connect the backend to run real scans</p>
            <p className="mt-1">
              Set <span className="font-mono text-[11px]">VITE_USE_MOCK_API=false</span> when the
              FastAPI service is available. The backend remains responsible for authorization,
              SSRF protection, scan execution, and result persistence.
            </p>
          </div>

          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Button onClick={resetToForm} variant="secondary">
              Run another simulation
            </Button>
            <Link to="/vulnerabilities" className={buttonClasses('primary', 'md')}>
              Explore sample findings
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Card>
    )
  }

  if (phase === 'failed') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <ErrorState
          title={USE_MOCK_API ? 'Demo scan failed' : 'Scan could not be started'}
          message={failureMessage}
          onRetry={resetToForm}
          action={
            <Link to="/scans" className={buttonClasses('secondary', 'sm')}>
              Go to scan history
            </Link>
          }
        />
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            {USE_MOCK_API
              ? 'Demo targets ending in .invalid, localhost, and private IP ranges intentionally fail so you can preview the error state. No external traffic is sent.'
              : 'Review the target URL, backend connectivity, and authorization settings, then try again.'}
          </p>
        </div>
      </div>
    )
  }

  if (phase === 'submitted' && submittedScan) {
    return (
      <Card className="mx-auto max-w-2xl">
        <div className="p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-primary">
            <ScanSearch className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-tight text-ink">Scan submitted</h2>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
            The backend accepted {submittedScan.name}. Scan execution and authorization checks
            remain server-side.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link to="/scans" className={buttonClasses('primary', 'md')}>
              View scan history
            </Link>
            <Button variant="secondary" onClick={resetToForm}>
              Start another scan
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  const displayName = name.trim() || (targetHostname ? `${targetHostname} assessment` : 'Untitled scan')

  return (
    <form onSubmit={handleStart} noValidate>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-[11px] font-medium text-muted">Authorized targets only</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
            Configure a scoped scan
          </h2>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted">
            Define the target, choose a safe scanning profile, and confirm you have permission
            before starting.
          </p>
        </div>
        <Badge variant="warning" className="self-start">
          Demo simulation
        </Badge>
      </div>

      {Object.keys(errors).length > 0 ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-relaxed text-red-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>Review the highlighted fields below before starting the scan.</p>
        </div>
      ) : null}

      <div className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Target &amp; scope</CardTitle>
                <CardDescription>
                  The backend restricts crawling to the submitted origin and its paths.
                </CardDescription>
              </div>
              <Globe2 className="h-4 w-4 text-muted" aria-hidden="true" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Target URL"
                type="url"
                value={targetUrl}
                onChange={(event) => {
                  setTargetUrl(event.target.value)
                  setErrors((current) => ({ ...current, targetUrl: undefined }))
                }}
                placeholder="https://app.example.com"
                hint="Use a full http:// or https:// URL. Only scan applications you are authorized to test."
                autoComplete="url"
                spellCheck={false}
                required
                error={errors.targetUrl}
              />

              {targetValidation.valid && targetHostname ? (
                <div className="rounded-lg border border-line bg-slate-50 px-3.5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium text-muted">Previewed scope</span>
                    <Badge variant="primary">{targetHostname}</Badge>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                    Crawl requests are limited to this host and its paths. Third-party origins are
                    excluded. Private ranges and unapproved redirects are blocked by the backend
                    SSRF guard.
                  </p>
                  {targetValidation.message ? (
                    <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-800">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                      {targetValidation.message}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <Input
                label="Scan name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={targetHostname ? `${targetHostname} assessment` : 'Optional scan name'}
                hint="Optional. A name helps identify this run in scan history and reports."
                maxLength={80}
                autoComplete="off"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Scan configuration</CardTitle>
                <CardDescription>
                  Choose a balanced profile and the check categories to include.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <fieldset>
                <legend className="mb-2 block text-[13px] font-medium text-ink">Scan profile</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {SCAN_MODE_OPTIONS.map((option) => {
                    const selected = mode === option.id
                    return (
                      <label
                        key={option.id}
                        className={cn(
                          'relative cursor-pointer rounded-lg border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-primary/30',
                          selected
                            ? 'border-primary bg-blue-50/60'
                            : 'border-line bg-surface hover:border-line-strong hover:bg-slate-50/50',
                        )}
                      >
                        <input
                          type="radio"
                          name="scan-mode"
                          value={option.id}
                          checked={selected}
                          onChange={() => handleModeChange(option.id)}
                          className="sr-only"
                        />
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-ink">{option.label}</span>
                          <span
                            className={cn(
                              'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                              selected
                                ? 'border-primary bg-primary text-white'
                                : 'border-line-strong bg-surface',
                            )}
                            aria-hidden="true"
                          >
                            {selected ? <Check className="h-2.5 w-2.5" /> : null}
                          </span>
                        </span>
                        {option.recommended ? (
                          <span className="mt-1.5 inline-flex rounded bg-surface px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-primary uppercase ring-1 ring-blue-200 ring-inset">
                            Recommended
                          </span>
                        ) : null}
                        <span className="mt-1.5 block text-[11px] leading-relaxed text-muted">
                          {option.description}
                        </span>
                        <span className="mt-2 block text-[10px] text-subtle">
                          Up to {option.maxPages} pages
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Page limit"
                  value={String(maxPages)}
                  onChange={(event) => {
                    setMaxPages(Number(event.target.value))
                    setErrors((current) => ({ ...current, maxPages: undefined }))
                  }}
                  error={errors.maxPages}
                >
                  {[15, 30, 50, 100, 150, 250].map((pageCount) => (
                    <option key={pageCount} value={pageCount}>
                      {pageCount} pages
                    </option>
                  ))}
                </Select>
                <div className="rounded-lg border border-line bg-slate-50 px-3.5 py-2.5">
                  <p className="text-[11px] font-medium text-ink">Safe by default</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                    The demonstration profile is non-destructive. The backend applies its own
                    request limits and safeguards.
                  </p>
                </div>
              </div>

              <fieldset>
                <legend className="mb-2 block text-[13px] font-medium text-ink">
                  Check categories
                </legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {CHECK_CATEGORIES.map((check) => (
                    <Checkbox
                      key={check}
                      label={check}
                      checked={checks.includes(check)}
                      onChange={(event) => toggleCheck(check, event.target.checked)}
                    />
                  ))}
                </div>
                {errors.checks ? (
                  <p role="alert" className="mt-2 text-xs font-medium text-critical">
                    {errors.checks}
                  </p>
                ) : null}
              </fieldset>

              <Checkbox
                label="Respect robots.txt directives during discovery"
                description="Recommended for public sites. The backend always enforces its own crawl policy."
                checked={respectRobotsTxt}
                onChange={(event) => setRespectRobotsTxt(event.target.checked)}
              />
            </CardContent>
          </Card>

          <Card className="border-amber-200">
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-high ring-1 ring-amber-200">
                  <ShieldAlert className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-ink">Authorization is required</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Only scan applications you own or have explicit written permission to assess.
                    Checking this box does not grant permission, and the backend independently
                    revalidates scan scope and SSRF protections. You are responsible for the
                    targets you submit.
                  </p>
                </div>
              </div>

              <Checkbox
                label="I confirm that I am authorized to test this target."
                checked={authorized}
                onChange={(event) => {
                  setAuthorized(event.target.checked)
                  setErrors((current) => ({ ...current, authorization: undefined }))
                }}
                error={errors.authorization}
              />

              <div className="flex flex-col items-start justify-between gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
                <p className="text-[11px] text-muted">
                  {USE_MOCK_API
                    ? 'Demo mode: this action only runs the visual simulation.'
                    : 'The backend will enforce authorization and SSRF policy.'}
                </p>
                <Button type="submit" size="lg" className="w-full sm:w-auto">
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Start scan
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Scan preview</CardTitle>
                <CardDescription>Configuration summary before you start.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-0 text-xs">
              <SummaryRow label="Name" value={displayName} />
              <SummaryRow label="Target" value={targetHostname ?? 'Not set'} mono={Boolean(targetHostname)} />
              <SummaryRow label="Profile" value={getScanModeLabel(mode)} />
              <SummaryRow label="Page limit" value={`${maxPages} pages`} />
              <SummaryRow label="Checks" value={pluralize(checks.length, 'category', 'categories')} />
              <SummaryRow
                label="Authorization"
                value={authorized ? 'Confirmed' : 'Required'}
                valueClassName={authorized ? 'text-success' : 'text-high'}
              />
              <div className="pt-3">
                <p className="flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-2 text-[11px] text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                  Backend-verified scope and SSRF protection
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
              {USE_MOCK_API ? (
                <>
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  Demo mode
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Live API mode
                </>
              )}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-amber-900/85">
              {USE_MOCK_API
                ? 'Scan progress is simulated locally. No requests are sent to the target and no findings are created. Use a host ending in .invalid to preview the failure state.'
                : 'The backend is responsible for scan execution, progress reporting, and result persistence.'}
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Safety boundaries</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                'Only http:// and https:// targets are accepted.',
                'Private and loopback ranges are blocked server-side.',
                'Generated findings are not proof of exploitability.',
              ].map((item) => (
                <p key={item} className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                  {item}
                </p>
              ))}
              <Link
                to="/scans"
                className="inline-flex items-center gap-1 border-t border-line pt-3 text-[11px] font-medium text-primary hover:underline"
              >
                Review previous scans
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </aside>
      </div>
    </form>
  )
}

function SummaryRow({
  label,
  value,
  mono = false,
  valueClassName,
}: {
  label: string
  value: string
  mono?: boolean
  valueClassName?: string
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line py-2 last:border-b-0">
      <span className="shrink-0 text-muted">{label}</span>
      <span
        className={cn(
          'max-w-[190px] truncate text-right font-medium text-ink',
          mono && 'font-mono text-[11px]',
          valueClassName,
        )}
        title={value}
      >
        {value}
      </span>
    </div>
  )
}
