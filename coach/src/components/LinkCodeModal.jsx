import React, { useState } from "react";
import { SR } from "../shared/tokens";
import { isValidCodeFormat, hashCode } from "../shared/accessCode";
import { linkPatientCode } from "../api";
import { Modal, Button, Field, Input, ErrorText } from "./ui";

// The plaintext SR code is hashed in the browser (SHA-256) and only the
// hash is sent — the console never stores or transmits the code itself.
export default function LinkCodeModal({ open, onClose, patientId, onLinked }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => { setCode(""); setError(""); onClose(); };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!isValidCodeFormat(code)) {
      setError("That does not look like a valid access code. Codes look like SR-XXXX-XXXX-XXXX.");
      return;
    }
    setBusy(true);
    const hash = await hashCode(code);
    const { data, error: err } = await linkPatientCode(patientId, hash);
    setBusy(false);
    if (err) { setError(err); return; }
    if (!data) {
      setError("No saved plan found for that code. Check the code, and make sure the plan was saved in the patient app.");
      return;
    }
    setCode("");
    onLinked();
  };

  return (
    <Modal open={open} title="Link access code" onClose={close} width={460}>
      <form onSubmit={submit}>
        <p style={{ fontSize: 14, color: SR.textSecondary, lineHeight: 1.55, marginBottom: 16 }}>
          Enter the patient's SurgeryReady access code to connect their saved
          readiness plan and progress to this record. The code is hashed in
          your browser — the console never stores the code itself.
        </p>
        <ErrorText>{error}</ErrorText>
        <Field label="Access code" required>
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="SR-XXXX-XXXX-XXXX"
            autoFocus
            style={{ fontFamily: "monospace", letterSpacing: "0.06em" }}
          />
        </Field>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? "Linking…" : "Link plan"}</Button>
        </div>
      </form>
    </Modal>
  );
}
