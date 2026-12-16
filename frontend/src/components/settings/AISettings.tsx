import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Bot,
  Check,
  KeyRound,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import type { AIProviderId, AIConfiguration } from '@/types'
import {
  AI_PROVIDERS,
  aiService,
  getModelLabel,
  getProvider,
} from '@/services/ai'
import { useToast } from '@/context/ToastContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Select'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { getErrorMessage } from '@/utils/errors'
import { formatDateTime, formatRelativeTime } from '@/utils/format'
import { cn } from '@/utils/cn'

export function AISettings({ initialConfiguration }: { initialConfiguration: AIConfiguration }) {
  const toast = useToast()
  const [configuration, setConfiguration] = useState(initialConfiguration)
  const [providerId, setProviderId] = useState<AIProviderId>(initialConfiguration.providerId)
  const [model, setModel] = useState(initialConfiguration.model)
  const [apiKey, setApiKey] = useState('')
  const [keyError, setKeyError] = useState<string | undefined>()
  const [modelError, setModelError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)

  useEffect(() => {
    setConfiguration(initialConfiguration)
    setProviderId(initialConfiguration.providerId)
    setModel(initialConfiguration.model)
  }, [initialConfiguration])

  const provider = getProvider(providerId)
  const savedProvider = getProvider(configuration.providerId)
  const isConnected =
    configuration.status === 'configured' && configuration.providerId === providerId
  const needsNewKey = provider.requiresKey && !isConnected
  const savedModelLabel = getModelLabel(configuration.providerId, configuration.model)
  const dirty =
    providerId !== configuration.providerId ||
    model !== configuration.model ||
    apiKey.length > 0

  const selectProvider = (nextProviderId: AIProviderId) => {
    const nextProvider = getProvider(nextProviderId)
    setProviderId(nextProviderId)
    setModel(nextProvider.models[0]?.id ?? '')
    setKeyError(undefined)
    setModelError(undefined)
    setFormError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    let invalid = false
    if (!model) {
      setModelError('Choose a model for this provider.')
      invalid = true
    } else {
      setModelError(undefined)
    }
    if (needsNewKey && !apiKey.trim()) {
      setKeyError('Enter an API key to connect this provider.')
      invalid = true
    } else {
      setKeyError(undefined)
    }
    if (invalid) return

    setSaving(true)
    setFormError(null)
    try {
      const saved = await aiService.saveConfiguration({
        providerId,
        model,
        ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
      })
      setConfiguration(saved)
      setApiKey('')
      toast.success(
        'AI configuration saved',
        `${getProvider(saved.providerId).name} · ${getModelLabel(saved.providerId, saved.model)} is ready.`,
      )
    } catch (saveError) {
      setFormError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const removeCredential = async () => {
    const updated = await aiService.removeCredential()
    setConfiguration(updated)
    setApiKey('')
    setRemoveOpen(false)
    toast.success(
      'Provider credential removed',
      'New AI advisories are disabled until a provider is connected again.',
    )
  }

  return (
    <>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>AI provider</CardTitle>
              <CardDescription>
                Choose the provider and model used to explain scanner findings.
              </CardDescription>
            </div>
            <Badge variant={configuration.status === 'configured' ? 'success' : 'warning'}>
              {configuration.status === 'configured' ? 'Connected' : 'Not configured'}
            </Badge>
          </CardHeader>

          <form onSubmit={handleSubmit} noValidate>
            <CardContent className="space-y-5">
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {formError}
                </div>
              ) : null}

              <fieldset>
                <legend className="mb-2 block text-[13px] font-medium text-ink">Provider</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {AI_PROVIDERS.map((option) => {
                    const selected = providerId === option.id
                    const connectedToOption =
                      configuration.status === 'configured' &&
                      configuration.providerId === option.id
                    return (
                      <label
                        key={option.id}
                        className={cn(
                          'relative cursor-pointer rounded-lg border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-primary/30',
                          selected
                            ? 'border-primary bg-blue-50/60'
                            : 'border-line hover:border-line-strong hover:bg-slate-50/50',
                        )}
                      >
                        <input
                          type="radio"
                          name="ai-provider"
                          value={option.id}
                          checked={selected}
                          onChange={() => selectProvider(option.id)}
                          className="sr-only"
                        />
                        <span className="flex items-start justify-between gap-2">
                          <span className="flex items-center gap-2">
                            <span
                              className={cn(
                                'flex h-7 w-7 items-center justify-center rounded-md',
                                selected ? 'bg-surface text-primary' : 'bg-slate-100 text-muted',
                              )}
                            >
                              <Bot className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="text-xs font-semibold text-ink">{option.name}</span>
                          </span>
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
                        <span className="mt-1.5 block text-[11px] leading-relaxed text-muted">
                          {option.description}
                        </span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="text-[9px] font-medium tracking-wide text-subtle uppercase">
                            {option.requiresKey ? 'API key required' : 'Gateway endpoint'}
                          </span>
                          {connectedToOption ? (
                            <Badge variant="success">Saved</Badge>
                          ) : null}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              <Select
                label="Model"
                value={provider.models.some((option) => option.id === model) ? model : ''}
                onChange={(event) => {
                  setModel(event.target.value)
                  setModelError(undefined)
                }}
                error={modelError}
                required
              >
                <option value="" disabled>
                  Select a model
                </option>
                {provider.models.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </Select>

              {provider.requiresKey ? (
                <PasswordInput
                  label={needsNewKey ? 'API key' : 'Replace API key (optional)'}
                  value={apiKey}
                  onChange={(event) => {
                    setApiKey(event.target.value)
                    setKeyError(undefined)
                  }}
                  placeholder={needsNewKey ? 'Enter a provider API key' : 'Leave blank to keep the saved key'}
                  leadingIcon={KeyRound}
                  autoComplete="off"
                  required={needsNewKey}
                  error={keyError}
                  disabled={saving}
                  hint="The key is submitted to the backend on save and immediately cleared from this form. It is never written to browser storage, URLs, or logs."
                />
              ) : (
                <div className="rounded-lg border border-line bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-muted">
                  <p className="font-medium text-ink">Self-hosted gateway</p>
                  <p className="mt-1">
                    The local provider does not require a browser-entered API key. The backend
                    should route requests through your organization’s configured gateway.
                  </p>
                </div>
              )}

              <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-[11px] leading-relaxed text-blue-900">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <p>
                  Only scanner evidence and finding metadata are used to generate advisories. Do
                  not paste secrets or source code into this form. In demo mode, the submitted key
                  is not stored at all.
                </p>
              </div>
            </CardContent>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3.5 sm:px-6">
              <p className="text-[11px] text-muted">
                {dirty ? 'You have unsaved configuration changes.' : 'Configuration is saved.'}
              </p>
              <Button type="submit" isLoading={saving}>
                {!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
                Save configuration
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Current configuration</CardTitle>
                <CardDescription>What new advisories will use.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border border-line bg-slate-50 px-3.5 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      configuration.status === 'configured' ? 'bg-success' : 'bg-medium',
                    )}
                    aria-hidden="true"
                  />
                  <p className="text-[11px] font-semibold text-ink">
                    {configuration.status === 'configured' ? 'Connected' : 'Not configured'}
                  </p>
                </div>
                <p className="mt-1.5 text-xs font-medium text-ink">
                  {savedProvider.name} · {savedModelLabel}
                </p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {configuration.updatedAt
                    ? `Updated ${formatRelativeTime(configuration.updatedAt)}`
                    : 'No configuration saved'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-muted">Credential</span>
                <span className="font-medium text-ink">
                  {configuration.status === 'configured'
                    ? savedProvider.requiresKey
                      ? 'Stored by backend'
                      : 'Gateway managed'
                    : 'None'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-muted">Updated</span>
                <span className="font-medium text-ink">
                  {formatDateTime(configuration.updatedAt)}
                </span>
              </div>

              <Button
                variant="secondary"
                fullWidth
                onClick={() => setRemoveOpen(true)}
                disabled={configuration.status !== 'configured' || saving}
                className="mt-1 text-critical"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Remove credential
              </Button>
            </CardContent>
          </Card>

          <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                aria-hidden="true"
              />
              AI advisories are labelled as generated guidance. They are not independent
              verification of a vulnerability.
            </p>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        open={removeOpen}
        onClose={() => setRemoveOpen(false)}
        onConfirm={removeCredential}
        title="Remove the AI provider credential?"
        description="New AI advisories cannot be generated until a provider is connected again. Existing advisories remain readable in demo mode."
        confirmLabel="Remove credential"
        cancelLabel="Keep credential"
        tone="danger"
      />
    </>
  )
}
