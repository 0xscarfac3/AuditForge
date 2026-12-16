import { useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  FileText,
  History,
  LayoutDashboard,
  ScanSearch,
  Settings,
  ShieldAlert,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from './Logo'
import { cn } from '@/utils/cn'

interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Scanning',
    items: [
      { label: 'New scan', to: '/scans/new', icon: ScanSearch, end: true },
      { label: 'Scan history', to: '/scans', icon: History, end: true },
    ],
  },
  {
    label: 'Findings',
    items: [
      { label: 'Vulnerabilities', to: '/vulnerabilities', icon: ShieldAlert },
      { label: 'Reports', to: '/reports', icon: FileText },
      { label: 'AI analysis', to: '/ai-analysis', icon: Sparkles, end: true },
    ],
  },
]

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  const { user } = useAuth()

  useEffect(() => {
    if (!mobileOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseMobile()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileOpen, onCloseMobile])

  return (
    <>
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={onCloseMobile}
          aria-label="Close navigation"
        />
      ) : null}

      <aside
        id="mobile-sidebar"
        className={cn(
          'app-sidebar fixed inset-y-0 left-0 z-50 w-[264px] flex-col border-r border-line bg-surface transition-[width] duration-150',
          mobileOpen ? 'flex' : 'hidden lg:flex',
          collapsed ? 'lg:w-[76px]' : 'lg:w-64',
        )}
        aria-label="Primary navigation"
      >
        <div
          className={cn(
            'flex h-[72px] shrink-0 items-center justify-between border-b border-line px-4',
            collapsed && 'lg:justify-center lg:px-0',
          )}
        >
          <Link
            to="/dashboard"
            onClick={onCloseMobile}
            className="rounded-md focus-visible:outline-offset-4"
            aria-label="AuditForge home"
          >
            <Logo collapsed={collapsed} />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-ink lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Workspace">
          <div className="space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <p
                  className={cn(
                    'mb-1.5 px-3 text-[10px] font-semibold tracking-[0.08em] text-subtle uppercase',
                    collapsed && 'lg:hidden',
                  )}
                >
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={onCloseMobile}
                        aria-label={item.label}
                        className={({ isActive }) =>
                          cn(
                            'relative flex h-9.5 items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium transition-colors',
                            collapsed && 'lg:justify-center lg:px-0',
                            isActive
                              ? 'bg-blue-50 text-primary'
                              : 'text-muted hover:bg-slate-50 hover:text-ink',
                          )
                        }
                        title={collapsed ? item.label : undefined}
                      >
                        {({ isActive }) => (
                          <>
                            {isActive ? (
                              <span
                                className="absolute top-1/2 left-0 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary"
                                aria-hidden="true"
                              />
                            ) : null}
                            <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                            <span className={cn('truncate', collapsed && 'lg:hidden')}>
                              {item.label}
                            </span>
                          </>
                        )}
                      </NavLink>
                    )
                  })}
                </div>
              </div>
            ))}

            <div>
              <p
                className={cn(
                  'mb-1.5 px-3 text-[10px] font-semibold tracking-[0.08em] text-subtle uppercase',
                  collapsed && 'lg:hidden',
                )}
              >
                Workspace
              </p>
              <NavLink
                to="/settings"
                onClick={onCloseMobile}
                aria-label="Settings"
                className={({ isActive }) =>
                  cn(
                    'relative flex h-9.5 items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium transition-colors',
                    collapsed && 'lg:justify-center lg:px-0',
                    isActive
                      ? 'bg-blue-50 text-primary'
                      : 'text-muted hover:bg-slate-50 hover:text-ink',
                  )
                }
                title={collapsed ? 'Settings' : undefined}
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <span
                        className="absolute top-1/2 left-0 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Settings className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                    <span className={cn('truncate', collapsed && 'lg:hidden')}>Settings</span>
                  </>
                )}
              </NavLink>
            </div>
          </div>
        </nav>

        <div className="shrink-0 border-t border-line p-3">
          <div
            className={cn(
              'mb-2.5 rounded-lg border border-line bg-slate-50 px-2.5 py-2',
              collapsed && 'lg:hidden',
            )}
          >
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-medium" aria-hidden="true" />
              Demo workspace
            </p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
              Sample data only. No live scan traffic.
            </p>
          </div>

          <Link
            to="/settings"
            onClick={onCloseMobile}
            aria-label={`${user?.name ?? 'Account'} account settings`}
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-slate-50',
              collapsed && 'lg:justify-center lg:px-0',
            )}
            title={collapsed ? `${user?.name ?? 'Account'} · Settings` : undefined}
          >
            <Avatar
              initials={user?.initials ?? 'AF'}
              name={user?.name ?? 'Account'}
              size="sm"
            />
            <span className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
              <span className="block truncate text-xs font-medium text-ink">
                {user?.name ?? 'Account'}
              </span>
              <span className="block truncate text-[10px] text-muted">
                {user?.role ?? 'Security team'}
              </span>
            </span>
            <Settings
              className={cn('h-3.5 w-3.5 shrink-0 text-subtle', collapsed && 'lg:hidden')}
              aria-hidden="true"
            />
          </Link>
        </div>
      </aside>
    </>
  )
}
