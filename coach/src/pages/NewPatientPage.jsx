import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { IDENTITY_MODE } from "../config";
import { createPatient, upsertIdentity } from "../api";
import { Card, PageHeader } from "../components/ui";
import PatientForm from "../components/PatientForm";

export default function NewPatientPage() {
  const { coach } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async (fields, identity) => {
    setSaving(true);
    setError("");
    const { data, error: err } = await createPatient({ ...fields, created_by: coach.id });
    if (err) {
      setError(err);
      setSaving(false);
      return;
    }
    if (IDENTITY_MODE && identity && Object.values(identity).some((v) => v)) {
      await upsertIdentity(data.id, identity);
    }
    navigate(`/patients/${data.id}`, { replace: true });
  };

  return (
    <div style={{ maxWidth: 680 }}>
      <PageHeader
        title="New patient"
        sub="Create the coaching record first. Link the SurgeryReady access code afterward, from the patient's chart."
      />
      <Card>
        <PatientForm
          defaultCoachId={coach.id}
          onSave={handleSave}
          onCancel={() => navigate(-1)}
          saving={saving}
          error={error}
        />
      </Card>
    </div>
  );
}
