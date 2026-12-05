import React from "react";
import { SR } from "../shared/tokens";
import { CONTACT_TYPES } from "../data/billing";
import { fmtDate, fmtDateTime } from "../shared/format";
import { Badge, Button } from "./ui";

function contactLabel(value) {
  return CONTACT_TYPES.find((c) => c.value === value)?.label || value;
}

function NoteBody({ encounter, coachName, isAddendum, currentCoachId, onEdit, onAddendum }) {
  const signed = encounter.status === "signed";
  const own = encounter.coach_id === currentCoachId;
  return (
    <div
      style={{
        padding: "14px 16px",
        borderTop: isAddendum ? `1px dashed ${SR.borderLight}` : "none",
        background: isAddendum ? SR.offWhite : SR.white,
      }}
    >
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        {isAddendum && <Badge label="Addendum" color={SR.navy} bg={SR.lightBlue} />}
        <span style={{ fontWeight: 700, color: SR.navy, fontSize: 14 }}>{fmtDate(encounter.date_of_service)}</span>
        <span style={{ fontSize: 13, color: SR.textSecondary }}>
          {contactLabel(encounter.contact_type)} · {encounter.minutes} min
          {encounter.cpt_code ? ` · CPT ${encounter.cpt_code}` : ""}
        </span>
        {signed
          ? <Badge label="Signed" color={SR.teal} bg={SR.tealLight} />
          : <Badge label="Draft" color={SR.warning} bg={SR.warningBg} />}
        <span style={{ flex: 1 }} />
        {!signed && own && <Button small variant="secondary" onClick={() => onEdit(encounter)}>Edit draft</Button>}
        {signed && !isAddendum && <Button small variant="secondary" onClick={() => onAddendum(encounter)}>Add addendum</Button>}
      </div>
      <div style={{ fontSize: 13, color: SR.textSecondary, whiteSpace: "pre-wrap", lineHeight: 1.55 }}>
        {encounter.note_body || <em>No note text.</em>}
      </div>
      <div style={{ fontSize: 12, color: SR.muted, marginTop: 8 }}>
        {coachName || "—"}
        {signed
          ? ` — signed ${fmtDateTime(encounter.signed_at)}`
          : ` — draft, last saved ${fmtDateTime(encounter.updated_at)}`}
      </div>
    </div>
  );
}

// One signed/draft encounter with its addenda chain beneath it.
export default function EncounterCard({ encounter, addenda = [], coachNames, currentCoachId, onEdit, onAddendum }) {
  return (
    <div style={{ border: `1px solid ${SR.borderLight}`, borderRadius: 12, marginBottom: 12, overflow: "hidden", boxShadow: SR.cardShadow }}>
      <NoteBody
        encounter={encounter}
        coachName={coachNames?.[encounter.coach_id]}
        isAddendum={false}
        currentCoachId={currentCoachId}
        onEdit={onEdit}
        onAddendum={onAddendum}
      />
      {addenda.map((a) => (
        <NoteBody
          key={a.id}
          encounter={a}
          coachName={coachNames?.[a.coach_id]}
          isAddendum
          currentCoachId={currentCoachId}
          onEdit={onEdit}
          onAddendum={onAddendum}
        />
      ))}
    </div>
  );
}
