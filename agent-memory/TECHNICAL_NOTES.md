# Technical Notes

- `apps/api/src/db.ts` uses `?` placeholders and translates them to `$1..$n` for Postgres. Ensure `run()` returns `Number((rows as { count?: number }).count ?? rows.length)` under Postgres so `UPDATE`/`DELETE` `changes` checks behave identically to SQLite.
- `apps/api/src/http.ts` enforces `x-opact-client: web` on mutating endpoints. All frontend fetch helpers and API tests must include this header.
- Local dev auto-generates `data/encryption.key` if `ENCRYPTION_KEY` is unset so BYOK key encryption works out-of-the-box without committing secrets.
