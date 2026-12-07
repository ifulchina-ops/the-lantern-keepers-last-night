// The Lantern Keeper's Last Night — game state, items, objectives, hints.
// One mutable state object (G) plus small helpers the other modules share.
// R2 adds: a versioned autosave (serialize/apply), a first-steps guide
// target, and the keeper grade shown on the ending card.

export const W = 960;          // logical canvas width
export const H = 540;          // logical canvas height
export const SCENE_H = 432;    // the painted scene occupies y 0..432
export const GROUND_Y = 398;   // Wren's feet on the walk band
export const WALK_SPEED = 270; // px per second

export const ITEMS = {
  key:     { id: 'key',     name: 'Brass Key',      blurb: 'Heavy, warm from the coat hook. It fits a serious padlock.' },
  biscuit: { id: 'biscuit', name: "Ship's Biscuit", blurb: 'Hard as a roof tile. A crab might respect it.' },
  can:     { id: 'can',     name: 'Oil Can',        blurb: 'Empty, and smelling faintly of paraffin.' },
  striker: { id: 'striker', name: 'Flint Striker',  blurb: 'A knapped flint in a brass shoe. It throws a fat spark.' },
};

export const VERBS = ['Walk', 'Look', 'Talk', 'Use', 'Take'];

export const G = {
  started: false,
  won: false,
  keepLooking: false,
  scene: 'cottage',
  verb: 'Walk',
  held: null,               // item id selected in the satchel, or null
  inv: [],                  // item ids carried
  flags: {
    readLog: false,
    bramLamp: false,
    bramCrab: false,
    tinOpened: false,
    crabGone: false,
    storeUnlocked: false,
    canFull: false,
    oiled: false,
    lit: false,
  },
  // Lens rings: 0 = pointing North, 1 = East, 2 = South, 3 = West.
  // Solved when Sun=West(3), Moon=East(1), Star=North(0).
  rings: { sun: 1, moon: 3, star: 2 },
  wren: { x: 300, tx: 300, walking: false, face: 1, step: 0 },
  pending: null,            // {verb, hs} to run when Wren arrives
  dialogue: null,           // {lines, idx, shown, choices, onDone}
  hover: null,              // hotspot under the cursor
  hoverLabel: '',
  forcedLabel: '',          // screenshot staging only
  clicks: 0,
  hintsUsed: 0,
  startAt: 0,
  wonAt: 0,
  beamAngle: 0,
  time: 0,
};

export function has(id) { return G.inv.includes(id); }

export function give(id) {
  if (!has(id)) G.inv.push(id);
}

export function drop(id) {
  G.inv = G.inv.filter((x) => x !== id);
  if (G.held === id) G.held = null;
}

export function ringsSolved() {
  return G.rings.sun === 3 && G.rings.moon === 1 && G.rings.star === 0;
}

// How far the Meridian has crept toward the reef: 0 far off, 1 close in.
export function shipProgress() {
  const f = G.flags;
  let p = 0;
  if (f.readLog) p += 0.12;
  if (f.bramCrab) p += 0.1;
  if (has('key')) p += 0.08;
  if (has('biscuit')) p += 0.06;
  if (has('can')) p += 0.1;
  if (f.crabGone) p += 0.12;
  if (has('striker')) p += 0.1;
  if (f.storeUnlocked) p += 0.08;
  if (f.canFull) p += 0.08;
  if (f.oiled) p += 0.06;
  if (f.lit) p += 0.05;
  if (ringsSolved()) p += 0.05;
  return Math.min(1, p);
}

// Furthest-progress-first: a spent biscuit or a poured can must never
// send the objective backwards.
export function objective() {
  const f = G.flags;
  if (G.won) return 'The light is turning. The Meridian is safe.';
  if (f.lit && !ringsSolved()) return 'Turn the lens rings: Sun to the sea, Moon to the shore, Star to the sky.';
  if (f.oiled) return 'Strike the lamp alight.';
  if (f.canFull) return 'Carry the oil up to the lamp room and pour it in.';
  if (f.storeUnlocked) return 'Fill the oil can at the drum.';
  if (has('striker')) return 'Open the oil store at the lighthouse foot.';
  if (f.crabGone) return 'Take the flint striker from the tide pool.';
  if (has('can')) return 'Deal with the crab guarding the tide pool.';
  if (has('key') && has('biscuit')) return 'Search the shore for an oil can.';
  if (f.bramCrab) return 'Gather what the cottage offers: key and biscuit.';
  if (f.readLog) return 'Ask Bram about the lamp — and the striker.';
  return 'Find out what the great lamp needs.';
}

export function hintText() {
  const f = G.flags;
  if (G.won) return 'It is done. Keep looking around, or play again from the ending card.';
  if (f.lit && !ringsSolved()) return 'The rhyme: Sun west to the sea, Moon east to the shore, Star north to the sky. Click a ring to turn it.';
  if (f.oiled) return 'Hold the flint striker, then click the lamp.';
  if (f.canFull) return 'Up the stairs: hold the full can, then click the lamp.';
  if (f.storeUnlocked) return 'Hold the oil can, then click the drum inside the store.';
  if (has('striker')) return 'Hold the brass key, then click the padlocked oil-store door.';
  if (f.crabGone) return 'The striker glints in the tide pool now that the crab has moved on.';
  if (has('can') && !has('biscuit')) return 'The crab trades for a biscuit — the tin on the cottage shelf has more.';
  if (has('can')) return 'Crabs trade. Hold the biscuit in your satchel, then click the tide pool.';
  if (has('key') && has('biscuit')) return 'An empty oil can rides in the rowboat on the shore.';
  if (f.bramCrab && !has('key')) return 'The brass key hangs on the coat hook by the cottage door.';
  if (f.bramCrab) return 'The biscuit tin sits on the cottage shelf. Take a biscuit.';
  if (f.readLog) return 'Talk to Bram. Ask him about the lamp, then about the striker.';
  return 'The logbook on the cottage desk lists what the lamp needs.';
}

