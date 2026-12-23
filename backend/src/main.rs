mod admin;
mod config;
mod domain;
mod http;
mod repository;
mod service;
use std::{env, net::SocketAddr};
#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt::init();
    let config = config::Config::load();
    let seed = env::args().nth(1).as_deref() == Some("seed");
    let db = repository::init(&config, seed).await?;
    if seed {
        return Ok(());
    }
    tokio::fs::create_dir_all(&config.uploads).await?;
    let listener = tokio::net::TcpListener::bind(&config.addr).await?;
    tracing::info!(
        "Syam listening on http://{} | CMS enabled: {}",
        listener.local_addr()?,
        config.admin.is_some()
    );
    let app = http::router(service::Service::new(db, config));
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .with_graceful_shutdown(async {
        let _ = tokio::signal::ctrl_c().await;
    })
    .await?;
    Ok(())
}

#[cfg(test)]
mod tests;
