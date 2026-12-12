"use client";
import { useEffect, useMemo, useState } from "react";
import Pippo from "@/components/Pippo";
import PixelBubble from "@/components/PixelBubble";
import { api } from "@/lib/api";
import { Week, DayStat } from "@/lib/game";

// Example week shown until you have real workouts, so the charts are never empty.
const SAMPLE: Week = {
  count: 8, xp: 312, days: ["Monday", "Wednesday", "Thursday", "Friday", "Saturday"], moods: { energized: 3, happy: 3, calm: 2 },
  best: { type: "energetic", avg: 4.6 }, prevCount: 5, prevXp: 190, streak: 5,
  daily: [
    { date: "", day: "Mon", workouts: 1, minutes: 20, xp: 40, rating: 4 },
    { date: "", day: "Tue", workouts: 0, minutes: 0, xp: 0, rating: null },
    { date: "", day: "Wed", workouts: 2, minutes: 45, xp: 85, rating: 5 },
    { date: "", day: "Thu", workouts: 1, minutes: 15, xp: 35, rating: 3 },
    { date: "", day: "Fri", workouts: 1, minutes: 30, xp: 50, rating: 4 },
    { date: "", day: "Sat", workouts: 2, minutes: 50, xp: 90, rating: 5 },
    { date: "", day: "Sun", workouts: 0, minutes: 0, xp: 0, rating: null },
  ],
};

const tone = (r: number | null) => (r == null ? "#3b3166" : r >= 4 ? "var(--mint)" : r === 3 ? "var(--yellow)" : "var(--pink)");

function Bars({ daily }: { daily: DayStat[] }) {
  const max = Math.max(30, ...daily.map((d) => d.minutes));
  return (
    <div className="chart" role="img" aria-label={daily.map((d) => `${d.day}: ${d.minutes} minutes`).join(", ")}>
      {daily.map((d) => {
        const blocks = Math.max(d.minutes ? 1 : 0, Math.round((d.minutes / max) * 11));
        return (
          <div key={d.day} className="col">
            {d.rating != null && d.rating >= 4 && <span aria-hidden style={{ color: "var(--yellow)", fontSize: 18, lineHeight: 1 }}>*</span>}
            {d.minutes === 0 && <div className="cblock" style={{ background: "#3b3166", height: 4 }} />}
            {Array.from({ length: blocks }).map((_, i) => <div key={i} className="cblock" style={{ background: tone(d.rating), boxShadow: "inset 0 -3px 0 rgba(0,0,0,.25)" }} />)}
            <span className="daylabel">{d.day}</span>
          </div>
        );
      })}
    </div>
  );
}

