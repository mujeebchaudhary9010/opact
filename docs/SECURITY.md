# OPACT Security Controls

- **Password Hashing**: `scrypt` with random 16-byte salt and constant-time `timingSafeEqual` (`apps/api/src/crypto.ts`).
- **Sessions**: 32-byte random tokens stored as SHA-256 digests in `sessions`, delivered via `HttpOnly; SameSite=Lax` cookie (`Secure` in production).
- **CSRF Defense**: State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) require `x-opact-client: web` header plus strict CORS origin matching (`PUBLIC_WEB_ORIGIN`).
- **Secret Protection**: BYOK API keys and OAuth tokens are encrypted with AES-256-GCM (`ENCRYPTION_KEY`, 32-byte hex; auto-generated locally to `data/encryption.key`, mandatory env var in production). Only `key_last4` is ever returned to the client.
- **Authorization & RLS**: Every API query filters by authenticated `user_id`; Supabase migration (`0001_initial.sql`) includes Row Level Security policies.
- **Input Validation & Rate Limiting**: All payloads validated by `@opact/shared` Zod schemas; auth and AI endpoints protected by token-bucket rate limiting.
- **File Uploads**: Mime allowlist + 8 MB size cap + sanitized filenames + authenticated owner-only file download.
