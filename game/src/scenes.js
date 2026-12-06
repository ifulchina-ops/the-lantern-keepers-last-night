// Scene painting: every backdrop and character is drawn live on canvas.
// Four scenes — cottage, shore, lighthouse ground floor, lamp room —
// plus Wren, Bram, the cat, the crab, and the approaching Meridian.

import { G, W, SCENE_H, shipProgress, ringsSolved } from './state.js';

export const LENS = { x: 480, y: 226, radii: { sun: 130, moon: 155, star: 180 } };

function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function circ(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
function poly(c, pts, fill) {
  c.fillStyle = fill; c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fill();
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function text(c, str, x, y, size, color, align = 'center', weight = '600') {
  c.fillStyle = color;
  c.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
}

// The Meridian: a small ship whose masthead light creeps shoreward.
export function drawShip(c, x, y, s, lit) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  poly(c, [[-46, 0], [46, 0], [34, 12], [-34, 12]], '#1c2438');
  rect(c, -3, -34, 5, 34, '#141b2c');
  poly(c, [[2, -32], [2, -6], [26, -6]], '#2a3550');
  poly(c, [[-4, -30], [-4, -8], [-22, -8]], '#232f49');
  const bob = Math.sin(G.time * 1.4) * 1.5;
  c.translate(0, bob);
  circ(c, 0, -38, 3, lit ? '#ffe9a8' : '#ffd97a');
  if (lit) {
    const g = c.createRadialGradient(0, -38, 0, 0, -38, 26);
    g.addColorStop(0, 'rgba(255,233,168,0.5)');
    g.addColorStop(1, 'rgba(255,233,168,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, -38, 26, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function drawSea(c, horizonY) {
  rect(c, 0, horizonY, W, SCENE_H - horizonY, grad(c, 0, horizonY, 0, SCENE_H, [[0, '#16283f'], [1, '#0a1626']]));
  c.strokeStyle = 'rgba(160,200,235,0.35)';
  c.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = horizonY + 14 + i * 16;
    c.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const yy = y + Math.sin(x * 0.02 + G.time * 1.6 + i) * 2.5;
      if (x === 0) c.moveTo(x, yy); else c.lineTo(x, yy);
    }
    c.stroke();
  }
  // Foam flecks.
  c.fillStyle = 'rgba(220,240,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173 + Math.sin(G.time + i) * 8) % W;
    const y = horizonY + 10 + ((i * 53) % 90);
    c.fillRect(x, y, 7, 2);
  }
}

function nightSky(c, h) {
  rect(c, 0, 0, W, h, grad(c, 0, 0, 0, h, [[0, '#0b1226'], [0.7, '#16233f'], [1, '#1d2f4d']]));
  c.fillStyle = 'rgba(230,240,255,0.8)';
  for (let i = 0; i < 60; i++) {
    const x = (i * 137) % W;
    const y = (i * 61) % (h - 40);
    const tw = 0.5 + 0.5 * Math.sin(G.time * 2 + i * 1.7);
    c.globalAlpha = 0.35 + 0.5 * tw;
    c.fillRect(x, y, 2, 2);
  }
  c.globalAlpha = 1;
  circ(c, 848, 58, 26, '#e8eef7');
  circ(c, 838, 50, 22, '#101c33');
  // Storm clouds drifting.
  c.fillStyle = 'rgba(16,24,42,0.85)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 260 + G.time * 12) % (W + 240)) - 120;
    c.beginPath();
    c.ellipse(x, 34 + (i % 3) * 16, 90, 20, 0, 0, Math.PI * 2);
    c.fill();
  }
}

