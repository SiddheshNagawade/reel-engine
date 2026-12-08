// The preview page, like a video editor: http://localhost:4500 (and the Network address on the phone, same Wi-Fi).
// - Rendered parts (green on the bar) play smoothly from a light 720p copy; parts not rendered yet play LIVE in the
//   browser (Remotion Player, same code as the render), so every edit is visible at once without rendering.
// - Edit the code → the live view reloads at the same spot; only the questions that changed turn grey.
// - "+ Note here" saves what he wants changed at that moment in _work/<lesson>/notes.json on the drive
//   (read them with: node scripts/notes.mjs <lesson>).
// - Rendering is PAUSED at start: the page's "Start rendering" fills the bar, "Pause" stops at once; --render starts it.
//   The export (node scripts/geo-render.mjs <lesson>) joins the rendered questions, so nothing renders twice.
// Light by design: the page is one small HTML file; the live-view code (~1 MB, gzipped) loads only when needed.
//   npm run preview                         (both geometry videos)
//   npm run preview -- intermediate --render --port 4500 --studio http://localhost:3001
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {plan, refresh, fill, cacheDir, makeLight} from './lib/geo-cache.mjs';
import {workRoot} from './lib/paths.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const flags = new Set(['--port', '--studio']);
const lessons = args.filter((a, i) => !a.startsWith('--') && !flags.has(args[i - 1]));
if (!lessons.length) lessons.push('elementary', 'intermediate');
const PORT = Number(opt('--port', 4500)), STUDIO = opt('--studio', 'http://localhost:3001');
let RENDER = args.includes('--render');

const plans = {};
let dirty = true, viewing = lessons[0];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function replan() {
  dirty = false;
  for (const l of lessons) {
    try { plans[l] = await plan(l); } catch (e) { console.log(`plan ${l} failed: ${e.message}`); }
  }
}

// ---- the live-view bundle, built in memory (nothing written to the Mac) ----
let app = null, appGz = null, BUILD = '', buildError = '';
async function bundle() {
  try {
    const {build} = await import('esbuild');
    const r = await build({entryPoints: [new URL('./lib/preview-app.tsx', import.meta.url).pathname], bundle: true, minify: true,
      format: 'iife', platform: 'browser', jsx: 'automatic', write: false, logLevel: 'silent',
      define: {'process.env.NODE_ENV': '"production"'}});
    const code = Buffer.from(r.outputFiles[0].contents);
    const id = crypto.createHash('md5').update(code).digest('hex').slice(0, 10);
    app = Buffer.concat([Buffer.from(`window.APP_BUILD="${id}";`), code]);
    appGz = zlib.gzipSync(app, {level: 9});
    BUILD = id;
    buildError = '';
  } catch (e) {
    buildError = String(e.message).split('\n').slice(0, 8).join('\n');
    console.log(`live view build failed: ${buildError}`);
  }
}

// an edit in src/ → new live view + fingerprints again (only the changed questions turn grey)
let tm = null;
fs.watch('src', {recursive: true}, (_, f) => {
  if (!f || f.includes('edits')) return;
  clearTimeout(tm);
  tm = setTimeout(() => { dirty = true; bundle(); }, 800);
});

// light copies for questions rendered before (cheap: a quick re-encode, no rendering)
async function lightCopies() {
  for (const l of lessons) for (const s of plans[l]?.segs ?? []) {
    const r = refresh(plans[l]).segs.find((x) => x.id === s.id);
    if (r.state === 'done' && !r.light) await makeLight(l, s.file).catch(() => {});
  }
}

async function renderLoop() {
  for (;;) {
    if (dirty) await replan();
    await lightCopies();
    if (!RENDER) { await sleep(2000); continue; }
    const order = [viewing, ...lessons.filter((l) => l !== viewing)];
    let all = true;
    for (const l of order) {
      const r = await fill(l, {shouldStop: () => !RENDER || dirty || viewing !== order[0]}).catch((e) => (console.log(`render ${l}: ${e.message}`), 'busy'));
      if (r !== 'done') { all = false; break; }
    }
    await sleep(all ? 3000 : 15000);
  }
}

// ---- notes he leaves on the page ----
const notesFile = (l) => path.join(workRoot(), l, 'notes.json');
const readNotes = (l) => { try { return JSON.parse(fs.readFileSync(notesFile(l), 'utf8')); } catch { return []; } };
const writeNotes = (l, n) => { fs.mkdirSync(path.dirname(notesFile(l)), {recursive: true}); fs.writeFileSync(notesFile(l), JSON.stringify(n, null, 2)); };
const body = (req) => new Promise((res) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => res(b)); });

