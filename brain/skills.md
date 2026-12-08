# What ReelEngine can do, and when to use each skill

Pick by what the moment needs. Most reels need only 2–4 of these.

| Skill | How | Use when | Don't use when |
|---|---|---|---|
| Local Hinglish transcript (two-pass Whisper) | scripts/transcribe.py | always | n/a |
| Retake / filler / silence cutting | director + plan | always | keep natural pauses that carry emotion |
| Face tracking (Apple Vision) | scripts/facetrack.py | always for talking head: zooms grow from the face, camera follows the head | n/a |
| Camera push-in / pull-out | direction.sections → moves | new section/idea inside one continuous shot | as decoration on every line |
| Transitions (whip, zoom-blur, tilt, flash, light leak) | automatic at real clip changes | the picture actually changes (new clip, B-roll) | inside one continuous shot |
| Text BEHIND the person (Magnetic-Mask style) | scripts/personmask.py + hookBehind | hooks, big keywords, title moments: premium look | long durations (costs ~0.6s per frame to cut out) or when the head moves a lot |
| 3D hook keyword | hookText | frame 1 of every reel | n/a |
| Pinned open-loop headline | direction.banner | stories with a real reveal later | simple tips |
| Caption styles (6) | theme.captionStyle | always, style follows tone | n/a |
| Tracked props + stickers (motion graphics) | direction.attach + scripts/motiontrack.py, scripts/sticker.py; playbook .claude/skills/motion-graphics/SKILL.md | his emotion/idea/key point lands better visually: ? on confused, sweat on nervous, bulb on idea, note for key points, label to point at things, any object cut out as a sticker | as decoration; over a meme at the same moment; on his eyes/mouth (except glasses/tears/blush) |
| Meme stickers (transparent cats) | Library/stickers + direction.memes | HIS attitude at that moment clearly matches (huh on confused, sleepy on late night) | just because a keyword matches |
| Meme / comedy sounds | Library/sounds | reactions, landing a joke | over his words |
| Comedic beat (freeze + B&W + sound) | direction.beats | after a bad/useless line, for a laugh | serious moments |
| Rage (red burn + shake) | direction.effects type rage | clearly angry, raised voice | mild frustration |
| Film look (grain, grade, vignette, gate weave) | style.film | always (he loves it) | n/a |
| Clean ending (short tail, NO fade) | style.edit endTail (endFade stays 0) | always: hard cut on the payoff or loop into the hook | never fade to black at the end (his rule) |
| Text cards: typewriter / wave / slam | direction.cards [{at, seconds, text, mode, bg: white/black/accent/blur, accentWord, glow}] | a key line deserves its own moment; long-form B-roll replacement | stacked with memes/moves at the same moment; more than 1–2 per reel |
| Premium grade (S-curve, sharpen, halation) | style.film scurve / sharpen / halation (baked at extraction) | always subtle S-curve + sharpen; halation only on night/practical-light footage | halation on bright walls (turns pink) |
| UI/text sounds | sfx tick / click / soft-whoosh | every text/UI appearance | over his voice at full volume |
| Motion templates: CardStage / CircleReveal / NumberRoll | src/templates/* (see brain/motion-design.md; preview T7 references/templates-gallery.mp4) | showing several clips/stages, before/after, progress numbers; long-form + drawing videos | as decoration; more than one big motion idea every ~2s |
| Colour check (scopes) | scripts/colorcheck.py: clipping, cast, skin vs skin-tone line, skin chroma/brightness | before showing ANY grade change; compare to v1 targets in brain/color.md | judging colour by eye alone |
| Per-reel look tweaks | direction.json → styleOverride (merged over style.json, e.g. {film:{warmth:0.3}}) | an existing look is ~80% right for this video | changing defaults he loves (edit style.json only if he asks) |
| Process / time-lapse reel (no voice) | scripts/sheet.mjs + scripts/process.mjs + _work/<name>/timeline.json (see brain/process-videos.md) | drawing, unboxing, making-of footage; hours → 30–45s with variable speed, 9:16 framing, VO guide | talking-head footage (use npm run reel) |
| Floating cards (practice montage) | process.mjs timeline "cards": clip in a white rounded frame + shadow + tilt, slides across over a running background | showing extra work/practice without cutting away from the main shot | more than 2 at once; over the main subject's key moment |
| Clip mode (Whop clipping) | scripts/clip.mjs + scripts/subocr.py; playbook brain/clipping.md | cutting OTHER creators' 16:9 footage into 9:16 posts with original picture/audio, logo, title, captions | his own reels (use npm run reel / process.mjs) |
| Sound design by meaning | Library/sounds (387 from his pack, INDEX.md) + scripts/lib/sound-families.mjs; choose via brain/sounds.md; import new packs with scripts/sfx-scan.mjs + sfx-import.mjs | a moment's meaning matches (zone-out → glitch, gives up → Discord leave, idea → notify…) | over his words; two sounds at once; same sound as the last reel |
| Reference library (download IG/YouTube videos to study) | `node scripts/refs.mjs add <url…> [--cookies chrome]` → T7 `references/library/<site>-<id>/` (video, info, transcript, stills, notes.md); `refs.mjs list` | he shares a reel/video to learn from; after watching, write what you learned into the right brain/ playbook | footage to edit (use the edit-video skill) |
| Isometric 3D-look scene | `direction.iso` → src/layers/Iso.tsx; spec in brain/iso.md (board + objects that rise/drop/travel, orbiting camera) | showing a place/system in 3D (city, factory, supply chain) | numbers alone (2D charts), emotions, 1–2 s beats |
| Toolbox (open-source code to reuse) | `node scripts/toolbox.mjs find <word>` / `list` / `fetch`; map in brain/toolbox.md; repos on T7 toolbox/repos | a moment needs something we haven't built: find a ready component/recipe, port it into src/layers/vendor/ with credit | copying AGPL/unlicensed code |
| Ported component kit (remocn + snapcn, MIT) | `direction.kit [{use, at, until|seconds, …}]` → scripts/lib/kit.mjs → src/layers/Vendor.tsx (components in src/layers/vendor/, credit at the top of each). Inner moments on his words: any `<name>Word` (markWord, drawWord, rollWord, fireWord, lineWord, pushWord, typeWord, notchWord) or `<name>S` seconds. Cuts: whip-pan, zoom-blur, page-turn, glitch-cut (snap to the nearest real cut ±0.5 s; the two shots are rebuilt around the cut). Text: marker (highlighter behind one phrase), underline (ink brush stroke), scribble (hand-drawn loop around box [x,y,w,h]), rolling (odometer number). Effects: confetti, speedlines (focus/trail). Screens: phone, laptop (lid opens, notch label, dive into the screen with pushWord), screen (recording with crop + camera push-ins `cam`), search (query types in). media: {file} or {word} (his own footage). Sounds are added by meaning. | the moment needs exactly that look (see techniques kit-*: one per idea, on his word) | as decoration; two kit items at once; a glitch-cut on a calm line; confetti without a real win; a phone/laptop over his face (they bring their own bg) |
| Podcast clip pipeline (16:9 interview → 9:16) | yt-dlp sections + scripts/avsync.py + scripts/vcrop.py + npm run reel with REEL_VOICE_AF=anull; steps in brain/clipping.md | clipping podcasts / interviews / any landscape talking footage | his own vertical phone footage (use npm run reel directly) |
| Long-form vlog (YouTube 16:9) | scripts/vlog.mjs + _work/<name>/vlog.json (written by make_vlog.py); graphics src/vlog/VlogPiece.tsx; playbook brain/vlog.md | trip/day vlogs from many phone clips + photos: card / split / rotate→full layouts, stamps, chapters, route map, photo wall, name tags, ducked music, hand-written subtitles, YouTube chapters file | reels (npm run reel) or no-voice process videos (process.mjs) |
| Scripted long-form episode (Designomics, 16:9) | 1) transcribe audio16.wav (scripts/transcribe.py --lang en; re-run Whisper with clip_timestamps on gaps it skipped) 2) cut.txt = best take per script line → `node scripts/longcut.mjs <name>` (pieces.json, real-silence snapping, inner pauses ≤ 0.25 s, room-tone pauses 0.15/0.4/0.8 s) 3) base.mp4 = one ffmpeg select pass (HLG→SDR mobius + grade + voice chain) 4) faceboxes.py base → `node scripts/longfaces.mjs` (eye line per line) 5) _work/<name>/build-episode.mjs (scripts/lib/longform-time.mjs: times from his words) → episode.json 6) `node scripts/longform.mjs <name> [--stills a,b] [--preview --bitrate 16M]`. Graphics = src/longform (Designomics kit: 39 scene types: multiply (screens multiply), same (brands in one font), breakup, versus (fonts collide), fork (two ways), year (flip clock), chapter, statement, type, logos, price tag, rent meter, quote, evidence, checklist, licence, scale, stream UI, letters compare, fish, board, law, deal, jump, article, specimen, trio, watch, menu, search, tofu, covers, docs, blankdoc, teaser, apps, sting, end, note). Layouts face/left/right/small/off/breather animate like camera moves | his scripted YouTube episodes read to camera (script.md + editor-brief.md) | vlogs from many clips (vlog.mjs), reels |
| Long-form repeat + edge checks | `.venv/bin/python scripts/longaudit.py <work> <script.md>` (each sentence heard alone, verbatim prompt → EXTRA/DUPE/EDGE/SLOW) · `scripts/longechoes.py <work>` (sound-wave self-similarity, each hit confirmed by two separate transcriptions) · fixes: `scripts/longfix.py <work> fixes.txt` ("row \| phrase") / `scripts/longechocut.py <work> t:lag:d` → `C a b` rows for cut.txt · `scripts/facegaze.py <video> <out>` (pupil position = looking away) | before EVERY long-form render; both must be clean | trusting one Whisper transcript of the whole cut (it hides stumbles) |
| Edit plan + render gate | `node scripts/editplan.mjs <name> init --kind reel/vlog/process` → `_work/<name>/plan.md`; `node scripts/editplan.mjs <name>` = status; the edit-video skill drives it | EVERY video: passes one at a time, final renders refuse until closed | `--no-plan` only for tests (logged in CHANGELOG) |
| Automatic checks + density walk | `node scripts/editplan.mjs <name> check [--edit vlog.json]` (lint.mjs) | pass 8 and before every render: fast-forward, emoji, repeated meme sounds, transitions inside a shot, short shots, end fades + every 6 s+ stretch with nothing new; errors block the render | n/a |
| Technique checklists | scripts/lib/techniques.mjs → a checklist per pass in every plan.md; `node scripts/editplan.mjs --coverage` → brain/coverage.md | every video: each technique he taught marked used / not used with a reason | adding a technique only in prose: add it to techniques.mjs |
| Vlog cut styles | vlog.json segment: `jumps` (+`jumpZoom`), `speed`+`rampTo`+`dur`, `jcut`, `lcut`, `transition` {dissolve/white/black, d}, `smash` (scripts/lib/vlog-cuts.mjs) | long or lively scenes: jump cuts to the best beats, ramps into real time, J/L at scene changes, dissolve for time passing, smash on punchlines | plain fast-forward (blocked); dissolves inside one shot (blocked) |
| Cut finder | `.venv/bin/python scripts/cutfinder.py beats|actions|match …` | best beats for jump cuts (movement + loudness), movement peaks for cut-on-action, matching frames for match cuts | n/a |
| His memes/GIFs → Library | `node scripts/assets.mjs request <name>` (wanted folders + search words for him) → `node scripts/assets.mjs import` | pass 9 checkpoint every video; picture → cut-out sticker.png, gif/video → sticker.webm (+sound), audio → sound.mp3, catalog tags | n/a |
| Graphics on a word (reel) | direction.json: `counters` [{at, values, label, prefix, suffix, style: full/overlay}], `reveals` [{at, before, after}], `stages` [{at, items, beats}], `ui` [{at, kind: chat/notify/cursor, …}], `connectors` [{at, from, to, label}], `bursts`, `planes` [{at, media}], `pushes` [{at, text/media}], cards mode `title` / `scatter`; media = {word: i} (his footage there) or {file} (staged for the render) | the moment says a number, a message, a website, a before/after, a list of options; every one gets a quiet UI sound | two at once; repeating the caption words |
| Footage makes room + captions move (reel) | direction.json `layouts` [{at, until, scale, x, y, fill: blur/color}] + `captionMoves` [{at, until, top}] | a visual needs space next to his face | over his eyes/mouth |
| Cold open (reel) | direction.json `coldOpen` {from, to} (word indices): that line plays first, flash, then the story | the strongest line is in the middle | when the opening already hooks |
| Props + inserts in vlogs | vlog gfx `{type: "attach", what, text, near: [x, y]}` (face boxes → anchors) and `{type: "insert", kind, …}` (same kinds as the reel) | friends' reactions, inside jokes, messages, scores in the vlog | on a person you can't name/see clearly |
| Process final stage | timeline `"voice"` + `npm run reel -- <output.mp4>` with direction `keepTimeline` | after he records the VO of a drawing video | before the picture is locked |
| Active/idle finder | `cutfinder.py activity <clip> [--min 20]` | hours of drawing footage | n/a |
| Script / story writing | `write-script` skill → brain/content-brief.md (5 beats for reels, §10: visual-first beats, 3-act spine for vlogs, two-part series continuity) | before he records; story lock of every edit | inventing facts he didn't report |
| Video memes (73, Library/clips) | reel `direction.memes: [{at, id: "vm-…", show: card/half/full/zoom}]` · vlog gfx `{type: "meme", clip, show}` + sfx `{clip}` · import more: `node scripts/memeclips.mjs <picks.json>` · playbook brain/memes.md | his attitude right after a line; slam/whoosh entry sounds added automatically | over his words; two reactions at once; same meme or mode twice in a row |
| Meme cards (BANNED 2026-10-15: still-image memes) | `node scripts/memecard.mjs suggest "<moment>"` → `node scripts/memecard.mjs <template> --text … --id … --tags …` (meme-maker skill, 20 classic templates; image cache on the T7) → Library sticker.svg | a choice / comparison / irony beat in his story | instead of his current Indian memes; more than ~1 per video |
| Two-pass loudness (automatic) | scripts/lib/media.mjs `measuredLoudnorm`: measure once, one steady gain (reels -14, VO -14, vlog natural sound -16 LUFS) | always (no pumping in pauses) | n/a |
| Cut audit (automatic) | every reel plan: 25 ms each side of every cut vs his voice level → `_work/<name>/cut-audit.json`, shown by `editplan check` | a flagged cut = widen the gap in removeRanges or keep the word | n/a |
| Secrets sweep | `.venv/bin/python scripts/secretsweep.py <video> [--from --to --rotate] --out f.json` (Apple Vision OCR: emails, UPI, phones, OTPs, cards, Aadhaar, keys, + never.txt) · reel `direction.blurSecrets: true` (auto) or `blurs` · vlog: run on the rendered piece → segment `censor` | any screen visible on camera, screen recordings | n/a |
| Hero frame (cover / thumbnail) | `.venv/bin/python scripts/heroframe.py <video> <dir> [--n 4]` → hero-1.jpg… (sharp, eyes open, expression; blinks and blur never picked) | every post's cover; YouTube thumbnail base (+ herocut.py) | n/a |
| YouTube 4K upload | `node scripts/vlog.mjs <name> --yt4k` (3840×2160, 50 Mbps) | every YouTube upload | reels (Instagram is 1080×1920 anyway) |
| Final Cut project export | output/<reel>/<reel>-vN.fcpxml | by default, so he can tweak cuts in FCP | n/a |

## Legibility & framing checklist (learned from v2)
- Every sticker fully inside the frame: no cut-off heads. Corner stickers sit above his head; if there's no room → side peek away from the face.
- Text readable on a phone in under a second: caption words ≥ 60px on 1080-wide, high contrast + shadow, never over his eyes/mouth.
- Instagram UI covers roughly the top 8% and bottom 20% plus the right edge (buttons): keep key text out of those zones.
- Script/thin fonts only for the ONE emphasised word, big; body words in a bold sans.
- After rendering, check stills at every text/sticker moment before calling it done.

## Designed-reel kit (2026-10-14, brain/pablo.md)
- `direction.titles` kind words (mixed-font tokens with rise/type/blur/cut + brush highlight + bottom shade) and kind
  stack (inverted exclusion title) → src/layers/TitleText.tsx. `direction.scenes` → src/templates/Scene.tsx (bg radial/
  grid/blinds + vignette + edge grain, camera keys, items text/box/image/line/num/badge/counter/follow, living wobble).
  `transitions` type leakwhite. Sounds auto from plan.mjs designSounds. Times inside: {word: i} or {s: seconds}.
- Use: one designed hook / one scene / one inverted title where they help; NOT on every reel. Captions hide under them.

## Canvas mode (2026-10-14, brain/canvas.md)
- `direction.canvas` {bg, cam, footage keys (x, y, w, rot, shape, cut), items} → src/layers/Canvas.tsx: the canvas is the
  base, his footage one layer, one camera over all. cut: true = just him (person cut-out made by reel.mjs).

## Music ears (2026-10-14)
- `.venv/bin/python scripts/musicmood.py [--only ids]`: listens to every Library music track with Essentia models
  (models/essentia, free/local) → moods, moodScores, bpm, drop, energy in the catalog. Run after adding music.
- `.venv/bin/python scripts/voicefeel.py <name>`: his voice intensity per line (loudness + pitch + speed vs his own average) → _work/<name>/voicefeel.json. Run in the sound pass.

## Posting kit (2026-10-14)
`node scripts/postkit.mjs <name> [vN]` prints the facts of a version (hook, spoken lines, length, music credits; reel renders
save them as `<name>-vN.post.json`) + the template; I write `<name>-vN.post.md` (IG caption, YT title/description/tags,
cover, audio note, time) following brain/posting.md. Upload stays manual (IG music picker; unreviewed YT API = private only).

## Skin balance (2026-10-14)
`.venv/bin/python scripts/skinbalance.py <video> <out.json> [every_s]` measures skin hue per moment and gives white-balance
gains; reel renders run it automatically and apply per-shot gains (brain/color.md "Skin balance"). Measure anything with it.

## Find pictures (2026-10-15)
`node scripts/findimg.mjs search <reel> <id> "<exact words>" [--src wiki,openverse,giphy] [--n 8]` → free APIs (no
scraping): Wikimedia Commons (logos/brands/places/people, often transparent PNG/SVG), Openverse (CC photos/illustrations),
GIPHY (reaction GIFs; free beta key in gitignored secrets.local.json, 100 calls/hour = 1 per search, plenty). Makes ONE numbered contact sheet
(_work/<reel>/finds/<id>.jpg): I look once and choose for the moment. `pick <reel> <id> <n> --kind sticker|image|gif
--tags "…" --what "…"` downloads the original into Library/wanted/<id>/ (about.txt: source, licence, credit) and runs
assets.mjs import (catalog tag `found`). Needs the T7. Search words: exact names + "logo"/"png"/"transparent" for things
that float; GIFs: the reaction ("facepalm", "shocked"). Prefer what's free to use; credit CC-BY images in the post text.
Doesn't replace him for current Indian memes and inside jokes.

## HD upscale (2026-10-15)
`node scripts/upscale.mjs <in> <out> [--anime]`: Real-ESRGAN (trained model, Mac GPU) for small pictures/GIFs, capped at
1080 px. realesrgan-x4plus for real people/photos (natural skin; ~8 s per frame, a 3 s GIF ≈ 6 min, done once per Library
item); --anime = realesr-animevideov3 (fast, but waxy on real faces: cartoons only). NOT automatic: he wants memes/GIFs exactly as they come
(2026-10-15); only for a picture he asks to sharpen. SVG logos are vector = already perfect. Library webms now keep up to 1080 px.
Models: models/esrgan/ (gitignored; github.com/xinntao/Real-ESRGAN releases, macos zip).

## Explainer kit: ghost captions + animated charts (2026-10-16, brain/explainers.md)
- **Ghost-text captions** (`captionStyle: "ghost"` via direction.themeOverride; `ghostInk` "dark"|"light", auto from
  canvas.bg): the whole phrase (≤ 8 words) sits in light grey, each word goes to full ink on its spoken time, the ONE
  key word (direction.emphasis) fades up big in the accent on its own line; lines (~18 chars) arrive one by one as
  they're reached (2026-10-17, measured on the references); the phrase leaves with blur + drift up.
  Use: calm explaining reels on a canvas. NOT for funny/hype reels (use bold-pop/bubble). Sizes derive from
  style.captions.size. Code: src/layers/Captions.tsx `Ghost`.
- **Animated charts** (`direction.charts`, src/layers/Charts.tsx): bar (each bar rises on its `word`, `from` = start
  value for equal-then-grow/shrink bars (counts down too), `to` = range top drawn as a hatched band; bars rise one by one, values count up ease-out,
  `display` range resolves after, multiplier tag + bracket pops last), line (draws itself, end dot + `endLabel`),
  pie (slice sweeps, the `cut` slice slides out, `big` number counts up). Build order: thin line → card opens → axes →
  data → tag. Colours per chart (brand world): bg, color, accent, ink. `style: "card"` floats over footage/canvas
  (x, y, w) and keeps captions; full boards hide captions. No box by default (`frame: "none"`): the chart lives on the canvas like stickers, flies in from below the frame and out through the top with motion blur; `frame: "box"` only when a card really helps (his verdict 2026-10-16: "no need to fit them in a box, whole frame is yours"). Move his footage card out of the way (canvas.footage) so it never overlaps. Use ONLY with real numbers + a `source`. Not for a single
  number (use counter). Sound: soft whoosh in, pop on the tag.

## Illustrated objects that act out his words (2026-10-17, src/layers/Illos.tsx)
`direction.illos [{at, until|seconds, style, bg, palette, hideCaptions, zoom, items: […]}]` → inserts kind 'illo'.
One insert = a small board of objects; each item starts at its own word (`word` / `s`), so they build in the order he
says them. Every object is DRAWN ON (outlines trace in part by part ~0.9 s, then the flat colours flood in), floats
gently, reacts on words (`acts`), and drifts up + blurs out at the end (or `out` / an `out` act).
- Objects: printer (`lines`, `total`; auto-prints line by line; `tear`), globe (`lon`, `spin`, `tilt`, real
  projected continents; `pins [{word, lon, lat, label}]`), satellite (`orbit {around: item index | [x,y], rx, ry,
  period, phase, tilt}` goes behind/in front of what it circles; `signal`), phone (`text`, `title`, auto `ping`),
  laptop (`text`, `lines` type in), bulb (auto `on`), coins (`value` count; `add {n}`), cash (`text`), beaker
  (`value` %, auto `fill`, `fill {to}`), clock (`spin {seconds, n}`), box (`open`, `text`), document (`text`,
  `lines`; `stamp {text, color}`), svg (`src`: ANY vector file, e.g. Library/illustrations/<name>/x.svg or an icon
  found online, drawn on the same way; `outline: false` drops the outline after the fill).
- Generic for all: `enter` draw|pop|drop|none, `build` s, `size` (0.5 = half the frame width), `x`, `y`, `rot`,
  `flip`, `color`, `accent`, `label` (tag under it), `idle` float|none, acts `pop`, `shake`, `fall` (gravity, "that
  idea died"), `out`.
- style "full" = its own canvas colour (`bg`) with a slow push-in; "over" = floats over the footage/canvas (keep
  off his face). Captions stay unless `hideCaptions`. Sounds are automatic (soft whoosh in; stamp = hit, bulb/pin/
  open = pop, ping/add = tick, fall = whoosh). Palette `{ink, paper, light, mid, dark, accent, blue, green, red, gold}`:
  choose it for THIS video (brand colours, the reel's accent), never just the default.
- Use: he names a thing the viewer should picture (bill, country, device, money, time, idea, a document). One idea
  per board, 1–3 objects. NOT for people (photos), not for real numbers alone (chart/counter), not for a joke
  (meme). New object needed → add it to OBJS in Illos.tsx (parts drawn with <D o={order}>), not a one-off.
- Demo: src/edits/zz-illo-demo.json (needs a dummy public/input/zz-illo-demo.mp4; stills via scripts/still.mjs).

## Animation system (2026-10-17, brain/animation-system.md)
The method for inventing visuals for ANY topic (frame-by-frame study of all 7 references): state change on a word,
hero object, noun → object / verb → motion dictionary, scenes born from the last one, timing. Read in the visuals and
motion briefings; storyboard table in plan.md (technique 'state-storyboard'). Shot-by-shot notes: T7
references/library/animation-study.md.

## Path-follow + many-into-one (2026-10-17, src/layers/Illos.tsx, brain/animation-system.md §3)
- **Travel**: `{obj: "route", points, bend, line: "road"|"dotted"|"line"|"trail", follow}` draws a path across the
  board; any item travels with an act `{word, do: "travel", route: i | path: [[x,y]…] | target: i, bend, seconds, turn}`
  and pops on landing (lands on the last word). Use for journeys, "drive luck your way", money/goods/data going A → B,
  a signal travelling (trail). Not for decoration: only when his sentence moves something.
- **Swarm into one**: `{obj: "swarm", of, n, grid, counter, into, result, acts: [{word, do: "pour"}]}` = many copies
  (bottles, coins, people) pop in with a counter, then pour in arcs into the container item, which pops; the result
  label lands ("100 L → 1 KG"). Use for concentration, effort → result, "it takes X to make Y".
- New icons for both: bottle, person, drop, coin, jar (label text), car.

## Animation batches 1–3 (2026-10-17): every studied animation is now buildable
Illos items (src/layers/Illos.tsx): `morph` act (analogy → real thing), `crowd` (people grid that spells a number / marks
a share / focuses one), `share` (block splits to people), `journey` (legs + running-total bar), `stream` (copies flow
into a target), `flashlight` icon. Boards (direction.boards → src/layers/Boards.tsx): list (split / cards), chain (sticky
notes), wheel (cycle), chapters (strip / flip / tumble), pile (posts). Moves (src/layers/Moves.tsx): any insert takes
`enter` / `exit` = dive · dot · fly3d · whip-up/down/left/right · sheet; direction.breathers (his line over dimmed
footage), direction.credits (name tag + source); canvas.footage keys take dur / flash / badge (collapse to card).
When to use each: brain/animation-system.md §3 (meaning → motion) and §5 (scene → scene). Never decoration: each one
only when his sentence says that thing.

## Shape-morph transition (direction.morphs → src/layers/Morph.tsx), 2026-10-17
From cth9191/animate kit/morph.js (MIT). The old scene closes into a window shaped like one object, the outline morphs
into the next scene's object on plain paper, the new scene opens out of it (default 1.2 s, `seconds` to change).
`{at: wordIndex, from: {shape: circle|square|star|spark|heart|drop|bubble|pin|phone|hex|diamond|triangle|cloud|bolt|coin
or d: "<svg path>", x, y, size (radius / frame width), color}, to: {...}, paper}`. Put x/y/size exactly on the object in
both scenes (check stills). Use where two objects MEAN the same thing (his face → the globe); not on every cut. Tested on
footage → illo globe → chart → footage. Captions stay above it.

## Spring presets by weight (src/motion/springs.ts), 2026-10-17
From howseen-ai/claude-motion-design (MIT): snappy 320/30 (labels, tags, markers), container 170/26 (cards, camera,
charts flying in), heavy 120/24 (big type, bars, buildings), playful 180/12 (pops, pins; the only bouncy one).
`springAt(seconds, weight)` or `interpolate(..., {easing: ease.heavy})`. Charts, Illos (pops) and Iso use them.

## Evidence kit for brand explainers (2026-10-17)
The proof behind a claim, shown the way brand-decoding YouTubers do (brain/explainers.md Style B). All data on the T7;
every tool refuses to run with the T7 unplugged (`--out <dir>` = a scratch test).
| Tool | How | Use when | Don't use when |
|---|---|---|---|
| Website / article capture | `node scripts/capture.mjs <reel> <url> --find "exact sentence" [--find …] [--mobile] [--seconds 8] [--library]` → `_work/<reel>/captures/<id>.jpg` (full page, 2× sharp) + `.json` (size + exact line boxes of each --find) + `.mp4` (smooth eased scroll). Remotion's own Chrome; cookie/sign-up pop-ups removed (never accepted); private info blurred into the picture (secretsweep.py --image) | a news line, a product page, a price, a policy: anything he quotes from the web | a page behind a login (his private accounts); a whole page "to read" (always ONE line) |
| Article card + highlighter | `direction.evidence [{at, until, look: "page", page: "captures/<id>", mark: 0 \| [0,1], zoomWord, markWord}]` → src/layers/Evidence.tsx: card flies in, browser bar with the site, camera goes from the top of the page to the line at READABLE size (glides along with the marker on long lines), yellow marker sweeps on markWord, "Source: <site>" bottom-right, footage blurred behind. PAGE TOUR (several parts of one page): capture with one --find per part, then `stops: [{word, mark: 0, markWord}, {word, mark: 1, markWord}…]`: fast scroll (slight zoom-out + motion blur) to each part on its word, slow arrival, its line marked as he says it | his sentence quotes or summarises the article ("they renamed the company to Eternal") | more than one line per card; text too long to read in ~3 s |
| Brand logo (SVG) | `node scripts/logo.mjs <brand> [--dark] [--wordmark] [--slug x]` → svgl.app, else simple-icons (brand colour painted) → Library/stickers/logo-<brand>/sticker.svg. Show: `direction.evidence {look: "logo", logo: "stickers/logo-zomato/sticker.svg", title, bg, brandBg: true}` or illos obj "svg". Idea from howseen-ai/claude-motion-design svgl_logos.py (MIT) | he names a brand, a chapter about one company, a logo before/after | brands not in either set (findimg.mjs "<brand> logo svg") |
| Evidence clip from YouTube | `node scripts/refs.mjs clip <reel> <url> --from 1:23 --to 1:28 [--id x] [--cookies chrome]` → only those seconds (yt-dlp --download-sections) → `_work/<reel>/clips/<id>.mp4` + `.json` (title, channel). Show: `direction.evidence {look: "clip", clip: "clips/<id>", volume: 1, from?}`: video card + creator name tag + "Source: <channel> / YouTube" | a real quote, ad, interview or speech that proves the point (cold opens) | more than ~8 s of someone else's video; without the credit |
| Source credit only | `direction.credits [{at, seconds, name, role, source}]` (Moves.tsx) | over his footage / a chart / a picture whose facts come from somewhere | (evidence cards already carry their credit) |

## Automatic frame review (scripts/lib/review.mjs), 2026-10-17
From cth9191/animate tools/review.mjs + textcheck.mjs (MIT). Runs by itself after every render (reel: full; vlog/process:
contact sheet + sound + dead stretches) and writes `<version>.review.md` + `.review.jpg` next to the version. Rerun:
`node scripts/review.mjs <name> [vN]` (needs the footage still staged for the measuring part, else `--no-probe` mode).
Reel checks: the render is measured again in small frames with `probe: true` (src/layers/Probe.tsx logs every text
block, picture and solid card on screen, after transforms and clipping) every 6th frame; only things AT REST are judged
(a graphic flying in from outside is meant to be cut off): text cut off by the frame edge, text overlapping text, the
same text twice, a card/picture/text over his face (Apple Vision on the render, face carried through a moment where
something hides it; full-screen scenes skipped), text in the Instagram UI zones (warn). Sound: LUFS (-16..-14), true
peak (<= -1), loudest moment. Dead stretches > 3 s (warn). FAIL = fix before he sees it.
Severity: a card/sticker/picture on his face = FAIL (hard rule); other text on his face (hook lines) = WARN; captions on
his face = one WARN line with the % of frames. Grain/vignette/leak overlays are ignored (only SOLID full-frame layers
count as "the footage is hidden"). First real run (img-1391 v3, 39 s, 195 frames measured, ~4 min while other renders
ran): hook text "ka idea" on his chin, "Raat ke" in the top UI zone, captions on his face in 63 % of frames, sound
-15 LUFS / -1.5 dBTP. The standalone command restores the footage and his cut-outs from _work/ for the run.

## Motion blur on fast graphics (direction.motionBlur → Inserts.tsx), 2026-10-17
From howseen-ai/claude-motion-design (MIT): 6 sub-frames blended over half a frame (180° shutter) via
@remotion/motion-blur, only on full-screen chart/illo/iso/board scenes (no footage inside). Measured: 8 s of pure
graphics rendered in 35.5 s with blur vs 32.7 s without (~+10 %). `true` or `{kinds, samples, shutter}`; `--no-blur`
skips it for drafts. Fast exits show slight stepping at 6 samples: use 8 there. Not for footage or reading text.

## Maps, chart notes, subject separation (2026-10-17)
- **direction.maps** (src/layers/Map.tsx): real country shapes with India's OFFICIAL borders (Natural Earth "IND" view,
  Library/maps/world-ind.geojson on the T7). view keys glide the camera (one country → world, or world → India), fills
  colour countries one by one, pins drop with a label, routes draw an arc with a travelling dot, title pops. Never use
  a random map image from the internet for India (wrong borders are a legal and audience problem). No state borders yet.
- **charts[].notes**: hand-written marker arrow + note between two bars, after the bars land, on his word.
- **direction.separate**: face-following light that separates him from the background without a mask (no halo).
  Use on flat/busy backgrounds; subtle (amount ≤ 0.5); not on canvas cards where he's already separated.
- autograde stays PARKED on purpose (the trained model lost to his raw footage, 2026-10-15).

## Sida: our narrator voice (scripts/sida.py, 2026-10-22)
Local Kokoro voice blend (heart + bella + nicole + a little sky/isabella so she isn't a stock voice). Script lines carry
mood tags ([calm] [warm] [curious] [excited] [playful] [soft] [serious] [sad]); each sentence blends its neighbours'
moods, so the tone glides instead of jumping. `.venv-tts/bin/python scripts/sida.py script.txt out.wav`.
English only: Hindi/Hinglish TTS (Kokoro, Chatterbox) sounded bad to him; cloning his voice gave the wrong accent.
Samples: T7 references/tts-samples/sida/. Venv: .venv-tts (also has Chatterbox, scripts/tts.py).
Expressive Sida (2026-10-22, after he called the speed-only moods "dead"): emotion must be ACTED, not speed/pauses.
Qwen3-TTS VoiceDesign (.venv-mlx, mlx-audio, `--instruct "<voice>. Emotion: <words>"`) performs laughs, sighs, gasps,
whispers, stretched words; then scripts/sida_vc.py (Chatterbox voice conversion) swaps the timbre to Sida
(Library/voices/sida/ref.wav). Write fillers into the text ("Hahaha", "Hhh...", "Waaait", "oof"). One take per
paragraph, never sentence-by-sentence gluing. Paid ceiling if this isn't enough: ElevenLabs v3.

## Geometry constructions on a pencil sheet (src/geometry, composition `Geo`), 2026-11-25
What: animated exam constructions on one white sheet. `Lesson` (engine.ts) is a timeline builder: `say(text, fn)`
times actions to speech, `line()` brings the ruler + pencil, `compassTo()/arcPair()` swing the compass, `label()`,
`ticks()`, `right()`, `probe()` (equal-distance demo that disappears), `connect()` (line → next question number),
`guide()/step()` (step pop-ups), `fast(k, fn)` (quick recap of a known technique), `frame()` (camera). Tools.tsx =
the flat pastel instruments (his reference). Render: `npx remotion render src/index.ts Geo <out> --props='{"lesson":"pilot"}'`.
One tool at a time is automatic (`need()` waits for the other tool to leave). `line(a,b,{measure:true})` shows the
ruler reading up to the length; `compassMeasure(cm, spot)` opens the compass on the ruler for an exact radius;
`stepSheet(fig, at, lines, result)` = exam steps beside the figure at the end of a question; `connect(from, glyph, n,
{via})` = L-shaped line into the next number (camera pans along). Sounds: Library/sounds/pencil-line, highlighter-stroke.
Transcript for him: bundle lessons.ts with esbuild and print `L.subs` (see projects/elementary/pilot-transcript.md).
Round 3: questions live in elementary.ts / intermediate.ts (helpers exported: bisect, perpOn, perpFrom, angleBisect,
squareOn, open/close/highlight/toFigure; `setRef` makes "same as" badges point at another video's numbers; a block's
`lead` replaces a reused question's first line). `angleAt()` = protractor (camera frames it), `lighten(pts)` = eraser
pass, `dim(a,b,text)` / `dimOut` = length on the figure, labels go through a solver (no overlaps). Full video export:
`node scripts/geo-render.mjs <lesson>` (joins the render cache, renders only what's missing). Transcript + YouTube chapters: projects/<lesson>/<lesson>-transcript.md.
Preview: `npm run studio` → sidebar Geometry → elementary / intermediate → `<lesson>-full` + `<lesson>-q07` etc.
(src/geometry/GeoPart.tsx cuts the full video to one question; a new lesson = add its name to GEO_LESSONS in Root.tsx).
Smooth preview with a render bar: `npm run preview` → http://localhost:4500 (+ phone address). Each question renders once
in final quality into T7 _work/<lesson>/cache/<id>.<fingerprint>.mp4 (green on the bar, yellow = rendering); an edit
changes only that question's fingerprint, so only it turns grey. Rendering is PAUSED at start; the page's "Start
rendering" button fills the bar, "Pause" stops at once. The export reuses the cache (scripts/lib/geo-cache.mjs). Cache ≈
290 MB per minute. Studio (live, no render) for checking edits; the preview page for watching smoothly.
2026-12-08 additions:
- Preview page = light: rendered questions play from a 720p copy (`<id>.<key>.light.mp4`, made after each render);
  unrendered ones play LIVE (scripts/lib/preview-app.tsx = @remotion/player bundled by esbuild in memory, loaded only
  when a live part is shown; the page reloads it by itself after a code edit, same frame). Badge says which.
- Notes: "+ Note here" (or N) stores {part, seconds inside it, text} in T7 _work/<lesson>/notes.json (anchored to the
  question, so re-timing doesn't move them). Read: `node scripts/notes.mjs <lesson> [--all | done <id>…]`.
- Voice: `node scripts/geo-voice.mjs <lesson> <rec…> [--retranscribe]` → cleaned WAV + Whisper words in
  _work/geo-voice/, script lines found with scripts/lib/align-lines.mjs (reusable for any scripted video: fuzzy
  Hinglish, last take wins, inner pauses > 0.8 s → 0.3 s), src/geometry/voice.json (lines matched by TEXT, so editing
  a line doesn't shift the rest), report <lesson>-fit.md. Transcript: `node scripts/geo-transcript.mjs <lesson>`.
- Camera fit (engine.ts `autoFrame`, used in lessons.ts): every frame() is a shot keyed by its start time; the lesson
  is built, anything drawn during a shot that sticks out (frame edge, Q label, a step pop-up while it shows) is added
  to that shot, built again (2–3 builds, ~0.3 s). A shot with a hand-set zoom is left alone. The protractor close-up
  returns to the shot it left.
- Labels: paper-white rim (GeoVideo MarkView) + more spots for lengths/angles (ends of a line, wider round a corner).
- Check: `node scripts/geo-check.mjs <lesson> [--q N] [--json]` = cut off, under Q label / pop-up, labels overlapping,
  sheet problems ("to fix", export refuses: `geo-render.mjs --force` to override) + lines touching labels ("look").
When: tutorial videos of geometry, a reel moment that explains a shape. When NOT: anything that isn't drawn with
instruments; never add colour, notes or subtitles on the sheet (rules.md "Geometry tutorials").

## Hand-drawn layer: doodles, doodle animals, art worlds (src/art, direction.art), 2026-12-08
What: everything drawn by "hand" with line boil (each line redrawn every 2–3 frames, thickness changing too), drawn
on with pen speed, poses on twos. Full guide: brain/handdrawn.md. Field: `direction.art = {worlds, pieces, palettes,
captions}` → scripts/lib/art.mjs (word-timed; `<name>Word` → `<name>At` seconds; `acts[].word`) → edit.art →
Reel.tsx (ArtWorld around the footage + b-roll, ArtPieces under the captions, the film look steps back inside a world).
- Doodle kit (src/art/hand.tsx + ink.tsx): arrow, circle, underline, cross, check, star, sparkle, heart, exclaim,
  question, swirl, burst, box, frame, scribble, brace, motion, highlight, bubble, note, words, icon (any Lucide icon
  redrawn by hand). Nibs: pencil, marker, ink, brush, crayon, chalk (perfect-freehand + roughjs).
- Doodle animals (src/art/buddy.tsx, piece `buddy`): species cat / pigeon / frog (wonky on purpose), 18 acts (walk,
  run, wave, point, think, shock, celebrate, facepalm, laugh, type, sad, angry, love, shrug, sleep, sign, peek, idle),
  `says` bubble, accessory headphones/cap, white sticker edge on footage. Exported BUDDY_SPECIES / BUDDY_ACTS.
- Worlds (src/art/worlds.tsx, SVG filters on his real footage): sketch, comic, pixel, riso, scrapbook; enter/exit
  morph | wipe (pencil line) | cut; every look value a param. Captions follow the world (src/art/captions.tsx);
  `theme.captionStyle: 'hand'` = hand lettering on normal footage.
- World props (src/art/props.tsx): `pow` (comic SFX burst), `hud` (pixel hearts / score / LEVEL UP), `stamp`.
- Sounds by meaning are automatic (art.mjs: pencil strokes for doodles, paper for notes, pop for bubbles, each
  world's own arrival sound); `sound: null` mutes, `sound: '<folder|catalog id>'` overrides.
- Studio folder "Art": art-hand, art-cast (the 3 animals side by side), art-buddy, art-buddy-footage, art-worlds,
  art-gamedev (a devlog moment with BUG! burst, pixel world + HUD, scrapbook + stamp).
Gotcha (SVG filters): feComposite arithmetic also acts on ALPHA; a plain "g2 − g1" has alpha 0 and draws nothing.
Subtract as g2 + (1 − g1) − 1 (core.tsx DogLines). Debug a filter by bundling with esbuild + renderToStaticMarkup.
Halftone/riso dots are 1-px points: judge worlds at full size (a `--scale 0.35` still loses the riso blue ink).
When: hand-made feel, devlogs, diary/journey videos, explaining by pointing. When NOT: every reel by default (a world
is a story beat), over his face, several doodles at once, Designomics long-form (its look is modern type + 3D depth).

## Tools on the T7: ReelEngine-System container (scripts/sysdisk.sh), 2026-12-08
- What: node_modules, `.venv`, `.venv-mlx`, `.venv-tts`, `models/` and `~/.cache/huggingface` are links into
  `/Volumes/ReelEngine-System`, an APFS sparse container stored at `<T7>/ReelEngine/ReelEngine-System.sparsebundle`
  (APFS because exFAT can't hold symlinks/permissions that venvs and node_modules need). It grows as needed (max 80 GB).
- Open: `sh scripts/sysdisk.sh` (or `npm run sys`); runs by itself before `npm run studio|preview|reel|render|editor|char|watch`
  and at the start of every Claude session in this project. Status: `sh scripts/sysdisk.sh status`.
- Unplugging: `npm run eject` closes the container, then ejects the T7 (it lists what still uses it if Studio is open).
- When a script fails with "Cannot find module" / missing `.venv/bin/python`: the container is closed → run sysdisk.sh;
  if the T7 is not plugged in, ask him to plug it in. Never `npm install` / `pip install` onto the Mac to work around it.
- New heavy things (a model, a new venv, a cache): create them inside /Volumes/ReelEngine-System and link them in.
