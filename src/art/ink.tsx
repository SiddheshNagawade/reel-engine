// Hand-drawn ink: the base of everything that should look made by a person, not generated.
// - strokes are real pen outlines (perfect-freehand, MIT): pressure swells in the middle, tapers at the ends
// - lines "boil": every few frames the line is redrawn a tiny bit differently (cel-animation wobble)
// - shapes and fills can be sketchy (rough.js, MIT): double strokes, overshoot, hachure fills
// - tools: pencil (graphite grain), marker (flat, slightly see-through), ink (crisp brush), crayon, chalk
// - everything DRAWS ON along the stroke, like a hand making it, and can un-draw (erase) when it leaves.
import React, {useMemo} from 'react';
import {getStroke} from 'perfect-freehand';
import {noise2D} from '@remotion/noise';
import {getLength, getPointAtLength, getSubpaths} from '@remotion/paths';
import rough from 'roughjs';
import {sr} from './core';

export type Pt = [number, number];
export type Tool = 'pencil' | 'marker' | 'ink' | 'brush' | 'crayon' | 'chalk';

// size = nib width at 1080 px frame width; thinning = how much pressure changes width
export const TOOLS: Record<Tool, {size: number; thinning: number; smoothing: number; streamline: number; taper: [number, number]; opacity: number; grain: number; rough: number}> = {
  pencil: {size: 5.5, thinning: 0.35, smoothing: 0.6, streamline: 0.35, taper: [18, 26], opacity: 0.88, grain: 0.75, rough: 0.8},
  marker: {size: 15, thinning: 0.08, smoothing: 0.65, streamline: 0.4, taper: [0, 4], opacity: 0.94, grain: 0.08, rough: 0.4},
  ink: {size: 9, thinning: 0.55, smoothing: 0.62, streamline: 0.4, taper: [24, 40], opacity: 1, grain: 0, rough: 0.25},
  brush: {size: 20, thinning: 0.72, smoothing: 0.7, streamline: 0.45, taper: [40, 70], opacity: 1, grain: 0.15, rough: 0.6},
  crayon: {size: 13, thinning: 0.2, smoothing: 0.5, streamline: 0.3, taper: [6, 10], opacity: 0.92, grain: 0.95, rough: 1.4},
  chalk: {size: 12, thinning: 0.15, smoothing: 0.5, streamline: 0.3, taper: [4, 8], opacity: 0.9, grain: 1, rough: 1.6},
};

