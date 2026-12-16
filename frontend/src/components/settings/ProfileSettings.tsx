import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, Building2, Mail, Save, UserRound } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Avatar } from '@/components/ui/Avatar'
import { validateEmail } from '@/utils/validation'
import { getErrorMessage } from '@/utils/errors'
import { formatDate } from '@/utils/format'

interface ProfileErrors {
  name?: string
  email?: string
  role?: string
  organization?: string
}

export function ProfileSettings() {
  const { user, updateProfile } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [role, setRole] = useState(user?.role ?? '')
  const [organization, setOrganization] = useState(user?.organization ?? '')
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!user) return
    setName(user.name)
    setEmail(user.email)
    setRole(user.role)
    setOrganization(user.organization)
  }, [user])

  const dirty =
    name !== (user?.name ?? '') ||
    email !== (user?.email ?? '') ||
    role !== (user?.role ?? '') ||
    organization !== (user?.organization ?? '')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: ProfileErrors = {}
    if (name.trim().length < 2) nextErrors.name = 'Enter your full name.'
    if (!validateEmail(email)) nextErrors.email = 'Enter a valid email address.'
    if (!role.trim()) nextErrors.role = 'Enter your role or team.'
    if (!organization.trim()) nextErrors.organization = 'Enter your organization.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    setFormError(null)
    try {
      const updated = await updateProfile({
        name: name.trim(),
        email: email.trim(),
        role: role.trim(),
        organization: organization.trim(),
      })
      setName(updated.name)
      setEmail(updated.email)
      setRole(updated.role)
      setOrganization(updated.organization)
      toast.success('Profile updated', 'Your workspace profile has been saved.')
    } catch (profileError) {
      setFormError(getErrorMessage(profileError))
    } finally {
      setSaving(false)
    }
  }

  const reset = () => {
    if (!user) return
    setName(user.name)
    setEmail(user.email)
    setRole(user.role)
    setOrganization(user.organization)
    setErrors({})
    setFormError(null)
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Profile details</CardTitle>
            <CardDescription>
              This name and organization appear on scans and reports.
            </CardDescription>
          </div>
          <Badge variant="warning">Demo workspace</Badge>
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

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setErrors((current) => ({ ...current, name: undefined }))
                }}
                leadingIcon={UserRound}
                autoComplete="name"
                required
                error={errors.name}
                disabled={saving}
              />
              <Input
                label="Email address"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setErrors((current) => ({ ...current, email: undefined }))
                }}
                leadingIcon={Mail}
                autoComplete="email"
                required
                error={errors.email}
                disabled={saving}
              />
              <Input
                label="Role or team"
                value={role}
                onChange={(event) => {
                  setRole(event.target.value)
                  setErrors((current) => ({ ...current, role: undefined }))
                }}
                placeholder="Security Engineer"
                autoComplete="organization-title"
                required
                error={errors.role}
                disabled={saving}
              />
              <Input
                label="Organization"
                value={organization}
                onChange={(event) => {
                  setOrganization(event.target.value)
                  setErrors((current) => ({ ...current, organization: undefined }))
                }}
                leadingIcon={Building2}
                placeholder="Your company"
                autoComplete="organization"
                required
                error={errors.organization}
                disabled={saving}
              />
            </div>

            <p className="text-[11px] leading-relaxed text-muted">
              Demo mode keeps profile changes in memory for this session. In live mode the backend
              should validate the email change and may require re-authentication.
            </p>
          </CardContent>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3.5 sm:px-6">
            <p className="text-[11px] text-muted">
              {dirty ? 'You have unsaved changes.' : 'All profile changes are saved.'}
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={reset} disabled={!dirty || saving}>
                Reset
              </Button>
              <Button type="submit" isLoading={saving} disabled={!dirty}>
                {!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
                Save profile
              </Button>
            </div>
          </div>
        </form>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardContent className="text-center">
            <div className="mx-auto flex justify-center">
              <Avatar
                initials={user?.initials ?? 'AF'}
                name={user?.name ?? 'Account'}
                size="lg"
              />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-ink">{user?.name ?? 'Account'}</h3>
            <p className="mt-0.5 text-xs text-muted">{user?.role ?? 'Security team'}</p>
            <p className="mt-1 text-[11px] text-subtle">{user?.organization}</p>
            <div className="mt-4 border-t border-line pt-3 text-left text-[11px]">
              <div className="flex items-center justify-between gap-2 py-0.5">
                <span className="text-muted">Member since</span>
                <span className="font-medium text-ink">{formatDate(user?.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 py-0.5">
                <span className="text-muted">Workspace</span>
                <span className="font-medium text-ink">Northwind Labs</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-semibold text-amber-900">Sample workspace</p>
          <p className="mt-1 text-[11px] leading-relaxed text-amber-900/85">
            Scan history and findings use local sample data. Profile changes do not affect any
            external account.
          </p>
        </div>
      </div>
    </div>
  )
}
