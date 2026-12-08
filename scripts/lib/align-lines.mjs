// Which stretch of a recording is each script line? Reusable for any scripted video (geometry voice-over, long-form).
// Whisper's words are aligned to the script's words in one global pass (Needleman-Wunsch, fuzzy on Hinglish spelling:
// "nahi"/"nahin", "ek dum"/"ekdum", "5"/"five", "cm"/"centimetre"), extra talk between lines is skipped, a line he said
// twice keeps its LAST take, and long pauses inside a line are shortened.
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function numWords(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + numWords(n % 100) : '');
  return String(n).split('').map((d) => ONES[+d]).join(' ');
}
const SYN = {cm: 'centimetre', centimeter: 'centimetre', centimeters: 'centimetre', centimetres: 'centimetre', mm: 'millimetre',
  degrees: 'degree', deg: 'degree', ok: 'okay', nahin: 'nahi', nai: 'nahi', haan: 'han', hai: 'he', hain: 'he', mein: 'me', main: 'me'};

/** canonical tokens of a text (spelling-tolerant) */
export function tokens(text) {
  const t = String(text).toLowerCase().replace(/(\d)\.(\d)/g, '$1 point $2').replace(/(\d+)/g, (d) => ` ${numWords(Number(d))} `);
  return t.split(/[^a-z']+/).map((w) => w.replace(/'/g, '')).filter(Boolean).map((w) => {
    w = SYN[w] ?? w;
    return w.replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([bcdfgjklmnpqrstvwxz])h/g, '$1').replace(/w/g, 'v').replace(/z/g, 'j')
      .replace(/q/g, 'k').replace(/y$/, 'i').replace(/(.)\1+/g, '$1');
  });
}
function lev(a, b) {
  const d = Array.from({length: b.length + 1}, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let p = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = t;
    }
  }
  return d[b.length];
}
const score = (a, b) => {
  if (a === b) return 3;
  if (Math.min(a.length, b.length) < 3) return -2;
  const s = 1 - lev(a, b) / Math.max(a.length, b.length);
  return s >= 0.8 ? 2 : s >= 0.6 ? 1 : -2;
};

/**
 * @param lines  script lines (strings, in order)
 * @param words  Whisper words [{w, s, e}] of the recording
 * @returns per line {text, from, to, parts?, score, miss?, pauses?}: parts = [from, to] pieces when a long pause inside
 *          the line was cut out (pause > maxPause becomes keepPause)
 */
