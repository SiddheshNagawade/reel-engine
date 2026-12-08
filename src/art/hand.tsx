// The hand-drawn kit: doodles a person would scribble over a video with a marker or pencil.
// Arrows, loops, underlines, ticks and crosses, stars, sparkles, hearts, ?/!, surprise dashes, speech bubbles,
// thought clouds, sticky notes, highlighter swipes, hand-written words and ANY icon (2,500 Lucide icons, ISC) drawn
// on as a sketch. All of them draw on stroke by stroke, boil while they stay, and un-draw when they leave.
// Used directly (edit.art.pieces [{use: 'arrow', …}]) and by the worlds and the doodle character.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import * as lucide from 'lucide';
import {Ink, Rough, doodles, samplePath, type Pt, type Tool} from './ink';
import {artFonts} from './fonts';
import {ease, prog, sr, step, jitter} from './core';
import type {ArtPiece, Box, PieceProps} from './types';

// ── timing: draw on → stay (boiling) → leave ──────────────────────────────────────────────────────────────────
export const life = (p: ArtPiece, t: number, n: number, fps: number, defDraw = 0.55) => {
  const draw = Math.max(2, p.draw ?? Math.round(defDraw * fps));
  const exit = p.exit ?? 'erase';
  const ex = exit === 'none' ? 0 : Math.max(4, Math.min(Math.round(0.32 * fps), Math.floor(n / 3)));
  // hand-drawn timing: the pen moves on twos (a new drawing every 2 frames), fast in the middle of a stroke
  const ts = step(t, 2);
  const progress = prog(ts, 0, draw, ease.io);
  const out = ex ? prog(ts, n - ex, n, ease.in) : 0;
  return {
    progress,
    out,
    erase: exit === 'erase' ? out : 0,
    opacity: exit === 'fade' ? 1 - out : 1,
    scale: exit === 'pop' ? 1 - ease.in(out) : 1,
    dropY: exit === 'drop' ? ease.in(out) * 1.2 : 0,
  };
};

const px = (v: number | undefined, full: number, d: number) => (v ?? d) * full;
const boxPx = (b: Box | undefined, W: number, H: number, d: Box = [0.3, 0.3, 0.4, 0.2]): Box => {
  const [x, y, w, h] = b ?? d;
  return [x * W, y * H, w * W, h * H];
};
const seedOf = (p: ArtPiece) => p.seed ?? `${p.use}${p.f}`;
const INK = '#1b1b1b';

// A full-frame SVG for one piece
const Sheet: React.FC<{children: React.ReactNode; W: number; H: number; style?: React.CSSProperties}> = ({children, W, H, style}) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, overflow: 'visible', ...style}}>
    {children}
  </svg>
);

