use crate::{
    domain::table_allowed,
    http::{Api, Failure, invalid, ip_key},
    repository,
    service::{Shared, digest},
};
use axum::{
    Json, Router,
    extract::{ConnectInfo, DefaultBodyLimit, Multipart, Path, Request, State},
    http::StatusCode,
    middleware::{self, Next},
    response::IntoResponse,
    routing::{delete, get, post},
};
use serde_json::{Value, json};
use sqlx::Row;
use std::net::SocketAddr;
use subtle::ConstantTimeEq;

pub fn routes(s: Shared) -> Router<Shared> {
    Router::new()
        .route("/items/{table}", get(list).post(save))
        .route("/items/{table}/{id}", delete(remove))
        .route("/inbox", get(inbox))
        .route(
            "/upload",
            post(upload).layer(DefaultBodyLimit::max(9 * 1024 * 1024)),
        )
        .route_layer(middleware::from_fn_with_state(s, auth))
}

async fn auth(
    State(s): State<Shared>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    req: Request,
    next: Next,
) -> Api {
    let token = s
        .config
        .admin
        .as_ref()
        .ok_or(Failure(StatusCode::SERVICE_UNAVAILABLE, "admin_disabled"))?;
    let candidate = req
        .headers()
        .get("authorization")
        .and_then(|h| h.to_str().ok())
        .and_then(|h| h.strip_prefix("Bearer "))
        .unwrap_or_default();
    if !bool::from(candidate.as_bytes().ct_eq(token.as_bytes())) {
        if !s.allow(format!("auth-{}", ip_key(&s, addr)), 10).await {
            return Err(Failure(StatusCode::TOO_MANY_REQUESTS, "rate_limit"));
        }
        return Err(Failure(StatusCode::UNAUTHORIZED, "unauthorized"));
    }
    Ok(next.run(req).await)
}
async fn inbox(State(s): State<Shared>) -> Api {
    let rows = sqlx::query(
        "SELECT name, email, company, message, created_at FROM contact_message ORDER BY id DESC LIMIT 200"
    ).fetch_all(&s.db).await?;
    let data = rows
        .into_iter()
        .map(|r| {
            json!({
                "name": r.get::<String,_>(0),
                "email": r.get::<String,_>(1),
                "company": r.get::<Option<String>,_>(2),
                "message": r.get::<String,_>(3),
                "created": r.get::<String,_>(4)
            })
        })
        .collect::<Vec<_>>();
    Ok(Json(data).into_response())
}
async fn list(State(s): State<Shared>, Path(t): Path<String>) -> Api {
    if !table_allowed(&t) {
        return Err(invalid());
    }
    Ok(Json(json!({"columns":repository::columns(&s.db,&t).await?,"items":repository::rows(&s.db,&t,false).await?})).into_response())
}
async fn save(State(s): State<Shared>, Path(t): Path<String>, Json(body): Json<Value>) -> Api {
    if !table_allowed(&t) {
        return Err(invalid());
    }
    let fields = repository::columns(&s.db, &t)
        .await?
        .into_iter()
        .filter(|f| f != "id")
        .collect::<Vec<_>>();
    let id = body["id"].as_i64();
    if t == "profile" && id != Some(1) {
        return Err(invalid());
    }
    let sql = if id.is_some() {
        format!(
            "UPDATE {t} SET {} WHERE id=?",
            fields
                .iter()
                .map(|x| format!("{x}=?"))
                .collect::<Vec<_>>()
                .join(",")
        )
    } else {
        format!(
            "INSERT INTO {t} ({}) VALUES ({})",
            fields.join(","),
            vec!["?"; fields.len()].join(",")
        )
    };
    let mut q = sqlx::query(&sql);
    for k in &fields {
        let v = body.get(k).ok_or_else(invalid)?;
        let val = match v {
            Value::String(x) => Some(x.trim().to_owned()),
            Value::Number(x) => Some(x.to_string()),
            Value::Null => None,
            _ => return Err(invalid()),
        };
        let text = val.as_deref().unwrap_or("");
        if k.ends_with("_json") && serde_json::from_str::<Vec<String>>(text).is_err() {
            return Err(invalid());
        }
        if matches!(
            &**k,
            "image" | "logo" | "src" | "thumb" | "photo" | "url" | "cv_url"
        ) && !text.is_empty()
            && !(text.starts_with("https://")
                || text.starts_with("mailto:")
                || text.starts_with("tel:")
                || (text.starts_with('/') && !text.starts_with("//") && !text.contains('\\')))
        {
            return Err(invalid());
        }
        if matches!(
            &**k,
            "slug"
                | "title"
                | "name"
                | "short_name"
                | "email"
                | "photo"
                | "src"
                | "thumb"
                | "full_name"
                | "url"
        ) && text.is_empty()
        {
            return Err(invalid());
        }
        q = q.bind(val);
    }
    if let Some(id) = id {
        q = q.bind(id)
    }
    if q.execute(&s.db).await?.rows_affected() != 1 {
        return Err(invalid());
    }
    s.invalidate().await;
    Ok(StatusCode::NO_CONTENT.into_response())
}
async fn remove(State(s): State<Shared>, Path((t, id)): Path<(String, i64)>) -> Api {
    if !table_allowed(&t) || t == "profile" {
        return Err(invalid());
    }
    sqlx::query(&format!("DELETE FROM {t} WHERE id=?"))
        .bind(id)
        .execute(&s.db)
        .await?;
    s.invalidate().await;
    Ok(StatusCode::NO_CONTENT.into_response())
}
async fn upload(
    State(s): State<Shared>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    mut form: Multipart,
) -> Api {
    let ip_hash = ip_key(&s, addr);
    let file = form
        .next_field()
        .await
        .map_err(|_| invalid())?
        .ok_or_else(invalid)?;
    if let Some(fname) = file.file_name()
        && let Err(hit) = crate::waf::inspect_upload_filename(fname)
    {
        crate::waf::log_event(&s, &ip_hash, "POST", "/api/v1/admin/upload", &hit).await;
        return Err(Failure(StatusCode::FORBIDDEN, hit.rule));
    }
    let content_type = file.content_type().map(str::to_owned);
    let data = file.bytes().await.map_err(|_| invalid())?;
    if data.len() > 8 * 1024 * 1024 {
        return Err(invalid());
    }
    if let Err(hit) = crate::waf::inspect_upload_payload(content_type.as_deref(), &data) {
        crate::waf::log_event(&s, &ip_hash, "POST", "/api/v1/admin/upload", &hit).await;
        return Err(Failure(StatusCode::FORBIDDEN, hit.rule));
    }
    let name = digest(&data);
    let root = s.config.uploads.clone();
    let info = tokio::task::spawn_blocking(move || convert_image(&data, &root, &name))
        .await
        .ok()
        .flatten()
        .ok_or_else(invalid)?;
    Ok(Json(info).into_response())
}

fn convert_image(data: &[u8], root: &std::path::Path, name: &str) -> Option<Value> {
    let mut reader = image::ImageReader::new(std::io::Cursor::new(data))
        .with_guessed_format()
        .ok()?;
    let mut limits = image::Limits::default();
    limits.max_alloc = Some(100_000_000);
    limits.max_image_width = Some(6400);
    limits.max_image_height = Some(6400);
    reader.limits(limits);
    let img = reader.decode().ok()?;
    let full = img.thumbnail(1920, 1920);
    full.save(root.join(format!("{name}.webp"))).ok()?;
    full.thumbnail(440, 440)
        .save(root.join(format!("{name}-t.webp")))
        .ok()?;
    Some(json!({
        "src":format!("/uploads/{name}.webp"),
        "thumb":format!("/uploads/{name}-t.webp"),
        "width":full.width(),
        "height":full.height()
    }))
}
