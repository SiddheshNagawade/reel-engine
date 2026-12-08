// direction.art → edit.art: the hand-drawn layer (src/art). Everything lands on his words.
//
// direction.art = {
//   worlds: [{style: sketch|comic|pixel|riso|scrapbook, at, until|seconds, enter: morph|wipe|cut, exit, morphS, palette, params}],
//   pieces: [{use, at, until|seconds, …piece props}],   use = a hand piece (arrow, circle, underline, cross, check,
//            star, sparkle, heart, exclaim, question, swirl, burst, box, frame, scribble, brace, motion, loop,
//            highlight, bubble, note, words, icon), 'buddy' (the doodle animal: species cat|pigeon|frog, acts…) or a
//            world prop: pow (comic sound-effect burst), hud (pixel hearts/score/LEVEL UP), stamp (rubber stamp)
//   palettes: {name: {key: colour}},   captions: false = keep the normal caption style inside worlds
// }
// Inside a piece, moments land on words too: acts[].word → acts[].at (seconds from the piece start), and any key
// "<name>Word" → "<name>At" in seconds (saysWord → saysAt). Sounds come by meaning (brain/sounds.md): a pencil doodle
// = a pencil stroke, a note = paper, a bubble = pop; each world arrives with its own sound (sketch = pencil,
// comic = slam/whoosh, pixel = game blip, riso = a print sliding out, scrapbook = camera shutter + tape).
// sound: null mutes a piece/world; sound: '<folder or catalog id>' overrides.
export const ART_WORLDS = ['sketch', 'comic', 'pixel', 'riso', 'scrapbook'];
const PENCIL = new Set(['arrow', 'circle', 'underline', 'cross', 'check', 'star', 'sparkle', 'heart', 'exclaim', 'question', 'swirl', 'burst', 'box', 'frame', 'scribble', 'brace', 'motion', 'loop', 'cloud']);
const DEFAULT_SECONDS = {buddy: 4, words: 2.5, note: 3, bubble: 2.5, icon: 2.2, highlight: 2, circle: 2.2, arrow: 2.2, underline: 2};
const PENCIL_IDS = ['paper-smooth-pencil-sfx', 'paper-writing-1', 'paper-writing-2'];
const WORLD_SOUND = {
  sketch: (r) => [{id: 'paper-smooth-pencil-sfx', f: r.f, v: 0.45}],
  comic: (r) => [r.enter === 'wipe' ? {type: 'whoosh', f: r.f - 4, v: 0.4, fade: 4} : {type: 'hit', f: r.f, v: 0.5}],
  pixel: (r) => [{id: 'click-game-menu-select', f: r.f, v: 0.55}],
  riso: (r) => [{id: 'paper-paper-slide-03', f: r.f, v: 0.4}],
  scrapbook: (r, m) => [{id: 'camera-shutter-click', f: r.f, v: 0.5}, {type: 'paper', lib: true, f: r.f + m, v: 0.3}],
};

