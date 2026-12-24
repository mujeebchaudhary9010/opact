# Next Actions

1. Supply production secrets in `.env` / Cloudflare Secrets (`DATABASE_URL`, `DATABASE_DRIVER=postgres`, `ENCRYPTION_KEY`, `PUBLIC_WEB_ORIGIN`) when deploying to Cloudflare Pages + Workers + Supabase.
2. Optionally configure `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, `ADZUNA_APP_ID`/`ADZUNA_APP_KEY`, and `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` to activate live third-party email, OAuth mailbox, external job feed, and Supabase Storage adapters.
3. Expand Playwright E2E coverage for live AI streaming once a test BYOK key is supplied in CI.
