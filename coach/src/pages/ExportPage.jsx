import React, { useEffect, useState } from "react";
import { SR } from "../shared/tokens";
import { fmtDate, todayISO, buildCsv, downloadFile } from "../shared/format";
import { fetchSignedEncounters, logBillingExport } from "../api";
import { Card, Button, Field, Input, Loading, ErrorText, EmptyState, PageHeader, Badge } from "../components/ui";

function firstOfMonthISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

// Note bodies are deliberately NOT exported — billing needs the metadata,
// and keeping note text out of spreadsheets limits where it travels.
const COLUMNS = [
  { label: "date_of_service", value: (r) => r.date_of_service },
  { label: "patient_label", value: (r) => r.patients?.label || "" },
  { label: "surgery_type", value: (r) => r.patients?.surgery_type || "" },
  { label: "surgery_date", value: (r) => r.patients?.surgery_date || "" },
  { label: "contact_type", value: (r) => r.contact_type },
  { label: "minutes", value: (r) => r.minutes },
  { label: "cpt_code", value: (r) => r.cpt_code || "" },
  { label: "coach_name", value: (r) => r.coaches?.full_name || "" },
  { label: "status", value: (r) => r.status },
  { label: "signed_at", value: (r) => r.signed_at || "" },
  { label: "is_addendum", value: (r) => (r.addendum_to ? "yes" : "no") },
  { label: "encounter_id", value: (r) => r.id },
];

export default function ExportPage() {
  const [from, setFrom] = useState(firstOfMonthISO());
  const [to, setTo] = useState(todayISO());
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const run = async (f = from, t = to) => {
    setLoading(true);
    setError("");
    const r = await fetchSignedEncounters(f, t);
    setLoading(false);
    if (r.error) { setError(r.error); return; }
    setRows(r.data);
  };

  useEffect(() => { run(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const download = () => {
    if (!rows || rows.length === 0) return;
    const csv = buildCsv(COLUMNS, rows);
    downloadFile(`surgeryready-billing_${from}_to_${to}.csv`, csv);
    logBillingExport(from, to, rows.length); // audit trail
  };

  const totalMinutes = (rows || []).reduce((sum, r) => sum + (r.minutes || 0), 0);

  return (
    <div>
      <PageHeader
        title="Billing export"
        sub="Signed encounters only — drafts never export. The CSV holds billing metadata, not note text."
      />

      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap" }}>
          <Field label="From" style={{ marginBottom: 0 }}>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To" style={{ marginBottom: 0 }}>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Button variant="secondary" onClick={() => run()} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </Button>
          <span style={{ flex: 1 }} />
          <Button onClick={download} disabled={!rows || rows.length === 0}>
            Download CSV ({rows ? rows.length : 0} rows)
          </Button>
        </div>
      </Card>

      <ErrorText>{error}</ErrorText>
      {!rows && !error && <Loading label="Loading signed encounters" />}

      {rows && (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "12px 18px", borderBottom: `1px solid ${SR.borderLight}`, fontSize: 13, color: SR.textSecondary }}>
            {rows.length} signed encounter{rows.length === 1 ? "" : "s"} · {totalMinutes} total minutes · {fmtDate(from)} – {fmtDate(to)}
          </div>
          {rows.length === 0 && (
            <EmptyState title="No signed encounters in this range" detail="Sign drafts from each patient's Encounters tab to make them exportable." />
          )}
          {rows.length > 0 && (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 760 }}>
                <thead>
                  <tr style={{ background: SR.offWhite, textAlign: "left" }}>
                    {["DOS", "Patient", "Surgery", "Contact", "Min", "CPT", "Coach", "Type"].map((h) => (
                      <th key={h} style={{ padding: "9px 14px", color: SR.muted, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} style={{ borderTop: `1px solid ${SR.borderLight}` }}>
                      <td style={{ padding: "9px 14px", whiteSpace: "nowrap" }}>{fmtDate(r.date_of_service)}</td>
                      <td style={{ padding: "9px 14px", fontWeight: 600, color: SR.navy }}>{r.patients?.label || "—"}</td>
                      <td style={{ padding: "9px 14px", color: SR.textSecondary }}>{r.patients?.surgery_type || "—"}</td>
                      <td style={{ padding: "9px 14px" }}>{r.contact_type}</td>
                      <td style={{ padding: "9px 14px" }}>{r.minutes}</td>
                      <td style={{ padding: "9px 14px" }}>{r.cpt_code || "—"}</td>
                      <td style={{ padding: "9px 14px", color: SR.textSecondary }}>{r.coaches?.full_name || "—"}</td>
                      <td style={{ padding: "9px 14px" }}>
                        {r.addendum_to ? <Badge label="Addendum" color={SR.navy} bg={SR.lightBlue} /> : "Note"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
