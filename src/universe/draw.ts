/* THE UNIVERSE — canvas renderer. An astronomical atlas with bitmap
   manners: dithered starfields, blocky pixel bodies, hairline orbits,
   monospace labels.

   Information density is progressive: the overview shows only galaxies,
   the core and the beacons. Solar systems resolve as you approach a
   galaxy, planets as you approach a system, moons and artefact labels
   only at planet scale. Zoom is not decoration — it is the disclosure
   mechanism. Selection overrides density: whatever is in the focus
   chain is drawn regardless of zoom, and its relationships animate. */

import type { Body, Scene } from "./scene";

export interface Camera {
  x: number;
  y: number;
  k: number;
}

export interface DrawContext {
  ctx: CanvasRenderingContext2D;
  scene: Scene;
  cam: Camera;
  w: number;
  h: number;
  time: number;
  hoverId: string | null;
  selectedId: string | null;
  chainSet: Set<string>;
  alphaOf: (b: Body) => number; // combined timeline+layer alpha, 0..1
  reducedMotion: boolean;
}

const TAU = Math.PI * 2;
const INK = "232, 228, 216";
const ACCENT = "232, 196, 122";
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/* The core carries the one editorial voice in the atlas: the same italic
   display face the site uses for "practices." — every other label stays mono. */
const CORE_FONT = `italic 22px "Instrument Serif", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif`;
let coreFontRequested = false;
function ensureCoreFont(): void {
  if (coreFontRequested) return;
  coreFontRequested = true;
  try {
    void document.fonts?.load(CORE_FONT);
  } catch {
    /* older browsers — the fallback stack still renders */
  }
}

/* layer thresholds — the disclosure schedule. Overview: galaxies only.
   Galaxy focus: systems + planets. System focus: planets in detail.
   Planet focus: moons and artefacts. */
const L = {
  galaxyLinks: (k: number) => clamp01(1 - (k - 0.3) / 0.22),
  systems: (k: number) => clamp01((k - 0.3) / 0.2),
  planets: (k: number) => clamp01((k - 0.42) / 0.24),
  moons: (k: number) => clamp01((k - 1.6) / 0.6),
  pieces: (k: number) => clamp01((k - 0.5) / 0.28),
  planetLabels: (k: number) => clamp01((k - 0.6) / 0.3),
  pieceLabels: (k: number) => clamp01((k - 1.4) / 0.4),
  galaxyCloud: (k: number) => Math.max(0.18, 1 - (k - 0.45) / 0.5),
};

/* ── deterministic decorations ─────────────────────────────────────────── */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const StarTileCache = new Map<string, HTMLCanvasElement>();

export function makeStarTile(size: number, stars: number, seed: number, bright: number): HTMLCanvasElement {
  const key = `${size}:${stars}:${seed}:${bright}`;
  const cached = StarTileCache.get(key);
  if (cached) return cached;
  const tile = document.createElement("canvas");
  tile.width = tile.height = size;
  const c = tile.getContext("2d")!;
  const rand = mulberry32(seed);
  for (let i = 0; i < stars; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const b = rand();
    if (b < 0.62) c.fillStyle = `rgba(220, 224, 235, ${0.16 * bright})`;
    else if (b < 0.9) c.fillStyle = `rgba(220, 224, 235, ${0.34 * bright})`;
    else c.fillStyle = `rgba(255, 229, 180, ${0.5 * bright})`;
    if (b > 0.965) {
      c.fillRect(x - 1, y, 3, 1);
      c.fillRect(x, y - 1, 1, 3);
    } else {
      c.fillRect(x, y, b > 0.8 ? 2 : 1, b > 0.8 ? 2 : 1);
    }
  }
  StarTileCache.set(key, tile);
  return tile;
}

/* per-galaxy scatter motifs — each domain gets a distinct silhouette */
const ScatterDots: Map<string, Array<{ x: number; y: number; s: number; a: number }>> = new Map();

