// Hotspots: what can be clicked in each scene, what the cursor calls it,
// and what happens for every verb and every satchel item.
// R2: touch two-tap preview, ring labels that name the current direction,
// and nearest-band ring hit-testing with a kinder tolerance.

import { G, ITEMS, has, give, drop, ringsSolved } from './state.js';
import { say, sayOne, talkToBram } from './dialogue.js';
import { sfx, setAmbience } from './audio.js';
import { LENS } from './scenes.js';

export function gotoScene(name, x) {
  G.scene = name;
  G.wren.x = x;
  G.wren.tx = x;
  G.wren.walking = false;
  G.pending = null;
  setAmbience(name);
  sfx.door();
}

function winCheck() {
  if (G.won) return;
  if (G.flags.lit && ringsSolved()) {
    G.won = true;
    G.wonAt = performance.now();
    sfx.horn();
    sfx.win();
    say([
      { who: '', text: 'The beam takes hold and turns — slow, certain, sweeping the reef clean of dark.' },
      { who: '', text: 'Out on the water the Meridian answers with her horn, and alters course for the channel.' },
      { who: 'Wren', text: 'There. Burn all night, old girl.' },
    ]);
  }
}

const L = {
  fireplace: () => sayOne('The fire is doing its best. Bram\'s chair has the warm side of it, as is traditional.'),
  cat: () => { sfx.meow(); sayOne('Miso the cat opens one eye, judges the storm, and goes back to sleep.'); },
  window: () => sayOne(G.won
    ? 'The Meridian rides safe in the channel, her lights steady.'
    : 'Through the glass: black water, white teeth of reef, and one small light feeling its way in. It is closer than it was.'),
  logbook: () => {
    G.flags.readLog = true;
    say([
      { who: 'Wren', text: '“Lamp wants: oil in the burner, and a spark to wake it. Striker dropped at the tide pool — fetch it before dark. Too late. — B.”' },
      { who: 'Wren', text: 'And under it, the ring rhyme: “Sun west to the sea, Moon east to the shore, Star north to the sky.”' },
    ]);
  },
  tinLook: () => sayOne('A red tin marked, optimistically, BISCUITS. They could patch a hull.'),
  bramLook: () => sayOne('Bram, keeper forty years, knee retired as of this morning. He is watching you the way lighthouses watch ships.'),
  keyLook: () => sayOne('The brass key to the oil store, hanging where it always hangs.'),
  doorLook: () => sayOne('The cottage door. Beyond it: rain, shore, and work.'),
  seaLook: () => sayOne(G.won
    ? 'The beam walks the water, and the Meridian walks the channel. All is well.'
    : 'The sea is all elbows tonight. The Meridian\'s light rides it, patient and too close to the reef.'),
  signLook: () => sayOne('“LIGHT →” one way, “← COTTAGE” the other. The sign has never once been wrong.'),
  boatLook: () => sayOne(has('can') ? 'The rowboat, rain pooling in her ribs.' : 'The rowboat. An empty oil can rides under the thwart.'),
  poolLook: () => sayOne(G.flags.crabGone
    ? (has('striker') ? 'The tide pool, quiet now. A crab nearby is very busy with a biscuit.' : 'The tide pool. Something brass glints in the shallows — the flint striker.')
    : 'The tide pool. A crab the size of a dinner plate is sitting on something brass, looking pleased with itself.'),
  lighthouseLook: () => sayOne(G.flags.lit ? 'The lamp burns. From here it looks like a small, stubborn sun.' : 'Ninety-eight steps of white tower, and a dark eye at the top.'),
  portraitsLook: () => sayOne('Keepers past, beards and all. Every one of them kept the light. No pressure.'),
  barrelsLook: () => sayOne('Barrels of lamp-black, rope, and things labelled only with a shrug.'),
  storeLook: () => sayOne(G.flags.storeUnlocked ? 'The oil store stands open. The drum inside smells of paraffin and duty.' : 'The oil-store door, padlocked. The brass key would fit that lock.'),
  drumLook: () => sayOne('A full drum of lamp oil, tapped and ready. It wants an empty can.'),
  lensLook: () => sayOne(G.flags.lit
    ? 'The Fresnel lens, turning the flame into a road across the water.'
    : G.flags.oiled ? 'The lamp is oiled and waiting. It wants a spark.' : 'The great lens, dark. The burner below it is dry.'),
  plaqueLook: () => sayOne('A brass plaque, polished by forty years of thumbs: “Sun west, Moon east, Star north to the sky.”'),
};

