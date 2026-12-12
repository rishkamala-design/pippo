// Tiny pixel-art engine. Sprites are drawn in code (no image files), then rendered as SVG <rect>s
// by components/Sprite.tsx. That keeps the art crisp at any size and lets Pippo animate.

export type Cell = string | null;
export type Grid = Cell[][];

export const INK = "#2b1a4f";

export function makeGrid(w: number, h: number): Grid {
  return Array.from({ length: h }, () => Array<Cell>(w).fill(null));
}

export function px(g: Grid, x: number, y: number, c: Cell) {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c;
}

export function rect(g: Grid, x: number, y: number, w: number, h: number, c: Cell) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(g, x + i, y + j, c);
}

/** Filled ellipse. Pixel centres are tested, so cx/cy may be fractional (15.5 = centred on a 32px grid). */
export function ellipse(g: Grid, cx: number, cy: number, rx: number, ry: number, c: Cell) {
  for (let y = 0; y < g.length; y++)
    for (let x = 0; x < g[0].length; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) g[y][x] = c;
    }
}

/** Hollow ellipse (a ring) of the given thickness in pixels. */
export function ring(g: Grid, cx: number, cy: number, rx: number, ry: number, t: number, c: Cell) {
  for (let y = 0; y < g.length; y++)
    for (let x = 0; x < g[0].length; x++) {
      const dx = (x + 0.5 - cx), dy = (y + 0.5 - cy);
      const o = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      const i = (dx * dx) / ((rx - t) * (rx - t)) + (dy * dy) / ((ry - t) * (ry - t));
      if (o <= 1 && i > 1) g[y][x] = c;
    }
}

/** Paint only the pixels of `g` that satisfy `where` (used for headbands that follow the head's curve). */
export function paintWhere(g: Grid, x0: number, y0: number, x1: number, y1: number, c: Cell, where: (x: number, y: number) => boolean) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (where(x, y)) px(g, x, y, c);
}

export const inEllipse = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => {
  const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
  return dx * dx + dy * dy <= 1;
};

/** Stamp one grid on top of another. */
export function stamp(dst: Grid, src: Grid, ox = 0, oy = 0) {
  for (let y = 0; y < src.length; y++)
    for (let x = 0; x < src[0].length; x++) if (src[y][x]) px(dst, x + ox, y + oy, src[y][x]);
}

/** Add a 1px outline around everything drawn (4-neighbour). */
export function outline(g: Grid, c: string = INK): Grid {
  const h = g.length, w = g[0].length;
  const out = g.map((r) => r.slice());
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (g[y][x]) continue;
      if ((y > 0 && g[y - 1][x]) || (y < h - 1 && g[y + 1][x]) || (x > 0 && g[y][x - 1]) || (x < w - 1 && g[y][x + 1])) out[y][x] = c;
    }
  return out;
}

/** Build a grid from ASCII rows. '.' is transparent; every other char looks up the palette. */
export function ascii(rows: string[], pal: Record<string, string>): Grid {
  const w = Math.max(...rows.map((r) => r.length));
  const g = makeGrid(w, rows.length);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== "." && pal[ch]) g[y][x] = pal[ch]; }));
  return g;
}

/** Pad a grid so an outline fits at the edges. */
export function pad(g: Grid, n = 1): Grid {
  const out = makeGrid(g[0].length + n * 2, g.length + n * 2);
  stamp(out, g, n, n);
  return out;
}

export type Run = { x: number; y: number; w: number; c: string };

/** Merge horizontal runs of the same colour so a sprite is a few hundred rects, not thousands. */
export function runs(g: Grid): Run[] {
  const out: Run[] = [];
  for (let y = 0; y < g.length; y++) {
    let x = 0;
    while (x < g[0].length) {
      const c = g[y][x];
      if (!c) { x++; continue; }
      let w = 1;
      while (x + w < g[0].length && g[y][x + w] === c) w++;
      out.push({ x, y, w, c });
      x += w;
    }
  }
  return out;
}
