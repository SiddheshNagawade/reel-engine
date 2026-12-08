# Game-dev videos: devlogs + promo shorts for his game

Started 2026-12-08 (his ask: "game dev videos edited by you… publicity shorts for the game I'm making… you should have
that brain: what works, what not, how to write scripts, how to make the storyline better… it should not look AI
generated, blocky or layoutish: hand-drawn elements, hand-drawn illustrations, an animated character").
Read by: the write-script skill (any game video), the edit-video briefings when the plan says `Genre: gamedev`
(`node scripts/editplan.mjs <name> init --kind reel --genre gamedev`). Art tools: brain/handdrawn.md.

## His game (fill in as he tells me; never invent)
- Name · genre · engine · platform (Steam? mobile?) · store page / wishlist link: UNKNOWN (ask him once, then write here).
- The one-line hook of the game (what makes it different, in one picture): UNKNOWN.
- Art style of the game (so the edit's hand-drawn layer matches or contrasts on purpose): UNKNOWN.
- Footage he can give: screen recordings (OBS / engine recorder), his face cam, sketches/notebook pages, playtest clips.
- Goal per video: wishlists (Steam) / followers / playtesters / a Discord. One goal per video, said once at the end.

## Two kinds of video, two different jobs
1. **Promo short (8–30 s)**: sells the GAME. The gameplay is the hook. No story about him needed; the viewer must
   understand "what do I do in this game and why is it fun/strange" in the first 2 seconds, on mute.
2. **Devlog (short 30–60 s, or YouTube 6–15 min)**: sells HIM making the game (the journey). The viewer follows a
   person with a problem; the game is the stage. People come back for the person, then wishlist the game.
Never mix the two in one video: a promo with a long personal story loses the gameplay hook; a devlog that is only
gameplay has no reason to follow him.

## What works (the patterns behind the indie-game shorts that travel)
- **Gameplay in the first second.** No logo, no title card, no "hey guys". The most surprising moment of the game is
  frame 1 (cold open), the context comes after. If the first frame could be any game, it fails.
- **One mechanic per video.** "A game where you X" with X shown, not described. Several features in one short = none land.
- **A strange premise in one line** (said or written as the hook): "I made a game where gravity flips every time you
  jump", "my game's enemies learn from how you play". The strangeness is the hook, the gameplay is the proof.
- **Before / after**: the same moment without and with polish ("juice": screen shake, particles, squash & stretch,
  hit-stop, sound). Viewers love seeing a flat thing come alive; it also shows skill. Show it as a wipe or split.
- **Bugs and failures**: a funny physics bug, a playtester breaking the game, "I fixed one thing and broke ten".
  Honest failure is relatable and shareable; it also gives a natural payoff (the fix).
- **Progress over time**: "day 1 vs day 100", "how it started / how it's going", the same level from grey boxes to
  final art. Time-lapse only for slow progress (rules.md cuts); the payoff is a real-time moment.
- **Small detail, big effort**: "this 2-second animation took me 3 weeks" (only if true): the contrast makes people
  stop. Show the detail big and slow, then the work behind it fast.
- **The viewer decides**: "which one is better, A or B?" (two versions of a character, a menu, an effect). Comments
  = reach. Only when he really wants the answer.
- **Series**: a recurring format ("Day N of making my game", a recurring doodle animal who judges the build) makes
  people follow. Same opening shape each episode, new content inside.
- **Playable-looking**: the viewer should almost feel the controls: show the input sometimes (key presses, a hand on
  the controller), keep the camera on the action, crop the gameplay to 9:16 around the character (never a tiny
  16:9 window in the middle of a vertical frame).

## What flops (don't)
- Talking head with no gameplay on screen for more than ~3 s in a game video.
- Menus, settings screens, code walls or the engine editor as the main picture (a 1-second flash of code as proof is fine).
- "Update v0.3: patch notes" lists. Nobody watches a changelog; turn ONE change into a before/after story instead.
- Begging ("please wishlist, it really helps"). The CTA is earned by the video and said once, plainly.
- Generic stock music with nothing happening, slow intros, logo stings at the start.
- Gameplay too small to read on a phone, or UI text unreadable at phone size.
- Explaining what the viewer can already see ("as you can see, the player jumps").
- Claims the game doesn't deliver (fake gameplay, "the best game ever"): honesty rule (rules.md).

## Story shapes (devlogs)
- **Problem → tries → failure → breakthrough → result (+ the next problem as an open loop)**. The classic devlog arc.
  State the goal in one line, show 1–2 failed tries quickly (the funnier the better), the breakthrough on a beat, the
  result in real time, and end on the next problem ("…but now the enemies are too smart") = reason to follow.
- **Day N**: where it is today (cold open of today's best moment) → what I tried today → the one thing that worked →
  tomorrow's problem. 20–40 s. The same shape every day; only the content changes.
- **The detail**: show the polished detail → "this took me X" → rewind to the ugly first version → the steps fast →
  back to the detail, now the viewer appreciates it → CTA.
- **Playtest reaction**: a playtester's face/voice reacting (with permission) → what they did wrong/right → what he
  changed → them playing again.
- **YouTube devlog (6–15 min)**: 3-act spine (content-brief.md §10): a promise in the first 10 s (the end result shown
  first), each act = one problem with its own mini-arc, humour from the bugs, a real low point before the last act,
  the ending = the game working + the CTA + the next goal.

## Promo shorts (8–30 s): the shapes
- **"A game where…"**: hook line (strange premise) over the best 2 seconds → 3–4 shots of the mechanic escalating →
  the hardest/funniest moment → name + "wishlist on Steam" end card (his logo, the game's key art).
- **Escalation**: the mechanic simple → bigger → absurd (each shot ≤ 2 s, cuts on action, music hits on the cuts).
- **Fail compilation**: 4–5 fails in 10 s, then the one perfect run. Fails get comic bursts (pow prop).
- **Trailer-on-a-beat**: his game's music, cuts on the beat, one big pause (silence) before the final moment.
- First frame always = gameplay mid-action. End frame = the game's name readable for 1.5 s (not a fade: rules.md).

## Hooks for game videos (first 1–3 s; brain/hooks.md rules still apply: English, title-like, 4 checks)
Formulas (fill with the TRUE thing about his game):
- "I made a game where [strange premise]" (show the premise in the same 2 seconds)
- "My game has a bug I refuse to fix" / "This bug became my favourite feature"
- "I spent [real time] on [tiny thing]. Worth it?"
- "Day [N] of making a game [about X]" (series; only works once there are episodes)
- "Players did WHAT in my game?" (playtest)
- "How it started vs how it's going" (progress)
- "Without juice / with juice" (polish)
- "Which [character / effect / menu] should I keep?" (the viewer decides)
Test every hook: would a non-gamer understand what's happening in 2 s on mute? Is the contrast (A vs B) visible?

## Script template: devlog short (30–45 s, spoken, Hinglish/English as he speaks)
1. (0–2 s) Cold open: the result/funniest moment + hook text.
2. (2–8 s) The goal in one line + why it matters to the game ("enemies were too dumb, so I wanted them to learn").
3. (8–25 s) Try 1 (fails, funny) → try 2 (fails differently) → the idea that worked (a beat: sound + a doodle).
4. (25–38 s) The result in real time, the reaction.
5. (38–45 s) Open loop + CTA: "…but now they're too smart. Next: making them dumber, on purpose." + "wishlist link
   in bio" (one line, on screen as a hand-written note or the game's end card).
Never invent results, numbers or playtester reactions he didn't report (content-brief.md agent rules).

## Visual grammar for game videos (how the hand-drawn layer serves the story)
- Hand-drawn doodles OVER gameplay explain what to look at: circle the enemy, arrow to the bug, "me" label on his
  character, a scribble-out on the failed version, a check on the fix (direction.art pieces). One at a time.
- The recurring doodle animal (brain/handdrawn.md "The doodle animals") = the voice of the viewer/playtester: it reacts
  (shock at a bug, laughs at a fail, celebrates the fix, holds the "wishlist" sign at the end). Same animal every
  episode = series identity. It lives at the frame edges, never over the gameplay action or his face.
- Worlds as story tools, never decoration: sketch = the idea / design phase ("in my notebook it looked like this"),
  morphing into the real game = from idea to reality; pixel = retro/game-logic moments, HUD for stakes (hearts lost =
  a failure, score = progress, LEVEL UP = the breakthrough); comic = a bug drama or a dramatic fail; scrapbook = the
  diary recap ("day 12") with a stamp; riso = an announcement/title moment.
- His game's own sounds and music are the best sound design: use them on the cuts and the payoffs.
- The juice before/after: `reveals` (wipe) or a stage layout; doodle labels "before" / "after" by hand.
- End card: the game's key art/logo + a hand-written "wishlist ↓" note + the animal pointing. 1.5–2.5 s, hard cut.

## Sound
- Game SFX on the action (jump, hit, coin) at full presence under his voice; game music as the bed when he isn't
  talking; silence before the payoff; one comic "hit" per pow burst (scripts/lib/art.mjs picks it).
- Doodles get pencil sounds, the pixel world a game blip, the scrapbook a camera shutter (art.mjs, by meaning).

## Before posting
- On mute, does the first frame show gameplay + a readable hook? Is the mechanic clear in 3 s?
- Gameplay readable on a phone (crop, zoom)? Text inside the Instagram/Shorts safe zones?
- One CTA, said once, with the link in bio / pinned comment (brain/posting.md)?
- No claim the game doesn't deliver; no playtester shown without their OK.
