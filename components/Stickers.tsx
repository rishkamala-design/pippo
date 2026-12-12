"use client";
import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import Sprite from "./Sprite";
import * as S from "@/lib/sprites";
import type { Grid } from "@/lib/pixel";

const REG: Record<string, () => Grid> = {
  dumbbell: S.dumbbell, barbell: S.barbell, kettlebell: S.kettlebell, band: S.band, heart: S.heart, sparkle: S.sparkle,
  star: S.star, drop: S.drop, burger: S.burger, apple: S.apple, bolt: S.bolt, shaker: S.shaker, bottle: S.waterBottle,
  tub: S.proteinTub, mat: S.yogaMat, gloves: S.boxingGloves, rope: S.skipRope, gem: S.gem, medal: () => S.medal("gold"),
};

type Item = { k: string; top: number; x: number; scale?: number };
const SETS: Record<string, { l: Item[]; r: Item[] }> = {
  "/": { l: [{ k: "dumbbell", top: 4, x: 30, scale: 4 }, { k: "heart", top: 30, x: 90 }, { k: "kettlebell", top: 52, x: 24, scale: 4 }, { k: "sparkle", top: 80, x: 80 }], r: [{ k: "star", top: 8, x: 70 }, { k: "barbell", top: 34, x: 10, scale: 3 }, { k: "band", top: 58, x: 80, scale: 4 }, { k: "bolt", top: 82, x: 40, scale: 4 }] },
  "/check-in": { l: [{ k: "heart", top: 6, x: 60, scale: 4 }, { k: "sparkle", top: 34, x: 20 }, { k: "drop", top: 60, x: 80, scale: 4 }], r: [{ k: "star", top: 10, x: 30, scale: 4 }, { k: "apple", top: 40, x: 90, scale: 4 }, { k: "bolt", top: 72, x: 40, scale: 4 }] },
  "/workout": { l: [{ k: "barbell", top: 6, x: 10, scale: 3 }, { k: "kettlebell", top: 34, x: 60, scale: 4 }, { k: "bolt", top: 66, x: 30, scale: 4 }], r: [{ k: "dumbbell", top: 12, x: 40, scale: 4 }, { k: "gloves", top: 42, x: 10, scale: 3 }, { k: "band", top: 72, x: 70, scale: 4 }] },
  "/food": { l: [{ k: "burger", top: 6, x: 40, scale: 4 }, { k: "apple", top: 34, x: 90, scale: 4 }, { k: "drop", top: 60, x: 30, scale: 4 }, { k: "shaker", top: 80, x: 80, scale: 3 }], r: [{ k: "tub", top: 8, x: 60, scale: 4 }, { k: "bottle", top: 38, x: 30, scale: 4 }, { k: "apple", top: 64, x: 80, scale: 4 }, { k: "burger", top: 84, x: 20, scale: 3 }] },
  "/summary": { l: [{ k: "bolt", top: 8, x: 60, scale: 4 }, { k: "star", top: 36, x: 20, scale: 4 }, { k: "heart", top: 66, x: 80 }], r: [{ k: "dumbbell", top: 10, x: 30, scale: 4 }, { k: "sparkle", top: 42, x: 90 }, { k: "band", top: 70, x: 30, scale: 4 }] },
  "/rewards": { l: [{ k: "medal", top: 6, x: 50, scale: 4 }, { k: "star", top: 36, x: 20, scale: 4 }, { k: "gem", top: 64, x: 80, scale: 4 }], r: [{ k: "tub", top: 8, x: 40, scale: 4 }, { k: "shaker", top: 40, x: 90, scale: 4 }, { k: "gloves", top: 68, x: 20, scale: 3 }] },
};

/** One fidget: poke it and it wiggles. Purely for fun, so it is hidden from screen readers. */
function Fidget({ k, scale = 3, style }: { k: string; scale?: number; style?: React.CSSProperties }) {
  const [poked, setPoked] = useState(false);
  const grid = useMemo(() => (REG[k] ?? S.star)(), [k]);
  return (
    <div aria-hidden="true" className={`fidget ${poked ? "poked" : ""}`} style={style} onClick={() => setPoked(true)} onAnimationEnd={(e) => { if (e.animationName === "poke") setPoked(false); }}>
      <div><Sprite grid={grid} scale={scale} /></div>
    </div>
  );
}

const setFor = (path: string) => SETS[path] ?? SETS["/"];

/** Floating stickers down both sides of the page on wide screens. */
export function StickerRails() {
  const set = setFor(usePathname());
  const side = (items: Item[], cls: string) => (
    <div className={`rail ${cls}`} aria-hidden="true">
      {items.map((it, i) => (
        <Fidget key={it.k + i} k={it.k} scale={it.scale ?? 3} style={{ top: `${it.top}%`, [cls === "rail-l" ? "left" : "right"]: it.x, ["--d" as string]: `${i * 0.5}s` } as React.CSSProperties} />
      ))}
    </div>
  );
  return <>{side(set.l, "rail-l")}{side(set.r, "rail-r")}</>;
}

/** A little row of stickers at the top of the page on phones, where there is no side room. */
export function StickerStrip() {
  const set = setFor(usePathname());
  const items = [set.l[0], set.r[0], set.l[1], set.r[1], set.l[2]].filter(Boolean).slice(0, 5);
  return (
    <div className="strip" aria-hidden="true">
      {items.map((it, i) => <Fidget key={it.k + i} k={it.k} scale={it.k === "barbell" ? 1.5 : 2} style={{ ["--d" as string]: `${i * 0.4}s` } as React.CSSProperties} />)}
    </div>
  );
}
