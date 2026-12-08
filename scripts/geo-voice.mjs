// Fit a geometry video to his recorded voice. One command after he records:
//   node scripts/geo-voice.mjs <lesson> <recording> [more recordings, in order…] [--retranscribe]
// 1. joins the recordings, cleans them (low rumble out, light denoise, YouTube loudness) → _work/geo-voice/<lesson>.wav
// 2. transcribes it (local Whisper, Hinglish) → _work/geo-voice/<lesson>.words.json (reused on a re-run)
// 3. finds every script line in it (scripts/lib/align-lines.mjs: last take wins, long pauses shortened)
// 4. writes src/geometry/voice.json → every line lasts as long as he says it, the drawing follows his words
// 5. rewrites the transcript (lines he skipped are marked ⚠, to record as pickups) and prints a check list
// Re-recording a few lines: run it again with the first recording AND the pickup file (pickups go last; for a line
// said in both, the later take wins).
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ffmpeg, measuredLoudnorm} from './lib/media.mjs';
import {alignLines} from './lib/align-lines.mjs';
import {loadLesson} from './lib/geo-cache.mjs';
import {workRoot} from './lib/paths.mjs';
import {writeTranscript} from './geo-transcript.mjs';

const args = process.argv.slice(2);
const [lesson, ...recs] = args.filter((a) => !a.startsWith('--'));
if (!lesson || !recs.length) throw new Error('usage: node scripts/geo-voice.mjs <lesson> <recording> [more…] [--retranscribe]');
for (const r of recs) if (!fs.existsSync(r)) throw new Error(`not found: ${r}`);
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const dir = path.join(workRoot(), 'geo-voice');
fs.mkdirSync(dir, {recursive: true});
const wav = path.join(dir, `${lesson}.wav`), wordsFile = path.join(dir, `${lesson}.words.json`), srcList = path.join(dir, `${lesson}.sources.txt`);
const sources = recs.map((r) => `${path.resolve(r)} ${fs.statSync(r).size}`).join('\n');

// 1. the cleaned voice (only redone when the recordings changed)
if (!fs.existsSync(wav) || !fs.existsSync(srcList) || fs.readFileSync(srcList, 'utf8') !== sources) {
  console.log(`1/4 cleaning ${recs.length} recording(s)…`);
  const raw = path.join(dir, `${lesson}.raw.wav`);
  await ffmpeg(['-y', ...recs.flatMap((r) => ['-i', r]), '-filter_complex', `${recs.map((_, i) => `[${i}:a]`).join('')}concat=n=${recs.length}:v=0:a=1[a]`,
    '-map', '[a]', '-ac', '1', '-ar', '48000', raw]);
  const PRE = 'highpass=f=80,afftdn=nf=-25';
  const chain = await measuredLoudnorm(raw, PRE, {I: -16, TP: -1.5, LRA: 11});
  await ffmpeg(['-y', '-i', raw, '-af', chain, '-ar', '48000', '-c:a', 'pcm_s16le', wav]);
  fs.rmSync(raw, {force: true});
  fs.rmSync(wordsFile, {force: true});
  fs.writeFileSync(srcList, sources);
}

// 2. his words with times
if (!fs.existsSync(wordsFile) || args.includes('--retranscribe')) {
  console.log('2/4 transcribing (local Whisper, a few minutes for a long video)…');
  const ffDir = path.dirname((await import('ffmpeg-static')).default); // Whisper needs ffmpeg on the PATH
  const r = spawnSync('.venv/bin/python', ['scripts/transcribe.py', wav, wordsFile, '--lang', 'hinglish'],
    {stdio: 'inherit', env: {...process.env, PATH: `${ffDir}:${process.env.PATH}`}});
  if (r.status !== 0) throw new Error('transcription failed');
}
const {words} = JSON.parse(fs.readFileSync(wordsFile, 'utf8'));

// 3. every script line in the recording
console.log('3/4 finding each line in the recording…');
const {L} = await loadLesson(lesson);
const lines = alignLines(L.subs.map((s) => s.text), words);

// 4. the video follows his voice
const vf = 'src/geometry/voice.json';
const all = JSON.parse(fs.readFileSync(vf, 'utf8'));
all[lesson] = {src: `geo-stage/voice/${lesson}.wav`, lines: lines.map(({text, from, to, parts, miss}) => ({text, from, to, ...(parts ? {parts} : {}), ...(miss ? {miss} : {})}))};
fs.writeFileSync(vf, JSON.stringify(all, null, 1) + '\n');
const link = 'public/geo-stage/voice';
if (!fs.existsSync(link)) fs.symlinkSync(dir, link); // the voice stays on the drive; the video reads it through this link

console.log('4/4 transcript…');
const t = await writeTranscript(lesson);
const weak = lines.map((l, i) => ({...l, n: i + 1})).filter((l) => !l.miss && l.score < 0.7);
const paused = lines.map((l, i) => ({...l, n: i + 1})).filter((l) => l.parts);
const report = [
  `# ${lesson}: fitted to the recording (${new Date().toISOString().slice(0, 10)})`, '',
  `- ${lines.length - t.missing.length}/${lines.length} lines found in the recording; the video is now ${fmt(t.length)}.`,
  t.missing.length ? `- NOT found (silent, estimated length; record as pickups): lines ${t.missing.join(', ')}` : '- Every line was found.',
  weak.length ? `- Check these (said quite differently from the script, may be cut wrong):\n${weak.map((l) => `  - line ${l.n} (${Math.round(l.score * 100)} %): ${l.text}`).join('\n')}` : '',
  paused.length ? `- Long pauses shortened inside lines ${paused.map((l) => l.n).join(', ')}.` : '',
].filter(Boolean).join('\n');
fs.writeFileSync(path.join(dir, `${lesson}-fit.md`), report + '\n');
console.log('\n' + report + `\n\nTranscript: ${t.file}\nWatch it: npm run preview (the live view plays the new timing at once).`);
