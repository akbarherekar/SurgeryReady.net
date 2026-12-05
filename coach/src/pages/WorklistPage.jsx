import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { SR } from "../shared/tokens";
import { journeyStage, JOURNEY_STAGE_OPTIONS } from "../shared/journey";
import { fmtDate } from "../shared/format";
import { fetchWorklist, fetchTeams } from "../api";
import { Card, Button, Badge, Input, Select, Chip, EmptyState, Loading, ErrorText, PageHeader } from "../components/ui";

const COLS = "minmax(110px, 1.2fr) 1fr 1fr 1.4fr 110px 130px 70px 100px";

export default function WorklistPage() {
  const { coach } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [teams, setTeams] = useState([]);
  const [error, setError] = useState("");
  const [params, setParams] = useSearchParams();

  const team = params.get("team") || "";
  const mine = params.get("coach") === "me";
  const stage = params.get("stage") || "";
  const status = params.get("status") || "active";
  const q = (params.get("q") || "").toLowerCase();

  useEffect(() => {
    fetchWorklist().then((r) => (r.error ? setError(r.error) : setRows(r.data)));
    fetchTeams().then((r) => setTeams(r.data || []));
  }, []);

  const setParam = (key, value) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value); else p.delete(key);
    setParams(p, { replace: true });
  };

  const filtered = useMemo(() => {
    if (!rows) return [];
    return rows
      .filter((r) => {
        if (r.archived) return false;
        if (status && r.status !== status) return false;
        if (team && r.team_id !== team) return false;
        if (mine && r.assigned_coach_id !== coach.id) return false;
        if (stage && journeyStage(r.surgery_date).key !== stage) return false;
        if (q && !`${r.label} ${r.surgery_type || ""} ${r.team_name || ""} ${r.coach_name || ""}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (!a.surgery_date && !b.surgery_date) return a.label.localeCompare(b.label);
        if (!a.surgery_date) return 1;
        if (!b.surgery_date) return -1;
        return a.surgery_date.localeCompare(b.surgery_date);
      });
  }, [rows, team, mine, stage, status, q, coach.id]);

  const headerCell = { fontSize: 12, fontWeight: 700, color: SR.muted, textTransform: "uppercase", letterSpacing: "0.04em" };

  return (
    <div>
      <PageHeader
        title="Patients"
        sub="Your worklist: patients assigned to you or to one of your teams."
        actions={<Button onClick={() => navigate("/patients/new")}>New patient</Button>}
      />

      <Card style={{ padding: 14, marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <Input
            placeholder="Search label, surgery, team…"
            value={params.get("q") || ""}
            onChange={(e) => setParam("q", e.target.value)}
            style={{ maxWidth: 240 }}
          />
          <Select value={team} onChange={(e) => setParam("team", e.target.value)} style={{ maxWidth: 170 }}>
            <option value="">All teams</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <Select value={stage} onChange={(e) => setParam("stage", e.target.value)} style={{ maxWidth: 180 }}>
            <option value="">All stages</option>
            {JOURNEY_STAGE_OPTIONS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </Select>
          <Select value={status} onChange={(e) => setParam("status", e.target.value)} style={{ maxWidth: 150 }}>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="">Any status</option>
          </Select>
          <Chip label="Assigned to me" active={mine} onClick={() => setParam("coach", mine ? "" : "me")} />
        </div>
      </Card>

      <ErrorText>{error}</ErrorText>
      {!rows && !error && <Loading label="Loading patients" />}

      {rows && (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <div style={{ minWidth: 900 }}>
              <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 12, padding: "12px 18px", borderBottom: `1px solid ${SR.borderLight}`, background: SR.offWhite }}>
                <div style={headerCell}>Patient</div>
                <div style={headerCell}>Team</div>
                <div style={headerCell}>Coach</div>
                <div style={headerCell}>Surgery</div>
                <div style={headerCell}>Date</div>
                <div style={headerCell}>Stage</div>
                <div style={headerCell}>Plan</div>
                <div style={headerCell}>Last touch</div>
              </div>
              {filtered.map((r) => {
                const st = journeyStage(r.surgery_date);
                return (
                  <Link
                    key={r.id}
                    to={`/patients/${r.id}`}
                    style={{
                      display: "grid", gridTemplateColumns: COLS, gap: 12,
                      padding: "13px 18px", borderBottom: `1px solid ${SR.borderLight}`,
                      textDecoration: "none", fontSize: 14, color: SR.text, alignItems: "center",
                    }}
                  >
                    <div style={{ fontWeight: 700, color: SR.navy }}>
                      {r.label}
                      {r.draft_count > 0 && (
                        <Badge label={`${r.draft_count} draft${r.draft_count > 1 ? "s" : ""}`} color={SR.warning} bg={SR.warningBg} style={{ marginLeft: 8 }} />
                      )}
                    </div>
                    <div style={{ color: SR.textSecondary }}>{r.team_name || "—"}</div>
                    <div style={{ color: SR.textSecondary }}>{r.coach_name || "—"}</div>
                    <div style={{ color: SR.textSecondary }}>{r.surgery_type || "—"}</div>
                    <div>{fmtDate(r.surgery_date)}</div>
                    <div><Badge label={st.label} color={st.color} bg={st.bg} /></div>
                    <div style={{ fontSize: 13, color: r.plan_linked ? SR.teal : SR.muted, fontWeight: 600 }}>
                      {r.plan_linked ? "Linked" : "—"}
                    </div>
                    <div style={{ color: SR.textSecondary, fontSize: 13 }}>{fmtDate(r.last_touch)}</div>
                  </Link>
                );
              })}
              {filtered.length === 0 && (
                <EmptyState
                  title="No patients match"
                  detail={rows.length === 0
                    ? "Your worklist is empty. Create a patient, or ask your administrator to assign you to a team."
                    : "Try clearing a filter."}
                >
                  {rows.length === 0 && <Button onClick={() => navigate("/patients/new")}>New patient</Button>}
                </EmptyState>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
