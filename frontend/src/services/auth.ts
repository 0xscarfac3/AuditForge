import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
  User,
} from '@/types'
import { apiRequest, ApiError, USE_MOCK_API } from '@/lib/api-client'
import { mockDelay } from './mocks/async'
import { DEMO_CREDENTIALS, MOCK_USER } from './mocks/data'

interface MockAccount {
  user: User
  password: string
}

const demoAccount: MockAccount = {
  user: { ...MOCK_USER },
  password: DEMO_CREDENTIALS.password,
}

let currentMockEmail: string = DEMO_CREDENTIALS.email
const registeredAccounts = new Map<string, MockAccount>()

function initialsFromName(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

async function mockLogin(input: LoginInput): Promise<User> {
  await mockDelay(650)
  const email = input.email.trim().toLowerCase()
  const account = email === demoAccount.user.email ? demoAccount : registeredAccounts.get(email)
  if (!account || account.password !== input.password) {
    throw new ApiError('Incorrect email or password. Try the demo credentials shown below.', 401)
  }
  currentMockEmail = email
  return { ...account.user }
}

async function mockRegister(input: RegisterInput): Promise<User> {
  await mockDelay(750)
  const email = input.email.trim().toLowerCase()
  if (email === demoAccount.user.email || registeredAccounts.has(email)) {
    throw new ApiError('An account with this email already exists.', 409)
  }
  const user: User = {
    id: `usr_demo_${Date.now().toString(36)}`,
    name: input.name.trim(),
    email,
    role: 'Security team',
    organization: 'Northwind Labs',
    initials: initialsFromName(input.name),
    createdAt: new Date().toISOString(),
  }
  registeredAccounts.set(email, { user, password: input.password })
  currentMockEmail = email
  return { ...user }
}

function getCurrentMockAccount(): MockAccount {
  if (currentMockEmail === demoAccount.user.email) return demoAccount
  const account = registeredAccounts.get(currentMockEmail)
  if (!account) throw new ApiError('Your demo session is no longer available. Sign in again.', 401)
  return account
}

async function mockUpdateProfile(input: UpdateProfileInput): Promise<User> {
  await mockDelay(500)
  const account = getCurrentMockAccount()
  const normalizedEmail = input.email.trim().toLowerCase()
  if (
    normalizedEmail !== account.user.email &&
    (normalizedEmail === demoAccount.user.email || registeredAccounts.has(normalizedEmail))
  ) {
    throw new ApiError('Another demo account already uses that email address.', 409)
  }

  const updated: User = {
    ...account.user,
    name: input.name.trim(),
    email: normalizedEmail,
    role: input.role.trim(),
    organization: input.organization.trim(),
    initials: initialsFromName(input.name),
  }

  if (account === demoAccount) {
    Object.assign(demoAccount.user, updated)
    currentMockEmail = normalizedEmail
  } else {
    registeredAccounts.delete(account.user.email)
    account.user = updated
    registeredAccounts.set(normalizedEmail, account)
    currentMockEmail = normalizedEmail
  }

  return { ...updated }
}

async function mockChangePassword(input: ChangePasswordInput): Promise<void> {
  await mockDelay(600)
  const account = getCurrentMockAccount()
  if (account.password !== input.currentPassword) {
    throw new ApiError('The current password is incorrect.', 400)
  }
  account.password = input.newPassword
}

export const authService = {
  async login(input: LoginInput): Promise<User> {
    if (USE_MOCK_API) return mockLogin(input)
    return apiRequest<User>('/api/auth/login', { method: 'POST', body: input })
  },

  async register(input: RegisterInput): Promise<User> {
    if (USE_MOCK_API) return mockRegister(input)
    return apiRequest<User>('/api/auth/register', { method: 'POST', body: input })
  },

  async forgotPassword(email: string): Promise<void> {
    if (USE_MOCK_API) {
      await mockDelay(700)
      return
    }
    await apiRequest<void>('/api/auth/forgot-password', { method: 'POST', body: { email } })
  },

  async logout(): Promise<void> {
    if (USE_MOCK_API) {
      await mockDelay(250)
      return
    }
    await apiRequest<void>('/api/auth/logout', { method: 'POST' })
  },

  async updateProfile(input: UpdateProfileInput): Promise<User> {
    if (USE_MOCK_API) return mockUpdateProfile(input)
    return apiRequest<User>('/api/auth/me', { method: 'PATCH', body: input })
  },

  async changePassword(input: ChangePasswordInput): Promise<void> {
    if (USE_MOCK_API) return mockChangePassword(input)
    await apiRequest<void>('/api/auth/change-password', { method: 'POST', body: input })
  },
}
