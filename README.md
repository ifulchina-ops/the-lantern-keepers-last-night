# The Lantern Keeper's Last Night — a point and click adventure

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/ifulchina-ops/the-lantern-keepers-last-night/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/ifulchina-ops/the-lantern-keepers-last-night/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Lantern Keeper's Last Night** is an original point and click
adventure built for make.fun's "Make the best point and click game"
bounty. It plays entirely offline in a desktop or touch browser from
static files — no build step, no network request, no library. Every
scene is painted live on canvas and every sound is synthesised with
WebAudio.

## The story

The storm took the great lamp an hour past dusk. The ship *Meridian*
is feeling for the channel, the reef is patient, and old Bram the
keeper has a knee that says no to ninety-eight steps. You are Wren,
his apprentice. Relight the light before the tide turns.

## How to play

- **Click** anywhere to walk there. Click a person or a thing and Wren
  walks over and acts — the cursor always names what answers back
  ("Take Brass Key", "Turn the Moon Ring — now South").
- **Touch**: tap a thing once to preview its label, tap it again to
  act. Taps on open ground walk at once.
- **Verbs** (Walk, Look, Talk, Use, Take) sit under the scene; pick
  one, then click. **Right-click** looks at anything.
- **Satchel**: click an object to hold it, then click where it belongs
  — a key for a padlock, a biscuit for a crab, oil for a lamp.
- **Keyboard** plays the whole game too: arrow keys or A/D move, E
  acts on the nearest usable thing, Q cycles verbs, 1–6 pick satchel
  items, H asks for a hint, M toggles sound, Space advances dialogue.
- The **objective line** (top left) always says what the night wants
  next, a small **guide sparkle** marks the next step (or the door
  toward it), and the **Hint** button always answers.
- The night **autosaves** as you play: close the tab and **Continue**
  picks the story up where you left it. The ending card grades your
  keeping (S/A/B/C) and remembers your best night.

## The night's work

Four scenes — the keeper's cottage, the storm shore, the lighthouse
ground floor, and the lamp room — one crab with strong opinions, a
branching conversation with Bram, and a three-ring lens puzzle set by
a rhyme in the logbook: *Sun west to the sea, Moon east to the shore,
Star north to the sky.* Light the lamp, turn the rings, and watch the
Meridian answer.

## Run it

```
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. The
make.fun entrypoint is `main.ts` (Node 22): it copies `game/` and
`screenshots/` to the output directory and writes the dossier.
