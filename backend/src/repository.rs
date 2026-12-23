use crate::{config::Config, domain::TABLES};
use serde_json::{Value, json};
use sqlx::{
    Row, SqlitePool,
    sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions},
};
use std::str::FromStr;

pub async fn init(c: &Config, reseed: bool) -> Result<SqlitePool, Box<dyn std::error::Error>> {
    let opts = SqliteConnectOptions::from_str(&c.db)?
        .create_if_missing(true)
        .foreign_keys(true)
        .journal_mode(SqliteJournalMode::Wal);
    let db = SqlitePoolOptions::new()
        .max_connections(if c.db.contains(":memory:") { 1 } else { 5 })
        .connect_with(opts)
        .await?;
    sqlx::migrate!("../database/migrations").run(&db).await?;
    if reseed
        || sqlx::query_scalar::<_, i64>("SELECT count(*) FROM profile")
            .fetch_one(&db)
            .await?
            == 0
    {
        sqlx::raw_sql(&tokio::fs::read_to_string(&c.seed).await?)
            .execute(&db)
            .await?;
    }
    Ok(db)
}
// Only call this with a table from TABLES. SQLite supplies the trusted column names.
pub async fn columns(db: &SqlitePool, t: &str) -> sqlx::Result<Vec<String>> {
    sqlx::query_scalar("SELECT name FROM pragma_table_info(?) ORDER BY cid")
        .bind(t)
        .fetch_all(db)
        .await
}
pub async fn rows(db: &SqlitePool, t: &str, public: bool) -> sqlx::Result<Vec<Value>> {
    let fields = columns(db, t)
        .await?
        .into_iter()
        .map(|f| format!("'{f}', \"{f}\""))
        .collect::<Vec<_>>()
        .join(",");
    let visible = if public && t != "profile" {
        " WHERE published=1"
    } else {
        ""
    };
    let order = if t == "profile" {
        "id"
    } else {
        "sort_order,id"
    };
    let q = format!("SELECT json_object({fields}) AS item FROM {t}{visible} ORDER BY {order}");
    sqlx::query(&q)
        .fetch_all(db)
        .await?
        .iter()
        .map(|r| serde_json::from_str(r.get("item")).map_err(|e| sqlx::Error::Decode(Box::new(e))))
        .collect()
}
fn translate(v: Value, lang: &str) -> Value {
    let mut out = json!({});
    for (k, val) in v.as_object().unwrap() {
        if matches!(&**k, "id" | "published" | "sort_order") {
            continue;
        }
        let base = k.strip_suffix("_json").unwrap_or(k);
        let key = if let Some((stem, locale @ ("id" | "en"))) = base.rsplit_once('_') {
            if locale != lang {
                continue;
            }
            stem
        } else {
            base
        };
        let field = match key {
            "start_date" => "start",
            "end_date" => "end",
            "full_name" => "fullName",
            "short_name" => "shortName",
            "photo_alt" => "photoAlt",
            "cv_url" => "cvUrl",
            "image_alt" => "imageAlt",
            _ => key,
        };
        out[field] = if k.ends_with("_json") {
            serde_json::from_str(val.as_str().unwrap_or("[]")).unwrap_or(json!([]))
        } else if matches!(key, "featured" | "highlight") {
            json!(val == 1)
        } else {
            val.clone()
        };
    }
    out
}
pub async fn portfolio(db: &SqlitePool, lang: &str) -> sqlx::Result<Value> {
    let mut data = json!({"lang":lang});
    for (t, key) in TABLES {
        let items = rows(db, t, true)
            .await?
            .into_iter()
            .map(|v| translate(v, lang))
            .collect::<Vec<_>>();
        match key {
            "profile" => data[key] = items.into_iter().next().unwrap_or_default(),
            "links" | "stats" => data["profile"][key] = json!(items),
            _ => data[key] = json!(items),
        }
    }
    Ok(data)
}
