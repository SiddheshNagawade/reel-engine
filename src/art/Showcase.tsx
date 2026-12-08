// Live showcase in Remotion Studio (folder "Art"): every hand-drawn piece, the doodle character and every world on
// his real footage, so he can look at them on his phone before choosing anything for a video.
// Footage: public/art-stage → T7 Library/art/samples (talk.mp4, selfie.mp4).
import React from 'react';
import {AbsoluteFill, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import type {ArtPiece, ArtSpec} from './types';
import {ArtWorld} from './worlds';
import {ArtPieces} from './index';
import {Paper} from './core';

const sec = (s: number) => Math.round(s * 30);
const P = (use: string, at: number, dur: number, rest: Partial<ArtPiece> = {}): ArtPiece => ({use, f: sec(at), frames: sec(dur), ...rest});

export const HAND_DEMO: ArtPiece[] = [
  P('words', 0.2, 2.6, {text: 'day 1 of making a game', x: 0.5, y: 0.13, size: 0.085, color: '#fff', outline: '#111'}),
  P('circle', 0.8, 2.2, {box: [0.3, 0.2, 0.4, 0.22], color: '#ff3b3b'}),
  P('arrow', 3.0, 2.4, {from: [0.18, 0.08], to: [0.36, 0.22], text: 'me', color: '#fff', bend: -0.3}),
  P('exclaim', 3.2, 1.6, {x: 0.78, y: 0.2, size: 0.12, color: '#ffd400', tool: 'marker'}),
  P('burst', 3.3, 1.5, {x: 0.5, y: 0.3, size: 0.2, color: '#fff'}),
  P('note', 5.6, 3.0, {x: 0.7, y: 0.17, text: 'fix the jump bug!!', fill: '#ffe873'}),
  P('bubble', 5.9, 2.8, {box: [0.06, 0.07, 0.44, 0.13], tip: [0.36, 0.26], text: 'it works?!'}),
  P('icon', 8.8, 2.6, {icon: 'gamepad-2', x: 0.27, y: 0.16, size: 0.3, fill: '#4cc9f0'}),
  P('icon', 9.1, 2.4, {icon: 'bug', x: 0.75, y: 0.15, size: 0.2, fill: '#7bd389'}),
  P('highlight', 9.4, 2.0, {box: [0.12, 0.74, 0.76, 0.045]}),
  P('underline', 9.6, 1.9, {box: [0.15, 0.8, 0.7, 0], color: '#ff3b3b', double: true}),
  P('star', 9.9, 1.6, {x: 0.86, y: 0.36, size: 0.05, color: '#ffd400'}),
  P('sparkle', 10.0, 1.6, {x: 0.12, y: 0.4, size: 0.05, color: '#fff'}),
  P('question', 0.4, 1.8, {x: 0.86, y: 0.42, size: 0.1, color: '#fff', tool: 'pencil'}),
];

export const Footage: React.FC<{src?: string; children?: React.ReactNode}> = ({src = 'art-stage/talk.mp4'}) => (
  <OffthreadVideo src={staticFile(src)} muted style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
);

export const HandShowcase: React.FC = () => {
  useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Footage />
      <ArtPieces pieces={HAND_DEMO} />
    </AbsoluteFill>
  );
};

// the doodle animals going through their acts on a sheet of paper, then on his footage
const ACT_CHAIN = [
  {act: 'walk', at: 0, to: 0.38}, {act: 'wave', at: 1.6}, {act: 'point', at: 3.2, target: [0.3, 0.2]}, {act: 'think', at: 4.8},
  {act: 'shock', at: 6.6}, {act: 'celebrate', at: 8.2}, {act: 'facepalm', at: 10}, {act: 'laugh', at: 11.6}, {act: 'type', at: 13.2},
  {act: 'sad', at: 14.8}, {act: 'love', at: 16.4}, {act: 'sign', at: 18, text: 'wishlist now!'}];
