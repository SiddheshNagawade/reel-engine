// Art worlds: for a stretch of the video the whole picture becomes a pencil sketch on paper, a comic panel, a
// pixel-art game, a two-ink risograph print or a photo taped into a scrapbook. Built from SVG filters on the
// footage itself (his real face, moving, inside the drawing), so it stays one continuous shot: no stock overlay.
// Each world morphs in and out (the drawing "develops" over the footage) or wipes in behind a pencil line.
// Palettes are chosen per video (pal), every look value is a parameter (params).
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ArtId, ArtRange, ArtSpec, Palette} from './types';
import {DogLines, InkFromScreen, LUMA, Noise, Paper, ScreenPrims, filterBox, lerp, prog, ease, sr, tearLine} from './core';

export type WorldCtx = {W: number; H: number; frame: number; u: number; s: number; pal: Palette; params: Record<string, unknown>; id: string};
type World = {
  name: string;
  pal: Palette; // default palette (a video can override any colour)
  Filter: React.FC<WorldCtx>; // the world, as filter primitives reading SourceGraphic, ending in result="world"
  Under?: React.FC<WorldCtx>; // drawn behind the footage
  Over?: React.FC<WorldCtx>; // drawn over the footage (paper tooth, scanlines, tape)
  transform?: (c: WorldCtx) => React.CSSProperties; // the footage itself moves (scrapbook: shrinks into a photo)
};
const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);

// Diagonal hatch lines built inside the filter (no image to load): 1-px dots along a cell's diagonal, blurred,
// tiled → seamless diagonal lines. Output grey P = 0 on a line → 1 between lines. anti = the other diagonal.
const HatchPrims: React.FC<{cell: number; W: number; H: number; result: string; anti?: boolean; width?: number}> = ({cell, W, H, result, anti, width = 0.9}) => {
  const c = Math.round(cell);
  const id = result;
  return (
    <>
      {Array.from({length: c}, (_, i) => (
        <feFlood key={i} floodColor="#000" x={anti ? c - 1 - i : i} y={i} width={1} height={1} result={`${id}-f${i}`} />
      ))}
      <feMerge x={0} y={0} width={c} height={c} result={`${id}-pts`}>
        {Array.from({length: c}, (_, i) => <feMergeNode key={i} in={`${id}-f${i}`} />)}
      </feMerge>
      <feGaussianBlur in={`${id}-pts`} stdDeviation={width} x={0} y={0} width={c} height={c} edgeMode="wrap" result={`${id}-b`} />
      <feComponentTransfer in={`${id}-b`} x={0} y={0} width={c} height={c} result={`${id}-n`}>
        <feFuncA type="linear" slope={2.2 * width * 1.6} intercept={0} />
      </feComponentTransfer>
      <feTile in={`${id}-n`} x={0} y={0} width={W} height={H} result={`${id}-t`} />
      <feColorMatrix in={`${id}-t`} type="matrix" values="0 0 0 -1 1  0 0 0 -1 1  0 0 0 -1 1  0 0 0 0 1" result={result} />
    </>
  );
};

// Hand-redrawn wobble: the picture is displaced by noise that changes every 3 frames (like cel animation)
const Boil: React.FC<{frame: number; inp: string; result: string; amount: number; freq?: number}> = ({frame, inp, result, amount, freq = 0.022}) => (
  <>
    <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={2} seed={Math.floor(frame / 3) % 3 + 11} result={`${result}-t`} />
    <feDisplacementMap in={inp} in2={`${result}-t`} scale={amount} xChannelSelector="R" yChannelSelector="G" result={result} />
  </>
);

