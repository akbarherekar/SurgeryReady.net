-- ═══════════════════════════════════════════════════════════════
-- SurgeryReady — Coach Console Database Setup (coach.surgeryready.net)
--
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New query).
--
-- PREREQUISITES / WARNINGS
--   * The base patient schema (docs/SUPABASE_SETUP.sql) must already be
--     in place. NEVER re-run that file on production — its teardown
--     section DROPS anon_plans and all saved patient plans.
--   * This file is ADDITIVE and IDEMPOTENT: safe to re-run. It never
--     touches anon_plans or the four anon RPCs.
--   * After running, enable Email sign-in for coaches:
--       Dashboard → Authentication → Sign In / Up → Email → enable,
--       and turn OFF "Allow new users to sign up" (coaches are
--       provisioned by an admin, never self-registered).
--       Do NOT create any auth trigger — the old on_auth_user_created
--       trigger from the retired email-auth schema stays dead.
--
-- ARCHITECTURE
--   * Coaches are Supabase Auth users with a row in public.coaches.
--     role 'admin' is reserved for the future admin console.
--   * PSEUDONYMOUS PILOT: patients hold initials/label + surgery info
--     only — no name, DOB, MRN, or insurance. Full identity lives in a
--     separate prepared migration (docs/SUPABASE_IDENTITY_MIGRATION.sql)
--     to be run only after the Supabase HIPAA add-on / BAA is in place.
--   * A coach sees only patients assigned to them directly or to a team
--     they belong to; admins see all. Enforced by RLS.
--   * RLS policies only ever call SECURITY DEFINER helper functions —
--     never bare subqueries on protected tables (recursion trap).
--   * The bridge to a patient's deidentified plan (anon_plans) is the
--     stored code_hash, readable only through coach_load_plan(), which
--     checks access and audits the read. Coaches never see the code.
--   * audit_log has ZERO grants and zero policies: rows are written
--     only by triggers and definer functions, so write audits cannot
--     be skipped by any client.
--   * Signed encounters are immutable (RLS + trigger); corrections are
--     addenda rows pointing at the signed note.
-- ═══════════════════════════════════════════════════════════════


-- ── 1. ROLE ENUM ──
do $$ begin
  if not exists (select 1 from pg_type t
                 join pg_namespace n on n.oid = t.typnamespace
                 where t.typname = 'coach_role' and n.nspname = 'public') then
    create type public.coach_role as enum ('coach', 'admin');
  end if;
end $$;


-- ── 2. TABLES ──

