import { Bot, ShieldCheck } from 'lucide-react'
import { cn } from '@/utils/cn'

export function SourceTag({
  source,
  className,
  label,
}: {
  source: 'scanner' | 'ai'
  className?: string
  label?: string
}) {
  const isScanner = source === 'scanner'
  const Icon = isScanner ? ShieldCheck : Bot
  const defaultLabel = isScanner ? 'Scanner-reported' : 'AI-generated'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
        isScanner
          ? 'bg-slate-50 text-slate-600 ring-slate-200'
          : 'bg-blue-50 text-blue-700 ring-blue-200',
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {label ?? defaultLabel}
    </span>
  )
}
