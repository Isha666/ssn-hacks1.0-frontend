import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { facts } from "../content/event";

export function random(seed = 147) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
export const mesh = (
  geometry: T.BufferGeometry,
  material: T.Material,
  parent: T.Object3D,
  x = 0,
  y = 0,
  z = 0,
) => {
  const object = new T.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
};
export function materials() {
  const chrome = new T.MeshPhysicalMaterial({
    color: "#ddd7ed",
    metalness: 0.8,
    roughness: 0.3,
    clearcoat: 0.45,
    envMapIntensity: 0.55,
  });
  const dark = new T.MeshStandardMaterial({
    color: "#2a233d",
    metalness: 0.85,
    roughness: 0.28,
  });
  const pearl = new T.MeshPhysicalMaterial({
    color: "#bcb0d8",
    metalness: 0.65,
    roughness: 0.22,
    clearcoat: 1,
  });
  const glow = (color: string, power = 1.5) =>
    new T.MeshBasicMaterial({
      color: new T.Color(color).multiplyScalar(Math.min(power, 1.1)),
      toneMapped: false,
    });
  return { chrome, dark, pearl, glow };
}
export type Finishes = ReturnType<typeof materials>;
export function ribbon(phase = 0, height = 9.5, turns = 1.22, widthScale = 1) {
  const positions = [],
    uv = [],
    indices = [],
    rings = 230,
    sides = 20;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings,
      a = t * Math.PI * 2 * turns + phase,
      r0 =
        1.65 +
        0.31 * Math.sin(t * 9 + phase) +
        0.35 * Math.exp(-Math.pow((t - 0.5) * 5, 2)),
      edgeA = Math.min(1, t / 0.1),
      edgeB = Math.min(1, (1 - t) / 0.1),
      envelope =
        edgeA * edgeA * (3 - 2 * edgeA) * edgeB * edgeB * (3 - 2 * edgeB),
      r = r0 * envelope,
      y = (t - 0.5) * height;
    const centre = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r * 0.77);
    const tangent = new T.Vector3(
      -Math.sin(a) * r * turns * 6.28,
      height,
      Math.cos(a) * r * 0.77 * turns * 6.28,
    ).normalize();
    const normal = new T.Vector3(Math.cos(a), 0, Math.sin(a)).normalize();
    const binormal = new T.Vector3().crossVectors(tangent, normal).normalize();
    const width =
      (0.26 + 0.29 * Math.sin(t * 6.28 + phase) ** 2) *
      (0.35 + 0.65 * Math.sin(Math.PI * t) ** 0.35);
    const thick = 0.095 + 0.055 * Math.sin(t * 11 + phase) ** 2;
    const twist = t * 7 + phase;
    for (let j = 0; j <= sides; j++) {
      const theta = (j / sides) * 6.28;
      const xx =
          Math.cos(theta) * width * widthScale * (0.12 + 0.88 * envelope),
        zz = Math.sin(theta) * thick * (0.12 + 0.88 * envelope);
      const u = xx * Math.cos(twist) - zz * Math.sin(twist),
        v = xx * Math.sin(twist) + zz * Math.cos(twist);
      const p = centre
        .clone()
        .addScaledVector(normal, u)
        .addScaledVector(binormal, v);
      positions.push(p.x, p.y, p.z);
      uv.push(j / sides, t);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < sides; j++) {
      const k = i * (sides + 1) + j;
      indices.push(
        k,
        k + 1,
        k + sides + 1,
        k + 1,
        k + sides + 2,
        k + sides + 1,
      );
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
export function createCity(f: Finishes) {
  const root = new T.Group(),
    rand = random(74),
    windowPoints: T.Vector3[] = [],
    treePoints: T.Vector3[] = [];
  const building = new T.MeshPhysicalMaterial({
    color: "#a89bc8",
    metalness: 0.5,
    roughness: 0.22,
    clearcoat: 1,
  });
  const roof = new T.MeshStandardMaterial({
    color: "#d9b6ff",
    metalness: 0.68,
    roughness: 0.22,
  });
  const grass = new T.MeshStandardMaterial({
    color: "#53786c",
    roughness: 0.8,
  });
  const levels = [
    { x: 0, y: -0.9, z: 0, r: 1.15 },
    { x: -0.3, y: -0.2, z: -0.08, r: 0.8 },
    { x: 0.3, y: 0.47, z: -0.24, r: 0.5 },
  ];
  for (const [level, p] of levels.entries()) {
    mesh(
      new T.CylinderGeometry(p.r, p.r * 0.97, 0.075, 48),
      f.pearl,
      root,
      p.x,
      p.y,
      p.z,
    );
    mesh(
      new T.CylinderGeometry(p.r * 0.96, p.r * 0.96, 0.018, 48),
      grass,
      root,
      p.x,
      p.y + 0.047,
      p.z,
    );
    const rim = mesh(
      new T.TorusGeometry(p.r, 0.018, 6, 64),
      f.glow("#b1edf1"),
      root,
      p.x,
      p.y + 0.028,
      p.z,
    );
    rim.rotation.x = Math.PI / 2;
    for (let j = 0; j < 14 - level * 3; j++) {
      const a = j * 2.399,
        r = p.r * (0.25 + rand() * 0.58),
        x = p.x + Math.cos(a) * r,
        z = p.z + Math.sin(a) * r;
      const h = 0.2 + rand() * (level === 0 ? 0.48 : 0.58),
        w = 0.055 + rand() * 0.06;
      mesh(
        new T.BoxGeometry(w, h, w * 0.9),
        building,
        root,
        x,
        p.y + 0.05 + h / 2,
        z,
      );
      mesh(
        new T.ConeGeometry(w * 0.74, 0.12, 4),
        roof,
        root,
        x,
        p.y + h + 0.1,
        z,
      ).rotation.y = Math.PI / 4;
      for (let k = 0; k < 5; k++)
        windowPoints.push(
          new T.Vector3(x + w * 0.51, p.y + 0.1 + (k * h) / 6, z),
        );
      treePoints.push(
        new T.Vector3(
          p.x + Math.cos(a + 0.3) * p.r * 0.82,
          p.y + 0.09,
          p.z + Math.sin(a + 0.3) * p.r * 0.82,
        ),
      );
    }
  }
  // Palace: a central nave, flanking wings, stepped plinths, crown spires and arched bridges.
  mesh(new T.BoxGeometry(0.38, 0.7, 0.38), f.pearl, root, 0.1, 0.2, 0.15);
  mesh(
    new T.ConeGeometry(0.31, 0.32, 4),
    roof,
    root,
    0.1,
    0.71,
    0.15,
  ).rotation.y = Math.PI / 4;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      x = 0.1 + Math.cos(a) * 0.45,
      z = 0.15 + Math.sin(a) * 0.45,
      h = 0.75 + (i % 2) * 0.22;
    mesh(
      new T.CylinderGeometry(0.055, 0.075, h, 8),
      building,
      root,
      x,
      -0.2 + h / 2,
      z,
    );
    mesh(new T.ConeGeometry(0.09, 0.23, 8), roof, root, x, -0.2 + h + 0.1, z);
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(x, -0.15, z),
      new T.Vector3(x * 0.7, 0.25, z * 0.7),
      new T.Vector3(0.1, 0.4, 0.15),
    ]);
    mesh(new T.TubeGeometry(curve, 12, 0.017, 5, false), f.chrome, root);
  }
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  for (const object of [...root.children])
    if (object instanceof T.Mesh) {
      object.updateMatrix();
      const entries = batches.get(object.material) || [];
      entries.push(object.geometry.clone().applyMatrix4(object.matrix));
      batches.set(object.material, entries);
      root.remove(object);
      object.geometry.dispose();
    }
  for (const [material, geometries] of batches) {
    const merged = mergeGeometries(
      geometries.map((g) => (g.index ? g.toNonIndexed() : g)),
    );
    if (merged) root.add(new T.Mesh(merged, material));
    geometries.forEach((g) => g.dispose());
  }
  const dummy = new T.Object3D(),
    windows = new T.InstancedMesh(
      new T.BoxGeometry(0.007, 0.026, 0.025),
      f.glow("#c4f9ed", 2),
      windowPoints.length,
    );
  windowPoints.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.updateMatrix();
    windows.setMatrixAt(i, dummy.matrix);
  });
  root.add(windows);
  const trees = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.047, 1),
    grass,
    treePoints.length,
  );
  treePoints.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.scale.set(1, 1.4, 1);
    dummy.updateMatrix();
    trees.setMatrixAt(i, dummy.matrix);
  });
  root.add(trees);
  const water = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 vUv;uniform float time;void main(){float a=pow(sin(vUv.x*3.14159),.6)*(0.5+0.5*sin(vUv.x*85.+vUv.y*10.+time*4.));gl_FragColor=vec4(.3,.9,1.,a*.55);}",
  });
  for (let i = 0; i < 4; i++) {
    const fall = mesh(
      new T.PlaneGeometry(0.1, 0.65),
      water,
      root,
      -0.64 + i * 0.34,
      -0.57,
      0.62 - Math.sin(i) * 0.2,
    );
    fall.rotation.y = i * 0.4;
  }
  const cars = new T.Group();
  root.add(cars);
  for (let i = 0; i < 5; i++) {
    const car = mesh(new T.CapsuleGeometry(0.017, 0.065, 2, 5), f.chrome, cars);
    car.rotation.z = Math.PI / 2;
    mesh(
      new T.SphereGeometry(0.011, 6, 4),
      f.glow("#c4fdff", 3),
      car,
      0,
      0.045,
      0,
    );
  }
  return { root, water, cars };
}
export function createEngine(f: Finishes) {
  const root = new T.Group(),
    spiral = new T.Group();
  root.add(spiral);
  for (let i = 0; i < 3; i++) {
    const material = f.chrome.clone();
    material.transparent = true;
    const geo = ribbon(i * 2.094, 8.6, 1.08, 0.62),
      full = ribbon(i * 2.094, 12.8, i === 1 ? 1.08 : 1.22, 1);
    geo.morphAttributes.position = [full.getAttribute("position")];
    geo.morphAttributes.normal = [full.getAttribute("normal")];
    const arm = mesh(geo, material, spiral);
    arm.morphTargetInfluences![0] = 0;
  }
  // The ribbon tapers into sockets on a single, continuous central suspension.
  const spine = mesh(
    new T.CylinderGeometry(0.032, 0.032, 1, 12),
    f.chrome,
    root,
  );
  const axisCaps = [-1, 1].map((sign) => {
    const mount = new T.Group();
    root.add(mount);
    mesh(new T.CylinderGeometry(0.14, 0.14, 0.16, 24), f.chrome, mount);
    const trim = mesh(
      new T.TorusGeometry(0.142, 0.018, 8, 32),
      f.glow("#b5e1de", 1),
      mount,
    );
    trim.rotation.x = Math.PI / 2;
    mount.position.y = sign * 4.3;
    return mount;
  });
  const capProfile = [
    new T.Vector2(0, 0),
    new T.Vector2(0.22, 0),
    new T.Vector2(0.85, 0.12),
    new T.Vector2(1.08, 0.24),
    new T.Vector2(1.02, 0.33),
    new T.Vector2(0.76, 0.52),
    new T.Vector2(0.46, 0.7),
    new T.Vector2(0.24, 0.87),
    new T.Vector2(0.1, 1.02),
    new T.Vector2(0, 1.05),
  ];
  mesh(new T.LatheGeometry(capProfile, 80), f.chrome, root, 0, 3.2, 0);
  for (const [radius, y] of [
    [1.04, 3.44],
    [0.78, 3.71],
    [0.26, 4.07],
  ]) {
    const ring = mesh(
      new T.TorusGeometry(radius, 0.018, 8, 64),
      f.glow("#c8b3e3", 1),
      root,
      0,
      y,
      0,
    );
    ring.rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      petal = new T.CatmullRomCurve3([
        new T.Vector3(Math.cos(a) * 0.14, 4.17, Math.sin(a) * 0.14),
        new T.Vector3(Math.cos(a) * 0.7, 3.93, Math.sin(a) * 0.7),
        new T.Vector3(Math.cos(a) * 1.05, 3.45, Math.sin(a) * 1.05),
      ]);
    mesh(new T.TubeGeometry(petal, 24, 0.018, 7, false), f.pearl, root);
    const crystal = mesh(
      new T.OctahedronGeometry(0.085, 0),
      f.pearl,
      root,
      Math.cos(a) * 0.94,
      3.05,
      Math.sin(a) * 0.94,
    );
    crystal.scale.y = 1.9;
    mesh(
      new T.CylinderGeometry(0.009, 0.009, 0.25, 6),
      f.chrome,
      root,
      Math.cos(a) * 0.94,
      3.33,
      Math.sin(a) * 0.94,
    );
  }
  const baseProfile = [
    new T.Vector2(0, 0),
    new T.Vector2(0.13, 0),
    new T.Vector2(0.24, 0.12),
    new T.Vector2(0.58, 0.24),
    new T.Vector2(0.95, 0.36),
    new T.Vector2(1.01, 0.43),
    new T.Vector2(0.86, 0.5),
    new T.Vector2(0, 0.5),
  ];
  mesh(new T.LatheGeometry(baseProfile, 64), f.chrome, root, 0, -2.35, 0);
  const baseRim = mesh(
    new T.TorusGeometry(0.95, 0.018, 8, 64),
    f.glow("#a9dbd9", 1),
    root,
    0,
    -1.99,
    0,
  );
  baseRim.rotation.x = Math.PI / 2;
  const pendant = mesh(
    new T.OctahedronGeometry(0.14, 1),
    f.pearl,
    root,
    0,
    -2.52,
    0,
  );
  pendant.scale.y = 1.8;
  const topLight = mesh(
    new T.CylinderGeometry(0.23, 0.23, 0.025, 32),
    f.glow("#ffdab8", 2),
    root,
    0,
    3.2,
    0,
  );
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    mesh(
      new T.CylinderGeometry(0.02, 0.02, 1.6, 8),
      f.chrome,
      root,
      Math.cos(a) * 0.86,
      2.4,
      Math.sin(a) * 0.86,
    );
  }
  for (const y of [1.58, -1.87]) {
    mesh(
      new T.CylinderGeometry(0.88, 0.88, 0.13, 64, 1, true),
      f.chrome,
      root,
      0,
      y,
      0,
    );
    const hoop = mesh(
      new T.TorusGeometry(0.87, 0.022, 8, 64),
      f.pearl,
      root,
      0,
      y + 0.07,
      0,
    );
    hoop.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      mesh(
        new T.SphereGeometry(0.037, 8, 6),
        f.glow(i % 2 ? "#a0f2ef" : "#d19cff", 3),
        root,
        Math.cos(a) * 0.87,
        y,
        Math.sin(a) * 0.87,
      );
    }
  }
  const city = createCity(f);
  root.add(city.root);
  city.root.position.y = -0.17;
  const ribs: T.Group[] = [],
    glassParts: T.Mesh[] = [];
  const glass = new T.MeshPhysicalMaterial({
    color: "#c8bdff",
    metalness: 0.05,
    roughness: 0.06,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    side: T.DoubleSide,
    clearcoat: 1,
    envMapIntensity: 0.5,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      hinge = new T.Group();
    hinge.position.set(Math.cos(a) * 0.87, 1.58, Math.sin(a) * 0.87);
    root.add(hinge);
    const curvePoints = [];
    for (let k = 0; k <= 32; k++) {
      const t = k / 32,
        ang = t * Math.PI;
      const r = 0.87 + 0.84 * Math.sin(ang);
      curvePoints.push(
        new T.Vector3(
          Math.cos(a) * (r - 0.87),
          -t * 3.45,
          Math.sin(a) * (r - 0.87),
        ),
      );
    }
    mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(curvePoints),
        40,
        0.035,
        7,
        false,
      ),
      f.chrome,
      hinge,
    );
    ribs.push(hinge);
    const part = mesh(
      new T.SphereGeometry(1.71, 16, 28, a, Math.PI / 3, 0, Math.PI),
      glass.clone(),
      root,
      0,
      -0.145,
      0,
    );
    glassParts.push(part);
  }
  const fragments = new T.InstancedMesh(
      new T.OctahedronGeometry(0.035, 0),
      f.chrome,
      72,
    ),
    fragmentSeeds = Array.from({ length: 72 }, (_, i) => {
      const a = i * 2.399,
        y = ((i % 18) / 17 - 0.5) * 3.2;
      return new T.Vector3(Math.cos(a) * 1.7, y, Math.sin(a) * 1.7);
    });
  root.add(fragments);
  fragments.visible = false;
  const casing = new T.Group();
  for (const child of [...root.children]) {
    if (child !== spiral && child !== city.root && child !== fragments) {
      root.remove(child);
      casing.add(child);
    }
  }
  const casingMaterials: T.Material[] = [];
  casing.traverse((object) => {
    if (object instanceof T.Mesh) {
      const material = object.material.clone();
      material.transparent = true;
      object.material = material;
      casingMaterials.push(material);
    }
  });
  root.add(casing);
  const seedMaterial = f.glow("#d3baff", 1.7),
    seed = mesh(new T.IcosahedronGeometry(0.07, 2), seedMaterial, root);
  seed.visible = false;
  return {
    root,
    spiral,
    ribs,
    glassParts,
    city,
    topLight,
    fragments,
    fragmentSeeds,
    casing,
    spine,
    axisCaps,
    casingMaterials,
    seed,
  };
}
const vertex =
  "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