export const BUDDY_DEMO: ArtPiece[] = [
  P('buddy', 0, 21, {species: 'cat', x: 0.3, y: 0.62, size: 0.34, edge: false, acts: ACT_CHAIN}),
  P('words', 0.3, 20.5, {text: 'billi: the doodle cat', x: 0.5, y: 0.09, size: 0.07}),
];
export const BuddyShowcase: React.FC = () => (
  <AbsoluteFill>
    <Paper color="#f4efe4" id="bshow" />
    <ArtPieces pieces={BUDDY_DEMO} />
  </AbsoluteFill>
);
// the three animals side by side, same acts, to choose one
export const CAST: ArtPiece[] = [
  P('buddy', 0, 21, {species: 'cat', x: 0.25, y: 0.36, size: 0.27, edge: false, acts: ACT_CHAIN.slice(1).map((a) => ({...a, at: a.at - 1.6}))}),
  P('buddy', 0, 21, {species: 'pigeon', x: 0.72, y: 0.36, size: 0.27, edge: false, acts: [{act: 'walk', at: 0, to: -0.1}, ...ACT_CHAIN.slice(1).map((a) => ({...a, at: a.at - 1.6}))]}),
  P('buddy', 0, 21, {species: 'frog', x: 0.5, y: 0.8, size: 0.3, edge: false, acts: ACT_CHAIN.slice(1).map((a) => ({...a, at: a.at - 1.6}))}),
  P('words', 0.3, 20.5, {text: 'billi · kabootar · mendhak', x: 0.5, y: 0.06, size: 0.065}),
];
export const CastShowcase: React.FC = () => (
  <AbsoluteFill>
    <Paper color="#f4efe4" id="cast" />
    <ArtPieces pieces={CAST} />
  </AbsoluteFill>
);
export const BUDDY_ON_FOOTAGE: ArtPiece[] = [
  P('buddy', 0.2, 5.6, {species: 'frog', x: 0.8, y: 0.97, size: 0.26, accessory: 'cap', acts: [{act: 'peek', at: 0}]}),
  P('buddy', 0.4, 5.4, {species: 'pigeon', x: 0.17, y: 0.47, size: 0.2, saysW: 0.36, saysSide: 'left', acts: [{act: 'point', at: 0, target: [0.5, 0.3]}, {act: 'shock', at: 2.4}], says: 'he made a game?!', saysAt: 0.6}),
];
export const BuddyFootage: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Footage />
    <ArtPieces pieces={BUDDY_ON_FOOTAGE} />
  </AbsoluteFill>
);

// the five worlds on his footage, one after another (each morphs or wipes in, holds, then leaves)
const sec2 = (s: number) => Math.round(s * 30);
export const WORLD_DEMO: ArtSpec = {ranges: [
  {style: 'sketch', f: sec2(0.5), frames: sec2(3.2), enter: 'morph', exit: 'morph'},
  {style: 'comic', f: sec2(4), frames: sec2(3.2), enter: 'wipe', exit: 'cut'},
  {style: 'pixel', f: sec2(7.4), frames: sec2(3), enter: 'morph', exit: 'cut'},
  {style: 'riso', f: sec2(10.6), frames: sec2(3), enter: 'cut', exit: 'morph'},
  {style: 'scrapbook', f: sec2(14), frames: sec2(4), enter: 'morph', exit: 'morph'},
]};
export const WorldShowcase: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <ArtWorld spec={WORLD_DEMO}><Footage /></ArtWorld>
  </AbsoluteFill>
);

// a devlog moment with world props: a bug (comic burst), the game world takes over (pixel + HUD: a heart is lost,
// the score counts, LEVEL UP), then the fix is taped into the diary (scrapbook + stamp)
export const GAMEDEV_DEMO: ArtSpec = {
  ranges: [
    {style: 'pixel', f: sec2(3), frames: sec2(4.2), enter: 'morph', exit: 'cut'},
    {style: 'scrapbook', f: sec2(7.6), frames: sec2(3.4), enter: 'morph', exit: 'morph'},
  ],
  pieces: [
    P('pow', 0.5, 1.8, {text: 'BUG!', x: 0.72, y: 0.2, size: 0.2}),
    P('buddy', 0.3, 2.6, {species: 'frog', x: 0.82, y: 0.97, size: 0.22, acts: [{act: 'peek', at: 0}, {act: 'shock', at: 0.4}]}),
    P('hud', 3.3, 3.8, {hearts: 3, loseAt: 0.9, score: 1200, scoreAt: 1.4, banner: 'LEVEL UP!', bannerAt: 2.4}),
    P('stamp', 8.4, 2.6, {text: 'FIXED · DAY 12', x: 0.5, y: 0.78, size: 0.07}),
  ],
};
export const GamedevShowcase: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <ArtWorld spec={GAMEDEV_DEMO}><Footage /></ArtWorld>
    <ArtPieces pieces={GAMEDEV_DEMO.pieces} />
  </AbsoluteFill>
);
