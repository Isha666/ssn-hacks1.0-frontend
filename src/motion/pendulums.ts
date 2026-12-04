export interface PendulumShape {
  anchor: number;
  length: number;
  width: number;
  height: number;
  mass: number;
}
export interface PendulumBody extends PendulumShape {
  angle: number;
  velocity: number;
  inertia: number;
}
export interface PendulumSystem {
  bodies: PendulumBody[];
  time: number;
  remainder: number;
  collisions: number;
  drive: boolean;
}
export function createPendulums(
  shapes: PendulumShape[],
  drive = true,
): PendulumSystem {
  return {
    bodies: shapes.map((shape, i) => ({
      ...shape,
      angle: i === 0 ? -0.22 : i === shapes.length - 1 ? 0.22 : 0,
      velocity: 0,
      inertia:
        shape.mass *
        (shape.length ** 2 + (shape.width ** 2 + shape.height ** 2) / 12),
    })),
    time: 0,
    remainder: 0,
    collisions: 0,
    drive,
  };
}
function collision(a: PendulumBody, b: PendulumBody) {
  const ca = Math.cos(a.angle),
    sa = Math.sin(a.angle),
    cb = Math.cos(b.angle),
    sb = Math.sin(b.angle),
    ax = a.anchor + sa * a.length,
    ay = -ca * a.length,
    bx = b.anchor + sb * b.length,
    by = -cb * b.length,
    dx = bx - ax,
    dy = by - ay;
  const axes = [
    [ca, sa],
    [-sa, ca],
    [cb, sb],
    [-sb, cb],
  ];
  let overlap = Infinity,
    nx = 0,
    ny = 0;
  for (const [x, y] of axes) {
    const ra =
        Math.abs(x * ca + y * sa) * a.width * 0.5 +
        Math.abs(-x * sa + y * ca) * a.height * 0.5,
      rb =
        Math.abs(x * cb + y * sb) * b.width * 0.5 +
        Math.abs(-x * sb + y * cb) * b.height * 0.5,
      d = dx * x + dy * y,
      o = ra + rb - Math.abs(d);
    if (o <= 0) return false;
    if (o < overlap) {
      overlap = o;
      const sign = d < 0 ? -1 : 1;
      nx = x * sign;
      ny = y * sign;
    }
  }
  const contactX = (ax + bx) * 0.5,
    contactY = (ay + by) * 0.5,
    rax = contactX - a.anchor,
    ray = contactY,
    rbx = contactX - b.anchor,
    rby = contactY,
    ja = rax * ny - ray * nx,
    jb = rbx * ny - rby * nx,
    denominator = (ja * ja) / a.inertia + (jb * jb) / b.inertia;
  if (denominator < 1e-8) return false;
  const relative = jb * b.velocity - ja * a.velocity;
  let hit = false;
  if (relative < -0.002) {
    const impulse = (-(1 + 0.72) * relative) / denominator;
    a.velocity -= (ja * impulse) / a.inertia;
    b.velocity += (jb * impulse) / b.inertia;
    hit = true;
  }
  const correction = (Math.max(0, overlap - 0.002) * 0.65) / denominator;
  a.angle -= (ja * correction) / a.inertia;
  b.angle += (jb * correction) / b.inertia;
  return hit;
}
export function stepPendulums(system: PendulumSystem, delta: number) {
  system.remainder += Math.min(Math.max(delta, 0), 0.1);
  const dt = 1 / 120;
  while (system.remainder >= dt) {
    system.remainder -= dt;
    system.time += dt;
    system.bodies.forEach((body, i) => {
      const drive =
        system.drive && (i === 0 || i === system.bodies.length - 1)
          ? 0.36 * Math.sin(system.time * 1.9 + (i === 0 ? 0 : Math.PI))
          : 0;
      body.velocity +=
        ((-9.81 / body.length) * Math.sin(body.angle) -
          0.14 * body.velocity +
          drive) *
        dt;
      body.angle += body.velocity * dt;
      body.angle = Math.max(-0.42, Math.min(0.42, body.angle));
    });
    for (let iteration = 0; iteration < 3; iteration++)
      for (let i = 0; i < system.bodies.length - 1; i++)
        if (collision(system.bodies[i], system.bodies[i + 1]))
          system.collisions++;
  }
  return system;
}
