-- 001_create_tables.sql
-- Creates the three tables the Lifeline Health website needs.
-- A migration is a numbered SQL file. Each file runs once, in order,
-- and the runner records it in the schema_migrations table.

CREATE TABLE IF NOT EXISTS clinics (
  id             SERIAL PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,          -- short id used in URLs, e.g. "lagos"
  name           TEXT NOT NULL,
  city           TEXT NOT NULL,
  address        TEXT NOT NULL,
  phone          TEXT NOT NULL,                 -- fictional numbers only
  email          TEXT NOT NULL,
  hours_weekdays TEXT NOT NULL,
  hours_saturday TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doctors (
  id               SERIAL PRIMARY KEY,
  slug             TEXT NOT NULL UNIQUE,
  full_name        TEXT NOT NULL,
  specialty        TEXT NOT NULL,
  clinic_id        INTEGER NOT NULL REFERENCES clinics (id),
  years_experience INTEGER NOT NULL CHECK (years_experience >= 0),
  languages        TEXT NOT NULL,
  bio              TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS doctors_clinic_idx ON doctors (clinic_id);
CREATE INDEX IF NOT EXISTS doctors_specialty_idx ON doctors (specialty);

CREATE TABLE IF NOT EXISTS appointments (
  id             SERIAL PRIMARY KEY,
  reference      TEXT NOT NULL UNIQUE,          -- e.g. LH-8F3K2Q
  clinic_id      INTEGER NOT NULL REFERENCES clinics (id),
  doctor_id      INTEGER REFERENCES doctors (id),  -- optional: "any available doctor"
  specialty      TEXT NOT NULL,
  patient_name   TEXT NOT NULL,
  patient_email  TEXT NOT NULL,
  patient_phone  TEXT NOT NULL,
  preferred_date DATE NOT NULL,
  preferred_time TEXT NOT NULL CHECK (preferred_time IN ('morning', 'afternoon')),
  reason         TEXT,
  status         TEXT NOT NULL DEFAULT 'requested',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
