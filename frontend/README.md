# AuditForge Frontend

The React + TypeScript frontend for **AuditForge**, an AI-assisted web application
security scanner. The interface covers the full review workflow: authentication,
scan configuration and progress, scan history and evidence, vulnerability triage,
AI-generated advisories, reports, and workspace settings.

> **Demo mode is the default.** The FastAPI backend is not implemented in this
> repository, so the app runs entirely against clearly labelled, in-memory sample
> data. No scan traffic is sent, no findings are created, and no AI provider is
> contacted. Existing mock records are reset when the page is reloaded.

## Stack

- React 18 + TypeScript (strict)
- Vite 6
- Tailwind CSS v4
- React Router 7 (declarative mode)
- Recharts (dashboard severity chart)
- Lucide React (icons)
- Inter Variable via `@fontsource-variable/inter` (bundled locally, no font CDN)

There is no UI component library, state-management dependency, PDF library, or
markdown package. Print/PDF export uses the browser's native print dialog.

## Quick start

Node.js 20+ is recommended.

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open <http://localhost:5173>. In mock mode the workspace opens automatically as the
demo user.

### Demo credentials

| Field    | Value                |
| -------- | -------------------- |
| Email    | `demo@auditforge.dev` |
| Password | `auditforge-demo`     |

The login form is prefilled with these values. Auto-login is controlled by
`VITE_DEMO_AUTO_LOGIN`; sign out from the profile menu to inspect the login,
registration, and password-reset screens. The demo account is local to the browser
session and is not a real authentication system.

## Appearance

Use the sun, moon, or monitor control in the header to choose **Light**, **Dark**, or
**System** appearance. System is the default and follows the device's
`prefers-color-scheme` setting, updating live if the operating system switches modes.

The preference is stored under `auditforge.theme` in `localStorage` (no personal or
secret data). A small inline bootstrap script applies the saved theme before the app
renders to avoid a light flash on reload.

## Environment variables

Copy `.env.example` to `.env` and adjust as needed. Vite only exposes variables
prefixed with `VITE_`.

| Variable               | Default                 | Purpose                                                       |
| ---------------------- | ----------------------- | ------------------------------------------------------------- |
| `VITE_API_BASE_URL`    | `http://localhost:8000` | Base URL for the proposed FastAPI service.                    |
| `VITE_USE_MOCK_API`    | `true`                  | Use local demo services. Set to `false` only with a backend.  |
| `VITE_DEMO_AUTO_LOGIN` | `true`                  | Auto-open the demo workspace in mock mode. Set `false` to sign in. |

Never put provider API keys in Vite environment variables. Provider keys entered
in Settings are kept only in component state and sent in a request body when live
mode is enabled. They are never written to `localStorage`, `sessionStorage`, URLs,
or logs.

## Scripts

| Command             | Description                                         |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Start the Vite development server on port 5173.     |
| `npm run typecheck` | Run strict TypeScript checks without emitting files. |
| `npm run build`     | Type-check and create the production build in `dist/`. |
| `npm run preview`   | Serve the production build locally.                 |

The build uses route-level code splitting so the initial authenticated shell does
not download every page or the dashboard charting code.

## Routes

| Route                       | Screen                                                     |
| --------------------------- | ---------------------------------------------------------- |
| `/login`                    | Sign in, demo access notice, validation                    |
| `/register`                 | Account registration and authorization confirmation        |
| `/forgot-password`          | Password-reset request and safe no-email demo confirmation |
| `/dashboard`                | Posture stats, recent scans/findings, severity chart       |
| `/scans`                    | Scan history, filters, detail modal, rescan/delete actions |
| `/scans/new`                | Scoped scan form, validation, simulated progress and result |
| `/vulnerabilities`          | Findings with severity/status/category filters             |
| `/vulnerabilities/:id`      | Scanner evidence, metadata, triage status, AI advisory     |
| `/ai-analysis?vuln=:id`     | Provider configuration, finding selector, generation       |
| `/reports`                  | Report list, create/retry/delete actions                   |
| `/reports/:reportId`        | Print-friendly assessment preview                          |
| `/settings?tab=...`         | Profile, security, AI provider, and notification tabs      |

Supported query parameters include `/scans?scan=<id>`,
`/vulnerabilities?severity=<severity>&scan=<id>`, `/ai-analysis?vuln=<id>`, and
`/settings?tab=profile|security|ai|preferences`.

## Mock mode vs. live API mode

### Mock mode (default)

`src/services/mocks/` contains all sample users, scans, findings, analyses, reports,
and notification preferences. Service files check `USE_MOCK_API` and call mock
implementations instead of the network.

Demo behaviour is intentionally transparent:

- The New Scan workflow is a **client-side simulation**. It sends no requests to
  the entered target and creates no scan record or findings. Hosts ending in
  `.invalid`, localhost, and private IP ranges deliberately fail so the error state
  can be reviewed.
