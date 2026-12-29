// KAWAH match flow: ends, hammer, alternating stones, sweeping, scoring, cameras.
import { SHEET, TEAMS, DIFFICULTIES, weightZone, clamp } from './config.js';
import { makeStone, cloneStones, stepStones, anyMoving, scoreEnd, stoneSpeed } from './physics.js';
import { chooseAiShot } from './ai.js';
import { Renderer3D } from './renderer3d.js';
import { buildArena, buildStone, buildPlayer, buildBrushTrail, buildSteam } from './world3d.js';
import { ensureAudio, sfx } from './audio.js';
import { stageScreenshot } from './shots.js';

const $ = (id) => document.getElementById(id);
const renderer = new Renderer3D($('rink'));
const MODES = [
  { label: 'VS AI · KLUB', ai: 'klub' }, { label: 'VS AI · JUARA KAWAH', ai: 'juara' },
  { label: 'VS AI · SANTAI', ai: 'santai' }, { label: '2 PLAYERS · HOTSEAT', ai: null },
];

export const G = {
  phase: 'menu', // menu | aim | sliding | settle | endScore | matchEnd
  stones: [], trail: [], steam: [],
  end: 1, totalEnds: 4, hammer: 0, thrown: [0, 0], turnTeam: 1,
  scores: [0, 0], endsHistory: [], deliveredId: -1, snapshot: null, protectedIds: [],
  aimAngle: 0, weight: 5.48, spin: 0.85, call: 'DRAW',
  modeIndex: 0, cameraMode: 'full', time: 0, phaseTimer: 0, sweep: 0,
  mouseX: 0.5, mouseY: 0.5, lastMouseX: 0, wiggle: 0, spaceHeld: false, aiPlan: null,
  message: '', shotMode: null,
};

function stonesLeft(team) { return 8 - G.thrown[team]; }
function isAiTurn() { return MODES[G.modeIndex].ai && G.turnTeam === 1 && G.phase === 'aim'; }
function firstThrower() { return 1 - G.hammer; }

