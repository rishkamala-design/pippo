"use client";
import Link from "next/link";
import { useState } from "react";
import Pippo from "@/components/Pippo";
import PixelBubble from "@/components/PixelBubble";
import { useApp } from "@/lib/store";
import { BADGES, STAGES, xpForLevel } from "@/lib/game";

export default function Home() {
  const { s, celebration, justWorkedOut, clearCelebration } = useApp();
  const [later, setLater] = useState(false);
  const level = s.level;
  const prev = level > 1 ? xpForLevel(level - 1) : 0;
  const pct = Math.min(100, ((s.xp - prev) / (xpForLevel(level) - prev)) * 100);
  const checkedIn = !!s.checkIn;
  const go = checkedIn ? "/workout" : "/check-in";

  // Pippo starts every visit by asking if you are ready. He is excited (and lifting) until you answer.
  const line = justWorkedOut ? "Woof! Great workout! I'm so proud of you!" : later ? "Okay! I'll be right here when you're ready." : checkedIn ? "You're checked in. Ready to move?" : "Are you ready to workout?";
  const mood = justWorkedOut ? "cheering" : later ? "calm" : "excited";

  return (
    <div className="stack" style={{ gap: 20 }}>
      {celebration && (
        <div role="status" className="pop card card-yellow row-between">
          <p style={{ margin: 0 }}>{celebration}</p>
          <button className="btn btn-sm" onClick={clearCelebration}>Got it</button>
        </div>
      )}

      <section className="stack center lift-in" style={{ gap: 4 }}>
        <PixelBubble text={line} />
        <Pippo stage={s.stage} expression={mood} lifting={mood === "excited"} size={228} />
        <p className="display" style={{ fontSize: 10, margin: "8px 0 0" }}>{STAGES[s.stage]} · Level {level}</p>
      </section>

      {!justWorkedOut && !later && (
        <div className="row wrap" style={{ justifyContent: "center" }}>
          <Link href={go} className="btn">Yes, let&apos;s go!</Link>
          <button className="btn btn-soft" onClick={() => setLater(true)}>Not yet</button>
        </div>
      )}
      {(later || justWorkedOut) && (
        <div className="row wrap" style={{ justifyContent: "center" }}>
          <Link href={go} className="btn">{checkedIn ? "Today's session" : "Check in"}</Link>
        </div>
      )}

      <section className="card">
        <div className="row-between"><span className="display" style={{ fontSize: 11 }}>{s.xp} XP</span><span className="mute small">next level at {xpForLevel(level)}</span></div>
        <div className="meter" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Level progress"><i style={{ width: `${pct}%` }} /></div>
      </section>

      <section className="grid2">
        <div className="card"><p className="num-big">{s.streak}</p><p className="mute small">day streak</p></div>
        <div className="card"><p className="num-big">{s.restTokens}</p><p className="mute small">rest tokens. They cover missed days.</p></div>
      </section>

      <section className="card">
        <div className="row-between">
          <h2>Badges</h2>
          <Link href="/rewards" className="btn btn-pink btn-sm">Prizes</Link>
        </div>
        {s.badges.length === 0 ? <p className="mute" style={{ marginTop: 8 }}>Check in once to unlock your first.</p> : (
          <ul className="row wrap" style={{ listStyle: "none", padding: 0, margin: "10px 0 0" }}>{s.badges.map((b) => <li key={b} className="tag tag-yellow">{BADGES[b] ?? b}</li>)}</ul>
        )}
      </section>
    </div>
  );
}
