// "Buddy": a hand-drawn doodle character that lives in the video and reacts to what he says.
// A rubber-hose bean (one body = head + belly, noodle arms and legs, glove hands), inked with real pen strokes,
// coloured a little off the lines, pencil-hatched shadow, lines that boil, posed on twos like cel animation.
// It DRAWS ITSELF in when it arrives and un-draws (or hops out) when it leaves.
// Acts: idle, wave, point, shock, think, celebrate, facepalm, laugh, sad, walk, run, peek, type, sign, shrug,
// angry, love, sleep. Chain them in one appearance: acts: [{act: 'walk', at: 0, to: 0.7}, {act: 'point', at: 1.4}].
// Re-skin it per video (fill, ink, cheeks, accessory: headphones | cap | none), e.g. as his game's mascot.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Ink, doodles, even, smooth, type Pt} from './ink';
import {HAND, HandText} from './hand';
import {artFonts} from './fonts';
import {ease, lerp, prog, sr, step} from './core';
import type {ArtPiece, PieceProps} from './types';

type Eyes = 'open' | 'wide' | 'happy' | 'closed' | 'angry' | 'dizzy' | 'sad';
type Brows = 'none' | 'flat' | 'raised' | 'worried' | 'angry';
type Mouth = 'smile' | 'grin' | 'open' | 'o' | 'flat' | 'wavy' | 'frown' | 'tongue' | 'talk';
type Pose = {
  x: number; y: number; lean: number; sq: number;
  hl: Pt; hr: Pt; bl: number; br: number; fl: Pt; fr: Pt;
  eyes: Eyes; brows: Brows; mouth: Mouth; look: Pt; point?: 'l' | 'r'; blush: number; face: number; // face: 1 right, -1 left
  tail: number; bob: number; // tail: -1 droops … 0 relaxed … 1 up and puffed; bob: head forward/back (pigeon walk)
};
const BASE: Pose = {x: 0, y: 0, lean: 0, sq: 1, hl: [-0.4, -0.24], hr: [0.4, -0.24], bl: -0.12, br: 0.12, fl: [-0.13, 0], fr: [0.13, 0],
  eyes: 'open', brows: 'flat', mouth: 'smile', look: [0, 0], blush: 0, face: 1, tail: 0, bob: 0};
const NUM = ['x', 'y', 'lean', 'sq', 'bl', 'br', 'blush', 'tail', 'bob'] as const;
const PTS = ['hl', 'hr', 'fl', 'fr', 'look'] as const;
const mix = (a: Pose, b: Pose, u: number): Pose => {
  const o = {...(u < 0.5 ? a : b)};
  for (const k of NUM) o[k] = lerp(a[k], b[k], u);
  for (const k of PTS) o[k] = [lerp(a[k][0], b[k][0], u), lerp(a[k][1], b[k][1], u)];
  return o;
};
// keyframes (seconds) → pose at time s; holds the last key
const track = (keys: [number, Partial<Pose>][], s: number, from: Pose = BASE): Pose => {
  const poses = keys.map(([at, p]) => [at, {...from, ...p}] as [number, Pose]);
  if (s <= poses[0][0]) return poses[0][1];
  for (let i = 0; i < poses.length - 1; i++) {
    const [a, pa] = poses[i], [b, pb] = poses[i + 1];
    if (s >= a && s <= b) return mix(pa, pb, ease.io((s - a) / Math.max(1e-6, b - a)));
  }
  return poses[poses.length - 1][1];
};

type Extra = {kind: 'strokes'; strokes: Pt[][]; color?: string; tool?: 'pencil' | 'marker' | 'ink'; p?: number; fill?: Pt[]; fillColor?: string} | {kind: 'text'; text: string; at: Pt; size: number; color?: string; rot?: number; t?: number};
type ActOut = {pose: Pose; extras: Extra[]};
type ActFn = (s: number, q: {fps: number; seed: string; target: Pt; from: Pose; p: ArtPiece; dur: number; uw: number}) => ActOut; // uw = body units per frame width
const wig = (s: number, hz: number, a: number) => Math.sin(s * Math.PI * 2 * hz) * a;
const blink = (s: number, seed: string) => {
  const per = 2.4 + (sr(seed) + 1) * 0.6;
  return (s % per) > per - 0.12;
};
type Pt4 = [number, number, number, number];
// The doodle kit works in pixels (spacing, jitter): the character works in body units (≈ 1 = its height). bd = the
// same doodles drawn at 1000 px per body unit and scaled back, so they keep their shape at any character size.
const K = 1000;
const kp = (q: Pt): Pt => [q[0] * K, q[1] * K];
const kb = (b: Pt4): Pt4 => [b[0] * K, b[1] * K, b[2] * K, b[3] * K];
const un = (ss: Pt[][]): Pt[][] => ss.map((q) => q.map(([x, y]) => [x / K, y / K] as Pt));
const bd = {
  loop: (b: Pt4, seed: string, turns?: number) => un(doodles.loop(kb(b), seed, turns)),
  star: (c: Pt, r: number, seed: string) => un(doodles.star(kp(c), r * K, seed)),
  sparkle: (c: Pt, r: number, seed: string) => un(doodles.sparkle(kp(c), r * K, seed)),
  heart: (c: Pt, r: number, seed: string) => un(doodles.heart(kp(c), r * K, seed)),
  question: (c: Pt, h: number, seed: string) => un(doodles.question(kp(c), h * K, seed)),
  swirl: (c: Pt, r: number, seed: string, turns?: number) => un(doodles.swirl(kp(c), r * K, seed, turns)),
  burst: (c: Pt, r: number, seed: string, n?: number) => un(doodles.burst(kp(c), r * K, seed, n)),
  box: (b: Pt4, seed: string, over = 0.02) => un(doodles.box(kb(b), seed, over * K)),
  cloud: (b: Pt4, seed: string) => un(doodles.cloud(kb(b), seed)),
  scribble: (b: Pt4, seed: string, gap = 0.02) => un(doodles.scribble(kb(b), seed, gap * K)),
  motion: (c: Pt, dir: number, len: number, seed: string) => un(doodles.motion(kp(c), dir, len * K, seed)),
};
// little helpers for extras in body units (origin = feet, -1 = top of head)
const loopAt = (cx: number, cy: number, r: number, seed: string): Pt[][] => bd.loop([cx - r, cy - r, r * 2, r * 2], seed, 1.1);
const sweat = (cx: number, cy: number, k: number): Pt[][] => [even(smooth([[cx, cy - 0.06 * k], [cx - 0.035 * k, cy + 0.01 * k], [cx, cy + 0.035 * k], [cx + 0.035 * k, cy + 0.01 * k], [cx, cy - 0.06 * k]], 2), 0.004)];

