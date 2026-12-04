import { describe, it, expect } from "vitest";
import {
  chapter,
  pathReveal,
  orbitPose,
  spring,
  stops,
} from "../../src/motion/choreography";
describe("the continuous factory journey", () => {
  it("starts with the intro and ends at the reward, without an empty intermediate stage", () => {
    expect(chapter(0).hero).toBe(1);
    expect(chapter(0).dissolve).toBe(0);
    expect(chapter(1).prizes).toBe(1);
    for (let p = 0; p <= 1; p += 0.005) {
      const c = chapter(p);
      expect(c.hero + c.cards + c.dissolve + c.prizes).toBeGreaterThan(0);
    }
  });
  it("brings each fact to the foreground at its own point along the helix", () => {
    for (let i = 0; i < 4; i++) {
      const p = stops.date + (i * (stops.members - stops.date)) / 3,
        pose = orbitPose(p, i);
      expect(pose.x).toBeCloseTo(0, 6);
      expect(pose.z).toBeCloseTo(2.65, 6);
      expect(pose.front).toBeCloseTo(1, 6);
    }
  });
  it("moves the cards vertically along a helix while preserving readable foreground stops", () => {
    const first = orbitPose(stops.date, 0),
      above = orbitPose(stops.date, 1),
      next = orbitPose(stops.duration, 0);
    expect(above.y - first.y).toBeGreaterThan(1);
    expect(next.y).toBeLessThan(first.y - 1);
    for (let i = 0; i < 4; i++)
      expect(
        orbitPose(stops.date + (i * (stops.members - stops.date)) / 3, i).y,
      ).toBeCloseTo(-0.5, 6);
  });
  it("passes cards behind the structure and reverses without changing their paths", () => {
    const p = stops.date;
    expect(orbitPose(p, 2).z).toBeLessThan(0);
    const before = orbitPose(0.45, 1);
    for (const value of [0.6, 0.8, 1, 0.7, 0.45]) orbitPose(value, 1);
    expect(orbitPose(0.45, 1)).toEqual(before);
  });
  it("retains the closed globe through the facts before the description handoff", () => {
    expect(chapter(stops.members).opening).toBe(0);
    expect(chapter(stops.members).dissolve).toBe(0);
    expect(chapter(0.845).description).toBe(1);
    expect(chapter(0.845).opening).toBe(1);
    expect(chapter(0.845).prizes).toBe(0);
  });
  it("lays down the path ahead of camera travel and retracts deterministically", () => {
    expect(pathReveal(0.7)).toBe(0);
    expect(pathReveal(0.97)).toBe(1);
    let previous = 0;
    for (let p = 0.7; p <= 1; p += 0.005) {
      const drawn = pathReveal(p);
      expect(drawn).toBeGreaterThanOrEqual(previous);
      previous = drawn;
    }
    expect(pathReveal(0.84)).toBeGreaterThan(0);
    expect(pathReveal(0.84)).toBeLessThan(0.5);
    const original = pathReveal(0.84);
    pathReveal(0.99);
    expect(pathReveal(0.84)).toBe(original);
  });
  it("settles pointer motion consistently at different frame rates without overshoot", () => {
    const once = spring(0, 0, 1, 1 / 30),
      half = spring(0, 0, 1, 1 / 60),
      twice = spring(half.position, half.velocity, 1, 1 / 60);
    expect(twice.position).toBeCloseTo(once.position, 8);
    expect(twice.velocity).toBeCloseTo(once.velocity, 8);
    expect(once.position).toBeGreaterThan(0);
    expect(once.position).toBeLessThan(1);
  });
});
