import type { AIAnalysis } from '@/types'

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

export const MOCK_AI_ANALYSES: AIAnalysis[] = [
  {
    id: 'ai_analysis_sqli_01',
    vulnerabilityId: 'vuln_sqli_product_search',
    providerId: 'anthropic',
    providerLabel: 'Anthropic',
    model: 'Claude Sonnet 4.5',
    generatedAt: hoursAgo(18),
    explanation: [
      'The scanner evidence suggests that the category parameter is being interpreted as part of the product filtering query. The captured request changed the result count from 12 to 214 products, and a later probe produced a SQL syntax error. That combination is consistent with a query built from unparameterized input.',
      'This explanation is based only on the scanner’s HTTP evidence. It has not been checked against the application source code, database permissions, or manual testing, so treat the injection point as a high-priority lead to validate rather than a confirmed exploit.',
    ],
    potentialImpact: [
      'If the parameter reaches a SQL query as suspected, an attacker who can send crafted requests may be able to read data outside the intended category filter. The realistic extent depends on the database user permissions and whether the query result is reflected back to the user.',
      'Write operations or availability impact cannot be inferred from this evidence. The scanner intentionally avoided destructive probes.',
    ],
    remediation: [
      'Replace string-built SQL with parameterized statements or a query builder that binds the category value separately from SQL syntax. Validate category values against the known catalog.',
      'Use a read-only database role for product browsing and add tests that send quoting characters to every filter. Review other query parameters that follow the same code path.',
      'Add application-level detection for repeated SQL error patterns in responses, and keep detailed database errors out of production responses.',
    ],
    limitations: [
      'No source code or database schema was available to the model.',
      'The scanner did not extract data or confirm execution beyond differential responses and an error signature.',
      'Manual authorization testing is required before classifying the finding as confirmed.',
    ],
  },
  {
    id: 'ai_analysis_bac_01',
    vulnerabilityId: 'vuln_bac_invoice_api',
    providerId: 'anthropic',
    providerLabel: 'Anthropic',
    model: 'Claude Sonnet 4.5',
    generatedAt: hoursAgo(21),
    explanation: [
      'The scanner compared two seeded sessions and found that an invoice ID belonging to a different organization was returned successfully. The response included the other organization identifier, which indicates that authorization was likely checked at the route or authentication level but not against the invoice’s owning tenant.',
      'The evidence is strong enough to prioritize review, but it does not prove that all invoice endpoints are affected. A developer should trace the invoice lookup path and inspect how tenant scope is added to database queries.',
    ],
    potentialImpact: [
      'If the object-level check is genuinely missing, any authenticated user who can guess or enumerate invoice identifiers could potentially access other organizations’ billing data. The impact may extend to invoice PDFs or payment metadata if those routes share the lookup logic.',
      'This analysis does not account for compensating controls outside the captured HTTP flow, such as gateway policies or short-lived identifiers.',
    ],
    remediation: [
      'Add an explicit tenant predicate to every invoice query and derive the tenant from the authenticated session, never from request parameters.',
      'Return a generic 404 for records outside the caller’s scope, and add automated cross-tenant tests for invoice, document, and payment routes.',
      'Prefer unguessable identifiers, but do not rely on them in place of object-level authorization.',
    ],
    limitations: [
      'Only one cross-tenant request was captured by the scanner.',
      'The test used seeded demo accounts and did not access production data.',
      'A reviewer must verify the behavior in the backend query implementation.',
    ],
  },
  {
    id: 'ai_analysis_xss_01',
    vulnerabilityId: 'vuln_xss_support_search',
    providerId: 'anthropic',
    providerLabel: 'Anthropic',
    model: 'Claude Sonnet 4.5',
    generatedAt: hoursAgo(20),
    explanation: [
      'The captured response reflects the encoded query value into the search heading. In the evidence, the value appears without HTML entity encoding, which is a plausible reflected cross-site scripting primitive. The scanner did not execute JavaScript in a browser, so browser behavior and any CSP mitigation remain unverified.',
      'To validate safely, use a harmless marker first and inspect the DOM. A manual test should happen only in an isolated authorized browser session.',
    ],
    potentialImpact: [
      'If the value executes in the context of the support site, an attacker could potentially act with a signed-in user’s session or render misleading support content. The actual impact depends on cookies, CSP, and whether the page handles sensitive actions.',
      'No evidence indicates stored persistence. This appears to be a reflected pattern.',
    ],
    remediation: [
      'Render search terms with context-aware HTML encoding and avoid injecting raw values into innerHTML or template strings.',
      'Deploy a report-only CSP with a restrictive script-src, then enforce it after fixing inline script dependencies.',
      'Add rendering tests for encoded output and review other user-controlled values in the search results template.',
    ],
    limitations: [
      'No script execution was performed by the scanner.',
      'The captured environment did not reveal a complete CSP policy.',
      'A manual reviewer should confirm the reflection context and browser execution path.',
    ],
  },
  {
    id: 'ai_analysis_rate_limit_01',
    vulnerabilityId: 'vuln_rate_limit_login',
    providerId: 'anthropic',
    providerLabel: 'Anthropic',
    model: 'Claude Sonnet 4.5',
    generatedAt: hoursAgo(26),
    explanation: [
      'The bounded experiment sent 42 failed logins over roughly 30 seconds. Every response was 401 with no 429 or Retry-After header. That indicates the endpoint may not throttle a single-source burst, though protections could exist at a wider distributed layer that was not exercised.',
      'The observed behavior is consistent with a missing login rate limit, but a single source test cannot establish the full abuse resistance of the deployment.',
    ],
    potentialImpact: [
      'If the behavior holds at scale, an attacker may be able to increase password guessing or credential-stuffing attempts. The account lockout and MFA policies would determine how useful that becomes.',
      'The scanner used a dedicated synthetic account and did not attempt to guess a real credential.',
    ],
    remediation: [
      'Implement layered limits by account, IP, and device signal with progressive delays and a clear Retry-After response.',
      'Encourage passkeys or MFA for all users, monitor distributed failures, and notify users about unusual login attempts.',
      'Avoid returning account-existence differences; add alerting for high-volume failure patterns.',
    ],
    limitations: [
      'The burst was intentionally small and short.',
      'A CDN or upstream gateway may throttle other traffic profiles or distributed sources.',
      'No credential-guessing or account lockout bypass was attempted.',
    ],
  },
]
