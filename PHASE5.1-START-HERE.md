# Calon Phase 5.1a — Foundation preview

**Read this first. This is a development build, not a release for real businesses.** It adds the first working implementation of the agreed foundation: Supabase sign-in, database-backed workspaces, admin-controlled module order, membership grants/revocation and workspace suspension. The existing Phase 4 demo is preserved in a mutually exclusive mode. The new pilot UI is a shell, not a port of all existing intelligence screens. No dummy data is seeded. No paid APIs are needed.

## 1. Apply to the development branch

On your Mac, open Terminal. If you have already cloned your repository, `cd` into it. Otherwise, use GitHub's green Code button to copy the HTTPS URL and run `git clone YOUR_REPOSITORY_URL`, then `cd` into the cloned folder. Do not type placeholder URLs literally. Run:

```sh
git status
git fetch origin
git switch phase5-development
# If the branch exists only on remote, use: git switch --track origin/phase5-development
# If it does not exist: git switch -c phase5-development origin/main
git status
```

The working tree must be clean. Download `Calon_Phase5.1.patch` and place it in Downloads. Then run:

```sh
git apply --check ~/Downloads/Calon_Phase5.1.patch
git apply ~/Downloads/Calon_Phase5.1.patch
```

If the check fails, STOP: your GitHub version may differ from the Phase 4 archive. Send the error (not credentials). Do not use `--reject`, force push, or overwrite the repository with the full ZIP. The full ZIP is a reference/standalone development copy if the patch cannot be used.

## 2. Supabase: development project only

1. Open https://supabase.com/dashboard and select `calon-development`.
2. SQL Editor → New query. Open `supabase/migrations/001_pilot_foundation.sql` in a text editor, copy the entire file and Run once. It creates three tables, permissions and RLS policies. Do not run in a project containing real customer data. No service-role key is needed.
3. Authentication → Providers / Sign-in settings: enable email/password, disable public sign-ups. Keep email confirmation enabled. Under Authentication → Users, create three synthetic users (founder and two test owners) using strong unique passwords and confirmed email addresses under your control. For this preview, create users manually; self-service invites, password resets, and admin MFA are release blockers, not provided here.
4. Copy your founder user's UUID (not email). In SQL Editor, replace the placeholder in the following statement with that exact UUID and run it once:

```sql
insert into public.calon_admins (user_id)
values ('REPLACE_WITH_FOUNDER_UUID'::uuid);
```

Do not put either test owner in calon_admins. Do not share passwords or keys with ChatGPT. Use synthetic data only.

## 3. Vercel preview variables

Supabase Project Settings → API Keys: copy the **publishable** key (or legacy anon key) and the Project URL. Do not use secret/service-role keys. In Vercel Project → Settings → Environment Variables, add the following for **Preview only**, preferably restricted to `phase5-development` if your UI offers branch targeting:

| Name | Value |
| --- | --- |
| CALON_PILOT_MODE | 1 |
| SUPABASE_URL | https://YOUR_PROJECT_REF.supabase.co |
| SUPABASE_PUBLISHABLE_KEY | your publishable key |

No change to Production variables, GoDaddy DNS, or the production branch. Existing demo environment variables remain untouched. The pilot mode redirects legacy routes to /pilot and disables old demo login endpoints; it is not a setting to toggle on live production yet. The root layout retains its existing fonts and asset handling. In local testing set these in `.env.local` (never commit it), then run `npm run dev` and open http://localhost:43123/pilot.

## 4. Build and preview

```sh
npm ci
npm run typecheck
npm test
npm run lint
npm run build
```

If any fail, stop and send the relevant output (redact secrets). Old lint issues may exist; do not silently bypass them. If all pass:

```sh
git add .
git add -f .env.example # template only, never .env.local
git commit -m "Phase 5.1a pilot foundation preview"
git push -u origin phase5-development
```

