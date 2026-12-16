import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { useTheme, type ThemePreference } from '@/context/ThemeContext'
import { Dropdown, DropdownItem, DropdownSeparator } from '@/components/ui/Dropdown'

const THEME_OPTIONS: Array<{
  value: ThemePreference
  label: string
  icon: LucideIcon
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

const TRIGGER_CLASSES =
  'relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-ink'

export function ThemeToggle() {
  const { preference, resolvedTheme, setPreference } = useTheme()
  const TriggerIcon =
    preference === 'system' ? Monitor : preference === 'dark' ? Moon : Sun

  return (
    <Dropdown
      trigger={<TriggerIcon className="h-[18px] w-[18px]" aria-hidden="true" />}
      ariaLabel={`Color theme: ${preference === 'system' ? `System (${resolvedTheme})` : preference}. Change color theme`}
      triggerClassName={TRIGGER_CLASSES}
      panelRole="menu"
      panelLabel="Color theme"
      panelClassName="w-52"
    >
      {(close) => (
        <div>
          <div className="px-2.5 py-2">
            <p className="text-[13px] font-semibold text-ink">Appearance</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
              System follows your device setting.
            </p>
          </div>
          <DropdownSeparator />
          {THEME_OPTIONS.map((option) => {
            const selected = preference === option.value
            return (
              <DropdownItem
                key={option.value}
                icon={option.icon}
                close={close}
                onSelect={() => setPreference(option.value)}
                endAdornment={
                  selected ? (
                    <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : null
                }
              >
                {option.label}
                {selected ? <span className="sr-only"> (selected)</span> : null}
              </DropdownItem>
            )
          })}
        </div>
      )}
    </Dropdown>
  )
}
