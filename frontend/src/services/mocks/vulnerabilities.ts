import type { Vulnerability, VerificationStatus } from '@/types'
import { MOCK_SCANS } from './scans'

interface VulnerabilitySeed extends Omit<Vulnerability, 'detectedAt' | 'verification'> {
  detectedAfterSeconds?: number
  verification?: VerificationStatus
}

function buildVulnerability(seed: VulnerabilitySeed): Vulnerability {
  const scan = MOCK_SCANS.find((candidate) => candidate.id === seed.scanId)
  const baseTime = scan ? new Date(scan.startedAt).getTime() : Date.now()
  const { detectedAfterSeconds = 60, verification = 'scanner-detected', ...rest } = seed

  return {
    ...rest,
    detectedAt: new Date(baseTime + detectedAfterSeconds * 1000).toISOString(),
    verification,
  }
}

const vulnerabilitySeeds: VulnerabilitySeed[] = [
  {
    id: 'vuln_sqli_product_search',
    scanId: 'scan_9f42a1',
    title: 'SQL injection in product search',
    category: 'Injection',
    severity: 'critical',
    confidence: 'high',
    affectedUrl: 'https://app.northwindlabs.com/products?category=Garden',
    affectedParameter: 'category',
    cwe: 'CWE-89',
    owasp: 'A03:2021 - Injection',
    status: 'open',
    detectedAfterSeconds: 82,
    description:
      'The category query parameter appears to be incorporated into a SQL statement without parameterization. A quoting payload returned a different number of product records and a subsequent probe produced a database error. The result is scanner-reported and has not been manually verified.',
    detectionMethod:
      'Differential response analysis, SQL error-signature matching, and a control request against the product search endpoint.',
    evidence: {
      request: `GET /products?category=Garden%27%20OR%201%3D1-- HTTP/1.1
Host: app.northwindlabs.com
Accept: text/html
User-Agent: AuditForge Scanner/0.1 (authorized)`,
      response: `HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Cache-Control: no-store

<!-- Result region rendered 214 product cards -->
<!-- A later probe returned: SQLSTATE[42000]: syntax error -->`,
      observed:
        'The baseline request returned 12 products. The injected request returned 214 products and was roughly 1.8 seconds slower. No records were extracted and no write operation was attempted.',
    },
    potentialImpact:
      'If the input reaches a SQL query as suspected, an attacker may be able to read or modify application data, bypass filtering logic, or interfere with database availability. The actual impact depends on the query, database permissions, and network controls.',
    reproductionSteps: [
      'Open the product search page and select the Garden category.',
      'Capture the category request in an intercepting proxy.',
      'Replace the category value with a benign quoting payload and compare the response with the baseline.',
    ],
    remediation: [
      'Use parameterized queries or a vetted ORM for every category filter. Never concatenate user input into SQL.',
      'Validate the category value against the application’s allowlist of known categories and reject unexpected input.',
      'Run the database account with least privilege and add a regression test that exercises quoting characters.',
    ],
  },
  {
    id: 'vuln_bac_invoice_api',
    scanId: 'scan_7c81de',
    title: 'Broken access control on invoice API',
    category: 'Access control',
    severity: 'critical',
    confidence: 'high',
    affectedUrl: 'https://portal.northwindlabs.com/api/v2/invoices/8841',
    affectedParameter: 'invoiceId (path)',
    cwe: 'CWE-639',
    owasp: 'A01:2021 - Broken Access Control',
    status: 'in-progress',
    detectedAfterSeconds: 54,
    description:
      'An authenticated account was able to request an invoice that belongs to a different organization. The scanner compared API responses across two seeded demo sessions and observed that the server did not enforce the organization boundary on the invoice resource.',
    detectionMethod:
      'Authorization matrix comparison using two demo accounts with different organization IDs.',
    evidence: {
      request: `GET /api/v2/invoices/8841 HTTP/1.1
Host: portal.northwindlabs.com
Authorization: session=<demo-account-a>
Accept: application/json`,
      response: `HTTP/1.1 200 OK
Content-Type: application/json

{
  "invoiceId": "8841",
  "organizationId": "org_demo_b",
  "status": "paid",
  "amount": "1840.00"
}`,
      observed:
        'Account A belongs to the demo organization northwind-labs. The returned organizationId did not match the authenticated account’s organization.',
    },
    potentialImpact:
      'An authenticated user could potentially read another tenant’s invoice metadata and likely related billing records if the same object-level check is missing elsewhere.',
    reproductionSteps: [
      'Sign in with the first authorized demo account and capture its session.',
      'Request an invoice ID that belongs to the second seeded organization.',
      'Compare the response organizationId with the authenticated organization.',
    ],
    remediation: [
      'Enforce object-level authorization on every invoice lookup, not only route-level authentication.',
      'Scope database queries by the authenticated organization and return 404 for records outside that scope.',
      'Add automated authorization tests covering cross-tenant access for every resource identifier.',
    ],
  },
  {
    id: 'vuln_xss_support_search',
    scanId: 'scan_72aa10',
    title: 'Reflected cross-site scripting in support search',
    category: 'Cross-site scripting',
    severity: 'high',
    confidence: 'medium',
    affectedUrl:
      'https://support.northwindlabs.com/search?query=%3Cscript%3Ealert(1)%3C%2Fscript%3E',
    affectedParameter: 'query',
    cwe: 'CWE-79',
    owasp: 'A03:2021 - Injection',
    status: 'open',
    detectedAfterSeconds: 41,
    description:
      'A URL-encoded script payload supplied in the query parameter was reflected in the HTML response without apparent output encoding. The finding has not been executed in a browser context and requires manual validation.',
    detectionMethod: 'Context-aware payload reflection matching in the search results view.',
    evidence: {
      request: `GET /search?query=%3Cscript%3Ealert(1)%3C%2Fscript%3E HTTP/1.1
Host: support.northwindlabs.com
Accept: text/html
User-Agent: AuditForge Scanner/0.1 (authorized)`,
      response: `HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8

<div class="results-title">
  Results for <script>alert(1)</script>
</div>`,
      observed:
        'The payload appeared to return unencoded inside a text node in the result heading. No browser execution was attempted by the scanner.',
    },
    potentialImpact:
      'If the reflection executes in a victim’s browser and is not mitigated by browser or content-security controls, an attacker could perform actions with the victim’s privileges or display misleading content.',
    reproductionSteps: [
      'Open the support search page with an authorized demo session.',
      'Submit a harmless text marker and confirm where it is reflected.',
      'Attempt a non-executing script payload only with explicit authorization and browser isolation.',
    ],
    remediation: [
      'Contextually encode all reflected values using a trusted templating system with auto-escaping enabled.',
      'Add a restrictive Content-Security-Policy and avoid inline scripts.',
      'Add unit tests for encoded output in search result rendering.',
    ],
  },
  {
    id: 'vuln_open_redirect_callback',
    scanId: 'scan_5e2d77',
    title: 'Open redirect in authentication callback',
    category: 'URL handling',
    severity: 'high',
    confidence: 'high',
    affectedUrl: 'https://admin.northwindlabs.com/auth/callback?returnTo=https://example.net/landing',
    affectedParameter: 'returnTo',
    cwe: 'CWE-601',
    owasp: 'A01:2021 - Broken Access Control',
    status: 'open',
    detectedAfterSeconds: 67,
    description:
      'The returnTo parameter is accepted as an absolute external URL after authentication. The endpoint issued a redirect to an unaffiliated origin when a same-site value was replaced.',
    detectionMethod: 'Redirect target validation with a controlled external return URL.',
    evidence: {
      request: `GET /auth/callback?returnTo=https%3A%2F%2Fexample.net%2Flanding HTTP/1.1
Host: admin.northwindlabs.com
Accept: text/html`,
      response: `HTTP/1.1 302 Found
Location: https://example.net/landing

<!-- No interstitial warning was rendered -->`,
      observed:
        'The Location header pointed to example.net. The request was made without a completed session; the behavior should be re-checked with an authenticated flow.',
    },
    potentialImpact:
      'A crafted link could take a user from the trusted admin domain to an attacker-controlled page, which may support credential phishing or token leakage.',
    reproductionSteps: [
      'Use an authorized demo account and begin the authentication flow.',
      'Replace the returnTo value with an allowlisted external test domain.',
      'Inspect the redirect response and confirm the host change.',
    ],
    remediation: [
      'Allow only relative paths or exact domains from a maintained allowlist for post-authentication redirects.',
      'Reject values containing schemes, hostnames, or backslashes and show an interstitial for external navigation.',
      'Add tests for protocol-relative, encoded, and userinfo-based bypass attempts.',
    ],
  },
  {
    id: 'vuln_idor_document_download',
    scanId: 'scan_3b6a02',
    title: 'Insecure direct object reference in document download',
    category: 'Access control',
    severity: 'high',
    confidence: 'high',
    affectedUrl: 'https://api.northwindlabs.com/v2/documents/1204/download',
    affectedParameter: 'documentId (path)',
    cwe: 'CWE-639',
    owasp: 'A01:2021 - Broken Access Control',
    status: 'resolved',
    detectedAfterSeconds: 38,
    description:
      'Sequential document identifiers returned downloadable files without an evident ownership check. The scanner requested a neighbouring ID from the same seeded account and received a PDF belonging to another test tenant.',
    detectionMethod: 'Identifier enumeration with two authorized seeded accounts.',
    evidence: {
      request: `GET /v2/documents/1204/download HTTP/1.1
Host: api.northwindlabs.com
Accept: application/pdf
Authorization: session=<demo-account-a>`,
      response: `HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename="invoice-demo-b.pdf"

%PDF-1.7 ... (31 KB)`,
      observed:
        'The returned filename belonged to the second demo tenant. Content was downloaded but not opened or retained.',
    },
    potentialImpact: 'Authenticated users could potentially access documents belonging to other organizations.',
    reproductionSteps: [
      'Authenticate with a seeded demo account.',
      'Request a document identifier outside the account’s expected range.',
      'Compare the returned filename and tenant metadata with the authorized scope.',
    ],
    remediation: [
      'Authorize document access against the authenticated tenant and use unguessable identifiers.',
      'Serve sensitive downloads from a short-lived signed URL rather than a direct sequential object path.',
      'Log and alert on cross-tenant resource attempts.',
    ],
  },
  {
    id: 'vuln_rate_limit_login',
    scanId: 'scan_8e7c31',
    title: 'Missing rate limiting on login endpoint',
    category: 'Authentication',
    severity: 'high',
    confidence: 'medium',
    affectedUrl: 'https://auth.northwindlabs.com/api/auth/login',
    affectedParameter: null,
    cwe: 'CWE-307',
    owasp: 'A07:2021 - Identification and Authentication Failures',
    status: 'open',
    detectedAfterSeconds: 49,
    description:
      'The login endpoint accepted a sustained series of failed authentication attempts without returning a throttling response. A 42-request burst produced no 429 response or observable cooldown.',
    detectionMethod: 'Bounded failed-login burst against a dedicated demo account.',
    evidence: {
      request: `POST /api/auth/login HTTP/1.1
Host: auth.northwindlabs.com
Content-Type: application/json

{"email":"demo-target@example.test","password":"<bounded-test-value>"}`,
      response: `HTTP/1.1 401 Unauthorized

Attempts  1-40 : 401 (approx. 210-380 ms)
Attempts 41-42 : 401 (approx. 240-300 ms)
429 responses  : 0`,
      observed:
        'The burst was capped at 42 requests over roughly 30 seconds. No account was locked and no requests were sent to real customer accounts.',
    },
    potentialImpact:
      'Without throttling or progressive delays, an attacker could attempt credential stuffing or password guessing at a higher rate. The scanner did not attempt to crack any credential.',
    reproductionSteps: [
      'Use a dedicated test account and an authorized environment.',
      'Send a small, bounded set of failed login attempts from one source.',
      'Record status codes, latency, and any lockout or rate-limit headers.',
    ],
    remediation: [
      'Apply IP- and account-based rate limits with progressive backoff and alerting on repeated failures.',
      'Enable MFA for privileged accounts and monitor distributed credential-stuffing signals.',
      'Return consistent error messages and avoid disclosing whether an account exists.',
    ],
  },
  {
    id: 'vuln_csrf_profile_update',
    scanId: 'scan_7c81de',
    title: 'Missing CSRF protection on profile update',
    category: 'Session security',
    severity: 'medium',
    confidence: 'high',
    affectedUrl: 'https://portal.northwindlabs.com/account/profile',
    affectedParameter: null,
    cwe: 'CWE-352',
    owasp: 'A01:2021 - Broken Access Control',
    status: 'open',
    detectedAfterSeconds: 58,
    description:
      'The profile update form did not include an anti-CSRF token and the endpoint lacked an Origin check in the observed request. A cross-origin form submission may be accepted while a demo session cookie is present.',
    detectionMethod: 'Form token analysis and Origin/Referer enforcement checks.',
    evidence: {
      request: `POST /account/profile HTTP/1.1
Host: portal.northwindlabs.com
Content-Type: application/x-www-form-urlencoded
Cookie: session=<demo-session>

displayName=AuditForge+Demo&jobTitle=Security+Reviewer`,
      response: `HTTP/1.1 302 Found
Location: /account/profile?saved=1

<!-- No csrf_token field was present in the form -->`,
      observed:
        'The scanner observed the form markup and a request without a token. It did not submit the form from an unrelated origin.',
    },
    potentialImpact:
      'A malicious site could potentially change profile details or other state-changing fields for an authenticated user if the browser attaches the session cookie.',
    reproductionSteps: [
      'Sign in to an authorized demo account and open the profile form.',
      'Inspect the form fields and note whether a per-session CSRF token exists.',
      'Confirm whether Origin or Referer is enforced by the backend.',
    ],
    remediation: [
      'Use framework-provided CSRF tokens for state-changing requests and validate Origin/Referer.',
      'Set session cookies with SameSite=Lax or Strict where product flows permit.',
      'Require recent authentication for sensitive account changes.',
    ],
  },
  {
    id: 'vuln_cookie_secure_flag',
    scanId: 'scan_8e7c31',
    title: 'Session cookie missing Secure attribute',
    category: 'Session security',
    severity: 'medium',
    confidence: 'high',
    affectedUrl: 'https://auth.northwindlabs.com/login',
    affectedParameter: 'Set-Cookie',
    cwe: 'CWE-614',
    owasp: 'A05:2021 - Security Misconfiguration',
    status: 'open',
    detectedAfterSeconds: 23,
    description:
      'The authenticated session cookie observed on the demo account was marked HttpOnly and SameSite=Lax but did not include the Secure attribute.',
    detectionMethod: 'Response header inspection during the login flow.',
    evidence: {
      request: `POST /login HTTP/1.1
Host: auth.northwindlabs.com
Content-Type: application/x-www-form-urlencoded`,
      response: `HTTP/1.1 302 Found
Set-Cookie: af_session=<redacted>; Path=/; HttpOnly; SameSite=Lax
Location: /account`,
      observed:
        'The cookie value was redacted. The response was served over HTTPS; the Secure attribute was absent.',
    },
    potentialImpact:
      'If an HTTP endpoint or mixed-content path exists, a session cookie without Secure could be transmitted over an unencrypted connection.',
    reproductionSteps: [
      'Submit the authorized demo credentials over HTTPS.',
      'Inspect the Set-Cookie response headers.',
      'Check whether HSTS is enabled and whether any HTTP endpoints redirect to HTTPS.',
    ],
    remediation: [
      'Set Secure, HttpOnly, and an appropriate SameSite value on every session cookie.',
      'Enable HSTS for the authentication origin and redirect HTTP to HTTPS at the edge.',
      'Rotate sessions after login and privilege changes.',
    ],
  },
  {
    id: 'vuln_reset_token_url',
    scanId: 'scan_7c81de',
    title: 'Password reset token placed in URL query string',
    category: 'Data exposure',
    severity: 'medium',
    confidence: 'high',
    affectedUrl: 'https://portal.northwindlabs.com/account/reset?token=<redacted>',
    affectedParameter: 'token',
    cwe: 'CWE-598',
    owasp: 'A04:2021 - Insecure Design',
    status: 'open',
    detectedAfterSeconds: 71,
    description:
      'The password reset link generated for a seeded demo account carried a long random token in the URL query string. Tokens in URLs can be retained in browser history, proxy logs, and referrer headers.',
    detectionMethod: 'Inspection of the reset flow and outbound link structure.',
    evidence: {
      request: `GET /account/reset?token=<redacted> HTTP/1.1
Host: portal.northwindlabs.com
Referer: https://portal.northwindlabs.com/login`,
      response: `HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8

<form action="/account/reset" method="post">
  <input type="hidden" name="reset_token" value="<redacted>">
</form>`,
      observed:
        'The scanner used a test mailbox provisioned for the demo. Token values are redacted and were not used beyond loading the form.',
    },
    potentialImpact:
      'Reset tokens could leak through analytics, shared links, or referrer headers. If still valid, a leaked token may allow unauthorized password changes.',
    reproductionSteps: [
      'Request a reset for an authorized test account and inspect the email link.',
      'Check whether the token appears in the URL, browser history, or third-party requests.',
      'Verify token lifetime, one-time use, and invalidation after a password change.',
    ],
    remediation: [
      'Prefer a one-time code or POST exchange over long-lived tokens in URL query strings.',
      'Set a strict Referrer-Policy on reset pages and never load third-party assets there.',
      'Bind reset tokens to a short expiry, single use, and audit logging.',
    ],
  },
  {
    id: 'vuln_verbose_stack_trace',
    scanId: 'scan_5e2d77',
    title: 'Verbose stack trace returned by export endpoint',
    category: 'Information disclosure',
    severity: 'medium',
    confidence: 'high',
    affectedUrl: 'https://admin.northwindlabs.com/api/reports/export',
    affectedParameter: null,
    cwe: 'CWE-209',
    owasp: 'A05:2021 - Security Misconfiguration',
    status: 'open',
    detectedAfterSeconds: 88,
    description:
      'A malformed JSON body caused the export endpoint to return a full server-side stack trace, including framework paths and a package version.',
    detectionMethod: 'Malformed request handling probe against an authorized demo environment.',
    evidence: {
      request: `POST /api/reports/export HTTP/1.1
Host: admin.northwindlabs.com
Content-Type: application/json

{"format":"pdf", "range": { "start": }`,
      response: `HTTP/1.1 500 Internal Server Error
Content-Type: application/json

{
  "error": "syntax_error",
  "message": "Unexpected token } in JSON at position 42",
  "trace": "at ExportService.parse (/srv/app/services/export.py:118)
            at ReportController.create (/srv/app/routes/reports.py:64)"
}`,
      observed:
        'Path fragments and a stack frame were exposed. No environment values or secrets were present in the captured response.',
    },
    potentialImpact:
      'Attackers can use implementation details to target known framework versions and internal file paths, reducing the effort required for further attacks.',
    reproductionSteps: [
      'Capture the export request using an authorized admin demo session.',
      'Submit structurally invalid JSON.',
      'Inspect the error body and response headers for internal details.',
    ],
    remediation: [
      'Return a generic error identifier to clients and log full details server-side.',
      'Disable debug mode in every deployed environment.',
      'Add centralized exception handling and test malformed payloads.',
    ],
  },
  {
    id: 'vuln_cors_permissive',
    scanId: 'scan_3b6a02',
    title: 'Permissive CORS policy on billing API',
    category: 'Security configuration',
    severity: 'medium',
    confidence: 'medium',
    affectedUrl: 'https://api.northwindlabs.com/v2/invoices',
    affectedParameter: 'Origin',
    cwe: 'CWE-942',
    owasp: 'A05:2021 - Security Misconfiguration',
    status: 'open',
    detectedAfterSeconds: 29,
    description:
      'The API reflected an arbitrary Origin header in Access-Control-Allow-Origin for the demo tenant. The observed response did not include credentials, but the policy still broadens which sites can read authenticated responses if cookie behavior changes.',
    detectionMethod: 'Controlled Origin header variation from a local test harness.',
    evidence: {
      request: `GET /v2/invoices HTTP/1.1
Host: api.northwindlabs.com
Origin: https://example.net
Accept: application/json`,
      response: `HTTP/1.1 200 OK
Access-Control-Allow-Origin: https://example.net
Access-Control-Allow-Credentials: false
Vary: Origin`,
      observed:
        'The arbitrary origin was reflected. The test harness was not authenticated and no credentials were present.',
    },
    potentialImpact:
      'If credentialed requests are later enabled or another API trusts this origin policy, malicious sites could read sensitive JSON responses from a signed-in user’s browser.',
    reproductionSteps: [
      'Send an authorized request with a test Origin header.',
      'Compare the Access-Control-Allow-Origin and credentials headers.',
      'Repeat with a preflight request only if permitted by the scope.',
    ],
    remediation: [
      'Use a strict allowlist of known frontend origins and never reflect arbitrary Origin values.',
      'Avoid Access-Control-Allow-Credentials except for endpoints that require it.',
      'Reject unexpected origins in preflight handling and add regression tests.',
    ],
  },
  {
    id: 'vuln_missing_csp',
    scanId: 'scan_9f42a1',
    title: 'Content-Security-Policy header is missing',
    category: 'Security configuration',
    severity: 'medium',
    confidence: 'high',
    affectedUrl: 'https://app.northwindlabs.com/',
    affectedParameter: null,
    cwe: 'CWE-693',
    owasp: 'A05:2021 - Security Misconfiguration',
    status: 'open',
    detectedAfterSeconds: 18,
    description:
      'The primary application response did not include a Content-Security-Policy header. Several inline scripts were present in the captured markup, so a policy would need careful rollout.',
    detectionMethod: 'Response header inspection against the application root and two deep links.',
    evidence: {
      request: `GET / HTTP/1.1
Host: app.northwindlabs.com
Accept: text/html`,
      response: `HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff

<!-- No Content-Security-Policy header observed -->`,
      observed:
        'No CSP or CSP-Report-Only header was returned on any of the three sampled HTML responses.',
    },
    potentialImpact:
      'A missing CSP does not create a vulnerability by itself, but it removes an important defense-in-depth control if an injection flaw is introduced or discovered.',
    reproductionSteps: [
      'Request representative HTML pages from the authorized target.',
      'Inspect the response headers for Content-Security-Policy and report-only variants.',
      'Inventory inline and third-party scripts before proposing a policy.',
    ],
    remediation: [
      'Deploy a report-only CSP first, resolve violations, then enforce a restrictive default-src and script-src policy.',
      'Remove unnecessary inline scripts and use nonces or hashes where inline behavior is required.',
      'Monitor CSP reports and add the policy to infrastructure-as-code checks.',
    ],
  },
  {
    id: 'vuln_clickjacking_headers',
    scanId: 'scan_0d6e55',
    title: 'Clickjacking protection headers missing',
    category: 'Security configuration',
    severity: 'low',
    confidence: 'high',
    affectedUrl: 'https://status.northwindlabs.com/',
    affectedParameter: null,
    cwe: 'CWE-1021',
    owasp: 'A05:2021 - Security Misconfiguration',
    status: 'open',
    detectedAfterSeconds: 14,
    description:
      'The status page response did not include X-Frame-Options or a frame-ancestors Content-Security-Policy directive. The page contains no privileged actions, which limits practical risk.',
    detectionMethod: 'Response header inspection and frame embedding checks.',
    evidence: {
      request: `GET / HTTP/1.1
Host: status.northwindlabs.com
Accept: text/html`,
      response: `HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Cache-Control: public, max-age=60

<!-- No X-Frame-Options or frame-ancestors directive -->`,
      observed:
        'Both frame protection mechanisms were absent. The scanner did not test an authenticated administrative page.',
    },
    potentialImpact:
      'A page that can be framed may support clickjacking if it contains actions a user could be tricked into clicking. The public status page appears to have limited state-changing actions.',
    reproductionSteps: [
      'Request the target page and inspect framing-related headers.',
      'Try embedding the page in a controlled local iframe if the scope permits.',
      'Review whether the page includes privileged or destructive actions.',
    ],
    remediation: [
      'Set X-Frame-Options: DENY or SAMEORIGIN, or use CSP frame-ancestors.',
      'Apply the control at the shared edge or application middleware so new pages inherit it.',
      'Confirm that any intentional embedding is limited to trusted parents.',
    ],
  },
  {
    id: 'vuln_directory_listing',
    scanId: 'scan_6d0f18',
    title: 'Directory listing enabled on uploads path',
    category: 'Information disclosure',
    severity: 'low',
    confidence: 'high',
    affectedUrl: 'https://www.northwindlabs.com/assets/uploads/',
    affectedParameter: null,
    cwe: 'CWE-548',
    owasp: 'A05:2021 - Security Misconfiguration',
    status: 'resolved',
    detectedAfterSeconds: 33,
    description:
      'An index page listed files under the uploads directory. Only public marketing assets were visible in the captured response; no private documents were accessed.',
    detectionMethod: 'Common path checks with directory index signature matching.',
    evidence: {
      request: `GET /assets/uploads/ HTTP/1.1
Host: www.northwindlabs.com
Accept: text/html`,
      response: `HTTP/1.1 200 OK
Content-Type: text/html

<title>Index of /assets/uploads</title>
<a href="brand-guidelines.pdf">brand-guidelines.pdf</a>
<a href="press-kit.zip">press-kit.zip</a>`,
      observed: 'Two public asset filenames were visible. No further paths were requested.',
    },
    potentialImpact:
      'Directory listings expose filenames and can make unintended assets easier to discover. Impact here was limited because the content was already public.',
    reproductionSteps: [
      'Request the uploads directory without an index file.',
      'Inspect the response for an index page and filenames.',
      'Confirm whether any listed assets are intended to be private.',
    ],
    remediation: [
      'Disable auto-indexing at the web server or object storage layer.',
      'Move user uploads outside the public document root and serve them with explicit authorization.',
      'Review existing asset names and remove unnecessary archived files.',
    ],
  },
  {
    id: 'vuln_server_version_disclosure',
    scanId: 'scan_6d0f18',
    title: 'Server software version disclosed in headers',
    category: 'Information disclosure',
    severity: 'low',
    confidence: 'high',
    affectedUrl: 'https://www.northwindlabs.com/',
    affectedParameter: 'Server',
    cwe: 'CWE-200',
    owasp: 'A05:2021 - Security Misconfiguration',
    status: 'resolved',
    detectedAfterSeconds: 8,
    description:
      'Responses included a specific web server version in the Server header. This does not represent a vulnerability by itself, but it gives attackers useful fingerprinting data.',
    detectionMethod: 'Response header inspection across the HTML and static asset responses.',
    evidence: {
      request: `GET / HTTP/1.1
Host: www.northwindlabs.com`,
      response: `HTTP/1.1 200 OK
Server: nginx/1.24.0
Content-Type: text/html; charset=utf-8`,
      observed: 'The header identified the web server and exact patch version.',
    },
    potentialImpact:
      'Version disclosure can help prioritize attacks against known software releases. It should be combined with timely patch management rather than treated as a primary risk.',
    reproductionSteps: [
      'Request a small set of public pages and static assets.',
      'Inspect Server and X-Powered-By response headers.',
      'Compare the exposed version with your documented software inventory.',
    ],
    remediation: [
      'Use server_tokens off in nginx or an equivalent setting to shorten banners.',
      'Remove unnecessary technology-identifying headers at the edge.',
      'Track the real version in your internal inventory and patch cadence instead of relying on headers.',
    ],
  },
  {
    id: 'vuln_weak_password_policy',
    scanId: 'scan_8e7c31',
    title: 'Registration accepts weak passwords',
    category: 'Authentication',
    severity: 'low',
    confidence: 'medium',
    affectedUrl: 'https://auth.northwindlabs.com/register',
    affectedParameter: 'password',
    cwe: 'CWE-521',
    owasp: 'A07:2021 - Identification and Authentication Failures',
    status: 'resolved',
    detectedAfterSeconds: 37,
    description:
      'The registration form accepted an 8-character lowercase-only password in an authorized test account flow. The backend may apply additional breach checks that were not visible to the scanner.',
    detectionMethod: 'Bounded registration attempts with dedicated demo identities.',
    evidence: {
      request: `POST /register HTTP/1.1
Host: auth.northwindlabs.com
Content-Type: application/json

{"email":"demo-policy@example.test","password":"sunshine"}`,
      response: `HTTP/1.1 201 Created
Content-Type: application/json

{"status":"created","message":"Please verify your email"}`, 
      observed:
        'The synthetic test password was accepted. A unique example domain and disposable test identity were used.',
    },
    potentialImpact:
      'A weak password policy may allow easily guessed credentials, especially when combined with missing rate limiting or a leaked password database.',
    reproductionSteps: [
      'Use a dedicated test identity and authorized registration endpoint.',
      'Submit a low-complexity synthetic password.',
      'Record whether server-side validation rejects the password.',
    ],
    remediation: [
      'Enforce a minimum length of at least 10-12 characters and reject common or breached passwords.',
      'Offer passkeys or MFA rather than relying only on composition rules.',
      'Add server-side validation tests and align messaging with the backend policy.',
    ],
  },
  {
    id: 'vuln_legacy_tls_protocol',
    scanId: 'scan_ce17d9',
    title: 'Legacy TLS protocol accepted by edge endpoint',
    category: 'Transport security',
    severity: 'low',
    confidence: 'medium',
    affectedUrl: 'https://developers.northwindlabs.com/',
    affectedParameter: null,
    cwe: 'CWE-326',
    owasp: 'A02:2021 - Cryptographic Failures',
    status: 'open',
    detectedAfterSeconds: 16,
    description:
      'The edge endpoint appeared to accept a TLS 1.1 handshake during a bounded protocol probe. The scanner did not complete any application request over the legacy protocol.',
    detectionMethod: 'TLS handshake negotiation check for legacy protocol versions.',
    evidence: {
      request: `TLS ClientHello
server_name: developers.northwindlabs.com
supported_versions: TLS 1.3, TLS 1.2, TLS 1.1`,
      response: `TLS handshake negotiated: TLS 1.1
Cipher: TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA
Protocol check complete; application request not sent.`,
      observed:
        'The handshake succeeded at TLS 1.1 in the test environment. Results may be influenced by the scanning egress proxy.',
    },
    potentialImpact:
      'Legacy TLS versions have weaker security properties and are prohibited by modern compliance baselines. The practical impact depends on whether internet clients can negotiate the protocol.',
    reproductionSteps: [
      'Run a protocol-only handshake from an authorized scanning source.',
      'Record the negotiated protocol and cipher suite without sending application traffic.',
      'Repeat from a second network location to rule out a proxy.',
    ],
    remediation: [
      'Require TLS 1.2 or later and prefer TLS 1.3 at the load balancer.',
      'Remove legacy cipher suites and document the approval process for exceptions.',
      'Add HSTS and monitor TLS configuration drift.',
    ],
  },
  {
    id: 'vuln_graphql_introspection',
    scanId: 'scan_4c1b80',
    title: 'GraphQL introspection response available',
    category: 'Security configuration',
    severity: 'informational',
    confidence: 'low',
    affectedUrl: 'https://docs.northwindlabs.com/graphql',
    affectedParameter: null,
    cwe: null,
    owasp: 'A05:2021 - Security Misconfiguration',
    status: 'false-positive',
    detectedAfterSeconds: 26,
    description:
      'The documentation playground responded to a GraphQL introspection query. This is expected for a public developer playground and no production data endpoint was queried.',
    detectionMethod: 'Read-only introspection query against the documentation environment.',
    evidence: {
      request: `POST /graphql HTTP/1.1
Host: docs.northwindlabs.com
Content-Type: application/json

{"query":"{ __schema { queryType { name } } }"}`,
      response: `HTTP/1.1 200 OK
Content-Type: application/json

{"data":{"__schema":{"queryType":{"name":"Query"}}}}`,
      observed:
        'Only the query type name was requested. The endpoint is documented as a public schema explorer.',
    },
    potentialImpact:
      'Introspection can support API discovery. For a public playground that intentionally exposes its schema, this is informational rather than a security defect.',
    reproductionSteps: [
      'Confirm the endpoint’s intended audience and documentation.',
      'Send a minimal introspection query without requesting sensitive fields.',
      'Check whether the same schema is enabled on production data APIs.',
    ],
    remediation: [
      'Keep introspection enabled only where it is intentionally public.',
      'Disable introspection on production data endpoints if schema secrecy is part of the design.',
      'Apply query depth, cost, and authorization controls regardless of introspection settings.',
    ],
  },
  {
    id: 'vuln_password_autocomplete',
    scanId: 'scan_8e7c31',
    title: 'Browser autocomplete enabled on password change form',
    category: 'Browser hardening',
    severity: 'informational',
    confidence: 'low',
    affectedUrl: 'https://auth.northwindlabs.com/account/security',
    affectedParameter: 'autocomplete',
    cwe: null,
    owasp: 'A05:2021 - Security Misconfiguration',
    status: 'false-positive',
    detectedAfterSeconds: 62,
    description:
      'The current-password field uses autocomplete="current-password", allowing password managers to fill the credential. This is the expected, accessibility-friendly behavior and was marked as a false positive.',
    detectionMethod: 'HTML form attribute inspection.',
    evidence: {
      request: `GET /account/security HTTP/1.1
Host: auth.northwindlabs.com`,
      response: `HTTP/1.1 200 OK
Content-Type: text/html

<input type="password" name="current_password"
       autocomplete="current-password">`,
      observed:
        'The form uses the standardized password-manager token. No value was submitted.',
    },
    potentialImpact:
      'Password manager support reduces credential reuse. Disabling it can encourage weaker human-generated passwords and is not recommended without a specific threat model.',
    reproductionSteps: [
      'Open the security settings page with an authorized account.',
      'Inspect the autocomplete attributes on password fields.',
      'Confirm the intent against current browser and password-manager guidance.',
    ],
    remediation: [
      'No remediation required. Retain current-password and new-password autocomplete hints.',
      'Ensure the new-password field uses autocomplete="new-password".',
      'Avoid disabling paste or password managers without a documented reason.',
    ],
  },
  {
    id: 'vuln_outdated_jquery',
    scanId: 'scan_6d0f18',
    title: 'Outdated jQuery library detected',
    category: 'Component hygiene',
    severity: 'informational',
    confidence: 'medium',
    affectedUrl: 'https://www.northwindlabs.com/assets/vendor/jquery-1.12.4.min.js',
    affectedParameter: null,
    cwe: 'CWE-1104',
    owasp: 'A06:2021 - Vulnerable and Outdated Components',
    status: 'resolved',
    detectedAfterSeconds: 22,
    description:
      'A legacy jQuery 1.12.4 asset was referenced by the marketing site. The scanner did not verify whether every historical issue applies to the way this library is used.',
    detectionMethod: 'Static asset fingerprinting and version banner matching.',
    evidence: {
      request: `GET /assets/vendor/jquery-1.12.4.min.js HTTP/1.1
Host: www.northwindlabs.com`,
      response: `HTTP/1.1 200 OK
Content-Type: application/javascript

/*! jQuery v1.12.4 | (c) jQuery Foundation | jquery.org/license */`,
      observed:
        'The asset was publicly reachable. No dynamic behavior was tested and no known exploit was attempted.',
    },
    potentialImpact:
      'Legacy client libraries may contain publicly documented issues. Whether they are exploitable depends on the application’s usage and the surrounding controls.',
    reproductionSteps: [
      'Collect public JavaScript asset URLs referenced by the target.',
      'Inspect library version banners and compare them with the documented inventory.',
      'Review usage before scheduling an upgrade.',
    ],
    remediation: [
      'Upgrade to a supported jQuery release or remove the dependency where possible.',
      'Add component inventory and automated dependency scanning to the build pipeline.',
      'Verify the library is actually required by the page and remove dead vendor assets.',
    ],
  },
]

export const MOCK_VULNERABILITIES: Vulnerability[] = vulnerabilitySeeds.map(buildVulnerability)
