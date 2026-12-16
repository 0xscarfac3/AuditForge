import { Link } from 'react-router-dom'
import { ArrowLeft, Compass, LayoutDashboard } from 'lucide-react'
import { buttonClasses } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-2xl justify-center py-8 sm:py-16">
      <Card className="w-full text-center">
        <div className="px-6 py-10 sm:px-10 sm:py-14">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-primary ring-1 ring-blue-200">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-5 text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">
            404 · Page not found
          </p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">
            This view does not exist
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
            The page may have moved, or the link is incomplete. Your scans, findings, and
            reports are unchanged.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            <Link to="/dashboard" className={buttonClasses('primary', 'md')}>
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Return to dashboard
            </Link>
            <Link to="/scans" className={buttonClasses('secondary', 'md')}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Scan history
            </Link>
          </div>
        </div>
      </Card>
    </div>
  )
}
