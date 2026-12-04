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
    color: "#c8a351",
    metalness: 0.7,
    roughness: 0.38,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    envMapIntensity: 0.6,
  });
  const edge = new T.MeshStandardMaterial({
    color: "#e8c779",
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
    radius: 3 + rand() * 3.2,
    depth: -3 - rand() * 5,
    scale: 0.12 + rand() * 0.16,
    speed: 0.1 + rand() * 0.13,
  }));
  for (const mesh of [body, rims, marks]) {
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
  }
  function update(time: number, warmth: number, center: number) {
    root.visible = warmth > 0.18;
    if (!root.visible) return;
    root.position.x = center;
    finish.opacity = edge.opacity =
      T.MathUtils.smoothstep(warmth, 0.18, 0.8) * 0.75;
    seeds.forEach((seed, i) => {
      const a = seed.angle + time * seed.speed;
      dummy.position.set(
        Math.cos(a) * seed.radius,
        Math.sin(a) * seed.radius * 0.65 + 0.5,
        seed.depth,
      );
      dummy.rotation.set(
        Math.sin(a) * 0.4,
        a + time * 0.23,
        seed.angle + time * 0.12,
      );
      dummy.scale.setScalar(seed.scale);
      dummy.updateMatrix();
      for (const mesh of [body, rims, marks]) mesh.setMatrixAt(i, dummy.matrix);
    });
    for (const mesh of [body, rims, marks])
      mesh.instanceMatrix.needsUpdate = true;
  }
  return { root, update };
}
