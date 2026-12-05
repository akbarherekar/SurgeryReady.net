import React, { useMemo, useState } from "react";
import { SR } from "../shared/tokens";
import { CPT_CODES, CONTACT_TYPES } from "../data/billing";
import { NOTE_TEMPLATES, fillTemplate } from "../data/noteTemplates";
import { fmtDate, todayISO } from "../shared/format";
import { daysUntilSurgery } from "../shared/journey";
import { insertEncounter, updateEncounter, signEncounter } from "../api";
import { Card, Button, Field, Input, Select, TextArea, ErrorText, Modal, Badge } from "./ui";

// Drafts are editable; signing locks the note permanently (server-enforced).
// `existing` = a draft being edited; `addendumTo` = a signed encounter this
// new note amends.
export default function EncounterForm({ patient, coach, existing, addendumTo, onSaved, onCancel }) {
  const [form, setForm] = useState({
    date_of_service: existing?.date_of_service || todayISO(),
    contact_type: existing?.contact_type || "phone",
    minutes: existing?.minutes ?? "",
    cpt_code: existing?.cpt_code ?? "",
    note_body: existing?.note_body || "",
  });
  const [templateId, setTemplateId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmSign, setConfirmSign] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const cpt = useMemo(() => CPT_CODES.find((c) => c.code === form.cpt_code), [form.cpt_code]);
  const minutesNum = parseInt(form.minutes, 10);
  const minutesWarning =
    cpt?.minMinutes && Number.isFinite(minutesNum) && minutesNum < cpt.minMinutes
      ? `Heads up: ${cpt.code} is typically documented with at least ${cpt.minMinutes} minutes.`
      : "";

  const applyTemplate = (id) => {
    setTemplateId(id);
    const tpl = NOTE_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    if (form.note_body.trim() && !window.confirm("Replace the current note text with this template?")) return;
    setForm((f) => ({
      ...f,
      note_body: fillTemplate(tpl.body, patient, daysUntilSurgery(patient.surgery_date), fmtDate),
    }));
  };

  const validate = () => {
    if (!form.date_of_service) return "A date of service is required.";
    if (!Number.isFinite(minutesNum) || minutesNum < 1 || minutesNum > 480) return "Minutes must be between 1 and 480.";
    return "";
  };

  const buildFields = () => ({
    patient_id: patient.id,
    coach_id: coach.id,
    date_of_service: form.date_of_service,
    contact_type: form.contact_type,
    minutes: minutesNum,
    cpt_code: form.cpt_code || null,
    note_body: form.note_body,
    ...(addendumTo ? { addendum_to: addendumTo.id } : {}),
  });

  const saveDraft = async () => {
    const v = validate();
    if (v) { setError(v); return null; }
    setError("");
    setBusy(true);
    const result = existing
      ? await updateEncounter(existing.id, {
          date_of_service: form.date_of_service,
          contact_type: form.contact_type,
          minutes: minutesNum,
          cpt_code: form.cpt_code || null,
          note_body: form.note_body,
        })
      : await insertEncounter(buildFields());
    setBusy(false);
    if (result.error) { setError(result.error); return null; }
    return result.data;
  };

  const handleSaveDraft = async () => {
    const saved = await saveDraft();
    if (saved) onSaved();
  };

  const handleSign = async () => {
    setConfirmSign(false);
    if (!form.note_body.trim()) { setError("Write the note before signing."); return; }
    const saved = await saveDraft();
    if (!saved) return;
    setBusy(true);
    const { error: err } = await signEncounter(saved.id);
    setBusy(false);
    if (err) { setError(err); return; }
    onSaved();
  };

  return (
    <Card style={{ marginBottom: 16, border: `1px solid ${SR.teal}44` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={{ fontWeight: 700, color: SR.navy, fontSize: 15 }}>
          {addendumTo
            ? "New addendum"
            : existing ? "Edit draft encounter" : "New encounter"}
        </div>
        {addendumTo && (
          <Badge
            label={`Addendum to note signed ${fmtDate(addendumTo.date_of_service)}`}
            color={SR.navy}
            bg={SR.lightBlue}
          />
        )}
      </div>

      <ErrorText>{error}</ErrorText>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0 16px" }}>
        <Field label="Date of service" required>
          <Input type="date" value={form.date_of_service} onChange={set("date_of_service")} max={todayISO()} />
        </Field>
        <Field label="Contact type" required>
          <Select value={form.contact_type} onChange={set("contact_type")}>
            {CONTACT_TYPES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </Field>
        <Field label="Minutes" required hint={minutesWarning}>
          <Input type="number" min={1} max={480} value={form.minutes} onChange={set("minutes")} />
        </Field>
        <Field label="CPT code" hint="Starter list — verify with billing.">
          <Select value={form.cpt_code} onChange={set("cpt_code")}>
            {CPT_CODES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code ? `${c.code} — ${c.label}` : c.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Template" hint="Fills the note body with a structured starting point.">
        <Select value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
          <option value="">No template</option>
          {NOTE_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </Select>
      </Field>

      <Field label="Note" required>
        <TextArea value={form.note_body} onChange={set("note_body")} style={{ minHeight: 180 }} />
      </Field>

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button variant="secondary" onClick={handleSaveDraft} disabled={busy}>
          {busy ? "Saving…" : "Save draft"}
        </Button>
        <Button onClick={() => setConfirmSign(true)} disabled={busy}>Sign &amp; lock</Button>
      </div>

      <Modal
        open={confirmSign}
        title="Sign and lock this note?"
        onClose={() => setConfirmSign(false)}
        width={440}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmSign(false)}>Cancel</Button>
            <Button onClick={handleSign} disabled={busy}>Sign &amp; lock</Button>
          </>
        }
      >
        <p style={{ fontSize: 14, color: SR.textSecondary, lineHeight: 1.55 }}>
          Signing locks this note permanently. It can never be edited or
          deleted — corrections are made by adding an addendum. The signature
          timestamp is set by the server.
        </p>
      </Modal>
    </Card>
  );
}
