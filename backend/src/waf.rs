//! Web Application Firewall (WAF) middleware:
//! - Signature inspection: SQLi, XSS, Command Injection, Path Traversal, SSRF, XXE
//! - Upload filename, double-extension webshell, MIME, and polyglot payload inspection
//! - Static IP allowlist/denylist + behavioral auto-blocking (explicitly distinct from external threat intel)
//! - Burst rate limiting, risk scoring, and Detection vs Enforcement mode

use crate::{config::WafMode, service::Shared};
use axum::{
    Json,
    body::{Body, Bytes, to_bytes},
    extract::{ConnectInfo, Request, State},
    http::{HeaderMap, StatusCode},
    middleware::Next,
    response::{IntoResponse, Response},
};
use serde_json::json;
use std::{
    collections::HashMap,
    net::SocketAddr,
    sync::Arc,
    time::{Duration, Instant},
};
use tokio::sync::Mutex;

const MAX_INSPECT_BYTES: usize = 64 * 1024;
const BLOCK_DURATION_SECS: u64 = 900; // 15 minutes behavioral auto-block
const STRIKE_THRESHOLD: u32 = 3;
const BURST_WINDOW_SECS: u64 = 60;
const BURST_LIMIT: u32 = 120;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WafHit {
    pub rule: &'static str,
    pub severity: &'static str,
    pub risk_score: u32,
    pub detail: String,
}

#[derive(Default)]
struct IpState {
    strikes: u32,
    blocked_until: Option<Instant>,
    window_start: Option<Instant>,
    requests_in_window: u32,
}

#[derive(Default, Clone)]
pub struct WafState {
    ips: Arc<Mutex<HashMap<String, IpState>>>,
}

impl WafState {
    pub fn new() -> Self {
        Self::default()
    }

    pub async fn check_behavioral_and_rate(&self, ip_hash: &str) -> Result<(), WafHit> {
        let mut map = self.ips.lock().await;
        let now = Instant::now();
        let entry = map.entry(ip_hash.to_string()).or_default();

        if let Some(until) = entry.blocked_until {
            if now < until {
                return Err(WafHit {
                    rule: "behavioral_auto_block",
                    severity: "high",
                    risk_score: 90,
                    detail: "IP temporarily auto-blocked due to repeated policy violations".into(),
                });
            }
            entry.blocked_until = None;
            entry.strikes = 0;
        }

        match entry.window_start {
            Some(start) if now.duration_since(start) < Duration::from_secs(BURST_WINDOW_SECS) => {
                entry.requests_in_window += 1;
                if entry.requests_in_window > BURST_LIMIT {
                    return Err(WafHit {
                        rule: "waf_rate_limit",
                        severity: "medium",
                        risk_score: 60,
                        detail: format!(
                            "Burst rate limit exceeded ({} req/{}s)",
                            entry.requests_in_window, BURST_WINDOW_SECS
                        ),
                    });
                }
            }
            _ => {
                entry.window_start = Some(now);
                entry.requests_in_window = 1;
            }
        }
        Ok(())
    }

    pub async fn record_strike(&self, ip_hash: &str) -> u32 {
        let mut map = self.ips.lock().await;
        let entry = map.entry(ip_hash.to_string()).or_default();
        entry.strikes += 1;
        if entry.strikes >= STRIKE_THRESHOLD {
            entry.blocked_until = Some(Instant::now() + Duration::from_secs(BLOCK_DURATION_SECS));
        }
        entry.strikes
    }
}

