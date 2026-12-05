// Identity mode: the pseudonymous pilot stores initials/labels only.
// Set VITE_IDENTITY_MODE=full ONLY after running
// docs/SUPABASE_IDENTITY_MIGRATION.sql (Supabase HIPAA add-on + BAA required).
export const IDENTITY_MODE = import.meta.env.VITE_IDENTITY_MODE === "full";
