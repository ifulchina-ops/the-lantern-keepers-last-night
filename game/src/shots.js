// Screenshot staging: ?shot=cover|shore|lamp|end boots the game into a
// true mid-story state — real flags, real satchel, a held dialogue line
// shown in full, and the cursor resting where its label tells the story.

import { G, give } from './state.js';
import { say } from './dialogue.js';

export function applyShot(name, ui) {
  G.started = true;
  G.startAt = performance.now() - 184000;
  G.clicks = 41;
  if (name === 'cover') {
    G.scene = 'cottage';
    G.flags.readLog = true;
    G.flags.bramLamp = true;
    G.flags.bramCrab = true;
    G.flags.tinOpened = true;
    give('key');
    give('biscuit');
    G.wren.x = 430;
    G.wren.tx = 430;
    G.verb = 'Look';
    ui.mouse = { x: 552, y: 288 };
    say([{ who: 'Bram', text: 'Crabs trade, Wren. A ship\'s biscuit will buy you that striker — they respect a biscuit.' }], { instant: true, hold: true });
  } else if (name === 'shore') {
    G.scene = 'shore';
    G.flags.readLog = true;
    G.flags.bramLamp = true;
    G.flags.bramCrab = true;
    G.flags.tinOpened = true;
    give('key');
    give('can');
    give('biscuit');
    G.held = 'biscuit';
    G.wren.x = 520;
    G.wren.tx = 520;
    ui.mouse = { x: 620, y: 344 };
    say([{ who: 'Wren', text: 'One biscuit, crab. Fair trade for a flint striker.' }], { instant: true, hold: true });
  } else if (name === 'lamp') {
    G.scene = 'lamp';
    Object.assign(G.flags, { readLog: true, bramLamp: true, bramCrab: true, tinOpened: true, crabGone: true, storeUnlocked: true, oiled: true, lit: true });
    give('key');
    give('can');
    give('striker');
    G.rings = { sun: 3, moon: 2, star: 0 };
    G.wren.x = 310;
    G.wren.tx = 310;
    ui.mouse = { x: 635, y: 226 };
    say([{ who: '', text: 'The lamp burns. Sun stands west, Star north — the Moon ring wants one more turn.' }], { instant: true, hold: true });
  } else if (name === 'end') {
    G.scene = 'lamp';
    Object.assign(G.flags, { readLog: true, bramLamp: true, bramCrab: true, tinOpened: true, crabGone: true, storeUnlocked: true, oiled: true, lit: true });
    give('key');
    give('can');
    give('striker');
    G.rings = { sun: 3, moon: 1, star: 0 };
    G.won = true;
    G.keepLooking = true;
    G.wonAt = G.startAt + 184000;
    G.wren.x = 310;
    G.wren.tx = 310;
    ui.mouse = { x: 480, y: 226 };
    say([{ who: '', text: 'The beam turns, the Meridian answers, and the reef goes back to being only a reef.' }], { instant: true, hold: true });
  }
}
