-- Safe additive migration: adds password recovery tables.
-- Defaults mustChangePassword to FALSE so no existing user is disrupted.
-- Run before deploying the recovery feature code.

CREATE TABLE IF NOT EXISTS user_backup_codes (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_hash text NOT NULL,
    used_at timestamp,
    created_at timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS backup_codes_user_idx ON user_backup_codes (user_id);
CREATE INDEX IF NOT EXISTS backup_codes_hash_idx ON user_backup_codes (code_hash);

CREATE TABLE IF NOT EXISTS user_recovery_meta (
    user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    must_change_password boolean DEFAULT false NOT NULL,
    must_change_password_at timestamp,
    -- SHA-256 hash of a one-time admin-issued temp password; NULL after use.
    temp_password_hash text,
    backup_codes_generated_at timestamp,
    updated_at timestamp DEFAULT now() NOT NULL
);
