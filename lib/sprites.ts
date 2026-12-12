// All pixel art in Pippo is drawn in code from tiny ASCII maps, so there are no image files to ship.
// '.' = transparent. Every other letter looks up the palette. outline() adds the dark border.
import { Grid, ascii, outline, pad, makeGrid, px, rect, ellipse, stamp, INK } from "./pixel";

export const C = {
  ink: INK, white: "#ffffff", cream: "#fff1d6", orange: "#f2994a", rust: "#d9701f",
  pink: "#ff6fb5", hot: "#e8438f", mint: "#5df2b0", teal: "#1f8a70", yellow: "#ffd84a",
  gold: "#f5a623", sky: "#7fd8ff", blue: "#4a7bff", navy: "#2e3f9e", lilac: "#b89cff",
  purple: "#7a4fd1", grey: "#c9c4d8", dgrey: "#7d7796", red: "#ff5a5a", brown: "#9b6a3c", black: "#3a3350",
};

const P: Record<string, string> = {
  w: C.white, c: C.cream, o: C.orange, r: C.rust, p: C.pink, h: C.hot, m: C.mint, t: C.teal,
  y: C.yellow, g: C.gold, s: C.sky, b: C.blue, n: C.navy, l: C.lilac, u: C.purple,
  e: C.grey, d: C.dgrey, R: C.red, B: C.brown, k: C.black, i: C.ink,
};
/** Die-cut sticker look: dark ink line, then a white border, so sprites stay readable on dark panels. */
export const sticker = (g: Grid): Grid => outline(outline(pad(g, 2), INK), "#f6f0ff");
const make = (rows: string[], border = true): Grid => (border ? sticker(ascii(rows, P)) : ascii(rows, P));

export const dumbbell = () => make([
  "..bb......bb..",
  ".bbbb....bbbb.",
  "bbssb.ee.bssbb",
  "bbssbeeeebssbb",
  "bbssbeeeebssbb",
  ".bbbb.ee.bbbb.",
  "..bb......bb..",
]);

export const barbell = () => make([
  "..uu..................uu..",
  ".uyyu................uyyu.",
  "uyyyueeeeeeeeeeeeeeeeuyyyu",
  "uyyyueeeeeeeeeeeeeeeeuyyyu",
  ".uyyu................uyyu.",
  "..uu..................uu..",
]);

export const kettlebell = () => make([
  "...kkkkkk...",
  "..kk....kk..",
  "..k......k..",
  "..k......k..",
  ".kkkkkkkkkk.",
  "kkkkkkkkkkkk",
  "kkdkkkkkkkkk",
  "kkdkkkkkkkkk",
  "kkkkkkkkkkkk",
  ".kkkkkkkkkk.",
  "..kkkkkkkk..",
]);

export const band = () => make([
  "...hhhhhh...",
  "..hppppppph.",
  ".hpp....pphh",
  "hpp......pph",
  "hp........ph",
  "hp........ph",
  "hpp......pph",
  ".hpp....pph.",
  "..hppppppph.",
  "...hhhhhh...",
]);

export const heart = () => make([
  ".RR..RR.",
  "RRRRRRRR",
  "RRwRRRRR",
  "RRRRRRRR",
  ".RRRRRR.",
  "..RRRR..",
  "...RR...",
]);

export const sparkle = () => make([
  "...y...",
  "...y...",
  "..yyy..",
  "yyyyyyy",
  "..yyy..",
  "...y...",
  "...y...",
], false);

export const star = () => make([
  "....y....",
  "...yyy...",
  "yyyyyyyyy",
  ".yyyyyyy.",
  "..yyyyy..",
  ".yyy.yyy.",
  ".yy...yy.",
]);

export const drop = () => make([
  "...s...",
  "..sss..",
  ".sswss.",
  ".swsss.",
  "sswssss",
  "sssssss",
  ".sssss.",
]);

export const burger = () => make([
  "..oooooo..",
  ".ooyooyoo.",
  "oooooooooo",
  "gggggggggg",
  "tttttttttt",
  "RRRRRRRRRR",
  "BBBBBBBBBB",
  "oooooooooo",
  ".oooooooo.",
]);

export const apple = () => make([
  "....t.....",
  "...tt.....",
  ".RRRRRRR..",
  "RRwRRRRRR.",
  "RRwRRRRRR.",
  "RRRRRRRRR.",
  "RRRRRRRRR.",
  ".RRRRRRR..",
  "..RR.RR...",
]);

export const bolt = () => make([
  "...yy",
  "..yyy",
  ".yyy.",
  "yyyyy",
  "..yy.",
  ".yy..",
  "yy...",
]);

