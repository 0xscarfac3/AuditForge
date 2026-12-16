import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, Info, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { DEMO_CREDENTIALS } from '@/services/mocks/data'
import { validateEmail } from '@/utils/validation'
import { getErrorMessage } from '@/utils/errors'

interface LoginErrors {
  email?: string
  password?: string
  form?: string
}

export function LoginPage() {
  const { login, user, authNotice } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const [email, setEmail] = useState<string>(DEMO_CREDENTIALS.email)
  const [password, setPassword] = useState<string>(DEMO_CREDENTIALS.password)
  const [errors, setErrors] = useState<LoginErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const from = (location.state as { from?: string } | null)?.from
  const destination = from && from.startsWith('/') ? from : '/dashboard'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: LoginErrors = {}
    if (!email.trim()) nextErrors.email = 'Enter your email address.'
    else if (!validateEmail(email)) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Enter your password.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const authenticatedUser = await login({ email: email.trim(), password })
      toast.success('Welcome back', `Signed in as ${authenticatedUser.name}.`)
      navigate(destination, { replace: true })
    } catch (error) {
      setErrors({ form: getErrorMessage(error) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-primary">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink">Welcome back</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Sign in to review scans, prioritize findings, and generate reports.
        </p>
      </div>

      {user ? (
        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <p>
            You are already signed in as <span className="font-semibold">{user.name}</span>.{' '}
            <Link to="/dashboard" className="font-semibold underline underline-offset-2">
              Continue to workspace
            </Link>
          </p>
        </div>
      ) : null}

      {authNotice ? (
        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <p>{authNotice}</p>
        </div>
      ) : null}

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        {errors.form ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>{errors.form}</p>
          </div>
        ) : null}

        <Input
          label="Email address"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (errors.email || errors.form) setErrors((current) => ({ ...current, email: undefined, form: undefined }))
          }}
          placeholder="you@company.com"
          leadingIcon={Mail}
          autoComplete="email"
          required
          error={errors.email}
          disabled={submitting}
        />

        <PasswordInput
          label="Password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (errors.password || errors.form)
              setErrors((current) => ({ ...current, password: undefined, form: undefined }))
          }}
          placeholder="Enter your password"
          leadingIcon={LockKeyhole}
          autoComplete="current-password"
          required
          error={errors.password}
          disabled={submitting}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="rounded text-xs font-medium text-primary transition-colors hover:text-primary-hover hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" fullWidth isLoading={submitting}>
          Sign in
          {!submitting ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
        </Button>
      </form>

      <div className="mt-5 rounded-lg border border-line bg-slate-50 px-3.5 py-3">
        <p className="text-[11px] font-semibold text-ink">Demo access</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          This workspace opens with sample data. Credentials:{' '}
          <span className="font-mono text-[10px] text-ink">{DEMO_CREDENTIALS.email}</span>{' '}
          /{' '}
          <span className="font-mono text-[10px] text-ink">{DEMO_CREDENTIALS.password}</span>
        </p>
      </div>

      <p className="mt-6 text-center text-xs text-muted">
        New to AuditForge?{' '}
        <Link
          to="/register"
          className="rounded font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