const ACTS: Record<string, ActFn> = {
  idle: (s, {seed, from}) => ({pose: {...from, sq: 1 + wig(s, 0.7, 0.018), eyes: blink(s, seed) ? 'closed' : from.eyes, look: [wig(s, 0.13, 0.4), 0]}, extras: []}),
  wave: (s, {seed}) => {
    const p = track([[0, {}], [0.25, {y: -0.06, sq: 1.06, hr: [0.42, -0.85], br: -0.2, mouth: 'grin', eyes: 'happy'}], [0.45, {y: 0}]], s);
    p.hr = [0.42 + wig(s, 2.2, 0.09), -0.86]; p.br = -0.25 + wig(s, 2.2, 0.15);
    if (s > 1.2) p.eyes = blink(s, seed) ? 'closed' : 'happy';
    return {pose: p, extras: []};
  },
  point: (s, {target}) => {
    // target is a direction in body units (from the shoulder): reach toward it, lean in, look at it
    const [dx, dy] = target, d = Math.hypot(dx, dy) || 1;
    const side = dx >= 0 ? 'r' : 'l';
    const hand: Pt = [(side === 'r' ? 0.26 : -0.26) + (dx / d) * 0.5, -0.45 + (dy / d) * 0.5];
    const reach: Partial<Pose> = side === 'r' ? {hr: hand, br: 0} : {hl: hand, bl: 0};
    const keys: [number, Partial<Pose>][] = [[0, {}], [0.12, {sq: 0.94}], [0.32, {sq: 1.04, lean: (dx / d) * 8, ...reach, point: side, look: [dx / d, dy / d], mouth: 'talk', brows: 'raised'}]];
    const p = track(keys, s);
    if (s > 0.32) p.mouth = Math.floor(s * 6) % 2 ? 'open' : 'smile';
    return {pose: p, extras: s > 0.3 && s < 0.9 ? [{kind: 'strokes', strokes: bd.motion([hand[0] - (dx / d) * 0.12, hand[1] - (dy / d) * 0.12], Math.atan2(dy, dx), 0.12, 'pm'), tool: 'pencil', p: prog(s, 0.3, 0.45)}] : []};
  },
  shock: (s) => {
    const p = track([[0, {}], [0.12, {sq: 0.85, y: 0}], [0.3, {sq: 1.18, y: -0.22, hl: [-0.5, -0.8], hr: [0.5, -0.8], bl: 0.3, br: -0.3, fl: [-0.18, -0.02], fr: [0.18, -0.02], eyes: 'wide', brows: 'raised', mouth: 'o', tail: 1}],
      [0.5, {sq: 0.92, y: 0, hl: [-0.46, -0.62], hr: [0.46, -0.62], eyes: 'wide', brows: 'raised', mouth: 'o', tail: 1}], [0.65, {sq: 1, eyes: 'wide', brows: 'raised', mouth: 'o', hl: [-0.46, -0.6], hr: [0.46, -0.6], tail: 0.9}]], s);
    if (s > 0.65) p.x = wig(s, 9, 0.006);
    const ex: Extra[] = [];
    if (s > 0.25) ex.push({kind: 'strokes', strokes: bd.burst([0, -1.0], 0.16, 'sb', 7), tool: 'marker', p: prog(s, 0.25, 0.45)});
    if (s > 0.6) ex.push({kind: 'strokes', strokes: sweat(0.34, -0.86 + Math.min(0.12, (s - 0.6) * 0.2), 1.2), tool: 'ink', color: '#3aa0ff', p: prog(s, 0.6, 0.75)});
    return {pose: p, extras: ex};
  },
  think: (s, {seed}) => {
    const p = track([[0, {}], [0.4, {hr: [0.1, -0.56], br: -0.45, hl: [-0.34, -0.3], bl: 0.35, lean: -3, look: [0.7, -0.8], brows: 'raised', mouth: 'flat'}]], s);
    if (s > 1) p.look = [0.7 + wig(s, 0.3, 0.2), -0.8];
    if (blink(s, seed)) p.eyes = 'closed';
    return {pose: p, extras: s > 0.45 ? [{kind: 'strokes', strokes: bd.question([0.42, -1.22], 0.32, 'tq'), tool: 'marker', p: prog(s, 0.45, 0.85)},
      {kind: 'strokes', strokes: [...loopAt(0.22, -0.98, 0.022, 'd1'), ...loopAt(0.31, -1.06, 0.03, 'd2')], tool: 'pencil', p: prog(s, 0.45, 0.6)}] : []};
  },
  celebrate: (s) => {
    const hop = Math.max(0, Math.sin(Math.min(s, 1.6) * Math.PI * 2.5)) * 0.2;
    const p: Pose = {...BASE, y: -hop, sq: 1 + hop * 0.6, hl: [-0.46, -0.98], hr: [0.46, -0.98], bl: 0.2, br: -0.2, eyes: 'happy', mouth: 'grin', blush: 1, fl: [-0.15, -hop * 0.2], fr: [0.15, -hop * 0.2], tail: 0.7};
    p.hl = [-0.46 + wig(s, 3, 0.04), -0.98]; p.hr = [0.46 - wig(s, 3, 0.04), -0.98];
    return {pose: p, extras: [
      {kind: 'strokes', strokes: bd.sparkle([-0.55, -1.15], 0.09, 'c1'), tool: 'marker', color: '#ffc300', p: prog(s, 0.1, 0.4)},
      {kind: 'strokes', strokes: bd.star([0.6, -1.25], 0.08, 'c2'), tool: 'marker', color: '#ff5d8f', p: prog(s, 0.25, 0.55)},
      {kind: 'strokes', strokes: bd.sparkle([0.68, -0.72], 0.06, 'c3'), tool: 'marker', color: '#3aa0ff', p: prog(s, 0.4, 0.7)},
    ]};
  },
  facepalm: (s) => {
    const p = track([[0, {}], [0.3, {hr: [0.06, -0.76], br: -0.5, sq: 0.94, lean: -5, eyes: 'closed', mouth: 'frown', brows: 'worried'}], [0.9, {hr: [0.06, -0.78], br: -0.5, sq: 0.9, lean: -7, eyes: 'closed', mouth: 'frown', brows: 'worried', y: 0.01}]], s);
    return {pose: p, extras: s > 0.5 ? [{kind: 'strokes', strokes: sweat(-0.36, -0.9, 1.2), tool: 'ink', color: '#3aa0ff', p: prog(s, 0.5, 0.7)}] : []};
  },
  laugh: (s) => {
    const p: Pose = {...BASE, lean: wig(s, 4, 4), sq: 1 + wig(s, 8, 0.03), eyes: 'closed', mouth: 'grin', hl: [-0.2, -0.3], hr: [0.2, -0.3], bl: -0.3, br: 0.3, blush: 1};
    return {pose: p, extras: [{kind: 'text', text: 'HA HA', at: [0.55, -1.05], size: 0.16, rot: -12, t: s}]};
  },
  sad: (s, {seed}) => {
    const p = track([[0, {}], [0.5, {sq: 0.9, lean: 4, eyes: 'sad', brows: 'worried', mouth: 'frown', hl: [-0.3, -0.12], hr: [0.3, -0.12], look: [0, 0.6], tail: -0.8}]], s);
    if (blink(s, seed)) p.eyes = 'closed';
    const drop = ((s * 0.6) % 1);
    return {pose: p, extras: s > 0.6 ? [{kind: 'strokes', strokes: bd.cloud([-0.3, -1.42, 0.6, 0.22], 'rc'), tool: 'pencil', p: prog(s, 0.6, 1.0)},
      {kind: 'strokes', strokes: [-0.15, 0.02, 0.16].map((x, i) => even([[x, -1.18 + ((drop + i * 0.33) % 1) * 0.12], [x - 0.02, -1.13 + ((drop + i * 0.33) % 1) * 0.12]], 0.004)), tool: 'pencil', color: '#3aa0ff', p: prog(s, 0.9, 1.1)}] : []};
  },
  walk: (s, {p: piece, dur, uw}) => {
    const to = ((piece.to as unknown as number) ?? 0.3) * uw; // 'to' = how far, in frame widths (negative = left)
    const len = Math.max(0.3, Math.min(dur, Math.abs(to) * 1.1));
    const u = Math.min(1, s / len), ph = s * Math.PI * 2 * 1.8;
    const walking = s < len;
    const lift = (o: number) => (walking ? -Math.max(0, Math.sin(ph + o)) * 0.07 : 0);
    const p: Pose = {...BASE, x: to * ease.io(u), y: walking ? -Math.abs(Math.sin(ph)) * 0.03 : 0, face: to >= 0 ? 1 : -1, lean: walking ? 4 : 0,
      fl: [-0.12 + (walking ? Math.cos(ph) * 0.09 : 0), lift(0)], fr: [0.12 - (walking ? Math.cos(ph) * 0.09 : 0), lift(Math.PI)],
      hl: [-0.38 - (walking ? Math.cos(ph) * 0.08 : 0), -0.24], hr: [0.38 + (walking ? Math.cos(ph) * 0.08 : 0), -0.24], look: [1, 0], mouth: 'smile', bob: walking ? Math.sin(ph * 2) * 0.05 : 0};
    return {pose: p, extras: []};
  },
  run: (s, {p: piece, dur, uw}) => {
    const to = ((piece.to as unknown as number) ?? 0.5) * uw;
    const len = Math.max(0.25, Math.min(dur, Math.abs(to) * 0.45));
    const u = Math.min(1, s / len), ph = s * Math.PI * 2 * 3.6, going = s < len;
    const p: Pose = {...BASE, x: to * u, y: going ? -Math.abs(Math.sin(ph)) * 0.06 : 0, lean: going ? 14 : 0, face: to >= 0 ? 1 : -1, eyes: 'open', brows: 'angry', mouth: 'grin',
      fl: [-0.1 + (going ? Math.cos(ph) * 0.16 : 0), going ? -Math.max(0, Math.sin(ph)) * 0.12 : 0], fr: [0.1 - (going ? Math.cos(ph) * 0.16 : 0), going ? -Math.max(0, -Math.sin(ph)) * 0.12 : 0],
      hl: [-0.3 - (going ? Math.cos(ph) * 0.14 : 0), -0.32], hr: [0.3 + (going ? Math.cos(ph) * 0.14 : 0), -0.32], look: [1, 0]};
    return {pose: p, extras: going ? [{kind: 'strokes', strokes: bd.motion([-0.42, -0.5], 0, 0.3, `rm${Math.floor(s * 6)}`), tool: 'pencil'}] : []};
  },
  peek: (s, {dur, seed}) => {
    const up = prog(s, 0, 0.45, ease.back) * (1 - prog(s, dur - 0.35, dur, ease.in));
    const p: Pose = {...BASE, y: (1 - up) * 1.1, look: [0.9, -0.3], eyes: blink(s, seed) ? 'closed' : 'open', mouth: 'o', brows: 'raised', hl: [-0.3, -0.9], hr: [0.3, -0.9]};
    return {pose: p, extras: []};
  },
  type: (s) => {
    const a = Math.floor(s * 8) % 2;
    const p: Pose = {...BASE, lean: 6, hl: [-0.16, -0.28 - (a ? 0.04 : 0)], hr: [0.2, -0.28 - (a ? 0 : 0.04)], bl: -0.35, br: 0.35, look: [0.2, 0.6], eyes: 'open', brows: 'angry', mouth: 'flat'};
    return {pose: p, extras: [{kind: 'strokes', strokes: laptop(), tool: 'ink', p: prog(s, 0, 0.3), fill: LAPTOP_BACK, fillColor: '#dfe3ea'}, ...(Math.floor(s * 3) % 2 ? [{kind: 'text', text: '</>', at: [0.5, -0.95] as Pt, size: 0.13, rot: 8, color: '#2bb673'} as Extra] : [])]};
  },
  sign: (s, {p: piece}) => {
    const p = track([[0, {}], [0.35, {hl: [-0.3, -1.08], hr: [0.3, -1.08], bl: 0.25, br: -0.25, mouth: 'grin', eyes: 'happy', y: -0.02}]], s);
    const up = prog(s, 0.2, 0.45, ease.back);
    const w = 0.85, h = 0.36, cy = -1.32 + (1 - up) * 0.3;
    return {pose: p, extras: up > 0 ? [{kind: 'strokes', strokes: bd.box([-w / 2, cy - h / 2, w, h], 'sg', 0.02), tool: 'ink', p: prog(s, 0.2, 0.5)},
      {kind: 'strokes', strokes: [even([[-0.3, -1.12], [-0.3, cy + h / 2]], 0.004), even([[0.3, -1.12], [0.3, cy + h / 2]], 0.004)], tool: 'ink'},
      {kind: 'text', text: String(piece.text ?? 'wishlist now!'), at: [0, cy], size: 0.13, t: s - 0.45}] : []};
  },
  shrug: (s) => ({pose: track([[0, {}], [0.3, {hl: [-0.5, -0.62], hr: [0.5, -0.62], bl: 0.35, br: -0.35, brows: 'raised', mouth: 'wavy', sq: 0.96, look: [0, -0.3]}]], s), extras: []}),
  angry: (s) => {
    const p: Pose = {...BASE, x: wig(s, 11, 0.008), eyes: 'angry', brows: 'angry', mouth: 'frown', hl: [-0.36, -0.36], hr: [0.36, -0.36], sq: 0.97, tail: 1};
    return {pose: p, extras: [{kind: 'strokes', strokes: [...bd.swirl([-0.3, -1.08], 0.07, 'a1', 1.6), ...bd.swirl([0.32, -1.1], 0.07, 'a2', 1.6)], tool: 'pencil', color: '#e63946', p: prog(s, 0.1, 0.5)}]};
  },
  love: (s, {seed}) => {
    const p: Pose = {...BASE, eyes: blink(s, seed) ? 'closed' : 'happy', mouth: 'smile', blush: 1, hl: [-0.16, -0.4], hr: [0.16, -0.4], sq: 1 + wig(s, 0.8, 0.02), tail: 0.5};
    const h = (i: number) => {
      const u = ((s * 0.5 + i * 0.33) % 1);
      return bd.heart([(i - 1) * 0.3 + wig(s + i, 0.5, 0.04), -1.0 - u * 0.4], 0.07 + i * 0.01, `h${i}`);
    };
    return {pose: p, extras: [0, 1, 2].map((i) => ({kind: 'strokes', strokes: h(i), tool: 'marker', color: '#ff4d6d'} as Extra))};
  },
  sleep: (s) => ({pose: {...BASE, eyes: 'closed', mouth: 'o', sq: 1 + wig(s, 0.4, 0.03), lean: -4, brows: 'none'},
    extras: [0, 1, 2].map((i) => ({kind: 'text', text: 'z', at: [0.32 + i * 0.12, -1.0 - ((s * 0.4 + i * 0.3) % 1) * 0.35] as Pt, size: 0.1 + i * 0.03, rot: -10} as Extra))}),
};
export const BUDDY_ACTS = Object.keys(ACTS);
// laptop held in front of the belly: lid seen from behind (filled, so the body doesn't show through) + a tiny logo
const LAPTOP_BACK: Pt[] = [[-0.3, -0.1], [-0.25, -0.4], [0.27, -0.4], [0.3, -0.1]];
const laptop = (): Pt[][] => [even([...LAPTOP_BACK, LAPTOP_BACK[0]], 0.004), even([[-0.36, -0.1], [0.36, -0.1]], 0.004), ...bd.heart([0.01, -0.27], 0.035, 'lp')];