// ---------- shop items (16-ish px) ----------
export const shaker = () => make([
  "..kkkkkk..",
  ".kkkkkkkk.",
  "..eeeeee..",
  ".sssssss..",
  ".swwwwws..",
  ".sssssss..",
  ".sRRRRRs..",
  ".sRRRRRs..",
  ".sssssss..",
  ".sssssss..",
  "..sssss...",
]);

export const proteinTub = () => make([
  "..kkkkkkkkkk..",
  ".kkkkkkkkkkkk.",
  ".uuuuuuuuuuuu.",
  ".uuyyuuyyuuuu.",
  ".uuyyyyyyuuuu.",
  ".uuuyyyyuuuuu.",
  ".uuuuuuuuuuuu.",
  ".uwwwwwwwwwwu.",
  ".uwuuwuuwuuwu.",
  ".uwwwwwwwwwwu.",
  ".uuuuuuuuuuuu.",
  ".uuuuuuuuuuuu.",
]);

export const yogaMat = () => make([
  "..ooooooooo....",
  ".orrrrrrrrro...",
  "orrooooooorro..",
  "orooooooooorro.",
  "orooooooooooro.",
  "orooooooooorro.",
  "orrooooooorro..",
  ".orrrrrrrrro...",
  "..ooooooooo....",
]);

export const boxingGloves = () => make([
  "..kkkkk..kkkkk..",
  ".kkkkkkk.kkkkkkk",
  "kkkkkkkkkkkkkkk.",
  "kkdkkkkkkdkkkkk.",
  "kkkkkkkkkkkkkkk.",
  ".kkkkkkk.kkkkkk.",
  ".RRRRRRR.RRRRRR.",
  ".wwwwwww.wwwwww.",
  ".RRRRRRR.RRRRRR.",
]);

export const tiles = () => make([
  "..kkkkkkkkkkkk.",
  ".kkdkkdkkdkkdk.",
  "kkkkkkkkkkkkkk.",
  "kkdkkdkkdkkdkk.",
  "kkkkkkkkkkkkkk.",
  "kkdkkdkkdkkdkk.",
  "kkkkkkkkkkkkkk.",
  ".kkkkkkkkkkkk..",
]);

export const skipRope = () => make([
  "..mm......mm..",
  ".mmmm....mmmm.",
  ".mmmm....mmmm.",
  ".mmmm....mmmm.",
  "..mm......mm..",
  "..yy......yy..",
  "...yy....yy...",
  "....yyyyyy....",
  ".....yyyy.....",
]);

export const gymGloves = () => make([
  "..oo.oo.oo.oo..",
  ".ooooooooooooo.",
  ".ooooooooooooo.",
  ".oddddddddddoo.",
  ".ooooooooooooo.",
  "..oooooooooooo.",
  "..kkkkkkkkkkk..",
  "..kkkkkkkkkkk..",
]);

export const waterBottle = () => make([
  "..yy..",
  ".kkkk.",
  "..ss..",
  ".ssss.",
  ".swss.",
  ".swss.",
  ".ssss.",
  ".sbbs.",
  ".sbbs.",
  ".ssss.",
  ".ssss.",
  "..ss..",
]);


