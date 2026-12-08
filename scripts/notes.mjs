// The notes he leaves on the preview page ("+ Note here"), one list per video: _work/<lesson>/notes.json on the drive.
//   node scripts/notes.mjs <lesson>              open notes (part, time inside it, what to change)
//   node scripts/notes.mjs <lesson> --all        also the ones marked done
//   node scripts/notes.mjs <lesson> done <id>…   mark notes done after fixing them (he sees them struck through)
import fs from 'node:fs';
import path from 'node:path';
import {workRoot} from './lib/paths.mjs';

const [lesson, cmd, ...ids] = process.argv.slice(2);
if (!lesson) throw new Error('usage: node scripts/notes.mjs <lesson> [--all | done <id>…]');
const file = path.join(workRoot(), lesson, 'notes.json');
const notes = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
if (cmd === 'done') {
  for (const n of notes) if (ids.includes(n.id)) n.done = true;
  fs.writeFileSync(file, JSON.stringify(notes, null, 2));
}
const list = notes.filter((n) => cmd === '--all' || !n.done).sort((a, b) => a.part.localeCompare(b.part) || a.at - b.at);
if (!list.length) console.log(`no ${cmd === '--all' ? '' : 'open '}notes for ${lesson}`);
for (const n of list) console.log(`${n.id}  ${n.part.padEnd(6)} ${fmt(n.at).padStart(5)}  ${n.done ? '[done] ' : ''}${n.text}`);
