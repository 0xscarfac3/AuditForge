import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatNumber } from '@/utils/format'
import { cn } from '@/utils/cn'

type PageItem = number | 'left-ellipsis' | 'right-ellipsis'

function getPageItems(currentPage: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }

  const pages: PageItem[] = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(pageCount - 1, currentPage + 1)

  if (start > 2) pages.push('left-ellipsis')
  for (let page = start; page <= end; page += 1) pages.push(page)
  if (end < pageCount - 1) pages.push('right-ellipsis')
  pages.push(pageCount)
  return pages
}

export interface PaginationProps {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  totalItems: number
  pageSize: number
  itemLabel?: string
  className?: string
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  totalItems,
  pageSize,
  itemLabel = 'results',
  className,
}: PaginationProps) {
  if (totalItems === 0) return null

  const startItem = (page - 1) * pageSize + 1
  const endItem = Math.min(page * pageSize, totalItems)
  const pages = getPageItems(page, pageCount)

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        'flex flex-col items-center justify-between gap-3 border-t border-line px-5 py-3.5 sm:flex-row sm:px-6',
        className,
      )}
    >
      <p className="text-xs text-muted">
        Showing {formatNumber(startItem)}–{formatNumber(endItem)} of{' '}
        {formatNumber(totalItems)} {itemLabel}
      </p>
      {pageCount > 1 ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-line text-muted transition-colors hover:bg-slate-50 hover:text-ink disabled:pointer-events-none disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          {pages.map((item) =>
            typeof item === 'number' ? (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Page ${item}`}
                className={cn(
                  'flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors',
                  item === page
                    ? 'border-primary bg-primary text-white'
                    : 'border-transparent text-muted hover:border-line hover:bg-slate-50 hover:text-ink',
                )}
              >
                {item}
              </button>
            ) : (
              <span
                key={item}
                className="flex h-8 w-6 items-center justify-center text-xs text-subtle"
                aria-hidden="true"
              >
                …
              </span>
            ),
          )}
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-line text-muted transition-colors hover:bg-slate-50 hover:text-ink disabled:pointer-events-none disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </nav>
  )
}