export function drawWren(c) {
  const { x, face, walking, step } = G.wren;
  const y = 398;
  const bob = walking ? Math.abs(Math.sin(step * 9)) * 3 : Math.sin(G.time * 2) * 0.8;
  c.save();
  c.translate(x, y - bob);
  c.scale(face, 1);
  // Shadow.
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath(); c.ellipse(0, bob + 2, 20, 5, 0, 0, Math.PI * 2); c.fill();
  // Boots and legs.
  const legSwing = walking ? Math.sin(step * 9) * 7 : 0;
  rect(c, -7 + legSwing * 0.4, -26, 6, 24, '#3a2c22');
  rect(c, 2 - legSwing * 0.4, -26, 6, 24, '#3a2c22');
  rect(c, -9 + legSwing * 0.4, -4, 10, 5, '#241a12');
  rect(c, 0 - legSwing * 0.4, -4, 10, 5, '#241a12');
  // Yellow raincoat.
  poly(c, [[-13, -58], [13, -58], [17, -24], [-17, -24]], '#e8b93c');
  rect(c, -13, -58, 26, 6, '#d9a92e');
  rect(c, -2, -58, 4, 34, '#c99a26');
  // Arm holding the lantern out front.
  rect(c, 10, -52, 16, 6, '#e8b93c');
  circ(c, 27, -49, 4, '#e8c39a');
  // Lantern with a warm glow.
  const flick = 0.85 + 0.15 * Math.sin(G.time * 11);
  const g = c.createRadialGradient(31, -38, 0, 31, -38, 52 * flick);
  g.addColorStop(0, 'rgba(255,214,120,0.55)');
  g.addColorStop(1, 'rgba(255,214,120,0)');
  c.fillStyle = g;
  c.beginPath(); c.arc(31, -38, 52 * flick, 0, Math.PI * 2); c.fill();
  rect(c, 25, -50, 12, 3, '#5a4632');
  rect(c, 24, -47, 14, 18, '#6b543c');
  rect(c, 27, -44, 8, 12, '#ffd97a');
  // Head and sou'wester hat.
  circ(c, 0, -68, 10, '#e8c39a');
  poly(c, [[-16, -74], [16, -74], [10, -84], [-10, -84]], '#e8b93c');
  rect(c, -18, -76, 36, 4, '#d9a92e');
  circ(c, 5, -67, 1.6, '#26303f');
  c.restore();
}

function drawBram(c) {
  const x = 712, y = 398;
  // Armchair.
  rect(c, x - 38, y - 108, 76, 84, '#5c3a2e');
  rect(c, x - 44, y - 52, 16, 52, '#4c2f24');
  rect(c, x + 28, y - 52, 16, 52, '#4c2f24');
  rect(c, x - 38, y - 108, 76, 12, '#6b4536');
  // Bram: grey beard, sweater, blanket over the bad knee.
  circ(c, x, y - 118, 15, '#e0b48c');
  poly(c, [[x - 13, y - 112], [x + 13, y - 112], [x + 6, y - 88], [x - 6, y - 88]], '#cfd4da');
  rect(c, x - 20, y - 100, 40, 44, '#33506b');
  rect(c, x - 24, y - 58, 48, 34, '#7a4a3a');
  rect(c, x - 24, y - 58, 48, 6, '#8a5a48');
  circ(c, x - 5, y - 121, 2, '#26303f');
  circ(c, x + 6, y - 121, 2, '#26303f');
  c.strokeStyle = '#8a8f96';
  c.lineWidth = 3;
  c.beginPath(); c.arc(x, y - 132, 14, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
}

function drawCat(c, x, y) {
  const tail = Math.sin(G.time * 1.8) * 4;
  c.fillStyle = '#2c2c34';
  c.beginPath(); c.ellipse(x, y, 24, 11, 0, 0, Math.PI * 2); c.fill();
  circ(c, x + 20, y - 6, 9, '#2c2c34');
  poly(c, [[x + 13, y - 13], [x + 17, y - 20], [x + 19, y - 12]], '#2c2c34');
  poly(c, [[x + 21, y - 13], [x + 25, y - 20], [x + 27, y - 12]], '#2c2c34');
  c.strokeStyle = '#2c2c34';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(x - 22, y - 2);
  c.quadraticCurveTo(x - 34, y - 10, x - 30 + tail, y - 20);
  c.stroke();
  circ(c, x + 23, y - 7, 1.8, '#ffd97a');
}

function drawCrab(c, x, y) {
  const scuttle = Math.sin(G.time * 3) * 3;
  c.save();
  c.translate(x + scuttle, y);
  c.fillStyle = '#c65b3a';
  c.beginPath(); c.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2); c.fill();
  circ(c, -24, -8, 8, '#d96f47');
  circ(c, 24, -8, 8, '#d96f47');
  c.strokeStyle = '#a34a2e';
  c.lineWidth = 3;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(s * 14, 6 + i * 2);
      c.lineTo(s * (26 + i * 3), 12 + i * 3);
      c.stroke();
    }
  }
  circ(c, -6, -12, 3, '#f3e2c7');
  circ(c, 6, -12, 3, '#f3e2c7');
  circ(c, -6, -12, 1.4, '#26303f');
  circ(c, 6, -12, 1.4, '#26303f');
  c.restore();
}

function drawCottage(c) {
  rect(c, 0, 0, W, SCENE_H, grad(c, 0, 0, 0, SCENE_H, [[0, '#3d2c20'], [1, '#2a1e15']]));
  // Floorboards.
  rect(c, 0, 372, W, 60, '#241812');
  c.strokeStyle = 'rgba(0,0,0,0.4)';
  c.lineWidth = 1;
  for (let x = 0; x < W; x += 64) { c.beginPath(); c.moveTo(x, 372); c.lineTo(x - 18, 432); c.stroke(); }
  rect(c, 330, 388, 300, 34, '#5c2e2e');
  rect(c, 338, 392, 284, 26, '#6e3a3a');
  // Fireplace with a living fire and the cat on the rug.
  rect(c, 60, 210, 150, 162, '#4a3a30');
  rect(c, 78, 262, 114, 110, '#1c1210');
  const fl = 0.85 + 0.15 * Math.sin(G.time * 9) + 0.08 * Math.sin(G.time * 23);
  const fg = c.createRadialGradient(135, 340, 4, 135, 340, 90 * fl);
  fg.addColorStop(0, 'rgba(255,190,90,0.85)');
  fg.addColorStop(0.5, 'rgba(240,120,50,0.4)');
  fg.addColorStop(1, 'rgba(240,120,50,0)');
  c.fillStyle = fg;
  c.beginPath(); c.arc(135, 340, 90 * fl, 0, Math.PI * 2); c.fill();
  poly(c, [[118, 366], [135, 312 * fl + 30], [152, 366]], '#f59a3c');
  poly(c, [[126, 366], [135, 330], [144, 366]], '#ffd97a');
  rect(c, 104, 362, 62, 9, '#3a2417');
  rect(c, 48, 196, 174, 14, '#5c4632');
  circ(c, 92, 186, 7, '#8a6a4a');
  rect(c, 160, 176, 26, 20, '#33506b');
  drawCat(c, 150, 404);
  // Window: the Meridian's light creeps closer with progress.
  rect(c, 300, 84, 150, 150, '#1a2438');
  rect(c, 308, 92, 134, 134, grad(c, 0, 92, 0, 226, [[0, '#101c33'], [1, '#1d2f4d']]));
  c.save();
  c.beginPath(); c.rect(308, 92, 134, 134); c.clip();
  drawSea(c, 196);
  const p = shipProgress();
  drawShip(c, 330 + p * 92, 196, 0.55 + p * 0.3, G.won);
  c.restore();
  rect(c, 300, 84, 150, 10, '#5c4632');
  rect(c, 300, 224, 150, 10, '#5c4632');
  rect(c, 300, 84, 10, 150, '#5c4632');
  rect(c, 440, 84, 10, 150, '#5c4632');
  rect(c, 370, 84, 8, 150, '#5c4632');
  // Desk with the logbook.
  rect(c, 492, 300, 130, 14, '#5c4632');
  rect(c, 500, 314, 12, 58, '#4a3826');
  rect(c, 600, 314, 12, 58, '#4a3826');
  rect(c, 522, 282, 58, 18, '#7a2e2e');
  rect(c, 526, 278, 50, 8, '#e8dcc0');
  text(c, 'LOG', 551, 291, 11, '#f3e2c7');
  circ(c, 596, 292, 7, '#ffd97a');
  rect(c, 594, 292, 4, 10, '#8a6a4a');
  // Shelf with the biscuit tin.
  rect(c, 640, 168, 150, 10, '#5c4632');
  rect(c, 656, 128, 44, 40, '#8a2e2e');
  rect(c, 652, 120, 52, 10, '#a03a3a');
  text(c, 'TIN', 678, 149, 12, '#f3e2c7');
  rect(c, 716, 140, 16, 28, '#33506b');
  rect(c, 738, 134, 16, 34, '#5c6e3a');
  // Bram in his armchair.
  drawBram(c);
  // Coat hook with the brass key, and the door to the shore.
  rect(c, 838, 120, 90, 10, '#5c4632');
  poly(c, [[852, 130], [872, 130], [878, 210], [846, 210]], '#33506b');
  if (!G.inv.includes('key')) {
    circ(c, 908, 142, 6, 'rgba(0,0,0,0)');
    c.strokeStyle = '#e8c96a';
    c.lineWidth = 3;
    c.beginPath(); c.arc(908, 140, 6, 0, Math.PI * 2); c.stroke();
    rect(c, 906, 146, 4, 14, '#e8c96a');
    rect(c, 910, 154, 7, 4, '#e8c96a');
  }
  rect(c, 856, 236, 84, 136, '#4a3826');
  rect(c, 864, 246, 68, 116, '#5c4632');
  circ(c, 922, 306, 5, '#e8c96a');
  text(c, 'SHORE →', 898, 222, 12, '#c9b18a');
}

