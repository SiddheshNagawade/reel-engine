// The read-aloud script for a geometry video, always in sync with the code: every spoken line numbered with where it
// sits in the video, one section per question, and the YouTube chapters at the end. After his recording is fitted
// (geo-voice.mjs), lines missing from the recording are marked so he re-records only those.
//   node scripts/geo-transcript.mjs <lesson>   → projects/<lesson>/<lesson>-transcript.md (T7)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadLesson} from './lib/geo-cache.mjs';
import {mediaRoots} from './lib/paths.mjs';

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const NAMES = {elementary: 'Elementary', intermediate: 'Intermediate', pilot: 'Elementary pilot'};

export async function writeTranscript(lesson) {
  const {L} = await loadLesson(lesson);
  const recorded = L.voice.length > 0, voiced = new Set(L.voice.map((v) => Math.round(v.t * 1000)));
  const sec = (t) => L.guides.find((g) => t >= g.t0 - 1e-6 && t < g.t1 - 1e-6);
  const out = [`# ${NAMES[lesson] ?? lesson} geometry: all ${new Set(L.guides.map((g) => parseInt(g.q))).size} constructions: voice-over transcript`, '',
    'Read this aloud as is (Hinglish). Record in one go or question by question; pauses between lines are fine, and if',
    'you fumble, just say the whole line again: the last take is used.',
    'After you record, the animation is re-timed to your real voice (each numbered line = one line of the video).',
    'Not shown in the video: YouTube makes the subtitles itself.', '',
    `Length now: about ${fmt(L.t)}${recorded ? ' (timed to your recording)' : ''}`];
  const missing = [];
  let head = null;
  L.subs.forEach((s, i) => {
    const g = sec(s.t0);
    const h = g ? `## Q${g.q}: ${g.title}` : !L.guides.length || s.t0 < L.guides[0].t0 ? '## Intro' : '## Outro';
    if (h !== head) out.push('', h, '');
    head = h;
    const miss = recorded && !voiced.has(Math.round(s.t0 * 1000));
    if (miss) missing.push(i + 1);
    out.push(`${i + 1}. **${fmt(s.t0)}**  ${s.text}${miss ? '  ⚠ *not in the recording yet*' : ''}`);
  });
  out.push('', '## YouTube chapters (paste in the description)', '', '0:00 Intro', ...L.guides.map((g) => `${fmt(g.t0)} Q${g.q} ${g.title}`));
  if (missing.length) out.splice(8, 0, '', `**Still to record: lines ${missing.join(', ')}** (marked ⚠ below; record just those and run the fit again with both files).`);
  const dir = path.join(mediaRoots()[0], 'projects', lesson);
  fs.mkdirSync(dir, {recursive: true});
  const file = path.join(dir, `${lesson}-transcript.md`);
  fs.writeFileSync(file, out.join('\n') + '\n');
  return {file, lines: L.subs.length, length: L.t, missing};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lesson = process.argv[2];
  if (!lesson) throw new Error('usage: node scripts/geo-transcript.mjs <lesson>');
  const r = await writeTranscript(lesson);
  console.log(`${r.file}: ${r.lines} lines, ${fmt(r.length)}${r.missing.length ? `, not recorded: ${r.missing.join(', ')}` : ''}`);
}
