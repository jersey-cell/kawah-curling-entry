// The 3D crater rink: basalt arena, ice slab, house rings, granite stones,
// low-poly players with brooms, lanterns, volcano and the polished brush trail.
import { SHEET, TEAMS } from './config.js';
import { shade } from './renderer3d.js';

const ICE = [0.82, 0.90, 0.97], ICE_LINE = [0.25, 0.45, 0.85], BASALT = [0.16, 0.15, 0.19];
const GRANITE = [0.32, 0.33, 0.38], WOOD = [0.45, 0.28, 0.14], SKIN = [0.85, 0.62, 0.45];

export function buildArena(r, time) {
  // Crater floor and rim mountains.
  r.box(0, -1.15, 0, 95, 0.5, 62, [0.23, 0.20, 0.27]);
  const peaks = [[-30, -17, 11, 12], [-15, -20, 13, 15], [2, -21, 15, 17], [18, -19, 12, 13], [34, -15, 10, 10],
    [-34, 13, 10, 9], [38, 11, 11, 10]];
  for (const [x, z, rad, h] of peaks) {
    r.cone(x, -0.9, z, rad, h, [0.34, 0.30, 0.44], 14);
    r.cone(x, h - 3.2, z, rad * 0.22, 2.4, [0.95, 0.96, 0.99], 12); // snow cap
  }
  // The volcano behind the house, lava breathing.
  r.cone(25, -0.9, -17, 10, 14, [0.38, 0.24, 0.24], 18);
  const glow = 0.75 + 0.25 * Math.sin(time * 1.7);
  r.disc(25, 12.75, -17, 2.0, [1.0 * glow, 0.38 * glow, 0.08], 20);
  r.beam([24.4, 12.5, -15.6], [22.2, 5, -12.6], 0.55, [0.95 * glow, 0.34 * glow, 0.07]);
  // Lava cracks in the crater floor.
  for (let i = 0; i < 9; i++) {
    const x = -28 + i * 7, z = i % 2 ? 8.2 : -8.4;
    r.box(x, -0.86, z, 4.6, 0.06, 0.22, [0.9 * glow, 0.32 * glow, 0.06], i * 0.4);
  }
  // Raised ice slab with basalt boards.
  r.box(0, -0.42, 0, 37.5, 0.85, 8.6, BASALT);
  r.box(0, 0.03, 0, 36.4, 0.14, 7.4, ICE);
  // Pebble sparkle strips and centre line.
  for (let i = 0; i < 26; i++) r.box(-17 + i * 1.38, 0.115, (i % 3 - 1) * 2.1, 0.8, 0.012, 0.16, [0.92, 0.96, 1.0]);
  r.box(0, 0.115, 0, 36.2, 0.012, 0.07, shade(ICE_LINE, 1.25));
  // Hog lines, tee line, back line, hack.
  for (const x of [SHEET.hogX, -9.5]) r.box(x, 0.12, 0, 0.16, 0.02, 5.3, [0.85, 0.18, 0.22]);
  r.box(SHEET.teeX, 0.12, 0, 0.09, 0.02, 5.3, ICE_LINE);
  r.box(SHEET.backX, 0.12, 0, 0.12, 0.02, 5.3, ICE_LINE);
  r.box(SHEET.hackX, 0.16, -0.28, 0.5, 0.12, 0.16, [0.12, 0.12, 0.14]);
  r.box(SHEET.hackX, 0.16, 0.28, 0.5, 0.12, 0.16, [0.12, 0.12, 0.14]);
  // House rings: blue, white, red, button — painted as flat 3D discs on the ice.
  const ringColors = [[0.16, 0.38, 0.85], [0.96, 0.97, 0.99], [0.88, 0.16, 0.20], [0.98, 0.98, 0.98]];
  SHEET.rings.forEach((rad, i) => r.disc(SHEET.teeX, 0.125 + i * 0.006, 0, rad, ringColors[i], 56));
  r.disc(SHEET.teeX, 0.155, 0, 0.07, [0.1, 0.1, 0.12], 16);
  // Side boards with team banners.
  for (const side of [-1, 1]) {
    r.box(0, 0.55, side * 4.05, 37.5, 1.1, 0.35, [0.22, 0.20, 0.27]);
    for (let i = 0; i < 8; i++) {
      const team = TEAMS[i % 2];
      r.box(-15.5 + i * 4.4, 0.62, side * 3.84, 2.6, 0.72, 0.06, team.color);
    }
  }
  // Lantern posts along the sheet.
  for (const x of [-15, -7.5, 0, 7.5, 15]) for (const side of [-1, 1]) {
    r.cylinder(x, 0, side * 4.7, 0.09, 3.1, [0.14, 0.13, 0.16], 8);
    const flicker = 0.9 + 0.1 * Math.sin(time * 7 + x);
    r.sphere(x, 3.35, side * 4.7, 0.34, [1.0 * flicker, 0.62 * flicker, 0.22], 10);
    r.cone(x, 3.62, side * 4.7, 0.5, 0.4, [0.55, 0.12, 0.12], 10);
  }
  // Score totem behind the house.
  r.box(17.7, 1.3, 0, 0.5, 3.0, 2.9, [0.32, 0.22, 0.16]);
  r.box(17.4, 2.15, 0, 0.18, 1.25, 2.45, [0.97, 0.91, 0.77]);
  for (let i = 0; i < 4; i++) r.box(17.28, 2.45, -0.85 + i * 0.57, 0.08, 0.34, 0.4, TEAMS[0].color);
  for (let i = 0; i < 3; i++) r.box(17.28, 1.85, -0.85 + i * 0.57, 0.08, 0.34, 0.4, TEAMS[1].color);
}

