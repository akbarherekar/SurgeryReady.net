import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { SR } from "../shared/tokens";
import { journeyStage, daysUntilSurgery } from "../shared/journey";
import { fmtDate } from "../shared/format";
import { fetchWorklist, fetchMyDrafts } from "../api";
import { Card, Badge, Loading, ErrorText, PageHeader, EmptyState } from "../components/ui";

function StatTile({ value, label, tone = SR.navy }) {
  return (
    <Card style={{ flex: 1, minWidth: 170, textAlign: "center", padding: "18px 12px" }}>
      <div style={{ fontSize: 32, fontWeight: 700, color: tone }}>{value}</div>
      <div style={{ fontSize: 13, color: SR.textSecondary, marginTop: 2 }}>{label}</div>
    </Card>
  );
}

function PatientRow({ r, right }) {
  const st = journeyStage(r.surgery_date);
  return (
    <Link
      to={`/patients/${r.id}`}
      style={{
        display: "flex", alignItems: "center", gap: 10, padding: "10px 4px",
        borderBottom: `1px solid ${SR.borderLight}`, textDecoration: "none", fontSize: 14,
      }}
    >
      <span style={{ fontWeight: 700, color: SR.navy, minWidth: 64 }}>{r.label}</span>
      <span style={{ color: SR.textSecondary, flex: 1 }}>{r.surgery_type || "—"}</span>
      <Badge label={st.label} color={st.color} bg={st.bg} />
      <span style={{ color: SR.textSecondary, fontSize: 13, minWidth: 92, textAlign: "right" }}>{right}</span>
    </Link>
  );
}

export default function DashboardPage() {
  const { coach } = useAuth();
  const [rows, setRows] = useState(null);
  const [drafts, setDrafts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchWorklist().then((r) => (r.error ? setError(r.error) : setRows(r.data)));
    fetchMyDrafts(coach.id).then((r) => { if (!r.error) setDrafts(r.data); });
  }, [coach.id]);

  const active = useMemo(
    () => (rows || []).filter((r) => !r.archived && r.status === "active"),
    [rows]
  );

  const upcoming = useMemo(
    () =>
      active
        .filter((r) => {
          const d = daysUntilSurgery(r.surgery_date);
          return d !== null && d >= 0 && d <= 14;
        })
        .sort((a, b) => a.surgery_date.localeCompare(b.surgery_date)),
    [active]
  );

  const noTouch = useMemo(
    () =>
      active
        .filter((r) => {
          const st = journeyStage(r.surgery_date);
          if (st.key === "post_op" || st.key === "completed") return false;
          if (!r.last_touch) return true;
          const d = daysUntilSurgery(r.last_touch); // negative = days ago
          return d !== null && d <= -14;
        })
        .sort((a, b) => (a.last_touch || "0").localeCompare(b.last_touch || "0")),
    [active]
  );

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!rows) return <Loading label="Loading dashboard" />;

  return (
    <div>
      <PageHeader
        title={`Welcome, ${(coach.full_name || "").split(" ")[0]}`}
        sub="Your caseload at a glance."
      />

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 24 }}>
        <StatTile value={active.length} label="Active patients" />
        <StatTile value={upcoming.length} label="Surgeries in 14 days" tone={upcoming.length ? SR.danger : SR.navy} />
        <StatTile value={noTouch.length} label="No touch in 14+ days" tone={noTouch.length ? SR.warning : SR.navy} />
        <StatTile value={drafts ? drafts.length : "…"} label="My unsigned drafts" tone={drafts && drafts.length ? SR.warning : SR.navy} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
        <Card>
          <div style={{ fontWeight: 700, color: SR.navy, marginBottom: 8 }}>Upcoming surgeries</div>
          {upcoming.length === 0 && <EmptyState title="None in the next 14 days" />}
          {upcoming.map((r) => {
            const d = daysUntilSurgery(r.surgery_date);
            return <PatientRow key={r.id} r={r} right={d === 0 ? "today" : `in ${d} day${d === 1 ? "" : "s"}`} />;
          })}
        </Card>

        <Card>
          <div style={{ fontWeight: 700, color: SR.navy, marginBottom: 8 }}>Needs a touchpoint</div>
          {noTouch.length === 0 && <EmptyState title="Everyone has a recent touch" />}
          {noTouch.map((r) => (
            <PatientRow key={r.id} r={r} right={r.last_touch ? `last ${fmtDate(r.last_touch)}` : "never"} />
          ))}
        </Card>

        <Card>
          <div style={{ fontWeight: 700, color: SR.navy, marginBottom: 8 }}>My unsigned drafts</div>
          {(!drafts || drafts.length === 0) && <EmptyState title="No open drafts" detail="Signed notes are what billing exports." />}
          {(drafts || []).map((d) => (
            <Link
              key={d.id}
              to={`/patients/${d.patient_id}?tab=encounters`}
              style={{
                display: "flex", alignItems: "center", gap: 10, padding: "10px 4px",
                borderBottom: `1px solid ${SR.borderLight}`, textDecoration: "none", fontSize: 14,
              }}
            >
              <span style={{ fontWeight: 700, color: SR.navy, minWidth: 64 }}>{d.patients?.label || "—"}</span>
              <span style={{ color: SR.textSecondary, flex: 1 }}>DOS {fmtDate(d.date_of_service)} · {d.minutes} min</span>
              <Badge label="Draft" color={SR.warning} bg={SR.warningBg} />
            </Link>
          ))}
        </Card>
      </div>
    </div>
  );
}