// ── the worlds ─────────────────────────────────────────────────────────────────────────────────────────────────
export const WORLDS: Record<ArtId, World> = {
  // Pencil sketch on paper: strong graphite outlines (two weights), wobbly diagonal hatching that thickens in the
  // shadows (cross-hatch in the darkest parts), a soft graphite smudge for tone and only a hint of the real colour.
  sketch: {
    name: 'pencil sketch',
    pal: {paper: '#f6f2e9', lead: '#2b2a2e'},
    Filter: ({W, H, frame, s, pal, params}) => {
      const wash = num(params.color, 0.14);
      const lin = num(params.lines, 42);
      return (
        <>
          <feColorMatrix in="SourceGraphic" type="matrix" values={LUMA} result="l0" />
          <Boil frame={frame} inp="l0" result="l" amount={4 * s} />
          {/* contrast lift so walls go to paper white and only real shapes keep lines/tone */}
          <feComponentTransfer in="l" result="lc"><feFuncR type="linear" slope={1.45} intercept={-0.12} /><feFuncG type="linear" slope={1.45} intercept={-0.12} /><feFuncB type="linear" slope={1.45} intercept={-0.12} /></feComponentTransfer>
          <DogLines src="l" result="fineL" color={pal.lead} fine={0.9 * s} coarse={2.2 * s} gain={lin} cut={0.012} />
          <DogLines src="l" result="broadL" color={pal.lead} fine={2.2 * s} coarse={5.5 * s} gain={lin * 0.45} cut={0.02} />
          {/* hatching: tiled diagonal lines, bent by slow noise so they look drawn by hand, not printed */}
          <HatchPrims cell={13 * s} W={W} H={H} result="h1r" width={1.1 * s} />
          <Boil frame={frame} inp="h1r" result="h1" amount={7 * s} freq={0.03} />
          <InkFromScreen g="lc" screen="h1" color={pal.lead} result="sh1" gain={4} bias={0.16} opacity={0.7} />
          <HatchPrims cell={11 * s} W={W} H={H} result="h2r" anti width={1 * s} />
          <Boil frame={frame + 1} inp="h2r" result="h2" amount={7 * s} freq={0.03} />
          <InkFromScreen g="lc" screen="h2" color={pal.lead} result="sh2" gain={4} bias={0.48} opacity={0.6} />
          {/* graphite smudge: the tone in 3 soft steps, rubbed with a finger */}
          <feComponentTransfer in="lc" result="tone"><feFuncR type="discrete" tableValues="0.62 0.84 1 1" /><feFuncG type="discrete" tableValues="0.62 0.84 1 1" /><feFuncB type="discrete" tableValues="0.62 0.84 1 1" /></feComponentTransfer>
          <feGaussianBlur in="tone" stdDeviation={3 * s} result="toneS" />
          <feFlood floodColor={pal.paper} result="paper" />
          <feBlend in="toneS" in2="paper" mode="multiply" result="smudged" />
          {/* a hint of the real colour, as if touched with watercolour pencil */}
          <feColorMatrix in="SourceGraphic" type="saturate" values="1.4" result="c1" />
          <feComponentTransfer in="c1" result="c2"><feFuncR type="linear" slope={0.5} intercept={0.52} /><feFuncG type="linear" slope={0.5} intercept={0.52} /><feFuncB type="linear" slope={0.5} intercept={0.52} /></feComponentTransfer>
          <Boil frame={frame} inp="c2" result="c3" amount={10 * s} freq={0.012} />
          <feBlend in="c3" in2="smudged" mode="multiply" result="washed" />
          <feComposite in="washed" in2="smudged" operator="arithmetic" k1={0} k2={wash} k3={1 - wash} k4={0} result="base" />
          <feMerge result="world"><feMergeNode in="base" /><feMergeNode in="sh1" /><feMergeNode in="sh2" /><feMergeNode in="broadL" /><feMergeNode in="fineL" /></feMerge>
        </>
      );
    },
    Over: ({u, id}) => <Paper color="#fff" id={`${id}o`} opacity={0.55 * u} blend="multiply" tooth={1.2} fibre={0.25} />,
  },

  // Comic panel: flat cel colours (smoothed colour × 3 light steps), halftone dots only in the shadows, fat ink
  // outlines, newsprint paper.
  comic: {
    name: 'comic book',
    pal: {ink: '#141414', paper: '#fbf3dc'},
    Filter: ({W, H, frame, s, pal, params}) => (
      <>
        {/* flat colour: blur away detail, push saturation, few steps per channel */}
        <feGaussianBlur in="SourceGraphic" stdDeviation={5 * s} result="cb" />
        <feColorMatrix in="cb" type="saturate" values={String(num(params.sat, 1.4))} result="sat" />
        <feComponentTransfer in="sat" result="flat">
          {(['R', 'G', 'B'] as const).map((c) => {
            const F = {R: 'feFuncR', G: 'feFuncG', B: 'feFuncB'}[c] as 'feFuncR';
            return React.createElement(F, {key: c, type: 'discrete', tableValues: '0.1 0.28 0.48 0.68 0.85 1'});
          })}
        </feComponentTransfer>
        {/* light: 3 cel steps from the luma */}
        <feColorMatrix in="SourceGraphic" type="matrix" values={LUMA} result="l0" />
        <Boil frame={frame} inp="l0" result="l" amount={3 * s} />
        <feGaussianBlur in="l" stdDeviation={1.5 * s} result="lb" />
        <feComponentTransfer in="lb" result="cel"><feFuncR type="discrete" tableValues="0.55 0.82 1 1 1" /><feFuncG type="discrete" tableValues="0.55 0.82 1 1 1" /><feFuncB type="discrete" tableValues="0.55 0.82 1 1 1" /></feComponentTransfer>
        <feBlend in="flat" in2="cel" mode="multiply" result="shaded" />
        <ScreenPrims cell={12 * s} W={W} H={H} result="dots" lattice="diamond" />
        <InkFromScreen g="lb" screen="dots" color={pal.ink} result="tone" gain={6} bias={num(params.dots, 0.36)} opacity={0.75} />
        <DogLines src="l" result="lines0" color={pal.ink} fine={1.4 * s} coarse={3.6 * s} gain={num(params.lines, 40)} cut={0.014} />
        <feMorphology in="lines0" operator="dilate" radius={0.8 * s} result="lines" />
        <feFlood floodColor={pal.paper} result="paper" />
        <feBlend in="shaded" in2="paper" mode="multiply" result="printed" />
        <feMerge result="world"><feMergeNode in="printed" /><feMergeNode in="tone" /><feMergeNode in="lines" /></feMerge>
      </>
    ),
    Over: ({u, id, frame}) => (
      <>
        <Paper color="#fff" id={`${id}o`} opacity={0.4 * u} blend="multiply" tooth={0.7} fibre={0.2} />
        <Noise id={`${id}n`} frame={frame} every={3} opacity={0.08 * u} />
      </>
    ),
  },

  // Pixel-art game: the picture sampled into big pixels, a limited palette, a faint pixel grid and CRT edges.
  pixel: {
    name: 'pixel game',
    pal: {grid: '#000000'},
    Filter: ({s, params}) => {
      const c = Math.max(4, Math.round(num(params.px, 14) * s));
      const half = Math.floor(c / 2);
      const lv = num(params.levels, 6);
      const table = Array.from({length: lv}, (_, i) => (i / (lv - 1)).toFixed(3)).join(' ');
      return (
        <>
          <feColorMatrix in="SourceGraphic" type="saturate" values={String(num(params.sat, 1.35))} result="sat" />
          <feComponentTransfer in="sat" result="con"><feFuncR type="linear" slope={1.12} intercept={-0.05} /><feFuncG type="linear" slope={1.12} intercept={-0.05} /><feFuncB type="linear" slope={1.12} intercept={-0.05} /></feComponentTransfer>
          {/* one sample pixel per cell, then grown to fill the cell = clean square pixels */}
          <feFlood floodColor="#000" x={half} y={half} width={1} height={1} result="pt" />
          <feOffset in="pt" dx={0} dy={0} x={0} y={0} width={c} height={c} result="cell" />
          <feTile in="cell" result="grid" />
          <feComposite in="con" in2="grid" operator="in" result="samples" />
          <feMorphology in="samples" operator="dilate" radius={half} result="blocks" />
          <feComponentTransfer in="blocks" result="world">
            <feFuncR type="discrete" tableValues={table} /><feFuncG type="discrete" tableValues={table} /><feFuncB type="discrete" tableValues={table} /><feFuncA type="linear" slope={0} intercept={1} />
          </feComponentTransfer>
        </>
      );
    },
    Over: ({u, s, params, W, H}) => {
      const c = Math.max(4, Math.round(num(params.px, 14) * s));
      return (
        <AbsoluteFill style={{opacity: u, pointerEvents: 'none'}}>
          {/* pixel grid + CRT: dark seams between pixels, darker corners */}
          <div style={{position: 'absolute', inset: 0, backgroundImage: `linear-gradient(to right, rgba(0,0,0,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.16) 1px, transparent 1px)`, backgroundSize: `${c}px ${c}px`}} />
          <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse ${W * 0.75}px ${H * 0.62}px at 50% 50%, transparent 62%, rgba(0,0,0,0.45) 100%)`}} />
        </AbsoluteFill>
      );
    },
  },

  // Risograph: two fluorescent inks on cream paper, each its own halftone screen, slightly out of register.
  riso: {
    name: 'risograph print',
    pal: {a: '#ff48b0', b: '#0078bf', paper: '#f3eee2'},
    Filter: ({W, H, frame, s, pal, params}) => {
      const mis = num(params.mis, 3) * s;
      return (
        <>
          <feColorMatrix in="SourceGraphic" type="matrix" values={LUMA} result="l0" />
          <feComponentTransfer in="l0" result="l"><feFuncR type="gamma" amplitude={1.1} exponent={1.25} offset={0} /><feFuncG type="gamma" amplitude={1.1} exponent={1.25} offset={0} /><feFuncB type="gamma" amplitude={1.1} exponent={1.25} offset={0} /></feComponentTransfer>
          <ScreenPrims cell={8 * s} W={W} H={H} result="sa" lattice="diamond" />
          <InkFromScreen g="l" screen="sa" color={pal.a} result="inkA0" gain={6} bias={num(params.pink, 0.1)} opacity={0.95} />
          <feOffset in="inkA0" dx={mis} dy={-mis * 0.6} result="inkA" />
          <ScreenPrims cell={7 * s} W={W} H={H} result="sb" />
          <InkFromScreen g="l" screen="sb" color={pal.b} result="inkB" gain={6} bias={0.3} opacity={0.95} />
          {/* riso texture: ink drops out in specks */}
          <feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={1} seed={Math.floor(frame / 4) % 7} result="sp" />
          <feColorMatrix in="sp" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -9 0 0 0 5.6" result="spA" />
          <feComposite in="inkA" in2="spA" operator="in" result="inkA2" />
          <feFlood floodColor={pal.paper} result="paper" />
          <feBlend in="inkA2" in2="paper" mode="multiply" result="p1" />
          <feBlend in="inkB" in2="p1" mode="multiply" result="world" />
        </>
      );
    },
    Over: ({u, id}) => <Paper color="#fff" id={`${id}o`} opacity={0.45 * u} blend="multiply" tooth={0.9} fibre={0.2} />,
  },

  // Scrapbook: the footage shrinks into a printed photo, taped onto kraft paper; doodles live around it.
  scrapbook: {
    name: 'scrapbook photo',
    pal: {table: '#c9a57a', card: '#fbf8f1', tape: '#f2e6b8'},
    Filter: ({frame, s}) => (
      <>
        <feColorMatrix in="SourceGraphic" type="matrix" values="1.02 0.06 0 0 0.02  0.02 0.98 0.02 0 0.02  0 0.04 0.9 0 0.03  0 0 0 1 0" result="warm" />
        <feComponentTransfer in="warm" result="print"><feFuncR type="linear" slope={0.9} intercept={0.06} /><feFuncG type="linear" slope={0.9} intercept={0.06} /><feFuncB type="linear" slope={0.9} intercept={0.06} /></feComponentTransfer>
        <feTurbulence type="fractalNoise" baseFrequency={0.75} numOctaves={1} seed={Math.floor(frame / 2) % 9} result="gr" />
        <feComposite in="gr" in2="print" operator="arithmetic" k1={0} k2={0.06 * s} k3={1} k4={-0.03 * s} result="world" />
      </>
    ),
    transform: ({u, params}) => {
      const k = ease.io(u);
      return {transform: `translateY(${lerp(0, num(params.lift, -3), k)}%) rotate(${lerp(0, num(params.tilt, -2.4), k)}deg) scale(${lerp(1, num(params.scale, 0.74), k)})`};
    },
    Under: ({u, W, H, pal, id, params}) => {
      const k = ease.io(u);
      const sc = lerp(1, num(params.scale, 0.74), k), tilt = lerp(0, num(params.tilt, -2.4), k), lift = lerp(0, num(params.lift, -3), k);
      const pad = 0.035 * W, padB = 0.11 * W;
      return (
        <AbsoluteFill style={{opacity: Math.min(1, u * 3)}}>
          <AbsoluteFill style={{background: pal.table}} />
          <Paper color={pal.table} id={`${id}u`} tooth={1.6} fibre={0.35} />
          {/* the photo card (white border, fat bottom like a print) under the footage, same tilt */}
          <div style={{position: 'absolute', left: -pad, top: -pad, width: W + pad * 2, height: H + pad + padB, background: pal.card,
            transform: `translateY(${lift}%) rotate(${tilt}deg) scale(${sc})`, transformOrigin: `${W / 2 + pad}px ${H / 2 + pad}px`,
            boxShadow: `0 ${14 * k}px ${40 * k}px rgba(0,0,0,${0.35 * k}), 0 2px 6px rgba(0,0,0,${0.25 * k})`}} />
        </AbsoluteFill>
      );
    },
    Over: ({u, W, H, pal, params}) => {
      const k = ease.io(u);
      const sc = lerp(1, num(params.scale, 0.74), k), tilt = lerp(0, num(params.tilt, -2.4), k), lift = lerp(0, num(params.lift, -3), k);
      const tape = (x: number, y: number, rot: number, key: string) => {
        const w = 0.26 * W, h = 0.055 * W;
        const top = tearLine(w, 0, `${key}t`, 5, 9).join(' L'), bot = tearLine(w, h, `${key}b`, 5, 9).reverse().join(' L');
        return (
          <svg key={key} width={w} height={h + 10} style={{position: 'absolute', left: x - w / 2, top: y - h / 2, transform: `rotate(${rot}deg)`, overflow: 'visible', opacity: prog(k, 0.6, 1)}}>
            <path d={`M${top} L${bot} Z`} fill={pal.tape} opacity={0.82} style={{mixBlendMode: 'multiply'}} />
          </svg>
        );
      };
      return (
        <AbsoluteFill style={{transform: `translateY(${lift}%) rotate(${tilt}deg) scale(${sc})`, pointerEvents: 'none'}}>
          {tape(0.08 * W, 0.01 * H, -38, 'tl')}
          {tape(0.93 * W, 0.0 * H, 35, 'tr')}
        </AbsoluteFill>
      );
    },
  },
};
export const WORLD_IDS = Object.keys(WORLDS) as ArtId[];

// How far into the world we are (0 = plain footage, 1 = fully in) and how (morph / wipe)
export const worldAt = (ranges: ArtRange[] | undefined, frame: number, fps: number) => {
  for (const r of ranges ?? []) {
    if (frame < r.f || frame >= r.f + r.frames) continue;
    const m = r.morph ?? Math.round(0.6 * fps);
    const inU = r.enter === 'cut' ? 1 : prog(frame, r.f, r.f + m, ease.io);
    const outU = r.exit === 'cut' ? 1 : 1 - prog(frame, r.f + r.frames - m, r.f + r.frames, ease.io);
    const entering = inU < 1, leaving = outU < 1;
    return {r, u: Math.min(inU, outU), mode: (entering ? r.enter : leaving ? r.exit : 'cut') ?? 'morph'};
  }
  return null;
};

// The footage wrapper: renders children (his footage) through the active world.
export const ArtWorld: React.FC<{spec?: ArtSpec | null; children: React.ReactNode; palettes?: Record<string, Palette>}> = ({spec, children, palettes}) => {
  const frame = useCurrentFrame();
  const {fps, width: W, height: H} = useVideoConfig();
  const at = worldAt(spec?.ranges, frame, fps);
  if (!at || at.u <= 0) return <AbsoluteFill>{children}</AbsoluteFill>;
  const world = WORLDS[at.r.style];
  if (!world) return <AbsoluteFill>{children}</AbsoluteFill>;
  const id = `w${at.r.style}${at.r.f}`;
  const named = palettes ?? spec?.palettes;
  const pal = {...world.pal, ...(at.r.palette && named?.[at.r.palette] ? named[at.r.palette] : {}), ...((at.r.params?.pal as Palette) ?? {})};
  const ctx: WorldCtx = {W, H, frame, u: at.u, s: W / 1080, pal, params: at.r.params ?? {}, id};
  const {Filter, Under, Over} = world;
  const wipe = at.mode === 'wipe' && at.u < 1;
  // morph: the world develops over the footage (mix); wipe: a pencil line sweeps across and the world follows it
  const mixU = wipe ? 1 : at.u;
  const wx = at.u * W;
  return (
    <AbsoluteFill>
      {Under && <Under {...ctx} />}
      <svg width={0} height={0} style={{position: 'absolute'}} aria-hidden>
        <defs>
          <filter id={id} {...filterBox(W, H)}>
            <Filter {...ctx} />
            {wipe ? (
              <>
                <feFlood floodColor="#000" x={0} y={0} width={Math.max(1, wx)} height={H} result="wm" />
                <feComposite in="world" in2="wm" operator="in" result="wcut" />
                <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="wcut" /></feMerge>
              </>
            ) : mixU < 1 ? (
              <feComposite in="world" in2="SourceGraphic" operator="arithmetic" k1={0} k2={mixU} k3={1 - mixU} k4={0} />
            ) : (
              <feMerge><feMergeNode in="world" /></feMerge>
            )}
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{filter: `url(#${id})`, ...(world.transform?.(ctx) ?? {})}}>{children}</AbsoluteFill>
      {Over && <Over {...ctx} u={wipe ? 1 : at.u} />}
      {wipe && <WipeEdge x={wx} H={H} frame={frame} s={ctx.s} />}
    </AbsoluteFill>
  );
};

// the pencil line that leads a wipe (rough, boiling, with a soft graphite smudge behind it)
const WipeEdge: React.FC<{x: number; H: number; frame: number; s: number}> = ({x, H, frame, s}) => {
  const k = Math.floor(frame / 3) % 3;
  const pts = Array.from({length: 40}, (_, i) => `${(x + sr(`we${i}${k}`) * 6 * s).toFixed(1)},${((i / 39) * H).toFixed(1)}`);
  return (
    <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none'}}>
      <rect x={x - 26 * s} y={0} width={26 * s} height={H} fill="rgba(40,40,46,0.10)" />
      <polyline points={pts.join(' ')} fill="none" stroke="#26252a" strokeWidth={5 * s} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
    </svg>
  );
};
