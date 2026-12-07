// The Lantern Keeper's Last Night — engine: input, walking, the verb bar
// and satchel, dialogue rendering, title and ending screens.
// R2: autosave with Continue, touch two-tap preview, a Sound toggle,
// a guide sparkle for the next step, a keeper grade, and a live-region
// status line that actually announces the objective.

import { G, W, H, SCENE_H, VERBS, ITEMS, WALK_SPEED, objective, hintText, resetGame, guideTarget, GUIDE_SCENE, keeperGrade, serializeSave, applySave, saveSignature, SAVE_KEY } from './state.js';
import { drawScene, SCENE_NAMES, LENS } from './scenes.js';
import { hitTest, interact, labelFor, hotspotsFor, touchTapAction } from './hotspots.js';
import { advanceDialogue, pickChoice, tickDialogue, sayOne } from './dialogue.js';
import { sfx, setAmbience, setMuted, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W * 2;
canvas.height = H * 2;
const statusEl = document.getElementById('status');

const ui = {
  mouse: { x: -100, y: -100 },
  hoverButton: null,
  choiceRects: [],
  beginRect: null,
  continueRect: null,
  againRect: null,
  keepRect: null,
  hintRect: null,
  soundRect: null,
  verbRects: [],
  slotRects: [],
  touchPreview: null, // hotspot id previewed by a first touch tap
  hasSave: false,
  lastSaveSig: '',
  lastObjective: '',
};

// ---------- storage (all guarded: storage may be unavailable) ----------
function storageGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function storageSet(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
function storageRemove(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } }

ui.hasSave = !!storageGet(SAVE_KEY);
setMuted(storageGet('lantern-keeper-muted') === '1');
let bestSecs = Number(storageGet('lantern-keeper-best')) || 0;

let shotMode = false; // screenshot staging must never write a real save

function autosave() {
  if (!G.started || shotMode) return;
  const sig = saveSignature();
  if (sig === ui.lastSaveSig) return;
  ui.lastSaveSig = sig;
  storageSet(SAVE_KEY, serializeSave());
  ui.hasSave = true;
}
function clearSave() {
  storageRemove(SAVE_KEY);
  ui.hasSave = false;
  ui.lastSaveSig = '';
}
function toggleMute() {
  setMuted(!isMuted());
  storageSet('lantern-keeper-muted', isMuted() ? '1' : '0');
  if (!isMuted()) sfx.click();
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  const w = Math.floor(W * scale);
  const h = Math.floor(H * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  const src = ev.touches && ev.touches[0] ? ev.touches[0] : (ev.changedTouches && ev.changedTouches[0]) || ev;
  return {
    x: ((src.clientX - r.left) / r.width) * W,
    y: ((src.clientY - r.top) / r.height) * H,
  };
}
function inRect(p, r) { return r && p.x >= r[0] && p.x <= r[0] + r[2] && p.y >= r[1] && p.y <= r[1] + r[3]; }

function walkTo(x, pending) {
  G.wren.tx = Math.max(28, Math.min(932, x));
  G.wren.walking = Math.abs(G.wren.tx - G.wren.x) > 4;
  G.pending = pending || null;
  if (!G.wren.walking && pending) {
    G.pending = null;
    interact(pending.verb, pending.hs);
  }
}

function sceneClick(p, verb) {
  const hs = hitTest(p.x, p.y);
  if (hs) {
    walkTo(hs.walkX, { verb, hs });
  } else {
    walkTo(p.x, null);
  }
}

function barClick(p) {
  for (let i = 0; i < ui.verbRects.length; i++) {
    if (inRect(p, ui.verbRects[i])) {
      G.verb = VERBS[i];
      sfx.click();
      return;
    }
  }
  for (let i = 0; i < ui.slotRects.length; i++) {
    if (inRect(p, ui.slotRects[i])) {
      const id = G.inv[i];
      if (id) {
        G.held = G.held === id ? null : id;
        sfx.click();
        if (G.held) sayOne(`${ITEMS[id].name} — ${id === 'can' && G.flags.canFull ? 'brimming with lamp oil.' : ITEMS[id].blurb}`);
      }
      return;
    }
  }
}

function startNight(continueSave) {
  if (continueSave) {
    if (!applySave(storageGet(SAVE_KEY))) { ui.hasSave = false; return; }
    ui.lastSaveSig = saveSignature();
  } else {
    resetGame();
    clearSave();
  }
  G.started = true;
  setAmbience(G.scene);
  sfx.click();
  if (!continueSave) {
    sayOne('The storm took the great lamp an hour past dusk. The Meridian is feeling for the channel — and the reef is patient.', '');
  } else {
    sayOne('The night resumes where you left it. The Meridian has not waited, but the reef is still patient.', '');
  }
}

function handlePress(p, isTouch) {
  ui.mouse = p;
  G.clicks += 1;
  if (!G.started) {
    if (ui.hasSave && inRect(p, ui.continueRect)) { startNight(true); return; }
    if (inRect(p, ui.beginRect)) startNight(false);
    return;
  }
  if (G.won && !G.keepLooking && !G.dialogue) {
    if (inRect(p, ui.againRect)) { resetGame(); clearSave(); sfx.click(); return; }
    if (inRect(p, ui.keepRect)) { G.keepLooking = true; sfx.click(); return; }
    return;
  }
  if (G.dialogue) {
    for (let i = 0; i < ui.choiceRects.length; i++) {
      if (inRect(p, ui.choiceRects[i])) { pickChoice(i); return; }
    }
    advanceDialogue();
    return;
  }
  if (inRect(p, ui.soundRect)) { toggleMute(); return; }
  if (inRect(p, ui.hintRect)) {
    G.hintsUsed += 1;
    sfx.click();
    sayOne(hintText(), 'Hint');
    return;
  }
  if (p.y >= SCENE_H) { ui.touchPreview = null; barClick(p); return; }
  // Touch: first tap on a hotspot only previews its label (no hover on
  // touch screens); a second tap on the same hotspot acts.
  if (isTouch) {
    const hs = hitTest(p.x, p.y);
    const action = touchTapAction(ui.touchPreview, hs ? hs.id : null);
    if (action === 'preview') {
      ui.touchPreview = hs.id;
      sfx.click();
      return;
    }
    ui.touchPreview = null;
  }
  sceneClick(p, G.verb);
}

canvas.addEventListener('mousemove', (ev) => { ui.mouse = toGame(ev); });
canvas.addEventListener('contextmenu', (ev) => {
  ev.preventDefault();
  if (!G.started || G.dialogue) return;
  const p = toGame(ev);
  if (p.y < SCENE_H) sceneClick(p, 'Look');
});
canvas.addEventListener('mousedown', (ev) => handlePress(toGame(ev), false));
canvas.addEventListener('touchstart', (ev) => {
  ev.preventDefault();
  handlePress(toGame(ev), true);
}, { passive: false });
canvas.addEventListener('touchmove', (ev) => {
  ev.preventDefault();
  ui.mouse = toGame(ev);
}, { passive: false });

window.addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (k === 'm' || k === 'M') { toggleMute(); return; }
  if (!G.started) {
    if (k === ' ' || k === 'Enter') startNight(ui.hasSave);
    return;
  }
  if (k === ' ') {
    ev.preventDefault();
    if (G.dialogue) advanceDialogue();
    return;
  }
  if (G.dialogue) {
    if (k >= '1' && k <= '9' && G.dialogue.choices) pickChoice(Number(k) - 1);
    return;
  }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') walkTo(G.wren.x - 90, null);
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') walkTo(G.wren.x + 90, null);
  else if (k === 'q' || k === 'Q') {
    const i = VERBS.indexOf(G.verb);
    G.verb = VERBS[(i + 1) % VERBS.length];
    sfx.click();
  } else if (k === 'e' || k === 'E') {
    const list = hotspotsFor(G.scene);
    let best = null;
    let bestD = Infinity;
    for (const h of list) {
      const d = Math.abs(h.walkX - G.wren.x);
      if (d < bestD) { bestD = d; best = h; }
    }
    if (best) walkTo(best.walkX, { verb: G.verb, hs: best });
  } else if (k === 'h' || k === 'H') {
    G.hintsUsed += 1;
    sayOne(hintText(), 'Hint');
  } else if (k === 'Escape') {
    G.held = null;
    ui.touchPreview = null;
  } else if (k >= '1' && k <= '6') {
    const id = G.inv[Number(k) - 1];
    if (id) G.held = G.held === id ? null : id;
  }
});

