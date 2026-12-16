import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Check,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { passwordChecks } from '@/utils/validation'
import { getErrorMessage } from '@/utils/errors'
import { DEMO_CREDENTIALS } from '@/services/mocks/data'
import { USE_MOCK_API } from '@/lib/api-client'
import { cn } from '@/utils/cn'

interface PasswordErrors {
  currentPassword?: string
  newPassword?: string
  confirmPassword?: string
}

const CHECKS = [
  { key: 'length', label: 'At least 10 characters' },
  { key: 'mixedCase', label: 'Uppercase and lowercase letters' },
  { key: 'number', label: 'At least one number' },
  { key: 'symbol', label: 'At least one symbol' },
] as const

export function SecuritySettings() {
  const { changePassword } = useAuth()
  const toast = useToast()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<PasswordErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const checks = passwordChecks(newPassword)
  const strongEnough = Object.values(checks).every(Boolean)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: PasswordErrors = {}
    if (!currentPassword) nextErrors.currentPassword = 'Enter your current password.'
    if (!newPassword) nextErrors.newPassword = 'Enter a new password.'
    else if (!strongEnough) {
      nextErrors.newPassword = 'Meet every password requirement below.'
    } else if (newPassword === currentPassword) {
      nextErrors.newPassword = 'Choose a password that differs from your current one.'
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'The confirmation does not match the new password.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    setFormError(null)
    try {
      await changePassword({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success(
        'Password updated',
        USE_MOCK_API
          ? 'The demo account password changed for this browser session.'
          : 'Your password has been changed.',
      )
    } catch (passwordError) {
      setFormError(getErrorMessage(passwordError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Change password</CardTitle>
            <CardDescription>
              Use a unique password that you do not reuse on other services.
            </CardDescription>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-primary">
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
          </span>
        </CardHeader>
        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {formError}
              </div>
            ) : null}

            <PasswordInput
              label="Current password"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value)
                setErrors((current) => ({ ...current, currentPassword: undefined }))
              }}
              placeholder="Enter your current password"
              leadingIcon={KeyRound}
              autoComplete="current-password"
              required
              error={errors.currentPassword}
              disabled={saving}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordInput
                label="New password"
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value)
                  setErrors((current) => ({ ...current, newPassword: undefined }))
                }}
                placeholder="Create a strong password"
                autoComplete="new-password"
                required
                error={errors.newPassword}
                disabled={saving}
              />
              <PasswordInput
                label="Confirm new password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value)
                  setErrors((current) => ({ ...current, confirmPassword: undefined }))
                }}
                placeholder="Repeat the new password"
                autoComplete="new-password"
                required
                error={errors.confirmPassword}
                disabled={saving}
              />
            </div>

            <div className="rounded-lg border border-line bg-slate-50 px-4 py-3">
              <p className="text-[11px] font-semibold text-ink">Password requirements</p>
              <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {CHECKS.map((check) => {
                  const passed = checks[check.key]
                  return (
                    <p
                      key={check.key}
                      className={cn(
                        'flex items-center gap-1.5 text-[11px]',
                        passed ? 'text-green-800' : 'text-muted',
                      )}
                    >
                      {passed ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                      ) : (
                        <X className="h-3 w-3 shrink-0 text-subtle" aria-hidden="true" />
                      )}
                      {check.label}
                    </p>
                  )
                })}
              </div>
            </div>

            {USE_MOCK_API ? (
              <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-900">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Demo account only. The initial current password is{' '}
                <span className="font-mono">{DEMO_CREDENTIALS.password}</span>. Password changes
                last for this browser session and are not sent anywhere.
              </p>
            ) : null}
          </CardContent>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3.5 sm:px-6">
            <p className="text-[11px] text-muted">
              {strongEnough ? 'Requirements met.' : 'All requirements must be met.'}
            </p>
            <Button type="submit" isLoading={saving}>
              {!saving ? <LockKeyhole className="h-4 w-4" aria-hidden="true" /> : null}
              Update password
            </Button>
          </div>
        </form>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Session security</CardTitle>
              <CardDescription>How AuditForge protects access.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                title: 'HTTP-only session cookies',
                description:
                  'Live sessions use secure backend cookies. Auth tokens are not placed in local or session storage.',
              },
              {
                title: 'No secrets in URLs',
                description:
                  'API keys are submitted to the backend in a request body, never in query strings or logs.',
              },
              {
                title: 'HTTPS enforced in production',
                description:
                  'The API client refuses non-local HTTP URLs in production builds.',
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[11px] font-medium text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
            If you suspect account compromise, change your password immediately and review recent
            scan and report activity.
          </p>
        </div>
      </div>
    </div>
  )
}