// ── hand-written words (letter by letter, each letter re-inked a little every few frames) ───────────────────────
export const HandText: React.FC<{
  text: string; x: number; y: number; size: number; color?: string; font?: string; weight?: number; t: number; frame: number;
  perLetter?: number; align?: 'center' | 'left' | 'right'; rot?: number; seed: string; out?: number; width?: number; lineHeight?: number; stroke?: string;
}> = ({text, x, y, size, color = INK, font = artFonts.hand, weight = 700, t, frame, perLetter = 1.6, align = 'center', rot = 0, seed, out = 0, width, lineHeight = 1.05, stroke}) => {
  const words = text.split(/(\s+)/);
  let li = 0;
  const total = text.replace(/\s/g, '').length;
  const k = Math.floor(frame / 3) % 3;
  const tx = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0';
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(${tx}, -50%) rotate(${rot}deg)`, width, textAlign: align,
      fontFamily: font, fontWeight: weight, fontSize: size, lineHeight, color, whiteSpace: width ? 'normal' : 'nowrap'}}>
      {words.map((w, wi) => {
        if (/^\s+$/.test(w)) return <span key={wi}> </span>;
        return (
          <span key={wi} style={{display: 'inline-block', whiteSpace: 'nowrap'}}>
            {w.split('').map((ch, ci) => {
              const i = li++;
              const at = i * perLetter;
              const on = t >= at;
              // un-writing: letters vanish from the last to the first
              const gone = out > 0 && i >= total * (1 - out);
              if (!on || gone) return <span key={ci} style={{opacity: 0}}>{ch}</span>;
              const pop = Math.min(1, (t - at + 1) / 2.5);
              return (
                <span key={ci} style={{display: 'inline-block', transform: `translateY(${sr(`${seed}${i}y${k}`) * size * 0.025}px) rotate(${sr(`${seed}${i}r${k}`) * 2.6}deg) scale(${0.7 + 0.3 * pop})`,
                  WebkitTextStroke: stroke, paintOrder: 'stroke fill'}}>
                  {ch}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
};

// ── simple doodle pieces: one builder each ─────────────────────────────────────────────────────────────────────
type Builder = (q: {p: ArtPiece; W: number; H: number; s: number; seed: string}) => Pt[][];
const builders: Record<string, Builder> = {
  arrow: ({p, W, H, seed}) => doodles.arrow([px(p.from?.[0], W, 0.3), px(p.from?.[1], H, 0.4)], [px(p.to?.[0], W, 0.6), px(p.to?.[1], H, 0.5)], seed, (p.bend as number) ?? 0.22, ((p.head as number) ?? 34) * (W / 1080)),
  circle: ({p, W, H, seed}) => doodles.loop(boxPx(p.box, W, H), seed, (p.turns as number) ?? 1.14),
  underline: ({p, W, H, seed}) => {
    const [x, y, w] = boxPx(p.box ?? [p.x ?? 0.3, p.y ?? 0.5, (p.w as number) ?? 0.4, 0], W, H);
    return doodles.underline(x, x + w, y, seed, !!p.double);
  },
  cross: ({p, W, H, seed}) => doodles.cross(boxPx(p.box, W, H, [0.4, 0.4, 0.2, 0.12]), seed),
  check: ({p, W, H, seed}) => doodles.check(boxPx(p.box, W, H, [0.42, 0.42, 0.16, 0.08]), seed),
  star: ({p, W, H, s, seed}) => doodles.star([px(p.x, W, 0.5), px(p.y, H, 0.5)], (p.size ?? 0.06) * W, seed),
  sparkle: ({p, W, H, seed}) => doodles.sparkle([px(p.x, W, 0.5), px(p.y, H, 0.5)], (p.size ?? 0.05) * W, seed),
  heart: ({p, W, H, seed}) => doodles.heart([px(p.x, W, 0.5), px(p.y, H, 0.5)], (p.size ?? 0.06) * W, seed),
  exclaim: ({p, W, H, seed}) => doodles.exclaim([px(p.x, W, 0.5), px(p.y, H, 0.5)], (p.size ?? 0.1) * W, seed),
  question: ({p, W, H, seed}) => doodles.question([px(p.x, W, 0.5), px(p.y, H, 0.5)], (p.size ?? 0.12) * W, seed),
  swirl: ({p, W, H, seed}) => doodles.swirl([px(p.x, W, 0.5), px(p.y, H, 0.5)], (p.size ?? 0.05) * W, seed),
  burst: ({p, W, H, seed}) => doodles.burst([px(p.x, W, 0.5), px(p.y, H, 0.5)], (p.size ?? 0.08) * W, seed, (p.count as number) ?? 7,
    ((p.fromAngle as number) ?? -171) * (Math.PI / 180), ((p.toAngle as number) ?? -9) * (Math.PI / 180)),
  box: ({p, W, H, seed}) => doodles.box(boxPx(p.box, W, H), seed),
  frame: ({p, W, H, seed}) => doodles.frame(boxPx(p.box, W, H, [0.06, 0.06, 0.88, 0.88]), seed),
  scribble: ({p, W, H, seed}) => doodles.scribble(boxPx(p.box, W, H, [0.3, 0.45, 0.4, 0.06]), seed, ((p.gap as number) ?? 0.016) * W),
  brace: ({p, W, H, seed}) => doodles.brace([px(p.from?.[0], W, 0.2), px(p.from?.[1], H, 0.3)], [px(p.to?.[0], W, 0.2), px(p.to?.[1], H, 0.6)], seed, ((p.depth as number) ?? 0.025) * W),
  motion: ({p, W, H, seed}) => doodles.motion([px(p.x, W, 0.5), px(p.y, H, 0.5)], (((p.dir as number) ?? 0) * Math.PI) / 180, (p.size ?? 0.09) * W, seed),
};
const DEFAULT_TOOL: Record<string, Tool> = {scribble: 'crayon', frame: 'marker', underline: 'marker', circle: 'marker', motion: 'pencil', burst: 'marker', swirl: 'pencil'};

const Doodle: React.FC<PieceProps> = ({p, t, n, frame, fps, W, H, s}) => {
  const seed = seedOf(p);
  const L = life(p, t, n, fps, p.use === 'scribble' ? 0.7 : p.use === 'arrow' ? 0.5 : 0.45);
  const strokes = builders[p.use]({p, W, H, s, seed});
  const tool = p.tool ?? DEFAULT_TOOL[p.use] ?? 'marker';
  const label = p.text ? labelPos(p, W, H) : null;
  return (
    <AbsoluteFill style={{opacity: L.opacity, transform: `translateY(${L.dropY * H}px)`}}>
      <Sheet W={W} H={H} style={{transform: `scale(${L.scale})`, transformOrigin: label ? `${label.x}px ${label.y}px` : '50% 50%'}}>
        <Ink strokes={strokes} progress={L.progress} erase={L.erase} tool={tool} color={p.color ?? INK} size={p.nib as number | undefined} seed={seed} frame={frame} scale={s} />
      </Sheet>
      {label && (
        <HandText text={p.text!} x={label.x} y={label.y} size={((p.textSize as number) ?? 0.06) * W} color={p.color ?? INK} t={t - (label.after ? Math.round(0.35 * fps) : 0)}
          frame={frame} seed={seed} out={L.out} font={p.font ?? artFonts.hand} rot={p.rot ?? sr(seed) * 4} />
      )}
    </AbsoluteFill>
  );
};
// where an arrow's / doodle's word goes: an arrow's word sits at its tail (the arrow points from the word)
const labelPos = (p: ArtPiece, W: number, H: number) => {
  if (p.use === 'arrow') {
    const [fx, fy] = [px(p.from?.[0], W, 0.3), px(p.from?.[1], H, 0.4)], [tx, ty] = [px(p.to?.[0], W, 0.6), px(p.to?.[1], H, 0.5)];
    const d = Math.hypot(tx - fx, ty - fy) || 1, sz = ((p.textSize as number) ?? 0.06) * W;
    return {x: fx - ((tx - fx) / d) * sz * 1.1, y: fy - ((ty - fy) / d) * sz * 0.8, after: false};
  }
  if (p.box) {
    const [x, y, w, h] = boxPx(p.box, W, H);
    const below = (p.textAt as string) !== 'above';
    return {x: x + w / 2, y: below ? y + h + ((p.textSize as number) ?? 0.06) * W * 1.1 : y - ((p.textSize as number) ?? 0.06) * W * 0.9, after: true};
  }
  return {x: px(p.x, W, 0.5), y: px(p.y, H, 0.5) + (p.size ?? 0.06) * W * 1.5, after: true};
};

// ── marker highlight: a fat marker swipe behind a word / line on screen ─────────────────────────────────────────
const Highlight: React.FC<PieceProps> = ({p, t, n, frame, fps, W, H, s}) => {
  const seed = seedOf(p);
  const L = life(p, t, n, fps, 0.4);
  const [x, y, w, h] = boxPx(p.box, W, H, [0.2, 0.5, 0.6, 0.05]);
  const pts: Pt[] = Array.from({length: 30}, (_, i) => [x + (w * i) / 29, y + h / 2 + sr(`${seed}${i}`) * h * 0.06 + (i / 29) * h * 0.08]);
  return (
    <AbsoluteFill style={{opacity: L.opacity, mixBlendMode: 'multiply'}}>
      <Sheet W={W} H={H}>
        <Ink strokes={[pts]} progress={L.progress} erase={L.erase} tool="marker" color={p.color ?? '#ffe14d'} size={h * 1.05 / s} seed={seed} frame={frame} scale={s} opacity={0.85} wobble={1} />
      </Sheet>
    </AbsoluteFill>
  );
};

// ── speech bubble / thought cloud with hand-lettered words ─────────────────────────────────────────────────────
const Bubble: React.FC<PieceProps> = ({p, t, n, frame, fps, W, H, s}) => {
  const seed = seedOf(p);
  const L = life(p, t, n, fps, 0.45);
  const b = boxPx(p.box, W, H, [0.52, 0.12, 0.4, 0.13]);
  const tip: Pt = [px(p.tip?.[0], W, b[0] / W - 0.02), px(p.tip?.[1], H, (b[1] + b[3]) / H + 0.06)];
  const thought = p.kind === 'thought';
  const strokes = thought ? doodles.cloud(b, seed) : doodles.bubble(b, tip, seed);
  // thought: little circles trail toward the speaker
  const dots: Pt[][] = thought ? [0.25, 0.55].map((u, i) => {
    const cx = b[0] + b[2] / 2 + (tip[0] - b[0] - b[2] / 2) * (0.55 + u * 0.5), cy = b[1] + b[3] / 2 + (tip[1] - b[1] - b[3] / 2) * (0.55 + u * 0.5);
    const r = b[3] * (0.12 - i * 0.04);
    return doodles.loop([cx - r, cy - r, r * 2, r * 2], `${seed}o${i}`, 1.05)[0];
  }) : [];
  const fillD = `M${strokes[0].map((q) => q.join(',')).join(' L')} Z`;
  const k = Math.floor(frame / 3) % 3;
  const pop = 0.86 + 0.14 * ease.back(prog(step(t, 2), 0, 6));
  return (
    <AbsoluteFill style={{opacity: L.opacity, transform: `scale(${pop * L.scale})`, transformOrigin: `${tip[0]}px ${tip[1]}px`}}>
      <Sheet W={W} H={H}>
        <path d={fillD} fill={p.fill ?? '#fffdf6'} opacity={Math.min(1, L.progress * 2) * (1 - L.out)} transform={`translate(${sr(`${seed}fx${k}`) * 2} ${4 + sr(`${seed}fy${k}`) * 2})`} />
        <Ink strokes={[...strokes, ...dots]} progress={L.progress} erase={L.erase} tool={p.tool ?? 'ink'} color={p.color ?? INK} seed={seed} frame={frame} scale={s} />
      </Sheet>
      {p.text && (
        <HandText text={p.text} x={b[0] + b[2] / 2} y={b[1] + b[3] / 2} size={((p.textSize as number) ?? 0.055) * W} width={b[2] * 0.86} color={p.color ?? INK}
          font={p.font ?? artFonts.print} weight={400} t={t - 5} frame={frame} seed={seed} out={L.out} perLetter={1.1} />
      )}
    </AbsoluteFill>
  );
};

// ── sticky note / paper scrap with tape and a hand-written note ───────────────────────────────────────────────
const Note: React.FC<PieceProps> = ({p, t, n, frame, fps, W, H, s}) => {
  const seed = seedOf(p);
  const L = life(p, t, n, fps, 0.3);
  const w = ((p.w as number) ?? 0.36) * W, h = ((p.h as number) ?? 0.36) * W;
  const cx = px(p.x, W, 0.7), cy = px(p.y, H, 0.25);
  const rot0 = p.rot ?? sr(seed) * 5;
  // slapped on: falls in a little too big and tilted, lands on twos, then sits with stop-motion jitter
  const land = ease.back(prog(step(t, 2), 0, 8));
  const j = jitter(seed, frame, 1.2 * s, 4);
  const d = `M0,0 L${w},0 L${w},${h} L0,${h} Z`;
  const tape = `M${w * 0.3},${-h * 0.06} L${w * 0.72},${-h * 0.08} L${w * 0.73},${h * 0.07} L${w * 0.31},${h * 0.09} Z`;
  return (
    <AbsoluteFill style={{opacity: L.opacity * Math.min(1, land * 3), transform: `translateY(${L.dropY * H}px)`}}>
      <div style={{position: 'absolute', left: cx - w / 2 + j.x, top: cy - h / 2 + j.y, width: w, height: h,
        transform: `rotate(${rot0 + (1 - land) * 9 + j.r}deg) scale(${(1.25 - 0.25 * land) * L.scale})`, filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.28))'}}>
        <svg width={w} height={h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <Rough d={d} seed={seed} frame={frame} fill={p.fill ?? '#ffe873'} fillStyle="solid" stroke="rgba(0,0,0,0.12)" strokeWidth={1.5} roughness={1.4} every={4} />
          <Rough d={tape} seed={`${seed}t`} frame={frame} fill="rgba(255,255,255,0.55)" fillStyle="solid" stroke="none" roughness={0.9} every={4} />
        </svg>
        {p.text && (
          <HandText text={p.text} x={w / 2} y={h * 0.52} size={((p.textSize as number) ?? 0.058) * W} width={w * 0.84} color={p.color ?? '#202020'}
            t={t - 6} frame={frame} seed={seed} out={L.out} perLetter={1.2} lineHeight={1.0} />
        )}
      </div>
    </AbsoluteFill>
  );
};

// ── hand-written word(s) on their own ──────────────────────────────────────────────────────────────────────────
const Words: React.FC<PieceProps> = ({p, t, n, frame, fps, W, H}) => {
  const seed = seedOf(p);
  const L = life(p, t, n, fps, 0.5);
  const size = ((p.size as number) ?? 0.09) * W;
  return (
    <AbsoluteFill style={{opacity: L.opacity, transform: `scale(${L.scale})`}}>
      <HandText text={p.text ?? ''} x={px(p.x, W, 0.5)} y={px(p.y, H, 0.3)} size={size} color={p.color ?? INK} font={p.font ?? artFonts.hand}
        t={t} frame={frame} seed={seed} out={L.out} rot={p.rot ?? sr(seed) * 3} width={(p.w as number) ? (p.w as number) * W : undefined}
        stroke={p.outline ? `${size * 0.12}px ${p.outline}` : undefined} />
    </AbsoluteFill>
  );
};

// ── any icon as a hand-drawn sketch (Lucide, 2,500 icons: gamepad-2, bug, sword, trophy, coins, rocket…) ──────────
type IconNode = [string, Record<string, string>][];
const pascal = (name: string) => name.replace(/(^|[-_ ])(\w)/g, (_, __, c: string) => c.toUpperCase());
const nodeToD = ([tag, a]: [string, Record<string, string>]) => {
  const n = (k: string) => parseFloat(a[k] ?? '0');
  switch (tag) {
    case 'path': return a.d;
    case 'line': return `M${n('x1')} ${n('y1')} L${n('x2')} ${n('y2')}`;
    case 'circle': { const r = n('r'), cx = n('cx'), cy = n('cy'); return `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`; }
    case 'ellipse': { const rx = n('rx'), ry = n('ry'), cx = n('cx'), cy = n('cy'); return `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0`; }
    case 'rect': {
      const x = n('x'), y = n('y'), w = n('width'), h = n('height'), r = Math.min(n('rx') || n('ry'), w / 2, h / 2);
      return r ? `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`
        : `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
    }
    case 'polyline': case 'polygon': {
      const pts = (a.points ?? '').trim().split(/[\s,]+/).map(Number);
      const pairs = pts.reduce<string[]>((o, v, i) => (i % 2 ? (o[o.length - 1] += ` ${v}`, o) : [...o, `${v}`]), []);
      return `M${pairs.join(' L')}${tag === 'polygon' ? ' Z' : ''}`;
    }
    default: return '';
  }
};
export const iconPaths = (name: string): string[] => {
  const lib = lucide as unknown as Record<string, IconNode | undefined>;
  const node = lib[pascal(name)] ?? lib[name];
  return node ? node.map(nodeToD).filter(Boolean) : [];
};
// one icon → strokes in frame pixels (24-unit icon grid scaled to `size` px around cx, cy)
export const iconStrokes = (name: string, cx: number, cy: number, size: number): Pt[][] => {
  const k = size / 24;
  return iconPaths(name).flatMap((d) => samplePath(d, 0.35)).filter((s) => s.length > 1)
    .map((s) => s.map(([x, y]) => [cx + (x - 12) * k, cy + (y - 12) * k] as Pt));
};

