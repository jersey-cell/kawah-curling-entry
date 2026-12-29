// Deterministic staged states for screenshots: real stones, real HUD, real 3D scene.
// Each frame shows the sheet from above, house, both teams, brush trail, end/hammer/score.
import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function place(G, team, x, z, vx = 0, vz = 0, spin = 0.85) {
  const s = makeStone(team, x, z, vx, vz, spin);
  s.thrown = true; s.touched = true;
  G.stones.push(s);
  return s;
}
function brushTrailTo(G, x, z) {
  G.trail = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    G.trail.push({ x: SHEET.hackX + (x - SHEET.hackX) * t, z: z * t * t + Math.sin(t * 5.2) * 0.14, t: G.time - (1 - t) * 5 });
  }
  for (let i = 0; i < 14; i++) {
    G.steam.push({ x: x - 0.4 - Math.random() * 2.6, z: z + (Math.random() - 0.5) * 0.8, t: G.time - Math.random() * 0.9 });
  }
}
function houseBattle(G) {
  place(G, 1, SHEET.teeX - 0.32, 0.42);            // Toska sitting shot
  place(G, 0, SHEET.teeX + 0.55, -0.62);           // Merah second
  place(G, 0, SHEET.teeX - 1.05, -0.95);
  place(G, 1, SHEET.teeX + 1.25, 0.85);
  place(G, 0, SHEET.teeX - 3.1, 0.25);            // Merah guard
  place(G, 1, SHEET.teeX - 4.3, -0.55);           // Toska guard
  place(G, 1, SHEET.teeX + 0.15, 1.55);
  place(G, 0, SHEET.teeX - 1.7, 1.35);
}

export function stageScreenshot(G, name, ui) {
  document.getElementById('overlay').classList.add('hidden');
  G.time = 40; G.scores = [4, 3]; G.endsHistory = [[2, 0], [0, 3], [2, 0]];
  G.end = 4; G.totalEnds = 4; G.hammer = 0; G.cameraMode = 'full';
  if (name === 'cover') {
    G.phase = 'sliding'; G.turnTeam = 0; G.thrown = [7, 8];
    houseBattle(G);
    const hero = place(G, 0, 7.6, 0.55, 2.6, -0.18, 0.85); // hammer stone on its way, sweepers on it
    G.deliveredId = hero.id;
    brushTrailTo(G, 7.6, 0.55);
    ui.setCall('MERAH', 'HAMMER DRAW — SWEEP IT HOME', 'Toska sits one · Merah hammer stone curling to the button');
  } else if (name === 'aim') {
    G.phase = 'aim'; G.turnTeam = 0; G.thrown = [5, 6]; G.end = 3; G.scores = [2, 3];
    G.endsHistory = [[2, 0], [0, 3]];
    houseBattle(G);
    brushTrailTo(G, SHEET.teeX - 3.1, 0.25);
    G.weight = 5.48; G.spin = 0.85; G.aimAngle = -0.012; G.call = 'DRAW';
    ui.setCall('MERAH', 'DRAW AROUND THE GUARD', 'dotted line is the real curl · W/S weight · A/D turn · click to deliver');
  } else if (name === 'takeout') {
    G.phase = 'sliding'; G.turnTeam = 1; G.thrown = [6, 6]; G.hammer = 1;
    place(G, 0, SHEET.teeX - 0.25, 0.3);
    place(G, 1, SHEET.teeX + 0.8, -0.7);
    place(G, 0, SHEET.teeX - 3.0, -0.2);
    place(G, 1, SHEET.teeX - 1.4, 1.1);
    place(G, 0, SHEET.teeX + 1.5, 0.9);
    const striker = place(G, 1, SHEET.teeX - 0.85, 0.18, 3.4, 0.12, -0.85);
    G.deliveredId = striker.id;
    brushTrailTo(G, SHEET.teeX - 0.85, 0.18);
    ui.setCall('TOSKA', 'TAKEOUT — GRANITE ON GRANITE', 'hit weight removes the shot stone and rolls to cover');
  } else { // score: house cam, end decided, gold ring on shot stone
    G.phase = 'endScore'; G.turnTeam = 0; G.thrown = [8, 8]; G.cameraMode = 'house';
    G.scores = [6, 3]; G.endsHistory = [[2, 0], [0, 3], [2, 0], [2, 0]];
    houseBattle(G);
    place(G, 0, SHEET.teeX - 0.12, -0.18); // hammer stone finishes closest
    brushTrailTo(G, SHEET.teeX - 0.12, -0.18);
    ui.setCall('MERAH', 'MERAH SCORES 2 — HAMMER WINS THE END', 'closest stone counts · hammer passes to Toska');
  }
  ui.updateHud();
}