/// Validates an uploaded filename against double extensions, webshells, and path traversal.
pub fn inspect_upload_filename(filename: &str) -> Result<(), WafHit> {
    let raw = filename.trim();
    if raw.is_empty() {
        return Err(WafHit {
            rule: "upload_empty_filename",
            severity: "medium",
            risk_score: 50,
            detail: "Empty upload filename".into(),
        });
    }
    if raw.contains('\0') || raw.contains("..") || raw.contains('/') || raw.contains('\\') {
        return Err(WafHit {
            rule: "upload_path_traversal",
            severity: "high",
            risk_score: 85,
            detail: format!("Suspicious path characters in filename: {raw}"),
        });
    }

    let lower = raw.to_ascii_lowercase();
    let segments: Vec<&str> = lower.split('.').collect();
    if segments.len() < 2 {
        return Err(WafHit {
            rule: "upload_missing_extension",
            severity: "medium",
            risk_score: 50,
            detail: "Upload filename missing extension".into(),
        });
    }

    const DANGEROUS_EXTS: &[&str] = &[
        "php", "php3", "php4", "php5", "php7", "phtml", "phar", "jsp", "jspx", "asp", "aspx",
        "cgi", "pl", "py", "rb", "sh", "bash", "bat", "cmd", "ps1", "exe", "dll", "msi", "elf",
        "svg", "html", "htm", "js", "mjs", "htaccess",
    ];
    const ALLOWED_IMAGE_EXTS: &[&str] = &["jpg", "jpeg", "png", "webp"];

    for ext in &segments[1..] {
        if DANGEROUS_EXTS.contains(ext) {
            return Err(WafHit {
                rule: "upload_webshell_extension",
                severity: "critical",
                risk_score: 100,
                detail: format!("Blocked dangerous/double extension in filename: {raw}"),
            });
        }
    }

    let last = *segments.last().unwrap_or(&"");
    if !ALLOWED_IMAGE_EXTS.contains(&last) {
        return Err(WafHit {
            rule: "upload_disallowed_extension",
            severity: "medium",
            risk_score: 60,
            detail: format!("Disallowed upload extension '.{last}'"),
        });
    }

    Ok(())
}

/// Validates uploaded MIME type and checks raw bytes for embedded script/webshell polyglots.
pub fn inspect_upload_payload(content_type: Option<&str>, data: &[u8]) -> Result<(), WafHit> {
    if let Some(ct) = content_type {
        let base = ct
            .split(';')
            .next()
            .unwrap_or("")
            .trim()
            .to_ascii_lowercase();
        const ALLOWED_MIME: &[&str] = &["image/jpeg", "image/png", "image/webp"];
        if !base.is_empty() && !ALLOWED_MIME.contains(&base.as_str()) {
            return Err(WafHit {
                rule: "upload_disallowed_mime",
                severity: "high",
                risk_score: 80,
                detail: format!("Disallowed upload MIME type: {base}"),
            });
        }
    }

    let head = &data[..data.len().min(4096)];
    let lower = String::from_utf8_lossy(head).to_ascii_lowercase();
    if lower.contains("<?php") || lower.contains("<?=") || lower.contains("<script") {
        return Err(WafHit {
            rule: "upload_polyglot_payload",
            severity: "critical",
            risk_score: 100,
            detail: "Embedded script/PHP payload detected in uploaded file".into(),
        });
    }
    Ok(())
}

/// Inspects headers for known vulnerability scanner User-Agents.
pub fn inspect_headers(headers: &HeaderMap) -> Result<(), WafHit> {
    if let Some(ua) = headers.get("user-agent").and_then(|v| v.to_str().ok()) {
        let lower = ua.to_ascii_lowercase();
        const BAD_AGENTS: &[&str] = &[
            "sqlmap",
            "nikto",
            "nessus",
            "acunetix",
            "nmap",
            "masscan",
            "zgrab",
            "dirbuster",
            "gobuster",
            "wpscan",
            "havij",
        ];
        if let Some(sig) = BAD_AGENTS.iter().find(|s| lower.contains(**s)) {
            return Err(WafHit {
                rule: "waf_scanner_ua",
                severity: "high",
                risk_score: 85,
                detail: format!("Known scanner User-Agent detected: {sig}"),
            });
        }
    }
    Ok(())
}

