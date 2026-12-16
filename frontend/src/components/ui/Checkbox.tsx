import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/utils/cn'

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
  description?: string
  error?: string
  containerClassName?: string
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, error, containerClassName, className, id, ...props },
  ref,
) {
  const generatedId = useId()
  const checkboxId = id ?? generatedId
  const descriptionId = description ? `${checkboxId}-description` : undefined
  const errorId = error ? `${checkboxId}-error` : undefined

  return (
    <div className={cn('w-full', containerClassName)}>
      <div className="flex items-start gap-2.5">
        <input
          ref={ref}
          id={checkboxId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined}
          className={cn(
            'mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-line accent-primary',
            'focus-visible:outline-primary disabled:cursor-not-allowed',
            error && 'outline outline-1 outline-critical',
            className,
          )}
          {...props}
        />
        <div className="min-w-0">
          <label
            htmlFor={checkboxId}
            className="cursor-pointer text-[13px] leading-relaxed text-ink"
          >
            {label}
          </label>
          {description ? (
            <p id={descriptionId} className="mt-0.5 text-xs leading-relaxed text-muted">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-critical">
          {error}
        </p>
      ) : null}
    </div>
  )
})
