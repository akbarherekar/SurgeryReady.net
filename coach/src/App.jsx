import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { supabase } from "./supabaseClient";
import { SR } from "./shared/tokens";
import { Card, Button, Loading } from "./components/ui";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import WorklistPage from "./pages/WorklistPage";
import NewPatientPage from "./pages/NewPatientPage";
import PatientPage from "./pages/PatientPage";
import GuidelinesPage from "./pages/GuidelinesPage";
import ExportPage from "./pages/ExportPage";

function CenterNotice({ title, detail, children }) {
  return (
    <div style={{ minHeight: "100vh", background: SR.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <Card style={{ maxWidth: 440, textAlign: "center", padding: 28 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: SR.navy, marginBottom: 8 }}>{title}</div>
        <div style={{ fontSize: 14, color: SR.textSecondary, lineHeight: 1.55, marginBottom: children ? 18 : 0 }}>{detail}</div>
        {children}
      </Card>
    </div>
  );
}

function RequireAuth() {
  const { session, coach, signOut } = useAuth();
  const location = useLocation();

  if (!supabase) {
    return (
      <CenterNotice
        title="Configuration required"
        detail="Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in coach/.env (same values as the patient app), then restart the dev server."
      />
    );
  }
  if (session === undefined || (session && coach === undefined)) {
    return <CenterNotice title="SurgeryReady Coach" detail={<Loading label="Signing you in" />} />;
  }
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (!coach) {
    return (
      <CenterNotice
        title="Account not provisioned"
        detail="Your sign-in works, but this account has not been set up as a coach, or it has been deactivated. Contact your administrator."
      >
        <Button variant="secondary" onClick={signOut}>Sign out</Button>
      </CenterNotice>
    );
  }
  return <Layout />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/patients" element={<WorklistPage />} />
            <Route path="/patients/new" element={<NewPatientPage />} />
            <Route path="/patients/:id" element={<PatientPage />} />
            <Route path="/guidelines" element={<GuidelinesPage />} />
            <Route path="/export" element={<ExportPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
