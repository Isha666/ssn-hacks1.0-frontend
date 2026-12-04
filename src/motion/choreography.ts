export const clamp = (v: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function smooth(a: number, b: number, v: number) {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export function chapter(p: number) {
  return {
    hero: 1 - smooth(0.06, 0.2, p),
    about: smooth(0.2, 0.34, p),
    opening: smooth(0.12, 0.37, p),
    cards: smooth(0.28, 0.44, p),
  };
}
export function cardPhase(p: number) {
  return clamp((p - 0.4) / 0.6) * 3;
}
export function emphasis(p: number, index: number, selected: number | null) {
  return Math.max(0, 1 - Math.abs((selected ?? cardPhase(p)) - index));
}
// Exact critically damped spring step; pointer response stays stable across frame rates.
export function spring(
  position: number,
  velocity: number,
  target: number,
  dt: number,
  omega = 9,
) {
  const e = Math.exp(-omega * dt),
    x = position - target,
    c = velocity + omega * x;
  return {
    position: target + (x + c * dt) * e,
    velocity: (velocity - omega * c * dt) * e,
  };
}
