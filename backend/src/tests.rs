use crate::{config::Config, domain::Contact, http, repository, service::Service};
use axum::{
    Router,
    body::{Body, to_bytes},
    extract::ConnectInfo,
    http::Request,
};
use serde_json::{Value, json};
use tower::ServiceExt;

async fn app() -> Router {
    let cfg = Config {
        addr: "127.0.0.1:0".into(),
        db: "sqlite::memory:".into(),
        web: "../frontend/dist".into(),
        uploads: "../database/uploads".into(),
        seed: "../database/seed/seed.sql".into(),
        salt: "unit-test".into(),
        admin: None,
    };
    let db = repository::init(&cfg, false).await.unwrap();
    http::router(Service::new(db, cfg))
}
async fn call(app: &Router, path: &str, body: Option<Value>) -> (u16, Value) {
    let mut req = Request::builder()
        .uri(format!("/api/v1/{path}"))
        .method(if body.is_some() { "POST" } else { "GET" })
        .header("content-type", "application/json")
        .body(body.map_or_else(Body::empty, |b| Body::from(b.to_string())))
        .unwrap();
    req.extensions_mut()
        .insert(ConnectInfo(std::net::SocketAddr::from((
            [127, 0, 0, 1],
            5555,
        ))));
    let res = app.clone().oneshot(req).await.unwrap();
    let code = res.status().as_u16();
    let data = to_bytes(res.into_body(), 1024 * 1024).await.unwrap();
    (code, serde_json::from_slice(&data).unwrap())
}
#[test]
fn contact_fields_are_validated() {
    let mut c = Contact::default();
    assert_eq!(c.errors().len(), 3);
    c.name = "Syam".into();
    c.email = "abc@foo..id".into();
    c.message = "Hello Syam, this is a test".into();
    assert!(c.errors().contains_key("email"));
    c.email = "user@example.com".into();
    assert!(c.errors().is_empty());
    c.message = " ".repeat(40);
    assert!(c.errors().contains_key("message"));
}
#[tokio::test]
async fn health_and_private_content() {
    let app = app().await;
    let (status, health) = call(&app, "health", None).await;
    assert_eq!(status, 200);
    assert_eq!(health["db"], "ok");
    assert_eq!(call(&app, "admin/inbox", None).await.0, 503);
}
#[tokio::test]
async fn portfolio_defaults_to_indonesian() {
    let app = app().await;
    let (code, id) = call(&app, "portfolio", None).await;
    assert_eq!(code, 200);
    assert_eq!(id["lang"], "id");
    let (_, en) = call(&app, "portfolio?lang=en", None).await;
    assert_eq!(en["lang"], "en");
    assert_ne!(en["profile"]["headline"], id["profile"]["headline"]);
    assert!(id["gallery"].is_array());
    assert!(id["projects"][0]["points"].is_array());
    assert_eq!(call(&app, "portfolio?lang=unknown", None).await.0, 400);
}
#[tokio::test]
async fn contact_validates_and_limits() {
    let app = app().await;
    assert_eq!(call(&app, "contact", Some(json!({}))).await.0, 400);
    assert_eq!(
        call(&app, "contact", Some(json!({"website":"trap"})))
            .await
            .0,
        201
    );
    let msg = json!({"name":"Test","email":"noreply@example.org","message":"Local smoke test"});
    for _ in 0..5 {
        assert_eq!(call(&app, "contact", Some(msg.clone())).await.0, 201)
    }
    assert_eq!(call(&app, "contact", Some(msg)).await.0, 429);
}
