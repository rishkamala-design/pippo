"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Sprite from "@/components/Sprite";
import Pippo from "@/components/Pippo";
import WorkoutCameraCheck from "@/components/WorkoutCameraCheck";
import { useApp } from "@/lib/store";
import { api } from "@/lib/api";
import { Workout, WorkoutDifficulty, isBadDay } from "@/lib/game";
import { sprout, flame, bolt, paw, dumbbell, band } from "@/lib/sprites";

const DIFFICULTIES: { value: WorkoutDifficulty; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "steady", label: "Steady" },
  { value: "advanced", label: "Advanced" },
];
const difficultyLabel: Record<WorkoutDifficulty, string> = { beginner: "Easy start", steady: "Build mode", advanced: "Challenge mode" };

export default function WorkoutPage() {
  const { s, completeWorkout } = useApp();
  const [time, setTime] = useState<number | null>(null);
  const [equip, setEquip] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<WorkoutDifficulty | null>(null);
  const [list, setList] = useState<Workout[] | null>(null);
  const [active, setActive] = useState<Workout | null>(null);
  const [done, setDone] = useState(false);
  const [verification, setVerification] = useState<"camera" | "self-reported" | null>(null);
  const c = s.checkIn;
  const icons = useMemo(() => ({ beginner: sprout(), steady: flame(), advanced: bolt(), none: paw(), dumbbells: dumbbell(), bands: band() }), []);

  useEffect(() => {
    if (!c) return;
    const params = new URLSearchParams();
    if (time) params.set("time", String(time));
    if (equip) params.set("equipment", equip);
    if (difficulty) params.set("difficulty", difficulty);
    setList(null);
    api<{ workouts: Workout[] }>(`/api/workouts/recommend?${params}`).then((r) => setList(r.workouts)).catch(() => setList([]));
  }, [c, time, equip, difficulty]);

  if (!c) return (
    <div className="card stack center">
      <Pippo expression="happy" size={152} />
      <h1>Check in first</h1>
      <p className="mute" style={{ margin: 0 }}>It takes 30 seconds and shapes today&apos;s workout.</p>
      <Link href="/check-in" className="btn">Start check-in</Link>
    </div>
  );

  const bad = isBadDay(c);

  if (active) return (
    <div className="stack" style={{ gap: 20 }}>
      <div><button className="chip" onClick={() => setActive(null)}>&lt; Back</button></div>
      <section className="card card-hi">
        <span className="tag tag-mint">Your pick</span>
        <h1 style={{ margin: "14px 0 12px" }}>{active.title}</h1>
        <div className="row wrap" style={{ gap: 4 }}>
          <span className="tag tag-yellow">{active.min} min</span>
          <span className="tag tag-pink">{difficultyLabel[active.difficulty]}</span>
          <span className="tag">{active.equipment === "none" ? "No equipment" : active.equipment}</span>
        </div>
      </section>

      <section className="card">
        <h2>Your movement menu</h2>
        <p className="mute small" style={{ margin: "6px 0 12px" }}>Move at a pace that feels good today.</p>
        <ol className="stack" style={{ listStyle: "none", padding: 0, margin: 0, gap: 10 }}>
          {active.exercises.map((exercise, index) => (
            <li key={`${exercise.name}-${index}`} className="row" style={{ background: "var(--bg)", padding: "10px 12px" }}>
              <span className="tag tag-pink" style={{ padding: "8px 9px" }}>{index + 1}</span>
              <span className="grow">{exercise.name}</span>
              {exercise.swapped && <span className="tag tag-mint">Pippo swap</span>}
            </li>
          ))}
        </ol>
      </section>

      {!done ? (
        <>
          {verification === null ? (
            <WorkoutCameraCheck
              onVerified={() => setVerification("camera")}
              onSelfReported={() => setVerification("self-reported")}
            />
          ) : (
            <section className="card card-hi" role="status">
              <h2>{verification === "camera" ? "Movement check complete" : "Self-reported workout"}</h2>
              <p className="mute small" style={{ margin: "6px 0 0" }}>
                {verification === "camera"
                  ? "Five movements were detected. Your camera is off; no video was saved."
                  : "Camera verification was skipped. You can still record your workout."}
              </p>
            </section>
          )}
          <section className="card">
            <h2>How did it feel?</h2>
            <p className="mute small" style={{ margin: "6px 0 12px" }}>A quick rating helps your next recommendation get smarter.</p>
            <div className="row" style={{ gap: 4 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} className="chip grow" style={{ minHeight: 48 }} disabled={verification === null} onClick={async () => { await completeWorkout(active.id, n); setDone(true); }}>{n}</button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <div className="pop card card-yellow stack center">
          <Pippo expression="cheering" size={152} />
          <h2>Nice work! +{active.xp} XP</h2>
          <p style={{ margin: 0 }}>Pippo is doing a tiny victory dance for you.</p>
          <Link href="/rewards" className="btn btn-pink">See my prizes</Link>
          <Link href="/" className="btn btn-soft">Back home</Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="card card-hi">
        <span className="tag tag-mint">Made for today</span>
        <h1 style={{ margin: "14px 0 10px" }}>{bad ? "Gentle mode" : "Pick your session"}</h1>
        <p className="mute" style={{ margin: 0 }}>{bad ? "Short and kind today. Showing up still counts." : "Choose a time and a vibe. We'll handle the rest."}</p>
      </section>

      <section className="card">
        <h2>How much time have you got?</h2>
        <p className="mute small" style={{ margin: "6px 0 10px" }}>More options, zero guilt.</p>
        <div className="row wrap" style={{ gap: 0 }} role="group" aria-label="Time">
          {[5, 10, 15, 20, 30, 45].map((minutes) => (
            <button key={minutes} className="chip" aria-pressed={time === minutes} onClick={() => setTime(time === minutes ? null : minutes)}>{minutes} min</button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>What sounds like you?</h2>
        <p className="mute small" style={{ margin: "6px 0 10px" }}>Start easy, build steadily, or go for a challenge.</p>
        <div className="grid3">
          {DIFFICULTIES.map((item) => (
            <button key={item.value} className="tile" aria-pressed={difficulty === item.value} onClick={() => setDifficulty(difficulty === item.value ? null : item.value)}>
              <Sprite grid={icons[item.value]} scale={3} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="row wrap" style={{ gap: 0 }} role="group" aria-label="Equipment">
        {(["none", "dumbbells", "bands"] as const).map((equipment) => (
          <button key={equipment} className="chip" aria-pressed={equip === equipment} onClick={() => setEquip(equip === equipment ? null : equipment)}>
            <Sprite grid={icons[equipment]} scale={2} />{equipment === "none" ? "No equipment" : equipment === "dumbbells" ? "Dumbbells" : "Bands"}
          </button>
        ))}
      </div>

      {list === null && <div className="card mute">Finding a good fit for you...</div>}
      {list?.length === 0 && <p className="card">Nothing matches every filter. Try a different time or difficulty and Pippo will find your move.</p>}
      <ul className="stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {list?.map((workout) => (
          <li key={workout.id} className="card">
            <div className="row-between" style={{ alignItems: "flex-start" }}>
              <div className="grow">
                <div className="row wrap" style={{ gap: 2 }}><span className="tag tag-yellow">{workout.min} min</span><span className="tag">{difficultyLabel[workout.difficulty]}</span></div>
                <h2 style={{ margin: "10px 0 6px" }}>{workout.title}</h2>
                <p className="mute small" style={{ margin: 0 }}>{workout.exercises.length} moves · {workout.equipment === "none" ? "no equipment" : workout.equipment} · +{workout.xp} XP</p>
              </div>
              <button className="btn btn-sm" onClick={() => { setDone(false); setVerification(null); setActive(workout); }}>Start</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
