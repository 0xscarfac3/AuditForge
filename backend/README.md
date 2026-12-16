# AuditForge Backend

FastAPI + PostgreSQL API foundation for AuditForge, an AI-assisted web
application vulnerability scanner.

This phase provides accounts, authentication, scan records, scanner-finding
storage, report metadata, and AI-provider metadata. **It does not scan, crawl,
run AI analysis, or generate PDFs.** Those features are deliberately unimplemented
and report generation / AI analysis endpoints return `501 Not Implemented`.

The frontend in `../frontend` was inspected but **not modified**. Its current
live-mode contract differs from this API; see
[Frontend integration](#frontend-integration).

---

## Implemented vs. not implemented

| Area | Status |
| --- | --- |
| Health check | Implemented (`GET /health`) |
| Registration, login, JWT bearer auth | Implemented |
| Current-user profile read/update | Implemented |
| Scan record create/list/get/delete | Implemented; always starts as `pending` |
| Vulnerability read/list/filter | Implemented (scanner-authored data only) |
| Report metadata read/list | Implemented |
| AI provider metadata | Implemented (no secret storage) |
| Crawling / scanning / network traffic | **Not implemented** |
| AI analysis | **Not implemented** (`501`) |
| Report/PDF generation | **Not implemented** (`501`) |
| Refresh tokens, logout, password reset | **Not implemented** |
| Roles, organizations, email verification | **Not implemented** |
| Rate limiting, audit log, secret manager | **Not implemented** |

---

## Requirements

- Python **3.12+**
- PostgreSQL **16+** (a role that can create databases if you run the tests)
- `psycopg` 3 is installed through the requirements file; no system libpq build
  step is required because the binary wheel is used.

Tested locally with Python 3.12 and PostgreSQL 16.2.

---

## Quick start

### 1. Create a database

```bash
createdb auditforge
```

### 2. Create a virtual environment and install dependencies

```bash
cd ~/Desktop/AuditForge/backend
python3 -m venv .venv
.venv/bin/pip install --upgrade pip
.venv/bin/pip install -r requirements.txt
```

### 3. Configure the environment

```bash
cp .env.example .env
openssl rand -hex 32   # put this in SECRET_KEY
```

Edit `.env`:

```dotenv
DATABASE_URL=postgresql+psycopg://postgres:your-password@localhost:5432/auditforge
SECRET_KEY=<at-least-32-random-characters>
ACCESS_TOKEN_EXPIRE_MINUTES=30
FRONTEND_ORIGIN=http://localhost:5173
ENVIRONMENT=development
```

`.env` is gitignored. Never commit real credentials.

### 4. Apply migrations

```bash
.venv/bin/alembic upgrade head
```

Check the current revision:

```bash
.venv/bin/alembic current
```

### 5. Run the API

```bash
.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API base: <http://127.0.0.1:8000>
- Swagger UI: <http://127.0.0.1:8000/docs>
- OpenAPI JSON: <http://127.0.0.1:8000/openapi.json>
- Health: <http://127.0.0.1:8000/health>

---

## Configuration

Settings are read from environment variables (and an optional `.env`) by
`app/core/config.py`.

| Variable | Default | Notes |
| --- | --- | --- |
| `DATABASE_URL` | required | Must be `postgresql+psycopg://...` and include a database name |
| `SECRET_KEY` | required | Minimum 32 characters; generate with `openssl rand -hex 32` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | 1–1440 |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Comma-separated exact origins; `*` is rejected |
| `ENVIRONMENT` | `development` | `development`, `test`, or `production` |
| `API_V1_PREFIX` | `/api/v1` | Normalized to a leading slash |
| `DATABASE_ECHO` | `false` | SQL logging |
| `DATABASE_CONNECT_TIMEOUT_SECONDS` | `5` | 1–60 |
| `JWT_ALGORITHM` | `HS256` | Only HS256 is accepted |
| `JWT_ISSUER` | `auditforge` | Validated on every token decode |
| `APP_NAME` / `APP_VERSION` | `AuditForge API` / `0.1.0` | OpenAPI metadata |

In `ENVIRONMENT=production`, a `SECRET_KEY` beginning with `replace_`,
`change_me`, `dev_`, or `test_` is rejected at startup.

---

## API

### Base path and authentication

All application endpoints except `GET /health` live under `/api/v1`.
Protected endpoints require an expiring JWT access token:

```http
Authorization: Bearer <access_token>
```

Tokens are HS256-signed, include `sub` (user UUID), `type=access`, `iat`, `exp`,
and `iss`, and expire after `ACCESS_TOKEN_EXPIRE_MINUTES`. This API does **not**
issue cookies, refresh tokens, or server-side sessions.

### Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Service + database health |
| `POST` | `/api/v1/auth/register` | No | Create account, return token |
| `POST` | `/api/v1/auth/login` | No | Authenticate, return token |
| `GET` | `/api/v1/auth/me` | Yes | Current user |
| `GET` | `/api/v1/users/me` | Yes | Current user profile |
| `PATCH` | `/api/v1/users/me` | Yes | Update username/email |
| `GET` | `/api/v1/scans` | Yes | List own scans |
| `POST` | `/api/v1/scans` | Yes | Create a `pending` scan record |
| `GET` | `/api/v1/scans/{scan_id}` | Yes | Read an owned scan |
| `GET` | `/api/v1/scans/{scan_id}/result` | Yes | **501** — scan results not implemented |
| `DELETE` | `/api/v1/scans/{scan_id}` | Yes | Delete an owned scan (cascades findings/reports) |
| `GET` | `/api/v1/vulnerabilities` | Yes | List own findings |
| `GET` | `/api/v1/vulnerabilities/{id}` | Yes | Read an owned finding |
| `GET`/`POST` | `/api/v1/vulnerabilities/{id}/analysis` | Yes | **501** — AI analysis not implemented |
| `GET` | `/api/v1/reports` | Yes | List own report metadata |
| `GET` | `/api/v1/reports/{id}` | Yes | Read owned report metadata |
| `POST` | `/api/v1/reports` | Yes | **501** — report generation not implemented |
| `GET` | `/api/v1/reports/{id}/preview` | Yes | **501** — preview not implemented |
| `POST` | `/api/v1/reports/{id}/regenerate` | Yes | **501** — regeneration not implemented |
| `GET` | `/api/v1/ai/providers` | Yes | List own provider metadata |
| `POST` | `/api/v1/ai/providers` | Yes | Store provider/model metadata only |
| `DELETE` | `/api/v1/ai/providers/{id}` | Yes | Delete owned provider metadata |

List endpoints support `limit` (1–100, default 50) and `offset` (≥ 0).
Scans can be filtered by `status`; vulnerabilities by `scan_id`, `severity`, and
`status`.

### Examples

Register (canonical `username`; the frontend's `name` alias is also accepted):

```bash
curl -sS http://127.0.0.1:8000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{
    "username": "alice",
    "email": "alice@example.com",
    "password": "Str0ng!Passw0rd"
  }'
```

Response (`201`):

```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": {
    "id": "8f14e45f-ea3c-4d1a-9c1e-0d6f0a8f7f11",
    "username": "alice",
    "email": "alice@example.com",
    "is_active": true,
    "created_at": "2026-12-14T18:59:01.123456Z",
    "updated_at": "2026-12-14T18:59:01.123456Z"
  }
}
```

Login:

```bash
TOKEN=$(curl -sS http://127.0.0.1:8000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"alice@example.com","password":"Str0ng!Passw0rd"}' \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])')
```

Create a scan record (camelCase `targetUrl` is accepted for frontend
compatibility; snake_case `target_url` also works):

```bash
curl -sS http://127.0.0.1:8000/api/v1/scans \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Production web app","targetUrl":"https://app.example.com"}'
```

Response (`201`) — note `status` is `pending`; **no scanner is started**:

```json
{
  "id": "0e8c6f2c-5b1e-4e7e-9e0b-2a5d3f4c1a77",
  "user_id": "8f14e45f-ea3c-4d1a-9c1e-0d6f0a8f7f11",
  "name": "Production web app",
  "target_url": "https://app.example.com/",
  "status": "pending",
  "started_at": null,
  "completed_at": null,
  "created_at": "2026-12-14T19:02:11.456789Z"
}
```

### Error format

Expected errors return a JSON object with a client-safe `detail` string:

```json
{"detail": "That scan could not be found."}
```

Validation failures return `422` with a compact error list. Submitted input is
not echoed back:

```json
{
  "detail": "Request validation failed.",
  "errors": [
    {
      "loc": ["body", "password"],
      "msg": "Password must include uppercase and lowercase letters, a number, and a symbol.",
      "type": "value_error"
    }
  ]
}
```

Authentication failures return `401` with `WWW-Authenticate: Bearer`. Missing
permission and missing resources return `404` for owned resources so resource
existence is not disclosed. Unexpected errors return a generic `500`; internal
messages, SQL, tracebacks, tokens, passwords, and API keys are never returned.

---

## Data model and constraints

All primary keys are UUIDs with `gen_random_uuid()` server defaults. All
timestamps are timezone-aware. Enums are stored as `varchar` with named `CHECK`
constraints rather than PostgreSQL-native enums, which keeps migrations simple.

| Table | Key relationships / constraints |
| --- | --- |
| `users` | Unique `username`, unique `email`, Argon2id `hashed_password`, `is_active` |
| `scans` | `user_id → users.id ON DELETE CASCADE`; status check; indexes on `(user_id, created_at)` and `(user_id, status)` |
| `vulnerabilities` | `scan_id → scans.id` and `user_id → users.id`, both `ON DELETE CASCADE`; severity/confidence/status checks; indexes on `scan_id`, `(scan_id, severity)`, `(user_id, detected_at)` |
| `reports` | `scan_id` and `user_id`, both `ON DELETE CASCADE`; status check; indexes on `scan_id` and `(user_id, generated_at)`; `file_path` is internal |
| `ai_providers` | `user_id → users.id ON DELETE CASCADE`; unique `(user_id, provider)`; `encrypted_api_key` is nullable and currently always `NULL` |

Report API responses expose `file_available` but never `file_path`.
`vulnerabilities.evidence` is reserved for scanner-captured evidence. No
AI-generated text is stored in the scanner tables.

---

## Migrations

Alembic is the only schema-management mechanism. `Base.metadata.create_all()` is
not used by the application or tests.

```bash
.venv/bin/alembic upgrade head       # apply
.venv/bin/alembic current            # show current revision
.venv/bin/alembic downgrade -1       # roll back one revision
.venv/bin/alembic check              # detect model/schema drift
```

Initial migration: `migrations/versions/0001_initial.py` (`0001_initial`).

Verified locally:

- `alembic upgrade head` twice in a row succeeds (second run is a no-op).
- `alembic downgrade base` removes all five application tables and leaves only
  `alembic_version`.
- Re-running `alembic upgrade head` restores the full schema.
- `alembic check` reports `No new upgrade operations detected.`

`alembic downgrade` destroys data. Use it only on development/test databases.

---

## Tests

The suite uses a separate PostgreSQL database derived from `DATABASE_URL`:

- `postgresql+psycopg://.../auditforge` becomes `.../auditforge_test`.
- Set `TEST_DATABASE_URL` to override.
- The database name must contain `test`; otherwise the suite refuses to run.
- The test database is dropped and recreated with Alembic before the session
  and dropped afterward. The development database is not touched.
- Tables are truncated before each test.

Run:

```bash
cd ~/Desktop/AuditForge/backend
.venv/bin/pytest
```

Coverage includes:

- health success/degraded (without leaking internals), OpenAPI/docs, CORS
- registration, duplicate username/email, password/email validation
- login success, invalid credentials, inactive accounts
- missing, malformed, expired, forged, and unknown-user tokens
- profile update and duplicate handling
- scan creation (camelCase and snake_case), invalid/unsafe targets, spoofed
  ownership, listing/filtering/pagination, ownership isolation, deletion,
  explicit `501` scan results
- vulnerability listing/filtering/ownership and read-only behavior
- report metadata, hidden file paths, ownership, explicit `501` generation
- AI provider metadata, API-key rejection (`501`), duplicates, ownership
- database NOT NULL / UNIQUE / FK / enum CHECK constraints and cascades
- consistent error shapes and non-leaking `500` responses

Latest local result:

```
71 passed, 1 warning in 15.36s
```

The warning is Starlette's deprecation notice about its `httpx`-based
`TestClient`; it does not affect behavior.

---

## Frontend integration

The frontend at `../frontend` is intentionally unchanged. It currently defaults
to mock mode (`VITE_USE_MOCK_API=true`) and uses a proposed live contract that
does **not** match this backend.

### Current frontend contract

- Base URL: `VITE_API_BASE_URL`, default `http://localhost:8000`.
- Calls use `fetch(..., { credentials: 'include' })` and no `Authorization`
  header, i.e. it expects cookie-based sessions.
- Paths are unversioned: `/api/auth/login`, `/api/scans`,
  `/api/vulnerabilities`, `/api/reports`, `/api/settings/ai`, etc.
- Login/register expect a `User` object directly, not a token envelope.
- The scan form posts `{ name, targetUrl, configuration }` and expects a fully
  populated camelCase `Scan` (crawl counts, duration, finding counts, etc.).
- Vulnerability and report types are camelCase and include fields this backend
  does not yet produce.
- The Vite dev server runs on port `5173` (strict port).

### Gap summary (not silently changed)

| Frontend expectation | Backend reality |
| --- | --- |
| `/api/...` paths | `/api/v1/...` |
| Cookie session (`credentials: include`) | Bearer JWT only; no cookies |
| `User` response from login/register | `{access_token, token_type, expires_in, user}` |
| `name`, `role`, `organization` profile fields | `username`, `email` only |
| Scan request includes `configuration` | Extra fields are rejected with `422`; only `name` + URL are accepted |
| Scan statuses `queued` / `scanning` | `pending` / `running` (no scanner transitions yet) |
| Rich camelCase scan/vulnerability/report shapes | Smaller snake_case response schemas |
| `GET /api/scans/{id}/result` | Returns `501`; no scanning or results exist |
| `PATCH /api/vulnerabilities/{id}` status update | No update endpoint |
| Report create/preview/regenerate/delete | Read-only metadata; generation calls return `501` |
| `/api/settings/ai` configuration | `/api/v1/ai/providers` metadata endpoints |
| Provider API key persisted | Key submissions return `501`; nothing is stored |
| AI analysis endpoints | Return `501` |
| `logout`, `forgot-password`, `change-password` | Not implemented |

### Integration choices still requiring approval

1. Update the frontend to use `/api/v1`, store/send a Bearer token, and map
   snake_case responses (recommended for this API), or
2. Add a deliberate backend compatibility layer (cookies, unversioned aliases,
   and response adapters), which changes the security and API design.

Do not enable `VITE_USE_MOCK_API=false` against this backend until one of those
changes is approved and implemented.

CORS is restricted to exact `FRONTEND_ORIGIN` values. The default covers the
Vite dev server at `http://localhost:5173`; multiple origins can be supplied
comma-separated. The backend does not enable wildcard origins.

---

## Security decisions

- Passwords are hashed with Argon2id (`pwdlib`) and constrained to at least 10
  characters with uppercase, lowercase, digit, and symbol requirements.
- Password hashes are never serialized by any response schema.
- Login returns the same message for an unknown email and a wrong password.
- Every user-owned query is scoped by the authenticated user's UUID from the
  JWT; client-supplied owner IDs are rejected as unknown fields.
- Foreign resources return `404` rather than `403` to avoid existence leaks.
- JWTs are signed with HS256, issued with an issuer, expiry, and token type, and
  validated on every request. There is no refresh/revocation mechanism yet.
- CORS allows only configured origins, the required methods, and
  `Accept`, `Authorization`, and `Content-Type` headers.
- Provider API keys are accepted by the schema as `SecretStr` only so the API
  can reject them explicitly. They are never logged, persisted, or returned.
- `encrypted_api_key` exists for a future reviewed secret-manager/KMS
  integration and remains `NULL`. No custom encryption is used.
- Report filesystem paths are internal and excluded from all public schemas.
- Unexpected exceptions are logged server-side and returned as a generic `500`.
- Request URL validation blocks non-HTTP(S) schemes and embedded credentials.
  No request is sent anywhere in this phase; SSRF/allowlisting must be designed
  before any crawler is enabled.

---

## Known limitations

- **No scanning engine.** `POST /api/v1/scans` creates a `pending` database row
  only. No crawler, HTTP traffic, queue, worker, or status progression exists.
- **No AI.** Provider metadata can be stored, but keys cannot be stored and AI
  analysis always returns `501`.
- **No reports/PDFs.** Only report metadata reads exist; generation, preview,
  regeneration, and downloads return `501` / are absent.
- **No secret manager.** Until one is integrated, provider keys are rejected
  rather than weakly encrypted.
- **Token lifecycle is minimal.** No refresh tokens, logout/revocation list,
  password reset/change, email verification, or account deletion.
- **No authorization roles.** All accounts have the same capabilities over their
  own resources.
- **No rate limiting, lockout, CSRF protection, or audit logging.** Bearer
  tokens avoid cookie CSRF but do not address brute force; deploy behind a
  rate-limiting proxy.
- **Synchronous DB access.** Engine and sessions use SQLAlchemy sync + psycopg 3
  consistently; the API is not async end-to-end and may need worker tuning under
  load.
- **No Dockerfile.** Container packaging was not added or verified in this
  phase.
- **Frontend live mode is incompatible as-is** (see above).
- **TLS is deployment's responsibility.** Bearer tokens must only be sent over
  HTTPS in production.
- **No SSRF protection yet**, because no outbound scanning requests exist. This
  is a prerequisite before enabling a crawler.

---

## Project layout

```
backend/
├── alembic.ini
├── .env.example
├── requirements.txt
├── pytest.ini
├── app/
│   ├── api/
│   │   ├── deps.py
│   │   └── v1/
│   │       ├── router.py
│   │       └── endpoints/        # auth, users, scans, vulnerabilities,
│   │                             # reports, ai
│   ├── core/                     # config, security, exception handlers
│   ├── db/                       # declarative base, engine, session
│   ├── models/                   # SQLAlchemy models + enums
│   ├── schemas/                  # Pydantic v2 request/response models
│   ├── services/                 # application/query logic
│   ├── utils/                    # normalization helpers
│   └── main.py                   # app factory, CORS, /health
├── migrations/
│   ├── env.py
│   └── versions/0001_initial.py
└── tests/                        # isolated PostgreSQL test suite
```
