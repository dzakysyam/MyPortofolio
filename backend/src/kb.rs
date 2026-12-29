//! Curated public Knowledge Base loader, idempotent DB sync, and hybrid retrieval.

use crate::service::digest;
use serde::{Deserialize, Serialize};
use sqlx::{Row, SqlitePool};
use std::{collections::HashSet, path::Path};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KbDoc {
    pub id: String,
    pub category: String,
    pub title: String,
    pub url: String,
    pub updated_at: String,
    pub tags: Vec<String>,
    pub content_id: String,
    pub content_en: String,
    #[serde(default)]
    pub embedding: Option<Vec<f32>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SourceCitation {
    pub id: String,
    pub title: String,
    pub url: String,
    pub category: String,
}

impl KbDoc {
    pub fn text(&self, lang: &str) -> &str {
        if lang == "en" {
            &self.content_en
        } else {
            &self.content_id
        }
    }

    pub fn citation(&self) -> SourceCitation {
        SourceCitation {
            id: self.id.clone(),
            title: self.title.clone(),
            url: self.url.clone(),
            category: self.category.clone(),
        }
    }
}

/// Idempotently ingests `knowledge.json` into SQLite `kb_document` (deduplicated by `id` + `content_hash`).
pub async fn sync_from_file(db: &SqlitePool, path: &Path) -> Result<Vec<KbDoc>, String> {
    let raw = tokio::fs::read_to_string(path)
        .await
        .map_err(|e| format!("failed reading KB {}: {e}", path.display()))?;
    let docs: Vec<KbDoc> =
        serde_json::from_str(&raw).map_err(|e| format!("invalid KB JSON: {e}"))?;

    let mut seen = HashSet::new();
    let mut deduped = Vec::with_capacity(docs.len());
    for doc in docs {
        if !seen.insert(doc.id.clone()) {
            continue;
        }
        let hash = digest(
            format!(
                "{}|{}|{}|{}|{}",
                doc.title, doc.url, doc.updated_at, doc.content_id, doc.content_en
            )
            .as_bytes(),
        );
        let tags_json = serde_json::to_string(&doc.tags).unwrap_or_else(|_| "[]".into());
        let existing_hash: Option<String> =
            sqlx::query_scalar("SELECT content_hash FROM kb_document WHERE id = ?")
                .bind(&doc.id)
                .fetch_optional(db)
                .await
                .map_err(|e| e.to_string())?;

        if existing_hash.as_deref() != Some(hash.as_str()) {
            sqlx::query(
                "INSERT INTO kb_document (id, category, title, url, updated_at, content_hash, tags_json, content_id, content_en)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON CONFLICT(id) DO UPDATE SET
                   category=excluded.category,
                   title=excluded.title,
                   url=excluded.url,
                   updated_at=excluded.updated_at,
                   content_hash=excluded.content_hash,
                   tags_json=excluded.tags_json,
                   content_id=excluded.content_id,
                   content_en=excluded.content_en",
            )
            .bind(&doc.id)
            .bind(&doc.category)
            .bind(&doc.title)
            .bind(&doc.url)
            .bind(&doc.updated_at)
            .bind(&hash)
            .bind(&tags_json)
            .bind(&doc.content_id)
            .bind(&doc.content_en)
            .execute(db)
            .await
            .map_err(|e| e.to_string())?;
        }
        deduped.push(doc);
    }
    Ok(deduped)
}

pub async fn load_all(db: &SqlitePool) -> sqlx::Result<Vec<KbDoc>> {
    let rows = sqlx::query(
        "SELECT id, category, title, url, updated_at, tags_json, content_id, content_en, embedding_json FROM kb_document ORDER BY id",
    )
    .fetch_all(db)
    .await?;

    Ok(rows
        .into_iter()
        .map(|r| KbDoc {
            id: r.get(0),
            category: r.get(1),
            title: r.get(2),
            url: r.get(3),
            updated_at: r.get(4),
            tags: serde_json::from_str(&r.get::<String, _>(5)).unwrap_or_default(),
            content_id: r.get(6),
            content_en: r.get(7),
            embedding: r
                .get::<Option<String>, _>(8)
                .and_then(|s| serde_json::from_str::<Vec<f32>>(&s).ok()),
        })
        .collect())
}

pub fn tokenize(text: &str) -> Vec<String> {
    text.to_ascii_lowercase()
        .split(|c: char| !c.is_ascii_alphanumeric() && c != '+' && c != '#')
        .filter(|w| w.len() >= 2)
        .map(String::from)
        .collect()
}

pub fn cosine(a: &[f32], b: &[f32]) -> f32 {
    if a.len() != b.len() || a.is_empty() {
        return 0.0;
    }
    let mut dot = 0.0f32;
    let mut na = 0.0f32;
    let mut nb = 0.0f32;
    for (&x, &y) in a.iter().zip(b.iter()) {
        dot += x * y;
        na += x * x;
        nb += y * y;
    }
    let denom = na.sqrt() * nb.sqrt();
    if denom == 0.0 { 0.0 } else { dot / denom }
}

/// Hybrid retrieval: combines keyword/tag overlap with cosine semantic similarity when embeddings exist.
pub fn retrieve<'a>(
    docs: &'a [KbDoc],
    query: &str,
    query_embedding: Option<&[f32]>,
    limit: usize,
) -> Vec<(&'a KbDoc, f32)> {
    let q_tokens: HashSet<String> = tokenize(query).into_iter().collect();
    if q_tokens.is_empty() {
        return docs.iter().take(limit).map(|d| (d, 0.1)).collect();
    }

    let q_lower = query.to_ascii_lowercase();
    let mut scored: Vec<(&KbDoc, f32)> = docs
        .iter()
        .filter_map(|doc| {
            let haystack = format!(
                "{} {} {} {}",
                doc.title,
                doc.tags.join(" "),
                doc.content_id,
                doc.content_en
            );
            let d_tokens: HashSet<String> = tokenize(&haystack).into_iter().collect();
            let mut kw_score = 0.0f32;
            for tok in &q_tokens {
                if doc
                    .tags
                    .iter()
                    .any(|t| t == tok || t.contains(tok.as_str()))
                {
                    kw_score += 2.5;
                } else if d_tokens.contains(tok) {
                    kw_score += 1.0;
                }
            }
            if doc.title.to_ascii_lowercase().contains(&q_lower) {
                kw_score += 4.0;
            } else if doc.content_id.to_ascii_lowercase().contains(&q_lower)
                || doc.content_en.to_ascii_lowercase().contains(&q_lower)
            {
                kw_score += 2.5 * q_tokens.len() as f32;
            }
            let kw_norm = kw_score / (q_tokens.len() as f32 * 2.5).max(1.0);

            let sem_score = match (query_embedding, doc.embedding.as_deref()) {
                (Some(qe), Some(de)) => cosine(qe, de).max(0.0),
                _ => 0.0,
            };

            let combined = if query_embedding.is_some() {
                kw_norm * 0.45 + sem_score * 0.55
            } else {
                kw_norm
            };
            if combined > 0.02 {
                Some((doc, combined))
            } else {
                None
            }
        })
        .collect();

    scored.sort_by(|a, b| b.1.total_cmp(&a.1));
    scored.truncate(limit);
    scored
}