// ── geometry helpers ───────────────────────────────────────────────────────────────────────────────────────────
const cache = new Map<string, Pt[][]>();
// Any SVG path (one or many subpaths) → point lists along each subpath, one point every `spacing` px.
export const samplePath = (d: string, spacing = 4): Pt[][] => {
  const key = `${spacing}|${d}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out: Pt[][] = [];
  for (const sub of getSubpaths(d)) {
    const len = getLength(sub);
    if (!len) continue;
    const n = Math.max(2, Math.ceil(len / spacing));
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const p = getPointAtLength(sub, (len * i) / n);
      if (p) pts.push([p.x, p.y]);
    }
    out.push(pts);
  }
  if (cache.size > 4000) cache.clear();
  cache.set(key, out);
  return out;
};
export const polyLen = (pts: Pt[]) => {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return s;
};
// the first `frac` of a polyline (by length), last point interpolated: the pen tip while drawing
export const partial = (pts: Pt[], frac: number): Pt[] => {
  if (frac >= 1) return pts;
  if (frac <= 0 || pts.length < 2) return [];
  const total = polyLen(pts), target = total * frac;
  const out: Pt[] = [pts[0]];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (s + seg >= target) {
      const k = (target - s) / Math.max(1e-6, seg);
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]);
      return out;
    }
    s += seg;
    out.push(pts[i]);
  }
  return out;
};
// the LAST `frac` of a polyline (for un-drawing from the start: the line retracts toward its end)
export const tail = (pts: Pt[], frac: number): Pt[] => partial([...pts].reverse(), frac).reverse();
// resample a polyline evenly (so pressure + boil behave the same on long and short segments)
export const even = (pts: Pt[], spacing = 4): Pt[] => {
  if (pts.length < 2) return pts;
  const total = polyLen(pts);
  const n = Math.max(2, Math.ceil(total / spacing));
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const p = partial(pts, i / n);
    out.push(p[p.length - 1] ?? pts[0]);
  }
  return out;
};

// Boil: the whole line is redrawn slightly differently every `every` frames. Spatially smooth noise (by position),
// so the line wobbles like a re-traced drawing, not like static.
export const boil = (pts: Pt[], seed: string, k: number, amp: number, freq = 0.012): Pt[] =>
  amp <= 0 ? pts : pts.map(([x, y]) => [x + noise2D(`${seed}x${k}`, x * freq, y * freq) * amp, y + noise2D(`${seed}y${k}`, x * freq, y * freq) * amp]);

// perfect-freehand outline → filled SVG path
const outlineD = (o: number[][]) => {
  if (o.length < 3) return '';
  let d = `M${o[0][0].toFixed(1)},${o[0][1].toFixed(1)} Q`;
  for (let i = 0; i < o.length; i++) {
    const [x0, y0] = o[i], [x1, y1] = o[(i + 1) % o.length];
    d += `${x0.toFixed(1)},${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)},${((y0 + y1) / 2).toFixed(1)} `;
  }
  return d + 'Z';
};

// One pen stroke → outline path. Pressure follows a hand: lighter at the start, full in the middle, lifts at the end.
export const strokeD = (pts: Pt[], tool: Tool, size: number, done: boolean, seed: string) => {
  if (pts.length < 2) return '';
  const t = TOOLS[tool];
  const n = pts.length;
  const press = pts.map((p, i) => {
    const u = i / Math.max(1, n - 1);
    const shape = Math.min(1, u * 5 + 0.35) * (done ? Math.min(1, (1 - u) * 4 + 0.45) : 1);
    return [p[0], p[1], Math.max(0.15, Math.min(1, shape * (0.88 + sr(`${seed}p${Math.floor(i / 6)}`) * 0.1)))];
  });
  // tapers never longer than ~30 % of the stroke (short dashes stay dashes, not spikes)
  const len = polyLen(pts), cap = len * 0.3;
  const o = getStroke(press, {size, thinning: t.thinning, smoothing: t.smoothing, streamline: t.streamline, simulatePressure: false, last: done,
    start: {taper: Math.min(cap, t.taper[0] * (size / t.size)), cap: true}, end: {taper: done ? Math.min(cap, t.taper[1] * (size / t.size)) : 0, cap: true}});
  return outlineD(o);
};

// ── the <Ink> element: several strokes drawn in order ───────────────────────────────────────────────────────────
// progress 0→1 draws them one after another (shared by length, like one hand drawing them); erase 0→1 un-draws.
export type InkProps = {
  strokes: Pt[][];
  progress?: number;
  erase?: number;
  tool?: Tool;
  color?: string;
  size?: number; // nib width (px); default from the tool
  seed: string;
  frame: number;
  every?: number; // boil: redraw every N frames (3 = classic cel boil); 0 = still
  wobble?: number; // boil amount in px (default by tool)
  opacity?: number;
  scale?: number; // frame width / 1080, so nibs keep their look in 16:9 too
  halo?: boolean; // false = no readability halo; true = also a light halo behind dark ink (over busy footage)
};
const luma = (hex: string) => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 0;
  const v = parseInt(m[1], 16);
  return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
};
export const Ink: React.FC<InkProps> = ({strokes, progress = 1, erase = 0, tool = 'marker', color = '#1a1a1a', size, seed, frame, every = 3, wobble, opacity, scale = 1, halo: halo0}) => {
  const t = TOOLS[tool];
  const nib = (size ?? t.size) * scale;
  const k = every > 0 ? Math.floor(frame / every) % 3 : 0; // cycle 3 drawings, like a hand-drawn boil loop
  const amp = (wobble ?? (1.7 + t.rough * 1.4)) * scale; // boil: clearly redrawn, like hand-drawn animation
  const lens = strokes.map(polyLen);
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const paths: string[] = [];
  strokes.forEach((s, i) => {
    const a = acc / total, b = (acc + lens[i]) / total;
    acc += lens[i];
    const fr = progress >= b ? 1 : progress <= a ? 0 : (progress - a) / (b - a);
    const er = erase <= a ? 0 : erase >= b ? 1 : (erase - a) / (b - a);
    if (fr <= 0 || er >= 1) return;
    let pts = boil(s, `${seed}-${i}`, k, amp);
    pts = partial(pts, fr);
    if (er > 0) pts = tail(pts, 1 - er);
    paths.push(strokeD(pts, tool, nib, fr >= 1 && er <= 0, `${seed}${i}k${k}`)); // line weight changes per redraw too
  });
  const fid = `grain-${tool}-${seed.replace(/[^\w-]/g, '')}`;
  const light = luma(color) > 0.6;
  const halo = halo0 === false ? undefined : light ? `drop-shadow(0 0 ${2 * scale}px rgba(0,0,0,0.45)) drop-shadow(0 ${3 * scale}px ${6 * scale}px rgba(0,0,0,0.3))` : halo0 ? `drop-shadow(0 0 ${2 * scale}px rgba(255,255,255,0.5))` : undefined;
  return (
    <g opacity={opacity ?? t.opacity} style={{mixBlendMode: tool === 'marker' && !light && !halo0 ? 'multiply' : undefined, filter: halo}}>
      {t.grain > 0 && <GrainFilter id={fid} tool={tool} k={k} />}
      <g filter={t.grain > 0 ? `url(#${fid})` : undefined}>
        {paths.map((d, i) => (d ? <path key={i} d={d} fill={color} /> : null))}
      </g>
    </g>
  );
};

