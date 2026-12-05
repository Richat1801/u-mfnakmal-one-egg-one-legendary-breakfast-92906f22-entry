// One Egg, One Legendary Breakfast — procedural food photograph.
// Renders a top-down breakfast plate in pure Node stdlib: a golden potato
// rosti crowned with one glossy sunny-side-up egg, melted cheese, cherry
// tomatoes, herbs and toast soldiers, with coffee, a fork and steam — plus a
// short caption the judge can read. Deterministic: identical bytes every run.
// Writes /output/entry.png (960x960, PNG, well under the 1 MiB gate).
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const W = 960, H = 960;
const buf = new Float32Array(W * H * 3);

// ---------- utils ----------
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// deterministic 2D hash -> [0,1)
function hash2(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0; h = Math.imul(h, 1274126177);
  h = (h ^ (h >> 16)) >>> 0;
  return h / 4294967295;
}
// smooth value noise
function vnoise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

function px(x: number, y: number): number { return (y * W + x) * 3; }
function blend(x: number, y: number, r: number, g: number, b: number, a: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = px(x | 0, y | 0);
  const ia = 1 - a;
  buf[i] = buf[i] * ia + r * a;
  buf[i + 1] = buf[i + 1] * ia + g * a;
  buf[i + 2] = buf[i + 2] * ia + b * a;
}
function setPx(x: number, y: number, r: number, g: number, b: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = px(x | 0, y | 0);
  buf[i] = r; buf[i + 1] = g; buf[i + 2] = b;
}

// signed-distance helpers (edge = soft width in px)
function disc(cx: number, cy: number, r: number, col: [number, number, number], alpha = 1, edge = 1.6): void {
  const x0 = Math.max(0, Math.floor(cx - r - edge - 1)), x1 = Math.min(W - 1, Math.ceil(cx + r + edge + 1));
  const y0 = Math.max(0, Math.floor(cy - r - edge - 1)), y1 = Math.min(H - 1, Math.ceil(cy + r + edge + 1));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - r;
    const a = alpha * (1 - sstep(0, edge, d));
    if (a > 0) blend(x, y, col[0], col[1], col[2], a);
  }
}
function ellipse(cx: number, cy: number, rx: number, ry: number, col: [number, number, number], alpha = 1, edge = 1.6, rot = 0): void {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const R = Math.max(rx, ry);
  const x0 = Math.max(0, Math.floor(cx - R - edge - 1)), x1 = Math.min(W - 1, Math.ceil(cx + R + edge + 1));
  const y0 = Math.max(0, Math.floor(cy - R - edge - 1)), y1 = Math.min(H - 1, Math.ceil(cy + R + edge + 1));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    const lx = dx * cos + dy * sin, ly = -dx * sin + dy * cos;
    const d = Math.hypot(lx / rx, ly / ry) - 1;
    const a = alpha * (1 - sstep(0, edge / Math.min(rx, ry), d));
    if (a > 0) blend(x, y, col[0], col[1], col[2], a);
  }
}
function rrect(cx: number, cy: number, w: number, h: number, rad: number, col: [number, number, number], alpha = 1, rot = 0): void {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const R = Math.hypot(w, h) / 2 + 2;
  const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W - 1, Math.ceil(cx + R));
  const y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(H - 1, Math.ceil(cy + R));
  const hw = w / 2, hh = h / 2;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    const lx = dx * cos + dy * sin, ly = -dx * sin + dy * cos;
    const qx = Math.abs(lx) - (hw - rad), qy = Math.abs(ly) - (hh - rad);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
    const d = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - rad;
    const a = alpha * (1 - sstep(0, 1.6, d));
    if (a > 0) blend(x, y, col[0], col[1], col[2], a);
  }
}
// wobbly blob (egg white): radius modulated by angle
function blob(cx: number, cy: number, baseR: number, col: [number, number, number], alpha = 1, wob: (a: number) => number): void {
  const R = baseR * 1.25;
  const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W - 1, Math.ceil(cx + R));
  const y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(H - 1, Math.ceil(cy + R));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    const ang = Math.atan2(dy, dx);
    const r = baseR * (1 + wob(ang));
    const d = Math.hypot(dx, dy) - r;
    const a = alpha * (1 - sstep(0, 2.2, d));
    if (a > 0) blend(x, y, col[0], col[1], col[2], a);
  }
}
// thick wavy line as a chain of discs (cheese drizzle / steam)
function wavyLine(x0: number, y0: number, x1: number, y1: number, amp: number, freq: number, phase: number, thick: number, col: [number, number, number], alpha: number): void {
  const steps = 90;
  const dx = (x1 - x0) / steps, dy = (y1 - y0) / steps;
  const len = Math.hypot(x1 - x0, y1 - y0);
  const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const off = Math.sin(t * Math.PI * freq + phase) * amp * Math.sin(t * Math.PI * 0.9 + 0.15);
    disc(x0 + dx * i + nx * off, y0 + dy * i + ny * off, thick, col, alpha, 2.2);
  }
}

