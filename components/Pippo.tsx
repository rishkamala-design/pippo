import { useMemo } from "react";
import { Expression } from "@/lib/game";
import { Rects } from "./Sprite";
import { pupSticker, tailSticker, pressGear, sparkle, GRID } from "@/lib/sprites";

const SIZE = GRID.W + GRID.PAD * 2; // 38 cells including the sticker border
const HEAD = 7; // extra rows above the pup so the barbell has room to travel

/**
 * Pippo, drawn as pixel art. `lifting` makes him press a barbell (the excited, ready-to-train pose).
 * Layers: tail (wags) -> body (bobs) -> barbell + arms (press).
 */
export default function Pippo({ stage = 0, expression = "happy", size = 220, lifting = false }: { stage?: number; expression?: Expression | "excited"; size?: number; lifting?: boolean }) {
  const mood = expression === "excited" ? "excited" : expression;
  const layers = useMemo(() => ({
    body: pupSticker({ mood, stage, arms: !lifting }),
    tail: tailSticker(),
    gear: pressGear(),
    spark: sparkle(),
  }), [mood, stage, lifting]);
  const happy = mood === "excited" || mood === "cheering";
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE + HEAD + 2}`} width={size} height={(size * (SIZE + HEAD + 2)) / SIZE} shapeRendering="crispEdges" role="img" aria-label={`Pippo the pup, ${expression}`} style={{ overflow: "visible" }}>
      <rect x="9" y={SIZE + HEAD - 1} width="20" height="1" fill="#000" opacity=".35" />
      <g transform={`translate(0 ${HEAD})`}>
        <g className={lifting ? "pup-bounce" : "pup-bob"}>
          <g className="pup-tail"><Rects grid={layers.tail} /></g>
          <Rects grid={layers.body} />
        </g>
      </g>
      {lifting && <g className="pup-press"><Rects grid={layers.gear} /></g>}
      {happy && (
        <>
          <g className="twinkle t1" transform="translate(-5 12)"><Rects grid={layers.spark} /></g>
          <g className="twinkle t2" transform="translate(37 16)"><Rects grid={layers.spark} /></g>
          <g className="twinkle t3" transform="translate(36 36)"><Rects grid={layers.spark} /></g>
        </>
      )}
      {expression === "sleepy" && (
        <g fill="#7fd8ff" transform="translate(0 8)"><rect x="30" y="4" width="3" height="1" /><rect x="31" y="5" width="1" height="1" /><rect x="30" y="6" width="3" height="1" /><rect x="33" y="1" width="2" height="1" /><rect x="34" y="2" width="1" height="1" /><rect x="33" y="3" width="2" height="1" /></g>
      )}
    </svg>
  );
}
