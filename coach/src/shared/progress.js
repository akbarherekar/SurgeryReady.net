// COPIED from src/App.jsx:916-957 (progress tracking data layer).
// Source of truth is the patient app — keep in sync. The coach console
// treats progress as READ-ONLY display: keys are derived from
// recommendation titles ("domain::title"), which can change between
// algorithm versions, so always tolerate missing/orphaned keys.

export function recKey(rec) { return `${rec.domain}::${rec.title}`; }

export const VALUE_LOG_CONFIG = {
  "Exercise": { label: "Minutes of activity", unit: "min" },
  "Nutrition": { label: "Grams of protein", unit: "g" },
  "Self-Tracking": { label: "HRV reading", unit: "ms" },
  "Anemia": { label: "Hemoglobin", unit: "g/dL" },
  "Stress & Sleep": { label: "Hours of sleep", unit: "hrs" },
};

export function computeProgress(progress, plan) {
  if (!progress || !plan) return { done: 0, total: 0, pct: 0 };
  let done = 0, total = 0;
  (plan.patient || []).forEach(rec => {
    const key = recKey(rec);
    const item = progress.items[key];
    if (rec.steps && rec.steps.length > 0) {
      rec.steps.forEach((_, i) => {
        total++;
        if (item?.steps?.[i]?.done) done++;
      });
    } else {
      total++;
      if (item?.completed) done++;
    }
  });
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, pct };
}
