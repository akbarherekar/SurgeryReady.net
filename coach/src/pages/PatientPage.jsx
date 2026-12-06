import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { SR } from "../shared/tokens";
import { IDENTITY_MODE } from "../config";
import { journeyStage } from "../shared/journey";
import { fmtDate, fmtDateTime } from "../shared/format";
import {
  getPatientDetail, updatePatient, loadPlanForPatient, unlinkPatientCode,
  fetchEncounters, fetchCoaches, fetchTeams, fetchIdentity, upsertIdentity,
} from "../api";
import { Card, Button, Badge, Loading, ErrorText, EmptyState, Modal } from "../components/ui";
import PatientForm from "../components/PatientForm";
import LinkCodeModal from "../components/LinkCodeModal";
import PlanSummary from "../components/PlanSummary";
import EncounterForm from "../components/EncounterForm";
import EncounterCard from "../components/EncounterCard";

const TABS = [
  { key: "plan", label: "Readiness plan" },
  { key: "encounters", label: "Encounters" },
  { key: "details", label: "Details" },
];

export default function PatientPage() {
  const { id } = useParams();
  const { coach } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "plan";

  const [patient, setPatient] = useState(null);
  const [identity, setIdentity] = useState(null);
  const [error, setError] = useState("");
  const [planRow, setPlanRow] = useState(undefined); // undefined = loading
  const [encounters, setEncounters] = useState(null);
  const [coachNames, setCoachNames] = useState({});
  const [teams, setTeams] = useState([]);
  const [linkOpen, setLinkOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [composer, setComposer] = useState(null); // {mode:"new"|"edit"|"addendum", existing?, target?}

  const setTab = (key) => {
    const p = new URLSearchParams(params);
    p.set("tab", key);
    setParams(p, { replace: true });
  };

  const loadPatient = () =>
    getPatientDetail(id).then((r) => (r.error ? setError(r.error) : setPatient(r.data)));
  const loadEncounters = () =>
    fetchEncounters(id).then((r) => { if (!r.error) setEncounters(r.data); });

  useEffect(() => {
    setPatient(null); setError(""); setEncounters(null); setPlanRow(undefined); setComposer(null);
    loadPatient();
    loadEncounters();
    if (IDENTITY_MODE) fetchIdentity(id).then((r) => setIdentity(r.data || null));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchCoaches().then((r) =>
      setCoachNames(Object.fromEntries((r.data || []).map((c) => [c.id, c.full_name])))
    );
    fetchTeams().then((r) => setTeams(r.data || []));
  }, []);

  useEffect(() => {
    if (!patient) return;
    if (!patient.code_hash) { setPlanRow(null); return; }
    setPlanRow(undefined);
    loadPlanForPatient(id).then((r) => setPlanRow(r.error ? null : r.data));
  }, [patient?.code_hash, patient?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const grouped = useMemo(() => {
    if (!encounters) return [];
    const children = {};
    encounters.forEach((e) => {
      if (e.addendum_to) (children[e.addendum_to] = children[e.addendum_to] || []).push(e);
    });
    return encounters
      .filter((e) => !e.addendum_to)
      .map((e) => ({ parent: e, addenda: (children[e.id] || []).slice().reverse() }));
  }, [encounters]);

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!patient) return <Loading label="Loading patient" />;

  const stage = journeyStage(patient.surgery_date);
  const linked = !!patient.code_hash;
  const displayName =
    IDENTITY_MODE && identity && (identity.first_name || identity.last_name)
      ? `${identity.first_name || ""} ${identity.last_name || ""}`.trim()
      : patient.label;

  const handleEditSave = async (fields, identityFields) => {
    setEditSaving(true);
    setEditError("");
    const { error: err } = await updatePatient(patient.id, fields);
    if (err) { setEditError(err); setEditSaving(false); return; }
    if (IDENTITY_MODE && identityFields) {
      await upsertIdentity(patient.id, identityFields);
      const r = await fetchIdentity(patient.id);
      setIdentity(r.data || null);
    }
    await loadPatient();
    setEditSaving(false);
    setEditOpen(false);
  };

  const handleUnlink = async () => {
    if (!window.confirm("Unlink this plan? The patient's saved plan is not deleted — this record just disconnects from it.")) return;
    const { error: err } = await unlinkPatientCode(patient.id);
    if (err) { setError(err); return; }
    loadPatient();
  };

  const handleArchiveToggle = async () => {
    const msg = patient.archived
      ? "Restore this patient to the worklist?"
      : "Archive this patient? They disappear from worklists but nothing is deleted.";
    if (!window.confirm(msg)) return;
    await updatePatient(patient.id, { archived: !patient.archived });
    loadPatient();
  };

  return (
    <div>
      <div style={{ marginBottom: 6 }}>
        <Link to="/patients" style={{ fontSize: 13, color: SR.teal, textDecoration: "none", fontWeight: 600 }}>
          ← Patients
        </Link>
      </div>

      {patient.archived && (
        <div style={{ background: SR.warningBg, color: SR.warning, borderRadius: 10, padding: "9px 14px", fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
          This patient is archived and hidden from worklists.
        </div>
      )}

      <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap", marginBottom: 18 }}>
        <div style={{ flex: 1, minWidth: 260 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <h2 style={{ color: SR.navy, fontSize: 24, fontWeight: 700 }}>{displayName}</h2>
            <Badge label={stage.label} color={stage.color} bg={stage.bg} />
            {linked
              ? <Badge label="Plan linked" color={SR.teal} bg={SR.tealLight} />
              : <Badge label="No plan linked" color={SR.muted} bg={SR.offWhite} />}
          </div>
          <div style={{ fontSize: 14, color: SR.textSecondary, marginTop: 6 }}>
            {patient.surgery_type || "Surgery type not recorded"}
            {" · "}
            {patient.surgery_date
              ? `${fmtDate(patient.surgery_date)} (${stage.daysUntil >= 0 ? `${stage.daysUntil} days out` : `${-stage.daysUntil} days ago`})`
              : "unscheduled"}
            {" · "}
            {teams.find((t) => t.id === patient.team_id)?.name || "No team"}
            {" · "}
            {coachNames[patient.assigned_coach_id] || "Unassigned"}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {linked
            ? <Button variant="secondary" onClick={handleUnlink}>Unlink code</Button>
            : <Button variant="secondary" onClick={() => setLinkOpen(true)}>Link access code</Button>}
          <Button onClick={() => setEditOpen(true)}>Edit</Button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, borderBottom: `1px solid ${SR.border}`, marginBottom: 20 }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            style={{
              background: "transparent", border: "none", cursor: "pointer",
              padding: "10px 16px", fontSize: 14,
              fontWeight: tab === t.key ? 700 : 500,
              color: tab === t.key ? SR.teal : SR.textSecondary,
              borderBottom: tab === t.key ? `2px solid ${SR.teal}` : "2px solid transparent",
              marginBottom: -1,
            }}
          >
            {t.label}
            {t.key === "encounters" && encounters ? ` (${encounters.length})` : ""}
          </button>
        ))}
      </div>

      {tab === "plan" && (
        <div>
          {!linked && (
            <Card>
              <EmptyState
                title="No readiness plan linked"
                detail="Run the assessment with the patient in the SurgeryReady patient app, save it, and link the access code here — or link a code the patient already has."
              >
                <Button onClick={() => setLinkOpen(true)}>Link access code</Button>
              </EmptyState>
            </Card>
          )}
          {linked && planRow === undefined && <Loading label="Loading plan" />}
          {linked && planRow === null && (
            <Card>
              <EmptyState
                title="Plan not available"
                detail="A code is linked, but no saved plan was found. The patient may have deleted their saved plan or re-saved under a new code. Link the new code, or unlink."
              >
                <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                  <Button onClick={() => setLinkOpen(true)}>Link a different code</Button>
                  <Button variant="secondary" onClick={handleUnlink}>Unlink</Button>
                </div>
              </EmptyState>
            </Card>
          )}
          {linked && planRow && <PlanSummary planRow={planRow} patient={patient} />}
        </div>
      )}

      {tab === "encounters" && (
        <div>
          {!composer && (
            <div style={{ marginBottom: 16 }}>
              <Button onClick={() => setComposer({ mode: "new" })}>New encounter</Button>
            </div>
          )}
          {composer && (
            <EncounterForm
              patient={patient}
              coach={coach}
              existing={composer.mode === "edit" ? composer.existing : null}
              addendumTo={composer.mode === "addendum" ? composer.target : null}
              onCancel={() => setComposer(null)}
              onSaved={() => { setComposer(null); loadEncounters(); }}
            />
          )}
          {!encounters && <Loading label="Loading encounters" />}
          {encounters && grouped.length === 0 && !composer && (
            <Card>
              <EmptyState
                title="No encounters yet"
                detail="Document every billable touchpoint here — date of service, contact type, minutes, and the note. Sign to lock."
              />
            </Card>
          )}
          {grouped.map(({ parent, addenda }) => (
            <EncounterCard
              key={parent.id}
              encounter={parent}
              addenda={addenda}
              coachNames={coachNames}
              currentCoachId={coach.id}
              onEdit={(enc) => setComposer({ mode: "edit", existing: enc })}
              onAddendum={(enc) => setComposer({ mode: "addendum", target: enc })}
            />
          ))}
        </div>
      )}

      {tab === "details" && (
        <Card>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 16 }}>
            <DetailItem label="Status" value={patient.status} />
            <DetailItem label="Team" value={teams.find((t) => t.id === patient.team_id)?.name || "—"} />
            <DetailItem label="Assigned coach" value={coachNames[patient.assigned_coach_id] || "—"} />
            <DetailItem label="Created" value={fmtDateTime(patient.created_at)} />
            <DetailItem label="Last updated" value={fmtDateTime(patient.updated_at)} />
            <DetailItem label="Access code" value={linked ? "Linked" : "Not linked"} />
          </div>
          {IDENTITY_MODE && (
            <div style={{ borderTop: `1px solid ${SR.borderLight}`, paddingTop: 16, marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: SR.navy, marginBottom: 10 }}>Identity</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
                <DetailItem label="Name" value={identity ? `${identity.first_name || ""} ${identity.last_name || ""}`.trim() || "—" : "—"} />
                <DetailItem label="Date of birth" value={identity?.dob ? fmtDate(identity.dob) : "—"} />
                <DetailItem label="MRN" value={identity?.mrn || "—"} />
                <DetailItem label="Phone" value={identity?.phone || "—"} />
              </div>
            </div>
          )}
          <div style={{ borderTop: `1px solid ${SR.borderLight}`, paddingTop: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: SR.navy, marginBottom: 6 }}>Care notes</div>
            <div style={{ fontSize: 14, color: SR.textSecondary, whiteSpace: "pre-wrap", lineHeight: 1.55 }}>
              {patient.care_notes || "—"}
            </div>
          </div>
          <div style={{ borderTop: `1px solid ${SR.borderLight}`, paddingTop: 16, marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
            <Button variant={patient.archived ? "secondary" : "danger"} onClick={handleArchiveToggle}>
              {patient.archived ? "Restore patient" : "Archive patient"}
            </Button>
          </div>
        </Card>
      )}

      <LinkCodeModal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        patientId={patient.id}
        onLinked={() => { setLinkOpen(false); loadPatient(); }}
      />

      <Modal open={editOpen} title="Edit patient" onClose={() => setEditOpen(false)} width={640}>
        {editOpen && (
          <PatientForm
            initial={patient}
            identityInitial={identity}
            onSave={handleEditSave}
            onCancel={() => setEditOpen(false)}
            saving={editSaving}
            error={editError}
          />
        )}
      </Modal>
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: SR.muted, fontWeight: 600, marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.04em" }}>
        {label}
      </div>
      <div style={{ fontSize: 14, color: SR.text }}>{value}</div>
    </div>
  );
}
