// ─── CPT starter list — EDIT WITH YOUR BILLING DEPARTMENT ───
// Starter list for pilot documentation only — NOT billing advice.
// Verify code selection, payer rules, and time thresholds with your
// billing team before submitting claims. Add/remove entries freely:
// the encounter form renders whatever is in this array.
//
// minMinutes is a soft hint: the form warns (but does not block) when
// documented minutes fall below it.

export const CPT_CODES = [
  { code: "", label: "No code — non-billable touch", minMinutes: null },
  { code: "98960", label: "Self-management education & training, individual, each 30 min", minMinutes: 30 },
  { code: "98961", label: "Self-management education & training, group of 2–4, each 30 min", minMinutes: 30 },
  { code: "98962", label: "Self-management education & training, group of 5–8, each 30 min", minMinutes: 30 },
  { code: "98966", label: "Telephone assessment & management, nonphysician, 5–10 min", minMinutes: 5 },
  { code: "98967", label: "Telephone assessment & management, nonphysician, 11–20 min", minMinutes: 11 },
  { code: "98968", label: "Telephone assessment & management, nonphysician, 21–30 min", minMinutes: 21 },
  { code: "99426", label: "Principal care management, clinical staff, first 30 min/month", minMinutes: 30 },
  { code: "99427", label: "Principal care management, clinical staff, each additional 30 min/month", minMinutes: 30 },
  { code: "99490", label: "Chronic care management, clinical staff, first 20 min/month", minMinutes: 20 },
  { code: "99439", label: "Chronic care management, clinical staff, each additional 20 min/month", minMinutes: 20 },
];

export const CONTACT_TYPES = [
  { value: "phone", label: "Phone" },
  { value: "video", label: "Video" },
  { value: "in_person", label: "In person" },
];