function resetMatch() {
  G.scores = [0, 0]; G.endsHistory = []; G.end = 1; G.hammer = 0;
  startEnd();
}
function startEnd() {
  G.stones = []; G.trail = []; G.steam = []; G.thrown = [0, 0];
  G.turnTeam = firstThrower(); G.deliveredId = -1; G.aiPlan = null;
  beginAim();
  toast(`END ${G.end}\n🔨 ${TEAMS[G.hammer].name} HAS HAMMER`);
}
function beginAim() {
  G.phase = 'aim'; G.phaseTimer = 0; G.sweep = 0;
  G.aimAngle = -G.spin * 0.030;
  const team = TEAMS[G.turnTeam];
  const lastStone = stonesLeft(G.turnTeam) === 1;
  setCall(team.name, lastStone && G.turnTeam === G.hammer ? 'HAMMER STONE — MAKE IT COUNT' : 'CALL THE SHOT',
    isAiTurn() ? 'the Toska skip is reading the ice…' : 'aim with the mouse · W/S weight · A/D turn · click to deliver');
  updateHud();
}
function setCall(team, text, sub) {
  $('call-team').textContent = team;
  $('call-team').style.color = team === 'MERAH' ? '#ff8a8a' : '#7fe7e7';
  $('call-text').textContent = text;
  $('call-sub').textContent = sub;
}
let toastTimer = 0;
function toast(text, ms = 1900) {
  const el = $('toast'); el.textContent = text; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function deliver(shot) {
  ensureAudio(); sfx.release();
  G.snapshot = cloneStones(G.stones);
  const throwNumber = G.thrown[0] + G.thrown[1];
  G.protectedIds = throwNumber < 5
    ? G.stones.filter((s) => s.live && s.team !== G.turnTeam && s.x > SHEET.hogX && s.x < SHEET.teeX - SHEET.rings[0] && Math.hypot(s.x - SHEET.teeX, s.z) > SHEET.rings[0]).map((s) => s.id)
    : [];
  const stone = makeStone(G.turnTeam, SHEET.hackX, 0, Math.cos(shot.angle) * shot.speed, Math.sin(shot.angle) * shot.speed, shot.spin);
  stone.thrown = true;
  G.stones.push(stone);
  G.deliveredId = stone.id;
  G.thrown[G.turnTeam]++;
  G.phase = 'sliding'; G.phaseTimer = 0;
  $('sweep-hint').style.display = isAiTurn() || (MODES[G.modeIndex].ai && G.turnTeam === 1) ? 'none' : 'block';
  setCall(TEAMS[G.turnTeam].name, `${shot.call || G.call} AWAY`, 'sweep to carry it and straighten the curl');
  updateHud();
}

function settleDelivery() {
  $('sweep-hint').style.display = 'none';
  const delivered = G.stones.find((s) => s.id === G.deliveredId);
  // Free guard zone: an early opponent guard may not be removed.
  const violated = G.protectedIds.some((id) => { const s = G.stones.find((x) => x.id === id); return !s || !s.live; });
  if (violated) {
    G.stones = G.snapshot;
    toast('🛡 FREE GUARD ZONE\nstones restored, shooter removed');
    sfx.blank();
  } else if (delivered && delivered.live && delivered.x < SHEET.hogX && !delivered.touched) {
    delivered.live = false;
    toast('🐷 HOGGED!\nstone never crossed the hog line');
    sfx.blank();
  } else {
    const scored = scoreEnd(G.stones);
    if (scored.shotStone) setCall(TEAMS[scored.team].name, `SITTING ${scored.points}`, 'shot stone ringed in gold — plan the answer');
  }
  G.deliveredId = -1;
  if (G.thrown[0] >= 8 && G.thrown[1] >= 8) { finishEnd(); return; }
  G.turnTeam = 1 - G.turnTeam;
  beginAim();
}

function finishEnd() {
  const scored = scoreEnd(G.stones);
  G.phase = 'endScore'; G.phaseTimer = 0;
  const row = [0, 0];
  if (scored.team !== -1) { row[scored.team] = scored.points; G.scores[scored.team] += scored.points; }
  G.endsHistory.push(row);
  if (scored.team !== -1) G.hammer = 1 - scored.team; // blank end: hammer stays
  const tied = G.scores[0] === G.scores[1];
  const lastEnd = G.end >= G.totalEnds;
  if (scored.team === -1) { toast(`END ${G.end} BLANKED\n🔨 hammer stays with ${TEAMS[G.hammer].name}`, 2600); sfx.blank(); }
  else { toast(`${TEAMS[scored.team].name} SCORES ${scored.points}\n${G.scores[0]} — ${G.scores[1]}`, 2600); sfx.score(); }
  setCall('END ' + G.end, scored.team === -1 ? 'BLANK END' : `${TEAMS[scored.team].name} +${scored.points}`,
    lastEnd && tied ? 'tied — extra end, hammer decides' : `next hammer: ${TEAMS[G.hammer].name}`);
  updateHud();
  setTimeout(() => {
    if (G.phase !== 'endScore') return;
    if (lastEnd && !tied) finishMatch();
    else { if (lastEnd && tied) G.totalEnds++; G.end++; startEnd(); }
  }, 3400);
}
function finishMatch() {
  G.phase = 'matchEnd';
  const winner = G.scores[0] > G.scores[1] ? 0 : 1;
  $('overlay-title').textContent = `🏆 ${TEAMS[winner].name} WINS THE KAWAH`;
  $('overlay-text').textContent = `Final score ${G.scores[0]} — ${G.scores[1]} over ${G.endsHistory.length} ends. The crater keeps the polished lanes; the hammer goes home with ${TEAMS[winner].label}.`;
  $('overlay-btn').textContent = 'PLAY AGAIN';
  $('overlay').classList.remove('hidden');
  sfx.win(); updateHud();
}

function updateHud() {
  $('score-red').textContent = G.scores[0];
  $('score-teal').textContent = G.scores[1];
  $('end-label').textContent = `END ${G.end} / ${G.totalEnds}`;
  $('hammer-label').textContent = `🔨 HAMMER · ${TEAMS[G.hammer].name}`;
  const thrownTotal = G.thrown[0] + G.thrown[1];
  $('stone-label').textContent = G.phase === 'aim' || G.phase === 'sliding'
    ? `STONE ${Math.min(16, thrownTotal + (G.phase === 'aim' ? 1 : 0))} OF 16 · ${TEAMS[G.turnTeam].name} TO THROW`
    : 'END COMPLETE';
  const pips = (team) => '●'.repeat(stonesLeft(team)) + '○'.repeat(G.thrown[team]);
  $('pips-red').textContent = pips(0); $('pips-teal').textContent = pips(1);
  const head = 'END ' + G.endsHistory.map((_, i) => String(i + 1).padStart(2)).join(' ');
  const rowR = 'MER ' + G.endsHistory.map((r) => String(r[0]).padStart(2)).join(' ');
  const rowT = 'TOS ' + G.endsHistory.map((r) => String(r[1]).padStart(2)).join(' ');
  $('ends-table').textContent = G.endsHistory.length ? `${head}\n${rowR}\n${rowT}` : 'ENDS\n— · —';
  const pct = clamp((G.weight - 4.3) / (9.2 - 4.3), 0, 1);
  $('weight-needle').style.left = `calc(${pct * 100}% - 2px)`;
  $('weight-fill').style.transform = `scaleX(${1 - pct})`;
  $('weight-read').textContent = `${weightZone(G.weight).name} WEIGHT · ${G.weight.toFixed(2)}`;
  $('curl-read').textContent = G.spin > 0 ? 'TURN ⟳ CURLS TO CAMERA' : 'TURN ⟲ CURLS AWAY';
  $('throw-btn').disabled = G.phase !== 'aim' || isAiTurn();
  document.querySelectorAll('[data-call]').forEach((b) => b.classList.toggle('active', b.dataset.call === G.call));
}

function predictedPath() {
  const sim = cloneStones(G.stones);
  const ghost = makeStone(G.turnTeam, SHEET.hackX, 0, Math.cos(G.aimAngle) * G.weight, Math.sin(G.aimAngle) * G.weight, G.spin);
  ghost.thrown = true; sim.push(ghost);
  const points = [];
  for (let t = 0; t < 20; t += 1 / 60) {
    stepStones(sim, 1 / 60, 0, ghost.id);
    if (Math.round(t * 60) % 14 === 0 && ghost.live) points.push([ghost.x, ghost.z]);
    if (!anyMoving(sim)) break;
  }
  return { points, rest: ghost };
}

function cameraFor() {
  if (G.cameraMode === 'house') return { eye: [SHEET.teeX - 1.5, 13.5, 12.5], at: [SHEET.teeX, 0, 0], fov: 0.66 };
  if (G.cameraMode === 'follow') {
    const s = G.stones.find((x) => x.id === G.deliveredId);
    const x = s ? clamp(s.x, -13, 12) : -8;
    return { eye: [x - 2, 12.5, 14.5], at: [x + 2.5, 0, 0], fov: 0.7 };
  }
  return { eye: [0.4, 19.5, 17.5], at: [0.4, 0, 1.1], fov: 0.80 }; // tilted from above: whole sheet + house
}

function drawScene() {
  renderer.begin(cameraFor());
  buildArena(renderer, G.time);
  buildBrushTrail(renderer, G.trail, G.time);
  const scored = scoreEnd(G.stones);
  for (const s of G.stones) if (s.live) buildStone(renderer, s, scored.shotStone && s.id === scored.shotStone.id && G.phase !== 'aim');
  // Aim guide: dotted predicted line, curl included, resting ring where physics says it stops.
  if (G.phase === 'aim' && !isAiTurn()) {
    const { points, rest } = predictedPath();
    points.forEach(([x, z], i) => renderer.disc(x, 0.17, z, 0.09 + i * 0.004, [1, 0.85, 0.3], 12, 0.85));
    if (rest.live) renderer.ring(rest.x, 0.17, rest.z, SHEET.stoneR * 1.25, SHEET.stoneR * 1.5, [1, 0.85, 0.3], 28, 0.9);
    renderer.box(SHEET.hackX + 0.75, 0.16, 0, 0.5, 0.05, 0.5, TEAMS[G.turnTeam].color, G.aimAngle);
  }
  const delivered = G.stones.find((s) => s.id === G.deliveredId);
  // Players: thrower in the slide, two sweepers on the moving stone, skip at the house.
  if (G.phase === 'aim') buildPlayer(renderer, SHEET.hackX - 0.9, 0, G.turnTeam, 'slide', G.time);
  if (delivered && delivered.live && stoneSpeed(delivered) > 0.2) {
    buildPlayer(renderer, delivered.x - 0.55, delivered.z - 0.85, delivered.team, 'sweep', G.time);
    buildPlayer(renderer, delivered.x - 0.55, delivered.z + 0.85, delivered.team, 'sweep', G.time + 0.4);
  }
  buildPlayer(renderer, SHEET.teeX + 2.5, -2.0, G.turnTeam, 'point', G.time, -1);
  buildPlayer(renderer, -12.5, -3.1, 1 - G.turnTeam, 'stand', G.time);
  buildPlayer(renderer, -11.2, -3.1, 1 - G.turnTeam, 'stand', G.time + 1.3);
  buildPlayer(renderer, 8.5, 3.15, G.turnTeam, 'stand', G.time + 2.1);
  buildSteam(renderer, G.steam, G.time);
  renderer.flush();
}

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
  if (!G.shotMode) G.time += dt;
  G.phaseTimer += dt;
  if (G.phase === 'aim' && isAiTurn() && G.phaseTimer > 1.05 && !G.shotMode) {
    const diff = DIFFICULTIES[MODES[G.modeIndex].ai];
    const shot = chooseAiShot(G.stones, 1, stonesLeft(1), G.hammer === 1, diff);
    G.aiPlan = shot;
    setCall('TOSKA', `SKIP CALLS ${shot.call}`, 'watch the line — sweepers ready');
    deliver(shot);
  }
  if (G.phase === 'sliding' && !G.shotMode) {
    const humanSweeping = !(MODES[G.modeIndex].ai && G.turnTeam === 1);
    G.wiggle = Math.max(0, G.wiggle - dt * 2.4);
    G.sweep = humanSweeping ? clamp(G.wiggle + (G.spaceHeld ? 0.85 : 0), 0, 1) : clamp((G.aiPlan?.sweep || 0.3) + 0.25, 0, 1);
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      const events = stepStones(G.stones, dt / steps, G.sweep, G.deliveredId);
      for (const e of events) if (e.type === 'hit') { sfx.clack(e.power); burstSteam(e.b.x, e.b.z, 3); }
    }
    const delivered = G.stones.find((s) => s.id === G.deliveredId);
    if (delivered && delivered.live && G.sweep > 0.22 && stoneSpeed(delivered) > 0.6) {
      const last = G.trail[G.trail.length - 1];
      if (!last || Math.hypot(delivered.x - last.x, delivered.z - last.z) > 0.55) {
        G.trail.push({ x: delivered.x, z: delivered.z, t: G.time });
        if (G.trail.length > 220) G.trail.shift();
        burstSteam(delivered.x - 0.4, delivered.z, 1);
        if (Math.random() < 0.3) sfx.sweep();
      }
    }
    if (!anyMoving(G.stones) && G.phaseTimer > 0.8) { G.phase = 'settle'; G.phaseTimer = 0; }
  }
  if (G.phase === 'settle' && G.phaseTimer > 0.85 && !G.shotMode) settleDelivery();
  drawScene();
  requestAnimationFrame(frame);
}
function burstSteam(x, z, n) {
  for (let i = 0; i < n; i++) G.steam.push({ x: x + (Math.random() - 0.5) * 0.5, z: z + (Math.random() - 0.5) * 0.5, t: G.time });
  if (G.steam.length > 90) G.steam.splice(0, G.steam.length - 90);
}