/// Context-aware signature inspection for SQLi, XSS, Command Injection, Path Traversal, SSRF, and XXE.
/// Designed to avoid false positives on normal technical prose (e.g. "JavaScript: React", "Python sleep").
pub fn inspect_text(input: &str, check_ssrf: bool) -> Result<(), WafHit> {
    if input.is_empty() {
        return Ok(());
    }
    let decoded = percent_decode_basic(input);
    let lower = decoded.to_ascii_lowercase();

    // 1. Path Traversal
    const TRAVERSAL_SIGS: &[&str] = &[
        "../",
        "..\\",
        "/etc/passwd",
        "/etc/shadow",
        "c:\\windows\\system32",
        "win.ini",
        "boot.ini",
    ];
    if let Some(sig) = TRAVERSAL_SIGS.iter().find(|s| lower.contains(**s)) {
        return Err(WafHit {
            rule: "waf_path_traversal",
            severity: "high",
            risk_score: 85,
            detail: format!("Path traversal signature matched: {sig}"),
        });
    }

    // 2. XXE (XML External Entity)
    const XXE_SIGS: &[&str] = &["<!doctype", "<!entity", "system \"file:", "system 'file:"];
    if let Some(sig) = XXE_SIGS.iter().find(|s| lower.contains(**s)) {
        return Err(WafHit {
            rule: "waf_xxe",
            severity: "critical",
            risk_score: 95,
            detail: format!("XXE signature matched: {sig}"),
        });
    }

    // 3. SQL Injection (avoid generic English words like "select" or "sleep")
    const SQLI_SIGS: &[&str] = &[
        "union select",
        "union all select",
        "' or '1'='1",
        "\" or \"1\"=\"1",
        "' or 1=1",
        "or 1=1--",
        "'; drop table",
        "'; delete from",
        "information_schema.",
        "pg_sleep(",
        "waitfor delay",
        "benchmark(",
        "load_file(",
        "into outfile",
    ];
    if let Some(sig) = SQLI_SIGS.iter().find(|s| lower.contains(**s)) {
        return Err(WafHit {
            rule: "waf_sqli",
            severity: "critical",
            risk_score: 95,
            detail: format!("SQL injection signature matched: {sig}"),
        });
    }

    // 4. Cross-Site Scripting (avoid matching prose like "JavaScript: React & Node")
    const XSS_SIGS: &[&str] = &[
        "<script>",
        "<script ",
        "</script>",
        "javascript:alert",
        "javascript:void",
        "javascript:eval",
        "onerror=",
        "onload=",
        "onmouseover=",
        "document.cookie",
        "<iframe ",
        "<svg/onload",
    ];
    if let Some(sig) = XSS_SIGS.iter().find(|s| lower.contains(**s)) {
        return Err(WafHit {
            rule: "waf_xss",
            severity: "high",
            risk_score: 85,
            detail: format!("XSS signature matched: {sig}"),
        });
    }

    // 5. Command Injection
    const CMDI_SIGS: &[&str] = &[
        "; cat /etc/",
        "| cat /etc/",
        "&& cat /etc/",
        "; rm -rf",
        "| sh",
        "| bash",
        "$(whoami)",
        "`whoami`",
        "; whoami",
        "&& whoami",
        "powershell -enc",
        "cmd.exe /c",
    ];
    if let Some(sig) = CMDI_SIGS.iter().find(|s| lower.contains(**s)) {
        return Err(WafHit {
            rule: "waf_cmd_injection",
            severity: "critical",
            risk_score: 95,
            detail: format!("Command injection signature matched: {sig}"),
        });
    }

    // 6. SSRF (Cloud metadata & loopback/file/gopher schemes)
    if check_ssrf {
        const SSRF_SIGS: &[&str] = &[
            "169.254.169.254",
            "metadata.google.internal",
            "http://127.0.0.1",
            "http://0.0.0.0",
            "http://[::1]",
            "file:///",
            "gopher://",
            "dict://",
        ];
        if let Some(sig) = SSRF_SIGS.iter().find(|s| lower.contains(**s)) {
            return Err(WafHit {
                rule: "waf_ssrf",
                severity: "critical",
                risk_score: 95,
                detail: format!("SSRF signature matched: {sig}"),
            });
        }
    }

    Ok(())
}