// ── species: one rig, different animals. Simple shapes, a little wrong on purpose (wonk): uneven eyes, a bent ear,
// a lopsided body, so it reads as drawn by a person, not generated. Pick one per video (or his game's mascot).
type Look = {P: Pose; sec: number; seed: string; wonk: number; sq: number; sx: number; S: (q: Pt) => Pt; mk: Mouth};
type Part = {strokes?: Pt[][]; fill?: Pt[]; fillColor?: string; back?: boolean; tool?: 'ink' | 'pencil' | 'marker'; color?: string; div?: number; opacity?: number};
type EyeDef = {c: Pt; r: Pt};
type SpeciesDef = {
  fill: string;
  outline: (l: Look) => Pt[];
  eyes: (l: Look) => EyeDef[];
  mouth: (l: Look) => {c: Pt; k: number} | null; // null = no mouth (the pigeon talks with its beak)
  parts: (l: Look, fill: string) => Part[];
  arms: boolean;
  hands: 'glove' | 'paw' | 'frog';
  feet: 'shoe' | 'paw' | 'bird' | 'frog';
  shoulder: Pt; hip: Pt; legBend: number; legColor?: string; legDiv?: number;
  head: (l: Look) => {cx: number; hw: number; top: number}; // for hats / headphones
  iris?: string; pupil?: number; catMouth?: boolean;
};
const closeLoop = (pts: Pt[]) => [...pts, pts[0]];
const blobAt = (c: Pt, r: Pt, seed: string, n = 9, j = 0.16): Pt[] =>
  smooth(closeLoop(Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2, k = 1 + sr(`${seed}${i}`) * j;
    return [c[0] + Math.cos(a) * r[0] * k, c[1] + Math.sin(a) * r[1] * k] as Pt;
  })), 2);