create table if not exists public.coaches (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null,
  email      text not null unique,
  role       public.coach_role not null default 'coach',
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
comment on table public.coaches is
  'One row per provisioned coach, keyed by the auth user id. Deactivate (active=false) instead of deleting.';

create table if not exists public.teams (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id  uuid not null references public.teams(id) on delete cascade,
  coach_id uuid not null references public.coaches(id) on delete cascade,
  primary key (team_id, coach_id)
);

create table if not exists public.patients (
  id                uuid primary key default gen_random_uuid(),
  label             text not null,  -- PILOT: initials/short label ONLY. No names until identity migration.
  surgery_type      text,
  surgery_date      date,           -- absolute date; drives journey stage in the console
  status            text not null default 'active'
                      check (status in ('active', 'completed', 'cancelled')),
  archived          boolean not null default false,
  team_id           uuid references public.teams(id),
  assigned_coach_id uuid references public.coaches(id) on delete set null,
  code_hash         text check (code_hash is null or code_hash ~ '^[0-9a-f]{64}$'),
  care_notes        text not null default '',  -- non-billing free text (scheduling, preferences)
  created_by        uuid references public.coaches(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
comment on column public.patients.code_hash is
  'SHA-256 hash of the patient''s SR access code; links to anon_plans. Changed only via link_patient_code/unlink_patient_code.';

create index if not exists patients_team_idx         on public.patients (team_id);
create index if not exists patients_coach_idx        on public.patients (assigned_coach_id);
create index if not exists patients_surgery_date_idx on public.patients (surgery_date);

create table if not exists public.encounters (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references public.patients(id) on delete cascade,
  coach_id        uuid not null references public.coaches(id),  -- restrict: billing records must keep their author
  date_of_service date not null,
  contact_type    text not null check (contact_type in ('phone', 'video', 'in_person')),
  minutes         integer not null check (minutes between 1 and 480),
  cpt_code        text,
  note_body       text not null default '',
  status          text not null default 'draft' check (status in ('draft', 'signed')),
  signed_at       timestamptz,
  addendum_to     uuid references public.encounters(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists encounters_patient_idx on public.encounters (patient_id);
create index if not exists encounters_coach_status_idx on public.encounters (coach_id, status);

create table if not exists public.audit_log (
  id           bigint generated always as identity primary key,
  at           timestamptz not null default now(),
  coach_id     uuid,
  action       text not null,
  -- actions: patient.create | patient.update | patient.view | patient.link_code |
  --          patient.unlink_code | plan.view | encounter.create | encounter.update |
  --          encounter.sign | export.billing_csv
  patient_id   uuid,
  encounter_id uuid,
  detail       jsonb
);
create index if not exists audit_log_patient_idx on public.audit_log (patient_id, at);


-- ── 3. SECURITY-DEFINER HELPERS (the only things RLS policies may call) ──

create or replace function public.is_active_coach()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from coaches where id = auth.uid() and active);
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from coaches where id = auth.uid() and active and role = 'admin');
$$;

create or replace function public.my_team_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select team_id from team_members where coach_id = auth.uid();
$$;

create or replace function public.can_access_patient(p_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_active_coach() and exists (
    select 1 from patients p
    where p.id = p_id
      and (public.is_admin()
           or p.assigned_coach_id = auth.uid()
           or p.team_id in (select public.my_team_ids()))
  );
$$;


-- ── 4. ROW LEVEL SECURITY ──

alter table public.coaches      enable row level security;
alter table public.teams        enable row level security;
alter table public.team_members enable row level security;
alter table public.patients     enable row level security;
alter table public.encounters   enable row level security;
alter table public.audit_log    enable row level security;  -- no policies: nobody reads/writes directly

-- Coach directory is visible to any active coach (names render on worklists).
drop policy if exists coaches_select on public.coaches;
create policy coaches_select on public.coaches
  for select using (public.is_active_coach());

drop policy if exists teams_select on public.teams;
create policy teams_select on public.teams
  for select using (public.is_active_coach());

drop policy if exists team_members_select on public.team_members;
create policy team_members_select on public.team_members
  for select using (public.is_active_coach());

-- Patients: mine, my team's, or everything for admins.
drop policy if exists patients_select on public.patients;
create policy patients_select on public.patients
  for select using (
    public.is_active_coach() and (
      public.is_admin()
      or assigned_coach_id = auth.uid()
      or team_id in (select public.my_team_ids())
    )
  );

drop policy if exists patients_insert on public.patients;
create policy patients_insert on public.patients
  for insert with check (
    public.is_active_coach() and created_by = auth.uid()
  );

drop policy if exists patients_update on public.patients;
create policy patients_update on public.patients
  for update using (
    public.is_active_coach() and (
      public.is_admin()
      or assigned_coach_id = auth.uid()
      or team_id in (select public.my_team_ids())
    )
  ) with check (
    public.is_active_coach()
  );
-- No delete policy: patients are archived (archived = true), never deleted.

-- Encounters: visible with patient access; drafts belong to their author.
drop policy if exists encounters_select on public.encounters;
create policy encounters_select on public.encounters
  for select using (public.can_access_patient(patient_id));

drop policy if exists encounters_insert on public.encounters;
create policy encounters_insert on public.encounters
  for insert with check (
    public.can_access_patient(patient_id)
    and coach_id = auth.uid()
    and status = 'draft'
    and signed_at is null
  );

-- Only the author edits, only while draft, and a client can never flip
-- status/signed_at itself — signing goes through sign_encounter().
drop policy if exists encounters_update on public.encounters;
create policy encounters_update on public.encounters
  for update using (
    coach_id = auth.uid() and status = 'draft'
  ) with check (
    coach_id = auth.uid() and status = 'draft' and signed_at is null
  );
-- No delete policy: encounters are never deleted.


-- ── 5. TRIGGERS ──

create or replace function public.touch_updated_at()
returns trigger language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists patients_touch on public.patients;
create trigger patients_touch before update on public.patients
  for each row execute function public.touch_updated_at();

drop trigger if exists encounters_touch on public.encounters;
create trigger encounters_touch before update on public.encounters
  for each row execute function public.touch_updated_at();

-- code_hash may only change inside link_patient_code / unlink_patient_code,
-- which set a transaction-local flag. Blocks direct REST updates even though
-- the RLS update policy would otherwise allow the row write.
create or replace function public.patients_code_hash_guard()
returns trigger language plpgsql
as $$
begin
  if new.code_hash is distinct from old.code_hash
     and coalesce(current_setting('sr.allow_code_link', true), '') <> '1' then
    raise exception 'code_hash can only be changed via link_patient_code / unlink_patient_code';
  end if;
  return new;
end;
$$;

drop trigger if exists patients_code_hash_guard on public.patients;
create trigger patients_code_hash_guard before update on public.patients
  for each row execute function public.patients_code_hash_guard();

-- Signed encounters are immutable; corrections are addenda.
create or replace function public.encounters_immutable_guard()
returns trigger language plpgsql
as $$
begin
  if old.status = 'signed' then
    raise exception 'signed encounters are immutable — create an addendum instead';
  end if;
  return new;
end;
$$;

drop trigger if exists encounters_immutable_guard on public.encounters;
create trigger encounters_immutable_guard before update on public.encounters
  for each row execute function public.encounters_immutable_guard();

create or replace function public.encounters_block_delete()
returns trigger language plpgsql
as $$
begin
  raise exception 'encounters cannot be deleted';
end;
$$;

drop trigger if exists encounters_block_delete on public.encounters;
create trigger encounters_block_delete before delete on public.encounters
  for each row execute function public.encounters_block_delete();

-- Addenda must point at a SIGNED encounter of the SAME patient.
create or replace function public.encounters_validate_addendum()
returns trigger language plpgsql security definer set search_path = public
as $$
declare v_target public.encounters%rowtype;
begin
  if new.addendum_to is not null then
    select * into v_target from encounters where id = new.addendum_to;
    if not found then
      raise exception 'addendum target does not exist';
    end if;
    if v_target.status <> 'signed' then
      raise exception 'addenda can only be attached to signed encounters';
    end if;
    if v_target.patient_id <> new.patient_id then
      raise exception 'addendum must belong to the same patient as its target';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists encounters_validate_addendum on public.encounters;
create trigger encounters_validate_addendum before insert on public.encounters
  for each row execute function public.encounters_validate_addendum();

-- Write audits (definer: audit_log has no grants, so only these can write).
create or replace function public.audit_patients()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into audit_log (coach_id, action, patient_id, detail)
    values (auth.uid(), 'patient.create', new.id, jsonb_build_object('label', new.label));
  else
    insert into audit_log (coach_id, action, patient_id, detail)
    values (
      auth.uid(),
      case
        when new.code_hash is distinct from old.code_hash and new.code_hash is not null then 'patient.link_code'
        when new.code_hash is distinct from old.code_hash then 'patient.unlink_code'
        else 'patient.update'
      end,
      new.id,
      jsonb_build_object('changed', (
        select coalesce(jsonb_agg(n.key), '[]'::jsonb)
        from jsonb_each(to_jsonb(new)) as n(key, val)
        where n.val is distinct from (to_jsonb(old) -> n.key)
          and n.key not in ('updated_at', 'code_hash')  -- never log hash values
      ))
    );
  end if;
  return new;
end;
$$;

drop trigger if exists audit_patients on public.patients;
create trigger audit_patients after insert or update on public.patients
  for each row execute function public.audit_patients();

create or replace function public.audit_encounters()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into audit_log (coach_id, action, patient_id, encounter_id, detail)
    values (auth.uid(), 'encounter.create', new.patient_id, new.id,
            jsonb_build_object('addendum', new.addendum_to is not null));
  else
    insert into audit_log (coach_id, action, patient_id, encounter_id)
    values (
      auth.uid(),
      case when old.status = 'draft' and new.status = 'signed'
           then 'encounter.sign' else 'encounter.update' end,
      new.patient_id, new.id
    );
  end if;
  return new;
end;
$$;

drop trigger if exists audit_encounters on public.encounters;
create trigger audit_encounters after insert or update on public.encounters
  for each row execute function public.audit_encounters();


-- ── 6. RPC FUNCTIONS ──

-- Bridge to the deidentified patient plan. Access-checked + read-audited.
-- Returns zero rows when the patient is unlinked or the plan was deleted
-- by the patient — callers must treat that as "no plan", not an error.
create or replace function public.coach_load_plan(p_patient_id uuid)
returns table (plan_data jsonb, plan_output jsonb, current_step integer,
               progress jsonb, plan_updated_at timestamptz)
language plpgsql security definer set search_path = public
as $$
declare v_hash text;
begin
  if not public.can_access_patient(p_patient_id) then
    raise exception 'access denied';
  end if;
  select p.code_hash into v_hash from patients p where p.id = p_patient_id;
  if v_hash is null then
    return;
  end if;
  insert into audit_log (coach_id, action, patient_id)
  values (auth.uid(), 'plan.view', p_patient_id);
  return query
    select a.plan_data, a.plan_output, a.current_step, a.progress, a.updated_at
    from anon_plans a
    where a.code_hash = v_hash;
end;
$$;

-- Link a patient record to a saved plan. Returns false when no plan exists
-- for that code (UI: "No saved plan found for that code").
create or replace function public.link_patient_code(p_patient_id uuid, p_code_hash text)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  if p_code_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid code format';
  end if;
  if not public.can_access_patient(p_patient_id) then
    raise exception 'access denied';
  end if;
  if not exists (select 1 from anon_plans where code_hash = p_code_hash) then
    return false;
  end if;
  perform set_config('sr.allow_code_link', '1', true);  -- transaction-local
  update patients set code_hash = p_code_hash where id = p_patient_id;
  return true;  -- audit row written by the patients trigger (patient.link_code)
end;
$$;

create or replace function public.unlink_patient_code(p_patient_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.can_access_patient(p_patient_id) then
    raise exception 'access denied';
  end if;
  perform set_config('sr.allow_code_link', '1', true);
  update patients set code_hash = null where id = p_patient_id;
end;
$$;

-- Signing: server clock, author-only, draft-only, note + minutes required.
create or replace function public.sign_encounter(p_encounter_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v public.encounters%rowtype;
begin
  select * into v from encounters where id = p_encounter_id;
  if not found then
    raise exception 'encounter not found';
  end if;
  if v.coach_id <> auth.uid() then
    raise exception 'only the authoring coach can sign';
  end if;
  if v.status <> 'draft' then
    raise exception 'encounter is already signed';
  end if;
  if coalesce(btrim(v.note_body), '') = '' then
    raise exception 'note body is required before signing';
  end if;
  update encounters
     set status = 'signed', signed_at = now()
   where id = p_encounter_id;
end;
$$;

-- Audited single-patient read: the console always opens patient detail
-- through this, so every chart view leaves an audit row.
create or replace function public.get_patient_detail(p_patient_id uuid)
returns setof public.patients
language plpgsql security definer set search_path = public
as $$
begin
  if not public.can_access_patient(p_patient_id) then
    raise exception 'access denied';
  end if;
  insert into audit_log (coach_id, action, patient_id)
  values (auth.uid(), 'patient.view', p_patient_id);
  return query select * from patients where id = p_patient_id;
end;
$$;

create or replace function public.log_billing_export(p_from date, p_to date, p_row_count integer)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_active_coach() then
    raise exception 'access denied';
  end if;
  insert into audit_log (coach_id, action, detail)
  values (auth.uid(), 'export.billing_csv',
          jsonb_build_object('from', p_from, 'to', p_to, 'rows', p_row_count));
end;
$$;


-- ── 7. WORKLIST VIEW (runs under the caller's RLS) ──

create or replace view public.v_patient_worklist
with (security_invoker = true) as
select p.id, p.label, p.surgery_type, p.surgery_date, p.status, p.archived,
       p.team_id, p.assigned_coach_id, p.created_by, p.created_at, p.updated_at,
       t.name as team_name,
       c.full_name as coach_name,
       (p.code_hash is not null) as plan_linked,
       (select max(e.date_of_service) from public.encounters e
         where e.patient_id = p.id and e.status = 'signed') as last_touch,
       (select count(*) from public.encounters e
         where e.patient_id = p.id and e.status = 'draft') as draft_count
from public.patients p
left join public.teams t on t.id = p.team_id
left join public.coaches c on c.id = p.assigned_coach_id;


-- ── 8. GRANTS (authenticated coaches only; the anon key gets nothing) ──

revoke all on table public.coaches, public.teams, public.team_members,
              public.patients, public.encounters, public.audit_log,
              public.v_patient_worklist
  from anon, authenticated, public;

grant select on public.coaches, public.teams, public.team_members to authenticated;
grant select, insert, update on public.patients to authenticated;
grant select, insert, update on public.encounters to authenticated;
grant select on public.v_patient_worklist to authenticated;
-- audit_log: no grants at all — written only by definer functions/triggers.

revoke execute on function
  public.is_active_coach(), public.is_admin(), public.my_team_ids(),
  public.can_access_patient(uuid),
  public.coach_load_plan(uuid),
  public.link_patient_code(uuid, text), public.unlink_patient_code(uuid),
  public.sign_encounter(uuid), public.get_patient_detail(uuid),
  public.log_billing_export(date, date, integer)
  from public, anon;

grant execute on function
  public.is_active_coach(), public.is_admin(), public.my_team_ids(),
  public.can_access_patient(uuid),
  public.coach_load_plan(uuid),
  public.link_patient_code(uuid, text), public.unlink_patient_code(uuid),
  public.sign_encounter(uuid), public.get_patient_detail(uuid),
  public.log_billing_export(date, date, integer)
  to authenticated;


-- ═══════════════════════════════════════════════════════════════
-- 9. PROVISIONING (run per coach — uncomment and edit)
--
-- Coaches are created in two steps:
--   a) Dashboard → Authentication → Users → Add user
--      (email + password, check "Auto Confirm User")
--   b) Then run (edit name/email/team):
--
-- insert into public.coaches (id, full_name, email, role)
--   select id, 'Jane Doe RN', email, 'coach'
--   from auth.users where email = 'jane@example.org'
-- on conflict (id) do nothing;
--
-- insert into public.teams (name) values ('ASC Type 1') on conflict do nothing;
-- insert into public.teams (name) values ('MCG') on conflict do nothing;
--
-- insert into public.team_members (team_id, coach_id)
--   select t.id, c.id from public.teams t, public.coaches c
--   where t.name = 'ASC Type 1' and c.email = 'jane@example.org'
-- on conflict do nothing;
--
-- Make yourself admin (future admin.surgeryready.net uses this role):
-- update public.coaches set role = 'admin' where email = 'akbar@example.org';
--
-- Deactivate a coach (never delete):
-- update public.coaches set active = false where email = 'jane@example.org';
-- ═══════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════
-- 10. LOCAL TEST SEED (optional — uncomment for a dev/test project)
-- Creates two teams and three patients for a coach provisioned above.
-- The third patient is on a team the test coach does NOT belong to,
-- to verify worklist scoping.
--
-- with me as (select id from public.coaches where email = 'jane@example.org'),
--      t1 as (select id from public.teams where name = 'ASC Type 1'),
--      t2 as (select id from public.teams where name = 'MCG')
-- insert into public.patients (label, surgery_type, surgery_date, team_id, assigned_coach_id, created_by)
-- values
--   ('J.D.', 'Total knee replacement', current_date + 28, (select id from t1), null,            (select id from me)),
--   ('M.K.', 'Colectomy',              current_date + 10, null,                (select id from me), (select id from me)),
--   ('X.Y.', 'Hip replacement',        current_date + 42, (select id from t2), null,            (select id from me));
-- ═══════════════════════════════════════════════════════════════
