// World props: small hand-made things that belong to a world (and work on plain footage too).
//  pow   = a comic sound-effect burst ("BUG!", "CRASH!", "IT WORKS!"): slams in, shakes, its ink outline boils
//  hud   = a pixel game HUD: hearts (one can be lost on a word), a score that counts up, a blinking banner ("LEVEL UP!")
//  stamp = a rubber stamp ("DAY 12", "FIXED", "SHIPPED"): slams down crooked, ink drops out like a real stamp
// Positions are fractions of the frame, sizes fractions of its width; moments (loseAt, bannerAt…) in seconds.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {artFonts} from './fonts';
import {burstPath, ease, prog, rnd, sr, step} from './core';
import {life} from './hand';
import type {PieceProps} from './types';

const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);

export const Pow: React.FC<PieceProps> = ({p, t, n, frame, fps, W, H}) => {
  const seed = p.seed ?? `pow${p.f}`;
  const L = life({...p, exit: p.exit ?? 'pop'}, t, n, fps, 0.2);
  const r = num(p.size, 0.22) * W;
  const cx = num(p.x, 0.5) * W, cy = num(p.y, 0.3) * H;
  const ts = step(t, 2);
  const slam = ease.back(prog(ts, 0, Math.round(0.22 * fps)));
  const shake = ts < 0.4 * fps ? sr(`${seed}s${ts}`) * r * 0.05 * (1 - ts / (0.4 * fps)) : 0;
  const k = Math.floor(frame / 3) % 3; // the outline is redrawn every 3 frames
  const d = burstPath(r, num(p.spikes, 11), `${seed}${k}`, 0.66, 0.2);
  const d2 = burstPath(r * 0.82, num(p.spikes, 11), `${seed}i${k}`, 0.7, 0.16);
  const text = String(p.text ?? 'POW!');
  const fs = Math.min(r * 0.62, (r * 1.55) / Math.max(1, text.length * 0.52));
  return (
    <AbsoluteFill style={{opacity: L.opacity, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: cx + shake, top: cy, transform: `translate(-50%,-50%) rotate(${num(p.rot, sr(seed) * 10)}deg) scale(${(0.2 + 0.8 * slam) * L.scale})`}}>
        <svg width={r * 2.4} height={r * 2.4} viewBox={`${-r * 1.2} ${-r * 1.2} ${r * 2.4} ${r * 2.4}`} style={{display: 'block', overflow: 'visible'}}>
          <path d={d} fill={(p.fill as string) ?? '#ffd400'} stroke="#111" strokeWidth={r * 0.05} strokeLinejoin="round" />
          <path d={d2} fill={(p.fill2 as string) ?? '#ff4d3d'} stroke="none" opacity={0.95} />
        </svg>
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: artFonts.comic, fontSize: fs, color: (p.color as string) ?? '#fff',
          WebkitTextStroke: `${fs * 0.09}px #111`, paintOrder: 'stroke fill', letterSpacing: '0.02em', transform: `rotate(${-4 + sr(`${seed}r${k}`) * 1.5}deg)`, textShadow: `${fs * 0.06}px ${fs * 0.06}px 0 #111`}}>
          {text}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 7×6 pixel heart
const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
const PixelHeart: React.FC<{px: number; color: string; empty?: boolean}> = ({px, color, empty}) => (
  <svg width={px * 7} height={px * 6} style={{display: 'block', shapeRendering: 'crispEdges'}}>
    {HEART.flatMap((row, y) => [...row].map((c, x) => (c === '1' ? <rect key={`${x}-${y}`} x={x * px} y={y * px} width={px} height={px} fill={empty ? '#3b3b46' : color} /> : null)))}
  </svg>
);

