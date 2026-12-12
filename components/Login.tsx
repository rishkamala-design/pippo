"use client";
import { useEffect, useState } from "react";
import Pippo from "./Pippo";
import { supabase } from "@/lib/supabase";

/** Sign in / sign up as a pixel dialog. Same Supabase calls as before, just a new look. */
export default function Login({ initialMode = "in", onClose }: { initialMode?: "in" | "up"; onClose: () => void }) {
  const [mode, setMode] = useState<"in" | "up">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    const { data, error } = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    if (error) setMsg(error.message);
    else if (mode === "up" && !data.session) setMsg("Check your email to confirm your account, then sign in.");
    setBusy(false);
  }

  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal card" role="dialog" aria-modal="true" aria-label={mode === "in" ? "Sign in" : "Create account"}>
        <div className="row-between">
          <h1>{mode === "in" ? "Sign in" : "Join Pippo"}</h1>
          <button className="chip" onClick={onClose} aria-label="Close">X</button>
        </div>
        <div className="row center" style={{ justifyContent: "center", margin: "8px 0" }}><Pippo expression="cheering" size={114} /></div>
        <form onSubmit={submit} className="stack" style={{ gap: 10 }}>
          <label><span className="sr-only">Email</span>
            <input className="field" type="email" required autoFocus placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label><span className="sr-only">Password</span>
            <input className="field" type="password" required minLength={12} placeholder="Password (12+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          {msg && <p role="alert" style={{ color: "var(--pink)", margin: 0 }}>{msg}</p>}
          <button className="btn btn-block" disabled={busy}>{busy ? "..." : mode === "in" ? "Sign in" : "Create account"}</button>
        </form>
        <button className="chip" style={{ marginTop: 10 }} onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>
          {mode === "in" ? "New here? Create account" : "Have an account? Sign in"}
        </button>
      </div>
    </div>
  );
}
