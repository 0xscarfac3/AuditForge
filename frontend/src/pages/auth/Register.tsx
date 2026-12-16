import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, Check, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { Input } from '@/components/ui/Input'
import { Checkbox } from '@/components/ui/Checkbox'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import {
  passwordChecks,
  validateEmail,
} from '@/utils/validation'
import { getErrorMessage } from '@/utils/errors'
import { cn } from '@/utils/cn'

interface RegisterErrors {
  name?: string
  email?: string
  password?: string
  confirmPassword?: string
  authorization?: string
  form?: string
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [authorized, setAuthorized] = useState(false)
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const checks = passwordChecks(password)
  const passwordStrength = [checks.length, checks.mixedCase, checks.number, checks.symbol].filter(
    Boolean,
  ).length

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: RegisterErrors = {}
    if (!name.trim()) nextErrors.name = 'Enter your full name.'
    else if (name.trim().length < 2) nextErrors.name = 'Name must be at least 2 characters.'
    if (!email.trim()) nextErrors.email = 'Enter your email address.'
    else if (!validateEmail(email)) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Choose a password.'
    else if (Object.values(checks).some((check) => !check)) {
      nextErrors.password = 'Meet all four password requirements.'
    }
    if (!confirmPassword) nextErrors.confirmPassword = 'Confirm your password.'
    else if (password !== confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.'
    if (!authorized) {
      nextErrors.authorization = 'Confirm that you are authorized to test the targets you add.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const newUser = await register({ name: name.trim(), email: email.trim(), password })
      toast.success('Account created', `Welcome to AuditForge, ${newUser.name}.`)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setErrors({ form: getErrorMessage(error) })
    } finally {
      setSubmitting(false)
    }
  }

  const clearError = (field: keyof RegisterErrors) => {
    if (errors[field] || errors.form) {
      setErrors((current) => ({ ...current, [field]: undefined, form: undefined }))
    }
  }

  return (
    <AuthLayout>
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Create your account</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Set up an authorized security workspace. Your demo account stays on this device.
        </p>
      </div>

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
          label="Full name"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            clearError('name')
          }}
          placeholder="Alex Morgan"
          leadingIcon={UserRound}
          autoComplete="name"
          required
          error={errors.name}
          disabled={submitting}
        />

        <Input
          label="Work email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            clearError('email')
          }}
          placeholder="you@company.com"
          leadingIcon={Mail}
          autoComplete="email"
          required
          error={errors.email}
          disabled={submitting}
        />

        <div>
          <PasswordInput
            label="Password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              clearError('password')
            }}
            placeholder="At least 10 characters"
            leadingIcon={LockKeyhole}
            autoComplete="new-password"
            required
            error={errors.password}
            disabled={submitting}
          />
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1" aria-live="polite">
            <PasswordRequirement met={checks.length} label="10+ characters" />
            <PasswordRequirement met={checks.mixedCase} label="Upper & lowercase" />
            <PasswordRequirement met={checks.number} label="At least one number" />
            <PasswordRequirement met={checks.symbol} label="At least one symbol" />
          </div>
          <div className="mt-2 flex items-center gap-2" aria-hidden="true">
            <div className="flex flex-1 gap-1">
              {[1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={cn(
                    'h-1 flex-1 rounded-full transition-colors',
                    passwordStrength >= level
                      ? passwordStrength >= 3
                        ? 'bg-success'
                        : 'bg-medium'
                      : 'bg-slate-200',
                  )}
                />
              ))}
            </div>
            <span className="w-14 text-right text-[10px] text-muted">
              {password.length === 0
                ? ''
                : passwordStrength <= 1
                  ? 'Weak'
                  : passwordStrength <= 3
                    ? 'Fair'
                    : 'Strong'}
            </span>
          </div>
        </div>

        <PasswordInput
          label="Confirm password"
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value)
            clearError('confirmPassword')
          }}
          placeholder="Re-enter your password"
          leadingIcon={LockKeyhole}
          autoComplete="new-password"
          required
          error={errors.confirmPassword}
          disabled={submitting}
        />

        <Checkbox
          label="I confirm that I own or have explicit written permission to test every target I add."
          checked={authorized}
          onChange={(event) => {
            setAuthorized(event.target.checked)
            clearError('authorization')
          }}
          error={errors.authorization}
          disabled={submitting}
        />

        <Button type="submit" size="lg" fullWidth isLoading={submitting}>
          Create account
          {!submitting ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-muted">
        Already have an account?{' '}
        <Link
          to="/login"
          className="rounded font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}

function PasswordRequirement({ met, label }: { met: boolean; label: string }) {
  return (
    <span
      className={cn(
        'flex items-center gap-1.5 text-[10px]',
        met ? 'text-success' : 'text-muted',
      )}
    >
      <span
        className={cn(
          'flex h-3.5 w-3.5 items-center justify-center rounded-full border',
          met ? 'border-success bg-success text-white' : 'border-line bg-surface',
        )}
        aria-hidden="true"
      >
        {met ? <Check className="h-2.5 w-2.5" /> : null}
      </span>
      {label}
      <span className="sr-only">{met ? ' requirement met' : ' requirement not met'}</span>
    </span>
  )
}