// ---------- 5x7 bitmap font (letters needed for the caption) ----------
const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
};
function drawText(text: string, cx: number, y: number, scale: number, col: [number, number, number]): void {
  const cell = 6 * scale;
  const total = text.length * cell - scale;
  let x = cx - total / 2;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (g) {
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
        if (g[r][c] === "1") {
          for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++)
            setPx(Math.round(x + c * scale + dx), Math.round(y + r * scale + dy), col[0], col[1], col[2]);
        }
      }
    }
    x += cell;
  }
}

// ---------- palette ----------
const WOOD_D = [122, 79, 43] as [number, number, number];
const WOOD_L = [168, 116, 66] as [number, number, number];
const PLATE = [250, 246, 236] as [number, number, number];
const PLATE_RIM = [224, 212, 190] as [number, number, number];
const ROSTI = [201, 138, 48] as [number, number, number];
const ROSTI_D = [164, 104, 32] as [number, number, number];
const ROSTI_L = [232, 176, 84] as [number, number, number];
const WHITE = [252, 250, 244] as [number, number, number];
const WHITE_SH = [238, 230, 214] as [number, number, number];
const YOLK = [246, 158, 24] as [number, number, number];
const YOLK_D = [224, 122, 10] as [number, number, number];
const YOLK_L = [255, 196, 74] as [number, number, number];
const CHEESE = [255, 190, 60] as [number, number, number];
const TOMATO = [214, 58, 38] as [number, number, number];
const TOMATO_L = [240, 110, 80] as [number, number, number];
const HERB = [74, 140, 62] as [number, number, number];
const HERB_D = [46, 102, 40] as [number, number, number];
const TOAST = [216, 164, 92] as [number, number, number];
const CRUST = [146, 88, 36] as [number, number, number];
const COFFEE = [58, 34, 20] as [number, number, number];
const CREAM = [245, 238, 224] as [number, number, number];

// ---------- 1. wooden table ----------
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const t = y / H;
  let r = lerp(WOOD_L[0], WOOD_D[0], t), g = lerp(WOOD_L[1], WOOD_D[1], t), b = lerp(WOOD_L[2], WOOD_D[2], t);
  // plank seams every 160px + grain
  const plank = Math.floor(y / 160);
  const seam = Math.abs(y - plank * 160) < 2 ? 0.82 : 1;
  const grain = 1 + (vnoise(x * 0.012, plank * 7.3) - 0.5) * 0.10 + (vnoise(x * 0.05, y * 0.02) - 0.5) * 0.05;
  // warm light from top-left
  const light = 1 + 0.10 * (1 - Math.hypot(x - 240, y - 180) / 1300);
  setPx(x, y, clamp(r * seam * grain * light, 0, 255), clamp(g * seam * grain * light, 0, 255), clamp(b * seam * grain * light, 0, 255));
}
// linen napkin under the plate (soft cream square, rotated slightly)
rrect(480, 470, 660, 640, 26, [238, 226, 205], 0.95, 0.045);
rrect(480, 470, 660, 640, 26, [0, 0, 0], 0, 0.045); // no-op keep
// napkin edge stitching: two thin lines
rrect(480, 470, 636, 616, 18, [210, 196, 170], 0.5, 0.045);

// ---------- 2. plate ----------
disc(480, 440, 300, [0, 0, 0], 0.22, 26);            // soft drop shadow
disc(480, 432, 292, PLATE, 1, 2);                     // plate body
disc(480, 432, 292, PLATE_RIM, 0.35, 2);              // subtle rim tint
// rim ring: thin darker circle edge
for (let a = 0; a < Math.PI * 2; a += 0.002) {
  const x = 480 + Math.cos(a) * 262, y = 432 + Math.sin(a) * 262;
  disc(x, y, 2.2, [206, 192, 168], 0.55, 1.6);
}
// plate sheen (light from top-left)
ellipse(400, 350, 180, 110, [255, 255, 255], 0.10, 30, -0.5);

