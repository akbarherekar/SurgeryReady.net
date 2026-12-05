// ─── Encounter note templates — EDIT FREELY ───
// Placeholders filled from the patient record when a template is applied:
//   {label}         patient initials/label
//   {surgery_type}  surgery type
//   {surgery_date}  formatted surgery date
//   {days_until}    days until surgery ("unscheduled" when no date)

export const NOTE_TEMPLATES = [
  {
    id: "intake",
    label: "Intake call",
    body:
`Intake call with patient {label} ({surgery_type}, surgery {surgery_date}, {days_until} days out).

Reviewed the SurgeryReady readiness plan with the patient and confirmed understanding of the highest-priority items.
Health history and current medications reviewed:
Barriers to prehabilitation discussed (mobility, equipment, schedule, support at home):
Smoking / alcohol status and cessation plan, if applicable:
Patient questions addressed:
Plan: begin prehabilitation program per readiness plan; next scheduled touchpoint: `,
  },
  {
    id: "checkin",
    label: "Prehab check-in",
    body:
`Prehab check-in with patient {label} ({surgery_type}, surgery {surgery_date}, {days_until} days out).

Adherence since last contact (exercise sessions, protein target, sleep):
Progress tracker reviewed; items completed since last touch:
New symptoms or concerns:
Barriers identified and problem-solving discussed:
Plan: continue current phase; escalations or referrals needed:
Next scheduled touchpoint: `,
  },
  {
    id: "medholds",
    label: "Medication hold reminder",
    body:
`Medication hold call with patient {label} ({surgery_type}, surgery {surgery_date}, {days_until} days out).

Reviewed the medication hold instructions from the surgical/anesthesia team. Patient verbalized understanding of which medications to hold, which to continue, and exact timing.
Medications reviewed:
Patient advised to direct any changes or questions to the prescribing team — no holds initiated by coaching staff.
Carbohydrate loading and fasting instructions reviewed:
Outstanding questions routed to: `,
  },
  {
    id: "finalcall",
    label: "Final pre-surgery call",
    body:
`Final pre-surgery call with patient {label} ({surgery_type}, surgery {surgery_date}, {days_until} days out).

Confirmed arrival time, facility, driver, and day-of logistics.
Fasting instructions and carbohydrate drink timing reviewed; patient verbalized understanding.
Morning medications (per surgical team instructions) confirmed:
CPAP / equipment reminders, if applicable:
Remaining questions addressed: `,
  },
  {
    id: "postop",
    label: "Post-op follow-up",
    body:
`Post-op follow-up with patient {label} ({surgery_type}, surgery was {surgery_date}).

General recovery status reported by patient:
Mobility and activity level:
Nutrition and protein intake:
Red-flag screening (fever, wound concerns, chest pain, shortness of breath — advised to contact surgical team / emergency services as appropriate):
Plan and next touchpoint: `,
  },
];

export function fillTemplate(body, patient, daysUntil, fmtDate) {
  return body
    .replaceAll("{label}", patient?.label || "—")
    .replaceAll("{surgery_type}", patient?.surgery_type || "—")
    .replaceAll("{surgery_date}", patient?.surgery_date ? fmtDate(patient.surgery_date) : "unscheduled")
    .replaceAll("{days_until}", daysUntil === null || daysUntil === undefined ? "unscheduled" : String(daysUntil));
}
