-- Migration 008: Password reset codes — short-lived 6-digit codes emailed to
-- the driver, since a mobile app can't easily follow a clickable reset link
-- the way a web app can.

CREATE TABLE IF NOT EXISTS password_reset_codes (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  driver_id   INTEGER      NOT NULL REFERENCES drivers(id),
  code_hash   VARCHAR(255) NOT NULL,
  expires_at  TIMESTAMPTZ  NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_password_reset_codes_driver ON password_reset_codes(driver_id);