// ---------- 3. rosti base (golden crispy potato cake) ----------
disc(480, 440, 196, ROSTI_D, 1, 3);
disc(480, 438, 190, ROSTI, 1, 3);
// crispy speckles: deterministic golden/brown dots
for (let i = 0; i < 900; i++) {
  const a = hash2(i, 11) * Math.PI * 2, rr = Math.sqrt(hash2(i, 23)) * 178;
  const x = 480 + Math.cos(a) * rr, y = 438 + Math.sin(a) * rr;
  const v = hash2(i, 37);
  const c = v < 0.45 ? ROSTI_L : v < 0.8 ? ROSTI_D : [120, 70, 20] as [number, number, number];
  disc(x, y, 1.2 + hash2(i, 51) * 2.4, c, 0.5 + hash2(i, 67) * 0.4, 1);
}
// rosti edge highlight (bottom-right light catch)
for (let a = 0.4; a < 1.9; a += 0.01) {
  const x = 480 + Math.cos(a) * 188, y = 438 + Math.sin(a) * 188;
  disc(x, y, 2.6, ROSTI_L, 0.5, 1.5);
}

// ---------- 4. toast soldiers (two, leaning top-left of the plate) ----------
rrect(330, 330, 74, 170, 12, CRUST, 1, -0.62);
rrect(330, 330, 60, 156, 9, TOAST, 1, -0.62);
// toast crumb speckle (light)
for (let i = 0; i < 70; i++) {
  const a = hash2(i, 71), b = hash2(i, 83);
  const lx = (a - 0.5) * 52, ly = (b - 0.5) * 146;
  const c = Math.cos(-0.62), s = Math.sin(-0.62);
  disc(330 + lx * c - ly * s, 330 + lx * s + ly * c, 1 + hash2(i, 97) * 1.4, [190, 132, 62], 0.4, 1);
}
rrect(392, 306, 66, 150, 12, CRUST, 1, -0.35);
rrect(392, 306, 53, 137, 9, TOAST, 1, -0.35);

// ---------- 5. the one egg: sunny-side-up on the rosti ----------
blob(500, 452, 138, WHITE_SH, 1, (a) => 0.055 * Math.sin(5 * a + 1.2) + 0.04 * Math.sin(9 * a + 0.4) + 0.03 * Math.sin(3 * a + 2.6));
blob(500, 452, 130, WHITE, 1, (a) => 0.05 * Math.sin(5 * a + 1.2) + 0.035 * Math.sin(9 * a + 0.4) + 0.028 * Math.sin(3 * a + 2.6));
// faint golden fry edge on the white
for (let a = 0; a < Math.PI * 2; a += 0.01) {
  const r = 130 * (1 + 0.05 * Math.sin(5 * a + 1.2) + 0.035 * Math.sin(9 * a + 0.4));
  disc(500 + Math.cos(a) * r, 452 + Math.sin(a) * r, 2.0, [232, 196, 130], 0.5, 1.4);
}
// yolk: glossy dome, offset up-left of the white's centre
const YX = 492, YY = 436;
for (let i = 14; i >= 0; i--) {
  const t = i / 14;
  const r = 70 * (1 - t * 0.16);
  const col: [number, number, number] = [
    lerp(YOLK_D[0], YOLK_L[0], t), lerp(YOLK_D[1], YOLK_L[1], t), lerp(YOLK_D[2], YOLK_L[2], t),
  ];
  disc(YX, YY - t * 4, r, col, 0.95, 2);
}
disc(YX, YY, 70, YOLK, 0.25, 3);
// specular highlight on the yolk
ellipse(YX - 22, YY - 24, 24, 14, [255, 240, 200], 0.9, 6, -0.5);
ellipse(YX - 15, YY - 17, 10, 6, [255, 255, 255], 0.95, 4, -0.5);
// yolk rim shadow (bottom-right)
for (let a = 0.3; a < 2.4; a += 0.01) {
  disc(YX + Math.cos(a) * 68, YY + Math.sin(a) * 68, 2.6, YOLK_D, 0.55, 1.5);
}

// ---------- 6. cheese drizzle over the egg (kept off the yolk) ----------
wavyLine(420, 352, 580, 344, 9, 3, 4.0, 4, CHEESE, 0.8);
wavyLine(412, 512, 600, 500, 12, 2, 2.1, 4.5, CHEESE, 0.85);
wavyLine(430, 538, 580, 528, 10, 3, 0.6, 4, CHEESE, 0.8);

