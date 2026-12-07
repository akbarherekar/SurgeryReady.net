# COACH_CONSOLE.md — Preop Coach Console (coach.surgeryready.net)

**Status:** v1 built (pseudonymous pilot)
**App:** standalone Vite app in `coach/` — deployed as a **second Vercel project**, separate from the patient site.
**Backend:** same Supabase project as the patient app; schema in `docs/SUPABASE_COACH_SETUP.sql`.

---

## What it is

An EMR-style console for preop coaches:

- **Individual logins** (Supabase Auth email+password; provisioned by admin, no self-signup)
- **Scoped worklists** — a coach sees only patients assigned to them directly or to a team they belong to (e.g., "ASC Type 1", "MCG"); admins see all. Enforced by Postgres RLS, not client code.
- **Journey tracking** — an absolute `surgery_date` on the coach record drives a journey stage (Foundation → Building → Optimization → Taper → Medication holds → Final prep → Surgery day → Post-op) and re-anchors the patient timeline.
- **Plan bridge** — a patient's deidentified saved plan (`anon_plans`) links to the coach record by access-code hash. Coaches enter the code once; only its SHA-256 hash is stored, and plan reads go through an access-checked, audited RPC.
- **Billing documentation** — structured encounters (date of service, contact type, minutes, CPT picker, templated note), draft → **sign & lock** (immutable, server-timestamped), corrections as addenda, CSV export of signed encounters.
- **Guidelines reference** — searchable clinical guidelines (content in `coach/src/data/guidelines.js`, UI separate, per `docs/GUIDELINES_PAGE.md`).
- **Audit log** — append-only `audit_log` written by DB triggers and definer RPCs (patient create/update/view, code link, plan view, encounter create/sign, exports). Clients have zero access to it.

**The patient app is unchanged.** Nothing in `src/` or `surgeryready-website/` was touched; the four anon RPCs keep working as before.

## Pseudonymous pilot rules

- Patient records hold **initials/short label + surgery type + surgery date only**. No names, DOB, MRN, phone, or insurance.
- The console shows a persistent banner reminding coaches of this.
- **Identity flip (later):** after the Supabase HIPAA add-on + BAA are in place, run `docs/SUPABASE_IDENTITY_MIGRATION.sql`, set `VITE_IDENTITY_MODE=full` on the coach Vercel project, redeploy. Identity fields (name/DOB/MRN/phone) then appear — no code changes. That file also contains recommended read-audit hardening to apply at flip time.

---

## Setup runbook (one-time, manual)

### Supabase

1. **SQL Editor → run `docs/SUPABASE_COACH_SETUP.sql`.** It is additive and idempotent.
   ⚠ **Never re-run `docs/SUPABASE_SETUP.sql` on production** — its teardown section drops `anon_plans` and all saved patient plans.
2. **Authentication → Sign In / Up → Email:** enable the provider, and turn **off** "Allow new users to sign up". Do not add any auth triggers.
3. **Authentication → URL Configuration:** add `https://coach.surgeryready.net` **and** `https://coach.surgeryready.net/**` to Redirect URLs (the wildcard entry is what lets password-reset emails land on `/reset-password`). Site URL can stay `surgeryready.net`.

### Provision coaches (repeat per coach)

1. **Authentication → Users → Add user** (email + password, check "Auto Confirm User").
2. Run the provisioning SQL at the bottom of `SUPABASE_COACH_SETUP.sql` (creates the `coaches` row, teams, team membership). Set your own account to `role = 'admin'` — the future admin.surgeryready.net builds on this role.
3. To revoke access: `update public.coaches set active = false where email = '…';` (never delete a coach row — encounters reference it).
4. **Forgotten passwords:** coaches use **Forgot password?** on the sign-in page — Supabase emails a one-time link to `/reset-password`, where they set a new password (link expires in about an hour; Supabase's built-in mailer is rate-limited to a few emails per hour). An admin can also send the same recovery email from Authentication → Users → (user) → "Send password recovery".

### Vercel

1. **Add New Project → import the same GitHub repo** (`akbarherekar/SurgeryReady.net`).
2. **Root Directory: `coach`** (leave "Include source files outside of the Root Directory" off). Framework preset: Vite.
3. **Environment variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (same values as the main project). Leave `VITE_IDENTITY_MODE` unset for the pilot.
4. **Domains:** add `coach.surgeryready.net`; create the CNAME Vercel shows at your DNS provider.
5. Optional, recommended — Ignored Build Step so each project only rebuilds for its own paths:
   - Main project: `git diff --quiet HEAD^ HEAD -- . ':!coach'`
   - Coach project: `git diff --quiet HEAD^ HEAD -- coach/`

---

## Local development

```
cd coach && npm install
cp .env.example .env   # fill with the same Supabase values as the root .env
npm run dev            # http://localhost:5176
```

Or use the "SurgeryReady Coach" entry in `.claude/launch.json` (port 5176; the patient app runs on 5175, the website preview on 5174).

For a test environment, use the commented **seed block** at the bottom of `SUPABASE_COACH_SETUP.sql` (two teams + three patients, one of them on a team the test coach is NOT in, to verify scoping).

---

## Operational notes

- **Signed encounters are immutable** — enforced by RLS *and* a DB trigger; deletes are blocked entirely. Corrections are addenda (new note referencing the signed one). The signature timestamp is the server clock.
- **Drafts** are visible to anyone who can see the patient but editable only by their author. Only signed encounters appear in the billing export.
- **CPT list and note templates** are plain data files coaches' workflows can evolve around: `coach/src/data/billing.js`, `coach/src/data/noteTemplates.js`. The CPT list is a starter, not billing advice — review it with the billing team.
- **Plan links can go stale**: patients can delete their saved plan or re-save under a new code (`anon_plans` rows are overwritten in place, no history). The plan tab then shows "Plan not available" with re-link/unlink options. Encounters never snapshot plan content — if a note must reference plan items, paste them into the note body.
- **Progress keys are fragile by design** (`domain::title` strings). The console only displays progress and tolerates orphaned keys; it never writes progress.
- **Patients are archived, never deleted** (`archived` flag). Deactivate coaches, never delete them.
- **Audit log** (admin, via SQL editor):
  ```sql
  select at, coach_id, action, patient_id, encounter_id, detail
  from public.audit_log order by at desc limit 200;
  ```
- **Code copies**: `coach/src/shared/` holds copies of the SR tokens, progress helpers, access-code helpers, and timeline generator, each with a header naming its source in the patient app. When those change in `src/`, update the copies.

## Security model (summary)

- All new tables have RLS enabled; grants are to `authenticated` only — the public anon key gets nothing.
- RLS policies only call `security definer` helper functions (`is_active_coach`, `is_admin`, `my_team_ids`, `can_access_patient`) — never subqueries on protected tables (recursion trap).
- `anon_plans` stays locked down; the only coach-side path into it is the `coach_load_plan` RPC (access-checked + audited). `code_hash` on a patient can only change through the link/unlink RPCs (trigger-guarded).
- `audit_log` has no grants and no policies; only triggers and definer RPCs write it.
