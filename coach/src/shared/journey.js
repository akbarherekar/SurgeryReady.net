// Journey stage derivation for the coach console.
// The patient app stores only a relative "weeksUntil" answered at intake;
// the console stores an absolute surgery_date and derives "where is this
// patient today". Stage keys map onto the patient timeline phases
// (shared/timeline.js): foundation/build/optimize are prehab phases,
// taper is the final prehab week, med_holds is the 3-7 day hold window.
import { SR } from "./tokens";

export function parseDateOnly(iso) {
  if (!iso) return null;
  const parts = String(iso).slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n) || n <= 0)) return null;
  const [y, m, d] = parts;
  return new Date(y, m - 1, d); // local midnight — avoids UTC off-by-one
}

export function daysUntilSurgery(surgeryDate, today = new Date()) {
  const sd = parseDateOnly(surgeryDate);
  if (!sd) return null;
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((sd.getTime() - t0.getTime()) / 86400000);
}

const STAGES = {
  unscheduled: { label: "Unscheduled",      color: SR.muted,   bg: SR.offWhite },
  foundation:  { label: "Foundation",       color: SR.teal,    bg: SR.tealLight },
  build:       { label: "Building",         color: SR.teal,    bg: SR.tealLight },
  optimize:    { label: "Optimization",     color: SR.teal,    bg: SR.tealLight },
  taper:       { label: "Taper week",       color: SR.warning, bg: SR.warningBg },
  med_holds:   { label: "Medication holds", color: SR.warning, bg: SR.warningBg },
  final_prep:  { label: "Final prep",       color: SR.danger,  bg: SR.dangerBg },
  surgery_day: { label: "Surgery day",      color: SR.danger,  bg: SR.dangerBg },
  post_op:     { label: "Post-op",          color: SR.navy,    bg: SR.lightBlue },
  completed:   { label: "Completed",        color: SR.muted,   bg: SR.offWhite },
};

export function journeyStage(surgeryDate, today = new Date()) {
  const du = daysUntilSurgery(surgeryDate, today);
  let key;
  if (du === null) key = "unscheduled";
  else if (du < -30) key = "completed";
  else if (du < 0) key = "post_op";
  else if (du === 0) key = "surgery_day";
  else if (du <= 2) key = "final_prep";
  else if (du <= 7) key = "med_holds";
  else if (du <= 14) key = "taper";
  else if (du <= 28) key = "optimize";
  else if (du <= 56) key = "build";
  else key = "foundation";
  const weeksUntil = du === null ? null : Math.max(0, Math.ceil(du / 7));
  return { key, daysUntil: du, weeksUntil, ...STAGES[key] };
}

export const JOURNEY_STAGE_OPTIONS = Object.entries(STAGES).map(
  ([key, s]) => ({ key, label: s.label })
);
