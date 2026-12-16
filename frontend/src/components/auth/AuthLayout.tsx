import type { ReactNode } from 'react'
import { FileSearch, ShieldCheck, Sparkles } from 'lucide-react'
import { Logo } from '@/components/layout/Logo'

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Authorization-first scanning',
    description: 'Designed for targets your team owns or has permission to test.',
  },
  {
    icon: FileSearch,
    title: 'Evidence-backed findings',
    description: 'Review scanner evidence separately from generated guidance.',
  },
  {
    icon: Sparkles,
    title: 'AI guidance, clearly labelled',
    description: 'Turn technical findings into practical next steps.',
  },
]

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary px-10 py-9 lg:flex xl:px-14 xl:py-11">
        <div
          className="pointer-events-none absolute -right-24 -bottom-28 h-80 w-80 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-10 -bottom-12 h-56 w-56 rounded-full border border-white/10"
          aria-hidden="true"
        />

        <Logo inverted />

        <div className="relative max-w-lg py-12">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-blue-100 uppercase">
            AI-assisted web application security
          </p>
          <h2 className="mt-4 text-[32px] leading-[1.18] font-semibold tracking-tight text-white xl:text-[36px]">
            Find vulnerabilities.
            <br />
            Understand risks.
            <br />
            Fix with confidence.
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-blue-100">
            AuditForge gives authorized security teams a clear view of scanner evidence,
            AI-assisted explanations, and remediation priorities in one workspace.
          </p>

          <ul className="mt-9 space-y-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon
              return (
                <li key={feature.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/15">
                    <Icon className="h-4 w-4 text-white" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-[13px] font-semibold text-white">
                      {feature.title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-blue-100">
                      {feature.description}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>

        <p className="relative text-[11px] leading-relaxed text-blue-100">
          Built for authorized security testing. Only scan systems you own or have explicit
          permission to assess.
        </p>
      </aside>

      <main className="flex min-h-dvh flex-col px-4 py-6 sm:px-6 lg:px-10">
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-[440px]">
            <div className="mb-7 lg:hidden">
              <Logo />
            </div>
            <div className="rounded-xl border border-line bg-surface p-6 shadow-card sm:p-8">
              {children}
            </div>
            <p className="mt-5 px-2 text-center text-[11px] leading-relaxed text-muted">
              Tokens and API keys are never stored in browser storage. Live sessions use
              secure, HTTP-only cookies.
            </p>
          </div>
        </div>
        <p className="text-center text-[11px] text-subtle">
          © 2026 AuditForge · Only test systems you are authorized to assess.
        </p>
      </main>
    </div>
  )
}
