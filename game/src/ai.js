// The opposing skip: reads the house, names a call (draw / guard / takeout / peel),
// then searches angle, weight and turn by simulating deliveries on the same physics.
import { SHEET, clamp } from './config.js';
import { simulateDelivery, evaluatePosition, scoreEnd } from './physics.js';

export function nameTheCall(stones, team, stonesLeft, hasHammer) {
  const scored = scoreEnd(stones);
  const guards = stones.filter((s) => s.live && s.x > SHEET.hogX && s.x < SHEET.teeX - SHEET.rings[0]);
  if (scored.team !== -1 && scored.team !== team && scored.shotStone) return { call: 'TAKEOUT', target: scored.shotStone };
  if (scored.team === team && stonesLeft > 1 && guards.every((g) => g.team !== team)) return { call: 'GUARD', target: scored.shotStone };
  if (!hasHammer && stonesLeft === 1 && scored.team !== team) return { call: 'DRAW', target: null };
  if (guards.some((g) => g.team !== team && Math.abs(g.z) < 0.7) && stonesLeft <= 3) return { call: 'PEEL', target: guards[0] };
  return { call: 'DRAW', target: null };
}

function candidateShots(call, rng) {
  const shots = [];
  const baseAngle = Math.atan2((call.target ? call.target.z : 0) - 0, (call.target ? call.target.x : SHEET.teeX) - SHEET.hackX);
  const speedRange = call.call === 'GUARD' ? [4.95, 5.32]
    : call.call === 'TAKEOUT' ? [6.1, 7.6]
    : call.call === 'PEEL' ? [7.4, 8.9]
    : [5.15, 5.85];
  for (let i = 0; i < 90; i++) {
    shots.push({
      angle: baseAngle + (rng() - 0.5) * 0.055,
      speed: speedRange[0] + rng() * (speedRange[1] - speedRange[0]),
      spin: rng() < 0.5 ? -0.85 : 0.85,
      sweep: rng() * 0.55,
    });
  }
  // A few honest centre draws so an empty house is never missed.
  for (const spin of [-0.85, 0.85]) for (const speed of [5.35, 5.5, 5.65]) {
    shots.push({ angle: -spin * 0.016, speed, spin, sweep: 0.25 });
  }
  return shots;
}

export function chooseAiShot(stones, team, stonesLeft, hasHammer, difficulty, rng = Math.random) {
  const call = nameTheCall(stones, team, stonesLeft, hasHammer);
  let best = null;
  const shots = candidateShots(call, rng).slice(0, difficulty.candidates + 6);
  for (const shot of shots) {
    const after = simulateDelivery(stones, shot, team);
    let value = evaluatePosition(after, team);
    if (call.call === 'GUARD') value += after.some((s) => s.live && s.team === team && s.x > SHEET.hogX && s.x < SHEET.teeX - 1.6 && Math.abs(s.z) < 1.1) ? 0.8 : -0.6;
    if (call.call === 'TAKEOUT' && call.target && !after.find((s) => s.id === call.target.id)?.live) value += 1.1;
    if (!best || value > best.value) best = { ...shot, value, call: call.call };
  }
  // Difficulty is execution error, not worse ideas: the skip calls it right, the hand wobbles.
  best.angle += (rng() - 0.5) * 2 * difficulty.aimNoise;
  best.speed = clamp(best.speed + (rng() - 0.5) * 2 * difficulty.weightNoise, 4.2, 9.2);
  return best;
}