function takeKey() {
  give('key');
  sfx.pickup();
  sayOne('Taken: the Brass Key. Heavier than it looks.', 'Wren');
}
function takeBiscuit() {
  if (!G.flags.tinOpened) {
    G.flags.tinOpened = true;
    sfx.click();
    say([
      { who: '', text: 'The tin lid pops with a sound like a small, satisfied drum.' },
      { who: 'Wren', text: 'One ship\'s biscuit. Weaponised baking.' },
    ], { onDone: () => { give('biscuit'); sfx.pickup(); } });
    return;
  }
  give('biscuit');
  sfx.pickup();
  sayOne('Another biscuit joins the satchel.', 'Wren');
}
function takeCan() {
  give('can');
  sfx.pickup();
  sayOne('Taken: the Oil Can. Empty, but honest about it.', 'Wren');
}
function takeStriker() {
  give('striker');
  sfx.pickup();
  sayOne('Taken: the Flint Striker. The crab, mid-biscuit, does not object.', 'Wren');
}

function feedCrab() {
  drop('biscuit');
  G.flags.crabGone = true;
  sfx.crab();
  sfx.splash();
  say([
    { who: '', text: 'The biscuit lands with a soft plip. The crab considers it, considers you, and chooses the biscuit.' },
    { who: 'Wren', text: 'Trade accepted. The striker is mine.' },
  ]);
}

function unlockStore() {
  G.flags.storeUnlocked = true;
  sfx.unlock();
  sayOne('The brass key turns like it was oiled yesterday. The oil store stands open.', 'Wren');
}

function fillCan() {
  if (!has('can')) { sayOne('The drum is full of oil. You need a can to carry any of it.'); return; }
  if (G.flags.canFull) { sayOne('The can is already full to the brim.'); return; }
  G.flags.canFull = true;
  sfx.pour();
  sayOne('Oil glugs into the can until it brims. Up the stairs with it.', 'Wren');
}

function pourOil() {
  if (!G.flags.canFull) { sfx.refuse(); sayOne('The can is empty. The drum downstairs can fix that.', 'Wren'); return; }
  G.flags.canFull = false;
  G.flags.oiled = true;
  sfx.pour();
  sayOne('Oil threads into the burner and the wick drinks it up. Now: a spark.', 'Wren');
}

function strikeLamp() {
  if (!G.flags.oiled) {
    sfx.refuse();
    sayOne('Sparks on a dry wick. The lamp wants oil first — the logbook was clear.', 'Wren');
    return;
  }
  G.flags.lit = true;
  sfx.strike();
  sfx.ignite();
  say([
    { who: '', text: 'The flint bites. A spark, a breath, and the wick takes fire.' },
    { who: 'Wren', text: 'Lit! Now the rings — Sun west, Moon east, Star north.' },
  ], { onDone: winCheck });
}

function turnRing(name) {
  G.rings[name] = (G.rings[name] + 1) % 4;
  sfx.ring();
  winCheck();
}

const RING_NAMES = { sun: 'Sun Ring', moon: 'Moon Ring', star: 'Star Ring' };
const DIR_NAMES = ['North', 'East', 'South', 'West'];

// Hover label for a ring: names where it points now, so the rhyme can be
// checked against the cursor instead of the readout stack alone.
export function ringLabel(name) {
  return `Turn the ${RING_NAMES[name]} — now ${DIR_NAMES[G.rings[name]]}`;
}

// Touch has no hover: the first tap on a hotspot previews its label, a
// second tap on the same hotspot acts. Taps on empty ground walk at once.
export function touchTapAction(previewId, tappedId) {
  if (!tappedId) return 'act';
  return previewId === tappedId ? 'act' : 'preview';
}

// Use a held satchel item on a hotspot. Returns true when it did something.
function useItemOn(item, hs) {
  const id = hs.id;
  if (item === 'biscuit' && id === 'pool' && !G.flags.crabGone) { feedCrab(); return true; }
  if (item === 'key' && id === 'store' && !G.flags.storeUnlocked) { unlockStore(); return true; }
  if (item === 'can' && id === 'drum') { fillCan(); return true; }
  if (item === 'can' && id === 'lamp') { pourOil(); return true; }
  if (item === 'striker' && id === 'lamp') { strikeLamp(); return true; }
  if (item === 'key' && id === 'store') { sayOne('The store is already open.'); return true; }
  sfx.refuse();
  const lines = {
    key: 'The key opens one lock, and this is not it.',
    biscuit: 'The biscuit is spoken for. A crab has first claim.',
    can: 'Pouring oil there would help nobody.',
    striker: 'A spark with nothing to wake. The lamp is the place for that.',
  };
  sayOne(lines[item] || 'That does not go there.', 'Wren');
  return true;
}

