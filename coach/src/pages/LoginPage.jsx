import React, { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../auth/AuthContext";
import { SR } from "../shared/tokens";
import { Card, Button, Field, Input, ErrorText } from "../components/ui";

export default function LoginPage() {
  const { session } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const from = location.state?.from || "/";
  if (session) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!supabase) { setError("Supabase is not configured for this deployment."); return; }
    setBusy(true);
    setError("");
    setNotice("");
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setError("Sign-in failed. Check your email and password.");
      setBusy(false);
    }
    // On success the auth listener updates the session and the
    // <Navigate> above redirects back to the attempted page.
  };

  const forgotPassword = async () => {
    if (!supabase) { setError("Supabase is not configured for this deployment."); return; }
    if (!email) {
      setError("Enter your email above, then use the reset link again.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    // Response is deliberately the same whether or not the account exists.
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/reset-password",
    });
    setBusy(false);
    setNotice("If that email has a coach account, a password reset link is on its way. The link expires after about an hour.");
  };

  return (
    <div style={{ minHeight: "100vh", background: SR.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: SR.navy }}>
            SurgeryReady
            <span style={{ color: SR.teal }}> Coach</span>
          </div>
          <div style={{ fontSize: 14, color: SR.textSecondary, marginTop: 4 }}>
            Preop coach console
          </div>
        </div>
        <Card style={{ padding: 24 }}>
          <form onSubmit={submit}>
            <ErrorText>{error}</ErrorText>
            {notice && (
              <div style={{ background: SR.tealLight, color: SR.tealDark, borderRadius: 10, padding: "10px 14px", fontSize: 13, lineHeight: 1.5, marginBottom: 14 }}>
                {notice}
              </div>
            )}
            <Field label="Email" required>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </Field>
            <Field label="Password" required>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </Field>
            <Button type="submit" disabled={busy} style={{ width: "100%", marginTop: 6 }}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
            <button
              type="button"
              onClick={forgotPassword}
              disabled={busy}
              style={{
                display: "block", width: "100%", marginTop: 12, padding: 0,
                background: "none", border: "none", cursor: "pointer",
                color: SR.teal, fontWeight: 600, fontSize: 13, fontFamily: SR.font,
              }}
            >
              Forgot password?
            </button>
          </form>
        </Card>
        <div style={{ textAlign: "center", fontSize: 13, color: SR.muted, marginTop: 16, lineHeight: 1.5 }}>
          Accounts are provisioned by your administrator.
          <br />
          Contact them for access.
        </div>
      </div>
    </div>
  );
}
