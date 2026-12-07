import React from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { SR } from "../shared/tokens";
import { IDENTITY_MODE } from "../config";

const NAV = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/patients", label: "Patients" },
  { to: "/guidelines", label: "Guidelines" },
  { to: "/export", label: "Export" },
];

export default function Layout() {
  const { coach, signOut } = useAuth();

  return (
    <div style={{ minHeight: "100vh", background: SR.bg }}>
      <header style={{ background: SR.navy }}>
        <div
          style={{
            maxWidth: 1100, margin: "0 auto", padding: "6px 20px",
            display: "flex", alignItems: "center", gap: "4px 28px", minHeight: 58, flexWrap: "wrap",
          }}
        >
          <Link to="/" style={{ textDecoration: "none", fontSize: 17, fontWeight: 700, color: SR.white, whiteSpace: "nowrap" }}>
            SurgeryReady<span style={{ color: "#2ECC9B" }}> Coach</span>
          </Link>
          <nav style={{ display: "flex", gap: 4, flex: 1 }}>
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                style={({ isActive }) => ({
                  color: isActive ? SR.white : "rgba(255,255,255,0.72)",
                  background: isActive ? "rgba(255,255,255,0.12)" : "transparent",
                  textDecoration: "none",
                  fontSize: 14,
                  fontWeight: 600,
                  padding: "7px 14px",
                  borderRadius: 8,
                })}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div style={{ display: "flex", alignItems: "center", gap: 12, color: "rgba(255,255,255,0.85)", fontSize: 13 }}>
            <span>{coach?.full_name}</span>
            <button
              type="button"
              onClick={signOut}
              style={{
                background: "transparent", border: "1px solid rgba(255,255,255,0.35)",
                color: "rgba(255,255,255,0.85)", borderRadius: 8, padding: "5px 12px",
                fontSize: 13, cursor: "pointer",
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {!IDENTITY_MODE && (
        <div
          style={{
            background: SR.warningBg, borderBottom: `1px solid ${SR.border}`,
            color: SR.warning, fontSize: 13, fontWeight: 600,
            textAlign: "center", padding: "7px 16px",
          }}
        >
          Pseudonymous pilot — identify patients by initials or a short label only.
          Do not enter names, dates of birth, or medical record numbers.
        </div>
      )}

      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "26px 20px 60px" }}>
        <Outlet />
      </main>
    </div>
  );
}
