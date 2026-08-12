-- Migration 007: Seed demo arrears data for the diploma demo script.
-- The demo driver account itself is seeded separately in migrate.js (needs bcrypt hashing).
-- These are legacy/pre-existing debts on plates nobody has registered yet in the app —
-- exactly the "hidden arrears" scenario the proposal describes.
--
-- No unique constraint exists on arrears.plate_number (a plate can carry
-- multiple debts), so this uses an INSERT...SELECT...WHERE NOT EXISTS guard
-- instead of ON CONFLICT, to stay idempotent like the original.

INSERT INTO arrears (plate_number, amount, reason, is_paid)
SELECT 'ABC1234', 15.00, 'Overstay fine — 4th Street, 2026-06-12', false
WHERE NOT EXISTS (SELECT 1 FROM arrears WHERE plate_number = 'ABC1234');

INSERT INTO arrears (plate_number, amount, reason, is_paid)
SELECT 'DEF5678', 25.50, 'Unpaid parking session — Samora Machel Ave, 2026-07-01', false
WHERE NOT EXISTS (SELECT 1 FROM arrears WHERE plate_number = 'DEF5678');

INSERT INTO arrears (plate_number, amount, reason, is_paid)
SELECT 'DEMO123', 10.00, 'Demo arrears for presentation', false
WHERE NOT EXISTS (SELECT 1 FROM arrears WHERE plate_number = 'DEMO123');