export function interact(verb, hs) {
  // Doors, stairs, and rings ignore a held item: they navigate or turn anyway.
  const navigates = ['door-shore', 'door-cottage', 'door-lighthouse', 'door-ground', 'stairs-up', 'stairs-down'].includes(hs.id);
  const isRing = hs.id.startsWith('ring-');
  if (G.held && !navigates && !isRing) {
    const item = G.held;
    if (useItemOn(item, hs)) G.held = null;
    return;
  }
  if (isRing) { turnRing(hs.id.slice(5)); return; }

  if (verb === 'Look') { hs.look(); return; }
  if (verb === 'Talk') {
    if (hs.id === 'bram') { talkToBram(); return; }
    if (hs.id === 'cat') { L.cat(); return; }
    sayOne('It has nothing to say, and says it beautifully.');
    return;
  }
  if (verb === 'Take') {
    if (hs.take) { hs.take(); return; }
    sfx.refuse();
    sayOne('That stays where it is.', 'Wren');
    return;
  }
  // Walk and Use both run the hotspot's sensible default action.
  hs.act();
}

export function labelFor(hs) {
  if (!hs) return '';
  if (hs.id.startsWith('ring-')) return ringLabel(hs.id.slice(5));
  if (G.held) {
    const itemName = ITEMS[G.held].name;
    if (['door-shore', 'door-cottage', 'door-lighthouse', 'door-ground', 'stairs-up', 'stairs-down'].includes(hs.id)) return hs.label;
    return `Use ${itemName} on ${hs.name}`;
  }
  if (G.verb === 'Look') return `Look at ${hs.name}`;
  if (G.verb === 'Talk') return hs.id === 'bram' || hs.id === 'cat' ? `Talk to ${hs.name}` : hs.label;
  if (G.verb === 'Take' && hs.take) return `Take ${hs.name}`;
  return hs.label;
}

function hs(id, name, label, rect, walkX, look, act, take = null) {
  return { id, name, label, rect, walkX, look, act, take };
}