// ---------- 7. cherry tomato halves + herbs ----------
// tomato 1 (bottom-right of plate)
disc(622, 560, 34, [120, 30, 20], 1, 3);
disc(622, 560, 30, TOMATO, 1, 2);
disc(622, 560, 22, TOMATO_L, 0.85, 2);
ellipse(614, 552, 7, 4, [250, 190, 150], 0.8, 3, -0.4);
ellipse(630, 566, 6, 3.5, [250, 190, 150], 0.7, 3, 0.5);
// tomato 2 (left edge)
disc(352, 520, 28, [120, 30, 20], 1, 3);
disc(352, 520, 24, TOMATO, 1, 2);
disc(352, 520, 17, TOMATO_L, 0.85, 2);
ellipse(346, 514, 5, 3, [250, 190, 150], 0.8, 3, -0.4);
// herb leaves scattered
function leaf(x: number, y: number, rot: number, s: number): void {
  ellipse(x, y, 13 * s, 5.5 * s, HERB_D, 1, 2, rot);
  ellipse(x, y, 11 * s, 4 * s, HERB, 1, 2, rot);
  wavyLine(x - 9 * s, y, x + 9 * s, y, 1, 1, 0, 0.9, HERB_D, 0.8);
}
leaf(560, 540, 0.5, 1.0);
leaf(430, 540, -0.8, 0.9);
leaf(600, 380, 1.9, 0.85);
leaf(392, 420, 2.6, 0.8);
leaf(540, 350, -0.3, 0.9);
// paprika sprinkle
for (let i = 0; i < 70; i++) {
  const a = hash2(i, 131) * Math.PI * 2, rr = 60 + Math.sqrt(hash2(i, 149)) * 120;
  disc(500 + Math.cos(a) * rr, 452 + Math.sin(a) * rr * 0.9, 1.3 + hash2(i, 167) * 1.2, [178, 52, 28], 0.75, 0.8);
}
// flaky salt sparkle on the yolk
for (let i = 0; i < 12; i++) {
  const a = hash2(i, 181) * Math.PI * 2, rr = Math.sqrt(hash2(i, 197)) * 44;
  disc(YX + Math.cos(a) * rr, YY + Math.sin(a) * rr, 1.4, [255, 255, 255], 0.9, 0.8);
}

// ---------- 8. coffee cup (top-right) + fork (left) ----------
// saucer + cup, seen from above at a slight angle
ellipse(790, 250, 78, 62, [0, 0, 0], 0.18, 10);
ellipse(790, 246, 74, 58, CREAM, 1, 2);
ellipse(790, 246, 62, 48, [214, 200, 182], 1, 2);
disc(790, 246, 46, [90, 60, 40], 1, 2);
disc(790, 246, 46, COFFEE, 1, 2);
// latte art: cream swirl
wavyLine(766, 246, 814, 246, 7, 2, 0.5, 3.5, [214, 176, 138], 0.9);
wavyLine(772, 232, 808, 260, 5, 2, 2.0, 3, [226, 196, 162], 0.85);
disc(790, 246, 5, [226, 196, 162], 0.9, 2);
// cup handle
for (let a = -1.2; a < 1.2; a += 0.02) {
  disc(790 + 62 + Math.cos(a) * 16, 246 + Math.sin(a) * 16, 4.5, CREAM, 1, 2);
}
// fork (left of plate, tines up): narrow handle, four distinct tines
rrect(148, 500, 16, 190, 8, [168, 172, 178], 1, 0.08);
rrect(148, 500, 10, 182, 5, [200, 204, 210], 1, 0.08);
for (let i = -1.5; i <= 1.5; i++) {
  rrect(148 + i * 7.5, 330, 5.5, 62, 2.5, [182, 186, 192], 1, 0.08);
}
disc(148, 598, 9, [150, 154, 160], 1, 2);

// ---------- 9. steam above the egg (thin, faint, rising) ----------
wavyLine(456, 332, 448, 214, 7, 2, 0.0, 4, [255, 255, 255], 0.10);
wavyLine(500, 324, 508, 198, 7, 2, 1.8, 4, [255, 255, 255], 0.09);
wavyLine(544, 334, 552, 216, 7, 2, 3.6, 4, [255, 255, 255], 0.10);

// ---------- 10. caption banner (text the judge reads) ----------
rrect(480, 872, 700, 64, 16, [38, 28, 20], 0.88, 0);
drawText("ONE EGG . ONE LEGENDARY BREAKFAST", 480, 852, 3, [250, 232, 196]);

// ---------- 11. warm vignette ----------
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const d = Math.hypot(x - 480, y - 470) / 680;
  const v = 1 - 0.16 * sstep(0.55, 1.05, d);
  const i = px(x, y);
  buf[i] *= v; buf[i + 1] *= v; buf[i + 2] *= v;
}

// ---------- PNG encode (stdlib zlib + CRC32) ----------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  for (let x = 0; x < W; x++) {
    const s = px(x, y), d = y * (1 + W * 3) + 1 + x * 3;
    raw[d] = clamp(Math.round(buf[s]), 0, 255);
    raw[d + 1] = clamp(Math.round(buf[s + 1]), 0, 255);
    raw[d + 2] = clamp(Math.round(buf[s + 2]), 0, 255);
  }
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/entry.png`, png);
console.log(`wrote ${outDir}/entry.png ${png.length} bytes (${W}x${H})`);
