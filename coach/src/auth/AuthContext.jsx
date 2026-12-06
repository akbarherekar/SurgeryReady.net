import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

// session: undefined = loading, null = signed out, object = signed in
// coach:   undefined = loading, null = signed in but not provisioned/inactive
const AuthCtx = createContext({ session: undefined, coach: undefined, signOut: () => {} });

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined);
  const [coach, setCoach] = useState(undefined);

  useEffect(() => {
    if (!supabase) { setSession(null); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session === undefined ? undefined : session?.user?.id ?? null;

  useEffect(() => {
    if (userId === undefined) return; // session still loading
    if (!userId) { setCoach(null); return; }
    let cancelled = false;
    setCoach(undefined);
    // RLS only returns this row for active, provisioned coaches — a missing
    // row means "not provisioned or deactivated".
    supabase
      .from("coaches")
      .select("id, full_name, email, role, active")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        setCoach(error || !data ? null : data);
      });
    return () => { cancelled = true; };
  }, [userId]);

  const signOut = () => supabase?.auth.signOut();

  return <AuthCtx.Provider value={{ session, coach, signOut }}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  return useContext(AuthCtx);
}