fn percent_decode_basic(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%'
            && i + 2 < bytes.len()
            && let (Some(h), Some(l)) = (hex_val(bytes[i + 1]), hex_val(bytes[i + 2]))
        {
            out.push((h << 4) | l);
            i += 3;
            continue;
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn hex_val(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

fn blocked_response(hit: &WafHit) -> Response {
    let status = if hit.rule == "waf_rate_limit" {
        StatusCode::TOO_MANY_REQUESTS
    } else {
        StatusCode::FORBIDDEN
    };
    (
        status,
        Json(json!({
            "error": {
                "code": hit.rule,
                "message": "Request blocked by Web Application Firewall"
            }
        })),
    )
        .into_response()
}

pub async fn middleware(State(s): State<Shared>, req: Request, next: Next) -> Response {
    let raw_ip = req
        .extensions()
        .get::<ConnectInfo<SocketAddr>>()
        .map(|ci| ci.0.ip().to_string())
        .unwrap_or_else(|| "unknown".into());
    let ip_hash = req
        .extensions()
        .get::<ConnectInfo<SocketAddr>>()
        .map(|ci| crate::http::ip_key(&s, ci.0))
        .unwrap_or_else(|| "unknown".into());

    let method = req.method().as_str().to_string();
    let path = req.uri().path().to_string();
    let query = req.uri().query().unwrap_or_default().to_string();
    let enforce = s.config.waf_mode == WafMode::Enforce;

    // 0. Static IP allowlist & denylist
    if s.config.waf_ip_allowlist.iter().any(|ip| ip == &raw_ip) {
        return next.run(req).await;
    }
    if s.config.waf_ip_denylist.iter().any(|ip| ip == &raw_ip) {
        let hit = WafHit {
            rule: "static_ip_denylist",
            severity: "high",
            risk_score: 100,
            detail: "Client IP matched static denylist".into(),
        };
        log_event(&s, &ip_hash, &method, &path, &hit).await;
        if enforce {
            return blocked_response(&hit);
        }
    }

    // 1. Behavioral auto-block & burst rate limit
    if let Err(hit) = s.waf.check_behavioral_and_rate(&ip_hash).await {
        log_event(&s, &ip_hash, &method, &path, &hit).await;
        if enforce {
            return blocked_response(&hit);
        }
    }

    // 2. Header anomaly / scanner detection
    if let Err(hit) = inspect_headers(req.headers()) {
        s.waf.record_strike(&ip_hash).await;
        log_event(&s, &ip_hash, &method, &path, &hit).await;
        if enforce {
            return blocked_response(&hit);
        }
    }

    // 3. URI path & query signature inspection
    if let Err(hit) = inspect_text(&format!("{path}?{query}"), true) {
        s.waf.record_strike(&ip_hash).await;
        log_event(&s, &ip_hash, &method, &path, &hit).await;
        if enforce {
            return blocked_response(&hit);
        }
    }

    // 4. Inspect JSON / text / XML request bodies on API routes
    let is_text_api = req
        .headers()
        .get("content-type")
        .and_then(|v| v.to_str().ok())
        .is_some_and(|ct| {
            ct.contains("application/json")
                || ct.contains("text/plain")
                || ct.contains("application/xml")
        });

    if path.starts_with("/api") && is_text_api {
        let (parts, body) = req.into_parts();
        let bytes: Bytes = match to_bytes(body, MAX_INSPECT_BYTES).await {
            Ok(b) => b,
            Err(_) => {
                let hit = WafHit {
                    rule: "waf_payload_too_large",
                    severity: "medium",
                    risk_score: 55,
                    detail: "API payload exceeded WAF inspection limit".into(),
                };
                log_event(&s, &ip_hash, &method, &path, &hit).await;
                return (
                    StatusCode::PAYLOAD_TOO_LARGE,
                    Json(json!({"error":{"code": hit.rule}})),
                )
                    .into_response();
            }
        };
        if let Ok(text) = std::str::from_utf8(&bytes)
            && let Err(hit) = inspect_text(text, true)
        {
            s.waf.record_strike(&ip_hash).await;
            log_event(&s, &ip_hash, &method, &path, &hit).await;
            if enforce {
                return blocked_response(&hit);
            }
        }
        let rebuilt = Request::from_parts(parts, Body::from(bytes));
        return next.run(rebuilt).await;
    }

    next.run(req).await
}

pub async fn log_event(s: &Shared, ip_hash: &str, method: &str, path: &str, hit: &WafHit) {
    tracing::warn!(
        rule = hit.rule,
        severity = hit.severity,
        risk_score = hit.risk_score,
        method = method,
        path = path,
        detail = %hit.detail,
        "WAF security event"
    );
    let _ = sqlx::query(
        "INSERT INTO waf_event(ip_hash, rule, severity, method, path, detail) VALUES(?,?,?,?,?,?)",
    )
    .bind(ip_hash)
    .bind(hit.rule)
    .bind(hit.severity)
    .bind(method)
    .bind(path)
    .bind(&hit.detail)
    .execute(&s.db)
    .await;
}