export const Hud: React.FC<PieceProps> = ({p, t, n, fps, W, H}) => {
  const L = life({...p, exit: p.exit ?? 'fade'}, t, n, fps, 0.2);
  const ts = step(t, 2), sec = ts / fps;
  const px = Math.round(num(p.size, 0.011) * W); // one game pixel
  const hearts = num(p.hearts, 3), lose = p.loseAt as number | undefined;
  const lost = lose != null && sec >= lose ? 1 : 0;
  const blinkLost = lose != null && sec >= lose && sec < lose + 0.6 && Math.floor(ts / 3) % 2 === 0;
  const score = num(p.score, 0), from = num(p.scoreFrom, 0);
  const shown = Math.round(from + (score - from) * prog(sec, num(p.scoreAt, 0.3), num(p.scoreAt, 0.3) + 1.2, ease.out));
  const y = num(p.y, 0.1) * H;
  const font = {fontFamily: artFonts.pixel, color: '#fff', textShadow: `${px * 0.5}px ${px * 0.5}px 0 #000`} as const;
  const bannerAt = p.bannerAt as number | undefined;
  const showBanner = p.banner && bannerAt != null && sec >= bannerAt && Math.floor((ts - bannerAt * fps) / 4) % 2 === 0 || (p.banner && bannerAt != null && sec >= bannerAt + 0.8);
  return (
    <AbsoluteFill style={{opacity: L.opacity, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: W * 0.06, right: W * 0.06, top: y, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        transform: `translateY(${(1 - ease.out(prog(ts, 0, 8))) * -px * 12}px)`}}>
        <div style={{display: 'flex', gap: px * 1.5}}>
          {Array.from({length: hearts}, (_, i) => {
            const isLost = i >= hearts - lost;
            return <div key={i} style={{opacity: isLost && blinkLost ? 0.2 : 1, filter: `drop-shadow(${px * 0.5}px ${px * 0.5}px 0 #000)`}}><PixelHeart px={px} color="#ff3b5c" empty={isLost} /></div>;
          })}
        </div>
        <div style={{...font, fontSize: px * 3.2}}>{(p.label as string) ?? 'SCORE'} {String(shown).padStart(num(p.digits, 6), '0')}</div>
      </div>
      {showBanner ? (
        <div style={{...font, position: 'absolute', left: 0, right: 0, top: num(p.bannerY, 0.3) * H, textAlign: 'center', fontSize: px * 6, color: (p.bannerColor as string) ?? '#ffd400',
          textShadow: `${px * 0.7}px ${px * 0.7}px 0 #000, ${-px * 0.35}px ${-px * 0.35}px 0 #000`}}>{String(p.banner)}</div>
      ) : null}
    </AbsoluteFill>
  );
};

export const Stamp: React.FC<PieceProps> = ({p, t, n, fps, W, H}) => {
  const seed = p.seed ?? `stamp${p.f}`;
  const L = life({...p, exit: p.exit ?? 'fade'}, t, n, fps, 0.15);
  const ts = step(t, 2);
  const down = prog(ts, 0, Math.round(0.16 * fps), ease.in);
  const text = String(p.text ?? 'DONE');
  const fs = num(p.size, 0.085) * W;
  const color = (p.color as string) ?? '#d62839';
  const id = seed.replace(/[^\w-]/g, '');
  return (
    <AbsoluteFill style={{opacity: L.opacity * Math.min(1, down * 4), pointerEvents: 'none'}}>
      <svg width={0} height={0} style={{position: 'absolute'}} aria-hidden>
        <filter id={`st-${id}`}>
          {/* ink drops out where the rubber didn't touch: a fixed noise per stamp (a stamp doesn't boil, it's printed) */}
          <feTurbulence type="fractalNoise" baseFrequency={0.06} numOctaves={3} seed={Math.floor(rnd(seed) * 90)} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.7 0 0 0 1.62" result="m" />
          <feComposite in="SourceGraphic" in2="m" operator="in" />
        </filter>
      </svg>
      <div style={{position: 'absolute', left: num(p.x, 0.5) * W, top: num(p.y, 0.3) * H, transform: `translate(-50%,-50%) rotate(${num(p.rot, -8 + sr(seed) * 4)}deg) scale(${1.35 - 0.35 * down})`,
        filter: `url(#st-${id})`, opacity: 0.94}}>
        <div style={{fontFamily: artFonts.heavy, fontSize: fs, lineHeight: 1, color, border: `${fs * 0.11}px solid ${color}`, borderRadius: fs * 0.12, padding: `${fs * 0.14}px ${fs * 0.3}px`,
          letterSpacing: '0.06em', whiteSpace: 'nowrap', boxShadow: `inset 0 0 0 ${fs * 0.04}px transparent`}}>
          {text}
        </div>
      </div>
    </AbsoluteFill>
  );
};
