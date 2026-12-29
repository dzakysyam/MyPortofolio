-- Syam AI knowledge base metadata + WAF security audit log
CREATE TABLE IF NOT EXISTS kb_document (
    id           TEXT PRIMARY KEY,
    category     TEXT NOT NULL,
    title        TEXT NOT NULL,
    url          TEXT NOT NULL,
    updated_at   TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    tags_json    TEXT NOT NULL DEFAULT '[]',
    content_id   TEXT NOT NULL,
    content_en   TEXT NOT NULL,
    embedding_json TEXT
);

CREATE INDEX IF NOT EXISTS idx_kb_document_category ON kb_document(category);

CREATE TABLE IF NOT EXISTS waf_event (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    ip_hash    TEXT NOT NULL,
    rule       TEXT NOT NULL,
    severity   TEXT NOT NULL,
    method     TEXT NOT NULL,
    path       TEXT NOT NULL,
    detail     TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_waf_event_created ON waf_event(created_at);
