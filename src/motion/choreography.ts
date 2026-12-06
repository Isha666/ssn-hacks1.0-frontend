export const SECTION_ANCHORS = {
  tracks: { x: 29.5, y: -5.8, z: -11.5 },
  timeline: { x: 49.5, y: -13.2, z: -25.0 },
  registration: { x: 71.5, y: -21.6, z: -40.5 },
} as const;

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
  brochure: 0.898,
  prizes: 0.995,
  tracks: 1.02,
  timeline: 1.58,
  registration: 2.14,
} as const;
export const trackProgress = (progress: number) =>
  clamp((progress - 1.02) / 0.56);
export const trackStop = (index: number) =>
  1.02 + (0.18 + Math.max(0, Math.min(4, index)) * 0.16) * 0.56;
export const timelineProgress = (progress: number) =>
  clamp((progress - 1.58) / 0.56);
export const timelineFocus = (local: number) =>
  clamp((local - 0.18) / 0.64) * 5;
export const activeMilestoneIndex = (local: number) =>
  Math.max(0, Math.min(5, Math.round(timelineFocus(local))));
export const timelineStop = (index: number) =>
  1.58 + (0.18 + Math.max(0, Math.min(5, index)) * 0.128) * 0.56;
export const registrationProgress = (progress: number) =>
  clamp((progress - 2.14) / 0.56);
export const registrationUnroll = (progress: number) =>
  smooth(2.1, 2.34, progress);
export const registrationStop = 2.42;

// Piecewise scroll mapping keeps Hero-Timeline distances intact and adds 152svh for Registration.
const prizeEndScroll = 0.5;
const tracksEndScroll = 2 / 3;
const timelineEndScroll = 5 / 6;

export function journeyProgress(scrollProgress: number) {
  const q = clamp(scrollProgress);
  if (q <= prizeEndScroll) return (q / prizeEndScroll) * 1.02;
  if (q <= tracksEndScroll)
    return (
      1.02 + ((q - prizeEndScroll) / (tracksEndScroll - prizeEndScroll)) * 0.56
    );
  if (q <= timelineEndScroll)
    return (
      1.58 +
      ((q - tracksEndScroll) / (timelineEndScroll - tracksEndScroll)) * 0.56
    );
  return 2.14 + ((q - timelineEndScroll) / (1 - timelineEndScroll)) * 0.56;
}
export function journeyScrollPosition(progress: number) {
  const p = clamp(progress, 0, 2.7);
  if (p <= 1.02) return (p / 1.02) * prizeEndScroll;
  if (p <= 1.58)
    return (
      prizeEndScroll + ((p - 1.02) / 0.56) * (tracksEndScroll - prizeEndScroll)
    );
  if (p <= 2.14)
    return (
      tracksEndScroll +
      ((p - 1.58) / 0.56) * (timelineEndScroll - tracksEndScroll)
    );
  return timelineEndScroll + ((p - 2.14) / 0.56) * (1 - timelineEndScroll);
}
export function countdownTo(target: string | null, nowMs: number) {
  if (!target)
    return {
      state: "pending" as const,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  const remaining = Date.parse(target) - nowMs;
  if (!Number.isFinite(remaining))
    return {
      state: "pending" as const,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  const seconds = Math.max(0, Math.floor(remaining / 1000));
  return {
    state: remaining <= 0 ? ("started" as const) : ("counting" as const),
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  };
}
export function indiaClockAngles(nowMs: number) {
  const local = new Date(nowMs + 330 * 60_000);
  const seconds = local.getUTCSeconds() + local.getUTCMilliseconds() / 1000;
  const minutes = local.getUTCMinutes() + seconds / 60;
  const hours = (local.getUTCHours() % 12) + minutes / 60;
  return {
    second: (seconds / 60) * Math.PI * 2,
    minute: (minutes / 60) * Math.PI * 2,
    hour: (hours / 12) * Math.PI * 2,
  };
}
export function chapter(p: number) {
  return {
    hero: 1 - smooth(0.045, 0.17, p),
    about: smooth(0.13, 0.23, p) * (1 - smooth(0.9, 0.95, p)),
    opening: smooth(0.64, 0.72, p),
    cards: smooth(0.075, 0.22, p) * (1 - smooth(0.65, 0.76, p)),
    dissolve: smooth(0.7, 0.84, p),
    description: smooth(0.775, 0.82, p) * (1 - smooth(0.846, 0.86, p)),
    prizes: smooth(0.94, 0.985, p) * (1 - smooth(1, 1.025, p)),
    tracks: smooth(1.03, 1.105, p) * (1 - smooth(1.52, 1.59, p)),
    timeline: smooth(1.58, 1.66, p) * (1 - smooth(2.05, 2.16, p)),
    registration: smooth(2.13, 2.25, p),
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

export const journeyWarmth = (p: number) =>
  smooth(0.91, 0.955, p) * (1 - smooth(1, 1.03, p));
export const journeyMint = (p: number) => smooth(2.04, 2.26, p);

export function helixTravel(p: number) {
  const phase = cardPhase(p);
  return {
    rotation: (-phase * Math.PI) / 2,
    descent: -phase * 1.05 * (1 - smooth(0.65, 0.82, p)),
  };
}
export function prizeArrival(p: number, index: number) {
  const amount = clamp((p - (0.937 + index * 0.003)) / 0.034);
  const offset =
    amount < 0.78
      ? 8 * (1 - (amount / 0.78) ** 2)
      : 0.18 *
        Math.sin(((amount - 0.78) / 0.22) * Math.PI * 2) *
        Math.exp(-(amount - 0.78) * 12);
  return { amount, offset: amount >= 1 ? 0 : offset };
}
