// KAWAH — Crater Curling. Sheet coordinates: x runs hack -> house, z is across the sheet.
export const SHEET = {
  hackX: -15.5, teeX: 12.5, hogX: 5.9, backX: 15.4, halfWidth: 2.55,
  stoneR: 0.26, rings: [1.83, 1.22, 0.61, 0.16],
};
export const TEAMS = [
  { id: 0, name: 'MERAH', label: 'Merah', color: [0.92, 0.16, 0.20], css: '#eb2a33', dark: '#7d1016' },
  { id: 1, name: 'TOSKA', label: 'Toska', color: [0.05, 0.72, 0.72], css: '#0db8b8', dark: '#065f63' },
];
export const WEIGHT_ZONES = [
  { name: 'GUARD', min: 4.35, max: 5.32, speed: 5.14 },
  { name: 'DRAW', min: 5.32, max: 5.95, speed: 5.52 },
  { name: 'HIT', min: 5.95, max: 7.45, speed: 6.7 },
  { name: 'PEEL', min: 7.45, max: 9.3, speed: 8.35 },
];
export const DIFFICULTIES = {
  santai: { label: 'Santai', aimNoise: 0.020, weightNoise: 0.34, candidates: 26 },
  klub: { label: 'Klub', aimNoise: 0.010, weightNoise: 0.19, candidates: 44 },
  juara: { label: 'Juara Kawah', aimNoise: 0.0045, weightNoise: 0.095, candidates: 72 },
};
export function weightZone(speed) {
  return WEIGHT_ZONES.find((z) => speed >= z.min && speed < z.max) || WEIGHT_ZONES[WEIGHT_ZONES.length - 1];
}
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function dist2(ax, az, bx, bz) { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }
