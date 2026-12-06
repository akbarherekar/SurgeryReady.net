import React from "react";
import { SR } from "../shared/tokens";

export const cardStyle = {
  background: SR.white,
  border: `1px solid ${SR.borderLight}`,
  borderRadius: 14,
  boxShadow: SR.cardShadow,
  padding: 20,
};

export function Card({ children, style }) {
  return <div style={{ ...cardStyle, ...style }}>{children}</div>;
}

export function Button({ children, onClick, variant = "primary", disabled, type = "button", small, style }) {
  const base = {
    border: "none",
    borderRadius: 10,
    cursor: disabled ? "default" : "pointer",
    fontWeight: 600,
    fontSize: small ? 13 : 14,
    padding: small ? "7px 14px" : "11px 20px",
    opacity: disabled ? 0.55 : 1,
  };
  const variants = {
    primary: { background: SR.teal, color: SR.white },
    secondary: { background: SR.white, color: SR.navy, border: `1px solid ${SR.border}` },
    danger: { background: SR.danger, color: SR.white },
    ghost: { background: "transparent", color: SR.textSecondary },
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={{ ...base, ...variants[variant], ...style }}>
      {children}
    </button>
  );
}

export function Chip({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: `1px solid ${active ? SR.teal : SR.border}`,
        background: active ? SR.tealLight : SR.white,
        color: active ? SR.tealDark : SR.textSecondary,
        borderRadius: 999,
        padding: "6px 14px",
        fontSize: 13,
        fontWeight: active ? 600 : 500,
        cursor: "pointer",
      }}
    >
      {label}
    </button>
  );
}

export function Badge({ label, color = SR.textSecondary, bg = SR.offWhite, style }) {
  return (
    <span
      style={{
        display: "inline-block",
        background: bg,
        color,
        borderRadius: 999,
        padding: "3px 10px",
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {label}
    </span>
  );
}

export function Field({ label, required, hint, children, style }) {
  return (
    <label style={{ display: "block", marginBottom: 14, ...style }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: SR.navy, marginBottom: 5 }}>
        {label}
        {required && <span style={{ color: SR.danger }}> *</span>}
      </div>
      {children}
      {hint && <div style={{ fontSize: 12, color: SR.muted, marginTop: 4 }}>{hint}</div>}
    </label>
  );
}

export const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 10,
  border: `1px solid ${SR.border}`,
  background: SR.white,
  color: SR.text,
  fontSize: 14,
  outline: "none",
};

export function Input(props) {
  return <input {...props} style={{ ...inputStyle, ...props.style }} />;
}

export function Select({ children, ...props }) {
  return (
    <select {...props} style={{ ...inputStyle, ...props.style }}>
      {children}
    </select>
  );
}

export function TextArea(props) {
  return <textarea {...props} style={{ ...inputStyle, minHeight: 120, resize: "vertical", lineHeight: 1.5, ...props.style }} />;
}

export function Modal({ open, title, onClose, children, width = 540, footer }) {
  if (!open) return null;
  return (
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
      style={{
        position: "fixed", inset: 0, background: "rgba(27,58,92,0.45)",
        display: "flex", alignItems: "flex-start", justifyContent: "center",
        padding: "60px 16px", zIndex: 100, overflowY: "auto",
      }}
    >
      <div style={{ ...cardStyle, width: "100%", maxWidth: width, padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ color: SR.navy, fontSize: 18, fontWeight: 700 }}>{title}</h3>
          <Button variant="ghost" small onClick={onClose} style={{ fontSize: 18, lineHeight: 1 }}>×</Button>
        </div>
        {children}
        {footer && <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ title, detail, children }) {
  return (
    <div style={{ textAlign: "center", padding: "48px 20px", color: SR.textSecondary }}>
      <div style={{ fontSize: 16, fontWeight: 600, color: SR.navy, marginBottom: 6 }}>{title}</div>
      {detail && <div style={{ fontSize: 14, maxWidth: 440, margin: "0 auto 16px" }}>{detail}</div>}
      {children}
    </div>
  );
}

export function Loading({ label = "Loading" }) {
  return <div style={{ padding: "40px 20px", textAlign: "center", color: SR.muted, fontSize: 14 }}>{label}…</div>;
}

export function ErrorText({ children }) {
  if (!children) return null;
  return (
    <div
      style={{
        background: SR.dangerBg, color: SR.danger, border: `1px solid ${SR.danger}22`,
        borderRadius: 10, padding: "10px 14px", fontSize: 13, marginBottom: 14,
      }}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, sub, actions }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
      <div>
        <h2 style={{ color: SR.navy, fontSize: 22, fontWeight: 700 }}>{title}</h2>
        {sub && <div style={{ color: SR.textSecondary, fontSize: 14, marginTop: 4 }}>{sub}</div>}
      </div>
      {actions && <div style={{ display: "flex", gap: 10, alignItems: "center" }}>{actions}</div>}
    </div>
  );
}
