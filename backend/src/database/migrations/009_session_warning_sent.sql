-- Migration 009: Tracks whether the "10 minutes left" warning push has
-- already been sent for a session, so the lifecycle cron job (running every
-- minute) doesn't re-send it on every pass while the session sits inside the
-- warning window.

ALTER TABLE parking_sessions ADD COLUMN IF NOT EXISTS warning_sent_at TIMESTAMPTZ;