// ---------- drawing helpers ----------

function rr(c, x, y, w, h, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function txt(c, str, x, y, size, color, align = 'center', weight = '600') {
  c.fillStyle = color;
  c.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
}
function wrap(c, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const trial = line ? `${line} ${w}` : w;
    if (c.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function drawItemIcon(c, id, x, y) {
  c.save();
  c.translate(x, y);
  if (id === 'key') {
    c.strokeStyle = '#e8c96a';
    c.lineWidth = 4;
    c.beginPath(); c.arc(-6, -6, 7, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#e8c96a';
    c.fillRect(-2, -2, 16, 4);
    c.fillRect(9, 2, 4, 7);
  } else if (id === 'biscuit') {
    c.fillStyle = '#d9a95c';
    c.beginPath(); c.arc(0, 0, 12, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#b9823c';
    for (const [dx, dy] of [[-5, -3], [4, -5], [0, 4], [6, 3], [-3, 6]]) {
      c.beginPath(); c.arc(dx, dy, 1.8, 0, Math.PI * 2); c.fill();
    }
  } else if (id === 'can') {
    c.fillStyle = '#8a8f96';
    c.fillRect(-9, -8, 18, 20);
    c.fillRect(-4, -14, 8, 6);
    c.fillStyle = G.flags.canFull ? '#f5c95c' : '#5c6066';
    c.fillRect(-9, 6, 18, 6);
    txt(c, 'OIL', 0, 1, 8, '#2c3547');
  } else if (id === 'striker') {
    c.save();
    c.rotate(-0.5);
    c.fillStyle = '#e8c96a';
    c.fillRect(-13, -3, 24, 6);
    c.fillStyle = '#9aa3ad';
    c.beginPath();
    c.moveTo(10, -6); c.lineTo(19, 0); c.lineTo(10, 6);
    c.closePath(); c.fill();
    c.restore();
  }
  c.restore();
}

function drawBar(c) {
  rr(c, 0, SCENE_H, W, H - SCENE_H, 0, '#141a26');
  c.fillStyle = '#2c3547';
  c.fillRect(0, SCENE_H, W, 2);
  // Verbs.
  ui.verbRects = [];
  VERBS.forEach((v, i) => {
    const x = 16 + i * 66;
    const r = [x, SCENE_H + 14, 60, 32];
    ui.verbRects.push(r);
    const active = G.verb === v;
    rr(c, r[0], r[1], r[2], r[3], 7, active ? '#e8b93c' : '#232c3d');
    txt(c, v, x + 30, r[1] + 16, 14, active ? '#141a26' : '#c9d6ea');
  });
  txt(c, G.held ? `Holding: ${ITEMS[G.held].name}` : 'Verbs — or right-click to look', 16, SCENE_H + 62, 12, '#8fa3c0', 'left');
  txt(c, 'Keys: ←/→ walk · E act · Q verb · 1–6 satchel · H hint · M sound', 16, SCENE_H + 82, 11, '#5f7089', 'left');
  // Satchel.
  txt(c, 'SATCHEL', 380, SCENE_H + 24, 11, '#8fa3c0', 'left');
  ui.slotRects = [];
  for (let i = 0; i < 6; i++) {
    const x = 380 + i * 58;
    const r = [x, SCENE_H + 34, 50, 50];
    ui.slotRects.push(r);
    const id = G.inv[i];
    const held = id && G.held === id;
    rr(c, r[0], r[1], r[2], r[3], 8, held ? '#4a3d1a' : '#1d2636');
    c.strokeStyle = held ? '#e8b93c' : '#2c3547';
    c.lineWidth = held ? 2.5 : 1.5;
    c.beginPath(); c.roundRect(r[0], r[1], r[2], r[3], 8); c.stroke();
    if (id) {
      drawItemIcon(c, id, x + 25, r[1] + 20);
      txt(c, id === 'can' && G.flags.canFull ? 'Oil Can+' : ITEMS[id].name.split(' ').pop(), x + 25, r[1] + 41, 9, '#c9d6ea');
    }
  }
  // Objective reminder at the right of the bar.
  txt(c, 'Click the scene to walk and act.', 944, SCENE_H + 62, 12, '#8fa3c0', 'right');
  txt(c, 'Touch: tap once to preview, again to act.', 944, SCENE_H + 82, 11, '#5f7089', 'right');
}

function drawTopBar(c) {
  // Objective, top-left.
  rr(c, 10, 8, 520, 30, 8, 'rgba(10,15,26,0.72)');
  txt(c, `✦ ${objective()}`, 22, 23, 13.5, '#f3e2c7', 'left');
  // Scene name + Sound + Hint, top-right.
  rr(c, 538, 8, 412, 30, 8, 'rgba(10,15,26,0.72)');
  txt(c, SCENE_NAMES[G.scene], 550, 23, 13.5, '#c9d6ea', 'left');
  ui.soundRect = [800, 12, 62, 22];
  rr(c, ui.soundRect[0], ui.soundRect[1], ui.soundRect[2], ui.soundRect[3], 6, isMuted() ? '#232c3d' : '#e8b93c');
  txt(c, isMuted() ? 'Muted' : 'Sound', 831, 23, 12, isMuted() ? '#c9d6ea' : '#141a26');
  ui.hintRect = [868, 12, 66, 22];
  rr(c, ui.hintRect[0], ui.hintRect[1], ui.hintRect[2], ui.hintRect[3], 6, '#e8b93c');
  txt(c, 'Hint', 901, 23, 13, '#141a26');
}

function drawDialogue(c) {
  const d = G.dialogue;
  ui.choiceRects = [];
  if (!d) return;
  const line = d.lines[d.idx];
  const shownText = line.text.slice(0, Math.floor(d.shown));
  const panelY = SCENE_H - 84;
  rr(c, 12, panelY, W - 24, 80, 10, 'rgba(10,15,26,0.92)');
  c.strokeStyle = '#e8b93c';
  c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(12, panelY, W - 24, 80, 10); c.stroke();
  // Portrait.
  const px = 52, py = panelY + 40;
  c.fillStyle = '#232c3d';
  c.beginPath(); c.arc(px, py, 26, 0, Math.PI * 2); c.fill();
  if (line.who === 'Bram') {
    c.fillStyle = '#e0b48c';
    c.beginPath(); c.arc(px, py - 6, 11, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#cfd4da';
    c.beginPath();
    c.moveTo(px - 9, py - 2); c.lineTo(px + 9, py - 2); c.lineTo(px + 4, py + 14); c.lineTo(px - 4, py + 14);
    c.closePath(); c.fill();
  } else if (line.who === 'Wren') {
    c.fillStyle = '#e8c39a';
    c.beginPath(); c.arc(px, py - 2, 11, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e8b93c';
    c.fillRect(px - 15, py - 14, 30, 5);
    c.beginPath();
    c.moveTo(px - 10, py - 14); c.lineTo(px + 10, py - 14); c.lineTo(px + 6, py - 22); c.lineTo(px - 6, py - 22);
    c.closePath(); c.fill();
  } else {
    txt(c, '✦', px, py, 22, '#e8b93c');
  }
  // Name and text — always left aligned, narrator lines included.
  let textX = 92;
  if (line.who) {
    txt(c, line.who, textX, panelY + 18, 14, '#e8b93c', 'left', '700');
  }
  c.font = "600 16px Georgia, 'Times New Roman', serif";
  const lines = wrap(c, shownText, W - 150);
  lines.slice(0, 3).forEach((ln, i) => {
    txt(c, ln, textX, panelY + (line.who ? 40 : 30) + i * 19, 16, '#eef3fa', 'left');
  });
  const full = d.shown >= line.text.length;
  if (full && !d.choices) txt(c, '▾ click', W - 60, panelY + 64, 12, '#8fa3c0');
  if (full && d.choices) {
    d.choices.forEach((ch, i) => {
      const r = [92, panelY - 8 - (d.choices.length - i) * 30, 470, 26];
      ui.choiceRects.push(r);
      const hover = inRect(ui.mouse, r);
      rr(c, r[0], r[1], r[2], r[3], 7, hover ? '#e8b93c' : 'rgba(20,26,38,0.95)');
      txt(c, `${i + 1}. ${ch.label}`, r[0] + 12, r[1] + 13, 14, hover ? '#141a26' : '#eef3fa', 'left');
    });
  }
}

// First hop toward a scene: which door/stair hotspot to sparkle when the
// guide target lives in another scene.
function doorToward(from, to) {
  if (from === to) return null;
  if (from === 'cottage') return 'door-shore';
  if (from === 'shore') return to === 'cottage' ? 'door-cottage' : 'door-lighthouse';
  if (from === 'ground') return to === 'lamp' ? 'stairs-up' : 'door-ground';
  return 'stairs-down'; // lamp -> anywhere goes down first
}

function drawGuide(c) {
  if (!G.started || G.dialogue || G.won) return;
  const target = guideTarget();
  if (!target) return;
  const targetScene = GUIDE_SCENE[target];
  const wantId = targetScene === G.scene ? target : doorToward(G.scene, targetScene);
  if (!wantId) return;
  const hs = hotspotsFor(G.scene).find((h) => h.id === wantId);
  if (!hs || !hs.rect) return;
  const [rx, ry, rw, rh] = hs.rect;
  const cx = rx + rw / 2;
  const cy = Math.max(52, ry - 14 + Math.sin(G.time * 3) * 3);
  const pulse = 0.65 + 0.35 * Math.sin(G.time * 4);
  c.save();
  c.globalAlpha = pulse;
  c.fillStyle = '#ffd97a';
  c.beginPath();
  c.moveTo(cx, cy - 9);
  c.lineTo(cx + 5, cy);
  c.lineTo(cx, cy + 9);
  c.lineTo(cx - 5, cy);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(255,217,122,0.7)';
  c.lineWidth = 1.5;
  c.beginPath(); c.arc(cx, cy, 12 + Math.sin(G.time * 4) * 2, 0, Math.PI * 2); c.stroke();
  c.restore();
}

function drawHover(c) {
  // A held (staged) dialogue still shows its hover label for screenshots.
  if (!G.started || (G.dialogue && !G.dialogue.hold)) { G.hover = null; return; }
  const p = ui.mouse;
  if (p.y >= SCENE_H) { G.hover = null; return; }
  const hs = hitTest(p.x, p.y);
  G.hover = hs;
  if (!hs) return;
  // Dashed highlight.
  c.strokeStyle = 'rgba(232,185,60,0.9)';
  c.lineWidth = 2;
  c.setLineDash([6, 4]);
  if (hs.id.startsWith('ring-')) {
    const r = LENS.radii[hs.id.slice(5)];
    c.beginPath(); c.arc(LENS.x, LENS.y, r, 0, Math.PI * 2); c.stroke();
  } else if (hs.rect) {
    c.strokeRect(hs.rect[0], hs.rect[1], hs.rect[2], hs.rect[3]);
  }
  c.setLineDash([]);
  // Label pill near the cursor. A touch preview pins the pill above the
  // hotspot so a finger never hides what it is about to tap.
  const label = labelFor(hs);
  c.font = "700 15px Georgia, 'Times New Roman', serif";
  const w = c.measureText(label).width + 22;
  // A touch preview pins the pill above the hotspot itself, clear of the
  // finger that tapped it; mouse hover keeps the pill by the cursor.
  const pinned = ui.touchPreview === hs.id && hs.rect;
  const anchorX = pinned ? hs.rect[0] + hs.rect[2] / 2 : p.x;
  const anchorY = pinned ? hs.rect[1] : p.y;
  const lx = Math.max(8, Math.min(W - w - 8, anchorX - w / 2));
  const ly = Math.max(46, anchorY - 44);
  rr(c, lx, ly, w, 26, 13, 'rgba(10,15,26,0.92)');
  c.strokeStyle = '#e8b93c';
  c.lineWidth = 1.2;
  c.beginPath(); c.roundRect(lx, ly, w, 26, 13); c.stroke();
  txt(c, label, lx + w / 2, ly + 13, 15, '#f3e2c7');
  canvas.style.cursor = 'pointer';
}

function drawTitle(c) {
  drawScene(c);
  c.fillStyle = 'rgba(6,10,20,0.62)';
  c.fillRect(0, 0, W, H);
  txt(c, "THE LANTERN KEEPER'S", 480, 120, 44, '#f3e2c7', 'center', '700');
  txt(c, 'LAST NIGHT', 480, 168, 44, '#e8b93c', 'center', '700');
  txt(c, 'A point and click adventure', 480, 204, 17, '#c9d6ea');
  const story = [
    'The storm took the great lamp an hour past dusk.',
    'The ship Meridian is feeling for the channel, and the reef is patient.',
    'You are Wren, the keeper\'s apprentice. Relight the light.',
  ];
  story.forEach((s, i) => txt(c, s, 480, 244 + i * 24, 16, '#eef3fa'));
  if (ui.hasSave) {
    ui.continueRect = [300, 336, 170, 46];
    ui.beginRect = [490, 336, 170, 46];
    const hovC = inRect(ui.mouse, ui.continueRect);
    rr(c, ui.continueRect[0], ui.continueRect[1], ui.continueRect[2], ui.continueRect[3], 10, hovC ? '#f5c95c' : '#e8b93c');
    txt(c, 'Continue', 385, 359, 19, '#141a26', 'center', '700');
    const hovB = inRect(ui.mouse, ui.beginRect);
    rr(c, ui.beginRect[0], ui.beginRect[1], ui.beginRect[2], ui.beginRect[3], 10, hovB ? '#3a4a66' : '#232c3d');
    txt(c, 'New Night', 575, 359, 19, '#eef3fa', 'center', '700');
  } else {
    ui.continueRect = null;
    ui.beginRect = [390, 336, 180, 46];
    const hover = inRect(ui.mouse, ui.beginRect);
    rr(c, ui.beginRect[0], ui.beginRect[1], ui.beginRect[2], ui.beginRect[3], 10, hover ? '#f5c95c' : '#e8b93c');
    txt(c, 'Begin the Night', 480, 359, 19, '#141a26', 'center', '700');
  }
  const how = [
    'Click to walk · click things to act · right-click looks · touch: tap twice',
    'Pick a verb, hold a satchel item, then click where it belongs',
    'Keyboard: ←/→ walk · E act · Q verb · 1–6 satchel · H hint · M sound',
  ];
  how.forEach((s, i) => txt(c, s, 480, 416 + i * 21, 13.5, '#9fb2cc'));
}

function drawEnding(c) {
  c.fillStyle = 'rgba(6,10,20,0.55)';
  c.fillRect(0, 0, W, H);
  rr(c, 250, 110, 460, 320, 14, 'rgba(14,20,34,0.96)');
  c.strokeStyle = '#e8b93c';
  c.lineWidth = 2;
  c.beginPath(); c.roundRect(250, 110, 460, 320, 14); c.stroke();
  txt(c, 'THE LIGHT IS TURNING', 480, 152, 26, '#f3e2c7', 'center', '700');
  txt(c, 'The Meridian rides safe in the channel,', 480, 186, 16, '#eef3fa');
  txt(c, 'and Bram\'s lamp burns on without him — this once.', 480, 210, 16, '#eef3fa');
  const secs = Math.max(0, Math.round(((G.wonAt || performance.now()) - G.startAt) / 1000));
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  const kg = keeperGrade(secs, G.hintsUsed, G.clicks);
  txt(c, `Keeper Grade ${kg.grade}`, 480, 248, 22, '#e8b93c', 'center', '700');
  txt(c, `Time ${mm}:${ss}   ·   Clicks ${G.clicks}   ·   Hints ${G.hintsUsed}`, 480, 276, 16, '#e8b93c');
  if (bestSecs && secs >= bestSecs) {
    const bm = String(Math.floor(bestSecs / 60)).padStart(2, '0');
    const bs = String(bestSecs % 60).padStart(2, '0');
    txt(c, `Best night: ${bm}:${bs}`, 480, 298, 13, '#8fa3c0');
  }
  txt(c, kg.line, 480, 322, 14.5, '#c9d6ea');
  ui.againRect = [300, 342, 160, 42];
  ui.keepRect = [500, 342, 160, 42];
  rr(c, ui.againRect[0], ui.againRect[1], 160, 42, 9, inRect(ui.mouse, ui.againRect) ? '#f5c95c' : '#e8b93c');
  txt(c, 'Play Again', 380, 363, 16, '#141a26', 'center', '700');
  rr(c, ui.keepRect[0], ui.keepRect[1], 160, 42, 9, inRect(ui.mouse, ui.keepRect) ? '#3a4a66' : '#232c3d');
  txt(c, 'Keep Looking', 580, 363, 16, '#eef3fa', 'center', '700');
}

// ---------- main loop ----------

let last = performance.now();
let bestRecordedFor = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  if (G.flags.lit && G.won) G.beamAngle += dt * 0.5;
  else if (G.flags.lit) G.beamAngle += dt * 0.12;

  // Walking.
  const w = G.wren;
  if (w.walking) {
    const dx = w.tx - w.x;
    const step = WALK_SPEED * dt;
    w.face = dx >= 0 ? 1 : -1;
    w.step += dt;
    if (Math.abs(dx) <= step) {
      w.x = w.tx;
      w.walking = false;
      const p = G.pending;
      G.pending = null;
      if (p) interact(p.verb, p.hs);
    } else {
      w.x += Math.sign(dx) * step;
    }
  }
  tickDialogue(dt);
  autosave();
  if (!shotMode && G.won && G.wonAt && bestRecordedFor !== G.wonAt) {
    bestRecordedFor = G.wonAt;
    const secs = Math.max(0, Math.round((G.wonAt - G.startAt) / 1000));
    if (!bestSecs || secs < bestSecs) {
      bestSecs = secs;
      storageSet('lantern-keeper-best', String(secs));
    }
  }
  // Announce objective changes to assistive tech via the live region.
  if (statusEl && G.started) {
    const o = objective();
    if (o !== ui.lastObjective) {
      ui.lastObjective = o;
      statusEl.textContent = o;
    }
  }

  ctx.setTransform(2, 0, 0, 2, 0, 0);
  canvas.style.cursor = 'default';
  if (!G.started) {
    drawTitle(ctx);
  } else {
    drawScene(ctx);
    drawGuide(ctx);
    drawHover(ctx);
    drawTopBar(ctx);
    drawBar(ctx);
    drawDialogue(ctx);
    if (G.won && !G.keepLooking && !G.dialogue) drawEnding(ctx);
  }
  requestAnimationFrame(frame);
}

// Screenshot staging + a read-only hook for automated playtests.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) { shotMode = true; applyShot(shot, ui); }
window.lanternKeeper = { state: G, ui };

requestAnimationFrame(frame);
