# Blockers & External Dependencies

No blocking code issues. External optional integrations require owner-supplied credentials in `.env` to activate live third-party delivery:
1. `RESEND_API_KEY` + `EMAIL_FROM` for production verification/reset email delivery (dev mode returns one-time verification/reset links in response).
2. `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` + `GOOGLE_REDIRECT_URI` for live Gmail OAuth mailbox sync/sending (local drafts and logged messages work independently).
3. `ADZUNA_APP_ID` + `ADZUNA_APP_KEY` for live Adzuna job feed ingestion (sample catalog + user-submitted listings work independently).
4. `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` for remote Supabase Storage (local `data/uploads` disk storage works independently).
5. User BYOK API keys (`Gemini`, `Groq`, or `OpenRouter`) for live AI Assistant completions.