const TYPES = {'.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json'};
function sendFile(req, res, f, cache) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return res.writeHead(404).end();
  const size = fs.statSync(f).size, type = TYPES[path.extname(f).toLowerCase()] ?? 'application/octet-stream';
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  const head = {'content-type': type, 'accept-ranges': 'bytes', 'cache-control': cache};
  if (range) {
    const a = range[1] ? Number(range[1]) : size - Number(range[2]), b = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    res.writeHead(206, {...head, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1});
    return fs.createReadStream(f, {start: a, end: b}).pipe(res);
  }
  res.writeHead(200, {...head, 'content-length': size});
  fs.createReadStream(f).pipe(res);
}
const PUBLIC = path.resolve('public');
const PAGE = new URL('./lib/preview-page.html', import.meta.url);

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const gz = /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
  try {
    if (u.pathname === '/') {
      const html = fs.readFileSync(PAGE); // read each time: page edits show on reload
      res.writeHead(200, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...(gz ? {'content-encoding': 'gzip'} : {})});
      return res.end(gz ? zlib.gzipSync(html) : html);
    }
    if (u.pathname === '/app.js') {
      if (!app) await bundle();
      res.writeHead(200, {'content-type': 'text/javascript', 'cache-control': 'max-age=31536000, immutable', ...(gz ? {'content-encoding': 'gzip'} : {})});
      return res.end(gz ? appGz : app);
    }
    if (u.pathname === '/api/render' && req.method === 'POST') {
      RENDER = u.searchParams.get('on') === '1';
      console.log(RENDER ? 'Rendering started from the page.' : 'Rendering paused from the page.');
      return res.writeHead(204).end();
    }
    if (u.pathname === '/api/status') {
      const l = lessons.includes(u.searchParams.get('lesson')) ? u.searchParams.get('lesson') : lessons[0];
      viewing = l;
      if (!plans[l]) await replan();
      const st = plans[l] ? refresh(plans[l]) : null;
      res.writeHead(200, {'content-type': 'application/json', 'cache-control': 'no-store'});
      return res.end(JSON.stringify({lessons, lesson: l, kind: 'geometry', studio: STUDIO, rendering: RENDER, checking: dirty, build: BUILD, buildError, ...(st ?? {})}));
    }
    if (u.pathname === '/api/notes') {
      const l = req.method === 'POST' ? null : u.searchParams.get('lesson');
      if (req.method === 'POST') {
        const n = JSON.parse(await body(req));
        if (!lessons.includes(n.lesson) || !String(n.text ?? '').trim()) return res.writeHead(400).end();
        const all = readNotes(n.lesson);
        all.push({id: crypto.randomBytes(4).toString('hex'), part: String(n.part), at: Math.round(Number(n.at) * 10) / 10, frame: Number(n.frame) | 0,
          text: String(n.text).trim().slice(0, 2000), created: new Date().toISOString(), done: false});
        writeNotes(n.lesson, all);
        return res.writeHead(204).end();
      }
      if (!lessons.includes(l)) return res.writeHead(400).end();
      res.writeHead(200, {'content-type': 'application/json', 'cache-control': 'no-store'});
      return res.end(JSON.stringify(readNotes(l)));
    }
    const nm = u.pathname.match(/^\/api\/notes\/([0-9a-f]+)$/);
    if (nm && req.method === 'POST') {
      const l = u.searchParams.get('lesson');
      if (!lessons.includes(l)) return res.writeHead(400).end();
      let all = readNotes(l);
      if (u.searchParams.get('action') === 'delete') all = all.filter((n) => n.id !== nm[1]);
      else all.forEach((n) => { if (n.id === nm[1]) n.done = !n.done; });
      writeNotes(l, all);
      return res.writeHead(204).end();
    }
    const m = u.pathname.match(/^\/media\/([\w-]+)\/([\w.-]+\.mp4)$/);
    if (m && lessons.includes(m[1])) return sendFile(req, res, path.join(cacheDir(m[1]), m[2]), 'max-age=31536000, immutable');
    if (u.pathname.startsWith('/public/')) {
      const f = path.resolve(PUBLIC, decodeURIComponent(u.pathname.slice(8)));
      if (!f.startsWith(PUBLIC + path.sep)) return res.writeHead(403).end();
      return sendFile(req, res, f, 'max-age=3600');
    }
    res.writeHead(404).end();
  } catch (e) {
    if (!res.headersSent) res.writeHead(500);
    res.end(String(e.message));
  }
}).listen(PORT, '0.0.0.0', () => {
  const lan = Object.values(os.networkInterfaces()).flat().find((i) => i && i.family === 'IPv4' && !i.internal)?.address;
  console.log(`Preview: http://localhost:${PORT}${lan ? `   phone (same Wi-Fi): http://${lan}:${PORT}` : ''}`);
  console.log(RENDER ? 'Rendering missing questions in the background.' : 'Rendering paused: press "Start rendering" on the page.');
});
await bundle();
await replan();
renderLoop();