Use the resulting Vercel **Preview** URL (not app.calonintelligence.com). If no preview appears, check Git integration or create a preview deployment from the branch. If Deployment Protection blocks your test accounts, test locally or configure authorised preview access; don't expose secrets. Redeploy the preview after changing environment variables. Review logs if a login POST reports Invalid origin; do not disable CSRF checking. Validate the public preview URL and reverse proxy origin configuration first.

## 5. Test founder workflow

Open `<preview-url>/pilot/login`. Sign in as founder. Open Founder console. Create `Test Grocery` and `Test Restaurant`; assign each its own test owner UUID from Supabase Authentication → Users. Select module order using up/down buttons, remove or add modules, save, and preview. Sales is off by default; selecting sales as a widget without consent will remove it on save. Set consent on one synthetic workspace and add sales; the other must not see sales. No sales records or live metrics are created. Reopening the same workspace should show the saved configuration.

## 6. Mandatory security acceptance checks

Use separate private browser sessions or sign out between accounts. Never use real pilot records for testing.

| Test | Expected |
| --- | --- |
| Unauthenticated /pilot and /pilot/admin | Sign-in redirect |
| Unauthenticated direct REST using anon key | No table read/write permission |
| Owner A sign-in | Only Test Grocery, no admin link |
| Owner B sign-in | Only Test Restaurant |
| Owner A opens `/pilot?business=<B_UUID>` | Workspace unavailable, no B data |
| Owner A opens `/pilot/admin` | Redirect, no console |
| Owner A sends direct mutation to /api/pilot/update or Supabase REST | Forbidden/no row changed |
| Owner A attempts to insert membership/admin role via REST | Denied |
| Founder reorders modules, signs out then signs back in | Configuration persists |
| Founder revokes Owner A membership | A no longer sees workspace on refresh |
| Founder suspends B | B no longer sees workspace on refresh |
| Pilot preview `/login`, `/api/login` | No legacy demo sign-in |
| Current production URL | Existing deployment unchanged |
| Cross-origin POST | Rejected |
| Login expiry | Requires sign-in again (access token limited to 1h; no refresh yet) |

For direct RLS tests, use the included `supabase/tests/rls_preview.sql` in SQL Editor after replacing the three UUID placeholders. It creates synthetic records in a transaction and rolls them back. If any assertion fails, do not onboard. This SQL was prepared but not run in the authoring environment.

## 7. What is not implemented

No pilot intelligence modules, real sales, campaigns, AI, uploads, storage, POS, publishing, creator workflow or reviews are connected yet. Business-level profile fields are basic. Module selection controls display only; future feature APIs must independently enforce feature permissions, especially sales consent. Founder permission is checked at request time and RLS, but MFA, password recovery/invites, rate limiting for custom endpoints, audit history, data export/deletion, private storage, backup/restore and dependency/security review remain necessary before real records. No password or refresh token stored by the app; access tokens are HttpOnly cookies, expire within an hour in the browser, and already-issued tokens may survive logout until server JWT expiration. Supabase auth rate limits apply, but do not replace release testing. Do not expose this preview to customers as production.

## 8. Test report and next gate

Original 11 deterministic engine tests plus 6 new configuration tests passed after fresh TS compilation with the container's global TypeScript/Node types. The original dynamic import in the provenance test was changed to a static import to resolve the Node16 test failure. Full npm installation failed because the environment has no cached package tarball (zod); full Next.js compilation, lint, UI render, Supabase SQL execution, RLS, login and deployment have not been verified. No repository or external accounts were changed. Before any production deployment, validate the actual GitHub branch, dependency security and all tests above.

Once the preview works, send the Vercel deployment status and results of the synthetic tests. The next increment adds full onboarding profile, security hardening and the shared real-data Signal Registry before paid AI or data integrations. Keep production unchanged. No spend required for this increment if the free development project is available.

Rollback: leave production alone; switch back to the previous preview deployment or revert the development commit. The migration is additive; for a disposable development project only, remove test users and reset the project if necessary. Never drop tables containing real data.
