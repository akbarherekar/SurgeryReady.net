-- ═══════════════════════════════════════════════════════════════
-- SurgeryReady — Coach Console IDENTITY MIGRATION (prepared, NOT yet run)
--
-- ⚠ DO NOT RUN until the Supabase HIPAA add-on is enabled and a BAA
--   with Supabase is signed. Running this begins storing PHI
--   (patient names, DOB, MRN) server-side.
--
-- This migration is purely ADDITIVE to docs/SUPABASE_COACH_SETUP.sql:
--   * The pilot `patients` table is untouched (labels stay).
--   * Identity lives in its own table so it can be exported or dropped
--     independently (minimum-necessary principle).
--   * After running: set VITE_IDENTITY_MODE=full on the coach Vercel
--     project and redeploy. The console then shows and edits identity
--     fields. No code changes required.
-- ═══════════════════════════════════════════════════════════════

create table if not exists public.patient_identity (
  patient_id uuid primary key references public.patients(id) on delete cascade,
  first_name text,
  last_name  text,
  dob        date,
  mrn        text,
  phone      text,
  insurance  jsonb,   -- { payer, member_id, group_id, notes }
  updated_at timestamptz not null default now()
);

alter table public.patient_identity enable row level security;

drop policy if exists patient_identity_select on public.patient_identity;
create policy patient_identity_select on public.patient_identity
  for select using (public.can_access_patient(patient_id));

drop policy if exists patient_identity_insert on public.patient_identity;
create policy patient_identity_insert on public.patient_identity
  for insert with check (public.can_access_patient(patient_id));

drop policy if exists patient_identity_update on public.patient_identity;
create policy patient_identity_update on public.patient_identity
  for update using (public.can_access_patient(patient_id))
             with check (public.can_access_patient(patient_id));
-- No delete policy: identity is removed by archiving the patient, or by
-- an admin via the SQL editor, never from the console.

drop trigger if exists patient_identity_touch on public.patient_identity;
create trigger patient_identity_touch before update on public.patient_identity
  for each row execute function public.touch_updated_at();

-- Audit identity access the same way patients are audited.
create or replace function public.audit_patient_identity()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into audit_log (coach_id, action, patient_id, detail)
  values (auth.uid(),
          case when tg_op = 'INSERT' then 'identity.create' else 'identity.update' end,
          new.patient_id,
          null);  -- never log identity values themselves
  return new;
end;
$$;

drop trigger if exists audit_patient_identity on public.patient_identity;
create trigger audit_patient_identity after insert or update on public.patient_identity
  for each row execute function public.audit_patient_identity();

revoke all on table public.patient_identity from anon, authenticated, public;
grant select, insert, update on public.patient_identity to authenticated;

-- ═══════════════════════════════════════════════════════════════
-- RECOMMENDED HARDENING AT FLIP TIME (uncomment and run with the above)
--
-- Once real PHI exists, make per-row patient reads DB-audited by removing
-- the direct select path and forcing all single-row reads through the
-- audited get_patient_detail() RPC. The worklist keeps working through
-- v_patient_worklist, which should then be rebuilt as a SECURITY DEFINER
-- function returning only worklist columns (no care_notes), e.g.:
--
-- revoke select on public.patients from authenticated;
-- create or replace function public.coach_worklist()
--   returns setof public.v_patient_worklist
--   language sql stable security definer set search_path = public
--   as $$
--     select * from public.v_patient_worklist v
--     where public.is_admin()
--        or v.assigned_coach_id = auth.uid()
--        or v.team_id in (select public.my_team_ids());
--   $$;
-- revoke execute on function public.coach_worklist() from public, anon;
-- grant execute on function public.coach_worklist() to authenticated;
--
-- (The console's worklist query would then switch from the view to this
-- RPC — a one-line change in coach/src/pages/WorklistPage.jsx.)
-- ═══════════════════════════════════════════════════════════════
