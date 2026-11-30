-- Migration 0001: skema awal Ruang Riset (Cloudflare D1 / SQLite)

CREATE TABLE users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user'
        CHECK(role IN ('admin', 'user')),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK(status IN ('active', 'suspended')),
    session_version INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    last_login_at INTEGER,
    learning_analytics_consent INTEGER NOT NULL DEFAULT 0
);
-- Catatan: kolom email UNIQUE sudah otomatis memiliki index,
-- sehingga idx_users_email tidak diperlukan lagi.

CREATE TABLE community_threads (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    category TEXT NOT NULL,
    author TEXT NOT NULL,
    author_id TEXT,
    created_at INTEGER NOT NULL,
    votes INTEGER NOT NULL DEFAULT 0,
    solved INTEGER NOT NULL DEFAULT 0,
    tags_json TEXT NOT NULL DEFAULT '[]',
    is_demo INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_threads_created
ON community_threads(created_at DESC);

CREATE TABLE community_replies (
    id TEXT PRIMARY KEY,
    thread_id TEXT NOT NULL,
    author TEXT NOT NULL,
    author_id TEXT,
    body TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    is_expert INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY(thread_id) REFERENCES community_threads(id)
);

CREATE INDEX idx_replies_thread
ON community_replies(thread_id, created_at);

CREATE TABLE community_votes (
    thread_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY(thread_id, user_id),
    FOREIGN KEY(thread_id) REFERENCES community_threads(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    mode TEXT NOT NULL,
    speaker TEXT,
    location TEXT,
    start_at INTEGER NOT NULL,
    end_at INTEGER NOT NULL,
    capacity INTEGER,
    registration_url TEXT,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK(status IN ('draft', 'published', 'cancelled')),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    created_by TEXT,
    FOREIGN KEY(created_by) REFERENCES users(id)
);

CREATE INDEX idx_events_status_start
ON events(status, start_at);

CREATE TABLE videos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    creator TEXT,
    category TEXT NOT NULL,
    description TEXT,
    youtube_id TEXT NOT NULL,
    tags_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE modules (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    topic TEXT NOT NULL,
    file TEXT NOT NULL,
    file_size TEXT,
    pages INTEGER,
    level TEXT,
    badge TEXT,
    reading_time TEXT,
    outcomes TEXT,
    sha256 TEXT,
    size_bytes INTEGER
);

CREATE TABLE learning_snapshots (
    user_id TEXT PRIMARY KEY,
    snapshot_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE admin_audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    detail_json TEXT,
    created_at INTEGER NOT NULL
);

CREATE INDEX idx_audit_created
ON admin_audit_logs(created_at DESC);