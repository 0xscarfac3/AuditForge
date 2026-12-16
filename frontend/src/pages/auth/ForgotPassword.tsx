import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, CheckCircle2, Info, Mail, MailCheck } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { authService } from '@/services/auth'
import { USE_MOCK_API } from '@/lib/api-client'
import { validateEmail } from '@/utils/validation'
import { getErrorMessage } from '@/utils/errors'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!email.trim()) {
      setError('Enter the email address for your account.')
      return
    }
    if (!validateEmail(email)) {
      setError('Enter a valid email address.')
      return
    }
    setError(null)
    setFormError(null)
    setSubmitting(true)
    try {
      await authService.forgotPassword(email.trim())
      setSubmitted(true)
    } catch (requestError) {
      setFormError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <AuthLayout>
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-success">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink">Check your inbox</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            If an account exists for{' '}
            <span className="font-medium text-ink">{email.trim()}</span>, a password reset
            message will be sent.
          </p>
        </div>

        {USE_MOCK_API ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>
              Demo mode is active. No email was sent and no reset token was created. This screen
              previews the live reset flow.
            </p>
          </div>
        ) : null}

        <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted">
          <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          For your security, this response is the same whether or not an account exists.
        </div>

        <Button
          variant="secondary"
          size="lg"
          fullWidth
          className="mt-6"
          onClick={() => {
            setSubmitted(false)
            setEmail('')
          }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Use a different email
        </Button>

        <p className="mt-5 text-center text-xs text-muted">
          <Link
            to="/login"
            className="rounded font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
          >
            Back to sign in
          </Link>
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-primary">
          <Mail className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink">Reset your password</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Enter the email address associated with your AuditForge account.
        </p>
      </div>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>{formError}</p>
          </div>
        ) : null}

        <Input
          label="Email address"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setError(null)
            setFormError(null)
          }}
          placeholder="you@company.com"
          leadingIcon={Mail}
          autoComplete="email"
          required
          error={error ?? undefined}
          disabled={submitting}
        />

        {USE_MOCK_API ? (
          <div className="flex items-start gap-2.5 rounded-lg border border-line bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>Demo mode: submitting this form will not send an email or create a reset token.</p>
          </div>
        ) : null}

        <Button type="submit" size="lg" fullWidth isLoading={submitting}>
          Send reset instructions
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-muted">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 rounded font-medium text-primary transition-colors hover:text-primary-hover hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
