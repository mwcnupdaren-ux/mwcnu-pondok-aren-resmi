# PHASE 2E - PREPARATION REPORT

- Mappings used: 13 (12 backfill + 1 preserve).
- UUIDs to update: 12 (missing/null `data.slug`).
- UUID preserved: `d13af14b-52e7-44fd-a503-514adb1b5ca6`.
- Expected UPDATE rows: 12.
- Target table verified: `public.content_items` (`id uuid`, `type text`, `data jsonb`, `published boolean`) from `supabase/schema.sql`; slug lives at `data->>'slug'`, matching `api/sitemap.js` and `js/app.js`.
- Precondition: all 13 targets exist, `type = 'berita'`, `published = true`, 12 targets have no `slug` key, no case-insensitive collision inside the mapping or with other rows.
- Postcheck: all 13 mappings match, slugs match `^[a-z0-9]+(-[a-z0-9]+)*$` and length <= 100, no duplicate slug among published/unpublished `berita`.
- Backup: wajib sebelum eksekusi (`scripts/backup-db.cjs` atau backup dashboard Supabase).
- Execution: run `01-PRECHECK.sql`, review, run `02-BACKFILL.sql` (manual `COMMIT`) or `05-PRODUCTION-EXECUTE.sql` setelah izin eksplisit, lalu `03-POSTCHECK.sql`.
- Rollback: `04-ROLLBACK.sql` restores 12 slugs to absent key; preserves existing slug.
- SHA-256 approved mapping: `9F9845B338743D80D66FD2643D3A5EA07E9C620A3474587C59BFF69F5BED8574`
- No database changes executed in this preparation.
- Status: PHASE 2E COMPLETE - PREPARATION ONLY - WAITING FOR EXECUTION APPROVAL