function drawShore(c) {
  nightSky(c, 250);
  drawSea(c, 250);
  // The Meridian out on the water.
  const p = shipProgress();
  drawShip(c, 120 + p * 560, 262, 0.8 + p * 0.35, G.won);
  // Reef rocks.
  poly(c, [[560, 300], [620, 272], [680, 300]], '#232c3d');
  poly(c, [[660, 306], [706, 284], [750, 306]], '#1c2434');
  // Wet sand and shingle.
  rect(c, 0, 330, W, 102, grad(c, 0, 330, 0, 432, [[0, '#3d362c'], [1, '#2a241c']]));
  c.fillStyle = 'rgba(200,190,170,0.25)';
  for (let i = 0; i < 40; i++) c.fillRect((i * 211) % W, 340 + ((i * 37) % 80), 4, 2);
  // Lighthouse on the point, dark or beaming.
  const lx = 806;
  poly(c, [[lx - 34, 330], [lx + 34, 330], [lx + 24, 150], [lx - 24, 150]], '#c8ccd4');
  poly(c, [[lx - 30, 272], [lx + 30, 272], [lx + 27, 232], [lx - 27, 232]], '#a03a3a');
  poly(c, [[lx - 26, 196], [lx + 26, 196], [lx + 24, 162], [lx - 24, 162]], '#a03a3a');
  rect(c, lx - 20, 118, 40, 34, '#2c3547');
  if (G.flags.lit) {
    circ(c, lx, 135, 11, '#ffe9a8');
    const g = c.createRadialGradient(lx, 135, 0, lx, 135, 60);
    g.addColorStop(0, 'rgba(255,233,168,0.6)');
    g.addColorStop(1, 'rgba(255,233,168,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(lx, 135, 60, 0, Math.PI * 2); c.fill();
  } else {
    circ(c, lx, 135, 9, '#39435a');
  }
  poly(c, [[lx - 26, 118], [lx + 26, 118], [lx, 92]], '#232c3d');
  rect(c, lx - 11, 288, 22, 42, '#3a2c22');
  circ(c, lx + 6, 310, 3, '#e8c96a');
  // Cottage silhouette with a lit window.
  rect(c, 30, 268, 110, 62, '#241c16');
  poly(c, [[20, 268], [150, 268], [85, 232]], '#1a1410');
  rect(c, 70, 288, 26, 26, '#ffd97a');
  rect(c, 110, 296, 20, 34, '#3a2c22');
  // Signpost.
  rect(c, 236, 296, 8, 66, '#4a3826');
  poly(c, [[210, 300], [286, 292], [296, 300], [286, 308], [210, 314]], '#5c4632');
  text(c, 'LIGHT →', 252, 303, 11, '#f3e2c7');
  poly(c, [[206, 322], [268, 330], [268, 340], [206, 336]], '#5c4632');
  text(c, '← COTTAGE', 237, 331, 10, '#f3e2c7');
  // Rowboat with the oil can.
  c.save();
  c.translate(400, 334);
  poly(c, [[-78, 0], [78, 0], [58, 26], [-58, 26]], '#5c4632');
  rect(c, -78, -6, 156, 8, '#6b543c');
  rect(c, -30, -14, 60, 8, '#4a3826');
  if (!G.inv.includes('can')) {
    rect(c, 30, -26, 20, 22, '#8a8f96');
    rect(c, 36, -32, 8, 7, '#6e7278');
    text(c, 'OIL', 40, -15, 9, '#2c3547');
  }
  c.restore();
  // Tide pool with the crab and (until taken) the striker.
  c.fillStyle = '#1d3a52';
  c.beginPath(); c.ellipse(620, 344, 96, 22, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(160,200,235,0.5)';
  c.lineWidth = 2;
  c.beginPath(); c.ellipse(620, 344, 78, 15, 0, 0, Math.PI * 2); c.stroke();
  poly(c, [[540, 338], [566, 320], [588, 338]], '#2c3547');
  poly(c, [[660, 340], [684, 324], [704, 340]], '#2c3547');
  if (!G.flags.crabGone) drawCrab(c, 620, 338);
  else drawCrab(c, 716, 356);
  if (!G.inv.includes('striker')) {
    c.save();
    c.translate(596, 346);
    c.rotate(-0.4);
    rect(c, -14, -3, 28, 6, '#e8c96a');
    poly(c, [[10, -6], [20, 0], [10, 6]], '#9aa3ad');
    c.restore();
  }
  // Rain streaks.
  c.strokeStyle = 'rgba(180,210,240,0.25)';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i < 40; i++) {
    const x = (i * 97 + G.time * 260) % W;
    const y = (i * 61 + G.time * 420) % 330;
    c.moveTo(x, y);
    c.lineTo(x - 4, y + 12);
  }
  c.stroke();
}

function drawGround(c) {
  rect(c, 0, 0, W, SCENE_H, grad(c, 0, 0, 0, SCENE_H, [[0, '#33302e'], [1, '#232120']]));
  // Stone courses.
  c.strokeStyle = 'rgba(0,0,0,0.35)';
  c.lineWidth = 1;
  for (let y = 40; y < 372; y += 36) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let i = 0; i < 12; i++) {
    const x = i * 84 + ((i % 2) * 40);
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 372); c.stroke();
  }
  rect(c, 0, 372, W, 60, '#1a1816');
  // Portraits of keepers past.
  const faces = ['#c9a37a', '#b08a5e', '#d9b48a'];
  faces.forEach((skin, i) => {
    const x = 90 + i * 110;
    rect(c, x, 84, 84, 108, '#5c4632');
    rect(c, x + 8, 92, 68, 92, '#2c3547');
    circ(c, x + 42, 128, 17, skin);
    poly(c, [[x + 26, 140], [x + 58, 140], [x + 50, 162], [x + 34, 162]], '#cfd4da');
    rect(c, x + 24, 158, 36, 26, '#33506b');
  });
  text(c, 'KEEPERS', 232, 208, 12, '#c9b18a');
  // Barrels and crates.
  for (const bx of [430, 486]) {
    rect(c, bx, 318, 46, 54, '#5c4632');
    rect(c, bx, 330, 46, 6, '#3a2c22');
    rect(c, bx, 356, 46, 6, '#3a2c22');
  }
  rect(c, 546, 330, 52, 42, '#6b543c');
  c.strokeStyle = '#4a3826';
  c.strokeRect(546, 330, 52, 42);
  // Oil-store door with padlock; the drum waits inside once open.
  const dx = 660;
  rect(c, dx - 8, 196, 116, 176, '#3a2c22');
  if (G.flags.storeUnlocked) {
    rect(c, dx, 204, 100, 168, '#14100c');
    // The oil drum.
    rect(c, dx + 26, 286, 48, 80, '#7a3a2e');
    rect(c, dx + 26, 302, 48, 7, '#5c2a20');
    rect(c, dx + 26, 336, 48, 7, '#5c2a20');
    rect(c, dx + 44, 274, 12, 12, '#8a8f96');
    text(c, 'OIL', dx + 50, 326, 13, '#f3e2c7');
    poly(c, [[dx + 100, 204], [dx + 132, 220], [dx + 132, 372], [dx + 100, 372]], '#4a3826');
  } else {
    rect(c, dx, 204, 100, 168, '#4a3826');
    rect(c, dx + 12, 216, 76, 60, '#5c4632');
    rect(c, dx + 12, 288, 76, 60, '#5c4632');
    // Padlock.
    c.strokeStyle = '#9aa3ad';
    c.lineWidth = 4;
    c.beginPath(); c.arc(dx + 50, 292, 10, Math.PI, 0); c.stroke();
    rect(c, dx + 38, 292, 24, 22, '#c9a13c');
    circ(c, dx + 50, 302, 4, '#5c4632');
  }
  text(c, 'OIL STORE', dx + 50, 182, 13, '#c9b18a');
  // Stairs up, door back to the shore.
  for (let i = 0; i < 6; i++) rect(c, 824 + i * 20, 356 - i * 22, 22, 16, '#4a4642');
  text(c, 'LAMP ROOM ↑', 886, 196, 12, '#c9b18a');
  rect(c, 24, 252, 62, 120, '#3a2c22');
  rect(c, 30, 258, 50, 108, '#4a3826');
  circ(c, 74, 314, 4, '#e8c96a');
  text(c, 'SHORE', 55, 238, 11, '#c9b18a');
}

