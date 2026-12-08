// Shared tools for the art styles (src/art/styles/*): screens, paper, boil, stepped time, seeded randomness.
// Everything here is procedural (SVG filters + CSS), so a style needs no image files and renders the same every frame.
import React from 'react';
import {random} from 'remotion';

// ── time feel ──────────────────────────────────────────────────────────────────────────────────────────────────
// Animation "on twos/threes": hand-made styles (collage, comic, sketch) move in steps like stop-motion or cel
// animation, never butter-smooth. step(frame, 3) holds each pose for 3 frames.
export const step = (frame: number, n: number) => (n <= 1 ? frame : Math.floor(frame / n) * n);
// Seeded random in [0,1) / [-1,1): same seed + same frame = same value (Remotion renders frames in parallel).
export const rnd = (seed: string | number) => random(`art-${seed}`);
export const sr = (seed: string | number) => rnd(seed) * 2 - 1;
// Stop-motion jitter: each held pose is re-placed a little (paper cut-outs never sit perfectly still).
export const jitter = (seed: string, frame: number, amp: number, every = 3) => {
  const k = Math.floor(frame / every);
  return {x: sr(`${seed}x${k}`) * amp, y: sr(`${seed}y${k}`) * amp, r: sr(`${seed}r${k}`) * amp * 0.35};
};

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = {
  out: (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3),
  in: (x: number) => Math.pow(Math.min(1, Math.max(0, x)), 3),
  io: (x: number) => {
    const t = Math.min(1, Math.max(0, x));
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  },
  back: (x: number) => {
    const t = Math.min(1, Math.max(0, x)), c = 1.7;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  },
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// 0 → 1 between frames a and b (clamped), with optional easing
export const prog = (frame: number, a: number, b: number, e: (x: number) => number = (x) => x) =>
  e(Math.min(1, Math.max(0, (frame - a) / Math.max(1e-6, b - a))));

// ── colour ─────────────────────────────────────────────────────────────────────────────────────────────────────
export const hexRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255) as [number, number, number];
};
// feComponentTransfer table that maps luminance 0→1 onto a colour ramp (dark → light), per channel
export const ramp = (cols: string[]) => {
  const rgb = cols.map(hexRgb);
  return [0, 1, 2].map((c) => rgb.map((x) => x[c].toFixed(3)).join(' '));
};