// Graphite / crayon / chalk tooth: breaks the fill up with paper-grain holes and roughens the edge a touch.
const GrainFilter: React.FC<{id: string; tool: Tool; k: number}> = ({id, tool, k}) => {
  const g = TOOLS[tool].grain;
  const freq = tool === 'crayon' ? 0.55 : tool === 'chalk' ? 0.75 : 1.1;
  const edge = tool === 'pencil' ? 0.9 : tool === 'crayon' ? 2.2 : tool === 'chalk' ? 2.6 : 0.6;
  // alpha = a - b·noise: more holes with more grain
  const b = 1.4 + g * 1.6, a = 0.55 + b * 0.5;
  return (
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={2} seed={k + 2} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={edge} xChannelSelector="R" yChannelSelector="G" result="d" />
      <feColorMatrix in="n" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${-b} 0 0 0 ${a}`} result="m" />
      <feComposite in="d" in2="m" operator="in" />
    </filter>
  );
};

// ── sketchy shapes and fills (rough.js) ────────────────────────────────────────────────────────────────────────
const gen = rough.generator();
export type RoughOpts = {fill?: string; fillStyle?: 'hachure' | 'solid' | 'zigzag' | 'cross-hatch' | 'dots' | 'scribble' | 'zigzag-line'; hachureGap?: number;
  hachureAngle?: number; fillWeight?: number; stroke?: string; strokeWidth?: number; roughness?: number; bowing?: number};
// Draws an SVG path as a rough sketch (outline + fill). Boils by cycling 3 seeds. Draw-on: the fill strokes and
// outline reveal with stroke-dashes over `progress`.
export const Rough: React.FC<{d: string; seed: string; frame: number; every?: number; progress?: number; opacity?: number} & RoughOpts> = ({d, seed, frame, every = 3, progress = 1, opacity = 1, fill, fillStyle = 'hachure', hachureGap = 9, hachureAngle = -41, fillWeight = 2.6, stroke = 'none', strokeWidth = 3, roughness = 1.3, bowing = 1.2}) => {
  const k = every > 0 ? Math.floor(frame / every) % 3 : 0;
  const s = Math.abs(Math.round(sr(`${seed}${k}`) * 1e6)) + 1;
  const paths = useMemo(() => {
    const dr = gen.path(d, {seed: s, fill, fillStyle, hachureGap, hachureAngle, fillWeight, stroke, strokeWidth, roughness, bowing, preserveVertices: false});
    return gen.toPaths(dr);
  }, [d, s, fill, fillStyle, hachureGap, hachureAngle, fillWeight, stroke, strokeWidth, roughness, bowing]);
  return (
    <g opacity={opacity}>
      {paths.map((p, i) => {
        const isFillLines = p.fill === 'none' && p.stroke !== stroke; // hachure strokes (rough marks them with the fill colour)
        return (
          <path key={i} d={p.d} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" strokeLinejoin="round"
            pathLength={1} strokeDasharray={progress < 1 ? `${progress} 1` : undefined}
            fillOpacity={p.fill && p.fill !== 'none' ? Math.min(1, progress * 1.5) : undefined} opacity={isFillLines ? 0.95 : 1} />
        );
      })}
    </g>
  );
};

// ── shape builders (all return strokes: Pt[][]), seeded so each doodle is a little different ─────────────────
const rot = ([x, y]: Pt, a: number): Pt => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const qpt = (a: Pt, c: Pt, b: Pt, t: number): Pt => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
const curve = (a: Pt, c: Pt, b: Pt, n = 40): Pt[] => Array.from({length: n + 1}, (_, i) => qpt(a, c, b, i / n));

export const doodles = {
  // a curved arrow from → to; the head is drawn as ONE stroke (wing → tip → wing), like a real hand
  arrow(from: Pt, to: Pt, seed: string, bend = 0.22, head = 34): Pt[][] {
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const b = bend * len * (1 + sr(`${seed}b`) * 0.2);
    const c: Pt = [from[0] + dx * 0.5 + nx * b, from[1] + dy * 0.5 + ny * b];
    const shaft = curve(from, c, to, 48);
    const tan = Math.atan2(to[1] - c[1], to[0] - c[0]);
    const h = head * (0.9 + sr(`${seed}h`) * 0.12);
    const w1 = add(to, rot([-h, 0], tan + 0.5 + sr(`${seed}w1`) * 0.08));
    const w2 = add(to, rot([-h, 0], tan - 0.5 + sr(`${seed}w2`) * 0.08));
    return [even(shaft), even([w1, to, w2])];
  },
  // a loose loop around a box: a bit more than one turn, never a perfect ellipse
  loop([x, y, w, h]: [number, number, number, number], seed: string, turns = 1.14): Pt[][] {
    const cx = x + w / 2, cy = y + h / 2, rx = (w / 2) * 1.12, ry = (h / 2) * 1.2;
    const a0 = -2.2 + sr(`${seed}a`) * 0.5, tilt = sr(`${seed}t`) * 0.08, ph = sr(`${seed}p`) * 3;
    const n = 90;
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = a0 + u * Math.PI * 2 * turns;
      const wob = 1 + 0.05 * Math.sin(a * 3 + ph) + (u - 0.5) * 0.08; // drifts out a little: the 2nd pass misses the 1st
      const p = rot([Math.cos(a) * rx * wob, Math.sin(a) * ry * wob], tilt);
      pts.push([cx + p[0], cy + p[1]]);
    }
    return [even(pts)];
  },
  underline(x0: number, x1: number, y: number, seed: string, double = false, wave = 4): Pt[][] {
    const line = (dy: number, s: string, shrink: number): Pt[] => {
      const a = x0 + (x1 - x0) * shrink * 0.3, b = x1 - (x1 - x0) * shrink * 0.1;
      return even(Array.from({length: 24}, (_, i) => {
        const u = i / 23;
        return [a + (b - a) * u, y + dy + Math.sin(u * Math.PI * 2.2 + sr(s) * 2) * wave * 0.5 + u * sr(`${s}s`) * 8] as Pt;
      }));
    };
    return double ? [line(0, `${seed}1`, 0), line(16, `${seed}2`, 0.35)] : [line(0, seed, 0)];
  },
  cross([x, y, w, h]: [number, number, number, number], seed: string): Pt[][] {
    const j = (s: string) => sr(seed + s) * w * 0.06;
    return [even([[x + j('a'), y + j('b')], [x + w + j('c'), y + h + j('d')]]), even([[x + w + j('e'), y + j('f')], [x + j('g'), y + h + j('h')]])];
  },
  check([x, y, w, h]: [number, number, number, number], seed: string): Pt[][] {
    return [even([[x, y + h * 0.55], [x + w * 0.36, y + h + sr(seed) * 4], [x + w, y + sr(`${seed}e`) * 6]])];
  },
  star([cx, cy]: Pt, r: number, seed: string): Pt[][] {
    const pts: Pt[] = [];
    for (let i = 0; i <= 5; i++) {
      const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5 + sr(`${seed}${i}`) * 0.05;
      pts.push([cx + Math.cos(a) * r * (1 + sr(`${seed}r${i}`) * 0.08), cy + Math.sin(a) * r]);
    }
    pts.push(partial([pts[5], pts[1]], 0.3).pop()!); // overshoots the start a bit
    return [even(pts)];
  },
  sparkle([cx, cy]: Pt, r: number, seed: string): Pt[][] {
    const pts: Pt[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const k = 0.18 + 0.82 * Math.pow(Math.abs(Math.cos(2 * a)), 4);
      pts.push([cx + Math.sin(a) * r * k, cy - Math.cos(a) * r * k * (1 + sr(seed) * 0.05)]);
    }
    return [even(pts, 3)];
  },
  heart([cx, cy]: Pt, s: number, seed: string): Pt[][] {
    const pts: Pt[] = [];
    for (let i = 0; i <= 80; i++) {
      const t = Math.PI * 0.02 + (i / 80) * Math.PI * 2.06;
      const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([cx + (x * s) / 16, cy - (y * s) / 16 + sr(`${seed}${Math.floor(i / 20)}`) * s * 0.02]);
    }
    return [even(pts)];
  },
  exclaim([cx, cy]: Pt, h: number, seed: string): Pt[][] {
    return [even([[cx + sr(seed) * 3, cy - h / 2], [cx - h * 0.04, cy + h * 0.22]]), doodles.loop([cx - h * 0.05, cy + h * 0.4, h * 0.1, h * 0.1], `${seed}d`, 1.4)[0]];
  },
  question([cx, cy]: Pt, h: number, seed: string): Pt[][] {
    const s = h / 100;
    const hook: Pt[] = [[-24, -26], [-20, -44], [0, -52], [22, -44], [26, -26], [14, -10], [2, 2], [0, 18]].map(([x, y]) => [cx + x * s + sr(`${seed}${x}`) * 1.5, cy + y * s]);
    return [even(smooth(hook)), doodles.loop([cx - 5 * s, cy + 34 * s, 10 * s, 10 * s], `${seed}d`, 1.4)[0]];
  },
  swirl([cx, cy]: Pt, r: number, seed: string, turns = 2.4): Pt[][] {
    const pts: Pt[] = [];
    for (let i = 0; i <= 120; i++) {
      const u = i / 120, a = u * Math.PI * 2 * turns + sr(seed);
      pts.push([cx + Math.cos(a) * r * u, cy + Math.sin(a) * r * u * 0.9]);
    }
    return [even(pts)];
  },
  // emphasis dashes radiating from a point (the "!" lines around something surprising)
  burst([cx, cy]: Pt, r: number, seed: string, n = 7, a0 = -Math.PI * 0.95, a1 = -Math.PI * 0.05): Pt[][] {
    return Array.from({length: n}, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / Math.max(1, n - 1) + sr(`${seed}${i}`) * 0.08;
      const r0 = r * (1 + sr(`${seed}i${i}`) * 0.08), r1 = r0 + r * (0.38 + sr(`${seed}l${i}`) * 0.12);
      return even([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]]);
    });
  },
  // a box with overshooting corners (each side its own stroke, like a quick sketch)
  box([x, y, w, h]: [number, number, number, number], seed: string, over = 10): Pt[][] {
    const j = (s: string) => sr(seed + s) * 4;
    return [
      even([[x - over + j('a'), y + j('b')], [x + w + over * 0.4, y + j('c')]]),
      even([[x + w + j('d'), y - over * 0.5], [x + w + j('e'), y + h + over]]),
      even([[x + w + over * 0.6, y + h + j('f')], [x - over * 0.3, y + h + j('g')]]),
      even([[x + j('h'), y + h + over * 0.6], [x + j('i'), y - over]]),
    ];
  },
  // speech bubble: rounded body + tail to (tx, ty), one continuous stroke
  bubble([x, y, w, h]: [number, number, number, number], tip: Pt, seed: string): Pt[][] {
    const cx = x + w / 2, cy = y + h / 2, rx = w / 2, ry = h / 2;
    const at = Math.atan2(tip[1] - cy, tip[0] - cx);
    const gap = 0.22;
    const pts: Pt[] = [];
    for (let i = 0; i <= 100; i++) {
      const a = at + gap + (i / 100) * (Math.PI * 2 - gap * 2);
      const sq = 1 + 0.06 * Math.sin(a * 2 + sr(seed)); // a squircle-ish blob
      const c = Math.cos(a), s = Math.sin(a);
      pts.push([cx + Math.sign(c) * Math.pow(Math.abs(c), 0.8) * rx * sq, cy + Math.sign(s) * Math.pow(Math.abs(s), 0.8) * ry * sq]);
    }
    return [even([...pts, tip, pts[0]])];
  },
  // thought cloud: a ring of bumps
  cloud([x, y, w, h]: [number, number, number, number], seed: string, bumps = 9): Pt[][] {
    const cx = x + w / 2, cy = y + h / 2, rx = w / 2, ry = h / 2;
    const pts: Pt[] = [];
    for (let b = 0; b < bumps; b++) {
      const a0 = (b / bumps) * Math.PI * 2, a1 = ((b + 1) / bumps) * Math.PI * 2;
      const p0: Pt = [cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry], p1: Pt = [cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry];
      const am = (a0 + a1) / 2, bulge = 1.28 + sr(`${seed}${b}`) * 0.08;
      pts.push(...curve(p0, [cx + Math.cos(am) * rx * bulge, cy + Math.sin(am) * ry * bulge], p1, 12).slice(b ? 1 : 0));
    }
    return [even(pts)];
  },
  // scribble fill (back-and-forth hatching over a box, like colouring in / scratching out)
  scribble([x, y, w, h]: [number, number, number, number], seed: string, gap = 18): Pt[][] {
    const pts: Pt[] = [];
    const n = Math.max(2, Math.round(h / gap));
    for (let i = 0; i <= n; i++) {
      const yy = y + (h * i) / n;
      const l: Pt = [x + sr(`${seed}l${i}`) * 8, yy + sr(`${seed}a${i}`) * 4], r: Pt = [x + w + sr(`${seed}r${i}`) * 8, yy + gap * 0.5 + sr(`${seed}b${i}`) * 4];
      pts.push(...(i % 2 ? [r, l] : [l, r]));
    }
    return [even(pts)];
  },
  // curly bracket between two points (groups things)
  brace(from: Pt, to: Pt, seed: string, depth = 26): Pt[][] {
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const P = (u: number, d: number): Pt => [from[0] + dx * u + nx * d, from[1] + dy * u + ny * d];
    const pts = [P(0, 0), P(0.06, depth * 0.5), P(0.44, depth * 0.5), P(0.5, depth), P(0.56, depth * 0.5), P(0.94, depth * 0.5), P(1, 0)];
    return [even(smooth(pts.map(([x, y], i) => [x + sr(`${seed}${i}`) * 2, y] as Pt)))];
  },
  // motion lines behind something moving (3 short parallel strokes)
  motion([cx, cy]: Pt, dir: number, len: number, seed: string): Pt[][] {
    return [-1, 0, 1].map((k) => {
      const o = rot([0, k * len * 0.28], dir), l = len * (k ? 0.7 : 1) * (1 + sr(`${seed}${k}`) * 0.1);
      const a = add([cx, cy], o), b = add(a, rot([-l, 0], dir));
      return even([a, b]);
    });
  },
  // hand-drawn rectangle frame around a region (two loose passes)
  frame([x, y, w, h]: [number, number, number, number], seed: string): Pt[][] {
    const j = (s: string, a = 6) => sr(seed + s) * a;
    return [even([[x + j('a'), y + j('b')], [x + w + j('c'), y + j('d')], [x + w + j('e'), y + h + j('f')], [x + j('g'), y + h + j('h')], [x + j('i'), y - 14]])];
  },
};

// Chaikin smoothing for hand-placed control points
export const smooth = (pts: Pt[], iters = 3): Pt[] => {
  let p = pts;
  for (let k = 0; k < iters; k++) {
    const q: Pt[] = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      q.push([p[i][0] * 0.75 + p[i + 1][0] * 0.25, p[i][1] * 0.75 + p[i + 1][1] * 0.25], [p[i][0] * 0.25 + p[i + 1][0] * 0.75, p[i][1] * 0.25 + p[i + 1][1] * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
};
