import { Grid, runs } from "@/lib/pixel";

/** Just the rects, for composing several grids inside one <svg>. */
export function Rects({ grid }: { grid: Grid }) {
  return <>{runs(grid).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height="1" fill={r.c} />)}</>;
}

/** Renders a pixel Grid as crisp SVG. One grid cell = `scale` CSS pixels. */
export default function Sprite({ grid, scale = 4, className = "", label }: { grid: Grid; scale?: number; className?: string; label?: string }) {
  const w = grid[0].length, h = grid.length;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`} width={w * scale} height={h * scale}
      shapeRendering="crispEdges" className={className}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    >
      <Rects grid={grid} />
    </svg>
  );
}
