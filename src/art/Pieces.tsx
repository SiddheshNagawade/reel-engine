// Renders edit.art.pieces: every piece is looked up by name (hand kit, doodle character, world props) and drawn
// only while it is on. Pieces of a world use that world's palette.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ArtPiece, PieceProps} from './types';
import {HAND} from './hand';

type Registry = Record<string, React.FC<PieceProps>>;
const extra: Registry = {};
// worlds and the character register their pieces here (keeps this file free of import cycles)
export const registerPieces = (r: Registry) => Object.assign(extra, r);
export const pieceFor = (use: string): React.FC<PieceProps> | undefined => extra[use] ?? HAND[use];

export const ArtPieces: React.FC<{pieces?: ArtPiece[]; palFor?: (p: ArtPiece) => Record<string, string> | undefined; filter?: (p: ArtPiece) => boolean}> = ({pieces, palFor, filter}) => {
  const frame = useCurrentFrame();
  const {fps, width: W, height: H} = useVideoConfig();
  if (!pieces?.length) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {pieces.map((p, i) => {
        if (frame < p.f || frame >= p.f + p.frames) return null;
        if (filter && !filter(p)) return null;
        const C = pieceFor(p.use);
        if (!C) return null;
        return <C key={`${p.use}${i}`} p={p} t={frame - p.f} n={p.frames} frame={frame} fps={fps} W={W} H={H} s={W / 1080} pal={palFor?.(p)} />;
      })}
    </AbsoluteFill>
  );
};