// The hotspot the guide sparkle points at next, or null when the night
// needs no pointing (rings stage, or already won). Furthest-first like
// objective(), so spent items never pull the sparkle backwards.
export function guideTarget() {
  const f = G.flags;
  if (!G.started || G.won) return null;
  if (f.lit) return null; // rings carry their own readouts
  if (f.oiled) return 'lamp';
  if (f.canFull) return 'lamp';
  if (f.storeUnlocked) return 'drum';
  if (has('striker')) return 'store';
  if (f.crabGone) return 'pool';
  if (has('can')) return has('biscuit') ? 'pool' : 'tin';
  if (has('key') && has('biscuit')) return 'boat';
  if (f.bramCrab && !has('key')) return 'key';
  if (f.bramCrab) return 'tin';
  if (f.readLog) return 'bram';
  return 'logbook';
}

// Which scene each guide target lives in (main.js hops through doors).
export const GUIDE_SCENE = {
  logbook: 'cottage', bram: 'cottage', key: 'cottage', tin: 'cottage',
  boat: 'shore', pool: 'shore', store: 'ground', drum: 'ground', lamp: 'lamp',
};

// Keeper grade for the ending card: speed matters, hints matter more.
export function keeperGrade(secs, hints, clicks) {
  const score = secs + hints * 90 + Math.max(0, clicks - 60) * 2;
  if (hints === 0 && score <= 420) return { grade: 'S', line: 'Not a single hint. Bram would grunt approvingly.' };
  if (score <= 600) return { grade: 'A', line: 'A keeper\'s night, cleanly kept.' };
  if (score <= 1000) return { grade: 'B', line: 'The light does not care how you lit it. It burns.' };
  return { grade: 'C', line: 'Slow, smoky, and saved. The Meridian thanks you anyway.' };
}

// ---------- autosave (R2) ----------
// Versioned, validated snapshot of everything a resumed night needs.
// Dialogue/pending are transient and never saved; Wren resumes standing
// in the saved scene.
export const SAVE_KEY = 'lantern-keeper-save-v1';
const SAVE_VERSION = 1;
const SCENES = ['cottage', 'shore', 'ground', 'lamp'];
const FLAG_KEYS = ['readLog', 'bramLamp', 'bramCrab', 'tinOpened', 'crabGone', 'storeUnlocked', 'canFull', 'oiled', 'lit'];

export function serializeSave() {
  return JSON.stringify({
    v: SAVE_VERSION,
    scene: G.scene,
    verb: G.verb,
    inv: [...G.inv],
    flags: { ...G.flags },
    rings: { ...G.rings },
    wrenX: Math.round(G.wren.x),
    clicks: G.clicks,
    hintsUsed: G.hintsUsed,
    elapsedMs: G.startAt ? Math.max(0, Math.round(performance.now() - G.startAt)) : 0,
    won: G.won,
  });
}

// Cheap change detector so main.js only writes storage when progress moved.
export function saveSignature() {
  return [G.scene, G.inv.join(','), FLAG_KEYS.map((k) => (G.flags[k] ? 1 : 0)).join(''),
    G.rings.sun, G.rings.moon, G.rings.star, G.won ? 1 : 0].join('|');
}

export function applySave(json) {
  if (typeof json !== 'string' || !json) return false;
  let s;
  try { s = JSON.parse(json); } catch { return false; }
  if (!s || s.v !== SAVE_VERSION || !SCENES.includes(s.scene)) return false;
  if (!Array.isArray(s.inv) || !s.inv.every((id) => ITEMS[id])) return false;
  if (!s.flags || !FLAG_KEYS.every((k) => typeof s.flags[k] === 'boolean')) return false;
  const r = s.rings;
  if (!r || !['sun', 'moon', 'star'].every((k) => Number.isInteger(r[k]) && r[k] >= 0 && r[k] <= 3)) return false;
  G.scene = s.scene;
  G.verb = VERBS.includes(s.verb) ? s.verb : 'Walk';
  G.inv = [...new Set(s.inv)];
  G.flags = { ...s.flags };
  G.rings = { sun: r.sun, moon: r.moon, star: r.star };
  G.wren = { x: Math.max(28, Math.min(932, Number(s.wrenX) || 300)), tx: 0, walking: false, face: 1, step: 0 };
  G.wren.tx = G.wren.x;
  G.held = null;
  G.pending = null;
  G.dialogue = null;
  G.clicks = Math.max(0, Number(s.clicks) || 0);
  G.hintsUsed = Math.max(0, Number(s.hintsUsed) || 0);
  G.won = !!s.won;
  G.keepLooking = G.won;
  G.startAt = performance.now() - Math.max(0, Number(s.elapsedMs) || 0);
  G.wonAt = G.won ? performance.now() : 0;
  return true;
}

export function resetGame() {
  G.won = false;
  G.keepLooking = false;
  G.scene = 'cottage';
  G.verb = 'Walk';
  G.held = null;
  G.inv = [];
  G.flags = {
    readLog: false, bramLamp: false, bramCrab: false, tinOpened: false,
    crabGone: false, storeUnlocked: false, canFull: false, oiled: false, lit: false,
  };
  G.rings = { sun: 1, moon: 3, star: 2 };
  G.wren = { x: 300, tx: 300, walking: false, face: 1, step: 0 };
  G.pending = null;
  G.dialogue = null;
  G.clicks = 0;
  G.hintsUsed = 0;
  G.startAt = performance.now();
  G.wonAt = 0;
}
