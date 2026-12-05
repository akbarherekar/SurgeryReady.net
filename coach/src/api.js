// All Supabase access for the coach console lives here.
// Reads/writes on patients + encounters go through RLS (scoped to the
// signed-in coach's teams/assignments). Anything that must be server-
// enforced (plan bridge, code linking, signing, audited detail reads,
// export audit) goes through the security-definer RPCs defined in
// docs/SUPABASE_COACH_SETUP.sql.
import { supabase } from "./supabaseClient";

function fail(error, fallback) {
  console.error(error?.message || error);
  return { error: error?.message || fallback };
}

export async function fetchWorklist() {
  const { data, error } = await supabase.from("v_patient_worklist").select("*");
  if (error) return fail(error, "Could not load patients.");
  return { data: data || [] };
}

export async function fetchTeams() {
  const { data, error } = await supabase.from("teams").select("id, name").order("name");
  if (error) return fail(error, "Could not load teams.");
  return { data: data || [] };
}

export async function fetchCoaches() {
  const { data, error } = await supabase
    .from("coaches").select("id, full_name, active").eq("active", true).order("full_name");
  if (error) return fail(error, "Could not load coaches.");
  return { data: data || [] };
}

// Audited single-patient read — the console always opens a chart through this.
export async function getPatientDetail(patientId) {
  const { data, error } = await supabase.rpc("get_patient_detail", { p_patient_id: patientId });
  if (error) return fail(error, "Could not load this patient.");
  if (!data || data.length === 0) return { error: "Patient not found or not in your worklist." };
  return { data: data[0] };
}

export async function createPatient(fields) {
  const { data, error } = await supabase.from("patients").insert(fields).select("id").single();
  if (error) return fail(error, "Could not create the patient record.");
  return { data };
}

export async function updatePatient(patientId, fields) {
  const { error } = await supabase.from("patients").update(fields).eq("id", patientId);
  if (error) return fail(error, "Could not save changes.");
  return {};
}

// Returns { data: planRow | null } — null means unlinked, or the patient
// deleted their plan / re-saved under a new code. Never treat as an error.
export async function loadPlanForPatient(patientId) {
  const { data, error } = await supabase.rpc("coach_load_plan", { p_patient_id: patientId });
  if (error) return fail(error, "Could not load the plan.");
  return { data: data && data.length > 0 ? data[0] : null };
}

export async function linkPatientCode(patientId, codeHash) {
  const { data, error } = await supabase.rpc("link_patient_code", {
    p_patient_id: patientId, p_code_hash: codeHash,
  });
  if (error) return fail(error, "Could not link the code.");
  return { data }; // boolean: false = no saved plan found for that code
}

export async function unlinkPatientCode(patientId) {
  const { error } = await supabase.rpc("unlink_patient_code", { p_patient_id: patientId });
  if (error) return fail(error, "Could not unlink the code.");
  return {};
}

export async function fetchEncounters(patientId) {
  const { data, error } = await supabase
    .from("encounters").select("*")
    .eq("patient_id", patientId)
    .order("date_of_service", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) return fail(error, "Could not load encounters.");
  return { data: data || [] };
}

export async function insertEncounter(fields) {
  const { data, error } = await supabase.from("encounters").insert(fields).select("*").single();
  if (error) return fail(error, "Could not save the encounter.");
  return { data };
}

export async function updateEncounter(encounterId, fields) {
  const { data, error } = await supabase
    .from("encounters").update(fields).eq("id", encounterId).select("*").single();
  if (error) return fail(error, "Could not save the encounter.");
  return { data };
}

export async function signEncounter(encounterId) {
  const { error } = await supabase.rpc("sign_encounter", { p_encounter_id: encounterId });
  if (error) return fail(error, "Could not sign the encounter.");
  return {};
}

export async function fetchMyDrafts(coachId) {
  const { data, error } = await supabase
    .from("encounters")
    .select("id, patient_id, date_of_service, minutes, updated_at, patients(label)")
    .eq("coach_id", coachId)
    .eq("status", "draft")
    .order("updated_at", { ascending: false });
  if (error) return fail(error, "Could not load drafts.");
  return { data: data || [] };
}

export async function fetchSignedEncounters(fromDate, toDate) {
  const { data, error } = await supabase
    .from("encounters")
    .select("*, patients(label, surgery_type, surgery_date), coaches(full_name)")
    .eq("status", "signed")
    .gte("date_of_service", fromDate)
    .lte("date_of_service", toDate)
    .order("date_of_service", { ascending: true });
  if (error) return fail(error, "Could not load signed encounters.");
  return { data: data || [] };
}

// ─── Identity (full-identity mode only; table exists after
// docs/SUPABASE_IDENTITY_MIGRATION.sql has been run) ───
export async function fetchIdentity(patientId) {
  const { data, error } = await supabase
    .from("patient_identity").select("*").eq("patient_id", patientId).maybeSingle();
  if (error) return fail(error, "Could not load identity details.");
  return { data: data || null };
}

export async function upsertIdentity(patientId, fields) {
  const { error } = await supabase
    .from("patient_identity")
    .upsert({ patient_id: patientId, ...fields }, { onConflict: "patient_id" });
  if (error) return fail(error, "Could not save identity details.");
  return {};
}

export async function logBillingExport(fromDate, toDate, rowCount) {
  await supabase.rpc("log_billing_export", {
    p_from: fromDate, p_to: toDate, p_row_count: rowCount,
  });
}
