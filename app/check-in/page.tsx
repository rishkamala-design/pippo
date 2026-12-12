"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import Sprite from "@/components/Sprite";
import { useApp } from "@/lib/store";
import { Mood, PAIN_AREAS, PAIN_LABELS, today } from "@/lib/game";
import { face, sparkle } from "@/lib/sprites";

const MOODS: { value: Mood; label: string }[] = [
  { value: "happy", label: "Good" },
  { value: "calm", label: "Calm" },
  { value: "stressed", label: "Stressed" },
  { value: "energized", label: "Energized" },
  { value: "low", label: "Low" },
];

function Scale({ label, hint, value, onChange }: { label: string; hint: string; value: number; onChange: (n: number) => void }) {
  return (
    <fieldset className="card lift-in" style={{ minWidth: 0, border: 0 }}>
      <legend className="sr-only">{label}</legend>
      <div className="row-between" style={{ alignItems: "flex-start" }}>
        <div>
          <h3>{label}</h3>
          <p className="mute small" style={{ margin: "6px 0 0" }}>{hint}</p>
        </div>
        <span className="tag tag-pink">{value}/5</span>
      </div>
      <div className="grid-5" style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", marginTop: 12 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${label}: ${n} out of 5`} aria-pressed={value === n} className="chip" style={{ minHeight: 44, padding: 0 }} onClick={() => onChange(n)}>{n}</button>
        ))}
      </div>
    </fieldset>
  );
}

export default function CheckIn() {
  const { s, saveCheckIn } = useApp();
  const router = useRouter();
  const saved = s.checkIn;
  const savedOther = saved?.pain.find((item) => item.toLowerCase().startsWith("other:"))?.replace(/^other:\s*/i, "") ?? "";
  const savedAreas = saved?.pain.filter((item) => PAIN_AREAS.includes(item)) ?? [];
  const [mood, setMood] = useState<Mood>(saved?.mood ?? "happy");
  const [energy, setEnergy] = useState(saved?.energy ?? 3);
  const [sleep, setSleep] = useState(saved?.sleep ?? 3);
  const [soreness, setSoreness] = useState(saved?.soreness ?? 1);
  const [pain, setPain] = useState<string[]>(savedAreas);
  const [painDetails, setPainDetails] = useState(savedOther);
  const [saving, setSaving] = useState(false);
  const noInjury = pain.length === 0 && !painDetails.trim();
  const faces = useMemo(() => Object.fromEntries(MOODS.map((m) => [m.value, face(m.value)])), []);

  function togglePain(area: string) {
    setPain((current) => current.includes(area) ? current.filter((item) => item !== area) : [...current, area]);
  }
  function chooseNoInjury() { setPain([]); setPainDetails(""); }

  async function submit() {
    setSaving(true);
    const details = painDetails.trim();
    await saveCheckIn({ date: today(), mood, energy, sleep, soreness, pain: [...pain, ...(details ? [`Other: ${details}`] : [])] });
    router.push("/workout");
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="card card-hi lift-in">
        <div className="row" style={{ gap: 8 }}><Sprite grid={sparkle()} scale={3} /><span className="tag tag-mint">Daily check-in</span></div>
        <h1 style={{ margin: "14px 0 10px" }}>How are you showing up?</h1>
        <p className="mute" style={{ margin: 0 }}>A quick honest check-in helps Pippo make today&apos;s movement feel right for you.</p>
        <div className="row small" style={{ marginTop: 14 }}>
          <span className="tag tag-yellow">1</span><span>How you feel</span><span className="mute">&gt;</span><span className="tag">2</span><span className="mute">Your session</span>
        </div>
      </section>

      <section className="card lift-in">
        <h2>What&apos;s the vibe?</h2>
        <p className="mute small" style={{ margin: "6px 0 10px" }}>No wrong answer. This is your space.</p>
        <div className="grid3" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          {MOODS.map((item) => (
            <button key={item.value} type="button" aria-pressed={mood === item.value} className="tile" onClick={() => setMood(item.value)}>
              <Sprite grid={faces[item.value]} scale={3} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <Scale label="Energy" hint="Running on empty to buzzing" value={energy} onChange={setEnergy} />
      <Scale label="Sleep" hint="Rough night to well rested" value={sleep} onChange={setSleep} />
      <Scale label="Soreness" hint="Fresh to very sore" value={soreness} onChange={setSoreness} />

      <section className="card lift-in">
        <h2>Anything feeling tender?</h2>
        <p className="mute small" style={{ margin: "6px 0 12px" }}>Pippo will swap movements that load these areas. Sharp or lasting pain deserves a professional check.</p>
        <div className="grid2" style={{ gap: 8 }}>
          <button type="button" aria-pressed={noInjury} className="tile tile-row" style={{ gridColumn: "1 / -1" }} onClick={chooseNoInjury}>
            <span>No injury / pain today</span>{noInjury && <span style={{ marginLeft: "auto" }}>OK</span>}
          </button>
          {PAIN_AREAS.map((area) => (
            <button key={area} type="button" aria-pressed={pain.includes(area)} className="tile tile-row" onClick={() => togglePain(area)}>
              <span>{PAIN_LABELS[area]}</span>{pain.includes(area) && <span style={{ marginLeft: "auto" }}>X</span>}
            </button>
          ))}
        </div>
        <label style={{ display: "block", marginTop: 14 }}>
          <span className="small" style={{ display: "block", marginBottom: 6 }}>Want to describe it in your own words?</span>
          <textarea
            className="text-area" rows={3} maxLength={240} placeholder="e.g. My left hip feels tight after sitting..."
            value={painDetails}
            onChange={(event) => { setPainDetails(event.target.value); if (event.target.value.trim() && noInjury) setPain([]); }}
          />
          <span className="mute small" style={{ display: "block", textAlign: "right" }}>{painDetails.length}/240</span>
        </label>
      </section>

      <button className="btn btn-block" disabled={saving} onClick={submit}>{saving ? "Building your session..." : "Lock it in"}</button>
      <p className="mute small" style={{ textAlign: "center", margin: 0 }}>You can update this anytime. Your body gets a vote, not a veto.</p>
    </div>
  );
}
