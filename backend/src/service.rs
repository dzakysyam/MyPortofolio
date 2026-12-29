use crate::{
    config::Config,
    kb::{self, KbDoc},
    repository,
    waf::WafState,
};
use axum::body::Bytes;
use sha2::{Digest, Sha256};
use sqlx::SqlitePool;
use std::{
    collections::HashMap,
    sync::Arc,
    time::{Duration, Instant},
};
use tokio::sync::{Mutex, RwLock};
pub fn digest(s: &[u8]) -> String {
    format!("{:x}", Sha256::digest(s))
}
pub type Shared = Arc<Service>;
pub struct Service {
    pub db: SqlitePool,
    pub config: Config,
    pub waf: WafState,
    cache: RwLock<HashMap<String, (Bytes, String)>>,
    limits: Mutex<HashMap<String, (Instant, u32)>>,
    kb: RwLock<Vec<KbDoc>>,
}
impl Service {
    pub fn new(db: SqlitePool, config: Config) -> Shared {
        Arc::new(Self {
            db,
            config,
            waf: WafState::new(),
            cache: Default::default(),
            limits: Default::default(),
            kb: Default::default(),
        })
    }
    pub async fn init_kb(&self) {
        match kb::sync_from_file(&self.db, &self.config.kb_path).await {
            Ok(_) => {
                if let Ok(docs) = kb::load_all(&self.db).await {
                    tracing::info!(count = docs.len(), "Knowledge base loaded");
                    *self.kb.write().await = docs;
                }
            }
            Err(e) => tracing::warn!(error = %e, "Knowledge base sync skipped"),
        }
    }
    pub async fn kb_docs(&self) -> Vec<KbDoc> {
        self.kb.read().await.clone()
    }
    pub async fn allow(&self, key: String, n: u32) -> bool {
        let mut m = self.limits.lock().await;
        m.retain(|_, (t, _)| t.elapsed() < Duration::from_secs(600));
        let count = &mut m.entry(key).or_insert((Instant::now(), 0)).1;
        *count += 1;
        *count <= n
    }
    pub async fn content(&self, lang: &str) -> sqlx::Result<(Bytes, String)> {
        if let Some(hit) = self.cache.read().await.get(lang) {
            return Ok(hit.clone());
        }
        let mut m = self.cache.write().await;
        let body = Bytes::from(repository::portfolio(&self.db, lang).await?.to_string());
        let pair = (body.clone(), format!("W/\"{}\"", digest(&body)));
        m.insert(lang.to_string(), pair.clone());
        Ok(pair)
    }
    pub async fn invalidate(&self) {
        self.cache.write().await.clear()
    }
}
