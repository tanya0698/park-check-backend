-- Migration 003: Parking sessions — GPS pin + 60-minute countdown window

CREATE TABLE IF NOT EXISTS parking_sessions (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  driver_id     INTEGER          NOT NULL REFERENCES drivers(id),
  vehicle_id    INTEGER          NOT NULL REFERENCES vehicles(id),
  plate_number  VARCHAR(20)      NOT NULL,
  latitude      DOUBLE PRECISION NOT NULL,
  longitude     DOUBLE PRECISION NOT NULL,
  started_at    TIMESTAMPTZ      NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ      NOT NULL,
  status        VARCHAR(10)      NOT NULL DEFAULT 'active',
  ended_at      TIMESTAMPTZ,
  created_at    TIMESTAMPTZ      NOT NULL DEFAULT now(),
  CONSTRAINT ck_sessions_status CHECK (status IN ('active', 'expired', 'ended'))
);
CREATE INDEX IF NOT EXISTS ix_sessions_driver ON parking_sessions(driver_id);
CREATE INDEX IF NOT EXISTS ix_sessions_status ON parking_sessions(status);