const RING_STYLE = {
  sun: { color: '#e8a13c', label: 'SUN' },
  moon: { color: '#b9c8e8', label: 'MOON' },
  star: { color: '#e8e3b9', label: 'STAR' },
};
const DIR_NAME = ['NORTH', 'EAST', 'SOUTH', 'WEST'];
const DIR_ANGLE = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

function drawRing(c, name) {
  const { x, y } = LENS;
  const r = LENS.radii[name];
  const dir = G.rings[name];
  const style = RING_STYLE[name];
  c.strokeStyle = style.color;
  c.lineWidth = 13;
  c.globalAlpha = 0.9;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  c.globalAlpha = 1;
  // Tick marks at the four compass points.
  c.fillStyle = 'rgba(240,244,250,0.55)';
  for (let i = 0; i < 4; i++) {
    const a = DIR_ANGLE[i];
    circ(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 3, 'rgba(240,244,250,0.55)');
  }
  // The marker jewel that shows where the ring points.
  const a = DIR_ANGLE[dir];
  const mx = x + Math.cos(a) * r;
  const my = y + Math.sin(a) * r;
  circ(c, mx, my, 11, style.color);
  circ(c, mx, my, 6, '#101c33');
  text(c, style.label[0], mx, my + 1, 10, style.color);
  // Ring name tag at the bottom of the band.
  text(c, style.label, x, y + r + 16, 11, style.color);
}

