-- Skema portofolio Syam
-- Kolom berakhiran _id dan _en menyimpan teks dua bahasa
-- Kolom *_json menyimpan array string dalam format JSON

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS profile (
    id           INTEGER PRIMARY KEY CHECK (id = 1),
    full_name    TEXT NOT NULL,
    short_name   TEXT NOT NULL,
    roles_json   TEXT NOT NULL,
    headline_id  TEXT NOT NULL,
    headline_en  TEXT NOT NULL,
    summary_id   TEXT NOT NULL,
    summary_en   TEXT NOT NULL,
    location     TEXT NOT NULL,
    email        TEXT NOT NULL,
    phone        TEXT NOT NULL,
    photo        TEXT NOT NULL,
    photo_alt    TEXT NOT NULL,
    cv_url       TEXT
);

CREATE TABLE IF NOT EXISTS profile_link (
    id         INTEGER PRIMARY KEY,
    label      TEXT NOT NULL,
    url        TEXT NOT NULL,
    kind       TEXT NOT NULL CHECK (kind IN ('email', 'phone', 'linkedin', 'github', 'other')),
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS profile_stat (
    id         INTEGER PRIMARY KEY,
    value      TEXT NOT NULL,
    label_id   TEXT NOT NULL,
    label_en   TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS focus_area (
    id         INTEGER PRIMARY KEY,
    code       TEXT NOT NULL UNIQUE,
    title_id   TEXT NOT NULL,
    title_en   TEXT NOT NULL,
    body_id    TEXT NOT NULL,
    body_en    TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS experience (
    id          INTEGER PRIMARY KEY,
    slug        TEXT NOT NULL UNIQUE,
    org         TEXT NOT NULL,
    role_id     TEXT NOT NULL,
    role_en     TEXT NOT NULL,
    kind        TEXT NOT NULL CHECK (kind IN ('internship', 'work', 'program', 'teaching')),
    start_date  TEXT NOT NULL,            -- YYYY-MM
    end_date    TEXT,                     -- NULL berarti masih berjalan
    summary_id  TEXT NOT NULL,
    summary_en  TEXT NOT NULL,
    points_id_json TEXT NOT NULL DEFAULT '[]',
    points_en_json TEXT NOT NULL DEFAULT '[]',
    tags_json   TEXT NOT NULL DEFAULT '[]',
    logo        TEXT,
    sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS project (
    id           INTEGER PRIMARY KEY,
    slug         TEXT NOT NULL UNIQUE,
    title        TEXT NOT NULL,
    subtitle_id  TEXT NOT NULL,
    subtitle_en  TEXT NOT NULL,
    year         TEXT NOT NULL,
    role_id      TEXT NOT NULL,
    role_en      TEXT NOT NULL,
    summary_id   TEXT NOT NULL,
    summary_en   TEXT NOT NULL,
    points_id_json TEXT NOT NULL DEFAULT '[]',
    points_en_json TEXT NOT NULL DEFAULT '[]',
    stack_json   TEXT NOT NULL DEFAULT '[]',
    image        TEXT,
    image_alt    TEXT,
    accent       TEXT NOT NULL DEFAULT '#d7261e',
    featured     INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
    sort_order   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS achievement (
    id         INTEGER PRIMARY KEY,
    title_id   TEXT NOT NULL,
    title_en   TEXT NOT NULL,
    issuer     TEXT NOT NULL,
    year       TEXT NOT NULL,
    detail_id  TEXT NOT NULL,
    detail_en  TEXT NOT NULL,
    highlight  INTEGER NOT NULL DEFAULT 0 CHECK (highlight IN (0, 1)),
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS skill_group (
    id         INTEGER PRIMARY KEY,
    code       TEXT NOT NULL UNIQUE,
    name_id    TEXT NOT NULL,
    name_en    TEXT NOT NULL,
    items_json TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS organization (
    id         INTEGER PRIMARY KEY,
    org        TEXT NOT NULL,
    role_id    TEXT NOT NULL,
    role_en    TEXT NOT NULL,
    year       TEXT NOT NULL,
    summary_id TEXT NOT NULL,
    summary_en TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS gallery_item (
    id         INTEGER PRIMARY KEY,
    slug       TEXT NOT NULL UNIQUE,
    src        TEXT NOT NULL,
    thumb      TEXT NOT NULL,
    width      INTEGER NOT NULL CHECK (width > 0),
    height     INTEGER NOT NULL CHECK (height > 0),
    category   TEXT NOT NULL CHECK (category IN ('competition', 'internship', 'program', 'project', 'teaching', 'volunteer')),
    year       TEXT NOT NULL,
    caption_id TEXT NOT NULL,
    caption_en TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS contact_message (
    id         INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    company    TEXT,
    message    TEXT NOT NULL,
    lang       TEXT NOT NULL DEFAULT 'id',
    ip_hash    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    status     TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'dibaca', 'dibalas', 'spam'))
);

CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_message (created_at);
CREATE INDEX IF NOT EXISTS idx_gallery_sort ON gallery_item (sort_order);
