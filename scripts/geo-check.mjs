// Layout check for a geometry video, done by numbers instead of by eye (rules.md: "checking is done by scripts").
// For every question it looks at the moments that matter and lists what a viewer would see as a mistake:
//   - the finished drawing (just before the steps sheet): anything cut off at the frame edge or under the corner
//     "Q7" label; two labels on top of each other; a line running through a label
//   - while a step pop-up shows: drawing hidden under the pop-up text
//   - the steps sheet: lines of the drawing running through it, or the sheet leaving the frame
// Most of these are fixed by the engine itself now (engine.ts "CAMERA FIT" widens a shot until nothing sticks out;
// labels get a paper-white rim so a line running into one stops short of it). What's left is either a real problem
// ("to fix": the export refuses to run, scripts/geo-render.mjs) or a line touching a label ("to look at").
//   node scripts/geo-check.mjs <lesson> [--q 7] [--json]
import {fileURLToPath} from 'node:url';
import {loadLesson} from './lib/geo-cache.mjs';

const W = 1920, H = 1080, SAFE = 24;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** only a line through a label is "look at"; everything else hides or cuts part of the drawing */
export const mustFix = (x) => !x.kind.includes('line through label');

/** every layout problem of a lesson, per question: [{q, title, t0, issues: [{t, kind, what}]}] */
export async function checkLesson(lesson, onlyQ = null) {
const {L} = await loadLesson(lesson);

const camAt = (t) => L.cam.valueAt(t);
const zOf = (c) => Math.max(0.62, Math.min(1.25, Math.pow(2 / c.zoom, 0.7))); // marks scale (GeoVideo Z)
function toScreen(c, p) {
  const r = (c.rot * Math.PI) / 180, dx = p.x - c.x, dy = p.y - c.y;
  return {x: W / 2 + c.zoom * (dx * Math.cos(r) - dy * Math.sin(r)), y: H / 2 + c.zoom * (dx * Math.sin(r) + dy * Math.cos(r))};
}
const box = (pts) => ({x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y))});
const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const shrink = (b, k) => { const dx = (b.x1 - b.x0) * k, dy = (b.y1 - b.y0) * k; return {x0: b.x0 + dx, y0: b.y0 + dy, x1: b.x1 - dx, y1: b.y1 - dy}; };
const arcPts = (s, n = 32) => Array.from({length: n + 1}, (_, i) => {
  const a = ((s.a0 + ((s.a1 - s.a0) * i) / n) * Math.PI) / 180;
  return {x: s.c.x + s.r * Math.cos(a), y: s.c.y + s.r * Math.sin(a)};
});
const labelAt = (s) => s.at ?? {x: s.p.x + s.dx * 0.85, y: s.p.y + s.dy * 0.85};
/** world box of a label at camera c */
function labelBox(s, c) {
  const fs = (s.size ?? 31) * zOf(c), w = fs * 0.62 * s.text.length + 10, p = labelAt(s);
  return {x0: p.x - w / 2, x1: p.x + w / 2, y0: p.y - fs * 0.5, y1: p.y + fs * 0.5};
}
/** does a polyline cross a box? (sampled) */
function lineThrough(pts, b) {
  for (let i = 0; i + 1 < pts.length; i++) {
    for (let k = 0; k <= 12; k++) {
      const x = pts[i].x + ((pts[i + 1].x - pts[i].x) * k) / 12, y = pts[i].y + ((pts[i + 1].y - pts[i].y) * k) / 12;
      if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true;
    }
  }
  return false;
}
const ptsOf = (s) => (s.k === 'seg' ? [s.a, s.b] : s.k === 'arc' ? arcPts(s) : s.k === 'dot' ? [s.p] : null);
const nameOf = (s) => (s.k === 'label' ? `label "${s.text}"` : s.k === 'seg' ? `line (${Math.round(s.a.x)},${Math.round(s.a.y)})→(${Math.round(s.b.x)},${Math.round(s.b.y)})` : s.k === 'arc' ? `arc around (${Math.round(s.c.x)},${Math.round(s.c.y)}) r ${Math.round(s.r)}` : `point (${Math.round(s.p.x)},${Math.round(s.p.y)})`);
const fadedAt = (s, t) => L.fades.some((f) => t >= f.t1 && s.t0 < f.t0 && !((s.k === 'seg' || s.k === 'arc') && s.style === 'final') && (() => {
  const p = s.k === 'seg' ? {x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2} : s.k === 'arc' ? arcPts(s, 2)[1] : s.p;
  return p.x >= f.x0 && p.x <= f.x1 && p.y >= f.y0 && p.y <= f.y1;
})());

