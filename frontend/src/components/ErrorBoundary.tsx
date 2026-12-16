import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { buttonClasses } from '@/components/ui/Button'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Avoid logging user data or credentials. The component stack is enough
    // to identify an unexpected rendering failure in development.
    console.error('AuditForge UI failed to render', error.name, info.componentStack)
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
          <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 text-center shadow-card sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-critical ring-1 ring-red-200">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-lg font-semibold tracking-tight text-ink">
              Something went wrong
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              The workspace could not finish rendering this view. Reload the page to try again.
              No scan or account action was performed.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className={buttonClasses('primary', 'md', 'mt-6')}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Reload workspace
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
