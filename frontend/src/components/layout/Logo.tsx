import logoMark from '@/assets/brand/auditforge-mark.png'
import logoMarkDark from '@/assets/brand/auditforge-mark-dark.png'
import { cn } from '@/utils/cn'

export function Logo({
  collapsed = false,
  inverted = false,
  className,
}: {
  collapsed?: boolean
  inverted?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      {inverted ? (
        <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-white/20">
          <img
            src={logoMark}
            alt=""
            className="h-auto w-9 max-w-none select-none"
            draggable={false}
          />
        </span>
      ) : (
        <>
          <img
            src={logoMark}
            alt=""
            className="brand-mark-light h-auto w-9 shrink-0 select-none"
            draggable={false}
          />
          <img
            src={logoMarkDark}
            alt=""
            aria-hidden="true"
            className="brand-mark-dark h-auto w-9 shrink-0 select-none"
            draggable={false}
          />
        </>
      )}
      <span className={cn('min-w-0', collapsed && 'lg:hidden')}>
        <span
          className={cn(
            'block text-[15px] leading-tight font-semibold tracking-tight',
            inverted ? 'text-white' : 'text-ink',
          )}
        >
          AuditForge
        </span>
        <span
          className={cn(
            'mt-0.5 block text-[10px] leading-tight font-medium tracking-wide',
            inverted ? 'text-blue-100' : 'text-muted',
          )}
        >
          Security workspace
        </span>
      </span>
    </div>
  )
}
