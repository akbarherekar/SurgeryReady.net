import React, { useEffect, useState } from "react";
import { SR } from "../shared/tokens";
import { IDENTITY_MODE } from "../config";
import { fetchTeams, fetchCoaches } from "../api";
import { Button, Field, Input, Select, TextArea, ErrorText } from "./ui";

// Create/edit form for the coach-side patient record.
// Pilot mode stores initials/label only; identity fields render (and are
// returned separately via onSave's second argument) only when
// VITE_IDENTITY_MODE=full and the identity migration has been run.
export default function PatientForm({ initial, identityInitial, defaultCoachId, onSave, onCancel, saving, error }) {
  const [form, setForm] = useState({
    label: initial?.label || "",
    surgery_type: initial?.surgery_type || "",
    surgery_date: initial?.surgery_date || "",
    status: initial?.status || "active",
    team_id: initial?.team_id || "",
    assigned_coach_id: initial?.assigned_coach_id ?? defaultCoachId ?? "",
    care_notes: initial?.care_notes || "",
  });
  const [identity, setIdentity] = useState({
    first_name: identityInitial?.first_name || "",
    last_name: identityInitial?.last_name || "",
    dob: identityInitial?.dob || "",
    mrn: identityInitial?.mrn || "",
    phone: identityInitial?.phone || "",
  });
  const [teams, setTeams] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    fetchTeams().then((r) => setTeams(r.data || []));
    fetchCoaches().then((r) => setCoaches(r.data || []));
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setId = (key) => (e) => setIdentity((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    setLocalError("");
    if (!form.label.trim()) {
      setLocalError("A patient label is required.");
      return;
    }
    if (!form.team_id && !form.assigned_coach_id) {
      // Without a team or assigned coach the record would be visible to
      // admins only — never let a patient drop out of every worklist.
      setLocalError("Assign the patient to a team or a coach so they appear on a worklist.");
      return;
    }
    const patientFields = {
      label: form.label.trim(),
      surgery_type: form.surgery_type.trim() || null,
      surgery_date: form.surgery_date || null,
      status: form.status,
      team_id: form.team_id || null,
      assigned_coach_id: form.assigned_coach_id || null,
      care_notes: form.care_notes,
    };
    const identityFields = IDENTITY_MODE
      ? {
          first_name: identity.first_name.trim() || null,
          last_name: identity.last_name.trim() || null,
          dob: identity.dob || null,
          mrn: identity.mrn.trim() || null,
          phone: identity.phone.trim() || null,
        }
      : null;
    onSave(patientFields, identityFields);
  };

  return (
    <form onSubmit={submit}>
      <ErrorText>{localError || error}</ErrorText>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 18px" }}>
        <Field
          label="Patient label"
          required
          hint={IDENTITY_MODE ? "Shown on worklists." : "Initials or a short label only — no names during the pilot."}
        >
          <Input value={form.label} onChange={set("label")} maxLength={40} placeholder="e.g., J.D." />
        </Field>
        <Field label="Surgery type">
          <Input value={form.surgery_type} onChange={set("surgery_type")} placeholder="e.g., Total knee replacement" />
        </Field>
        <Field label="Surgery date" hint="Drives the journey stage. Leave empty if unscheduled.">
          <Input type="date" value={form.surgery_date} onChange={set("surgery_date")} />
        </Field>
        <Field label="Status">
          <Select value={form.status} onChange={set("status")}>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </Field>
        <Field label="Team">
          <Select value={form.team_id} onChange={set("team_id")}>
            <option value="">No team</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Assigned coach">
          <Select value={form.assigned_coach_id} onChange={set("assigned_coach_id")}>
            <option value="">Unassigned (team worklist only)</option>
            {coaches.map((c) => (
              <option key={c.id} value={c.id}>{c.full_name}</option>
            ))}
          </Select>
        </Field>
      </div>

      {IDENTITY_MODE && (
        <div style={{ borderTop: `1px solid ${SR.borderLight}`, marginTop: 6, paddingTop: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: SR.navy, marginBottom: 12 }}>
            Identity (full-identity mode)
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 18px" }}>
            <Field label="First name"><Input value={identity.first_name} onChange={setId("first_name")} /></Field>
            <Field label="Last name"><Input value={identity.last_name} onChange={setId("last_name")} /></Field>
            <Field label="Date of birth"><Input type="date" value={identity.dob} onChange={setId("dob")} /></Field>
            <Field label="MRN"><Input value={identity.mrn} onChange={setId("mrn")} /></Field>
            <Field label="Phone"><Input value={identity.phone} onChange={setId("phone")} /></Field>
          </div>
        </div>
      )}

      <Field label="Care notes" hint="Scheduling, preferences, context. Not part of billing documentation.">
        <TextArea value={form.care_notes} onChange={set("care_notes")} style={{ minHeight: 80 }} />
      </Field>

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save patient"}
        </Button>
      </div>
    </form>
  );
}