export function buildStone(r, s, highlight = false) {
  const team = TEAMS[s.team];
  // Soft contact shadow, granite body with a polished striking band, coloured handle.
  r.disc(s.x + 0.07, 0.135, s.z + 0.07, SHEET.stoneR * 1.18, [0.35, 0.45, 0.60], 24, 0.4);
  r.cylinder(s.x, 0.12, s.z, SHEET.stoneR, 0.17, GRANITE, 24);
  r.cylinder(s.x, 0.20, s.z, SHEET.stoneR * 1.015, 0.045, shade(GRANITE, 1.45), 24);
  r.cylinder(s.x, 0.29, s.z, SHEET.stoneR * 0.62, 0.05, shade(team.color, 0.95), 20);
  const hx = Math.cos(s.angle) * 0.1, hz = Math.sin(s.angle) * 0.1;
  r.box(s.x - hx, 0.40, s.z - hz, 0.07, 0.16, 0.07, shade(team.color, 0.8));
  r.box(s.x + hx, 0.40, s.z + hz, 0.07, 0.16, 0.07, shade(team.color, 0.8));
  r.beam([s.x - hx, 0.50, s.z - hz], [s.x + hx, 0.50, s.z + hz], 0.085, team.color);
  if (highlight) r.ring(s.x, 0.16, s.z, SHEET.stoneR * 1.35, SHEET.stoneR * 1.55, [1.0, 0.82, 0.2], 32, 0.9);
}

// A curler: legs, team jacket, head, cap, and a broom that actually sweeps.
export function buildPlayer(r, x, z, team, pose, time, face = 1) {
  const c = TEAMS[team].color;
  const bob = pose === 'sweep' ? Math.abs(Math.sin(time * 11)) * 0.09 : Math.sin(time * 2 + x) * 0.02;
  const lean = pose === 'slide' ? 0.55 : pose === 'sweep' ? 0.3 : 0.05;
  if (pose === 'slide') {
    r.box(x - 0.55 * face, 0.22, z + 0.18, 1.15, 0.2, 0.22, [0.16, 0.16, 0.22], 0.15); // trailing leg
    r.box(x - 0.1 * face, 0.30, z - 0.22, 0.55, 0.2, 0.22, [0.16, 0.16, 0.22], -0.5); // tucked leg
  } else {
    r.box(x, 0.42 + bob, z - 0.16, 0.22, 0.85, 0.22, [0.16, 0.16, 0.22]);
    r.box(x, 0.42 + bob, z + 0.16, 0.22, 0.85, 0.22, [0.16, 0.16, 0.22]);
  }
  const hipY = pose === 'slide' ? 0.55 : 0.95 + bob;
  r.box(x + lean * 0.3 * face, hipY + 0.42, z, 0.52, 0.85, 0.62, c, lean * 0.25 * face); // jacket
  r.box(x + lean * 0.3 * face, hipY + 0.42, z, 0.56, 0.16, 0.66, shade(c, 1.35)); // chest stripe
  const headY = hipY + 1.08;
  r.sphere(x + lean * 0.55 * face, headY, z, 0.27, SKIN, 12);
  r.cylinder(x + lean * 0.55 * face, headY + 0.13, z, 0.29, 0.16, shade(c, 0.75), 14); // cap
  r.box(x + (lean * 0.55 + 0.3) * face, headY + 0.12, z, 0.3, 0.05, 0.34, shade(c, 0.75)); // brim
  // Arms and broom.
  const sweepSwing = pose === 'sweep' ? Math.sin(time * 11) * 0.4 : 0;
  const handX = x + (0.55 + lean) * face, handY = hipY + 0.45;
  const brushX = pose === 'point' ? x + 1.15 * face : x + (1.05 + sweepSwing * 0.4) * face;
  const brushZ = z + sweepSwing;
  r.beam([x + lean * 0.4 * face, hipY + 0.68, z - 0.34], [handX, handY, z - 0.1], 0.13, shade(c, 0.9));
  r.beam([x + lean * 0.4 * face, hipY + 0.68, z + 0.34], [handX, handY - 0.12, z + 0.12], 0.13, shade(c, 0.9));
  if (pose !== 'point') {
    r.beam([handX, handY, z], [brushX, 0.18, brushZ], 0.055, WOOD);
    r.box(brushX, 0.16, brushZ, 0.42, 0.13, 0.2, [0.95, 0.72, 0.2], sweepSwing * 0.5); // brush head
  }
  return { brushX, brushZ };
}

// Polished lane left by sweeping + steam puffs: the visible brush trail.
export function buildBrushTrail(r, trail, time) {
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    const age = clamp01(1 - (time - b.t) / 14);
    if (age <= 0) continue;
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const nx = -dz / len * 0.46, nz = dx / len * 0.46;
    r.quad([a.x - nx, 0.145, a.z - nz], [a.x + nx, 0.145, a.z + nz], [b.x + nx, 0.145, b.z + nz], [b.x - nx, 0.145, b.z - nz],
      [0.55, 0.88, 1.0], 0.52 * age);
  }
}
export function buildSteam(r, puffs, time) {
  for (const p of puffs) {
    const age = time - p.t;
    if (age < 0 || age > 1.6) continue;
    const grow = 0.16 + age * 0.34;
    r.sphere(p.x, 0.35 + age * 0.55, p.z, grow, [0.96, 0.98, 1.0], 8, 0.34 * (1 - age / 1.6));
  }
}
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