const qbez = (a: Pt, c: Pt, b: Pt, n = 18): Pt[] => Array.from({length: n + 1}, (_, i) => {
  const u = i / n;
  return [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]] as Pt;
});
const L = (pts: Pt[]) => even(pts, 0.004);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const leaf = (s: Pt, h: Pt, w: number): Pt[] => {
  const dx = h[0] - s[0], dy = h[1] - s[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  return smooth([s, [s[0] + dx * 0.35 + nx * w, s[1] + dy * 0.35 + ny * w], h, [s[0] + dx * 0.62 - nx * w * 0.6, s[1] + dy * 0.62 - ny * w * 0.6], s], 2);
};

// cat edge point at angle a (lopsided potato: fuller on the left, head tilted)
const catEdge = (a: number, wonk: number): Pt => {
  const c = Math.cos(a), s = Math.sin(a);
  const w = 0.32 * (1 + 0.09 * s) * (c < 0 ? 1 + 0.07 * wonk : 1 - 0.03 * wonk);
  return [c * w, -0.55 + s * (s < 0 ? 0.35 : 0.37) + (s < 0 ? c * 0.035 * wonk : 0)];
};
const PIGEON: Pt[] = [[0.05, -0.97], [0.16, -0.93], [0.21, -0.84], [0.19, -0.72], [0.26, -0.6], [0.31, -0.44], [0.27, -0.27], [0.14, -0.16], [-0.08, -0.15],
  [-0.26, -0.22], [-0.47, -0.3], [-0.57, -0.36], [-0.44, -0.4], [-0.3, -0.5], [-0.15, -0.66], [-0.1, -0.82], [-0.04, -0.93]];
const FROG_EYES: [Pt, Pt][] = [[[-0.2, -0.6], [0.088, 0.088]], [[0.19, -0.585], [0.07, 0.072]]];

const SPECIES: Record<string, SpeciesDef> = {
  bean: {
    fill: '#ffd166',
    outline: ({S}) => Array.from({length: 73}, (_, i) => {
      const a = (i / 72) * Math.PI * 2 - Math.PI / 2, s = Math.sin(a);
      return S([Math.cos(a) * 0.3 * (1 + 0.1 * s), -0.55 + s * 0.37]);
    }),
    eyes: ({S, wonk}) => [-1, 1].map((g) => ({c: S([g * 0.105, -0.74 + (g > 0 ? 0.012 * wonk : 0)]), r: [0.068 * (1 - g * 0.08 * wonk), 0.085 * (1 - g * 0.08 * wonk)] as Pt})),
    mouth: ({S}) => ({c: S([0, -0.6]), k: 1}),
    parts: () => [],
    arms: true, hands: 'glove', feet: 'shoe', shoulder: [0.26, -0.45], hip: [0.11, -0.2], legBend: 0.05,
    head: ({sx}) => ({cx: 0, hw: 0.33 * sx, top: -0.92}),
  },

  // Billi: a ginger cat, lopsided, one ear bent, mismatched eyes, a tail that tells you the mood
  cat: {
    fill: '#f4a259',
    outline: ({S, wonk}) => Array.from({length: 81}, (_, i) => S(catEdge((i / 80) * Math.PI * 2 - Math.PI / 2, wonk))),
    eyes: ({S, wonk}) => [{c: S([-0.115, -0.73]), r: [0.078 * (1 + 0.12 * wonk), 0.09 * (1 + 0.12 * wonk)]}, {c: S([0.11, -0.712]), r: [0.06 * (1 - 0.05 * wonk), 0.072 * (1 - 0.05 * wonk)]}],
    mouth: ({S}) => ({c: S([0.005, -0.612]), k: 0.8}),
    catMouth: true,
    parts: ({S, P, sec, wonk, seed}, fill) => {
      const T = -Math.PI / 2;
      const sad = P.brows === 'worried' || P.eyes === 'sad', mad = P.brows === 'angry', up = P.brows === 'raised' ? 0.04 : 0;
      const droop: Pt = sad ? [0.08, 0.09] : mad ? [0.11, 0.07] : [0, -up];
      const earL = {b1: catEdge(T - 0.98, wonk), b2: catEdge(T - 0.3, wonk), tip: [-0.28 - droop[0], -1.1 + droop[1]] as Pt};
      const earR = {b1: catEdge(T + 0.28, wonk), b2: catEdge(T + 0.92, wonk), tip: [0.2 + droop[0], -1.05 + droop[1]] as Pt, fold: [0.285 + droop[0], -0.99 + droop[1]] as Pt};
      const inside: Pt = [0, -0.78];
      // tail: root behind the body, sways, stands up when shocked/angry, droops when sad
      const sway = Math.sin(sec * 1.7) * 0.06, u = P.tail;
      const root: Pt = [-0.22, -0.25], tip: Pt = [-0.55 + sway * (1 - Math.max(0, u)), -0.47 - 0.34 * u], ctl: Pt = [-0.56, -0.2 - 0.05 * u];
      const tail = qbez(root, ctl, tip);
      const curl: Pt[] = qbez(tip, [tip[0] + 0.02, tip[1] - 0.1 - 0.05 * Math.max(0, u)], [tip[0] + 0.1, tip[1] - 0.08 - 0.05 * Math.max(0, u)], 8);
      const fur: Pt[][] = u > 0.8 ? [0.3, 0.5, 0.7].map((v, i) => {
        const q = tail[Math.round(v * (tail.length - 1))];
        return L([S(q), S([q[0] - 0.05, q[1] + (i - 1) * 0.02])]);
      }) : [];
      return [
        {strokes: [L([...tail, ...curl.slice(1)].map(S)), ...fur], back: true, div: 19},
        {fill: [earL.b1, earL.tip, earL.b2, inside].map(S), fillColor: fill, back: true},
        {fill: [earR.b1, earR.tip, earR.fold, earR.b2, inside].map(S), fillColor: fill, back: true},
        {strokes: [L([earL.b1, earL.tip, earL.b2].map(S)), L([earR.b1, earR.tip, earR.fold, earR.b2].map(S))], div: 34},
        {strokes: [L([lerpP(earL.b1, earL.tip, 0.25), lerpP(earL.b1, earL.tip, 0.7)].map(S)).map(([x, y]) => [x + 0.03, y] as Pt)], tool: 'marker', color: '#ff8fa3', div: 40},
        // white muzzle + pink nose + forehead stripes + whiskers
        {fill: blobAt([0.008, -0.6], [0.13, 0.078], `${seed}mz`).map(S), fillColor: '#fff4e4'},
        {fill: [[-0.024, -0.668], [0.026, -0.668], [0.001, -0.64]].map((q) => S(q as Pt)), fillColor: '#ff7a93'},
        {strokes: [[[-0.07, -0.885], [-0.055, -0.825]], [[0, -0.9], [0.002, -0.84]], [[0.065, -0.88], [0.052, -0.826]]].map((l) => L((l as Pt[]).map(S))), div: 58},
        {strokes: [[[-0.27, -0.625], [-0.43, -0.655]], [[-0.27, -0.575], [-0.42, -0.55]], [[0.235, -0.61], [0.38, -0.64]], [[0.235, -0.57], [0.37, -0.548]]].map((l) => L((l as Pt[]).map(S))), tool: 'pencil', div: 95},
      ];
    },
    arms: true, hands: 'paw', feet: 'paw', shoulder: [0.28, -0.44], hip: [0.12, -0.2], legBend: 0.05,
    head: ({sx}) => ({cx: 0, hw: 0.35 * sx, top: -0.95}),
  },

  // Kabootar: the Indian pigeon, side-on, orange eye, shiny neck, head bobbing when it walks, wings for hands
  pigeon: {
    fill: '#aab6c8',
    outline: ({S, P}) => smooth(closeLoop(PIGEON.map(([x, y]) => [x + P.bob * clamp01((-0.66 - y) / 0.12), y] as Pt)), 3).map(S),
    eyes: ({S, P}) => [{c: S([0.1 + P.bob, -0.845]), r: [0.05, 0.052]}],
    iris: '#ff9f1c', pupil: 0.62,
    mouth: () => null,
    parts: ({S, P, mk, seed}) => {
      const b = P.bob;
      const open = mk === 'open' || mk === 'o' || mk === 'grin' || mk === 'tongue';
      const top: Pt[] = [[0.195 + b, -0.865], [0.335 + b, -0.83], [0.2 + b, -0.81]];
      const low: Pt[] = open ? [[0.2 + b, -0.815], [0.3 + b, -0.765], [0.195 + b, -0.79]] : [];
      const raise = (h: Pt) => clamp01((-0.3 - h[1]) / 0.25);
      const near: Pt = lerpP([-0.44, -0.27], P.hr, raise(P.hr)), far: Pt = lerpP([-0.36, -0.4], P.hl, raise(P.hl));
      const nearS = S([-0.02, -0.56]), farS = S([0.02, -0.6]);
      const wing = leaf(nearS, near, 0.1), wingFar = leaf(farS, far, 0.085);
      const bar = (u: number): Pt[] => {
        const q = wing[Math.round(u * (wing.length / 2))], d = Math.hypot(near[0] - nearS[0], near[1] - nearS[1]) || 1;
        const nx = -(near[1] - nearS[1]) / d, ny = (near[0] - nearS[0]) / d;
        return L([[q[0] - nx * 0.01, q[1] - ny * 0.01], [q[0] - nx * 0.085, q[1] - ny * 0.085]]);
      };
      return [
        {fill: wingFar, fillColor: '#7f8ca6', strokes: [L(wingFar)], back: true, div: 44},
        {fill: blobAt([0.03, -0.3], [0.16, 0.1], `${seed}bl`).map(S), fillColor: '#c5cdd9'},
        {strokes: [L(([[-0.11 + b * 0.4, -0.7], [0.2 + b * 0.6, -0.66]] as Pt[]).map(S)), L(([[-0.13 + b * 0.3, -0.64], [0.24 + b * 0.5, -0.6]] as Pt[]).map(S))], tool: 'marker', color: '#2ec4b6', div: 22, opacity: 0.85},
        {strokes: [L(([[-0.1 + b * 0.3, -0.62], [0.25 + b * 0.4, -0.575]] as Pt[]).map(S))], tool: 'marker', color: '#9b5de5', div: 26, opacity: 0.75},
        {fill: [...top, ...(open ? low : [])].map(S), fillColor: '#4a4a55', strokes: [L(top.map(S)), ...(open ? [L(low.map(S))] : [])], div: 60},
        {fill: blobAt([0.205 + b, -0.86], [0.022, 0.016], `${seed}ce`, 7).map(S), fillColor: '#f4f1ea'},
        {fill: wing, fillColor: '#93a0b8', strokes: [L(wing), ...(raise(P.hr) > 0.3 ? [bar(0.55), bar(0.72)] : [])], div: 40},
      ];
    },
    arms: false, hands: 'paw', feet: 'bird', shoulder: [0, -0.55], hip: [0.07, -0.17], legBend: 0.02, legColor: '#ff7b54', legDiv: 64,
    head: ({P, sx}) => ({cx: 0.07 + P.bob, hw: 0.17 * sx, top: -0.97}),
  },

  // Mendhak: a squat frog, eyes on bumps, a mouth as wide as its face, bendy legs, flipper feet
  frog: {
    fill: '#86cf78',
    outline: ({S, wonk}) => {
      const cy = -0.36, rx = 0.38, ry = 0.26;
      const bumps = FROG_EYES.map(([c], i) => ({a: Math.atan2((c[1] - cy) / ry, c[0] / rx), h: (i ? 0.1 : 0.12) * (1 + (i ? -0.1 : 0.12) * wonk)}));
      return Array.from({length: 97}, (_, i) => {
        const a = (i / 96) * Math.PI * 2 - Math.PI;
        let b = 0;
        for (const q of bumps) {
          let d = a - q.a;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          b += q.h * Math.exp(-((d / 0.34) ** 2));
        }
        return S([Math.cos(a) * (rx + b * 0.9), cy + Math.sin(a) * (ry + b)]);
      });
    },
    eyes: ({S, wonk}) => FROG_EYES.map(([c, r], i) => ({c: S(c), r: [r[0] * (1 + (i ? -0.06 : 0.1) * wonk), r[1] * (1 + (i ? -0.06 : 0.1) * wonk)] as Pt})),
    mouth: ({S}) => ({c: S([0.01, -0.45]), k: 1.75}),
    parts: ({S, seed}) => [
      {fill: blobAt([0, -0.235], [0.21, 0.085], `${seed}be`).map(S), fillColor: '#e3f4c9'},
      ...([[[-0.27, -0.36], 0.035], [[0.29, -0.4], 0.026], [[-0.17, -0.3], 0.018]] as [Pt, number][]).map(([c, r], i) => ({fill: blobAt(c, [r, r * 0.85], `${seed}sp${i}`, 7).map(S), fillColor: '#5fae53'})),
    ],
    arms: true, hands: 'frog', feet: 'frog', shoulder: [0.3, -0.36], hip: [0.18, -0.15], legBend: 0.38,
    head: ({sx}) => ({cx: 0, hw: 0.42 * sx, top: -0.7}),
  },
};
function lerpP(a: Pt, b: Pt, u: number): Pt {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
}
export const BUDDY_SPECIES = Object.keys(SPECIES);

// point in polygon (for clipping the pencil hatching to the body)
const inside = ([x, y]: Pt, poly: Pt[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

// ── drawing the character ──────────────────────────────────────────────────────────────────────────────────────
export const Buddy: React.FC<PieceProps> = ({p, t, n, frame, fps, W, H, s: sc}) => {
  const seed = p.seed ?? `buddy${p.f}`;
  const sp = SPECIES[(p.species as string) ?? 'cat'] ?? SPECIES.cat;
  const size = ((p.size as number) ?? 0.3) * W; // px per body unit (≈ character height)
  const ox0 = ((p.x as number) ?? 0.75) * W, oy = ((p.y as number) ?? 0.92) * H;
  const ink = p.color ?? '#1b1b1b', fill = p.fill ?? sp.fill, cheek = (p.cheek as string) ?? '#ff8fa3';
  const edge = p.edge === false ? null : ((p.edge as string) ?? '#fff');
  const fid = seed.replace(/[^\w-]/g, '');
  const wonk = (p.wonk as number) ?? 1;
  // line boil: every drawing is redrawn a little differently, like hand-drawn cartoons (a still circle still lives)
  const every = (p.every as number) ?? 2, wob = ((p.boil as number) ?? 2.6) * (size / 360);
  const ts = step(t, 2); // poses on twos
  const sec = ts / fps;
  const acts = ((p.acts as {act: string; at?: number; to?: number; text?: string; target?: [number, number]}[]) ?? [{act: String(p.act ?? 'idle'), at: 0}]).map((a, i, all) => ({...a, at: a.at ?? 0, end: all[i + 1]?.at ?? n / fps}));
  let poseNow: Pose = BASE, extras: Extra[] = [], xAcc = 0;
  for (let i = 0; i < acts.length; i++) {
    const a = acts[i];
    if (sec < a.at && i > 0) break;
    const local = Math.max(0, sec - a.at);
    const fn = ACTS[a.act] ?? ACTS.idle;
    const tgt = a.target ?? (p.target as [number, number] | undefined) ?? [0.5, 0.4];
    const target: Pt = [((tgt[0] * W) - (ox0 + xAcc * size)) / size, ((tgt[1] * H) - (oy - 0.45 * size)) / size];
    const out = fn(local, {fps, seed, target, from: {...BASE, face: poseNow.face}, p: {...p, ...a} as ArtPiece, dur: a.end - a.at, uw: W / size});
    const blend = i > 0 ? ease.io(Math.min(1, local / 0.2)) : 1;
    poseNow = i > 0 ? mix(poseNow, out.pose, blend) : out.pose;
    extras = out.extras;
    if (sec >= a.end && (a.act === 'walk' || a.act === 'run')) {
      xAcc += out.pose.x;
      poseNow = {...poseNow, x: 0};
    }
  }
  const P = poseNow;
  const ox = ox0 + (xAcc + P.x) * size;
  const drawIn = (p.draw as number) ?? Math.round(0.6 * fps);
  const progress = prog(ts, 0, drawIn, ease.io);
  const exitN = p.exit === 'none' ? 0 : Math.round(0.4 * fps);
  const out = exitN ? prog(ts, n - exitN, n, ease.in) : 0;
  const hopOut = p.exit === 'drop' ? out : 0;
  const erase = p.exit === 'drop' || p.exit === 'pop' ? 0 : out;
  const lean = (P.lean * Math.PI) / 180;
  const flip = P.face;
  const X = ([u, v]: Pt): Pt => {
    const uu = u * flip, vv = v + P.y + hopOut * 1.5;
    return [ox + (uu * Math.cos(lean) - vv * Math.sin(lean)) * size, oy + (uu * Math.sin(lean) + vv * Math.cos(lean)) * size];
  };
  const XS = (ss: Pt[][]) => ss.map((q) => q.map(X));
  const sq = P.sq, sx = 1 / Math.sqrt(sq);
  const S = ([x, y]: Pt): Pt => [x * sx, y * sq];
  const mk: Mouth = P.mouth === 'talk' ? (Math.floor(sec * 7) % 2 ? 'open' : 'smile') : P.mouth;
  const look: Look = {P, sec, seed, wonk, sq, sx, S, mk};
  const outline = sp.outline(look);
  const parts = sp.parts(look, fill);
  // limbs: noodles from shoulder / hip (pose targets), paws / gloves / flippers / bird feet
  const sh: [Pt, Pt] = [S([-sp.shoulder[0], sp.shoulder[1]]), S(sp.shoulder)];
  const hip: [Pt, Pt] = [S([-sp.hip[0], sp.hip[1]]), S(sp.hip)];
  const noodle = (a: Pt, b: Pt, bend: number): Pt[] => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
    return even(qbez(a, [mx - dy * bend, my + dx * bend], b, 19), 0.006);
  };
  const arms = sp.arms ? [noodle(sh[0], P.hl, P.bl), noodle(sh[1], P.hr, P.br)] : [];
  const legs = [noodle(hip[0], P.fl, sp.legBend), noodle(hip[1], P.fr, -sp.legBend)];
  const handR = sp.hands === 'glove' ? 0.055 : 0.045;
  const handFills: Pt[][] = [], limbEnds: Pt[][] = [], footStrokes: Pt[][] = [];
  if (sp.arms) {
    [[P.hl, sh[0], 'l'], [P.hr, sh[1], 'r']].forEach(([h0, s0, side]) => {
      const h = h0 as Pt, s0p = s0 as Pt;
      if (sp.hands === 'frog') {
        const d = Math.atan2(h[1] - s0p[1], h[0] - s0p[0]);
        for (const o of [-0.6, 0, 0.6]) limbEnds.push(L([h, [h[0] + Math.cos(d + o) * 0.05, h[1] + Math.sin(d + o) * 0.05]]));
      } else {
        const r = handR;
        const ring = bd.loop([h[0] - r, h[1] - r, r * 2, r * 2], `${seed}h${side}`, 1.02);
        limbEnds.push(...ring);
        handFills.push(ring[0]);
      }
      if (P.point === side) {
        const dx = h[0] - s0p[0], dy = h[1] - s0p[1], d = Math.hypot(dx, dy) || 1;
        limbEnds.push(L([[h[0] + (dx / d) * handR, h[1] + (dy / d) * handR], [h[0] + (dx / d) * handR * 2.6, h[1] + (dy / d) * handR * 2.6]]));
      }
    });
  }
  const feetFill: Pt[][] = [];
  for (const [f, side] of [[P.fl, -1], [P.fr, 1]] as [Pt, number][]) {
    if (sp.feet === 'bird') {
      footStrokes.push(L([f, [f[0] + 0.085, f[1]]]), L([f, [f[0] + 0.055, f[1] + 0.012]]), L([f, [f[0] - 0.045, f[1] + 0.004]]));
    } else if (sp.feet === 'frog') {
      const fan: Pt[] = [[f[0], f[1] - 0.02], [f[0] - 0.08 + side * 0.02, f[1] + 0.004], [f[0] - 0.02 * side, f[1] + 0.016], [f[0] + 0.07 + side * 0.02, f[1] + 0.006], [f[0], f[1] - 0.02]];
      feetFill.push(fan);
      limbEnds.push(L(fan));
    } else {
      const w = sp.feet === 'paw' ? 0.06 : 0.07, h = sp.feet === 'paw' ? 0.034 : 0.035;
      const shoe = Array.from({length: 25}, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return [f[0] + side * 0.03 + Math.cos(a) * w, f[1] - 0.025 + Math.sin(a) * h] as Pt;
      });
      limbEnds.push(shoe);
      if (sp.feet === 'paw') feetFill.push(shoe);
    }
  }
  // face: eyes (any count), brows above each, mouth
  const eyes = sp.eyes(look);
  const lx = P.look[0] * 0.028, ly = P.look[1] * 0.025;
  const eyeOpen = P.eyes === 'open' || P.eyes === 'wide' || P.eyes === 'angry' || P.eyes === 'sad';
  const eyeStrokes: Pt[][] = [], eyeFills: Pt[][] = [], pupils: {c: Pt; r: number}[] = [];
  eyes.forEach((e, i) => {
    const g = eyes.length === 1 ? 1 : i ? 1 : -1;
    const [cx, ey] = e.c;
    const r: Pt = P.eyes === 'wide' ? [e.r[0] * 1.22, e.r[1] * 1.22] : e.r;
    if (eyeOpen) {
      const ring: Pt[] = [];
      for (let k = 0; k <= 30; k++) {
        const a = (k / 30) * Math.PI * 2;
        let y = Math.sin(a) * r[1];
        if (P.eyes === 'angry' && y < 0) y *= 0.55 + 0.45 * (1 - (Math.cos(a) * g + 1) / 2);
        if (P.eyes === 'sad' && y < 0) y *= 0.55 + 0.45 * ((Math.cos(a) * g + 1) / 2);
        ring.push([cx + Math.cos(a) * r[0], ey + y]);
      }
      eyeFills.push(ring);
      eyeStrokes.push(ring);
      const pr = (P.eyes === 'wide' ? 0.3 : 0.4) * Math.min(r[0], r[1]) * (sp.pupil ?? 1) / 0.085 * 0.085;
      pupils.push({c: [cx + lx * (r[0] / 0.068), ey + ly + (P.eyes === 'angry' || P.eyes === 'sad' ? 0.02 : 0)], r: pr});
    } else if (P.eyes === 'happy') {
      eyeStrokes.push(L([[cx - r[0] * 0.88, ey + 0.02], [cx, ey - r[1] * 0.53], [cx + r[0] * 0.88, ey + 0.02]]));
    } else if (P.eyes === 'dizzy') {
      eyeStrokes.push(...bd.swirl([cx, ey], r[0] * 0.9, `${seed}dz${i}`, 2));
    } else {
      eyeStrokes.push(L([[cx - r[0] * 0.95, ey + 0.005], [cx + r[0] * 0.95, ey + 0.005]]));
    }
  });
  const brows: Pt[][] = P.brows === 'none' ? [] : eyes.map((e, i) => {
    const g = eyes.length === 1 ? 1 : i ? 1 : -1;
    const [cx, ey] = e.c, ry = P.eyes === 'wide' ? e.r[1] * 1.22 : e.r[1];
    const by = ey - ry - (P.brows === 'raised' ? 0.07 : 0.035);
    const inner = P.brows === 'worried' ? -0.04 : P.brows === 'angry' ? 0.045 : 0, outer = P.brows === 'angry' ? -0.015 : P.brows === 'worried' ? 0.01 : 0;
    const w = e.r[0] / 0.068;
    return L([[cx + g * 0.065 * w, by + outer], [cx + g * 0.005, by - 0.012 + (inner + outer) / 2], [cx - g * 0.055 * w, by + inner]]);
  });
  const m = sp.mouth(look);
  let mouth: Pt[][] = [], mouthFill: Pt[] | null = null, tongue: Pt[] | null = null;
  if (m) {
    const [mx, my] = m.c, k = m.k;
    const T = (q: Pt[]): Pt[] => q.map(([x, y]) => [mx + x * k * sx, my + y * k]);
    const arc = (w: number, h: number, yy: number, n2 = 16): Pt[] => Array.from({length: n2 + 1}, (_, i) => [lerp(-w, w, i / n2), yy + Math.sin((i / n2) * Math.PI) * h] as Pt);
    if (mk === 'smile' && sp.catMouth) mouth = [L(T([...arc(0.045, 0.035, 0, 8).slice(0, 9).map(([x, y]) => [x - 0.045, y] as Pt), ...arc(0.045, 0.035, 0, 8).map(([x, y]) => [x + 0.045, y] as Pt)]))];
    else if (mk === 'smile') mouth = [L(T(arc(0.07, 0.04, 0)))];
    else if (mk === 'frown') mouth = [L(T(arc(0.06, -0.035, 0.03)))];
    else if (mk === 'flat') mouth = [L(T([[-0.05, 0.01], [0.05, 0.012]]))];
    else if (mk === 'wavy') mouth = [L(T(Array.from({length: 13}, (_, i) => [-0.07 + i * 0.0117, 0.01 + Math.sin(i * 1.4) * 0.012] as Pt)))];
    else if (mk === 'grin' || mk === 'tongue') {
      const top: Pt[] = [[-0.09, -0.01], [0.09, -0.01]], bot = arc(0.09, 0.09, -0.01).reverse();
      mouthFill = T([...top, ...bot]);
      tongue = T(arc(0.05, 0.04, 0.03));
      mouth = [L(T([...top, ...bot, top[0]]))];
    } else {
      const r: Pt = mk === 'o' ? [0.04, 0.05] : [0.055, 0.04];
      const ring = Array.from({length: 25}, (_, i) => [Math.cos((i / 24) * Math.PI * 2) * r[0], 0.015 + Math.sin((i / 24) * Math.PI * 2) * r[1]] as Pt);
      mouthFill = T(ring);
      mouth = [L(T(ring))];
    }
  }
  // pencil-hatched shadow in the lower right of the body, clipped to it
  const xs = outline.map((q) => q[0]), ys = outline.map((q) => q[1]);
  const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
  const cxm = (bx0 + bx1) / 2, cym = (by0 + by1) / 2;
  const shrunk = outline.map(([x, y]) => [cxm + (x - cxm) * 0.9, cym + (y - cym) * 0.9] as Pt);
  const hatch: Pt[][] = [];
  for (let i = 0; i < 7; i++) {
    const x0 = lerp(bx0, bx1, 0.52 + i * 0.065);
    const seg = even([[x0, lerp(by0, by1, 0.94)], [x0 + (bx1 - bx0) * 0.16, lerp(by0, by1, 0.6)]], 0.006).filter((q) => inside(q, shrunk));
    if (seg.length > 2) hatch.push(seg);
  }
  // hats / headphones sit on the head
  const acc = (p.accessory as string) ?? 'none';
  const hd = sp.head(look), top = hd.top * sq;
  const accStrokes: Pt[][] = [];
  let accFill: Pt[] | null = null;
  if (acc === 'headphones') {
    accStrokes.push(L(Array.from({length: 21}, (_, i) => [hd.cx + Math.cos(Math.PI + (i / 20) * Math.PI) * hd.hw, top + 0.12 + Math.sin(Math.PI + (i / 20) * Math.PI) * 0.17] as Pt)));
    for (const g of [-1, 1]) accStrokes.push(...bd.loop([hd.cx + g * hd.hw - 0.05, top + 0.1, 0.1, 0.13], `${seed}hp${g}`, 1.05));
  } else if (acc === 'cap') {
    const hw = hd.hw * 0.82;
    const cap: Pt[] = [...Array.from({length: 17}, (_, i) => [hd.cx + Math.cos(Math.PI + (i / 16) * Math.PI) * hw, top + 0.1 + Math.sin(Math.PI + (i / 16) * Math.PI) * 0.15] as Pt), [hd.cx + hw * 1.75, top + 0.12], [hd.cx - hw, top + 0.1]];
    accFill = cap;
    accStrokes.push(L(cap));
  }
  // outline drawn like a quick pen loop: it runs a little past its start
  const over = outline.slice(1, Math.max(3, Math.round(outline.length * 0.07))).map(([x, y]) => [x * 1.012, y + 0.004] as Pt);
  const backParts = parts.filter((q) => q.back), frontParts = parts.filter((q) => !q.back);
  const groups: {strokes: Pt[][]; div: number; tool?: 'ink' | 'pencil' | 'marker'; color?: string; opacity?: number}[] = [
    {strokes: XS([[...outline, ...over]]), div: 34},
    {strokes: XS(legs), div: sp.legDiv ?? 36, color: sp.legColor},
    {strokes: XS(arms), div: 36},
    {strokes: XS(limbEnds), div: 48},
    {strokes: XS(footStrokes), div: 60, color: sp.legColor},
    {strokes: XS(eyeStrokes), div: 52},
    {strokes: XS(brows), div: 46},
    {strokes: XS(mouth), div: 48},
    ...frontParts.filter((q) => q.strokes?.length).map((q) => ({strokes: XS(q.strokes ?? []), div: q.div ?? 44, tool: q.tool, color: q.color, opacity: q.opacity})),
    {strokes: XS(accStrokes), div: 44},
  ];
  const total = groups.length + 1;
  const gp = (i: number) => {
    const a = (i / total) * 0.75;
    return prog(progress, a, Math.min(1, a + 0.35));
  };
  const fillO = prog(progress, 0.45, 0.8) * (1 - (erase > 0 ? prog(erase, 0, 0.5) : 0));
  const k = Math.floor(frame / every) % 3;
  const off = (dx: number, dy: number) => `translate(${(sr(`${seed}ox${k}`) * 2 + dx) * sc} ${(sr(`${seed}oy${k}`) * 2 + dy) * sc})`;
  const polyD = (pts: Pt[]) => `M${pts.map(X).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')} Z`;
  const shadow = bd.scribble([-0.26, -0.035, 0.52, 0.05], `${seed}gs`, 0.02).map((q) => q.map(([x, y]) => [x, y - (P.y + hopOut * 1.5)] as Pt));
  const inkProps = {seed, frame, scale: sc, every, wobble: wob, halo: false as const};
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {/* sticker edge: a hand-cut white border so the character reads on any footage (edge: false on paper) */}
        {edge && (
          <filter id={`edge-${fid}`} filterUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
            <feMorphology in="SourceAlpha" operator="dilate" radius={Math.max(2, size * 0.014)} result="d" />
            <feFlood floodColor={edge} />
            <feComposite in2="d" operator="in" result="e" />
            <feMerge><feMergeNode in="e" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        )}
        <g filter={edge ? `url(#edge-${fid})` : undefined}>
          {p.shadow !== false && <Ink strokes={XS(shadow)} progress={prog(progress, 0, 0.4)} erase={erase} tool="pencil" color="#000" opacity={0.28 * (1 - hopOut)} {...inkProps} seed={`${seed}sh`} size={4} />}
          {/* behind the body: tail, far wing, ear backs */}
          <g opacity={fillO}>{backParts.map((q, i) => q.fill && <path key={i} d={polyD(q.fill)} fill={q.fillColor ?? fill} transform={off(4, 5)} />)}</g>
          {backParts.map((q, i) => q.strokes?.length ? (
            <Ink key={`b${i}`} strokes={XS(q.strokes)} progress={gp(1)} erase={erase} tool={q.tool ?? 'ink'} color={q.color ?? ink} {...inkProps} seed={`${seed}b${i}`} size={size / (q.div ?? 40) / sc} />
          ) : null)}
          {/* colour, a little off the lines (coloured in by hand) */}
          <g opacity={fillO}>
            <path d={polyD(outline)} fill={fill} transform={off(4, 5)} />
            {frontParts.map((q, i) => q.fill && <path key={i} d={polyD(q.fill)} fill={q.fillColor ?? fill} transform={off(3, 4)} />)}
            {handFills.map((h, i) => <path key={`hf${i}`} d={polyD(h)} fill={sp.hands === 'glove' ? '#fff' : fill} />)}
            {feetFill.map((h, i) => <path key={`ff${i}`} d={polyD(h)} fill={fill} />)}
            {eyeFills.map((e, i) => <path key={`e${i}`} d={polyD(e)} fill={sp.iris ?? '#fff'} />)}
            {mouthFill && <path d={polyD(mouthFill)} fill="#5a1f2a" />}
            {tongue && <path d={polyD(tongue)} fill="#ff6b81" />}
            {accFill && <path d={polyD(accFill)} fill={(p.accColor as string) ?? '#3a86ff'} transform={off(3, 3)} />}
            {P.blush > 0.3 && eyes.map((e, i) => {
              const g = eyes.length === 1 ? -0.4 : i ? 1 : -1;
              const c: Pt = [e.c[0] + g * 0.085, e.c[1] + 0.1];
              return (
                <g key={`bl${i}`} opacity={P.blush * 0.85}>
                  <Ink strokes={XS([L([[c[0] - 0.035, c[1] + 0.02], [c[0] - 0.005, c[1] - 0.02]]), L([[c[0] + 0.005, c[1] + 0.02], [c[0] + 0.035, c[1] - 0.02]])])} tool="pencil" color={cheek} {...inkProps} seed={`${seed}bl${i}`} size={6} />
                </g>
              );
            })}
            <Ink strokes={XS(hatch)} tool="pencil" color={ink} opacity={0.42} {...inkProps} seed={`${seed}ht`} size={3.5} />
          </g>
          {groups.map((g, i) => (
            <Ink key={i} strokes={g.strokes} progress={gp(i === 0 ? 0 : i + 1)} erase={erase} tool={g.tool ?? 'ink'} color={g.color ?? ink} opacity={g.opacity}
              {...inkProps} seed={`${seed}g${i}`} size={size / g.div / sc} />
          ))}
          {pupils.map((q, i) => {
            const [x, y] = X(q.c);
            return <circle key={i} cx={x + sr(`${seed}p${i}${k}`) * 1.2 * sc} cy={y + sr(`${seed}q${i}${k}`) * 0.8 * sc} r={q.r * size} fill={ink} opacity={prog(progress, 0.55, 0.7) * (1 - erase)} />;
          })}
          {extras.map((e, i) => e.kind === 'strokes' && e.fill && (
            <path key={`xf${i}`} d={polyD(e.fill)} fill={e.fillColor ?? '#fff'} transform={off(3, 3)} opacity={Math.min(1, (e.p ?? 1) * 2) * (1 - erase)} />
          ))}
          {extras.map((e, i) => e.kind === 'strokes' && (
            <Ink key={`x${i}`} strokes={XS(e.strokes)} progress={(e.p ?? 1) * Math.min(1, progress * 1.5)} erase={erase} tool={e.tool ?? 'marker'} color={e.color ?? ink}
              seed={`${seed}x${i}`} frame={frame} scale={sc} every={every} wobble={wob * 0.8} size={e.tool === 'pencil' ? 4.5 : e.tool === 'ink' ? 6 : 9} />
          ))}
        </g>
      </svg>
      {extras.map((e, i) => {
        if (e.kind !== 'text') return null;
        const [x, y] = X(e.at);
        return <HandText key={`t${i}`} text={e.text} x={x} y={y} size={e.size * size} color={e.color ?? ink} t={(e.t ?? sec) * fps} frame={frame} seed={`${seed}t${i}`} rot={e.rot ?? 0} out={erase} font={artFonts.hand} />;
      })}
      {p.says ? (() => {
        // speech bubble above the head, on the side with more room
        const [hx, hy] = X([hd.cx, top - 0.03]);
        const side = (p.saysSide as string) ?? 'auto';
        const left = side === 'left' || (side === 'auto' && hx > W * 0.55);
        const bw = (p.saysW as number) ?? 0.42, bh = 0.1;
        const bx = Math.max(0.03, Math.min(0.97 - bw, (left ? hx / W - bw - 0.02 : hx / W + 0.02)));
        const by = Math.max(0.05, hy / H - bh - 0.05);
        const delay = Math.round(((p.saysAt as number) ?? 0.5) * fps);
        if (t < delay) return null;
        const Bubble = HAND.bubble;
        return <Bubble p={{use: 'bubble', f: p.f + delay, frames: n - delay, box: [bx, by, bw, bh], tip: [hx / W, hy / H - 0.01], text: String(p.says), seed: `${seed}say`}}
          t={t - delay} n={n - delay} frame={frame} fps={fps} W={W} H={H} s={sc} />;
      })() : null}
    </AbsoluteFill>
  );
};