export function createThread(f: Finishes) {
  const root = new T.Group();
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, -3.5, 0),
    new T.Vector3(-1.8, -4.15, 0.8),
    new T.Vector3(3.3, -3.8, 0.6),
    new T.Vector3(5, -1, -0.8),
    new T.Vector3(5.8, 4.2, 0.3),
    new T.Vector3(9.4, 4.2, 0),
    new T.Vector3(12.444, 2.444, 0),
  ]);
  const cableMaterial = f.chrome.clone();
  cableMaterial.transparent = true;
  const barrierWarp = { value: 0 };
  const warpGLSL =
    "transformed.x+=sin(uv.x*42.)*barrierWarp*sin(uv.x*3.141593);transformed.y+=cos(uv.x*34.)*barrierWarp*.3*sin(uv.x*3.141593);";
  cableMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.barrierWarp = barrierWarp;
    shader.vertexShader =
      "uniform float barrierWarp;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + warpGLSL,
      );
  };
  cableMaterial.customProgramCacheKey = () => "barrier-conduit";

  mesh(new T.TubeGeometry(curve, 160, 0.055, 8, false), cableMaterial, root);
  const signal = new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      opacity: { value: 1 },
      warmth: { value: 0 },
      drawHead: { value: 0 },
      barrierWarp,
    },
    vertexShader: `uniform float barrierWarp;varying vec2 vUv;void main(){vUv=uv;vec3 transformed=position;${warpGLSL}gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
    fragmentShader:
      "varying vec2 vUv;uniform float time,opacity,warmth;void main(){float beam=pow(max(0.,sin(vUv.y*6.283)),10.);vec3 c=mix(vec3(.65,.2,1.),vec3(.3,1.,1.),sin(vUv.x*13.)*.5+.5);c=mix(c,vec3(1.,.65,.12),warmth);gl_FragColor=vec4(c*1.0,beam*.8*opacity);}",
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  mesh(new T.TubeGeometry(curve, 160, 0.062, 8, false), signal, root);
  const rand = random(315),
    positions = new Float32Array(1000 * 3),
    data = new Float32Array(1000 * 3),
    geo = new T.BufferGeometry();
  for (let i = 0; i < 1000; i++) data.set([rand(), rand(), rand()], i * 3);
  const curvePoints = new Float32Array(96 * 3);
  for (let i = 0; i < 96; i++)
    curve.getPointAt(i / 95).toArray(curvePoints, i * 3);
  geo.setAttribute("position", new T.BufferAttribute(positions, 3));
  geo.setAttribute("data", new T.BufferAttribute(data, 3));
  const dustMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      opacity: { value: 1 },
      warmth: { value: 0 },
      drawHead: { value: 0 },
      path: {
        value: Array.from({ length: 96 }, (_, i) =>
          new T.Vector3().fromArray(curvePoints, i * 3),
        ),
      },
    },
    vertexShader:
      "attribute vec3 data;uniform float time,warmth,drawHead;uniform vec3 path[96];varying vec3 c;void main(){float t=fract(data.x+time*.035)*drawHead;float id=t*94.;int k=int(id);vec3 p=mix(path[k],path[k+1],fract(id));float a=data.y*6.283+time*.2;p+=vec3(cos(a),sin(a),sin(a*2.))*(.1+data.z*.18);c=mix(vec3(.7,.35,1.),vec3(.4,1.,.95),data.y);c=mix(c,vec3(1.,.72,.22),warmth);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(16./-v.z,.8,2.8);}",
    fragmentShader:
      "varying vec3 c;uniform float opacity;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c,exp(-r*r*22.)*.6*opacity);}",
  });
  root.add(new T.Points(geo, dustMat));
  const markerMaterial = f.glow("#c0a3ff", 2.6),
    markers = Array.from({ length: 7 }, (_, i) => {
      const ring = mesh(
        new T.TorusGeometry(0.065, 0.022, 8, 20),
        markerMaterial,
        root,
      );
      ring.userData.path = (i + 0.3) / 7;
      return ring;
    });
  const placeMarkers = () =>
    markers.forEach((ring) => {
      ring.position.copy(curve.getPointAt(ring.userData.path));
      ring.quaternion.setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        curve.getTangentAt(ring.userData.path),
      );
    });
  placeMarkers();
  const setDestination = (target: T.Vector3) => {
    if (curve.points.at(-1)!.equals(target)) return;
    curve.points[curve.points.length - 1].copy(target);
    curve.updateArcLengths();
    placeMarkers();
    root.children.slice(0, 2).forEach((object, index) => {
      const cable = object as T.Mesh;
      cable.geometry.dispose();
      cable.geometry = new T.TubeGeometry(
        curve,
        160,
        index === 0 ? 0.055 : 0.062,
        8,
        false,
      );
    });
    dustMat.uniforms.path.value.forEach((point: T.Vector3, i: number) =>
      point.copy(curve.getPointAt(i / 95)),
    );
  };
  const head = mesh(
    new T.SphereGeometry(0.075, 12, 8),
    f.glow("#c7b3e7", 1),
    root,
  );
  const links = new T.InstancedMesh(
    new T.TorusGeometry(0.105, 0.024, 8, 24),
    new T.MeshStandardMaterial({
      color: "#ffc567",
      metalness: 0.78,
      roughness: 0.24,
      emissive: "#a35112",
      emissiveIntensity: 0.28,
    }),
    64,
  );
  links.frustumCulled = false;
  root.add(links);
  const chainStart = new T.Vector3();
  const lastEnd = new T.Vector3();
  let linkCount = 0;
  function assembleChain(amount: number) {
    const end = curve.points[curve.points.length - 1];
    if (!lastEnd.equals(end)) {
      lastEnd.copy(end);
      chainStart.copy(curve.getPointAt(0.72));
      chainStart.x += 1.65;
      chainStart.y = curve.getPointAt(0.65).y + 4.65;
      const route = new T.CubicBezierCurve3(
        chainStart,
        chainStart.clone().add(new T.Vector3(1.8, 0, 0)),
        end.clone().add(new T.Vector3(-1.7, 0.5, 0)),
        end,
      );
      const length = route.getLength();
      linkCount = Math.min(64, Math.ceil(length / 0.25));
      const link = new T.Object3D(),
        axis = new T.Vector3(1, 0, 0);
      for (let i = 0; i < linkCount; i++) {
        const u = (i + 0.5) / linkCount;
        route.getPointAt(u, link.position);
        link.quaternion.setFromUnitVectors(axis, route.getTangentAt(u));
        link.rotateX(((i % 2) * Math.PI) / 2 - 0.38);
        link.scale.set(length / linkCount / 0.16, 1, 1);
        link.updateMatrix();
        links.setMatrixAt(i, link.matrix);
      }
      links.instanceMatrix.needsUpdate = true;
    }
    links.count = Math.round(amount * linkCount);
    return links.count;
  }
  const setReveal = (value: number) => {
    const amount = T.MathUtils.clamp(value, 0, 1);
    root.children.slice(0, 2).forEach((object) => {
      const geo = (object as T.Mesh).geometry;
      geo.setDrawRange(0, Math.floor(amount * 160) * 48);
    });
    markers.forEach((ring) => {
      ring.visible = amount >= ring.userData.path;
    });
    head.visible = amount > 0 && amount < 0.999;
    head.position.copy(curve.getPointAt(amount));
    dustMat.uniforms.drawHead.value = amount;
  };
  setReveal(0);
  return {
    root,
    signal,
    dustMat,
    curve,
    cableMaterial,
    setDestination,
    markerMaterial,
    setReveal,
    chainStart,
    assembleChain,
    barrierWarp,
    pointAt: (u: number) => {
      const point = curve.getPointAt(u),
        t = curve.getUtoTmapping(u, 0);
      point.x += Math.sin(t * 42) * barrierWarp.value * Math.sin(t * Math.PI);
      point.y +=
        Math.cos(t * 34) * barrierWarp.value * 0.3 * Math.sin(t * Math.PI);
      return point;
    },
  };
}
function cardTexture(index: number) {
  const fact = facts[index],
    canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 760;
  const c = canvas.getContext("2d")!;
  c.clearRect(0, 0, 1200, 760);
  // Opaque ink bed: the numeric fact and explanation must beat the animated art.
  const bed = c.createLinearGradient(0, 280, 0, 760);
  bed.addColorStop(0, "#11101df2");
  bed.addColorStop(1, "#10101b");
  c.fillStyle = bed;
  c.fillRect(20, 306, 1160, 440);
  c.fillStyle = "#151220";
  c.fillRect(42, 32, 1080, 70);
  c.shadowColor = "#000";
  c.shadowBlur = 7;
  c.fillStyle = "#ffffff";
  c.font = "500 30px Space";
  c.fillText(fact.eyebrow, 70, 78);
  // Place actual ink bounds, not font baselines: Syne has a deep numeric descent.
  const ink = (
    text: string,
    top: number,
    size: number,
    weight: number,
    maxWidth: number,
    maxHeight: number,
  ) => {
    c.font = `${weight} ${size}px ${weight === 700 ? "Syne" : "Space"}`;
    let measure = c.measureText(text);
    const ratio = Math.min(
      1,
      maxWidth / Math.max(1, measure.width),
      maxHeight /
        Math.max(
          1,
          measure.actualBoundingBoxAscent + measure.actualBoundingBoxDescent,
        ),
    );
    size = Math.max(20, Math.floor(size * ratio));
    c.font = `${weight} ${size}px ${weight === 700 ? "Syne" : "Space"}`;
    measure = c.measureText(text);
    const baseline = top + measure.actualBoundingBoxAscent;
    c.fillText(text, 72, baseline);
    return {
      top: baseline - measure.actualBoundingBoxAscent,
      bottom: baseline + measure.actualBoundingBoxDescent,
    };
  };
  const valueBounds = ink(
    fact.value,
    340,
    index === 0 ? 178 : 270,
    700,
    1040,
    180,
  );
  const unitBounds = ink(fact.unit, 550, 46, 600, 1040, 47);
  c.fillStyle = "#f3effb";
  c.font = "400 44px Space";
  const lines: string[] = [];
  let line = "";
  for (const word of fact.description.split(" ")) {
    const candidate = line ? `${line} ${word}` : word;
    if (c.measureText(candidate).width > 1040) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  const detailBounds = lines.map((text, row) =>
    ink(text, 620 + row * 53, 44, 400, 1040, 46),
  );
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.userData.inkBounds = {
    value: valueBounds,
    unit: unitBounds,
    detail: detailBounds,
  };
  return texture;
}
export function createCard(index: number, f: Finishes) {
  const root = new T.Group();
  const face = new T.MeshPhysicalMaterial({
    color: index === 2 ? "#102221" : "#171320",
    metalness: 0.22,
    roughness: 0.16,
    transparent: false,
    opacity: 1,
    clearcoat: 1,
    envMapIntensity: 0.65,
  });
  const body = mesh(
    new RoundedBoxGeometry(3.7, 2.36, 0.075, 3, 0.12),
    face,
    root,
  );
  const shape = new T.Shape(),
    hole = new T.Path();
  const round = (p: T.Shape | T.Path, w: number, h: number, r: number) => {
    p.moveTo(-w / 2 + r, -h / 2);
    p.lineTo(w / 2 - r, -h / 2);
    p.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    p.lineTo(w / 2, h / 2 - r);
    p.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    p.lineTo(-w / 2 + r, h / 2);
    p.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    p.lineTo(-w / 2, -h / 2 + r);
    p.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  };
  round(shape, 3.77, 2.43, 0.14);
  round(hole, 3.7, 2.36, 0.12);
  shape.holes.push(hole);
  mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSize: 0.009,
      bevelThickness: 0.009,
      bevelSegments: 2,
      steps: 1,
    }),
    f.chrome,
    root,
    0,
    0,
    -0.01,
  );
  const nebula = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, hue: { value: index * 1.9 } },
    vertexShader: vertex,
    fragmentShader: `varying vec2 vUv;uniform float time,hue;
 float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p){return noise(p)*.55+noise(p*2.04)*.27+noise(p*4.1)*.13;}
 void main(){vec2 q=abs(vUv-.5)-vec2(.455,.435);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.035;if(d>0.)discard;vec2 p=vUv*3.;float n=fbm(vec3(p*1.5,time*.04+hue));float m=fbm(vec3(p*3.+n*3.,time*.04));float streak=pow(max(0.,1.-abs(vUv.y-.55-.13*sin(vUv.x*5.+time*.1+hue)-m*.24)*7.),4.);vec3 c=.55+.45*cos(vec3(0.,2.,4.)+hue+n*2.);gl_FragColor=vec4(c*(.25+streak*1.1),.25+streak*.25);}`,
  });
  mesh(new T.PlaneGeometry(3.66, 2.32), nebula, root, 0, 0, 0.041);
  const text = mesh(
    new T.PlaneGeometry(3.66, 2.32),
    new T.MeshBasicMaterial({
      map: cardTexture(index),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    root,
    0,
    0,
    0.058,
  );
  text.renderOrder = 0;
  root.userData.inkBounds = (
    text.material as T.MeshBasicMaterial
  ).map!.userData.inkBounds;
  const art = new T.Group();
  art.position.set(1.13, 0.49, 0.32);
  art.scale.setScalar(0.72);
  root.add(art);
  if (index === 0) {
    for (let j = 0; j < 5; j++) {
      const crystal = mesh(
        new T.OctahedronGeometry(0.17 + j * 0.025, 0),
        f.pearl,
        art,
        (j - 2) * 0.14,
        Math.sin(j) * 0.13,
        0,
      );
      crystal.scale.y = 1.9;
      crystal.rotation.z = (j - 2) * -0.17;
    }
    const ring = mesh(
      new T.TorusGeometry(0.57, 0.018, 7, 64),
      f.glow("#c6a5ff", 2),
      art,
    );
    ring.rotation.x = 1.3;
  } else if (index === 1) {
    mesh(
      new T.CylinderGeometry(0.49, 0.49, 0.065, 48),
      f.dark,
      art,
    ).rotation.x = Math.PI / 2;
    mesh(new T.TorusGeometry(0.51, 0.033, 10, 64), f.chrome, art);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const tick = mesh(
        new T.BoxGeometry(0.018, 0.065, 0.017),
        f.glow("#dfaaff"),
        art,
        Math.sin(a) * 0.42,
        Math.cos(a) * 0.42,
        0.05,
      );
      tick.rotation.z = -a;
    }
    const hand = mesh(
      new T.BoxGeometry(0.018, 0.31, 0.018),
      f.glow("#f8dbff", 2),
      art,
      0,
      0.15,
      0.07,
    );
    hand.rotation.z = -0.7;
    const hoop = mesh(new T.TorusGeometry(0.68, 0.055, 10, 64), f.chrome, art);
    hoop.rotation.set(1, 0.2, 0.3);
  } else {
    for (let j = 0; j < 3; j++) {
      const ring = mesh(
        index === 2
          ? new T.TorusGeometry(0.48 - j * 0.06, 0.025, 8, 64)
          : new T.TorusKnotGeometry(0.36, 0.075, 64, 10, 2, 3),
        f.chrome,
        art,
      );
      ring.rotation.set(j * 0.9, 0.4 + j * 0.5, 0.2);
      if (index === 3) break;
    }
    if (index === 2)
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2;
        mesh(
          new T.SphereGeometry(0.045, 10, 8),
          f.glow("#b9fff1", 2),
          art,
          Math.cos(a) * 0.5,
          Math.sin(a) * 0.35,
          0.2,
        );
      }
  }
  return { root, body, art, nebula, face };
}
export function disposeTree(root: T.Object3D) {
  const geometry = new Set<T.BufferGeometry>(),
    materials = new Set<T.Material>(),
    textures = new Set<T.Texture>();
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Points) {
      geometry.add(o.geometry);
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) =>
        materials.add(m),
      );
    }
  });
  materials.forEach((m) => {
    Object.values(m).forEach((v) => {
      if (v instanceof T.Texture) textures.add(v);
    });
    m.dispose();
  });
  geometry.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
}
