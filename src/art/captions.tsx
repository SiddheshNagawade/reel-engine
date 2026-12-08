// Caption skins for the art worlds: while the picture is a pencil sketch, a comic, a pixel game, a riso print or a
// scrapbook, the captions are lettered in that world too (hand-lettering with a boiling pencil underline, a comic
// narration box, an RPG dialog box that types out, two-ink misregistered type, ransom-note scraps).
// Same word timing and the same caption size as the normal style (style.captions.size); only the lettering changes.
// 'hand' = the sketch lettering on normal footage (theme.captionStyle 'hand').
import React from 'react';
import {spring} from 'remotion';
import type {CapWord} from '../types';
import type {ArtId} from './types';
import {artFonts} from './fonts';
import {rnd} from './core';
import {style} from '../style';

export type CapSkin = ArtId | 'hand';
type P = {words: CapWord[]; current: number; frame: number; fps: number; skin: CapSkin; accent?: string};

const pop = (frame: number, f0: number, fps: number) => spring({frame: frame - f0, fps, config: {damping: 11, stiffness: 300, mass: 0.5}});

// a pencil underline that is redrawn every 3 frames (never the same line twice)
const PencilLine: React.FC<{frame: number; seed: string; color: string; w: number}> = ({frame, seed, color, w}) => {
  const k = Math.floor(frame / 3) % 3;
  const j = (n: string) => (rnd(`${seed}${n}${k}`) - 0.5) * 3;
  return (
    <svg viewBox="0 0 100 12" preserveAspectRatio="none" style={{position: 'absolute', left: '-4%', bottom: '-0.08em', width: '108%', height: '0.32em', overflow: 'visible'}}>
      <path d={`M${1 + j('a')},${6 + j('b')} Q${50 + j('c') * 4},${3 + j('d')} ${99 + j('e')},${5 + j('f')}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={0.92} />
    </svg>
  );
};

export const ArtCaps: React.FC<P> = ({words, current, frame, fps, skin, accent}) => {
  const S = style.captions.size;
  const up = (t: string) => (style.captions.uppercase ? t.toUpperCase() : t);

  if (skin === 'sketch' || skin === 'hand') {
    const ink = '#2b2a2e', paper = '#f6f2e9', red = accent ?? '#e63946';
    return (
      <>
        {words.map((w, i) => {
          const p = pop(frame, w.f0, fps), on = i === current, said = frame >= w.f0;
          return (
            <span key={i} style={{position: 'relative', display: 'inline-block', fontFamily: artFonts.print, fontSize: S * (w.emph ? 1.22 : 1.05), lineHeight: 1.12,
              margin: `0 ${S * 0.18}px`, color: w.emph && said ? red : ink, WebkitTextStroke: `${style.captions.strokeWidth * 1.1}px ${paper}`, paintOrder: 'stroke fill',
              transform: `rotate(${(rnd(`cap${w.f0}`) - 0.5) * 4}deg) scale(${on ? 1 + 0.07 * p : 1})`}}>
              {up(w.w)}
              {on && <PencilLine frame={frame} seed={`u${w.f0}`} color={red} w={S * 0.09} />}
            </span>
          );
        })}
      </>
    );
  }

  if (skin === 'comic') {
    // one narration box per phrase: yellow, fat black border, a hard shadow, tilted like it was pasted on
    return (
      <span style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', background: '#ffe14d', border: `${S * 0.07}px solid #111`, boxShadow: `${S * 0.11}px ${S * 0.11}px 0 #111`,
        padding: `${S * 0.12}px ${S * 0.22}px ${S * 0.06}px`, transform: `rotate(${(rnd(`box${words[0]?.f0}`) - 0.5) * 3}deg)`}}>
        {words.map((w, i) => {
          const p = pop(frame, w.f0, fps), on = i === current;
          return (
            <span key={i} style={{display: 'inline-block', fontFamily: artFonts.comic, fontSize: S * (w.emph ? 1.22 : 1.05), lineHeight: 1.05, margin: `0 ${S * 0.12}px`,
              color: (w.emph && frame >= w.f0) || on ? (accent ?? '#e63946') : '#111', letterSpacing: '0.02em', transform: `scale(${on ? 1 + 0.1 * p : 1})`}}>
              {w.w.toUpperCase()}
            </span>
          );
        })}
      </span>
    );
  }

  if (skin === 'pixel') {
    // RPG dialog box: letters type out as he says each word; the pixel font is wide, so its em is smaller to keep
    // the same visual caption width
    const px = Math.round(S * 0.6);
    return (
      <span style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', background: '#101018', border: `${Math.round(S * 0.08)}px solid #fff`,
        outline: `${Math.round(S * 0.08)}px solid #101018`, padding: `${S * 0.26}px ${S * 0.26}px`, imageRendering: 'pixelated'}}>
        {words.map((w, i) => {
          const shown = frame < w.f0 ? 0 : Math.min(w.w.length, 1 + Math.floor((frame - w.f0) / 1.3));
          const on = i === current;
          return (
            <span key={i} style={{fontFamily: artFonts.pixel, fontSize: px, lineHeight: 1.5, margin: `0 ${px * 0.35}px`, color: w.emph ? '#ff5d73' : on ? '#ffd400' : '#fff',
              textShadow: `${px * 0.09}px ${px * 0.09}px 0 #000`}}>
              {up(w.w).slice(0, shown)}<span style={{visibility: 'hidden'}}>{up(w.w).slice(shown)}</span>
            </span>
          );
        })}
      </span>
    );
  }

  if (skin === 'riso') {
    // two inks printed slightly out of register: blue letters, a pink copy knocked off by a few px (and the other
    // way round on the word he is saying)
    return (
      <>
        {words.map((w, i) => {
          const p = pop(frame, w.f0, fps), on = i === current || (w.emph && frame >= w.f0);
          const [a, b] = on ? ['#ff48b0', '#0078bf'] : ['#0078bf', '#ff48b0'];
          const m = S * 0.06;
          return (
            <span key={i} style={{display: 'inline-block', fontFamily: artFonts.grotesk, fontWeight: 800, fontSize: S * (w.emph ? 1.18 : 1), lineHeight: 1.08,
              margin: `0 ${S * 0.16}px`, color: a, textShadow: `${m}px ${m * 0.7}px 0 ${b}`, letterSpacing: '-0.02em', transform: `scale(${i === current ? 1 + 0.08 * p : 1})`}}>
              {up(w.w)}
            </span>
          );
        })}
      </>
    );
  }

  // scrapbook: ransom note, every word cut from a different magazine and stuck down crooked
  const SCRAPS = ['#fbf8f1', '#f2e6b8', '#e9e4d8', '#ffd6e0', '#d8ecf3'];
  const FONTS = [artFonts.heavy, artFonts.grotesk, artFonts.mono, artFonts.print];
  return (
    <>
      {words.map((w, i) => {
        const r = rnd(`rn${w.f0}${w.w}`), p = pop(frame, w.f0, fps), on = i === current;
        return (
          <span key={i} style={{display: 'inline-block', fontFamily: FONTS[Math.floor(r * FONTS.length)], fontWeight: 800, fontSize: S * (w.emph ? 1.12 : 0.94), lineHeight: 1.04,
            margin: `${S * 0.08}px ${S * 0.1}px`, padding: `${S * 0.06}px ${S * 0.16}px`, color: '#151515', background: on ? '#ffe14d' : SCRAPS[Math.floor(rnd(`bg${w.f0}`) * SCRAPS.length)],
            boxShadow: `0 ${S * 0.05}px ${S * 0.12}px rgba(0,0,0,0.35)`, clipPath: `polygon(${r * 4}% 0, 100% ${rnd(`c${w.f0}`) * 8}%, ${100 - r * 5}% 100%, 0 ${92 + r * 8}%)`,
            transform: `rotate(${(r - 0.5) * 8}deg) scale(${on ? 1 + 0.08 * p : 1})`}}>
            {up(w.w)}
          </span>
        );
      })}
    </>
  );
};