export function ensureScatter(scene: Scene): void {
  if (ScatterDots.size) return;
  const motifs = ["ellipse", "ring", "bar", "spiral", "core", "wide", "cluster"];
  let gi = 0;
  scene.galaxies.forEach((g) => {
    const rand = mulberry32(91000 + gi * 977);
    const dots: Array<{ x: number; y: number; s: number; a: number }> = [];
    const motif = motifs[gi % motifs.length];
    const n = motif === "cluster" ? 70 : 64;
    for (let i = 0; i < n; i++) {
      let x = 0;
      let y = 0;
      const r = rand();
      switch (motif) {
        case "ellipse": {
          const a = rand() * TAU;
          const rr = 60 + r * 190;
          x = Math.cos(a) * rr;
          y = Math.sin(a) * rr * 0.55;
          break;
        }
        case "ring": {
          const a = rand() * TAU;
          const rr = 175 + r * 60;
          x = Math.cos(a) * rr;
          y = Math.sin(a) * rr;
          break;
        }
        case "bar": {
          const t = (rand() - 0.5) * 440;
          x = t;
          y = t * 0.32 + (rand() - 0.5) * 46;
          break;
        }
        case "spiral": {
          const arm = i % 2;
          const a = rand() * 2.4 + arm * Math.PI;
          const rr = 40 + r * 205;
          x = Math.cos(a) * rr;
          y = Math.sin(a) * rr * 0.8;
          break;
        }
        case "core": {
          const a = rand() * TAU;
          const rr = 30 + r * 120;
          x = Math.cos(a) * rr;
          y = Math.sin(a) * rr * 0.7;
          break;
        }
        case "wide": {
          const a = rand() * TAU;
          const rr = 60 + Math.pow(r, 0.6) * 230;
          x = Math.cos(a) * rr;
          y = Math.sin(a) * rr * 0.75;
          break;
        }
        default: {
          const a = rand() * TAU;
          const rr = 25 + Math.pow(rand(), 0.5) * 210;
          x = Math.cos(a) * rr;
          y = Math.sin(a) * rr;
        }
      }
      dots.push({ x, y, s: rand() > 0.82 ? 3 : 2, a: 0.16 + rand() * 0.3 });
    }
    ScatterDots.set(g.id, dots);
    gi += 1;
  });
}

/* nebula dither-dot halos, one set per galaxy */
const NebulaDots: Map<string, Array<{ x: number; y: number; s: number; a: number }>> = new Map();

export function ensureNebulae(scene: Scene): void {
  if (NebulaDots.size) return;
  let gi = 0;
  scene.galaxies.forEach((g) => {
    const rand = mulberry32(73000 + gi * 613);
    const dots: Array<{ x: number; y: number; s: number; a: number }> = [];
    for (let i = 0; i < 46; i++) {
      const a = rand() * TAU;
      const rr = Math.pow(rand(), 0.7) * 330;
      dots.push({
        x: Math.cos(a) * rr,
        y: Math.sin(a) * rr * 0.6,
        s: 3 + Math.floor(rand() * 4),
        a: 0.02 + rand() * 0.05,
      });
    }
    NebulaDots.set(g.id, dots);
    gi += 1;
  });
}

/* ── projection ────────────────────────────────────────────────────────── */

export function worldToScreen(d: DrawContext, x: number, y: number): [number, number] {
  return [(x - d.cam.x) * d.cam.k + d.w / 2, (y - d.cam.y) * d.cam.k + d.h / 2];
}

/* ── pixel bodies ──────────────────────────────────────────────────────── */

function pixelCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, unit: number): void {
  const s = Math.max(1, Math.round(r / unit));
  for (let dy = -s; dy <= s; dy++) {
    for (let dx = -s; dx <= s; dx++) {
      if (dx * dx + dy * dy <= s * s) {
        ctx.fillRect(x + dx * unit - unit / 2, y + dy * unit - unit / 2, unit, unit);
      }
    }
  }
}

function hsl(h: number, s: number, l: number, a = 1): string {
  return `hsla(${h}, ${s}%, ${l}%, ${a})`;
}

/* ── main entry ────────────────────────────────────────────────────────── */

