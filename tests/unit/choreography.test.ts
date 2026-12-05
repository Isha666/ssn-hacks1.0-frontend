import { describe, it, expect } from "vitest";
import {
  chapter,
  journeyWarmth,
  helixTravel,
  prizeArrival,
  pathReveal,
  orbitPose,
  spring,
  stops,
  timelineProgress,
  timelineFocus,
  activeMilestoneIndex,
  timelineStop,
  journeyProgress,
  journeyScrollPosition,
  countdownTo,
  indiaClockAngles,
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
  it("turns and descends through the facts, then releases that camera descent before the description", () => {
    expect(helixTravel(stops.date).rotation).toBeCloseTo(0);
    expect(helixTravel(stops.date).descent).toBeCloseTo(0);
    expect(helixTravel(stops.members).rotation).toBeCloseTo(-Math.PI * 1.5, 6);
    expect(helixTravel(stops.members).descent).toBeCloseTo(-3.15, 6);
    expect(helixTravel(0.845).descent).toBeCloseTo(0);
  });
  it("warms the approach before the prize and staggers the dropping numerals", () => {
    expect(journeyWarmth(0.865)).toBeGreaterThan(0.5);
    expect(chapter(0.865).prizes).toBe(0);
    expect(prizeArrival(0.94, 0).offset).toBeLessThan(
      prizeArrival(0.94, 6).offset,
    );
    for (let i = 0; i < 7; i++) {
      expect(prizeArrival(0.89, i).offset).toBe(8);
      expect(prizeArrival(0.99, i)).toEqual({ amount: 1, offset: 0 });
    }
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
  it("extends scroll after Timeline while preserving every earlier global stop", () => {
    expect(journeyProgress(0)).toBe(0);
    expect(journeyProgress(0.5)).toBeCloseTo(1.02, 12);
    expect(journeyProgress(2 / 3)).toBeCloseTo(1.58, 12);
    expect(journeyProgress(5 / 6)).toBeCloseTo(2.14, 12);
    expect(journeyProgress(1)).toBeCloseTo(2.7, 12);
    for (const progress of [
      0, 0.28, 0.62, 0.845, 0.985, 1.02, 1.58, 1.7, 2.14, 2.42, 2.7,
    ])
      expect(journeyProgress(journeyScrollPosition(progress))).toBeCloseTo(
        progress,
        12,
      );
  });
  it("maps all six timeline milestones to ordered readable stops", () => {
    const stops = Array.from({ length: 6 }, (_, i) => timelineStop(i));
    expect(stops[0]).toBeGreaterThan(1.58);
    expect(stops[5]).toBeLessThan(2.14);
    expect(stops.every((stop, i) => i === 0 || stop > stops[i - 1])).toBe(true);
    stops.forEach((stop, i) => {
      const local = timelineProgress(stop);
      expect(timelineFocus(local)).toBeCloseTo(i, 8);
      expect(activeMilestoneIndex(local)).toBe(i);
    });
    const forward = Array.from({ length: 101 }, (_, i) =>
      timelineFocus(i / 100),
    );
    const reverse = Array.from({ length: 101 }, (_, i) =>
      timelineFocus(1 - i / 100),
    ).reverse();
    reverse.forEach((focus, index) =>
      expect(focus).toBeCloseTo(forward[index], 12),
    );
  });
  it("calculates a timezone-aware countdown and clamps completed events at zero", () => {
    const target = "2027-01-10T09:00:00+05:30",
      now = Date.parse("2027-01-09T09:00:00+05:30");
    expect(countdownTo(target, now)).toEqual({
      state: "counting",
      days: 1,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
    expect(countdownTo(target, Date.parse(target))).toEqual({
      state: "started",
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
    expect(countdownTo(null, now).state).toBe("pending");
    expect(countdownTo("invalid", now).state).toBe("pending");
  });
  it("drives the analog clock from India Standard Time independently of scroll", () => {
    // 03:30 UTC === 09:00:00 IST (UTC+05:30)
    const angles = indiaClockAngles(Date.UTC(2027, 0, 9, 3, 30));
    expect(angles.hour).toBeCloseTo(Math.PI * 1.5, 10);
    expect(angles.minute).toBeCloseTo(0, 10);
    expect(angles.second).toBeCloseTo(0, 10);
  });
});
