// Stone physics: ice friction, late curl, sweeping, and equal-mass collisions.
import { SHEET, clamp } from './config.js';

let nextStoneId = 1;
export function makeStone(team, x, z, vx = 0, vz = 0, spin = 0) {
  return { id: nextStoneId++, team, x, z, vx, vz, spin, angle: Math.random() * 6.28, live: true, thrown: false, touched: false, resting: Math.hypot(vx, vz) < 0.02 };
}
export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}
export function stoneSpeed(s) { return Math.hypot(s.vx, s.vz); }
export function anyMoving(stones) { return stones.some((s) => s.live && stoneSpeed(s) > 0.035); }

// One fixed step. `sweep` is 0..1 for the delivered stone: sweeping warms the ice,
// so friction drops and the curl straightens — visibly, and only while you brush.
export function stepStones(stones, dt, sweep = 0, deliveredId = -1) {
  const events = [];
  for (const s of stones) {
    if (!s.live) continue;
    const v = stoneSpeed(s);
    if (v <= 0.001) { s.vx = 0; s.vz = 0; s.resting = true; continue; }
    s.resting = false;
    const swept = s.id === deliveredId ? sweep : 0;
    const friction = 0.54 * (1 - 0.27 * swept);
    // Curl grows as the stone slows: the last metres bend the most.
    const curlAccel = s.spin * 0.072 * clamp(1.25 - v / 6.5, 0.12, 1) * (1 - 0.62 * swept);
    const px = -s.vz / v, pz = s.vx / v; // left of travel
    s.vx += px * curlAccel * dt;
    s.vz += pz * curlAccel * dt;
    const nv = Math.max(0, stoneSpeed(s) - friction * dt);
    const scale = nv / Math.max(0.0001, stoneSpeed(s));
    s.vx *= scale; s.vz *= scale;
    s.x += s.vx * dt; s.z += s.vz * dt;
    s.angle += s.spin * dt * 0.9;
    if (Math.abs(s.z) > SHEET.halfWidth + 0.12 || s.x > SHEET.backX + 0.35 || s.x < SHEET.hackX - 2.4) {
      if (s.live && (s.thrown || s.touched)) events.push({ type: 'out', stone: s });
      s.live = false; s.vx = 0; s.vz = 0;
    }
  }
  // Collisions: granite on granite, near-elastic, momentum split along the contact line.
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i]; if (!a.live) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j]; if (!b.live) continue;
      const dx = b.x - a.x, dz = b.z - a.z;
      const min = SHEET.stoneR * 2;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
      const overlap = (min - d) / 2;
      a.x -= nx * overlap; a.z -= nz * overlap;
      b.x += nx * overlap; b.z += nz * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (rel > 0) {
        const impulse = rel * 0.96; // restitution folded in
        a.vx -= impulse * nx; a.vz -= impulse * nz;
        b.vx += impulse * nx; b.vz += impulse * nz;
        a.touched = b.touched = true;
        // A struck stone picks up a whisper of the striker's turn.
        b.spin = clamp(b.spin + a.spin * 0.25, -1, 1);
        events.push({ type: 'hit', a, b, power: rel });
      }
    }
  }
  return events;
}

// Run a whole delivery headlessly. The AI skip uses this to read the ice before calling a shot.
export function simulateDelivery(stones, shot, team) {
  const sim = cloneStones(stones);
  const stone = makeStone(team, SHEET.hackX, 0, Math.cos(shot.angle) * shot.speed, Math.sin(shot.angle) * shot.speed, shot.spin);
  stone.thrown = true;
  sim.push(stone);
  for (let t = 0; t < 22; t += 1 / 60) {
    stepStones(sim, 1 / 60, shot.sweep || 0, stone.id);
    if (!anyMoving(sim)) break;
  }
  return sim;
}

// Curling scoring: only the team owning the closest stone scores, one per stone
// inside the house that beats the opponent's best.
export function scoreEnd(stones) {
  const inHouse = stones.filter((s) => s.live && Math.hypot(s.x - SHEET.teeX, s.z) <= SHEET.rings[0] + SHEET.stoneR * 0.4)
    .map((s) => ({ s, d: Math.hypot(s.x - SHEET.teeX, s.z) }))
    .sort((a, b) => a.d - b.d);
  if (!inHouse.length) return { team: -1, points: 0, shotStone: null, counting: [] };
  const winner = inHouse[0].s.team;
  const counting = [];
  for (const row of inHouse) {
    if (row.s.team !== winner) break;
    counting.push(row.s);
  }
  return { team: winner, points: counting.length, shotStone: inHouse[0].s, counting };
}

// Position value for the AI: shot stone and counters are gold, guards are silver.
export function evaluatePosition(stones, team) {
  const scored = scoreEnd(stones);
  let value = 0;
  if (scored.team === team) value += 3.2 + scored.points * 1.7;
  else if (scored.team !== -1) value -= 3.2 + scored.points * 1.7;
  for (const s of stones) {
    if (!s.live) continue;
    const d = Math.hypot(s.x - SHEET.teeX, s.z);
    const mine = s.team === team ? 1 : -1;
    if (d <= SHEET.rings[0]) value += mine * (1.5 - d * 0.55);
    else if (s.x > SHEET.hogX && s.x < SHEET.teeX - SHEET.rings[0] && Math.abs(s.z) < 1.15) value += mine * 0.42; // guard
  }
  return value;
}