export function drawUniverse(d: DrawContext): void {
  const { ctx, cam, w, h, time } = d;
  ctx.save();
  ctx.fillStyle = "#04060c";
  ctx.fillRect(0, 0, w, h);

  /* starfield — two parallax layers, screen-space tiled */
  drawStars(d, 0.045, 0.55, 512, 130, 11);
  drawStars(d, 0.1, 0.9, 512, 90, 23);

  /* world space */
  ctx.translate(w / 2, h / 2);
  ctx.scale(cam.k, cam.k);
  ctx.translate(-cam.x, -cam.y);
  const hair = 1 / cam.k;

  drawNebulae(d);
  drawGalaxyLinks(d, hair);
  drawBodyLinksStatic(d, hair);
  drawOrbits(d, hair);
  drawGalaxies(d, time);
  drawSystems(d, hair);
  drawPlanets(d, time);
  drawMoons(d);
  drawPieces(d);
  drawBeacons(d, time);
  drawSelectionRelations(d, hair, time);

  ctx.restore();

  /* screen space labels + reticles */
  drawLabels(d);
  drawReticle(d, time);
}

/* ── layers ────────────────────────────────────────────────────────────── */

function drawStars(d: DrawContext, parallax: number, bright: number, size: number, n: number, seed: number): void {
  const { ctx, cam, w, h } = d;
  const tile = makeStarTile(size, n, seed, bright);
  const ox = ((-cam.x * cam.k * parallax) % size + size) % size;
  const oy = ((-cam.y * cam.k * parallax) % size + size) % size;
  ctx.save();
  ctx.translate(ox, oy);
  const pattern = ctx.createPattern(tile, "repeat");
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(-ox, -oy, w + size, h + size);
  }
  ctx.restore();
}

function drawNebulae(d: DrawContext): void {
  const { ctx, scene } = d;
  scene.galaxies.forEach((g) => {
    const dots = NebulaDots.get(g.id);
    if (!dots) return;
    ctx.fillStyle = hsl(g.hue, 45, 55);
    for (const p of dots) {
      ctx.globalAlpha = p.a;
      ctx.fillRect(g.x + p.x, g.y + p.y, p.s, p.s);
    }
  });
  ctx.globalAlpha = 1;
}

function drawGalaxyLinks(d: DrawContext, hair: number): void {
  const a = L.galaxyLinks(d.cam.k);
  if (a <= 0.01) return;
  const { ctx, scene } = d;
  ctx.strokeStyle = `rgba(${INK}, ${0.16 * a})`;
  ctx.lineWidth = hair;
  for (const l of scene.galaxyLinks) {
    const ga = scene.galaxies.get(l.a);
    const gb = scene.galaxies.get(l.b);
    if (!ga || !gb) continue;
    ctx.beginPath();
    const mx = (ga.x + gb.x) / 2;
    const my = (ga.y + gb.y) / 2;
    const dx = gb.x - ga.x;
    const dy = gb.y - ga.y;
    const nx = -dy * 0.12;
    const ny = dx * 0.12;
    ctx.moveTo(ga.x, ga.y);
    ctx.quadraticCurveTo(mx + nx, my + ny, gb.x, gb.y);
    ctx.stroke();
  }
}

