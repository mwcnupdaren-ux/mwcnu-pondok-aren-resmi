# PHASE 2E - BACKFILL PREPARATION

Preparation only. No database writes executed.

## Files
1. `01-PRECHECK.sql` - read-only fail-closed precheck (13 target rows, 12 backfill + 1 preserve, collision check).
2. `02-BACKFILL.sql` - dry-run transaction (manual `COMMIT` required; default `ROLLBACK`).
3. `03-POSTCHECK.sql` - exact verification after commit.
4. `04-ROLLBACK.sql` - revert 12 slugs to absent key (manual `COMMIT` required; default `ROLLBACK`).
5. `05-APPROVED-MAPPING.json` - approved UUID-to-slug mapping (SHA-256 below).
6. `05-PRODUCTION-EXECUTE.sql` - production execution transaction (ends with `COMMIT`; run only after approval and precheck).
7. `PHASE-2E-PREPARATION-REPORT.md` - preparation summary.

## Target schema
Verified against `supabase/schema.sql`: table `public.content_items` with
columns `id uuid`, `type text`, `data jsonb`, `published boolean`. Slugs are
stored in `data->>'slug'` (JSONB key `slug`), matching `api/sitemap.js`
(`data->>'slug'`) and the frontend news link logic.

## Execution order (after explicit production approval)
1. Run `01-PRECHECK.sql`; abort on any error.
2. Take/verify a fresh backup (`scripts/backup-db.cjs` or Supabase dashboard backup).
3. Run `02-BACKFILL.sql` in a controlled session, review the updated row count (12) and integrity check, then commit/apply via the approved procedure. `05-PRODUCTION-EXECUTE.sql` is the commit-ready equivalent (run only with explicit authorization).
4. Run `03-POSTCHECK.sql`; expect all 13 mappings valid, format/length valid, no case-insensitive duplicate slug.
5. Rollback path: `04-ROLLBACK.sql` reverts the 12 backfilled slugs and preserves the existing slug on `d13af14b-52e7-44fd-a503-514adb1b5ca6`.

## Mapping integrity
SHA-256 of the approved UUID-to-slug mapping (12 backfill + 1 preserve):
`9F9845B338743D80D66FD2643D3A5EA07E9C620A3474587C59BFF69F5BED8574`

## Status
PHASE 2E COMPLETE - PREPARATION ONLY - WAITING FOR EXECUTION APPROVAL
