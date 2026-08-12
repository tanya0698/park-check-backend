-- Migration 005: ANPR scan events — simulated enforcement-vehicle plate scans

CREATE TABLE IF NOT EXISTS anpr_scan_events (
  id                  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  plate_number        VARCHAR(20)      NOT NULL,
  scanned_at          TIMESTAMPTZ      NOT NULL DEFAULT now(),
  latitude             DOUBLE PRECISION,
  longitude            DOUBLE PRECISION,
  matched_session_id   INTEGER REFERENCES parking_sessions(id),
  matched_arrears_id   INTEGER REFERENCES arrears(id),
  simulated             BOOLEAN         NOT NULL DEFAULT true,
  created_at           TIMESTAMPTZ      NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_anpr_plate ON anpr_scan_events(plate_number);
