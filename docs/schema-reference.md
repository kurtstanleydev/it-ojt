# Database Schema, RLS, Storage & Migration Reference

> Load this doc before editing `supabase/migrations/**`, DB queries/services, storage pipelines, or share/auth APIs.

## 1. Tables & Constraints (Supabase PostgreSQL)

Additive migrations only (`supabase/migrations/`); never run `db:wipe` or live `DROP TABLE`.

1. **`profiles`:** `id` (PK->`auth.users`), `full_name`, `avatar_url`, `headline` (`<= 80`), `bio` (`<= 300`), `school_name` (`<= 120`), `program_section` (`<= 80`), `student_id` (`<= 40`), `adviser_name` (`<= 100`), `role` (`'admin' | 'mentor' | 'member'`), `ojt_start_date`, `required_hours` (`> 0`, default `486`), `ui_preferences jsonb`, `created_at`.
   - **Invite Gate:** Never auto-create `profiles` via `auth.users` trigger; insert only via `POST /api/auth/verify-invite` after code check (authed profile-less users -> `/onboarding`).
2. **`workspace_settings`** (`id = 1`): `workspace_name`, `invite_code_hash` (`scrypt`) + `invite_code_ciphertext`/`hint`/`updated_at`/`updated_by` (`invite_code_*` revoked from `authenticated`/`anon`), `timezone` (`'Asia/Manila'`), `default_required_hours`, `default_break_minutes` (`0..480`), `preset_tags text[]`, `organization_name`, `supervisor_name`, `accent_preset` (`cobalt|slate|emerald|amber|violet`), `updated_at`.
3. **`daily_logs`:** `id`, `user_id`, `log_date` (`Asia/Manila`), `time_in`, `time_out`, `break_minutes` (`0..480`), `rendered_hours` (`0..24`), `day_status` (`regular|wfh|holiday|leave|absent|suspended`), `summary`, `unique (user_id, log_date)`.
4. **`weekly_reflections`:** `id`, `user_id`, `iso_week_start`, `key_learnings` (`<= 3000`), `challenges` (`<= 2000`), `next_steps` (`<= 2000`), `unique (user_id, iso_week_start)`; member-read, own-write.
5. **`photos`:** `id`, `user_id`, `r2_key` (unique), `thumb_r2_key` (unique), `captured_at` (UTC `timestamptz`), `log_date` (`Asia/Manila`, joins `daily_logs` on `(user_id, log_date)`—no `daily_log_id` FK), `captured_hour` (`0..23`), `caption`, `tags text[]`, `width`, `height`, `size_bytes` (`<= 5 MB`), `mime_type` (`'image/webp'`), `status` (`'pending'|'approved'|'rejected'`), `reviewed_by`, `reviewed_at`, `rejection_reason`, `created_at`.
6. **`ojt_documents`:** `id`, `user_id`, `storage_key` (unique, `docs/{uid}/%`, immutable trigger), `title` (`<= 120`), `category` (`dtr|certificate|endorsement|moa|evaluation|other`), `file_name`, `size_bytes` (`<= 10 MB`), `mime_type` (`'application/pdf'`), `created_at`; own-or-reviewer SELECT, own-or-admin DELETE RLS.
7. **`share_links`:** `id`, `token_hash` (unique SHA-256 hex of `>= 32`-char token; plaintext once), `created_by`, `label`, `scope_type` (`'intern'|'team'`), `target_user_id`, `date_from`, `date_to`, `expires_at`, `revoked_at`, `created_at`.
8. **Feed & Infra:** `feed_posts`, `feed_post_media`, `feed_reactions`, `feed_comments` (RLS visibility `team|admins|only_me`); admin-only `workspace_audit_logs`; service-role-only `private.rate_limit_buckets` + RPCs `check_rate_limit()`, `clear_rate_limit()`, `get_storage_usage_breakdown(p_photos_bucket, p_docs_bucket)`.

