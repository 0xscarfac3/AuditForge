import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
} from 'lucide-react'
import { MOCK_NOTIFICATIONS } from '@/services/mocks/data'
import type { AppNotification } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { Avatar } from '@/components/ui/Avatar'
import { Dropdown, DropdownItem, DropdownSeparator } from '@/components/ui/Dropdown'
import { getPageMeta } from './pageMeta'
import { SearchDialog } from './SearchDialog'
import { ThemeToggle } from './ThemeToggle'
import { formatRelativeTime } from '@/utils/format'
import { getErrorMessage } from '@/utils/errors'
import { cn } from '@/utils/cn'

interface HeaderProps {
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
  onOpenMobileSidebar: () => void
  mobileSidebarOpen: boolean
}

export function Header({
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileSidebar,
  mobileSidebarOpen,
}: HeaderProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const toast = useToast()
  const meta = getPageMeta(location.pathname)
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifications, setNotifications] = useState<AppNotification[]>(MOCK_NOTIFICATIONS)
  useDocumentTitle(meta.title)

  const unreadCount = notifications.filter((notification) => !notification.read).length

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  const markAllRead = () => {
    setNotifications((current) => current.map((notification) => ({ ...notification, read: true })))
  }

  const markRead = (id: string) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, read: true } : notification,
      ),
    )
  }

  const handleSignOut = async () => {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error('Could not sign out', getErrorMessage(error))
    }
  }

  return (
    <>
      <header className="app-header sticky top-0 z-30 border-b border-line bg-surface">
        <div className="flex h-[72px] items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-ink lg:hidden"
            aria-label="Open navigation"
            aria-controls="mobile-sidebar"
            aria-expanded={mobileSidebarOpen}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleSidebar}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-ink lg:flex"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4.5 w-4.5" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4.5 w-4.5" aria-hidden="true" />
            )}
          </button>

          <div className="min-w-0 flex-1 pl-0.5">
            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-[11px] text-muted sm:flex">
              <Link to="/dashboard" className="rounded transition-colors hover:text-ink">
                Workspace
              </Link>
              {meta.parent && meta.parent.label !== 'Workspace' ? (
                <>
                  <ChevronRight className="h-3 w-3 text-subtle" aria-hidden="true" />
                  {meta.parent.to ? (
                    <Link
                      to={meta.parent.to}
                      className="rounded transition-colors hover:text-ink"
                    >
                      {meta.parent.label}
                    </Link>
                  ) : (
                    <span>{meta.parent.label}</span>
                  )}
                </>
              ) : null}
            </nav>
            <h1 className="truncate text-[15px] leading-tight font-semibold tracking-tight text-ink">
              {meta.title}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <span
              className="mr-1 hidden items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-semibold tracking-wide text-amber-800 uppercase md:inline-flex"
              title="This workspace uses local sample data. No live scans or AI requests are performed."
            >
              <span className="h-1.5 w-1.5 rounded-full bg-medium" aria-hidden="true" />
              Demo data
            </span>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-sm text-muted shadow-sm transition-colors hover:border-line-strong hover:text-ink sm:min-w-9 xl:w-56"
              aria-label="Search scans, findings, reports, and pages (Command or Control K)"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden flex-1 text-left xl:inline">Search…</span>
              <kbd className="hidden rounded border border-line bg-slate-50 px-1.5 py-0.5 font-sans text-[10px] font-medium text-muted xl:inline">
                ⌘K
              </kbd>
            </button>

            <ThemeToggle />

            <Dropdown
              trigger={
                <span className="relative flex items-center justify-center">
                  <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
                  {unreadCount > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-surface bg-critical px-0.5 text-[9px] leading-none font-semibold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  ) : null}
                </span>
              }
              ariaLabel={`Notifications, ${unreadCount} unread`}
              triggerClassName={cn(
                'relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-ink',
              )}
              panelRole="dialog"
              panelLabel="Notifications"
              panelClassName="w-[min(360px,calc(100vw-2rem))] p-1.5"
            >
              {(close) => (
                <div>
                  <div className="flex items-center justify-between gap-3 px-2 py-2">
                    <div>
                      <p className="text-[13px] font-semibold text-ink">Notifications</p>
                      <p className="text-[11px] text-muted">{unreadCount} unread</p>
                    </div>
                    <button
                      type="button"
                      onClick={markAllRead}
                      disabled={unreadCount === 0}
                      className="rounded-md px-1.5 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-blue-50 disabled:pointer-events-none disabled:opacity-45"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="my-1 h-px bg-line" />
                  {notifications.length === 0 ? (
                    <p className="px-2 py-8 text-center text-xs text-muted">You’re all caught up.</p>
                  ) : (
                    <div className="max-h-[340px] space-y-0.5 overflow-y-auto">
                      {notifications.map((notification) => (
                        <Link
                          key={notification.id}
                          to={notification.href}
                          onClick={() => {
                            markRead(notification.id)
                            close()
                          }}
                          className="flex items-start gap-2.5 rounded-lg px-2 py-2.5 transition-colors hover:bg-slate-50"
                        >
                          <span
                            className={cn(
                              'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                              notification.read ? 'bg-transparent' : 'bg-primary',
                            )}
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2">
                              <span
                                className={cn(
                                  'text-[12px] leading-snug',
                                  notification.read
                                    ? 'font-medium text-ink'
                                    : 'font-semibold text-ink',
                                )}
                              >
                                {notification.title}
                              </span>
                              <span className="shrink-0 text-[10px] text-subtle">
                                {formatRelativeTime(notification.createdAt)}
                              </span>
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                              {notification.description}
                            </span>
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                  <div className="my-1 h-px bg-line" />
                  <p className="px-2 pb-1 text-center text-[10px] text-subtle">
                    Notifications shown from demo data
                  </p>
                </div>
              )}
            </Dropdown>

            <Dropdown
              trigger={
                <>
                  <Avatar
                    initials={user?.initials ?? 'AF'}
                    name={user?.name ?? 'Account'}
                    size="sm"
                    className="h-8 w-8"
                  />
                  <span className="hidden min-w-0 text-left sm:block">
                    <span className="block max-w-28 truncate text-xs font-medium text-ink">
                      {user?.name ?? 'Account'}
                    </span>
                    <span className="block max-w-28 truncate text-[10px] text-muted">
                      {user?.role ?? 'Security team'}
                    </span>
                  </span>
                </>
              }
              ariaLabel={`Open user menu for ${user?.name ?? 'your account'}`}
              showChevron
              triggerClassName="flex h-9 items-center gap-2 rounded-lg p-0.5 transition-colors hover:bg-slate-100 focus-visible:outline-offset-2"
              panelClassName="w-56"
            >
              {(close) => (
                <div>
                  <div className="px-2.5 py-2">
                    <p className="truncate text-[13px] font-semibold text-ink">
                      {user?.name ?? 'AuditForge user'}
                    </p>
                    <p className="truncate text-[11px] text-muted">{user?.email}</p>
                  </div>
                  <DropdownSeparator />
                  <DropdownItem icon={Settings} to="/settings" close={close}>
                    Account settings
                  </DropdownItem>
                  <DropdownSeparator />
                  <DropdownItem icon={LogOut} destructive close={close} onSelect={() => void handleSignOut()}>
                    Sign out
                  </DropdownItem>
                </div>
              )}
            </Dropdown>
          </div>
        </div>
      </header>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
