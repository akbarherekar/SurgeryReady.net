import React, { useMemo, useState } from "react";
import { SR } from "../shared/tokens";
import { GUIDELINES, GUIDELINE_CATEGORIES } from "../data/guidelines";
import { Card, Chip, Input, EmptyState, PageHeader, Badge } from "../components/ui";

// UI per docs/GUIDELINES_PAGE.md: search + category chips + accordion cards.
// Content lives in src/data/guidelines.js — never add clinical text here.
export default function GuidelinesPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [openId, setOpenId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GUIDELINES.filter((g) => {
      if (category !== "all" && g.category !== category) return false;
      if (!q) return true;
      const hay = [g.title, g.summary, ...(g.keyPoints || []), ...(g.tags || [])].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [query, category]);

  const categoryLabel = (key) => GUIDELINE_CATEGORIES.find((c) => c.key === key)?.label || key;

  return (
    <div style={{ maxWidth: 820 }}>
      <PageHeader
        title="Clinical guidelines"
        sub="Quick reference for coaching conversations. Medication decisions always belong to the prescribing and anesthesia teams."
      />

      <Input
        placeholder="Search guidelines (drug, topic, tag)…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ marginBottom: 12 }}
      />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
        {GUIDELINE_CATEGORIES.map((c) => (
          <Chip key={c.key} label={c.label} active={category === c.key} onClick={() => setCategory(c.key)} />
        ))}
      </div>

      {filtered.length === 0 && (
        <Card><EmptyState title="No guidelines match" detail="Try a different term or category." /></Card>
      )}

      {filtered.map((g) => {
        const open = openId === g.id;
        return (
          <Card key={g.id} style={{ padding: 0, marginBottom: 10, overflow: "hidden" }}>
            <button
              type="button"
              onClick={() => setOpenId(open ? null : g.id)}
              style={{
                display: "flex", width: "100%", alignItems: "center", gap: 12,
                background: "transparent", border: "none", cursor: "pointer",
                padding: "15px 18px", textAlign: "left",
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: SR.navy }}>{g.title}</div>
                <div style={{ fontSize: 12, color: SR.muted, marginTop: 2 }}>
                  {categoryLabel(g.category)} · {g.source} · {g.updated}
                </div>
                {!open && (
                  <div style={{ fontSize: 13, color: SR.textSecondary, marginTop: 6, lineHeight: 1.5 }}>{g.summary}</div>
                )}
              </div>
              <span style={{ color: SR.muted, fontSize: 13 }}>{open ? "▴" : "▾"}</span>
            </button>
            {open && (
              <div style={{ padding: "0 18px 16px" }}>
                {g.urgencyNote && (
                  <div style={{ background: SR.dangerBg, color: SR.danger, borderRadius: 10, padding: "9px 14px", fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
                    {g.urgencyNote}
                  </div>
                )}
                <div style={{ fontSize: 14, color: SR.textSecondary, lineHeight: 1.55, marginBottom: 12 }}>{g.summary}</div>
                <ul style={{ paddingLeft: 20, marginBottom: 12 }}>
                  {g.keyPoints.map((kp, i) => (
                    <li key={i} style={{ fontSize: 13, color: SR.text, lineHeight: 1.6, marginBottom: 4 }}>{kp}</li>
                  ))}
                </ul>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {(g.tags || []).slice(0, 8).map((t) => (
                    <Badge key={t} label={t} color={SR.textSecondary} bg={SR.offWhite} />
                  ))}
                  <span style={{ flex: 1 }} />
                  {g.link && (
                    <a href={g.link} target="_blank" rel="noreferrer" style={{ fontSize: 13, fontWeight: 600, color: SR.teal }}>
                      View source ↗
                    </a>
                  )}
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
