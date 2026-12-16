import { cn } from '@/utils/cn'

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
} as const

export function Avatar({
  initials,
  name,
  size = 'md',
  className,
}: {
  initials: string
  name: string
  size?: keyof typeof SIZE_CLASSES
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-100 font-semibold text-blue-700 ring-1 ring-blue-200/70',
        SIZE_CLASSES[size],
        className,
      )}
      role="img"
      aria-label={name}
    >
      {initials}
    </span>
  )
}
