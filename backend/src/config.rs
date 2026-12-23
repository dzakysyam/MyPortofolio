use std::{env, path::PathBuf};
#[derive(Clone)]
pub struct Config {
    pub addr: String,
    pub db: String,
    pub web: PathBuf,
    pub uploads: PathBuf,
    pub salt: String,
    pub admin: Option<String>,
    pub seed: String,
}
impl Config {
    pub fn load() -> Self {
        dotenvy::dotenv().ok();
        let get = |key: &str, fallback: &str| env::var(key).unwrap_or_else(|_| fallback.into());
        Self {
            addr: get("APP_ADDR", "127.0.0.1:8080"),
            db: get("DATABASE_URL", "sqlite://../database/portfolio.db"),
            web: get("STATIC_DIR", "../frontend/dist").into(),
            uploads: get("UPLOAD_DIR", "../database/uploads").into(),
            salt: env::var("IP_HASH_SALT")
                .ok()
                .filter(|x| !x.is_empty())
                .unwrap_or_else(|| rand::random::<u128>().to_string()),
            admin: env::var("ADMIN_TOKEN").ok().filter(|x| x.len() >= 32),
            seed: get("SEED_PATH", "../database/seed/seed.sql"),
        }
    }
}
