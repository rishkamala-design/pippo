"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { api } from "./api";
import { CheckIn } from "./game";
import Login from "@/components/Login";
import Landing from "@/components/Landing";
import TopBar from "@/components/TopBar";
import { StickerRails } from "@/components/Stickers";

export type LoggedFood = { id: string; name: string; kcal: number; protein?: number };
export type State = {
  xp: number; level: number; stage: number; streak: number; restTokens: number; lastActive: string | null;
  badges: string[]; checkIn: CheckIn | null; foods: LoggedFood[];
};
/** A food found on the web. Values are per 100 g; the amount the person ate is applied when they log it. */
export type WebFood = { source: string; name: string; brand?: string; serving?: string; calories: number; protein: number; carbs: number; fat: number };
export type WebLog = { name: string; source: string; grams: number; calories: number; protein: number; carbs: number; fat: number };

const Ctx = createContext<{
  s: State; celebration?: string; justWorkedOut: boolean;
  saveCheckIn: (c: CheckIn) => Promise<void>;
  completeWorkout: (id: string, rating: number) => Promise<void>;
  logFood: (foodId: number) => Promise<void>;
  logWebFood: (f: WebLog) => Promise<void>;
  removeFood: (logId: string) => Promise<void>;
  refresh: () => Promise<void>;
  clearCelebration: () => void;
} | null>(null);

export function Provider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [s, setS] = useState<State | null>(null);
  const [celebration, setCelebration] = useState<string>();
  const [justWorkedOut, setJustWorkedOut] = useState(false);
  const [error, setError] = useState<string>();
  const [auth, setAuth] = useState<null | "in" | "up">(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, sess) => setSession(sess));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setS(null); return; }
    setAuth(null);
    api<State>("/api/state").then(setS).catch((e) => setError(e.message));
  }, [session]);

  const signOut = () => { supabase.auth.signOut(); };

  if (session === undefined) return null;

  // Signed out: top bar with a Sign in button in the corner, plus the landing screen.
  if (!session) return (
    <>
      <TopBar onSignIn={() => setAuth("in")} onSignOut={signOut} />
      <StickerRails />
      <Landing onSignIn={() => setAuth("in")} onSignUp={() => setAuth("up")} />
      {auth && <Login initialMode={auth} onClose={() => setAuth(null)} />}
    </>
  );
  if (!s) return (
    <>
      <TopBar email={session.user.email} onSignIn={() => {}} onSignOut={signOut} />
      <p className="display" style={{ padding: 32, fontSize: 14 }}>{error ?? "Loading..."}</p>
    </>
  );

  const guard = async (fn: () => Promise<void>) => { setError(undefined); try { await fn(); } catch (e) { setError((e as Error).message); } };
  const post = <T,>(path: string, body: unknown) => api<T>(path, { method: "POST", body: JSON.stringify(body) });

  const value = {
    s, celebration, justWorkedOut,
    saveCheckIn: (c: CheckIn) => guard(async () => setS(await post<State>("/api/check-in", c))),
    completeWorkout: (id: string, rating: number) => guard(async () => {
      const r = await post<{ state: State; message: string }>(`/api/workouts/${id}/complete`, { rating });
      setS(r.state); setCelebration(r.message); setJustWorkedOut(true);
    }),
    logFood: (foodId: number) => guard(async () => setS(await post<State>("/api/food/log", { food_id: foodId }))),
    logWebFood: (f: WebLog) => guard(async () => setS(await post<State>("/api/food/log-web", f))),
    removeFood: (logId: string) => guard(async () => setS(await api<State>(`/api/food/log/${logId}`, { method: "DELETE" }))),
    refresh: () => guard(async () => setS(await api<State>("/api/state"))),
    clearCelebration: () => setCelebration(undefined),
  };
  return (
    <Ctx.Provider value={value}>
      <TopBar email={session.user.email} onSignIn={() => {}} onSignOut={signOut} />
      <StickerRails />
      {error && <p role="alert" className="error-bar">{error}</p>}
      {children}
    </Ctx.Provider>
  );
}
export const useApp = () => { const c = useContext(Ctx); if (!c) throw new Error("Provider missing"); return c; };
