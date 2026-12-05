export const clamp = (value: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function smooth(a: number, b: number, value: number) {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export const stops = {
  home: 0,
  about: 0.24,
  date: 0.28,
  duration: 0.3933333333,
  finalists: 0.5066666667,
  members: 0.62,
  prizes: 0.985,
  tracks: 1.02,
} as const;
export const trackProgress = (progress: number) =>
  clamp((progress - 1.02) / 0.56);
export const trackStop = (index: number) => 1.02 + (0.18 + index * 0.16) * 0.56;
export function chapter(p: number) {
  return {
    hero: 1 - smooth(0.045, 0.17, p),
    about: smooth(0.13, 0.23, p) * (1 - smooth(0.9, 0.95, p)),
    opening: smooth(0.64, 0.72, p),
    cards: smooth(0.075, 0.22, p) * (1 - smooth(0.65, 0.76, p)),
    dissolve: smooth(0.7, 0.84, p),
    description: smooth(0.775, 0.82, p) * (1 - smooth(0.89, 0.935, p)),
    prizes: smooth(0.94, 0.985, p),
  };
}
export function cardPhase(p: number) {
  return clamp((p - 0.28) / 0.34) * 3;
}
export function emphasis(p: number, index: number, selected: number | null) {
  return Math.max(0, 1 - Math.abs((selected ?? cardPhase(p)) - index));
}
export function orbitPose(p: number, index: number) {
  const angle = (index * Math.PI) / 2 - (cardPhase(p) * Math.PI) / 2;
  return {
    angle,
    x: Math.sin(angle) * (3.85 + (index % 2) * 0.18),
    y: -0.5 + (index - cardPhase(p)) * 2.25 + Math.sin(angle) * 0.22,
    z: Math.cos(angle) * 2.65,
    front: Math.max(0, Math.cos(angle)),
  };
}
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

export const pathReveal = (progress: number) => smooth(0.76, 0.925, progress);

export const journeyWarmth = (p: number) => smooth(0.77, 0.955, p);
export function helixTravel(p: number) {
  const phase = cardPhase(p);
  return {
    rotation: (-phase * Math.PI) / 2,
    descent: -phase * 1.05 * (1 - smooth(0.65, 0.82, p)),
  };
}
export function prizeArrival(p: number, index: number) {
  const amount = clamp((p - (0.918 + index * 0.004)) / 0.043);
  const offset =
    amount < 0.78
      ? 8 * (1 - (amount / 0.78) ** 2)
      : 0.18 *
        Math.sin(((amount - 0.78) / 0.22) * Math.PI * 2) *
        Math.exp(-(amount - 0.78) * 12);
  return { amount, offset: amount >= 1 ? 0 : offset };
}
