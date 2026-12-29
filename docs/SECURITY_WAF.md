# Syam AI & Web Application Firewall (WAF)

## 1. Syam AI Endpoints

| Method | Path | Function |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`db`, `ai`, `waf`, `version`) |
| `POST` | `/api/ai/chat` | Ask Syam RAG assistant (SSE streaming, source citations, prompt injection protection) |
| `POST` | `/api/ai/job-fit` | Job-Fit Analyzer (LLM requirement extraction + deterministic Rust 40/30/20/10 scoring engine) |

### Environment Variables (Server-side only)

Never put `OPENAI_API_KEY` in frontend builds. Configure in `backend/.env` or Docker/hosting env:

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
OPENAI_EMBED_MODEL=text-embedding-3-small
OPENAI_BASE_URL=https://api.openai.com/v1
AI_ALLOWED_ORIGINS=https://www.dzakysyam.my.id,https://dzakysyam.my.id
```

For static frontend deployment (Vercel), set `VITE_AI_API_URL` to the deployed Rust backend origin (e.g. `https://api.dzakysyam.my.id`). When `OPENAI_API_KEY` is not configured, `/api/ai/*` returns `503 ai_not_configured` instead of mock answers.

## 2. Web Application Firewall (`backend/src/waf.rs`)

Every request passes through the Axum WAF middleware before hitting route handlers:

- **Upload Webshell & Double-Extension Filter** (`inspect_upload_filename` in `admin::upload`): blocks `.php`, `.phtml`, `.phar`, `.jsp`, `.asp`, `.sh`, `.exe`, `.svg`, `.html`, `.js`, null bytes, and double extensions like `foto.jpg.php` or `shell.php.jpg` before reading image bytes. Images are then verified by magic bytes and re-encoded to `.webp` under a SHA-256 filename.
- **OWASP Signature Inspection** (`inspect_text`): inspects URI paths, query strings, and JSON/text API payloads for:
  - SQL Injection (`UNION SELECT`, `' OR '1'='1`, `DROP TABLE`, `pg_sleep`, etc.)
  - Cross-Site Scripting (`<script`, `javascript:`, `onerror=`, `<svg/onload`, etc.)
  - Command Injection (`; rm -rf`, `| bash`, `&& whoami`, `cmd.exe /c`, etc.)
  - Path Traversal (`../`, `..\`, `/etc/passwd`, `win.ini`)
  - SSRF (`169.254.169.254`, `metadata.google.internal`, `file:///`, `gopher://`, `http://localhost`)
  - XXE (`<!DOCTYPE`, `<!ENTITY`)
- **Scanner & Anomaly Detection** (`inspect_headers`): blocks known automated vulnerability scanner User-Agents (`sqlmap`, `nikto`, `acunetix`, `wpscan`, etc.).
- **IP Reputation & Burst Rate Limiting**: tracks hashed IPs (`SHA-256` with `IP_HASH_SALT`); limits bursts (`120 req/60s` global WAF + dedicated per-endpoint limits for `/api/ai/chat`, `/api/ai/job-fit`, and `/api/v1/contact`) and temporarily bans repeat offenders (`3` strikes → `15` minutes block).
- **Audit Logging**: blocked events are logged via `tracing::warn!` and persisted to SQLite table `waf_event` (`0005_ai_kb_waf.sql`).

## 3. Secure Coding & Patch Management

- Parameterized SQLx queries across all database calls (prevents SQLi).
- Strict CSP (`default-src 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and CORS origin allowlist.
- Constant-time Bearer token comparison (`subtle::ConstantTimeEq`) for `/admin`.
- Sanitized URL rendering on all AI source citations and project links (`safeUrl`).
- Lockfile-pinned builds (`Cargo.lock`, `package-lock.json`); run `npm audit` and `cargo update` periodically to apply security patches.
