"use client";
import Link from "next/link";
import Sprite from "./Sprite";
import { dumbbell } from "@/lib/sprites";

/** Always visible. Sign in lives in the top-right corner; once signed in it becomes your name + sign out. */
export default function TopBar({ email, onSignIn, onSignOut }: { email?: string | null; onSignIn: () => void; onSignOut: () => void }) {
  return (
    <header className="topbar">
      <Link href="/" className="logo" aria-label="Pippo home">
        <Sprite grid={dumbbell()} scale={2} />
        <span>PIPPO</span>
      </Link>
      {email ? (
        <div className="row">
          <span className="who" title={email}>{email.split("@")[0]}</span>
          <button className="btn btn-soft btn-sm" onClick={onSignOut}>Sign out</button>
        </div>
      ) : (
        <button className="btn btn-sm" onClick={onSignIn}>Sign in</button>
      )}
    </header>
  );
}
