import type {Tool} from './ink';

// Art layer for a video (edit.art): worlds (ranges where the whole picture becomes a drawing / collage / comic…),
// pieces (hand-drawn doodles, notes, bubbles, a doodle character, world props) and the world's own cuts.
// Positions are fractions of the frame (0–1); sizes are fractions of the frame WIDTH; times in output frames.
export type ArtId = 'sketch' | 'scrapbook' | 'comic' | 'pixel' | 'riso';
export type Box = [number, number, number, number];

export type ArtPiece = {
  use: string; // a piece name: hand kit (arrow, circle, note…), 'buddy' (doodle character) or a world prop (sfx, hud…)
  f: number;
  frames: number;
  x?: number;
  y?: number;
  size?: number;
  box?: Box;
  from?: [number, number];
  to?: [number, number];
  tip?: [number, number];
  text?: string;
  tool?: Tool;
  color?: string;
  fill?: string;
  font?: string;
  draw?: number; // frames to draw on
  exit?: 'erase' | 'pop' | 'fade' | 'none' | 'drop';
  seed?: string;
  rot?: number;
  style?: ArtId; // which world a world prop belongs to (default: the world active at f)
  palette?: string;
  [k: string]: unknown;
};

export type ArtRange = {
  style: ArtId;
  f: number;
  frames: number;
  palette?: string;
  enter?: 'morph' | 'wipe' | 'cut';
  exit?: 'morph' | 'wipe' | 'cut';
  morph?: number; // frames the morph takes (default ~0.6 s)
  params?: Record<string, unknown>;
};

export type ArtSpec = {
  ranges?: ArtRange[];
  pieces?: ArtPiece[];
  cuts?: {f: number; style?: ArtId}[]; // the world's own transition at a real cut (only where the picture changes)
  captions?: boolean; // false = keep the normal caption style inside worlds
  palettes?: Record<string, Palette>; // named palettes a range can pick (range.palette)
};

export type Palette = Record<string, string>;

export type PieceProps = {
  p: ArtPiece;
  t: number; // frames since the piece started
  n: number; // piece length in frames
  frame: number; // absolute frame (boil, noise)
  fps: number;
  W: number;
  H: number;
  s: number; // W / 1080: keeps nibs and sizes the same in 9:16 and 16:9
  pal?: Palette;
};
