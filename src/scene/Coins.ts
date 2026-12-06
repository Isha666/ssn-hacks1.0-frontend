import * as T from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import glyphs from "./prizeGlyphs.json";
import { random } from "./builders";
export function floatingCoins(count: number) {
  const root = new T.Group(),
    rand = random(771),
    dummy = new T.Object3D();
  const finish = new T.MeshStandardMaterial({
    color: "#cf9641",
    emissive: "#d39d4a",
    emissiveIntensity: 0.06,
    metalness: 0.7,
    roughness: 0.38,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    envMapIntensity: 0.6,
  });
  const edge = new T.MeshStandardMaterial({
    color: "#f0bf69",
    emissive: "#ffcb78",
    emissiveIntensity: 0.08,
    metalness: 0.55,
    roughness: 0.4,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const geometry = new T.CylinderGeometry(1, 1, 0.16, 28, 1);
  geometry.rotateX(Math.PI / 2);
  const body = new T.InstancedMesh(geometry, finish, count),
    rimGeometry = new T.TorusGeometry(0.9, 0.035, 6, 28);
  rimGeometry.translate(0, 0, 0.09);
  const rims = new T.InstancedMesh(rimGeometry, edge, count);
  const glyph = (glyphs as Record<string, { d: string }>)["₹"];
  const parsed = new SVGLoader().parse(
    `<svg xmlns="http://www.w3.org/2000/svg"><path d="${glyph.d}" fill="#fff"/></svg>`,
  );
  const shapes = parsed.paths.flatMap((path) => SVGLoader.createShapes(path));
  const markGeometry = mergeGeometries(
    shapes.map(
      (shape) =>
        new T.ExtrudeGeometry(shape, {
          depth: 30,
          bevelEnabled: false,
          curveSegments: 8,
        }),
    ),
  )!;
  markGeometry.computeBoundingBox();
  const bounds = markGeometry.boundingBox!,
    scale = 1.12 / (bounds.max.y - bounds.min.y);
  markGeometry.translate(
    -(bounds.max.x + bounds.min.x) / 2,
    -(bounds.max.y + bounds.min.y) / 2,
    0,
  );
  markGeometry.scale(scale, scale, scale);
  markGeometry.translate(0, 0, 0.09);
  const marks = new T.InstancedMesh(markGeometry, edge, count);
  root.add(body, rims, marks);
  const seeds = Array.from({ length: count }, () => ({
    angle: rand() * Math.PI * 2,
    radius: 3.6 + rand() * 5.2,
    depth: -5.8 + rand() * 7.4,
    scale: 0.12 + rand() * 0.16,
    speed: 0.1 + rand() * 0.13,
    position: new T.Vector3(),
  }));
  for (const mesh of [body, rims, marks]) {
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
  }
  let wasVisible = false;
  let previousChestPhase = 0;
  const start = new T.Vector3(),
    cursor = new T.Vector3(),
    target = new T.Vector3();
  function update(
    time: number,
    warmth: number,
    center: number,
    launch: number,
    pointer: T.Vector3,
    origin: T.Vector3,
    dt: number,
    instant = false,
    scroll = 0,
    scrollForce = 0,
    chestOpen = 1,
    chestPhase = 0,
    burstEnabled = false,
  ) {
    root.position.x = center;
    start.copy(origin).sub(root.position);
    cursor.copy(pointer).sub(root.position);
    root.visible = launch > 0.001;
    if (!root.visible) {
      wasVisible = false;
      return;
    }
    if (!wasVisible) seeds.forEach((seed) => seed.position.copy(start));
    if (burstEnabled && chestPhase < previousChestPhase)
      seeds.slice(-6).forEach((seed) => seed.position.copy(start));
    previousChestPhase = chestPhase;
    const gust = burstEnabled
      ? T.MathUtils.smoothstep(chestPhase, 0.04, 0.16) *
        (1 - T.MathUtils.smoothstep(chestPhase, 0.18, 0.43))
      : 0;
    wasVisible = true;
    finish.opacity = edge.opacity =
      T.MathUtils.smoothstep(launch, 0, 0.18) * 0.86;
    seeds.forEach((seed, i) => {
      const age = T.MathUtils.clamp(
          (launch - (i / count) * 0.35) / (1 - (i / count) * 0.35),
          0,
          1,
        ),
        build = age * age * (3 - 2 * age),
        a = seed.angle + time * seed.speed + scroll * Math.PI * 5;
      target.set(
        Math.cos(a) * seed.radius,
        Math.sin(a) * seed.radius * 0.73 + 0.5,
        seed.depth,
      );
      const chase = 0.18 + (i % 7) * 0.035;
      const bend = Math.max(-1, Math.min(1, scrollForce * 35));
      target.x += Math.sin(a * 2 + scroll * 9) * bend * 1.5;
      target.y += Math.cos(a * 3) * bend;
      target.z += Math.sin(a) * bend * 2;
      target.lerp(cursor, chase);
      if (i % 7 === 0) {
        target.x += Math.cos(a) * 0.45;
        target.y += Math.sin(a) * 0.45;
      }
      const burstIndex = i - (count - 6);
      const burstCoin = burstIndex >= 0 && burstEnabled;
      const flight = T.MathUtils.clamp(
        (chestPhase - 0.08 - burstIndex * 0.022) / 0.28,
        0,
        1,
      );
      target.y += chestOpen * 0.45;
      target.lerpVectors(
        start,
        target,
        build * (burstCoin ? T.MathUtils.smoothstep(flight, 0, 1) : 1),
      );
      if (burstCoin) {
        target.y += Math.sin(flight * Math.PI) * 3.6;
        target.z += Math.sin(flight * Math.PI) * 2.2;
      } else {
        const side = target.x < start.x ? -1 : 1;
        const edgeX = start.x + side * 0.85;
        const distance = Math.hypot(
          target.x - edgeX,
          target.y - start.y,
          target.z - start.z,
        );
        const pressure = gust * Math.exp(-distance * 0.24);
        target.x += side * pressure * 2.4;
        target.y += pressure * 1.35;
      }
      target.y += Math.sin(age * Math.PI) * 1.8;
      const follow = instant
        ? 1
        : 1 - Math.exp(-dt * (i < 8 ? 8 - i * 0.45 : 5));
      seed.position.lerp(target, follow);
      dummy.position.copy(seed.position);
      dummy.rotation.set(
        Math.sin(a) * 0.4,
        a + time * 0.23,
        seed.angle + time * 0.12,
      );
      const coinSize =
        seed.scale *
        T.MathUtils.smoothstep(age, 0, 0.12) *
        (burstCoin
          ? T.MathUtils.smoothstep(flight, 0, 0.15) *
            (1 - T.MathUtils.smoothstep(chestPhase, 0.78, 0.99))
          : 1);
      dummy.scale.set(
        coinSize * (1 + Math.abs(bend) * 0.25),
        coinSize * (1 - Math.abs(bend) * 0.12),
        coinSize,
      );
      dummy.updateMatrix();
      for (const mesh of [body, rims, marks]) mesh.setMatrixAt(i, dummy.matrix);
    });
    for (const mesh of [body, rims, marks])
      mesh.instanceMatrix.needsUpdate = true;
    void warmth;
  }
  return { root, update };
}