export function hotspotsFor(scene) {
  const f = G.flags;
  if (scene === 'cottage') {
    const list = [
      hs('fireplace', 'Fireplace', 'Look at Fireplace', [60, 210, 150, 162], 200, L.fireplace, L.fireplace),
      hs('cat', 'Miso the Cat', 'Talk to Miso the Cat', [118, 382, 76, 30], 210, L.cat, L.cat),
      hs('window', 'Window', 'Look through Window', [300, 84, 150, 150], 375, L.window, L.window),
      hs('logbook', 'Logbook', 'Read Logbook', [512, 268, 80, 40], 552, L.logbook, L.logbook),
      hs('tin', "Biscuit Tin", 'Take a Biscuit', [644, 112, 68, 62], 680, L.tinLook, takeBiscuit, takeBiscuit),
      hs('bram', 'Bram', 'Talk to Bram', [660, 272, 104, 126], 640, L.bramLook, talkToBram),
      hs('door-shore', 'Cottage Door', 'Go to the Shore', [850, 230, 96, 144], 892, L.doorLook, () => gotoScene('shore', 150)),
    ];
    if (!has('key')) list.push(hs('key', 'Brass Key', 'Take Brass Key', [888, 118, 42, 52], 884, L.keyLook, takeKey, takeKey));
    return list;
  }
  if (scene === 'shore') {
    return [
      hs('sea', 'Sea', 'Look at the Sea', [0, 238, 760, 92], 400, L.seaLook, L.seaLook),
      hs('door-cottage', 'Cottage', 'Go to the Cottage', [24, 258, 122, 76], 150, () => sayOne('The cottage, firelit and dry. Bram is in there, knee and all.'), () => gotoScene('cottage', 860)),
      hs('signpost', 'Signpost', 'Read Signpost', [202, 286, 100, 62], 252, L.signLook, L.signLook),
      hs('boat', 'Rowboat', has('can') ? 'Look at Rowboat' : 'Take Oil Can', [316, 298, 168, 64], 400, L.boatLook,
        () => { if (!has('can')) takeCan(); else L.boatLook(); },
        () => { if (!has('can')) takeCan(); else sayOne('The can is already in your satchel.'); }),
      hs('pool', 'Tide Pool', f.crabGone ? (has('striker') ? 'Look at Tide Pool' : 'Take Flint Striker') : 'Look at Tide Pool', [520, 316, 200, 62], 618, L.poolLook,
        () => {
          if (!f.crabGone) { sfx.crab(); sayOne('The crab raises both claws. It is guarding the striker, and it is winning.', 'Wren'); }
          else if (!has('striker')) takeStriker();
          else L.poolLook();
        },
        () => {
          if (!f.crabGone) { sfx.refuse(); sayOne('The crab objects, in writing, with claws.', 'Wren'); }
          else if (!has('striker')) takeStriker();
          else sayOne('Nothing left to take but wet socks.');
        }),
      hs('door-lighthouse', 'Lighthouse Door', 'Enter the Lighthouse', [782, 280, 52, 54], 800, L.lighthouseLook, () => gotoScene('ground', 120)),
    ];
  }
  if (scene === 'ground') {
    const list = [
      hs('portraits', 'Portraits', 'Look at Portraits', [82, 76, 310, 126], 232, L.portraitsLook, L.portraitsLook),
      hs('door-ground', 'Shore Door', 'Go to the Shore', [20, 246, 70, 130], 84, () => sayOne('The door back out to the shore and the rain.'), () => gotoScene('shore', 800)),
      hs('barrels', 'Barrels', 'Look at Barrels', [420, 310, 188, 70], 500, L.barrelsLook, L.barrelsLook),
      hs('store', 'Oil-Store Door', f.storeUnlocked ? 'Look in Oil Store' : 'Open Oil-Store Door', [650, 192, 120, 184], 700, L.storeLook,
        () => {
          if (f.storeUnlocked) L.storeLook();
          else if (has('key')) unlockStore();
          else { sfx.refuse(); sayOne('Padlocked. The brass key hangs in the cottage, by the door.', 'Wren'); }
        }),
      hs('stairs-up', 'Stairs', 'Climb to the Lamp Room', [818, 232, 134, 146], 884, () => sayOne('Ninety-eight steps. Bram counted them often enough.'), () => gotoScene('lamp', 120)),
    ];
    // The drum sits inside the store door's rect: it is pushed last so the
    // reversed hit test finds it first when the store is open.
    if (f.storeUnlocked) list.push(hs('drum', 'Oil Drum', 'Fill Oil Can', [682, 270, 56, 100], 710, L.drumLook, fillCan));
    return list;
  }
  // Lamp room: ring bands are tested by distance from the lens centre.
  return [
    hs('stairs-down', 'Stairs', 'Go Downstairs', [20, 290, 96, 86], 90, () => sayOne('Down, carefully. The steps are worn into spoons.'), () => gotoScene('ground', 884)),
    hs('plaque', 'Rhyme Plaque', 'Read Rhyme Plaque', [784, 326, 158, 52], 858, L.plaqueLook, L.plaqueLook),
    hs('lamp', 'Great Lamp', f.lit ? 'Look at Great Lamp' : f.oiled ? 'Strike the Lamp' : 'Use Great Lamp', [386, 132, 188, 188], 480, L.lensLook,
      () => {
        if (f.lit) { L.lensLook(); return; }
        if (!f.oiled) { if (has('can')) pourOil(); else L.lensLook(); return; }
        if (has('striker')) strikeLamp();
        else sayOne('Oiled and ready, but no spark. The striker is at the tide pool.', 'Wren');
      }),
  ];
}

// Ring bands: the NEAREST band within ±16px of its radius wins, so a click
// between two bands turns the ring it is actually closest to.
export function ringAt(x, y) {
  if (G.scene !== 'lamp') return null;
  const dx = x - LENS.x;
  const dy = y - LENS.y;
  const d = Math.hypot(dx, dy);
  let best = null;
  let bestDist = Infinity;
  for (const name of ['sun', 'moon', 'star']) {
    const dist = Math.abs(d - LENS.radii[name]);
    if (dist <= 16 && dist < bestDist) { best = name; bestDist = dist; }
  }
  if (!best) return null;
  return { id: `ring-${best}`, name: RING_NAMES[best], label: ringLabel(best), rect: null, walkX: 480, look: L.lensLook, act: () => turnRing(best), take: null };
}

export function hitTest(x, y) {
  const ring = ringAt(x, y);
  if (ring) return ring;
  const list = hotspotsFor(G.scene);
  for (let i = list.length - 1; i >= 0; i--) {
    const [rx, ry, rw, rh] = list[i].rect;
    if (x >= rx && x <= rx + rw && y >= ry && y <= ry + rh) return list[i];
  }
  return null;
}
