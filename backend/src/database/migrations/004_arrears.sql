-- Migration 004: Arrears — outstanding parking debt tied to a plate, not a driver
-- (debt can pre-exist a driver ever registering the plate in the app)

CREATE TABLE IF NOT EXISTS arrears (
  id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  plate_number      VARCHAR(20)    NOT NULL,
  amount            DECIMAL(10,2)  NOT NULL,
  reason            VARCHAR(255),
  is_paid           BOOLEAN        NOT NULL DEFAULT false,
  paid_at           TIMESTAMPTZ,
  source_session_id INTEGER REFERENCES parking_sessions(id),
  created_at        TIMESTAMPTZ    NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_arrears_plate ON arrears(plate_number);
CREATE INDEX IF NOT EXISTS ix_arrears_paid ON arrears(is_paid);
