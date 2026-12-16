import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type MouseEvent,
} from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { useOnClickOutside } from '@/hooks/useOnClickOutside'
import { cn } from '@/utils/cn'

interface DropdownProps {
  trigger: ReactNode
  ariaLabel: string
  children: (close: () => void) => ReactNode
  align?: 'start' | 'end'
  triggerClassName?: string
  panelClassName?: string
  panelRole?: 'menu' | 'dialog'
  panelLabel?: string
  showChevron?: boolean
}

export function Dropdown({
  trigger,
  ariaLabel,
  children,
  align = 'end',
  triggerClassName,
  panelClassName,
  panelRole = 'menu',
  panelLabel,
  showChevron = false,
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const close = () => setOpen(false)

  useOnClickOutside(wrapperRef, close, open)

  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const timer = window.setTimeout(() => {
      const firstItem = panelRef.current?.querySelector<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex="0"]',
      )
      firstItem?.focus()
    }, 0)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      window.clearTimeout(timer)
    }
  }, [open])

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
    }
  }

  const handlePanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const items = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex="0"]',
      ) ?? [],
    )
    if (items.length === 0) return
    event.preventDefault()
    const currentIndex = items.indexOf(document.activeElement as HTMLElement)
    let nextIndex = 0
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % items.length
    if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length
    if (event.key === 'End') nextIndex = items.length - 1
    items[nextIndex]?.focus()
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleTriggerKeyDown}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup={panelRole}
        aria-controls={open ? panelId : undefined}
        className={triggerClassName}
      >
        {trigger}
        {showChevron ? (
          <ChevronDown
            className={cn('h-4 w-4 shrink-0 transition-transform', open && 'rotate-180')}
            aria-hidden="true"
          />
        ) : null}
      </button>
      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role={panelRole}
          aria-label={panelLabel ?? ariaLabel}
          onKeyDown={handlePanelKeyDown}
          className={cn(
            'absolute z-50 mt-2 rounded-xl border border-line bg-surface p-1.5 shadow-popover animate-scale-in',
            align === 'end' ? 'right-0' : 'left-0',
            panelClassName,
          )}
        >
          {children(close)}
        </div>
      ) : null}
    </div>
  )
}

export function DropdownItem({
  icon: Icon,
  children,
  onSelect,
  to,
  destructive = false,
  disabled = false,
  close,
  className,
  endAdornment,
}: {
  icon?: LucideIcon
  children: ReactNode
  onSelect?: () => void
  to?: string
  destructive?: boolean
  disabled?: boolean
  close: () => void
  className?: string
  endAdornment?: ReactNode
}) {
  const itemClasses = cn(
    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors',
    destructive ? 'text-critical hover:bg-red-50' : 'text-ink hover:bg-slate-50',
    disabled && 'pointer-events-none opacity-45',
    className,
  )

  const content = (
    <>
      {Icon ? <Icon className="h-4 w-4 shrink-0 text-current opacity-80" aria-hidden="true" /> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {endAdornment}
    </>
  )

  if (to) {
    return (
      <Link
        to={to}
        role="menuitem"
        onClick={(event: MouseEvent<HTMLAnchorElement>) => {
          if (disabled) {
            event.preventDefault()
            return
          }
          onSelect?.()
          close()
        }}
        className={itemClasses}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
      >
        {content}
      </Link>
    )
  }

  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={() => {
        onSelect?.()
        close()
      }}
      className={itemClasses}
    >
      {content}
    </button>
  )
}

export function DropdownSeparator() {
  return <div className="my-1.5 h-px bg-line" role="separator" />
}
