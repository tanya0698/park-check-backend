-- Migration 006: Push tokens — Expo push tokens registered per driver device

CREATE TABLE IF NOT EXISTS push_tokens (
  id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  driver_id         INTEGER      NOT NULL REFERENCES drivers(id),
  expo_push_token   VARCHAR(255) NOT NULL,
  device_info       VARCHAR(255),
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT uq_push_tokens_token UNIQUE (expo_push_token)
);
CREATE INDEX IF NOT EXISTS ix_push_tokens_driver ON push_tokens(driver_id);