function drawLamp(c) {
  nightSky(c, 300);
  drawSea(c, 300);
  const p = shipProgress();
  drawShip(c, 90 + p * 620, 308, 0.85 + p * 0.3, G.won);
  // Lamp-room floor and glass posts.
  rect(c, 0, 372, W, 60, '#1c2129');
  rect(c, 0, 362, W, 12, '#2c3547');
  for (const px of [40, 470, 900]) rect(c, px, 60, 14, 312, '#232c3d');
  // Compass labels around the lens. SKY sits between the Moon and Sun bands.
  text(c, 'SKY · NORTH', 480, 84, 13, '#b9c8e8');
  text(c, 'SEA · WEST', 92, 226, 13, '#b9c8e8');
  text(c, 'SHORE · EAST', 868, 226, 13, '#b9c8e8');
  // Beam when the lamp is lit and the rings agree.
  if (G.flags.lit && ringsSolved()) {
    const a = G.beamAngle;
    for (const off of [0, Math.PI]) {
      const g = c.createLinearGradient(LENS.x, LENS.y, LENS.x + Math.cos(a + off) * 560, LENS.y + Math.sin(a + off) * 560);
      g.addColorStop(0, 'rgba(255,240,190,0.5)');
      g.addColorStop(1, 'rgba(255,240,190,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(LENS.x, LENS.y);
      c.lineTo(LENS.x + Math.cos(a + off - 0.09) * 560, LENS.y + Math.sin(a + off - 0.09) * 560);
      c.lineTo(LENS.x + Math.cos(a + off + 0.09) * 560, LENS.y + Math.sin(a + off + 0.09) * 560);
      c.closePath();
      c.fill();
    }
  }
  // The Fresnel lens.
  const lg = c.createRadialGradient(LENS.x, LENS.y, 6, LENS.x, LENS.y, 96);
  lg.addColorStop(0, G.flags.lit ? '#fff3c4' : '#39435a');
  lg.addColorStop(0.6, G.flags.lit ? '#f5c95c' : '#2c3547');
  lg.addColorStop(1, '#232c3d');
  c.fillStyle = lg;
  c.beginPath(); c.arc(LENS.x, LENS.y, 92, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(240,244,250,0.35)';
  c.lineWidth = 2;
  for (const r of [30, 52, 74]) { c.beginPath(); c.arc(LENS.x, LENS.y, r, 0, Math.PI * 2); c.stroke(); }
  if (G.flags.lit) {
    const fl = 0.9 + 0.1 * Math.sin(G.time * 10);
    const g = c.createRadialGradient(LENS.x, LENS.y, 0, LENS.x, LENS.y, 150 * fl);
    g.addColorStop(0, 'rgba(255,230,160,0.45)');
    g.addColorStop(1, 'rgba(255,230,160,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(LENS.x, LENS.y, 150 * fl, 0, Math.PI * 2); c.fill();
    poly(c, [[LENS.x - 10, LENS.y + 16], [LENS.x, LENS.y - 22 * fl], [LENS.x + 10, LENS.y + 16]], '#ffd97a');
  }
  // Pedestal and the lamp burner.
  rect(c, LENS.x - 60, LENS.y + 92, 120, 16, '#2c3547');
  rect(c, LENS.x - 16, LENS.y + 108, 32, 44, '#232c3d');
  text(c, G.flags.lit ? 'LAMP LIT' : G.flags.oiled ? 'OILED — NEEDS A SPARK' : 'LAMP DRY', LENS.x, LENS.y + 122, 11, G.flags.lit ? '#ffd97a' : '#9fb2cc');
  // The three rings.
  drawRing(c, 'star');
  drawRing(c, 'moon');
  drawRing(c, 'sun');
  // Ring readouts, stacked clear of the dialogue panel.
  text(c, `Sun — ${DIR_NAME[G.rings.sun]}`, 178, 282, 13, '#e8a13c');
  text(c, `Moon — ${DIR_NAME[G.rings.moon]}`, 178, 304, 13, '#b9c8e8');
  text(c, `Star — ${DIR_NAME[G.rings.star]}`, 178, 326, 13, '#e8e3b9');
  // Stairs down.
  for (let i = 0; i < 4; i++) rect(c, 30 + i * 18, 356 - i * 18, 20, 14, '#2c3547');
  text(c, 'DOWN ↓', 66, 282, 11, '#c9b18a');
  // The rhyme plaque.
  rect(c, 788, 330, 150, 44, '#2c3547');
  text(c, 'Sun west, Moon east,', 863, 344, 11, '#c9d6ea');
  text(c, 'Star north to the sky.', 863, 360, 11, '#c9d6ea');
}

export const SCENE_NAMES = {
  cottage: "Keeper's Cottage",
  shore: 'The Shore',
  ground: 'Lighthouse — Ground Floor',
  lamp: 'The Lamp Room',
};

export function drawScene(c) {
  if (G.scene === 'cottage') drawCottage(c);
  else if (G.scene === 'shore') drawShore(c);
  else if (G.scene === 'ground') drawGround(c);
  else drawLamp(c);
  drawWren(c);
}
