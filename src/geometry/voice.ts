// HIS RECORDED VOICE, per lesson (written by: node scripts/geo-voice.mjs <lesson> <recording…>; until then every line
// uses an estimated length and the video is silent apart from effects).
// Each entry = one spoken L.say() line: its text and where he says it in `src` (seconds). Lines are matched by TEXT, so
// adding or removing a line later keeps the rest of the recording in place; a line whose wording changed (or that he
// skipped) falls back to the estimated length (geo-voice lists those). When present, each line lasts exactly as long
// as he speaks it, the animation inside it starts with his words, and his voice plays there.
import data from './voice.json';

// miss: not found in the recording; parts: the pieces played when a long pause inside the line was cut out
export type VoiceLine = {text: string; from: number; to: number; parts?: [number, number][]; miss?: boolean};
export type VoiceLines = {src: string; lines: VoiceLine[]};
export const VOICE = data as Record<string, VoiceLines | undefined>;