- Deleting scans/reports, changing vulnerability status, regenerating analyses,
  and saving preferences affect only the current browser session. Reloading the
  page restores the initial sample dataset.
- AI advisories are explicitly labelled as AI-generated guidance derived from
  scanner evidence. They are not independent verification.
- Settings changes and submitted provider keys remain in memory only.

### Live API mode

Set `VITE_USE_MOCK_API=false` and point `VITE_API_BASE_URL` at the FastAPI service.
Authentication is expected to use an HTTP-only backend session cookie
(`credentials: 'include'`). The frontend dispatches an `auditforge:unauthorized`
event on HTTP 401 so the app can return to sign-in.

The requests in `src/lib/api-client.ts` and `src/services/` are a **proposed
contract**; verify them against the backend's OpenAPI schema before enabling live
mode:

```
POST   /api/auth/login
POST   /api/auth/register
POST   /api/auth/forgot-password
POST   /api/auth/logout
PATCH  /api/auth/me
POST   /api/auth/change-password

GET    /api/scans
POST   /api/scans
GET    /api/scans/:id
DELETE /api/scans/:id
GET    /api/scans/:id/result

GET    /api/vulnerabilities
GET    /api/vulnerabilities/:id
PATCH  /api/vulnerabilities/:id
GET    /api/vulnerabilities/:id/analysis
POST   /api/vulnerabilities/:id/analysis

GET    /api/reports
POST   /api/reports
GET    /api/reports/:id/preview
POST   /api/reports/:id/regenerate
DELETE /api/reports/:id

GET    /api/settings/preferences
PUT    /api/settings/preferences
GET    /api/settings/ai
PUT    /api/settings/ai
DELETE /api/settings/ai/credential
```

In production builds, the API client refuses non-localhost `http://` base URLs so
credentials are not sent over plain HTTP. Deploy the frontend and API behind HTTPS.

## Reports and PDF export

The report preview is a print-optimized document. **Print / Save as PDF** opens the
browser print dialog; choose **Save as PDF** as the destination. No PDF is generated
server-side, uploaded, or sent to a third party by the frontend.

Print CSS hides the sidebar, header, and on-screen controls, removes the report card
border and shadow, uses A4 page margins, and keeps finding cards from breaking across
pages where possible.

## Security and data-handling notes

- This is a security tool: treat all report text, evidence, and AI output as
  potentially sensitive.
- The demo is not a production authentication implementation. A real backend must
  own session issuance, CSRF protection, cookie flags (`Secure`, `HttpOnly`,
  `SameSite`), rate limiting, audit logging, and authorization checks.
- The backend must enforce scan authorization, scope, SSRF protection, redirect
  policy, request limits, and robots.txt/crawl policy. UI confirmations are not a
  security control.
- Provider API keys are submitted only when saving AI configuration. Mock mode does
  not store the submitted secret at all. The key field is cleared after save.
- Untrusted report and evidence text is rendered as text, not injected as raw
  HTML (`dangerouslySetInnerHTML` is not used).
- Forms and dialogs use native controls, labelled fields, visible focus styles,
  keyboard Escape handling, and reduced-motion support.
- `localStorage`/`sessionStorage` are used only for non-secret UI state: sidebar
  collapse preference, appearance preference, and the demo signed-out flag. No
  credentials or API keys are persisted there.

## Project structure

```
src/
  components/
    auth/         Auth layout and password input
    dashboard/    Stats, charts, recent activity
    layout/       Sidebar, header, global search, page metadata
    scans/        Progress UI and scan detail modal
    settings/     Profile, security, AI, preferences panels
    ui/           Buttons, inputs, cards, badges, dialogs, tables, etc.
  context/        Auth and toast providers
  hooks/          Async data, document title, click-outside
  lib/            Central API client and mock/live switch
  pages/          Route screens, including auth pages
  routes/         Protected route wrapper
  services/       API service layer and mock dataset
  types/          Shared domain types
  utils/          Formatting, validation, severity, scan options
```

## Quality checks

```bash
npm run typecheck
npm run build
```

Both commands should finish without TypeScript errors. The production build is
route-split; no single generated JS chunk currently exceeds Vite's default 500 kB
warning threshold.

Browser verification covers authentication, global search, scan filtering and
detail modals, finding triage, AI regeneration, report create/preview/delete/retry,
settings saves, print media rules, keyboard Escape behavior, and mobile navigation.

## Known limitations

- The backend is not present; live mode is a contract only.
- Demo data is in-memory and resets on reload.
- PDF output depends on the browser print dialog; there is no downloadable PDF file.
- The demo authentication layer is not production-grade.
- No unit-test runner is configured yet; validation currently consists of strict
  type checking, production builds, and browser smoke tests.
