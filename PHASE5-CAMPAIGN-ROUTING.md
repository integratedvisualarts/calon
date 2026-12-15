# Campaign routing and founder email — install after Expanded Pilot Release and its lint fix

No new database migration or npm dependencies. Existing request inbox and RLS from 003 are reused. Complete the previously provided 004 workspace migration if it has not yet succeeded. Apply this patch once, then run `npm run typecheck && npm test && npm run build`. Commit only intended changes to phase-5-development; never commit secrets or deploy main in this step.

## Configuration

Branch-specific Preview server environment variables (also `.env.local` if local testing):
- `RESEND_API_KEY`: sending-only API key, restricted to the verified sending domain.
- `CALON_TEAM_FROM_EMAIL`: verified sender address, e.g. `Calon Team <notifications@your-verified-domain>`.
- `CALON_FOUNDER_EMAIL`: founder's actual receiving email address.

Resend requires account setup and sender/domain verification; add only DNS records shown by provider, not replacements for existing MX/SPF records. Disable open/click tracking if unnecessary. Review email processor terms and pilot privacy notice. No actual email is sent by installing this patch.

## Behaviour and checks

A new or signal-led brief can choose Built with Calon Intelligence, Send to Calon Team (if module enabled), or Coming Soon Collabs. Team submits the written brief with campaign title, channel, tone and colours, without images/attachments, after explicit confirmation. 1,600-character total limit is validated; no silent truncation at submission. AI path retains existing functionality. New brief resets prior unsaved artwork and campaign state; saved records remain. Team request stored before sending plain-text email to fixed server-configured recipient. Email provider acceptance is reported separately; if unavailable or failed, request persists and user is told not to resubmit. Founder acknowledges or completes and contacts pilot directly; turnaround expectation 2–3 working days from confirmed scope and assets. No payment, publication, in-app delivery, email status ledger or automated retries. Basic per-workspace daily guard of five team requests via the API is not atomic and is not a hard financial cap. Provider has its own quotas. Keep founder inbox as source of truth. AI quota settings unchanged.

Verify in test workspace: both entry paths, correct briefs and source links, AI drafts unchanged, team confirmation, owner request history, founder inbox and status change, real email received, provider failure preserves request, separate owner cannot see requests. Do not share pilot access until verified. Actual Next build and provider delivery not tested in build container.