function FeltLine({ daily }: { daily: DayStat[] }) {
  const W = 300, H = 110, pad = 14;
  const pts = daily.map((d, i) => ({ x: pad + (i * (W - pad * 2)) / (daily.length - 1), y: d.rating == null ? null : H - pad - ((d.rating - 1) / 4) * (H - pad * 2), d }));
  const have = pts.filter((p) => p.y != null) as { x: number; y: number; d: DayStat }[];
  return (
    <svg viewBox={`0 0 ${W} ${H + 18}`} width="100%" shapeRendering="crispEdges" role="img" aria-label="How each session felt, out of 5">
      {[1, 3, 5].map((v) => { const y = H - pad - ((v - 1) / 4) * (H - pad * 2); return <g key={v}><line x1={pad} x2={W - pad} y1={y} y2={y} stroke="#6d52d8" strokeDasharray="4 4" /><text x="0" y={y + 4} fill="#b9acdf" fontSize="10" fontFamily="monospace">{v}</text></g>; })}
      <polyline points={have.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#ff6fb5" strokeWidth="3" />
      {have.map((p) => <rect key={p.d.day} x={p.x - 5} y={p.y - 5} width="10" height="10" fill="#ffd84a" stroke="#2b1a4f" strokeWidth="2" />)}
      {pts.map((p) => <text key={p.d.day} x={p.x} y={H + 12} fill="#b9acdf" fontSize="9" textAnchor="middle" fontFamily="monospace">{p.d.day}</text>)}
    </svg>
  );
}

export default function Summary() {
  const [real, setReal] = useState<Week | null | undefined>(undefined);
  const [sample, setSample] = useState<boolean | null>(null);
  useEffect(() => { api<Week>("/api/summary/weekly").then(setReal).catch(() => setReal(null)); }, []);
  const hasReal = !!real && real.count > 0;
  const useSample = sample ?? !hasReal;
  const w = useSample ? SAMPLE : real!;

  const insight = useMemo(() => {
    if (!w) return [];
    const active = w.daily.filter((d) => d.workouts > 0);
    const best = [...active].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.minutes - a.minutes)[0];
    const mins = w.daily.reduce((a, d) => a + d.minutes, 0);
    const avg = active.length ? Math.round((active.reduce((a, d) => a + (d.rating ?? 0), 0) / active.length) * 10) / 10 : 0;
    const diff = w.count - w.prevCount;
    return [
      best ? `You crush it on ${best.day}. Best feel (${best.rating}/5) and ${best.minutes} min.` : "Finish a session to find your power day.",
      `${active.length} active days and ${mins} minutes moved this week.`,
      diff === 0 ? "Same pace as last week. Steady wins." : diff > 0 ? `${diff} more workouts than last week. Keep climbing!` : `${-diff} fewer workouts than last week. A gentle session gets you back on track.`,
      avg ? `Average feel: ${avg}/5.` : "",
    ].filter(Boolean);
  }, [w]);

  if (real === undefined) return <p className="mute">Loading...</p>;
  const topMood = Object.entries(w.moods).sort((a, b) => b[1] - a[1])[0];
  const moodTotal = Object.values(w.moods).reduce((a, b) => a + b, 0) || 1;
  const mc: Record<string, string> = { happy: "var(--yellow)", calm: "var(--sky)", stressed: "var(--pink)", energized: "var(--mint)", low: "#8a7fd0" };
  const mins = w.daily.reduce((a, d) => a + d.minutes, 0);

  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="stack center" style={{ gap: 4 }}>
        <PixelBubble text={useSample ? "Here's a sample week. Your own will show up as you train!" : "Look at your week! Here's what worked for you."} />
        <Pippo expression={useSample || w.count >= 3 ? "proud" : "happy"} size={152} />
        <h1 style={{ marginTop: 8 }}>Your week</h1>
      </section>

      <div className="row wrap" style={{ justifyContent: "center", gap: 0 }}>
        <button className="chip" aria-pressed={!useSample} disabled={!hasReal} onClick={() => setSample(false)}>My data</button>
        <button className="chip" aria-pressed={useSample} onClick={() => setSample(true)}>Sample data</button>
      </div>
      {useSample && !hasReal && <p className="mute small" style={{ textAlign: "center", margin: 0 }}>Sample data. Finish a workout and Pippo will chart yours.</p>}

      <section className="grid2">
        <div className="card"><p className="num-big">{w.count}</p><p className="mute small">workouts <span style={{ color: w.count >= w.prevCount ? "var(--mint)" : "var(--pink)" }}>({w.count >= w.prevCount ? "+" : ""}{w.count - w.prevCount} vs last week)</span></p></div>
        <div className="card"><p className="num-big">{mins}</p><p className="mute small">minutes moved</p></div>
        <div className="card"><p className="num-big">{w.xp}</p><p className="mute small">XP earned</p></div>
        <div className="card"><p className="num-big">{w.streak}</p><p className="mute small">day streak</p></div>
      </section>

      <section className="card">
        <h2>Minutes per day</h2>
        <p className="mute small" style={{ margin: "6px 0 12px" }}>Taller bar = more minutes. Green days felt great (4-5), yellow okay, pink tough. * marks your great days.</p>
        <Bars daily={w.daily} />
      </section>

      <section className="card">
        <h2>How it felt</h2>
        <p className="mute small" style={{ margin: "6px 0 8px" }}>Your rating after each session, out of 5.</p>
        <FeltLine daily={w.daily} />
      </section>

      {w.best && <section className="card card-hi"><h2>Felt best</h2><p style={{ margin: "8px 0 0" }}>{w.best.type.replace("_", " ")} sessions, rated {w.best.avg} out of 5 on average.</p></section>}

      {topMood && (
        <section className="card">
          <h2>Mood mix</h2>
          <div style={{ display: "flex", height: 24, margin: "12px 4px", boxShadow: "0 0 0 4px var(--rim)" }}>
            {Object.entries(w.moods).map(([m, n]) => <div key={m} title={`${m}: ${n}`} style={{ width: `${(n / moodTotal) * 100}%`, background: mc[m] ?? "var(--mute)" }} />)}
          </div>
          <div className="row wrap small" style={{ gap: 4 }}>{Object.entries(w.moods).map(([m, n]) => <span key={m} className="tag" style={{ borderLeft: `8px solid ${mc[m] ?? "#fff"}` }}>{m} {n}</span>)}</div>
          <p style={{ margin: "10px 0 0" }}>You moved most on <b>{topMood[0]}</b> days ({topMood[1]} workouts).</p>
        </section>
      )}

      <section className="card card-yellow">
        <h2>Pippo&apos;s notes</h2>
        <ul style={{ margin: "10px 0 0", paddingLeft: 20 }}>{insight.map((t) => <li key={t} style={{ marginBottom: 4 }}>{t}</li>)}</ul>
      </section>
    </div>
  );
}