export function buildArt({direction, byIndex, fps, durationInFrames, span}) {
  const d = direction?.art;
  if (!d) return {art: null, sounds: []};
  const sounds = [];
  const snd = (raw, list) => {
    if (raw.sound === null) return;
    if (typeof raw.sound === 'string') { for (const s of list.slice(0, 1)) sounds.push({...s, id: undefined, type: raw.sound, lib: true}); return; }
    sounds.push(...list);
  };
  const ranges = [];
  for (const w of d.worlds ?? []) {
    if (!ART_WORLDS.includes(w.style)) { console.warn(`art: unknown world "${w.style}" (${ART_WORLDS.join(', ')})`); continue; }
    const sp = span(w, 3);
    if (!sp) continue;
    const morph = w.morphS != null ? Math.round(w.morphS * fps) : Math.round(0.6 * fps);
    const r = {style: w.style, f: sp.f, frames: sp.frames, enter: w.enter ?? 'morph', exit: w.exit ?? 'morph', morph, ...(w.palette ? {palette: w.palette} : {}), ...(w.params ? {params: w.params} : {})};
    // never two worlds at once: a later one starts where the earlier ends
    const prev = ranges[ranges.length - 1];
    if (prev && prev.f + prev.frames > r.f) prev.frames = Math.max(8, r.f - prev.f);
    ranges.push(r);
    snd(w, WORLD_SOUND[w.style](r, morph));
    if (r.exit === 'morph' && w.sound !== null) sounds.push({type: 'soft-whoosh', f: r.f + r.frames - morph, v: 0.22, fade: 4});
  }
  const pieces = [];
  let pencil = 0;
  for (const raw of d.pieces ?? []) {
    if (!raw.use) continue;
    const sp = span({...raw, seconds: raw.seconds ?? DEFAULT_SECONDS[raw.use] ?? 1.8}, DEFAULT_SECONDS[raw.use] ?? 1.8);
    if (!sp) continue;
    const local = (word) => ((byIndex.get(word)?.f0 ?? sp.f) - sp.f) / fps;
    const p = {};
    for (const [k, v] of Object.entries(raw)) {
      if (['at', 'until', 'seconds', 'delay', 'sound'].includes(k)) continue;
      const m = k.match(/^(\w+?)Word$/);
      if (m && typeof v === 'number') p[`${m[1]}At`] = Math.max(0, local(v));
      else p[k] = v;
    }
    if (Array.isArray(raw.acts)) p.acts = raw.acts.map(({word, ...a}) => ({...a, at: word != null ? Math.max(0, local(word)) : a.at ?? 0}));
    pieces.push({...p, f: sp.f, frames: sp.frames});
    // sound by meaning
    const draw = Math.round(0.25 * fps);
    if (PENCIL.has(raw.use)) snd(raw, [raw.tool === 'marker' ? {type: 'tick', f: sp.f, v: 0.3} : {id: PENCIL_IDS[pencil++ % PENCIL_IDS.length], f: sp.f, v: 0.35}]);
    else if (raw.use === 'note') snd(raw, [{type: 'paper', lib: true, f: sp.f, v: 0.35}]);
    else if (raw.use === 'highlight') snd(raw, [{type: 'tick', f: sp.f + draw, v: 0.3}]);
    else if (raw.use === 'bubble' || raw.use === 'icon' || raw.use === 'words') snd(raw, [{type: 'pop', f: sp.f, v: 0.3}]);
    else if (raw.use === 'pow' || raw.use === 'stamp') snd(raw, [{type: 'hit', f: sp.f + (raw.use === 'stamp' ? Math.round(0.15 * fps) : 0), v: 0.45}]);
    else if (raw.use === 'hud') {
      const list = [{id: 'click-game-menu-select', f: sp.f, v: 0.4}];
      if (p.loseAt != null) list.push({type: 'glitch', lib: true, f: sp.f + Math.round(p.loseAt * fps), v: 0.35});
      if (p.bannerAt != null) list.push({type: 'success', lib: true, f: sp.f + Math.round(p.bannerAt * fps), v: 0.4});
      snd(raw, list);
    }
    else if (raw.use === 'buddy') {
      const list = [{type: 'pop', f: sp.f, v: 0.25}];
      if (p.says) list.push({type: 'pop', f: sp.f + Math.round((p.saysAt ?? 0.5) * fps), v: 0.3});
      snd(raw, list);
    }
  }
  const art = {
    ...(ranges.length ? {ranges} : {}),
    ...(pieces.length ? {pieces} : {}),
    ...(d.palettes ? {palettes: d.palettes} : {}),
    ...(d.captions === false ? {captions: false} : {}),
  };
  return {art: Object.keys(art).length ? art : null, sounds: sounds.filter((s) => s.f >= 0 && s.f < durationInFrames)};
}
