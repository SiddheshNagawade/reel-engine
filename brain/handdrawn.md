# The hand-drawn layer (src/art): doodles, doodle animals, art worlds

Built 2026-12-08 on his ask: editing that doesn't look AI-generated, blocky or "layoutish": hand-drawn elements,
hand-drawn illustrations, an animated character, "made by a human". Code: src/art (kit: hand.tsx, ink.tsx; animals:
buddy.tsx; worlds: worlds.tsx; world props: props.tsx; captions: captions.tsx). Direction field: `direction.art`
(scripts/lib/art.mjs). Live in Studio, folder "Art": art-hand, art-cast, art-buddy, art-buddy-footage, art-worlds,
art-gamedev.

## Why it feels hand-made (keep these, they are the point)
- **Line boil**: every line is redrawn every 2–3 frames, never exactly the same (and its thickness changes too), so a
  still circle still lives, like hand-drawn animation. His words: "the same circle can't be drawn a lot of times".
- **Drawn on, never popped in**: strokes write themselves with a pen's speed (fast in the middle), erase on exit.
- **Poses on twos**: the character and the pen move on 2-frame steps (12 fps feel), not smooth 30 fps tweens.
- **Wonky, not correct**: the animals are lopsided on purpose (mismatched eyes, a folded ear, a potato body).
- **Real materials**: pencil/marker/crayon nibs (perfect-freehand), paper tooth and fibres, tape, stamp ink dropout,
  halftone, misregistered riso ink. No flat vector boxes, no UI cards.

## Which world (a whole stretch of the video becomes a drawing): direction.art.worlds
Each world is built from his real footage (his face keeps moving inside it): one continuous shot, not an overlay.
| world | looks like | use it for | never for |
|---|---|---|---|
| sketch | graphite outlines + hand hatching on paper, a hint of colour | the idea / plan / memory / "in my head"; idea → reality when it morphs back | proof moments (it hides detail) |
| comic | flat cel colour, halftone shadows, fat ink lines, narration-box captions | drama, a fail, a bug, a big reaction | calm explaining |
| pixel | big pixels, few colours, CRT edges, RPG dialog captions | game logic, stakes (HUD), retro jokes, "level up" moments | faces in close-up for long (identity gets lost) |
| riso | two inks (pink + blue) misregistered on cream paper | announcements, a title moment, a list of facts | dark footage (goes muddy) |
| scrapbook | the footage shrinks into a taped photo on kraft paper | diary / "day N" recaps, memories, before/after photos | when the face must stay big |
- ONE world at a time, ≤ ~3–5 s each in a reel, 1–3 per reel. A world is a story beat (on his words), not a filter.
- Enter by `morph` (the drawing develops over the footage, ~0.6 s), `wipe` (a pencil line sweeps it in) or `cut`
  (only on a real cut). Exit the same way. The film look steps back inside a world (the world brings its texture).
- Inside a world the captions are lettered in that world (same size, same timing): hand-lettering with a red pencil
  underline (sketch), comic narration box, pixel dialog box that types out, two-ink type (riso), ransom-note scraps
  (scrapbook). `art.captions: false` keeps the normal captions. `theme.captionStyle: 'hand'` = sketch lettering on
  normal footage.
- Every look value is a parameter (`params`): sketch `lines`, `color` (colour wash 0–1); comic `lines`, `sat`, `dots`;
  pixel `px` (pixel size), `levels`; riso `mis` (misregistration), `pink`; scrapbook `scale`, `tilt`, `lift`;
  palettes by name (`palette` + `art.palettes`) or inline (`params.pal`).

## The doodle animals (a recurring character): piece `buddy`
- Species: `cat` (billi: orange potato cat, the lazy judge), `pigeon` (kabootar: grey, one orange eye, the sceptic who
  bobs its head), `frog` (mendhak: green, wide mouth, chaotic). He hasn't picked one yet (2026-12-08): ask, then
  keep ONE as the series character. Simple, distinct, a little wrong.
- Acts (word-timed): idle, walk, run, wave, point (target), think, shock, celebrate, facepalm, laugh, type (laptop),
  sad, angry, love, shrug, sleep, sign (holds a sign with text), peek (from the bottom edge). Props: headphones, cap. `says` = a hand-drawn
  speech bubble. `edge` = a white sticker edge (default; off on paper).
- Job: the voice of the viewer/playtester, reacting to HIS moments (shock at the bug, laughs at the fail, celebrates
  the fix, holds the CTA sign). It never explains, never repeats the caption, never sits over his face or the action
  (frame edges, the bottom corners, peeking). One appearance every ~10–15 s at most in a reel.

## The doodle kit (pieces over footage): hand.tsx
arrow, circle, underline, cross, check, star, sparkle, heart, exclaim, question, swirl, burst, box, frame, scribble,
brace, motion (speed lines), highlight (marker swipe), bubble (speech), note (sticky note slapped on), words
(hand-written text), icon (any Lucide icon redrawn by hand: gamepad-2, bug, sword, trophy, coins…).
Tools: pencil, marker, ink, brush, crayon, chalk (`tool`). Colours chosen per video (red pencil for marking, white over dark footage).
World props (props.tsx): `pow` (comic sound-effect burst: "BUG!", "CRASH!"), `hud` (pixel hearts, a heart lost on a
word, a score counting up, a blinking banner "LEVEL UP!"), `stamp` (rubber stamp "FIXED · DAY 12").

## Rules of use
- ONE doodle idea at a time (restraint rule); each one points at something real he is saying or showing.
- Doodles explain, they don't decorate: circle the thing, arrow to the bug, scribble out the old version, check the fix.
- Never over his face; stickers and the animal fully inside the frame (rules.md).
- Don't put a world on every reel: it's a tool for the moments that need it (idea, drama, game logic, diary).
- Sounds come by meaning automatically (art.mjs): pencil strokes, paper for notes, pop for bubbles, the world's own
  arrival sound; `sound: null` mutes one, `sound: '<folder or catalog id>'` overrides.

## direction.json example
```json
"art": {
  "worlds": [{"style": "sketch", "at": 12, "until": 19, "enter": "wipe", "exit": "morph"}],
  "pieces": [
    {"use": "circle", "at": 22, "seconds": 2, "box": [0.3, 0.2, 0.4, 0.22], "color": "#e63946"},
    {"use": "pow", "at": 30, "text": "BUG!", "x": 0.72, "y": 0.2},
    {"use": "buddy", "species": "pigeon", "at": 31, "seconds": 4, "x": 0.18, "y": 0.5, "size": 0.2,
     "says": "wait, what?", "saysWord": 32, "acts": [{"act": "point", "word": 31, "target": [0.5, 0.3]}, {"act": "shock", "word": 34}]},
    {"use": "hud", "at": 40, "seconds": 4, "hearts": 3, "loseWord": 42, "score": 1200, "banner": "LEVEL UP!", "bannerWord": 45}
  ]
}
```
`<name>Word` keys become `<name>At` (seconds from the piece start): saysWord, loseWord, bannerWord, scoreWord;
`acts[].word` → `acts[].at`.