const report = [];
L.guides.forEach((g, gi) => {
  if (onlyQ && String(g.q) !== onlyQ) return;
  const issues = [];
  const add = (t, kind, what) => issues.push({t: Math.round(t * 10) / 10, kind, what});
  const sheet = L.sheets.find((s) => s.t0 >= g.t0 && s.t0 < g.t1);
  const mine = L.shapes.filter((s) => s.t0 >= g.t0 && s.t0 < (sheet?.t0 ?? g.t1) && ['seg', 'arc', 'dot', 'label'].includes(s.k) && !(s.t1 && s.t1 < s.t0));
  const QLABEL = {x0: 60, y0: 18, x1: 60 + 60 + String(g.q).length * 28, y1: 92};

  // 1. the finished drawing (just before the sheet slides in)
  const tEnd = (sheet ? sheet.t0 - 1.0 : g.t1 - 0.2);
  const c = camAt(tEnd);
  const vis = mine.filter((s) => s.t0 <= tEnd);
  for (const s of vis) {
    const b = s.k === 'label' ? labelBox(s, c) : box(ptsOf(s));
    const sb = box([toScreen(c, {x: b.x0, y: b.y0}), toScreen(c, {x: b.x1, y: b.y1}), toScreen(c, {x: b.x0, y: b.y1}), toScreen(c, {x: b.x1, y: b.y0})]);
    const out = Math.max(SAFE - sb.x0, sb.x1 - (W - SAFE), SAFE - sb.y0, sb.y1 - (H - SAFE));
    if (out > 2) add(tEnd, 'cut off', `${nameOf(s)} runs ${Math.round(out)} px past the frame edge`);
    else if (hit(sb, QLABEL)) add(tEnd, 'under Q label', nameOf(s));
  }
  const labels = vis.filter((s) => s.k === 'label');
  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) {
      if (hit(shrink(labelBox(labels[i], c), 0.12), shrink(labelBox(labels[j], c), 0.12))) add(tEnd, 'labels overlap', `"${labels[i].text}" and "${labels[j].text}"`);
    }
    const lb = shrink(labelBox(labels[i], c), 0.18);
    for (const s of vis) {
      if ((s.k === 'seg' || s.k === 'arc') && lineThrough(ptsOf(s), lb)) {
        add(tEnd, fadedAt(s, tEnd) || s.style === 'build' ? 'light line through label' : 'line through label', `"${labels[i].text}" crossed by ${nameOf(s)}`);
      }
    }
  }

  // 2. step pop-ups: what's already drawn must not hide under the pop-up text
  for (const cur of g.cur) {
    if (cur.i >= g.steps.length) continue;
    const t = cur.t + 1.2, cc = camAt(t);
    const w = Math.min(900, g.steps[cur.i].length * 20.5 + 10);
    const TOAST = {x0: 74, y0: 98, x1: 84 + w, y1: 104 + 21 + 8 + 38 * 1.25 * Math.ceil((g.steps[cur.i].length * 20.5) / 900)};
    for (const s of mine.filter((x) => x.t0 <= t && x.k !== 'dot')) {
      const pts = s.k === 'label' ? (() => { const b = labelBox(s, cc); return [{x: b.x0, y: b.y0}, {x: b.x1, y: b.y1}]; })() : ptsOf(s);
      const sp = pts.map((p) => toScreen(cc, p));
      if (s.k === 'label' ? hit(box(sp), TOAST) : lineThrough(sp, shrink(TOAST, 0.02))) add(t, 'under step pop-up', `${nameOf(s)} (step ${cur.i + 1})`);
    }
  }

  // 3. the steps sheet: clear of the drawing and inside the frame
  if (sheet) {
    const t = sheet.t1 - 0.3, cc = camAt(t);
    const h = 30 * 1.2 + 10 + sheet.lines.length * 27 * 1.45 + (sheet.result ? 27 * 1.45 + 14 : 0);
    const sb = {x0: sheet.x, y0: sheet.y, x1: sheet.x + 820, y1: sheet.y + h};
    const sbs = box([toScreen(cc, {x: sb.x0, y: sb.y0}), toScreen(cc, {x: sb.x1, y: sb.y1})]);
    const out = Math.max(SAFE - sbs.x0, sbs.x1 - (W - SAFE), SAFE - sbs.y0, sbs.y1 - (H - SAFE));
    if (out > 2) add(t, 'sheet cut off', `the steps sheet runs ${Math.round(out)} px past the frame edge`);
    for (const s of mine) {
      if (s.k === 'dot') continue;
      if (s.k === 'label' ? hit(labelBox(s, cc), sb) : lineThrough(ptsOf(s), sb)) add(t, 'drawing under sheet', nameOf(s));
    }
    const fig = vis.filter((s) => s.k !== 'label').flatMap(ptsOf);
    if (fig.length) {
      const fb = box(fig.map((p) => toScreen(cc, p)));
      const fout = Math.max(SAFE - fb.x0, fb.x1 - (W - SAFE), SAFE - fb.y0, fb.y1 - (H - SAFE));
      if (fout > 2) add(t, 'figure cut off beside sheet', `the drawing runs ${Math.round(fout)} px past the frame edge while the steps show`);
    }
  }
  // one line per problem (the same problem at several moments counts once)
  const seen = new Set();
  const uniq = issues.filter((x) => !seen.has(x.kind + x.what) && seen.add(x.kind + x.what));
  report.push({q: g.q, title: g.title, t0: g.t0, issues: uniq});
});
return report;
}

/** the report as text lines */
export function describe(report, lesson) {
  const out = [];
  for (const r of report) {
    if (!r.issues.length) continue;
    out.push(`\nQ${r.q} ${r.title} (${fmt(r.t0)})`);
    for (const x of r.issues) out.push(`  ${fmt(x.t).padStart(5)}  ${(mustFix(x) ? x.kind : x.kind + ' (look)').padEnd(33)} ${x.what}`);
  }
  const all = report.flatMap((r) => r.issues), fix = all.filter(mustFix).length;
  out.push(`\n${lesson}: ${fix} to fix, ${all.length - fix} to look at (a line touching a label; the label's paper rim keeps it readable)`);
  return out.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const lesson = args[0];
  if (!lesson) throw new Error('usage: node scripts/geo-check.mjs <lesson> [--q N] [--json]');
  const report = await checkLesson(lesson, args.includes('--q') ? args[args.indexOf('--q') + 1] : null);
  console.log(args.includes('--json') ? JSON.stringify(report, null, 1) : describe(report, lesson));
  if (report.some((r) => r.issues.some(mustFix))) process.exitCode = 1;
}
