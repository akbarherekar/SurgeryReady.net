import React, { useMemo, useState } from "react";
import { SR } from "../shared/tokens";
import { recKey, computeProgress } from "../shared/progress";
import { generateTimeline } from "../shared/timeline";
import { journeyStage } from "../shared/journey";
import { fmtDate, fmtDateTime } from "../shared/format";
import { Card, Badge } from "./ui";

const RISK_STYLES = {
  low: { color: SR.teal, bg: SR.tealLight },
  moderate: { color: SR.warning, bg: SR.warningBg },
  elevated: { color: SR.warning, bg: SR.warningBg },
  high: { color: SR.danger, bg: SR.dangerBg },
};

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };
const PRIORITY_STYLES = {
  high: { color: SR.danger, bg: SR.dangerBg },
  medium: { color: SR.warning, bg: SR.warningBg },
  low: { color: SR.teal, bg: SR.tealLight },
};

function titleCase(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function learnMoreOf(rec) {
  if (rec.learnMore) return rec.learnMore;
  if (rec.why || rec.evidence) return { why: rec.why, evidence: rec.evidence, citations: rec.citations };
  return null;
}

function RecCard({ rec, item, expanded, onToggle }) {
  const pr = PRIORITY_STYLES[rec.priority] || PRIORITY_STYLES.low;
  const learn = learnMoreOf(rec);
  return (
    <div style={{ border: `1px solid ${SR.borderLight}`, borderRadius: 12, marginBottom: 10, background: SR.white }}>
      <button
        type="button"
        onClick={onToggle}
        style={{
          display: "flex", width: "100%", alignItems: "center", gap: 10,
          background: "transparent", border: "none", cursor: "pointer",
          padding: "12px 16px", textAlign: "left",
        }}
      >
        <Badge label={rec.priority ? titleCase(rec.priority) : "—"} color={pr.color} bg={pr.bg} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: SR.navy }}>{rec.title}</div>
          <div style={{ fontSize: 12, color: SR.muted }}>{rec.domain}</div>
        </div>
        {item?.completed && <Badge label="Completed" color={SR.teal} bg={SR.tealLight} />}
        <span style={{ color: SR.muted, fontSize: 13 }}>{expanded ? "▴" : "▾"}</span>
      </button>
      {expanded && (
        <div style={{ padding: "0 16px 14px", fontSize: 14, color: SR.textSecondary, lineHeight: 1.55 }}>
          <p style={{ marginBottom: 10 }}>{rec.detail}</p>
          {rec.target && (
            <div style={{ background: SR.tealLight, borderRadius: 10, padding: "8px 12px", marginBottom: 10, fontSize: 13 }}>
              <strong style={{ color: SR.tealDark }}>{rec.target.label}:</strong> {rec.target.desc}
            </div>
          )}
          {rec.steps && rec.steps.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              {rec.steps.map((s, i) => {
                const done = item?.steps?.[i]?.done;
                return (
                  <div key={i} style={{ display: "flex", gap: 8, alignItems: "baseline", padding: "4px 0", fontSize: 13 }}>
                    <span style={{ color: done ? SR.teal : SR.muted, fontWeight: 700, width: 16 }}>
                      {done ? "✓" : "○"}
                    </span>
                    <span style={{ color: done ? SR.textSecondary : SR.text }}>
                      <strong>{s.title}</strong>
                      {s.desc ? ` — ${s.desc}` : ""}
                      {s.timing ? ` (${s.timing})` : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {learn?.why && <p style={{ fontSize: 13, marginBottom: 6 }}><strong style={{ color: SR.navy }}>Why:</strong> {learn.why}</p>}
          {learn?.evidence && <p style={{ fontSize: 13, marginBottom: 6 }}><strong style={{ color: SR.navy }}>Evidence:</strong> {learn.evidence}</p>}
          {learn?.citations && learn.citations.length > 0 && (
            <div style={{ fontSize: 12, color: SR.muted }}>
              {learn.citations.map((c, i) => (
                <div key={i}>
                  {c.url
                    ? <a href={c.url} target="_blank" rel="noreferrer" style={{ color: SR.teal }}>{c.text || c.url}</a>
                    : (c.text || String(c))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PlanSummary({ planRow, patient }) {
  const [expandedRec, setExpandedRec] = useState(null);
  const [expandedPhase, setExpandedPhase] = useState(null);
  const [showProvider, setShowProvider] = useState(false);

  const data = planRow.plan_data || {};
  const plan = planRow.plan_output;
  const stage = journeyStage(patient.surgery_date);

  const timeline = useMemo(() => {
    if (!plan) return null;
    // Override the stale relative intake answer with the absolute date the
    // coach recorded; fall back to the intake answer when unscheduled.
    const weeksUntil = stage.weeksUntil ?? data.weeksUntil;
    try {
      return generateTimeline({ ...data, weeksUntil }, plan);
    } catch {
      return null;
    }
  }, [plan, data, stage.weeksUntil]);

  if (!plan) {
    return (
      <Card>
        <div style={{ fontWeight: 700, color: SR.navy, marginBottom: 6 }}>Assessment in progress</div>
        <div style={{ fontSize: 14, color: SR.textSecondary, lineHeight: 1.55 }}>
          The patient saved mid-assessment{planRow.current_step != null ? ` (step ${planRow.current_step + 1} of 6)` : ""}.
          Their readiness plan will appear here once the assessment is finished in the patient app.
        </div>
      </Card>
    );
  }

  const prog = computeProgress(planRow.progress, plan);
  const risk = (plan.riskLevel || "").toLowerCase();
  const riskStyle = RISK_STYLES[risk] || { color: SR.navy, bg: SR.lightBlue };
  const patientRecs = [...(plan.patient || [])].sort(
    (a, b) => (PRIORITY_ORDER[a.priority] ?? 3) - (PRIORITY_ORDER[b.priority] ?? 3)
  );
  const providerRecs = plan.provider || [];

  return (
    <div>
      {/* Summary strip */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 12, color: SR.muted, fontWeight: 600, marginBottom: 4 }}>RISK LEVEL</div>
            <Badge label={plan.riskLevel ? titleCase(plan.riskLevel) : "Not rated"} color={riskStyle.color} bg={riskStyle.bg} style={{ fontSize: 13 }} />
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontSize: 12, color: SR.muted, fontWeight: 600, marginBottom: 6 }}>
              PATIENT PROGRESS — {prog.done}/{prog.total} actions ({prog.pct}%)
            </div>
            <div style={{ background: SR.offWhite, borderRadius: 999, height: 10 }}>
              <div style={{ background: SR.teal, borderRadius: 999, height: 10, width: `${prog.pct}%`, transition: "width 0.3s" }} />
            </div>
          </div>
          <div style={{ fontSize: 12, color: SR.muted }}>
            Plan last updated {fmtDateTime(planRow.plan_updated_at)}
          </div>
        </div>
        {(plan.alerts || []).length > 0 && (
          <div style={{ marginTop: 16 }}>
            {plan.alerts.map((a, i) => (
              <div
                key={i}
                style={{
                  background: a.type === "danger" ? SR.dangerBg : SR.warningBg,
                  color: a.type === "danger" ? SR.danger : SR.warning,
                  borderRadius: 10, padding: "9px 14px", fontSize: 13, fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                {a.text}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Timeline */}
      {timeline && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4, flexWrap: "wrap", gap: 8 }}>
            <div style={{ fontWeight: 700, color: SR.navy, fontSize: 16 }}>Journey timeline</div>
            <div style={{ fontSize: 12, color: SR.muted }}>
              {patient.surgery_date
                ? `Computed from the scheduled surgery date (${fmtDate(patient.surgery_date)}, ${stage.daysUntil >= 0 ? `${stage.daysUntil} days out` : `${-stage.daysUntil} days post-op`})`
                : `No scheduled date on record — based on the intake answer (${data.weeksUntil || "?"} weeks)`}
            </div>
          </div>
          {timeline.map((phase, idx) => {
            const cards = (phase.cards || []).filter((c) => {
              try { return c.show(data, plan); } catch { return false; }
            });
            const isOpen = expandedPhase === phase.id;
            const current = idx === 0 && (stage.daysUntil === null || stage.daysUntil >= 0);
            return (
              <div key={phase.id} style={{ borderTop: idx > 0 ? `1px solid ${SR.borderLight}` : "none" }}>
                <button
                  type="button"
                  onClick={() => setExpandedPhase(isOpen ? null : phase.id)}
                  style={{
                    display: "flex", width: "100%", alignItems: "center", gap: 12,
                    background: "transparent", border: "none", cursor: "pointer",
                    padding: "11px 4px", textAlign: "left",
                  }}
                >
                  <Badge
                    label={phase.badge}
                    color={current ? SR.white : phase.dayOfSurgery ? SR.danger : SR.tealDark}
                    bg={current ? SR.teal : phase.dayOfSurgery ? SR.dangerBg : SR.tealLight}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: SR.navy }}>
                      {phase.title}
                      {current && <span style={{ color: SR.teal, fontSize: 12, marginLeft: 8 }}>current phase</span>}
                    </div>
                    <div style={{ fontSize: 12, color: SR.muted }}>{phase.timespan} · {cards.length} item{cards.length === 1 ? "" : "s"}</div>
                  </div>
                  <span style={{ color: SR.muted, fontSize: 13 }}>{isOpen ? "▴" : "▾"}</span>
                </button>
                {isOpen && (
                  <div style={{ padding: "0 4px 12px" }}>
                    <div style={{ fontSize: 13, color: SR.textSecondary, marginBottom: 10 }}>{phase.focus}</div>
                    {cards.map((c, i) => (
                      <div key={i} style={{ background: SR.offWhite, borderRadius: 10, padding: "10px 14px", marginBottom: 8 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: SR.navy }}>{c.domain} — {c.title}</div>
                        <div style={{ fontSize: 13, color: SR.textSecondary, lineHeight: 1.5, marginTop: 3 }}>{c.detail}</div>
                      </div>
                    ))}
                    {phase.milestone && (
                      <div style={{ fontSize: 13, color: phase.milestone.isSuccess ? SR.teal : SR.warning, fontWeight: 600, padding: "4px 2px" }}>
                        {phase.milestone.text}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      )}

      {/* Patient recommendations */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 700, color: SR.navy, fontSize: 16, marginBottom: 12 }}>
          Patient recommendations ({patientRecs.length})
        </div>
        {patientRecs.map((rec) => {
          const key = recKey(rec);
          return (
            <RecCard
              key={key}
              rec={rec}
              item={planRow.progress?.items?.[key]}
              expanded={expandedRec === key}
              onToggle={() => setExpandedRec(expandedRec === key ? null : key)}
            />
          );
        })}
      </Card>

      {/* Clinical / provider track */}
      <Card>
        <button
          type="button"
          onClick={() => setShowProvider(!showProvider)}
          style={{ display: "flex", width: "100%", justifyContent: "space-between", background: "transparent", border: "none", cursor: "pointer", padding: 0 }}
        >
          <span style={{ fontWeight: 700, color: SR.navy, fontSize: 16 }}>
            Clinical track — physician summary ({providerRecs.length})
          </span>
          <span style={{ color: SR.muted }}>{showProvider ? "▴" : "▾"}</span>
        </button>
        {showProvider && (
          <div style={{ marginTop: 12 }}>
            {providerRecs.map((rec) => {
              const key = `prov::${recKey(rec)}`;
              return (
                <RecCard
                  key={key}
                  rec={rec}
                  item={null}
                  expanded={expandedRec === key}
                  onToggle={() => setExpandedRec(expandedRec === key ? null : key)}
                />
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
