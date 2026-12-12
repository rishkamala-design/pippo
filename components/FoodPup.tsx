import Sprite from "./Sprite";
import { pupOnMat, burger } from "@/lib/sprites";
import { useMemo } from "react";

/** Pippo stretching on his mat, but his mind is on a burger. */
export default function FoodPup({ scale = 5 }: { scale?: number }) {
  const g = useMemo(() => pupOnMat(), []);
  const b = useMemo(() => burger(), []);
  return (
    <div style={{ position: "relative", width: g[0].length * scale + 90, height: g.length * scale + 8 }} role="img" aria-label="Pippo stretching and daydreaming about a burger">
      <div style={{ position: "absolute", left: 0, bottom: 0 }}><Sprite grid={g} scale={scale} className="pup-bob" /></div>
      <div className="thought" style={{ position: "absolute", right: 0, top: 0 }}><Sprite grid={b} scale={3} /></div>
      <span className="dot" style={{ right: 70, top: 62, width: 12, height: 12 }} />
      <span className="dot" style={{ right: 88, top: 82, width: 8, height: 8 }} />
    </div>
  );
}