export function alignLines(lines, words, {head = 0.06, tail = 0.22, maxPause = 0.8, keepPause = 0.3, minScore = 0.45} = {}) {
  const S = [], T = [];
  lines.forEach((text, li) => tokens(text).forEach((c) => S.push({c, li})));
  words.forEach((w, wi) => tokens(w.w).forEach((c) => T.push({c, wi})));
  const n = S.length, m = T.length;
  // scores between distinct tokens, computed once
  const sIds = new Map(), tIds = new Map();
  const sI = Int32Array.from(S, (x) => sIds.get(x.c) ?? (sIds.set(x.c, sIds.size), sIds.size - 1));
  const tI = Int32Array.from(T, (x) => tIds.get(x.c) ?? (tIds.set(x.c, tIds.size), tIds.size - 1));
  const sU = [...sIds.keys()], tU = [...tIds.keys()], W = tU.length;
  const sc = new Int8Array(sU.length * W);
  sU.forEach((a, i) => tU.forEach((b, j) => (sc[i * W + j] = score(a, b))));
  // global over the script, free start/end in the recording (chatter before/after); a script word he didn't say
  // costs 2, an extra word in the recording (retake, "ek second") costs 1
  const tr = new Uint8Array((n + 1) * (m + 1));
  let prev = new Int32Array(m + 1), cur = new Int32Array(m + 1);
  for (let i = 1; i <= n; i++) {
    cur[0] = -2 * i;
    tr[i * (m + 1)] = 1;
    const row = sI[i - 1] * W;
    for (let j = 1; j <= m; j++) {
      const d = prev[j - 1] + sc[row + tI[j - 1]], u = prev[j] - 2, l = cur[j - 1] - 1;
      if (d >= u && d >= l) { cur[j] = d; tr[i * (m + 1) + j] = 0; } else if (u >= l) { cur[j] = u; tr[i * (m + 1) + j] = 1; } else { cur[j] = l; tr[i * (m + 1) + j] = 2; }
    }
    [prev, cur] = [cur, prev];
  }
  let j = 0;
  for (let k = 1; k <= m; k++) if (prev[k] > prev[j]) j = k;
  const match = new Int32Array(n).fill(-1); // script token → transcript token
  for (let i = n; i > 0 && j > 0;) {
    const t = tr[i * (m + 1) + j];
    if (t === 0) { if (sc[sI[i - 1] * W + tI[j - 1]] > 0) match[i - 1] = j - 1; i--; j--; } else if (t === 1) i--; else j--;
  }
  // per line: its matched words; a retake (the line's first words heard again later inside its span) → last take wins
  const out = [];
  let lastWord = -1, s0 = 0;
  lines.forEach((text, li) => {
    const len = tokens(text).length;
    const toks = S.slice(s0, s0 + len).map((x) => x.c), ms = [...match.slice(s0, s0 + len)].filter((x) => x >= 0);
    s0 += len;
    if (!len || ms.length / len < minScore) return out.push({text, from: 0, to: 0, score: len ? ms.length / len : 0, miss: true});
    let a = T[Math.min(...ms)].wi;
    const b = T[Math.max(...ms)].wi;
    const k = Math.min(3, toks.length);
    let retake = false;
    for (let q = Math.max(...ms) - k + 1; q >= 0 && T[q].wi > lastWord; q--) {
      if (T[q].wi <= a) break;
      let ok = true;
      for (let x = 0; x < k && ok; x++) ok = q + x < m && score(toks[x], T[q + x].c) > 0;
      if (ok) { a = T[q].wi; retake = true; break; }
    }
    a = Math.max(a, lastWord + 1);
    lastWord = b;
    out.push({text, a, b, len, ms, retake});
  });
  // words said in one breath with the line (no pause) belong to it, even when Whisper heard them differently
  // ("A pe" → "ape"): stretch each line over them, never into a neighbour
  const BREATH = 0.35;
  out.forEach((l, i) => {
    if (l.miss) return;
    const prevB = out.slice(0, i).reverse().find((x) => !x.miss)?.b ?? -1, nextA = out.slice(i + 1).find((x) => !x.miss)?.a ?? words.length;
    // at most 2 words each way, and never back into a fumbled first take
    for (let n = 0; n < 2 && !l.retake && l.a - 1 > prevB && words[l.a].s - words[l.a - 1].e < BREATH; n++) l.a--;
    for (let n = 0; n < 2 && l.b + 1 < nextA && words[l.b + 1].s - words[l.b].e < BREATH; n++) l.b++;
  });
  for (const l of out) {
    if (l.miss) continue;
    const {a, b} = l;
    l.score = l.ms.filter((q) => T[q].wi >= a).length / l.len;
    // pieces: cut long pauses inside the line
    const parts = [];
    let p0 = words[a].s - head;
    for (let w = a; w < b; w++) {
      if (words[w + 1].s - words[w].e > maxPause) {
        parts.push([p0, words[w].e + keepPause / 2]);
        p0 = words[w + 1].s - keepPause / 2;
      }
    }
    parts.push([p0, words[b].e + tail]);
    Object.assign(l, {from: parts[0][0], to: parts.at(-1)[1], parts: parts.length > 1 ? parts : undefined});
  }
  // neighbours never overlap: the boundary goes halfway between one line's last word and the next one's first
  let last = null;
  for (const l of out) {
    if (l.miss) continue;
    l.from = Math.max(0, l.from);
    if (last && last.to > l.from) {
      const mid = Math.max(words[last.b].e + 0.02, (words[last.b].e + words[l.a].s) / 2);
      last.to = Math.min(last.to, mid);
      if (last.parts) last.parts.at(-1)[1] = last.to;
      l.from = Math.max(l.from, last.to);
      if (l.parts) l.parts[0][0] = l.from;
    }
    last = l;
  }
  const r3 = (x) => Math.round(x * 1000) / 1000;
  return out.map(({a, b, len, ms, retake, ...l}) => ({...l, from: r3(l.from), to: r3(l.to), score: Math.round(l.score * 100) / 100,
    ...(l.parts ? {parts: l.parts.map(([x, y]) => [r3(x), r3(y)])} : {})}));
}
