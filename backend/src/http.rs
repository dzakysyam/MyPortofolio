use crate::{
    admin, ai,
    domain::Contact,
    service::{Shared, digest},
    waf,
};
use axum::{
    Json, Router,
    extract::{ConnectInfo, DefaultBodyLimit, Query, Request, State},
    http::{HeaderMap, HeaderValue, Method, StatusCode, header::*},
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use serde_json::{Value, json};
use std::{collections::HashMap, net::SocketAddr};
use tower_http::{
    compression::CompressionLayer,
    cors::CorsLayer,
    services::{ServeDir, ServeFile},
};
pub struct Failure(pub StatusCode, pub &'static str);
impl IntoResponse for Failure {
    fn into_response(self) -> Response {
        (self.0, Json(json!({"error":{"code":self.1}}))).into_response()
    }
}
impl From<sqlx::Error> for Failure {
    fn from(e: sqlx::Error) -> Self {
        if let sqlx::Error::Database(db) = &e
            && (db.is_unique_violation()
                || db.is_check_violation()
                || matches!(db.kind(), sqlx::error::ErrorKind::NotNullViolation))
        {
            return Self(StatusCode::CONFLICT, "invalid_or_duplicate");
        }
        tracing::error!("database operation failed");
        Self(StatusCode::INTERNAL_SERVER_ERROR, "database")
    }
}
pub type Api = Result<Response, Failure>;
pub fn invalid() -> Failure {
    Failure(StatusCode::BAD_REQUEST, "validation")
}
async fn health(State(s): State<Shared>) -> Api {
    sqlx::query("SELECT 1").execute(&s.db).await?;
    Ok(Json(json!({
        "status": "ok",
        "db": "ok",
        "ai": s.config.active_ai_provider().is_some(),
        "ai_provider": s.config.active_ai_provider(),
        "waf": true,
        "waf_mode": format!("{:?}", s.config.waf_mode).to_ascii_lowercase(),
        "version": env!("CARGO_PKG_VERSION")
    }))
    .into_response())
}
async fn portfolio(
    State(s): State<Shared>,
    Query(q): Query<HashMap<String, String>>,
    headers: HeaderMap,
) -> Api {
    let lang = q.get("lang").map(String::as_str).unwrap_or("id");
    if !matches!(lang, "id" | "en") {
        return Err(invalid());
    }
    let (body, tag) = s.content(lang).await?;
    let mut response = if headers
        .get(IF_NONE_MATCH)
        .is_some_and(|v| v == tag.as_str())
    {
        StatusCode::NOT_MODIFIED.into_response()
    } else {
        ([(CONTENT_TYPE, "application/json; charset=utf-8")], body).into_response()
    };
    response.headers_mut().insert(ETAG, tag.parse().unwrap());
    response
        .headers_mut()
        .insert(CACHE_CONTROL, "public, max-age=60".parse().unwrap());
    Ok(response)
}
pub fn ip_key(s: &Shared, addr: SocketAddr) -> String {
    digest(format!("{}:{}", s.config.salt, addr.ip()).as_bytes())
}
async fn contact(
    State(s): State<Shared>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    Json(m): Json<Contact>,
) -> Api {
    let ok = (StatusCode::CREATED, Json(json!({"ok":true}))).into_response();
    if !m.website.is_empty() {
        return Ok(ok);
    }
    let errors = m.errors();
    if !errors.is_empty() {
        return Ok((
            StatusCode::BAD_REQUEST,
            Json(json!({"error":{"code":"validation","fields":errors}})),
        )
            .into_response());
    }
    let key = ip_key(&s, addr);
    if !s.allow(key.clone(), 5).await {
        return Err(Failure(StatusCode::TOO_MANY_REQUESTS, "rate_limit"));
    }
    sqlx::query(
        "INSERT INTO contact_message(name,email,company,message,lang,ip_hash) VALUES(?,?,?,?,?,?)",
    )
    .bind(m.name.trim())
    .bind(m.email.trim())
    .bind(m.company.trim())
    .bind(m.message.trim())
    .bind(if m.lang == "en" { "en" } else { "id" })
    .bind(key)
    .execute(&s.db)
    .await?;
    Ok(ok)
}
async fn security(req: Request, next: Next) -> Response {
    let path = req.uri().path().to_owned();
    let mut res = next.run(req).await;
    let h = res.headers_mut();
    h.insert(CONTENT_SECURITY_POLICY,"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'".parse().unwrap());
    h.insert(X_CONTENT_TYPE_OPTIONS, "nosniff".parse().unwrap());
    h.insert(
        REFERRER_POLICY,
        "strict-origin-when-cross-origin".parse().unwrap(),
    );
    if path.starts_with("/api/v1/admin") || path == "/admin" {
        h.insert(CACHE_CONTROL, "no-store".parse().unwrap());
    } else if ["/media/", "/assets/", "/fonts/", "/uploads/"]
        .iter()
        .any(|prefix| path.starts_with(prefix))
    {
        h.insert(
            CACHE_CONTROL,
            "public, max-age=31536000, immutable".parse().unwrap(),
        );
    }
    res
}
pub fn router(state: Shared) -> Router {
    let web = &state.config.web;
    let origins: Vec<HeaderValue> = state
        .config
        .allowed_origins
        .iter()
        .filter_map(|o| o.parse::<HeaderValue>().ok())
        .collect();
    let cors = CorsLayer::new()
        .allow_origin(origins)
        .allow_methods([Method::GET, Method::POST, Method::DELETE, Method::OPTIONS])
        .allow_headers([CONTENT_TYPE, AUTHORIZATION, ACCEPT]);
    let api_v1 = Router::new()
        .route("/health", get(health))
        .route("/portfolio", get(portfolio))
        .route(
            "/contact",
            post(contact).layer(DefaultBodyLimit::max(16384)),
        )
        .nest("/admin", admin::routes(state.clone()))
        .fallback(|| async { (StatusCode::NOT_FOUND, Json(Value::Null)) });
    let api_root = Router::new()
        .route("/health", get(health))
        .nest("/ai", ai::routes())
        .nest("/v1", api_v1);
    Router::new()
        .nest("/api", api_root)
        .nest_service("/uploads", ServeDir::new(&state.config.uploads))
        .fallback_service(ServeDir::new(web).fallback(ServeFile::new(web.join("index.html"))))
        .layer(middleware::from_fn_with_state(
            state.clone(),
            waf::middleware,
        ))
        .layer(cors)
        .layer(CompressionLayer::new())
        .layer(middleware::from_fn(security))
        .with_state(state)
}
