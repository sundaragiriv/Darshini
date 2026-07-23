-- Transition migration path from users.password to users.password_hash
-- NOTE: This migration is intentionally additive-first and safe for phased rollout.

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;

-- If older rows already contain bcrypt values in password, copy directly.
UPDATE users
SET password_hash = password
WHERE password_hash IS NULL
  AND password LIKE '$2%';

-- After a full backfill with hashed values, enforce NOT NULL and drop legacy column:
-- ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;
-- ALTER TABLE users DROP COLUMN password;