// ---- input: mouse aim, W/S weight, A/D turn, click deliver, wiggle sweep ----
window.addEventListener('mousemove', (e) => {
  const nx = e.clientX / window.innerWidth, ny = e.clientY / window.innerHeight;
  G.wiggle = clamp(G.wiggle + Math.abs(nx - G.lastMouseX) * 5.5, 0, 1.2);
  G.lastMouseX = nx; G.mouseX = nx; G.mouseY = ny;
  if (G.phase === 'aim' && !isAiTurn()) G.aimAngle = clamp((0.5 - ny) * 0.17 - G.spin * 0.030, -0.11, 0.11);
});
window.addEventListener('wheel', (e) => {
  if (G.phase === 'aim') { G.weight = clamp(G.weight - Math.sign(e.deltaY) * 0.09, 4.3, 9.2); updateHud(); }
}, { passive: true });
window.addEventListener('keydown', (e) => {
  ensureAudio();
  const k = e.key.toLowerCase();
  if (k === ' ') { G.spaceHeld = true; e.preventDefault(); }
  if (G.phase !== 'aim' || isAiTurn()) return;
  if (k === 'w' || k === 'arrowup') G.weight = clamp(G.weight + 0.09, 4.3, 9.2);
  if (k === 's' || k === 'arrowdown') G.weight = clamp(G.weight - 0.09, 4.3, 9.2);
  if (k === 'a' || k === 'arrowleft') { G.spin = -0.85; G.aimAngle = clamp(G.aimAngle + 0.024, -0.11, 0.11); }
  if (k === 'd' || k === 'arrowright') { G.spin = 0.85; G.aimAngle = clamp(G.aimAngle - 0.024, -0.11, 0.11); }
  if (k === 'enter') deliver({ angle: G.aimAngle, speed: G.weight, spin: G.spin, call: G.call });
  updateHud();
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') G.spaceHeld = false; });
$('rink').addEventListener('click', () => {
  ensureAudio();
  if (G.phase === 'aim' && !isAiTurn() && $('overlay').classList.contains('hidden')) {
    deliver({ angle: G.aimAngle, speed: G.weight, spin: G.spin, call: G.call });
  }
});
$('throw-btn').addEventListener('click', () => {
  if (G.phase === 'aim' && !isAiTurn()) deliver({ angle: G.aimAngle, speed: G.weight, spin: G.spin, call: G.call });
});
document.querySelectorAll('[data-call]').forEach((btn) => btn.addEventListener('click', () => {
  G.call = btn.dataset.call;
  G.weight = { GUARD: 5.14, DRAW: 5.52, HIT: 6.7, PEEL: 8.35 }[G.call];
  setCall(TEAMS[G.turnTeam].name, `${G.call} CALLED`, 'fine-tune weight with W/S, turn with A/D');
  updateHud();
}));
$('mode-btn').addEventListener('click', () => {
  G.modeIndex = (G.modeIndex + 1) % MODES.length;
  $('mode-btn').textContent = MODES[G.modeIndex].label; resetMatch();
});
$('ends-btn').addEventListener('click', () => {
  G.totalEnds = G.totalEnds === 4 ? 8 : 4;
  $('ends-btn').textContent = `${G.totalEnds} ENDS`; resetMatch();
});
$('camera-btn').addEventListener('click', () => {
  G.cameraMode = G.cameraMode === 'full' ? 'house' : G.cameraMode === 'house' ? 'follow' : 'full';
  $('camera-btn').textContent = { full: '🎥 HOUSE CAM', house: '🎥 FOLLOW CAM', follow: '🎥 FULL SHEET' }[G.cameraMode];
});
$('restart-btn').addEventListener('click', () => { $('overlay').classList.add('hidden'); resetMatch(); });
$('overlay-btn').addEventListener('click', () => {
  ensureAudio(); $('overlay').classList.add('hidden');
  if (G.phase === 'menu' || G.phase === 'matchEnd') resetMatch();
});

// Screenshot staging (?shot=cover|aim|takeout|score) renders real game states for the dossier.
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) {
  G.shotMode = shotParam;
  stageScreenshot(G, shotParam, { setCall, updateHud, toast });
} else {
  resetMatch(); G.phase = 'menu';
}
updateHud();
requestAnimationFrame(frame);