// ---------- small icons (no border, used in nav / chips) ----------
export const icoHome = () => make([
  "...rr....",
  "..rrrr...",
  ".rrrrrr..",
  "rrrrrrrrr",
  ".wwwwwww.",
  ".wwbbbww.",
  ".wwbbbww.",
  ".wwbbbww.",
], false);
export const icoChart = () => make([
  "......ss",
  "......ss",
  "..mm..ss",
  "..mm..ss",
  "yyyy..ss",
  "yyyymmss",
  "yyyymmss",
  "yyyymmss",
], false);
export const icoTrophy = () => make([
  "yyyyyyyyy",
  "yyywwwyyy",
  ".yywwwyy.",
  "..yyyyy..",
  "...yyy...",
  "....y....",
  "...ggg...",
  "..ggggg..",
], false);
export const icoHeart = () => make([
  ".pp.pp.",
  "ppppppp",
  "ppppppp",
  ".ppppp.",
  "..ppp..",
  "...p...",
], false);
export const icoDumb = () => make([
  "b......b",
  "bb.ee.bb",
  "bbbeebbb",
  "bb.ee.bb",
  "b......b",
], false);
export const icoBurger = () => make([
  ".oooooo.",
  "oooyooyo",
  "tttttttt",
  "RRRRRRRR",
  "oooooooo",
  ".oooooo.",
], false);
export const sprout = () => make([
  "..mm..mm",
  ".mmmmmmm",
  "..mmmmm.",
  "...tt...",
  "...tt...",
  "...tt...",
]);
export const flame = () => make([
  "....R....",
  "...RRR...",
  "..RRoRR..",
  ".RRRooRR.",
  ".RRooyoR.",
  ".RRooyyR.",
  "..RRyyR..",
  "...RRR...",
]);
export const paw = () => make([
  ".o.oo.o.",
  "oo.oo.oo",
  ".o.oo.o.",
  "..oooo..",
  ".oooooo.",
  ".oooooo.",
  "..o..o..",
]);
export const gem = () => make([
  "..bbbbbb..",
  ".bsswwssb.",
  "bssssssssb",
  ".bssssssb.",
  "..bssssb..",
  "...bssb...",
  "....bb....",
]);
const medalRows = [
  "...yy..yy...",
  "...yy..yy...",
  "....yyyy....",
  "..cccccccc..",
  ".ccmmmmmmcc.",
  ".cmmwmmmmmc.",
  ".cmmmmmmmmc.",
  ".cmmmmmmmmc.",
  ".ccmmmmmmcc.",
  "..cccccccc..",
];
export const medal = (tier: "bronze" | "silver" | "gold") => {
  const pal = tier === "bronze" ? { c: "#a35c24", m: "#e0944f" } : tier === "silver" ? { c: "#8a90a8", m: "#dfe3f0" } : { c: "#d9a000", m: "#ffd84a" };
  return sticker(ascii(medalRows, { ...P, ...pal, y: "#ff6fb5" }));
};
export const bubbleTail = () => ascii(["w"], P);

/** Mood faces for the check-in screen (9x9, yellow round face). */
const FACE = ["..yyyyy..", ".yyyyyyy.", "yyyyyyyyy", "yyyyyyyyy", "yyyyyyyyy", "yyyyyyyyy", "yyyyyyyyy", ".yyyyyyy.", "..yyyyy.."];
export function face(kind: "happy" | "calm" | "stressed" | "energized" | "low"): Grid {
  const g = ascii(FACE, P);
  const set = (x: number, y: number, c = C.ink) => px(g, x, y, c);
  if (kind === "happy") { set(2, 3); set(6, 3); set(2, 5); set(3, 6); set(4, 6); set(5, 6); set(6, 5); }
  if (kind === "calm") { set(2, 3); set(3, 3); set(5, 3); set(6, 3); set(3, 6); set(4, 6); set(5, 6); }
  if (kind === "stressed") { set(2, 3); set(6, 3); set(3, 4); set(5, 4); set(2, 6); set(3, 5); set(4, 6); set(5, 5); set(6, 6); }
  if (kind === "energized") { set(2, 3); set(2, 4); set(6, 3); set(6, 4); set(3, 6); set(4, 6); set(5, 6); set(3, 7, C.pink); set(4, 7, C.pink); set(5, 7, C.pink); px(g, 4, 0, C.orange); }
  if (kind === "low") { set(2, 4); set(6, 4); set(3, 6); set(4, 6); set(5, 6); set(2, 7); set(6, 7); px(g, 7, 2, C.sky); px(g, 7, 3, C.sky); }
  return outline(pad(g));
}

export const SHOP: Record<string, () => Grid> = { shaker, proteinTub, yogaMat, boxingGloves, tiles, skipRope, gymGloves, waterBottle, dumbbell, band, kettlebell };

// ---------- the pup ----------
type Mood = "excited" | "happy" | "sleepy" | "proud" | "calm" | "cheering";
export type PupOpts = { mood?: Mood; stage?: number; headband?: boolean; crown?: boolean; arms?: boolean };

const W = 34, H = 34;
function tri(g: Grid, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: string) {
  const s = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (ax - cx) * (by - cy) - (bx - cx) * (ay - cy);
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
    const X = x + 0.5, Y = y + 0.5;
    const d1 = s(X, Y, x1, y1, x2, y2), d2 = s(X, Y, x2, y2, x3, y3), d3 = s(X, Y, x3, y3, x1, y1);
    const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
    if (!(neg && pos)) g[y][x] = c;
  }
}

/** The tail on its own layer so CSS can wag it. Pivot is roughly (25, 27). */
export function pupTail(): Grid {
  const g = makeGrid(W, H);
  rect(g, 24, 25, 4, 2, C.orange); rect(g, 27, 21, 3, 5, C.orange); rect(g, 28, 19, 2, 2, C.cream);
  return g;
}

