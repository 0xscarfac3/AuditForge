import { useRef, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bell, Bot, LockKeyhole, Settings2, UserRound, type LucideIcon } from 'lucide-react'
import type { AIConfiguration, Preferences } from '@/types'
import { aiService } from '@/services/ai'
import { settingsService } from '@/services/settings'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { ProfileSettings } from '@/components/settings/ProfileSettings'
import { SecuritySettings } from '@/components/settings/SecuritySettings'
import { AISettings } from '@/components/settings/AISettings'
import { PreferencesSettings } from '@/components/settings/PreferencesSettings'
import { cn } from '@/utils/cn'

type TabId = 'profile' | 'security' | 'ai' | 'preferences'

interface TabOption {
  id: TabId
  label: string
  description: string
  icon: LucideIcon
}

const TABS: TabOption[] = [
  {
    id: 'profile',
    label: 'Profile',
    description: 'Name, email, and organization',
    icon: UserRound,
  },
  {
    id: 'security',
    label: 'Security',
    description: 'Password and session safety',
    icon: LockKeyhole,
  },
  {
    id: 'ai',
    label: 'AI provider',
    description: 'Model and credential settings',
    icon: Bot,
  },
  {
    id: 'preferences',
    label: 'Notifications',
    description: 'Workspace preferences',
    icon: Bell,
  },
]

interface SettingsData {
  configuration: AIConfiguration
  preferences: Preferences
}

function isTabId(value: string | null): value is TabId {
  return TABS.some((tab) => tab.id === value)
}

export function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const activeTab: TabId = isTabId(tabParam) ? tabParam : 'profile'
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const { data, loading, error, reload } = useAsyncData<SettingsData>(async () => {
    const [configuration, preferences] = await Promise.all([
      aiService.getConfiguration(),
      settingsService.getPreferences(),
    ])
    return { configuration, preferences }
  }, [])

  const selectTab = (tab: TabId) => {
    const next = new URLSearchParams(searchParams)
    if (tab === 'profile') next.delete('tab')
    else next.set('tab', tab)
    setSearchParams(next, { replace: true })
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    let nextIndex = index
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = TABS.length - 1
    const nextTab = TABS[nextIndex]
    selectTab(nextTab.id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-[11px] font-medium text-muted">Workspace administration</p>
          <h2 className="mt-1 flex items-center gap-2 text-xl font-semibold tracking-tight text-ink">
            Settings
            <Settings2 className="h-4.5 w-4.5 text-subtle" aria-hidden="true" />
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
            Manage your profile, account security, AI advisory provider, and notification
            preferences.
          </p>
        </div>
        <Badge variant="warning" className="self-start">
          Demo workspace
        </Badge>
      </div>

      <div
        role="tablist"
        aria-label="Settings sections"
        className="mt-5 flex gap-1 overflow-x-auto border-b border-line pb-px"
      >
        {TABS.map((tab, index) => {
          const Icon = tab.icon
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element
              }}
              type="button"
              role="tab"
              id={`settings-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`settings-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={cn(
                'relative flex shrink-0 items-center gap-2 rounded-t-lg px-3.5 py-3 text-left transition-colors focus-visible:outline-offset-[-2px]',
                selected
                  ? 'bg-surface text-ink'
                  : 'text-muted hover:bg-surface/60 hover:text-ink',
              )}
            >
              <Icon
                className={cn('h-4 w-4 shrink-0', selected ? 'text-primary' : 'text-subtle')}
                aria-hidden="true"
              />
              <span>
                <span className="block text-[13px] leading-tight font-medium">{tab.label}</span>
                <span className="mt-0.5 hidden text-[10px] text-muted sm:block">
                  {tab.description}
                </span>
              </span>
              {selected ? (
                <span
                  className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          )
        })}
      </div>

      <div className="mt-4">
        <div
          role="tabpanel"
          id="settings-panel-profile"
          aria-labelledby="settings-tab-profile"
          hidden={activeTab !== 'profile'}
        >
          <ProfileSettings />
        </div>

        <div
          role="tabpanel"
          id="settings-panel-security"
          aria-labelledby="settings-tab-security"
          hidden={activeTab !== 'security'}
        >
          <SecuritySettings />
        </div>

        <div
          role="tabpanel"
          id="settings-panel-ai"
          aria-labelledby="settings-tab-ai"
          hidden={activeTab !== 'ai'}
        >
          {loading && !data ? (
            <SettingsPanelSkeleton />
          ) : error ? (
            <ErrorState
              title="AI configuration could not be loaded"
              message={error}
              onRetry={reload}
            />
          ) : data ? (
            <AISettings initialConfiguration={data.configuration} />
          ) : null}
        </div>

        <div
          role="tabpanel"
          id="settings-panel-preferences"
          aria-labelledby="settings-tab-preferences"
          hidden={activeTab !== 'preferences'}
        >
          {loading && !data ? (
            <SettingsPanelSkeleton />
          ) : error ? (
            <ErrorState
              title="Preferences could not be loaded"
              message={error}
              onRetry={reload}
            />
          ) : data ? (
            <PreferencesSettings initialPreferences={data.preferences} />
          ) : null}
        </div>
      </div>

      <p className="mt-5 text-center text-[10px] leading-relaxed text-subtle">
        Demo settings are held in memory for this browser session. API keys are never stored in
        local or session storage.
      </p>
    </div>
  )
}

function SettingsPanelSkeleton() {
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]" aria-busy="true">
      <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-2 h-3 w-72 max-w-full" />
        <div className="mt-5 space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    </div>
  )
}
