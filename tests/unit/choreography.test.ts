import { describe, it, expect } from "vitest";
import { chapter, emphasis, spring } from "../../src/motion/choreography";
describe("reversible scene choreography", () => {
  it("preserves the closed readable opening and fully revealed About state", () => {
    expect(chapter(0)).toEqual({ hero: 1, about: 0, opening: 0, cards: 0 });
    expect(chapter(1)).toEqual({ hero: 0, about: 1, opening: 1, cards: 1 });
  });
  it("keeps visible content through the handover without a black-frame gap", () => {
    for (let p = 0; p <= 1; p += 0.005) {
      const c = chapter(p);
      expect(c.hero > 0 || c.about > 0 || c.opening > 0).toBe(true);
      expect(c.opening).toBeGreaterThanOrEqual(0);
      expect(c.opening).toBeLessThanOrEqual(1);
    }
  });
  it("maps scroll to each fact and allows explicit accessible selection", () => {
    expect(emphasis(0.4, 0, null)).toBe(1);
    expect(emphasis(0.6, 1, null)).toBeCloseTo(1);
    expect(emphasis(0.8, 2, null)).toBeCloseTo(1);
    expect(emphasis(1, 3, null)).toBe(1);
    expect(emphasis(0.5, 3, 3)).toBe(1);
  });
  it("has a frame-rate-independent pointer spring without overshoot", () => {
    const once = spring(0, 0, 1, 1 / 30);
    const half = spring(0, 0, 1, 1 / 60);
    const twice = spring(half.position, half.velocity, 1, 1 / 60);
    expect(twice.position).toBeCloseTo(once.position, 8);
    expect(twice.velocity).toBeCloseTo(once.velocity, 8);
    expect(once.position).toBeGreaterThan(0);
    expect(once.position).toBeLessThan(1);
  });
});