// ── SVG filter plumbing ────────────────────────────────────────────────────────────────────────────────────────
// Filters are applied to HTML (the footage wrapper) with CSS `filter: url(#id)`. userSpaceOnUse = CSS pixels of
// the wrapper, which always fills the frame, so W×H are the real frame size.
export const Defs: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={0} height={0} style={{position: 'absolute', width: 0, height: 0, overflow: 'hidden'}} aria-hidden>
    <defs>{children}</defs>
  </svg>
);
export const filterBox = (W: number, H: number) =>
  ({x: 0, y: 0, width: W, height: H, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', colorInterpolationFilters: 'sRGB'} as const);

// Luminance of SourceGraphic into r=g=b (alpha kept)
export const LUMA = '0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0 0 0 1 0';

// A halftone screen built INSIDE the filter (no image to load, so the first rendered frame already has it):
// one soft dot per cell (a tiny flood blurred into a round falloff), tiled over the frame. Output: grey value
// P = 0 at a dot's centre → 1 between dots, in r,g,b, alpha 1.
// lattice 'square' = dots on a grid (0°), 'diamond' = a second dot in each cell's corners (a 45° screen).
export const ScreenPrims: React.FC<{cell: number; W: number; H: number; result: string; lattice?: 'square' | 'diamond'; ox?: number; oy?: number}> = ({cell, W, H, result, lattice = 'square', ox = 0, oy = 0}) => {
  const c = Math.round(cell);
  const id = result;
  // 'diamond': two dots per cell on its diagonal = a square lattice turned 45° (spacing c/√2)
  const pts: [number, number][] = lattice === 'square' ? [[c / 2, c / 2]] : [[c / 4, c / 4], [(3 * c) / 4, (3 * c) / 4]];
  const s = Math.max(0.8, (lattice === 'square' ? c : c * 0.7071) * 0.26); // blur radius: the dot falloff fills its cell
  return (
    <>
      {pts.map(([x, y], i) => (
        <feFlood key={i} floodColor="#000" floodOpacity={1} x={ox + x - 0.5} y={oy + y - 0.5} width={1} height={1} result={`${id}-f${i}`} />
      ))}
      {pts.length > 1 ? (
        <feMerge x={ox} y={oy} width={c} height={c} result={`${id}-pts`}>
          {pts.map((_, i) => <feMergeNode key={i} in={`${id}-f${i}`} />)}
        </feMerge>
      ) : null}
      <feGaussianBlur in={pts.length > 1 ? `${id}-pts` : `${id}-f0`} stdDeviation={s} x={ox} y={oy} width={c} height={c} result={`${id}-blob`} />
      {/* normalise: the blurred dot's peak alpha is tiny; stretch so the centre reaches 1 and the gaps reach 0 */}
      <feComponentTransfer in={`${id}-blob`} x={ox} y={oy} width={c} height={c} result={`${id}-norm`}>
        <feFuncA type="linear" slope={2 * Math.PI * s * s} intercept={0} />
      </feComponentTransfer>
      <feTile in={`${id}-norm`} x={0} y={0} width={W} height={H} result={`${id}-tile`} />
      {/* alpha (1 at centres) → grey P (0 at centres), opaque */}
      <feColorMatrix in={`${id}-tile`} type="matrix" values="0 0 0 -1 1  0 0 0 -1 1  0 0 0 -1 1  0 0 0 0 1" result={result} />
    </>
  );
};

// Ink mask from a grey image G (darkness wanted where G is dark) and a screen P: ink where G + P < 1.
// Output: alpha = ink (soft-edged), colour = `color`.
export const InkFromScreen: React.FC<{g: string; screen: string; color: string; result: string; gain?: number; bias?: number; opacity?: number}> = ({g, screen, color, result, gain = 9, bias = 0, opacity = 1}) => (
  <>
    <feComposite in={g} in2={screen} operator="arithmetic" k1={0} k2={1} k3={1} k4={bias} result={`${result}-sum`} />
    {/* sum < 1 → ink. (1 - sum)·gain, clamped: a steep but anti-aliased threshold */}
    <feColorMatrix in={`${result}-sum`} type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${-gain} 0 0 0 ${gain}`} result={`${result}-a`} />
    <feFlood floodColor={color} floodOpacity={opacity} result={`${result}-c`} />
    <feComposite in={`${result}-c`} in2={`${result}-a`} operator="in" result={result} />
  </>
);

// Difference-of-Gaussians ink lines (how comics/sketch/blueprint get outlines from real footage).
// Output: alpha = line strength, colour = `color`.
export const DogLines: React.FC<{src: string; result: string; color: string; fine?: number; coarse?: number; gain?: number; cut?: number}> = ({src, result, color, fine = 1.1, coarse = 2.6, gain = 14, cut = 0.04}) => (
  <>
    <feGaussianBlur in={src} stdDeviation={fine} result={`${result}-g1`} />
    <feGaussianBlur in={src} stdDeviation={coarse} result={`${result}-g2`} />
    {/* lines on the dark side of edges: g2 - g1 > 0. Arithmetic also acts on alpha, so subtract via (1 - g1) to keep
        alpha at 1 (g2 + (1 - g1) - 1); a plain g2 - g1 has alpha 0 and draws nothing. */}
    <feColorMatrix in={`${result}-g1`} type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" result={`${result}-i1`} />
    <feComposite in={`${result}-g2`} in2={`${result}-i1`} operator="arithmetic" k1={0} k2={1} k3={1} k4={-1} result={`${result}-d`} />
    <feColorMatrix in={`${result}-d`} type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${gain} 0 0 0 ${-cut * gain}`} result={`${result}-a`} />
    <feFlood floodColor={color} result={`${result}-c`} />
    <feComposite in={`${result}-c`} in2={`${result}-a`} operator="in" result={result} />
  </>
);

// Paper: fibres + a little tooth, lit from the top-left. Drawn as its own element (behind or over the picture).
export const Paper: React.FC<{color: string; id: string; seed?: number; tooth?: number; fibre?: number; opacity?: number; blend?: React.CSSProperties['mixBlendMode']}> = ({color, id, seed = 3, tooth = 0.9, fibre = 0.32, opacity = 1, blend}) => (
  <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity, mixBlendMode: blend}} preserveAspectRatio="none">
    <filter id={`paper-${id}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={3} seed={seed} result="n" />
      <feDiffuseLighting in="n" lightingColor="#fff" surfaceScale={tooth} result="lit">
        <feDistantLight azimuth={45} elevation={58} />
      </feDiffuseLighting>
      <feTurbulence type="fractalNoise" baseFrequency="0.02 0.22" numOctaves={2} seed={seed + 7} result="fib" />
      <feColorMatrix in="fib" type="matrix" values={`0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${fibre} 0 0 0 0`} result="fibA" />
      <feFlood floodColor={color} result="base" />
      <feBlend in="lit" in2="base" mode="multiply" result="b1" />
      <feComposite in="fibA" in2="b1" operator="over" result="b2" />
      <feComposite in="b2" in2="SourceGraphic" operator="in" />
    </filter>
    <rect width="100%" height="100%" fill={color} filter={`url(#paper-${id})`} />
  </svg>
);

// Grainy noise layer (ink speckle, film dust, VHS snow). `every` = refresh every N frames.
export const Noise: React.FC<{id: string; frame: number; every?: number; freq?: number; opacity?: number; blend?: React.CSSProperties['mixBlendMode']; tint?: string; contrast?: number}> = ({id, frame, every = 2, freq = 0.85, opacity = 0.2, blend = 'multiply', tint, contrast = 1.6}) => {
  const seed = Math.floor(frame / every) % 97;
  return (
    <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity, mixBlendMode: blend, pointerEvents: 'none'}} preserveAspectRatio="none">
      <filter id={`noise-${id}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={2} seed={seed} />
        <feColorMatrix type="matrix" values={`${contrast} 0 0 0 ${-(contrast - 1) / 2}  ${contrast} 0 0 0 ${-(contrast - 1) / 2}  ${contrast} 0 0 0 ${-(contrast - 1) / 2}  0 0 0 0 1`} />
        {tint ? <feComposite operator="arithmetic" k1={0} k2={1} k3={0} k4={0} /> : null}
      </filter>
      <rect width="100%" height="100%" filter={`url(#noise-${id})`} />
      {tint ? <rect width="100%" height="100%" fill={tint} style={{mixBlendMode: 'color'}} /> : null}
    </svg>
  );
};

// Boil: hand-drawn wobble for any drawn piece (lines "breathe" like a cel animation redrawn every few frames).
// Use as <g filter={`url(#boil-${id})`}> inside an SVG, or CSS filter on HTML.
export const BoilFilter: React.FC<{id: string; frame: number; amount?: number; every?: number; freq?: number}> = ({id, frame, amount = 3, every = 3, freq = 0.03}) => (
  <filter id={`boil-${id}`} x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={2} seed={Math.floor(frame / every) % 50} result="t" />
    <feDisplacementMap in="SourceGraphic" in2="t" scale={amount} xChannelSelector="R" yChannelSelector="G" />
  </filter>
);

// A rough, torn paper edge as an SVG path (for collage photos, tear wipes, scraps). Deterministic per seed.
export const tornRect = (w: number, h: number, seed: string, rough = 10, step = 14) => {
  const pts: string[] = [];
  const edge = (x0: number, y0: number, x1: number, y1: number, side: string) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.round(len / step));
    const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const d = sr(`${seed}${side}${i}`) * rough * (i % 2 ? 0.55 : 1);
      pts.push(`${(x0 + (x1 - x0) * t + nx * d).toFixed(1)},${(y0 + (y1 - y0) * t + ny * d).toFixed(1)}`);
    }
  };
  edge(0, 0, w, 0, 't');
  edge(w, 0, w, h, 'r');
  edge(w, h, 0, h, 'b');
  edge(0, h, 0, 0, 'l');
  return `M${pts.join(' L')} Z`;
};

// One jagged line across a width (a tear running across the frame)
export const tearLine = (w: number, y: number, seed: string, rough = 26, step = 22) => {
  const n = Math.ceil(w / step) + 1;
  return Array.from({length: n}, (_, i) => `${(i * step).toFixed(0)},${(y + sr(`${seed}${i}`) * rough * (i % 2 ? 0.5 : 1)).toFixed(1)}`);
};

// Comic star burst / explosion outline
export const burstPath = (r: number, spikes: number, seed: string, inner = 0.62, wobble = 0.18) => {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const k = i % 2 ? inner : 1;
    const rr = r * k * (1 + sr(`${seed}${i}`) * wobble);
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr * 0.86).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
};

// Wobbly hand-drawn polyline through points (pencil/marker strokes)
export const handPath = (pts: [number, number][], seed: string, wob = 2) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + sr(`${seed}x${i}`) * wob).toFixed(1)},${(y + sr(`${seed}y${i}`) * wob).toFixed(1)}`).join(' ');