function drawBodyLinksStatic(d: DrawContext, hair: number): void {
  const a = Math.min(L.planets(d.cam.k), 0.35);
  if (a <= 0.01) return;
  const { ctx, scene } = d;
  ctx.strokeStyle = `rgba(${INK}, ${a})`;
  ctx.lineWidth = hair;
  ctx.setLineDash([4 * hair, 4 * hair]);
  for (const l of scene.bodyLinks) {
    const ba = scene.bodiesById.get(l.a);
    const bb = scene.bodiesById.get(l.b);
    if (!ba || !bb) continue;
    ctx.beginPath();
    ctx.moveTo(ba.x, ba.y);
    ctx.lineTo(bb.x, bb.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawOrbits(d: DrawContext, hair: number): void {
  const { ctx, scene, cam } = d;
  const sysA = L.systems(cam.k);
  const plA = L.planets(cam.k);
  const moA = L.moons(cam.k);
  scene.systemsOf.forEach((systems, gid) => {
    const g = scene.galaxies.get(gid);
    if (!g) return;
    for (const s of systems) {
      const a = sysA * d.alphaOf(s);
      if (a <= 0.01) continue;
      ctx.strokeStyle = hsl(g.hue, 30, 60, 0.13 * a);
      ctx.lineWidth = hair;
      ctx.beginPath();
      ctx.arc(g.x, g.y, s.orbitR, 0, TAU);
      ctx.stroke();
    }
  });
  scene.planetsOf.forEach((planets, sid) => {
    const s = scene.bodiesById.get(sid);
    if (!s) return;
    const g = s.galaxyId ? scene.galaxies.get(s.galaxyId) : undefined;
    for (const p of planets) {
      const a = plA * d.alphaOf(p);
      if (a <= 0.01) continue;
      ctx.strokeStyle = hsl(g?.hue ?? 210, 30, 62, 0.14 * a);
      ctx.lineWidth = hair;
      ctx.beginPath();
      ctx.arc(s.x, s.y, p.orbitR, 0, TAU);
      ctx.stroke();
    }
  });
  if (moA > 0.01) {
    scene.moonsOf.forEach((moons, pid) => {
      const p = scene.bodiesById.get(pid);
      if (!p) return;
      for (const m of moons) {
        const a = moA * d.alphaOf(m);
        if (a <= 0.01) continue;
        ctx.strokeStyle = `rgba(${INK}, ${0.16 * a})`;
        ctx.lineWidth = hair;
        ctx.beginPath();
        ctx.arc(p.x, p.y, m.orbitR, 0, TAU);
        ctx.stroke();
      }
    });
  }
}

function drawGalaxies(d: DrawContext, time: number): void {
  const { ctx, scene, cam } = d;
  const cloudA = L.galaxyCloud(cam.k);
  ensureScatter(scene);
  ensureNebulae(scene);
  scene.galaxies.forEach((g) => {
    const alpha = d.alphaOf(g);
    if (alpha <= 0.01) return;
    const dots = ScatterDots.get(g.id) ?? [];
    const focused = d.chainSet.has(g.id);
    const ca = alpha * (focused ? Math.max(cloudA, 0.5) : cloudA);
    ctx.fillStyle = hsl(g.hue, 55, 68);
    for (const p of dots) {
      ctx.globalAlpha = p.a * ca;
      ctx.fillRect(g.x + p.x, g.y + p.y, p.s, p.s);
    }
    ctx.globalAlpha = 1;
    /* core glow */
    const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 60);
    grad.addColorStop(0, hsl(g.hue, 70, 78, 0.5 * alpha));
    grad.addColorStop(1, hsl(g.hue, 70, 78, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 60, 0, TAU);
    ctx.fill();
  });
  void time;
}

function drawSystems(d: DrawContext, hair: number): void {
  const { ctx, scene, cam } = d;
  const a = L.systems(cam.k);
  if (a <= 0.01) return;
  scene.systemsOf.forEach((systems) => {
    for (const s of systems) {
      const sa = a * d.alphaOf(s);
      if (sa <= 0.01) continue;
      const focused = d.chainSet.has(s.id);
      ctx.fillStyle = hsl(s.hue, 40, 72, (focused ? 0.95 : 0.55) * sa);
      /* square hub, rotated 45° — a collecting point, not a fake sun */
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.PI / 4);
      const r = focused ? 7 : 5;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
      void hair;
    }
  });
}

function drawPlanets(d: DrawContext, time: number): void {
  const { ctx, scene, cam } = d;
  const a = L.planets(cam.k);
  if (a <= 0.01) return;
  const collect: Body[] = [];
  scene.planetsOf.forEach((ps) => collect.push(...ps));
  scene.looseOf.forEach((ps) => collect.push(...ps));
  for (const p of collect) {
    const pa = a * d.alphaOf(p);
    if (pa <= 0.01) continue;
    const screenR = p.drawR * cam.k;
    const focused = d.chainSet.has(p.id) || d.hoverId === p.id || d.selectedId === p.id;
    ctx.fillStyle = hsl(p.hue, focused ? 68 : 48, focused ? 70 : 60, focused ? Math.max(pa, 0.95) : 0.85 * pa);
    if (screenR < 2.4) {
      ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
    } else if (screenR < 5) {
      const s = Math.max(1, screenR);
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    } else {
      pixelCircle(ctx, p.x, p.y, p.drawR, Math.max(1.6, p.drawR / 6));
      /* terminator shading — light comes from the core of the universe */
      if (screenR > 9) {
        ctx.fillStyle = `rgba(4, 6, 12, ${0.35 * pa})`;
        const dx = p.x - 0;
        const dy = p.y - 0;
        const len = Math.hypot(dx, dy) || 1;
        pixelCircle(ctx, p.x + (dx / len) * p.drawR * 0.38, p.y + (dy / len) * p.drawR * 0.38, p.drawR * 0.72, Math.max(1.6, p.drawR / 6));
      }
    }
    /* bright ring for cross-linked objects */
    if (p.bright && !focused) {
      ctx.strokeStyle = `rgba(${INK}, ${0.4 * pa})`;
      ctx.lineWidth = 1 / cam.k;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.drawR + 4, 0, TAU);
      ctx.stroke();
    }
  }
  void time;
}

function drawMoons(d: DrawContext): void {
  const { ctx, scene, cam } = d;
  const a = L.moons(cam.k);
  if (a <= 0.01) return;
  scene.moonsOf.forEach((moons) => {
    for (const m of moons) {
      const ma = a * d.alphaOf(m);
      if (ma <= 0.01) continue;
      ctx.fillStyle = `rgba(${INK}, ${0.9 * ma})`;
      ctx.fillRect(m.x - 2, m.y - 2, 4, 4);
    }
  });
  void cam;
}

function drawPieces(d: DrawContext): void {
  const { ctx, scene, cam } = d;
  const writingFocused = d.chainSet.has("galaxy-writing");
  let a = L.pieces(cam.k);
  if (writingFocused) a = Math.max(a, 0.9);
  if (a <= 0.01) return;
  for (const p of scene.pieces) {
    const pa = a * d.alphaOf(p);
    if (pa <= 0.01) continue;
    const isSel = d.selectedId === p.id || d.hoverId === p.id;
    ctx.fillStyle = isSel ? `rgba(${ACCENT}, ${pa})` : `rgba(214, 208, 188, ${0.62 * pa})`;
    const s = p.bright || isSel ? 4 : 3;
    ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
  }
  void cam;
}

function drawBeacons(d: DrawContext, time: number): void {
  const { ctx, scene } = d;
  for (const b of scene.beacons) {
    const ba = d.alphaOf(b);
    if (ba <= 0.01) continue;
    const pulse = d.reducedMotion ? 0 : (Math.sin(time / 700 + b.x) + 1) / 2;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = `rgba(${ACCENT}, ${0.85 * ba})`;
    ctx.lineWidth = 1.4 / d.cam.k;
    const r = b.drawR;
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = `rgba(${ACCENT}, ${(0.12 + pulse * 0.22) * ba})`;
    ctx.strokeRect(-r - 6 - pulse * 5, -r - 6 - pulse * 5, (r + 6 + pulse * 5) * 2, (r + 6 + pulse * 5) * 2);
    ctx.restore();
  }
}

/* selection: relationships animate — marching dashes toward related bodies */
function drawSelectionRelations(d: DrawContext, hair: number, time: number): void {
  const { ctx, scene, selectedId } = d;
  if (!selectedId) return;
  const sel = scene.bodiesById.get(selectedId);
  if (!sel) return;
  const related = new Set<string>();
  for (const l of scene.bodyLinks) {
    if (l.a === selectedId) related.add(l.b);
    if (l.b === selectedId) related.add(l.a);
  }
  if (!related.size) return;
  ctx.strokeStyle = `rgba(${ACCENT}, 0.8)`;
  ctx.lineWidth = Math.max(hair, 1.1 / d.cam.k);
  ctx.setLineDash([7 / d.cam.k, 6 / d.cam.k]);
  ctx.lineDashOffset = d.reducedMotion ? 0 : -(time / 40) / d.cam.k;
  for (const id of related) {
    const b = scene.bodiesById.get(id);
    if (!b) continue;
    ctx.beginPath();
    ctx.moveTo(sel.x, sel.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    /* marker on the related body */
    ctx.setLineDash([]);
    ctx.strokeStyle = `rgba(${ACCENT}, 0.9)`;
    ctx.beginPath();
    ctx.arc(b.x, b.y, (b.drawR + 6), 0, TAU);
    ctx.stroke();
    ctx.setLineDash([7 / d.cam.k, 6 / d.cam.k]);
  }
  ctx.setLineDash([]);
}

/* ── screen-space passes ───────────────────────────────────────────────── */

function labelAlphaFor(d: DrawContext, b: Body): number {
  const { cam } = d;
  let a = 0;
  if (b.kind === "galaxy") a = 1;
  else if (b.kind === "core") a = 1;
  else if (b.kind === "beacon") a = 0.85;
  else if (b.kind === "star") a = Math.max(L.systems(cam.k), 0.5);
  else if (b.kind === "system") a = L.systems(cam.k);
  else if (b.kind === "planet") a = L.planetLabels(cam.k);
  else if (b.kind === "moon") a = L.moons(cam.k);
  else if (b.kind === "piece") a = L.pieceLabels(cam.k);
  if (d.chainSet.has(b.id) || d.hoverId === b.id || d.selectedId === b.id) a = 1;
  return Math.min(a, d.alphaOf(b) > 0.01 ? 1 : 0) * (d.alphaOf(b) > 0.01 ? 1 : 0);
}

function drawCoreLabel(
  d: DrawContext,
  placed: Array<{ x1: number; y1: number; x2: number; y2: number }>,
): void {
  const { ctx, scene } = d;
  const b = scene.core;
  const a = labelAlphaFor(d, b);
  if (a <= 0.02) return;
  const [sx, sy] = worldToScreen(d, b.x, b.y);
  if (sx < -80 || sy < -30 || sx > d.w + 80 || sy > d.h + 30) return;
  ensureCoreFont();
  const isHot = d.hoverId === b.id || d.selectedId === b.id;
  const spacing = ctx as CanvasRenderingContext2D & { letterSpacing: string };
  try {
    spacing.letterSpacing = "normal";
  } catch {
    /* older browsers */
  }
  ctx.font = CORE_FONT;
  const text = b.label;
  const tw = ctx.measureText(text).width;
  const hh = 26;
  placed.push({ x1: sx - tw / 2, y1: sy - hh / 2, x2: sx + tw / 2, y2: sy + hh / 2 });
  ctx.fillStyle = isHot ? `rgba(${ACCENT}, ${a})` : `rgba(${INK}, ${0.95 * a})`;
  ctx.textAlign = "center";
  ctx.fillText(text, sx, sy);
  ctx.textAlign = "left";
  try {
    spacing.letterSpacing = "0.12em";
  } catch {
    /* older browsers */
  }
}

function drawLabels(d: DrawContext): void {
  const { ctx, scene, cam } = d;
  ctx.textBaseline = "middle";
  try {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0.12em";
  } catch {
    /* older browsers */
  }
  /* label placement with collision avoidance: right side if it fits,
     else left side, else omitted at this zoom (hover/selection shows it) */
  const placed: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const draw = (b: Body, size: number, gap: number, dim: number) => {
    const a = labelAlphaFor(d, b);
    if (a <= 0.02) return;
    const [sx, sy] = worldToScreen(d, b.x, b.y);
    if (sx < -80 || sy < -30 || sx > d.w + 80 || sy > d.h + 30) return;
    const isHot = d.hoverId === b.id || d.selectedId === b.id;
    ctx.font = `${size}px "JetBrains Mono", ui-monospace, monospace`;
    const text = b.label.toUpperCase();
    const tw = ctx.measureText(text).width;
    const hh = size + 5;
    const trySide = (left: boolean) => {
      const x1 = left ? sx - gap - tw : sx + gap;
      const rect = { x1, y1: sy - hh / 2, x2: x1 + tw, y2: sy + hh / 2 };
      if (rect.x1 < 4 || rect.x2 > d.w - 4) return false;
      for (const p of placed) {
        if (rect.x1 < p.x2 + 3 && rect.x2 > p.x1 - 3 && rect.y1 < p.y2 + 2 && rect.y2 > p.y1 - 2) return false;
      }
      placed.push(rect);
      ctx.fillStyle = isHot ? `rgba(${ACCENT}, ${a})` : `rgba(${INK}, ${dim * a})`;
      ctx.textAlign = left ? "right" : "left";
      ctx.fillText(text, left ? sx - gap : sx + gap, sy);
      ctx.textAlign = "left";
      return true;
    };
    if (isHot) {
      /* the hovered/selected label always shows */
      const flip = sx + gap + tw > d.w - 6;
      ctx.fillStyle = `rgba(${ACCENT}, ${a})`;
      ctx.textAlign = flip ? "right" : "left";
      ctx.fillText(text, flip ? sx - gap : sx + gap, sy);
      ctx.textAlign = "left";
      return;
    }
    if (!trySide(false)) trySide(true);
  };
  scene.galaxies.forEach((g) => draw(g, 12, 18, 0.92));
  drawCoreLabel(d, placed);
  for (const b of scene.beacons) draw(b, 9.5, 16, 0.75);
  scene.systemsOf.forEach((systems) => {
    for (const s of systems) draw(s, 9.5, 14, 0.62);
  });
  scene.planetsOf.forEach((ps) => {
    for (const p of ps) draw(p, 9, 12, 0.6);
  });
  scene.looseOf.forEach((ps) => {
    for (const p of ps) draw(p, 9, 12, 0.6);
  });
  scene.moonsOf.forEach((ms) => {
    for (const m of ms) draw(m, 8, 9, 0.5);
  });
  if (L.pieceLabels(cam.k) > 0.02) {
    for (const p of scene.pieces) draw(p, 8, 9, 0.55);
  }
  try {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0em";
  } catch {
    /* ignore */
  }
}

function drawReticle(d: DrawContext, time: number): void {
  const { ctx, selectedId, cam } = d;
  if (!selectedId) return;
  const b = scene_bodies(d).get(selectedId);
  if (!b) return;
  const [sx, sy] = worldToScreen(d, b.x, b.y);
  const r = Math.max(14, b.drawR * cam.k + 10);
  const pulse = d.reducedMotion ? 0 : Math.sin(time / 500) * 1.5;
  ctx.strokeStyle = `rgba(${ACCENT}, 0.95)`;
  ctx.lineWidth = 1.2;
  const c = 5;
  /* four corner ticks */
  for (const [tx, ty] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(sx + tx * r, sy + ty * r - ty * c);
    ctx.lineTo(sx + tx * r, sy + ty * r);
    ctx.lineTo(sx + tx * r - tx * c, sy + ty * r);
    ctx.stroke();
  }
  if (pulse) {
    ctx.strokeStyle = `rgba(${ACCENT}, 0.3)`;
    ctx.strokeRect(sx - r - 4 - pulse, sy - r - 4 - pulse, (r + 4 + pulse) * 2, (r + 4 + pulse) * 2);
  }
}

function scene_bodies(d: DrawContext): Map<string, Body> {
  return d.scene.bodiesById;
}

/* ── hit testing ───────────────────────────────────────────────────────── */

export interface HitEnv {
  scene: Scene;
  cam: Camera;
  w: number;
  h: number;
  chainSet: Set<string>;
  alphaOf: (b: Body) => number;
}

export function hitTest(d: HitEnv, sx: number, sy: number): Body | null {
  const { scene, cam } = d;
  const wx = (sx - d.w / 2) / cam.k + cam.x;
  const wy = (sy - d.h / 2) / cam.k + cam.y;
  let best: Body | null = null;
  let bestDist = Infinity;
  const consider = (b: Body, visible: boolean) => {
    if (!visible) return;
    const dist = Math.hypot(wx - b.x, wy - b.y);
    const eff = Math.max(b.hitR, 12 / cam.k);
    if (dist <= eff && dist < bestDist) {
      best = b;
      bestDist = dist;
    }
  };
  /* top-most first: moons > pieces > planets > systems > stars > galaxies > beacons */
  scene.moonsOf.forEach((ms) => {
    for (const m of ms) consider(m, d.alphaOf(m) > 0.05);
  });
  if (L.pieces(cam.k) > 0.05 || d.chainSet.has("galaxy-writing")) {
    for (const p of scene.pieces) consider(p, true);
  }
  scene.planetsOf.forEach((ps) => {
    for (const p of ps) consider(p, d.alphaOf(p) > 0.05 && L.planets(cam.k) > 0.03);
  });
  scene.looseOf.forEach((ps) => {
    for (const p of ps) consider(p, d.alphaOf(p) > 0.05 && L.planets(cam.k) > 0.03);
  });
  scene.systemsOf.forEach((ss) => {
    for (const s of ss) consider(s, d.alphaOf(s) > 0.05 && L.systems(cam.k) > 0.03);
  });
  scene.starOf.forEach((s) => consider(s, d.alphaOf(s) > 0.05));
  scene.galaxies.forEach((g) => consider(g, d.alphaOf(g) > 0.05));
  for (const b of scene.beacons) consider(b, true);
  consider(scene.core, true);
  return best;
}