/** The pup, front-facing. The centre line sits between pixel columns 16 and 17 (grid width 34). */
export function pup({ mood = "happy", stage = 0, headband = true, crown = false, arms = true }: PupOpts = {}): Grid {
  const g = makeGrid(W, H);
  const cx = 17;
  tri(g, 6, 14, 8, 5, 14, 9, C.rust);
  tri(g, 28, 14, 26, 5, 20, 9, C.rust);
  tri(g, 8.5, 12, 9, 7.5, 12, 9.5, C.pink);
  tri(g, 25.5, 12, 25, 7.5, 22, 9.5, C.pink);
  ellipse(g, cx, 26, 8, 6.5, C.orange);
  ellipse(g, cx, 27, 4.8, 5, C.cream);
  if (arms) { rect(g, 8, 22, 3, 6, C.orange); rect(g, 23, 22, 3, 6, C.orange); rect(g, 8, 27, 3, 1, C.cream); rect(g, 23, 27, 3, 1, C.cream); }
  rect(g, 10, 30, 5, 2, C.cream); rect(g, 19, 30, 5, 2, C.cream);
  ellipse(g, cx, 14, 10, 8, C.orange);
  ellipse(g, cx, 16.5, 7, 5, C.cream);
  rect(g, 9, 16, 2, 1, C.pink); rect(g, 23, 16, 2, 1, C.pink);
  const eye = (x: number) => {
    if (mood === "cheering" || mood === "excited") { px(g, x, 14, C.ink); px(g, x + 1, 13, C.ink); px(g, x + 2, 14, C.ink); px(g, x + 1, 12, C.yellow); }
    else if (mood === "sleepy") rect(g, x, 14, 3, 1, C.ink);
    else if (mood === "calm") { px(g, x, 13, C.ink); px(g, x + 1, 14, C.ink); px(g, x + 2, 13, C.ink); }
    else { rect(g, x, 12, 2, 3, C.ink); px(g, x, 12, C.white); }
  };
  eye(10); eye(21);
  rect(g, 16, 16, 2, 1, C.ink); px(g, 16, 15, C.ink); px(g, 17, 15, C.ink);
  if (mood === "excited" || mood === "cheering") { rect(g, 15, 18, 4, 2, C.ink); rect(g, 16, 19, 2, 2, C.pink); }
  else if (mood === "sleepy") rect(g, 16, 18, 2, 1, C.ink);
  else { px(g, 15, 18, C.ink); px(g, 16, 19, C.ink); px(g, 17, 19, C.ink); px(g, 18, 18, C.ink); }
  if (headband || stage >= 1) {
    for (let x = 8; x <= 26; x++) { const y = 8 + (Math.abs(x - 17) < 4 ? 0 : Math.abs(x - 17) < 8 ? 1 : 2); px(g, x, y, C.mint); px(g, x, y + 1, C.teal); }
  }
  if (crown || stage >= 4) {
    rect(g, 13, 2, 8, 3, C.yellow); px(g, 13, 1, C.yellow); px(g, 17, 0, C.yellow); px(g, 16, 1, C.yellow); px(g, 17, 1, C.yellow); px(g, 20, 1, C.yellow);
    px(g, 15, 3, C.red); px(g, 18, 3, C.sky);
  }
  return g;
}
export const pupSticker = (o: PupOpts = {}) => sticker(pup(o));
export const tailSticker = () => sticker(pupTail());

/** Barbell + raised arms, on one layer, for the overhead-press animation. */
export function pressGear(): Grid {
  const g = makeGrid(W, H);
  rect(g, 5, 3, 24, 2, C.grey);
  rect(g, 1, 0, 4, 8, C.purple); rect(g, 2, 1, 2, 6, C.yellow);
  rect(g, 29, 0, 4, 8, C.purple); rect(g, 30, 1, 2, 6, C.yellow);
  rect(g, 5, 7, 3, 21, C.orange); rect(g, 26, 7, 3, 21, C.orange);
  rect(g, 5, 5, 3, 3, C.cream); rect(g, 26, 5, 3, 3, C.cream);
  return outline(pad(g, 2)); // ink outline only, so the white sticker border does not box in the face
}

/** Sitting pup on a yoga mat, for the food screen. */
export function pupOnMat(): Grid {
  const g = makeGrid(W, 37);
  stamp(g, pup({ mood: "calm", headband: true }), 0, 0);
  rect(g, 1, 33, 32, 3, C.purple); rect(g, 1, 33, 32, 1, C.lilac);
  return sticker(g);
}
export const GRID = { W, H, PAD: 2 };
