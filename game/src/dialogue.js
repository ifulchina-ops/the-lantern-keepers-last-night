// Dialogue: a small queue of spoken lines with a typewriter reveal,
// optional choices (Bram's conversation), and one-line narration.

import { G } from './state.js';
import { sfx } from './audio.js';

const CHARS_PER_SEC = 55;

export function say(lines, opts = {}) {
  const norm = lines.map((l) => (typeof l === 'string' ? { who: '', text: l } : l));
  G.dialogue = {
    lines: norm,
    idx: 0,
    shown: opts.instant ? norm[0].text.length : 0,
    choices: opts.choices || null,
    onDone: opts.onDone || null,
    hold: !!opts.hold, // screenshot staging: never auto-advance
  };
  if (!opts.instant) sfx.click();
}

export function sayOne(text, who = '') {
  say([{ who, text }]);
}

// Returns true when the click/space was consumed by the dialogue.
export function advanceDialogue() {
  const d = G.dialogue;
  if (!d) return false;
  const line = d.lines[d.idx];
  if (d.shown < line.text.length) {
    d.shown = line.text.length;
    return true;
  }
  if (d.idx < d.lines.length - 1) {
    d.idx += 1;
    d.shown = 0;
    return true;
  }
  if (d.choices) return true; // wait for a choice click
  const done = d.onDone;
  G.dialogue = null;
  if (done) done();
  return true;
}

export function pickChoice(i) {
  const d = G.dialogue;
  if (!d || !d.choices || !d.choices[i]) return;
  const choice = d.choices[i];
  G.dialogue = null;
  sfx.click();
  if (choice.run) choice.run();
}

export function tickDialogue(dt) {
  const d = G.dialogue;
  if (!d || d.hold) return;
  const line = d.lines[d.idx];
  if (d.shown < line.text.length) {
    d.shown = Math.min(line.text.length, d.shown + CHARS_PER_SEC * dt);
  }
}

// Bram's branching conversation. Flags make him remember what was asked.
export function talkToBram() {
  const f = G.flags;
  const opening = f.bramLamp
    ? [{ who: 'Bram', text: 'Still here, Wren? The Meridian will not wait for the tide.' }]
    : [
        { who: 'Bram', text: 'Mind the cat. And mind that knee of mine — ninety-eight steps say no tonight.' },
        { who: 'Wren', text: 'Then the lamp is mine to light. Tell me what it needs.' },
      ];
  const choices = [
    {
      label: 'What happened to the lamp?',
      run() {
        f.bramLamp = true;
        say([
          { who: 'Bram', text: 'Storm took her an hour past dusk. Burner drowned, wick cold, and the oil drum up there is dry as a sermon.' },
          { who: 'Bram', text: 'She wants two things: fresh oil, and a spark. The logbook says it plainer than I can.' },
        ], { onDone: () => talkToBram() });
      },
    },
    {
      label: 'Where is the flint striker?',
      run() {
        f.bramLamp = true;
        f.bramCrab = true;
        say([
          { who: 'Bram', text: 'Dropped it at the tide pool this morning, fool that I am. A crab has taken a shine to it.' },
          { who: 'Bram', text: 'Crabs trade, Wren. A ship\'s biscuit from the tin will buy you that striker — they respect a biscuit.' },
        ], { onDone: () => talkToBram() });
      },
    },
    {
      label: 'How do the lens rings turn?',
      run() {
        f.bramLamp = true;
        say([
          { who: 'Bram', text: 'Three rings around the lens, each turns a quarter at a click. The rhyme in the logbook sets them.' },
          { who: 'Bram', text: 'Sun to the sea in the west, Moon to the shore in the east, Star to the sky in the north. Light first, mind — rings mean nothing dark.' },
        ], { onDone: () => talkToBram() });
      },
    },
    {
      label: "I'm going. Rest that knee.",
      run() {
        say([{ who: 'Bram', text: 'Go on, then. And Wren — bring my light back.' }]);
      },
    },
  ];
  say(opening, { choices });
}
