use std::{env, path::PathBuf};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum WafMode {
    Enforce,
    Detect,
}

#[derive(Clone)]
pub struct Config {
    pub addr: String,
    pub db: String,
    pub web: PathBuf,
    pub uploads: PathBuf,
    pub salt: String,
    pub admin: Option<String>,
    pub seed: String,
    pub kb_path: PathBuf,
    pub ai_provider: String,
    pub gemini_key: Option<String>,
    pub gemini_model: String,
    pub gemini_base_url: String,
    pub openai_key: Option<String>,
    pub openai_model: String,
    pub openai_base_url: String,
    pub allowed_origins: Vec<String>,
    pub waf_mode: WafMode,
    pub waf_ip_allowlist: Vec<String>,
    pub waf_ip_denylist: Vec<String>,
}

impl Config {
    pub fn load() -> Self {
        dotenvy::dotenv().ok();
        let get = |key: &str, fallback: &str| env::var(key).unwrap_or_else(|_| fallback.into());
        let list = |key: &str, fallback: &str| {
            get(key, fallback)
                .split(',')
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect::<Vec<_>>()
        };
        let waf_mode = if get("WAF_MODE", "enforce").eq_ignore_ascii_case("detect") {
            WafMode::Detect
        } else {
            WafMode::Enforce
        };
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
            kb_path: get("KB_PATH", "../database/kb/knowledge.json").into(),
            ai_provider: get("AI_PROVIDER", "auto").to_ascii_lowercase(),
            gemini_key: env::var("GEMINI_API_KEY")
                .ok()
                .filter(|x| !x.trim().is_empty()),
            gemini_model: get("GEMINI_MODEL", "gemini-3.5-flash-lite"),
            gemini_base_url: get(
                "GEMINI_BASE_URL",
                "https://generativelanguage.googleapis.com/v1beta",
            ),
            openai_key: env::var("OPENAI_API_KEY")
                .ok()
                .filter(|x| !x.trim().is_empty()),
            openai_model: get("OPENAI_MODEL", "gpt-4o-mini"),
            openai_base_url: get("OPENAI_BASE_URL", "https://api.openai.com/v1"),
            allowed_origins: list(
                "AI_ALLOWED_ORIGINS",
                "https://www.dzakysyam.my.id,https://dzakysyam.my.id,http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080",
            ),
            waf_mode,
            waf_ip_allowlist: list("WAF_IP_ALLOWLIST", ""),
            waf_ip_denylist: list("WAF_IP_DENYLIST", ""),
        }
    }

    pub fn active_ai_provider(&self) -> Option<&'static str> {
        match self.ai_provider.as_str() {
            "gemini" => self.gemini_key.as_ref().map(|_| "gemini"),
            "openai" => self.openai_key.as_ref().map(|_| "openai"),
            _ => {
                if self.gemini_key.is_some() {
                    Some("gemini")
                } else if self.openai_key.is_some() {
                    Some("openai")
                } else {
                    None
                }
            }
        }
    }
}
