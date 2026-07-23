# Auth Schema Migration Path

This project now hashes passwords in application storage. To normalize DB schema naming and avoid legacy plain-text semantics, migrate from `password` to `password_hash`.

## Recommended migration steps

1. Add a new nullable column `password_hash`.
2. Backfill existing users:
   - If value already looks hashed (bcrypt starts with `$2`), copy as-is.
   - Otherwise hash in an offline migration script.
3. Deploy app code that reads `password_hash` first, with fallback to `password` only during transition.
4. Remove fallback reads once all rows are migrated.
5. Drop legacy `password` column and enforce `NOT NULL` on `password_hash`.

## Rollout strategy

- Phase 1: DB migration + backward-compatible app read path.
- Phase 2: Backfill completion verification.
- Phase 3: Drop legacy column.

## Validation checklist

- Registration stores only hashed credentials.
- Login rejects wrong passwords and accepts correct passwords.
- Logs never include password-like fields.
