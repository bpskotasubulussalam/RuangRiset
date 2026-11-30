-- Pembatasan percobaan login/registrasi
CREATE TABLE rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
);
CREATE INDEX idx_rate_limits_expires ON rate_limits(expires_at);

-- Kolom akun yang ada di aplikasi lama tetapi belum ada di skema awal
ALTER TABLE users ADD COLUMN learning_consent_at INTEGER;
ALTER TABLE users ADD COLUMN learning_consent_policy_version TEXT;
ALTER TABLE users ADD COLUMN learning_revoked_at INTEGER;
ALTER TABLE users ADD COLUMN status_updated_at INTEGER;
ALTER TABLE users ADD COLUMN status_updated_by TEXT;