## 2. Indexes, RLS & Hardening
- **Indexes:** `daily_logs(user_id, log_date desc)`, `weekly_reflections(user_id, iso_week_start desc)`, `photos(log_date desc, captured_hour asc)`, `photos(user_id, log_date desc, captured_hour asc)`, `photos gin(tags)`, `ojt_documents(user_id, created_at desc)`, `share_links(created_by|target_user_id)`, `workspace_audit_logs(created_at desc)`.
- **Zero-Recursion RLS:** Unexposed `private.is_workspace_member()` / `private.is_workspace_reviewer()` (`admin` + `mentor`) / `private.is_workspace_admin()` (`SECURITY DEFINER`, `SET search_path = ''`, `(select auth.uid())`). Zero `anon` table grants/policies.
- **`profiles` Hardening & Atomicity:** Column `GRANT UPDATE (full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, ojt_start_date, required_hours, ui_preferences)` + `BEFORE UPDATE` triggers blocking non-`service_role` `role` edits & last-admin demotion; atomic RPCs (`SKIP LOCKED` rate-limit pruning, atomic `ui_preferences` JSONB merge).
- **Ownership & Zero-Downtime:** `daily_logs`/`weekly_reflections` writes require `auth.uid() = user_id`; `photos` (`interns/{uid}/%`) & `ojt_documents` (`docs/{uid}/<uuid>.pdf` strict UUID regex) enforce prefixes + immutable triggers. Fail soft on PostgreSQL `42703`.

## 3. Storage & Direct Media Pipeline
- **Private Buckets (`public = false`):** `ojt-photos` (`5 MB` `image/webp`), `ojt-docs` (`10 MB` `application/pdf`). All reads use short-lived server-signed URLs.
- **Server-Generated Keys:** `interns/{uid}/{YYYY-MM}/{YYYY-MM-DD}/{uuid}[_thumb].webp`, `feed/{uid}/{YYYY-MM}/{uuid}[_thumb].webp`, `avatars/{uid}/{uuid}.webp` (`256×256` WebP; Google `https://` via `resolveAvatarUrl`), `docs/{uid}/{uuid}.pdf`.
- **Direct Upload:** (1) Lazy `exifr` (`reviveValues: false`): honor `OffsetTimeOriginal`, else naive EXIF = **`Asia/Manila` (`+08:00`)**; fallback `?date`->`lastModified`->now; throw `UnsupportedImageFormatError` on undecodable `.heic`/`.heif`. (2) WebP compress (`1920px @ 0.82`, retry >5 MB; `480px @ 0.75` thumb). (3) `createSignedUploadUrl` -> direct upload (concurrency `3`) -> DB commit (cleanup Storage on DB fail).
- **Signed Reads & Lifecycle:** `presignPhotoReadBatch` / `POST /api/media/sign` chunk `createSignedUrls` (`3600s` TTL) by `100` keys w/ 30m LRU & timeouts (`/share/[token]` verifies active SHA-256 `token_hash` + scope/date bounds). Delete DB row before Storage & cache. Admin `/api/workspace/storage/prune-feed` (`30|60|90d`); daily `/api/cron/cleanup-orphans` (`0 3 * * *` UTC, constant-time `CRON_SECRET`, >24h orphans).

## 4. Live Supabase Migration Rollout (`hrlwzbclsheotdkihalj`)
For any new additive SQL under `supabase/migrations/`, automatically apply live via Management API:
- Endpoint: `POST https://api.supabase.com/v1/projects/hrlwzbclsheotdkihalj/database/query`
- Acquire PAT via `request_secret` (`delivery: "file"`), send UTF-8 JSON (`[System.IO.File]::ReadAllText(...)` -> `ConvertTo-Json -Compress` -> `UTF8.GetBytes(...)`).
- Post-apply checks: confirm new columns/constraints, `authenticated` `UPDATE` grants on `profiles` excluding `role`, `tables_without_rls = 0`, and `anon_table_grants = 0`.
