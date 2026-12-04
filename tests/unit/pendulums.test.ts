import { describe, it, expect } from "vitest";
import { createPendulums, stepPendulums } from "../../src/motion/pendulums";
const shapes = [0, 1, 2].map((anchor) => ({
  anchor,
  length: 2,
  width: 0.92,
  height: 1.2,
  mass: 1,
}));
describe("the suspended prize numerals", () => {
  it("transfers motion on contact and remains finite over repeated contacts", () => {
    const system = createPendulums(shapes);
    for (let i = 0; i < 2400; i++) stepPendulums(system, 1 / 120);
    expect(system.collisions).toBeGreaterThan(0);
    for (const body of system.bodies) {
      expect(Number.isFinite(body.velocity)).toBe(true);
      expect(Math.abs(body.angle)).toBeLessThanOrEqual(0.43);
    }
  });
  it("uses the same fixed physics steps at different rendering frame rates", () => {
    const a = createPendulums(shapes),
      b = createPendulums(shapes);
    for (let i = 0; i < 600; i++) stepPendulums(a, 1 / 60);
    for (let i = 0; i < 300; i++) stepPendulums(b, 1 / 30);
    a.bodies.forEach((body, i) =>
      expect(body.angle).toBeCloseTo(b.bodies[i].angle, 9),
    );
  });
  it("loses energy when the sustaining drive is disabled", () => {
    const system = createPendulums(
      [{ anchor: 0, length: 2, width: 0.8, height: 1, mass: 1 }],
      false,
    );
    const energy = () => {
      const b = system.bodies[0];
      return (
        0.5 * b.inertia * b.velocity ** 2 +
        9.81 * b.mass * b.length * (1 - Math.cos(b.angle))
      );
    };
    const initial = energy();
    for (let i = 0; i < 1200; i++) stepPendulums(system, 1 / 120);
    expect(energy()).toBeLessThan(initial * 0.4);
  });
});