const Icon: React.FC<PieceProps> = ({p, t, n, frame, fps, W, H, s}) => {
  const seed = seedOf(p);
  const L = life(p, t, n, fps, 0.8);
  const size = ((p.size as number) ?? 0.22) * W;
  const cx = px(p.x, W, 0.5), cy = px(p.y, H, 0.4);
  const strokes = iconStrokes(String(p.icon ?? 'star'), cx, cy, size);
  const k = size / 24;
  const nib = (p.nib as number) ?? (size / 24) * 1.05 / s;
  // colour: hachure (marker scribbles) inside the closed shapes, a little off the lines like quick colouring-in
  const fills = p.fill ? iconPaths(String(p.icon)).filter((d) => /[zZ]\s*$/.test(d.trim()) || /^M[^M]*a/.test(d)) : [];
  return (
    <AbsoluteFill style={{opacity: L.opacity, transform: `scale(${L.scale}) translateY(${L.dropY * H}px)`, transformOrigin: `${cx}px ${cy}px`}}>
      <Sheet W={W} H={H}>
        {fills.length > 0 && (
          <g transform={`translate(${cx - 12 * k + 5 * s} ${cy - 12 * k + 4 * s}) scale(${k})`} style={{mixBlendMode: 'multiply'}}>
            {fills.map((d, i) => (
              <Rough key={i} d={d} seed={`${seed}f${i}`} frame={frame} fill={p.fill} fillStyle={(p.fillStyle as 'hachure') ?? 'hachure'} hachureGap={1.3} fillWeight={0.55}
                hachureAngle={-50} roughness={0.9} progress={prog(L.progress, 0.55, 1)} opacity={0.9 * (1 - L.out)} />
            ))}
          </g>
        )}
        <Ink strokes={strokes} progress={L.progress} erase={L.erase} tool={p.tool ?? 'ink'} color={p.color ?? INK} size={nib} seed={seed} frame={frame} scale={s} />
      </Sheet>
    </AbsoluteFill>
  );
};

export const HAND: Record<string, React.FC<PieceProps>> = {
  ...Object.fromEntries(Object.keys(builders).map((k) => [k, Doodle])),
  highlight: Highlight,
  bubble: Bubble,
  note: Note,
  words: Words,
  icon: Icon,
};
export const HAND_NAMES = Object.keys(HAND);
