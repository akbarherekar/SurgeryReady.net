import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../auth/AuthContext";
import { SR } from "../shared/tokens";
import { Card, Button, Field, Input, ErrorText, Loading } from "../components/ui";

// Landing page for Supabase password-recovery links
// (resetPasswordForEmail redirects here with a recovery token in the URL
// hash; the Supabase client turns that into a session automatically).
// With a session it doubles as a plain "change my password" page.
export default function ResetPasswordPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const shell = (children) => (
    <div style={{ minHeight: "100vh", background: SR.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: SR.navy }}>
            SurgeryReady
            <span style={{ color: SR.teal }}> Coach</span>
          </div>
          <div style={{ fontSize: 14, color: SR.textSecondary, marginTop: 4 }}>
            Set a new password
          </div>
        </div>
        <Card style={{ padding: 24 }}>{children}</Card>
      </div>
    </div>
  );

  if (!supabase) {
    return shell(
      <div style={{ fontSize: 14, color: SR.textSecondary, lineHeight: 1.6 }}>
        Supabase is not configured for this deployment.
      </div>
    );
  }
  if (session === undefined) {
    return shell(<Loading label="Checking your reset link" />);
  }
  if (!session) {
    return shell(
      <div style={{ fontSize: 14, color: SR.textSecondary, lineHeight: 1.6 }}>
        This reset link is invalid or has expired.
        <br />
        Request a new one from the{" "}
        <Link to="/login" style={{ color: SR.teal, fontWeight: 600 }}>
          sign-in page
        </Link>
        .
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) {
      setError(err.message || "Could not update the password. The link may have expired — request a new one.");
      setBusy(false);
      return;
    }
    navigate("/", { replace: true });
  };

  return shell(
    <form onSubmit={submit}>
      <div style={{ fontSize: 13, color: SR.textSecondary, marginBottom: 14, lineHeight: 1.5 }}>
        Signed in as <strong style={{ color: SR.text }}>{session.user?.email}</strong>. Choose a new password for this account.
      </div>
      <ErrorText>{error}</ErrorText>
      <Field label="New password" required>
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          required
        />
      </Field>
      <Field label="Confirm new password" required>
        <Input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
        />
      </Field>
      <Button type="submit" disabled={busy} style={{ width: "100%", marginTop: 6 }}>
        {busy ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
