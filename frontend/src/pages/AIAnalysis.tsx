import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  FileSearch,
  Lightbulb,
  Loader2,
  MessageSquareWarning,
  RefreshCw,
  ScanSearch,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react'
import type {
  AIAnalysis,
  AIConfiguration,
  Scan,
  Vulnerability,
} from '@/types'
import { aiService, getModelLabel, getProvider } from '@/services/ai'
import { scansService } from '@/services/scans'
import { vulnerabilitiesService } from '@/services/vulnerabilities'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useToast } from '@/context/ToastContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonClasses } from '@/components/ui/Button'
import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Select'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SourceTag } from '@/components/ui/SourceTag'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton'
import { getErrorMessage } from '@/utils/errors'
import { formatDateTime, formatRelativeTime, getHostname, getPathname } from '@/utils/format'
import { SEVERITY_COLORS, SEVERITY_RANK } from '@/utils/severity'
import { cn } from '@/utils/cn'

interface AIAnalysisPageData {
  findings: Vulnerability[]
  scans: Scan[]
  configuration: AIConfiguration
}

export function AIAnalysisPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filter, setFilter] = useState('')
  const { data, loading, error, reload } = useAsyncData<AIAnalysisPageData>(async () => {
    const [findings, scans, configuration] = await Promise.all([
      vulnerabilitiesService.list(),
      scansService.list(),
      aiService.getConfiguration(),
    ])
    return { findings, scans, configuration }
  }, [])

  const requestedId = searchParams.get('vuln')
  const sortedFindings = useMemo(
    () =>
      [...(data?.findings ?? [])].sort(
        (first, second) =>
          SEVERITY_RANK[first.severity] - SEVERITY_RANK[second.severity] ||
          new Date(second.detectedAt).getTime() - new Date(first.detectedAt).getTime(),
      ),
    [data],
  )

  const selectedFinding = useMemo(() => {
    if (!sortedFindings.length) return null
    return sortedFindings.find((finding) => finding.id === requestedId) ?? sortedFindings[0]
  }, [sortedFindings, requestedId])

  const filteredFindings = useMemo(() => {
    const normalized = filter.trim().toLowerCase()
    if (!normalized) return sortedFindings
    return sortedFindings.filter(
      (finding) =>
        finding.title.toLowerCase().includes(normalized) ||
        finding.affectedUrl.toLowerCase().includes(normalized) ||
        finding.category.toLowerCase().includes(normalized) ||
        finding.severity.includes(normalized),
    )
  }, [sortedFindings, filter])

  const selectFinding = (findingId: string) => {
    const next = new URLSearchParams(searchParams)
    next.set('vuln', findingId)
    setSearchParams(next)
  }

  if (loading && !data) return <AIAnalysisSkeleton />

  if (error) {
    return (
      <ErrorState
        title="AI analysis is unavailable"
        message={error}
        onRetry={reload}
        className="mt-2"
      />
    )
  }

  if (!data || sortedFindings.length === 0) {
    return (
      <div className="mt-2">
        <EmptyState
          icon={Sparkles}
          title="No findings to analyze"
          description="AI analysis works from scanner-reported findings. Complete an authorized scan first, or explore the sample dataset."
          action={
            <Link to="/scans/new" className={buttonClasses('primary', 'sm')}>
              <ScanSearch className="h-4 w-4" aria-hidden="true" />
              Configure a scan
            </Link>
          }
        />
      </div>
    )
  }

  const configuration = data.configuration
  const provider = getProvider(configuration.providerId)
  const providerModel = getModelLabel(configuration.providerId, configuration.model)
  const isConfigured = configuration.status === 'configured'

  return (
    <div>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-[11px] font-medium text-muted">Advisory workspace</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">AI analysis</h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
            Generate a clearly labelled, evidence-based explanation of a scanner finding. AI
            guidance supports review; it does not verify or confirm a vulnerability.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 shadow-card">
          <span
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-md',
              isConfigured ? 'bg-blue-50 text-primary' : 'bg-amber-50 text-medium',
            )}
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] font-semibold text-ink">
              {isConfigured ? `${provider.name} · ${providerModel}` : 'No provider configured'}
            </span>
            <span className="block text-[10px] text-muted">
              {isConfigured ? 'Ready to generate guidance' : 'Add a provider in Settings'}
            </span>
          </span>
          <Link
            to="/settings?tab=ai"
            className="ml-1 inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-semibold text-primary hover:bg-blue-50"
          >
            <Settings className="h-3 w-3" aria-hidden="true" />
            Manage
          </Link>
        </div>
      </div>

      {!isConfigured ? (
        <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 leading-relaxed text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Existing advisories remain readable, but new generation is disabled until an AI
            provider is configured.
          </p>
          <Link
            to="/settings?tab=ai"
            className="shrink-0 rounded-md bg-surface px-2.5 py-1.5 font-semibold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
          >
            Configure provider
          </Link>
        </div>
      ) : null}

      <div className="mt-5 xl:hidden">
        <Card>
          <CardContent className="p-4">
            <Select
              label="Finding to analyze"
              value={selectedFinding?.id ?? ''}
              onChange={(event) => selectFinding(event.target.value)}
            >
              {sortedFindings.map((finding) => (
                <option key={finding.id} value={finding.id}>
                  {finding.title} · {getHostname(finding.affectedUrl)}
                </option>
              ))}
            </Select>
          </CardContent>
        </Card>
      </div>

      <div className="mt-5 grid items-start gap-4 xl:grid-cols-[290px_minmax(0,1fr)]">
        <aside className="hidden xl:block xl:sticky xl:top-24">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Choose a finding</CardTitle>
                <CardDescription>Sorted by severity.</CardDescription>
              </div>
              <Badge variant="neutral">{sortedFindings.length}</Badge>
            </CardHeader>
            <div className="border-b border-line p-3">
              <SearchInput
                value={filter}
                onChange={setFilter}
                placeholder="Filter findings…"
                ariaLabel="Filter findings for AI analysis"
              />
            </div>
            <div className="max-h-[560px] overflow-y-auto p-2">
              {filteredFindings.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-muted">
                  No findings match “{filter.trim()}”.
                </p>
              ) : (
                <div className="space-y-0.5">
                  {filteredFindings.map((finding) => {
                    const selected = selectedFinding?.id === finding.id
                    return (
                      <button
                        key={finding.id}
                        type="button"
                        onClick={() => selectFinding(finding.id)}
                        aria-current={selected ? 'true' : undefined}
                        className={cn(
                          'group relative flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-colors',
                          selected ? 'bg-blue-50' : 'hover:bg-slate-50',
                        )}
                      >
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: SEVERITY_COLORS[finding.severity] }}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              'block text-[12px] leading-snug font-medium',
                              selected ? 'text-primary' : 'text-ink',
                            )}
                          >
                            {finding.title}
                          </span>
                          <span className="mt-0.5 block truncate font-mono text-[10px] text-muted">
                            {getHostname(finding.affectedUrl)}
                          </span>
                          <span className="mt-1 flex items-center gap-1.5">
                            <SeverityBadge severity={finding.severity} showDot={false} />
                            <span className="text-[10px] text-subtle">{finding.category}</span>
                          </span>
                        </span>
                        <ChevronRight
                          className={cn(
                            'mt-1 h-3.5 w-3.5 shrink-0',
                            selected ? 'text-primary' : 'text-subtle',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
            <div className="border-t border-line px-3 py-2.5">
              <Link
                to="/vulnerabilities"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
              >
                Browse all findings
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </aside>

        <div className="min-w-0 space-y-4">
          {selectedFinding ? (
            <>
              <ScannerContextCard finding={selectedFinding} />
              <AIAnalysisPanel
                finding={selectedFinding}
                configuration={configuration}
                isConfigured={isConfigured}
              />
            </>
          ) : (
            <EmptyState
              icon={FileSearch}
              title="Choose a finding"
              description="Select a scanner-reported finding to load its evidence and analysis."
            />
          )}
        </div>
      </div>
    </div>
  )
}

function ScannerContextCard({ finding }: { finding: Vulnerability }) {
  return (
    <Card>
      <CardHeader>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <SourceTag source="scanner" />
            <SeverityBadge severity={finding.severity} />
            <StatusBadge status={finding.status} />
          </div>
          <CardTitle className="mt-2 text-base leading-snug">{finding.title}</CardTitle>
          <CardDescription className="font-mono">
            {getHostname(finding.affectedUrl)}
            {getPathname(finding.affectedUrl)}
          </CardDescription>
        </div>
        <Link
          to={`/vulnerabilities/${encodeURIComponent(finding.id)}`}
          className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-primary hover:bg-blue-50"
        >
          Full finding
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs leading-relaxed text-muted">{finding.description}</p>
        <div className="rounded-lg border border-line bg-slate-50 px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-muted uppercase">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            What the scanner observed
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink">{finding.evidence.observed}</p>
        </div>
        <details className="group rounded-lg border border-line">
          <summary className="cursor-pointer list-none px-3.5 py-2.5 text-[11px] font-medium text-muted transition-colors hover:bg-slate-50 hover:text-ink">
            <span className="inline-flex items-center gap-1.5">
              <ChevronRight
                className="h-3.5 w-3.5 transition-transform group-open:rotate-90"
                aria-hidden="true"
              />
              Inspect captured request and response
            </span>
          </summary>
          <div className="space-y-2 border-t border-line p-3">
            <pre className="evidence-code max-h-44 overflow-auto rounded-md bg-slate-950 px-3 py-2.5 text-slate-200">
              {finding.evidence.request}
            </pre>
            <pre className="evidence-code max-h-44 overflow-auto rounded-md bg-slate-950 px-3 py-2.5 text-slate-200">
              {finding.evidence.response}
            </pre>
          </div>
        </details>
      </CardContent>
    </Card>
  )
}

function AIAnalysisPanel({
  finding,
  configuration,
  isConfigured,
}: {
  finding: Vulnerability
  configuration: AIConfiguration
  isConfigured: boolean
}) {
  const toast = useToast()
  const { data: analysis, loading, error, reload } = useAsyncData<AIAnalysis | null>(
    () => aiService.getAnalysis(finding.id),
    [finding.id],
  )
  const [generating, setGenerating] = useState(false)
  const [generationError, setGenerationError] = useState<string | null>(null)

  useEffect(() => {
    setGenerationError(null)
    setGenerating(false)
  }, [finding.id])

  const provider = getProvider(configuration.providerId)

  const generate = async () => {
    if (!isConfigured || generating) return
    setGenerating(true)
    setGenerationError(null)
    try {
      await aiService.generateAnalysis(finding.id)
      toast.success(
        'AI advisory generated',
        'This is AI-generated guidance from scanner evidence, not independent verification.',
      )
      reload()
    } catch (generateError) {
      const message = getErrorMessage(generateError)
      setGenerationError(message)
      toast.error('Advisory could not be generated', message)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <CardTitle>AI-generated advisory</CardTitle>
            <SourceTag source="ai" />
          </div>
          <CardDescription>
            Explanation and remediation guidance derived from the scanner evidence above.
          </CardDescription>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void generate()}
            isLoading={generating}
            disabled={!isConfigured || loading}
          >
            {!generating ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            {analysis ? 'Regenerate' : 'Generate advisory'}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {!isConfigured ? (
          <div className="flex flex-col gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 leading-relaxed">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              No AI provider is configured. Add a provider in Settings to generate new advisory
              content.
            </p>
            <Link
              to="/settings?tab=ai"
              className="shrink-0 rounded-md bg-surface px-2.5 py-1.5 text-center font-semibold ring-1 ring-amber-200 hover:bg-amber-100"
            >
              Open settings
            </Link>
          </div>
        ) : null}

        {generationError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-relaxed text-red-800"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">The advisory could not be generated.</p>
              <p className="mt-0.5">{generationError}</p>
            </div>
          </div>
        ) : null}

        {loading && !analysis ? (
          <div className="space-y-5" aria-busy="true" aria-label="Loading AI advisory">
            <Skeleton className="h-16 rounded-lg" />
            <SkeletonText lines={4} />
            <SkeletonText lines={3} />
          </div>
        ) : error ? (
          <ErrorState
            title="The AI advisory could not be loaded"
            message={error}
            onRetry={reload}
          />
        ) : analysis ? (
          <AnalysisContent analysis={analysis} />
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-slate-50/60 px-5 py-8 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-primary">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-sm font-semibold text-ink">No advisory yet</h3>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
              Generate an explanation from this finding’s captured evidence. The model is told it
              has not received source code and must not claim verification.
            </p>
            <Button
              className="mt-4"
              onClick={() => void generate()}
              isLoading={generating}
              disabled={!isConfigured}
            >
              {!generating ? <Sparkles className="h-4 w-4" aria-hidden="true" /> : null}
              {isConfigured
                ? `Generate with ${provider.name}`
                : 'Configure an AI provider first'}
            </Button>
          </div>
        )}

        <div className="flex flex-col justify-between gap-2 border-t border-line pt-4 text-[10px] leading-relaxed text-subtle sm:flex-row sm:items-center">
          <p>
            AI-generated content can be incomplete or incorrect. Verify findings and remediation
            before making security decisions.
          </p>
          <span className="inline-flex shrink-0 items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            No source code or secrets sent
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

function AnalysisContent({ analysis }: { analysis: AIAnalysis }) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-900">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Generated by {analysis.providerLabel} · {analysis.model}
          </p>
          <span className="text-[10px] text-blue-800/80">
            {formatDateTime(analysis.generatedAt)}
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-blue-900/85">
          This is AI-generated guidance based on scanner evidence. It has not been independently
          verified and is not a substitute for code review or manual testing.
        </p>
      </div>

      <AdvisorySection
        icon={MessageSquareWarning}
        title="What this might mean"
        items={analysis.explanation}
      />
      <AdvisorySection icon={Lightbulb} title="Potential impact" items={analysis.potentialImpact} />
      <AdvisorySection icon={Wrench} title="Remediation guidance" items={analysis.remediation} />
      <AdvisorySection
        icon={AlertTriangle}
        title="Limitations and verification notes"
        items={analysis.limitations}
        tone="warning"
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3 text-[10px] text-muted">
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          Advisory shown separately from scanner evidence
        </span>
        <span className="inline-flex items-center gap-1">
          <Loader2 className="h-3 w-3 text-subtle" aria-hidden="true" />
          Generated {formatRelativeTime(analysis.generatedAt)}
        </span>
      </div>
    </div>
  )
}

function AdvisorySection({
  icon: Icon,
  title,
  items,
  tone = 'default',
}: {
  icon: typeof Lightbulb
  title: string
  items: string[]
  tone?: 'default' | 'warning'
}) {
  return (
    <section>
      <h3
        className={cn(
          'flex items-center gap-1.5 text-[12px] font-semibold',
          tone === 'warning' ? 'text-amber-900' : 'text-ink',
        )}
      >
        <Icon
          className={cn('h-3.5 w-3.5', tone === 'warning' ? 'text-medium' : 'text-primary')}
          aria-hidden="true"
        />
        {title}
      </h3>
      <div
        className={cn(
          'mt-2 space-y-2 rounded-lg border px-3.5 py-3',
          tone === 'warning'
            ? 'border-amber-200 bg-amber-50/70'
            : 'border-line bg-slate-50/60',
        )}
      >
        {items.map((item) => (
          <p
            key={item}
            className={cn(
              'text-xs leading-relaxed',
              tone === 'warning' ? 'text-amber-900' : 'text-muted',
            )}
          >
            {item}
          </p>
        ))}
      </div>
    </section>
  )
}

function AIAnalysisSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading AI analysis">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-full max-w-2xl" />
      </div>
      <div className="mt-5 grid gap-4 xl:grid-cols-[290px_minmax(0,1fr)]">
        <Skeleton className="hidden h-[480px] rounded-xl xl:block" />
        <div className="space-y-4">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-[420px] rounded-xl" />
        </div>
      </div>
    </div>
  )
}
