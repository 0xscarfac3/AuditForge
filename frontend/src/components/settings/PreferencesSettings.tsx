import { useEffect, useState } from 'react'
import { AlertTriangle, Bell, Mail, Save, ShieldAlert } from 'lucide-react'
import type { Preferences } from '@/types'
import { settingsService } from '@/services/settings'
import { useToast } from '@/context/ToastContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Toggle } from '@/components/ui/Toggle'
import { getErrorMessage } from '@/utils/errors'
import { USE_MOCK_API } from '@/lib/api-client'

const PREFERENCE_ROWS: {
  key: keyof Preferences
  label: string
  description: string
  icon: typeof Bell
}[] = [
  {
    key: 'notifyOnScanComplete',
    label: 'Scan completion notifications',
    description: 'Let me know when a scan finishes so I can review new findings.',
    icon: Bell,
  },
  {
    key: 'notifyOnCriticalFindings',
    label: 'Critical finding alerts',
    description: 'Notify me when a scan reports a critical-severity finding.',
    icon: ShieldAlert,
  },
  {
    key: 'weeklyDigest',
    label: 'Weekly security digest',
    description: 'Send a weekly summary of scan activity and unresolved findings.',
    icon: Mail,
  },
]

export function PreferencesSettings({
  initialPreferences,
}: {
  initialPreferences: Preferences
}) {
  const toast = useToast()
  const [preferences, setPreferences] = useState(initialPreferences)
  const [savedPreferences, setSavedPreferences] = useState(initialPreferences)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    setPreferences(initialPreferences)
    setSavedPreferences(initialPreferences)
  }, [initialPreferences])

  const dirty = (Object.keys(preferences) as (keyof Preferences)[]).some(
    (key) => preferences[key] !== savedPreferences[key],
  )

  const updatePreference = (key: keyof Preferences, value: boolean) => {
    setPreferences((current) => ({ ...current, [key]: value }))
    setFormError(null)
  }

  const save = async () => {
    setSaving(true)
    setFormError(null)
    try {
      const updated = await settingsService.updatePreferences(preferences)
      setPreferences(updated)
      setSavedPreferences(updated)
      toast.success('Preferences saved', 'Notification preferences have been updated.')
    } catch (saveError) {
      setFormError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const reset = () => {
    setPreferences(savedPreferences)
    setFormError(null)
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              Choose which workspace events should prompt a notification.
            </CardDescription>
          </div>
          <Badge variant="neutral">
            {Object.values(preferences).filter(Boolean).length} enabled
          </Badge>
        </CardHeader>
        <CardContent className="space-y-0">
          {formError ? (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {formError}
            </div>
          ) : null}

          {PREFERENCE_ROWS.map((row, index) => {
            const Icon = row.icon
            return (
              <div
                key={row.key}
                className={index > 0 ? 'border-t border-line py-4 first:pt-0' : 'py-0 pb-4'}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-muted">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <Toggle
                    label={row.label}
                    description={row.description}
                    checked={preferences[row.key]}
                    onChange={(checked) => updatePreference(row.key, checked)}
                    disabled={saving}
                    className="flex-1"
                  />
                </div>
              </div>
            )
          })}

          <p className="border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
            {USE_MOCK_API
              ? 'Demo mode stores preferences only for this browser session. No email or push notification is sent.'
              : 'Notification delivery is managed by the backend. Contact your workspace administrator if messages do not arrive.'}
          </p>
        </CardContent>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3.5 sm:px-6">
          <p className="text-[11px] text-muted">
            {dirty ? 'You have unsaved preference changes.' : 'Preferences are saved.'}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={reset} disabled={!dirty || saving}>
              Reset
            </Button>
            <Button onClick={() => void save()} isLoading={saving} disabled={!dirty}>
              {!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
              Save preferences
            </Button>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Delivery</CardTitle>
              <CardDescription>Current notification channels.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-muted">In-app notifications</span>
              <span className="font-medium text-success">Enabled</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-muted">Email</span>
              <span className="font-medium text-ink">
                {preferences.weeklyDigest || preferences.notifyOnCriticalFindings
                  ? 'Selected events'
                  : 'Off'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-muted">Push</span>
              <span className="font-medium text-muted">Not configured</span>
            </div>
            <p className="border-t border-line pt-3 text-[10px] leading-relaxed text-subtle">
              In-app notifications are shown in the header. Delivery in live mode requires backend
              integration and verified contact settings.
            </p>
          </CardContent>
        </Card>

        <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
            <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            Critical finding alerts are a convenience, not a monitoring guarantee. Review scan
            results regularly.
          </p>
        </div>
      </div>
    </div>
  )
}
