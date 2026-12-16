import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { ToastProvider } from '@/context/ToastContext'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute } from '@/routes/ProtectedRoute'

const LoginPage = lazy(() =>
  import('@/pages/auth/Login').then((module) => ({ default: module.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('@/pages/auth/Register').then((module) => ({ default: module.RegisterPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPassword').then((module) => ({
    default: module.ForgotPasswordPage,
  })),
)
const DashboardPage = lazy(() =>
  import('@/pages/Dashboard').then((module) => ({ default: module.DashboardPage })),
)
const NewScanPage = lazy(() =>
  import('@/pages/NewScan').then((module) => ({ default: module.NewScanPage })),
)
const ScanHistoryPage = lazy(() =>
  import('@/pages/ScanHistory').then((module) => ({ default: module.ScanHistoryPage })),
)
const VulnerabilitiesPage = lazy(() =>
  import('@/pages/Vulnerabilities').then((module) => ({
    default: module.VulnerabilitiesPage,
  })),
)
const VulnerabilityDetailPage = lazy(() =>
  import('@/pages/VulnerabilityDetail').then((module) => ({
    default: module.VulnerabilityDetailPage,
  })),
)
const AIAnalysisPage = lazy(() =>
  import('@/pages/AIAnalysis').then((module) => ({ default: module.AIAnalysisPage })),
)
const ReportsPage = lazy(() =>
  import('@/pages/Reports').then((module) => ({ default: module.ReportsPage })),
)
const ReportPreviewPage = lazy(() =>
  import('@/pages/ReportPreview').then((module) => ({
    default: module.ReportPreviewPage,
  })),
)
const SettingsPage = lazy(() =>
  import('@/pages/Settings').then((module) => ({ default: module.SettingsPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFound').then((module) => ({ default: module.NotFoundPage })),
)

function RouteFallback() {
  return (
    <div
      className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas"
      role="status"
      aria-live="polite"
    >
      <span
        className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-primary"
        aria-hidden="true"
      />
      <span className="text-xs text-muted">Loading workspace…</span>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            <ToastProvider>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                  <Route element={<ProtectedRoute />}>
                    <Route element={<AppLayout />}>
                      <Route index element={<Navigate to="/dashboard" replace />} />
                      <Route path="/dashboard" element={<DashboardPage />} />
                      <Route path="/scans" element={<ScanHistoryPage />} />
                      <Route path="/scans/new" element={<NewScanPage />} />
                      <Route path="/vulnerabilities" element={<VulnerabilitiesPage />} />
                      <Route
                        path="/vulnerabilities/:id"
                        element={<VulnerabilityDetailPage />}
                      />
                      <Route path="/ai-analysis" element={<AIAnalysisPage />} />
                      <Route path="/reports" element={<ReportsPage />} />
                      <Route path="/reports/:reportId" element={<ReportPreviewPage />} />
                      <Route path="/settings" element={<SettingsPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                  </Route>

                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Suspense>
            </ToastProvider>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </ErrorBoundary>
  )
}
