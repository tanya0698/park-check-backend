-- Migration 002: Vehicles — plates registered by a driver

CREATE TABLE IF NOT EXISTS vehicles (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  driver_id     INTEGER      NOT NULL REFERENCES drivers(id),
  plate_number  VARCHAR(20)  NOT NULL,
  make          VARCHAR(50),
  model         VARCHAR(50),
  color         VARCHAR(30),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT uq_vehicles_plate UNIQUE (plate_number)
);
CREATE INDEX IF NOT EXISTS ix_vehicles_driver ON vehicles(driver_id);
