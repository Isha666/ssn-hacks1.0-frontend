import * as T from "three";
import type { EventMilestone } from "../content/event";
import type { Finishes } from "./builders";
import { mesh } from "./builders";
import {
  SECTION_ANCHORS,
  indiaClockAngles,
  smooth,
  timelineFocus,
} from "../motion/choreography";

const PINK = "#ff648f";
const MAGENTA = "#ff4fa3";
const CYAN = "#6bf2ff";
const VIOLET = "#9f7aff";

const drumTokens = (
  item: EventMilestone,
  index: number,
): [string, string, string] => {
  if (item.id === "start") return ["09", "10", "JAN 2027"];
  if (item.id === "ppt") return ["01", "PPT", "PENDING"];
  if (item.id === "finalists") return ["30", "TEAMS", "SHORTLIST"];
  if (item.id === "submission") return ["10", "BUILD", "JAN 2027"];
  if (item.id === "judging") return ["10", "DEMO", "JAN 2027"];
  if (item.id === "closing") return ["10", "FINALE", "JAN 2027"];
  return [String(index + 1).padStart(2, "0"), "EVENT", "TBD"];
};

function rollerTexture(milestones: readonly EventMilestone[], slot: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;
  const width = canvas.width / milestones.length;
  milestones.forEach((item, index) => {
    const value = drumTokens(item, index)[slot] ?? "—";
    const x = index * width;
    // Brushed metallic silver-pearl drum face matching the Time Engine storyboard
    const grad = ctx.createLinearGradient(x, 0, x + width, 0);
    grad.addColorStop(0, index % 2 ? "#aba3ba" : "#b5adc4");
    grad.addColorStop(0.28, "#e6e0ef");
    grad.addColorStop(0.5, "#f5f1fb");
    grad.addColorStop(0.72, "#e0d9eb");
    grad.addColorStop(1, index % 2 ? "#aba3ba" : "#b5adc4");
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, width, canvas.height);

    ctx.strokeStyle = "rgba(255, 100, 143, 0.55)";
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 2, 12, width - 4, canvas.height - 24);

    // Rotate +90deg in Canvas2D so rotated-Z CylinderGeometry UVs render upright left-to-right in 3D
    ctx.save();
    ctx.translate(x + width / 2, canvas.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#120d1c";
    const fontSize = value === "JAN 2027" ? 70 : value.length > 5 ? 48 : 96;
    ctx.font = `700 ${fontSize}px Syne, Space, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (value === "JAN 2027") {
      ctx.fillText("JAN", 0, -40, canvas.height - 40);
      ctx.fillText("2027", 0, 40, canvas.height - 40);
    } else {
      ctx.fillText(value, 0, 0, canvas.height - 40);
    }
    ctx.restore();
  });
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function gear(teeth: number, radius: number, depth: number) {
  const shape = new T.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const angle = (i / (teeth * 4)) * Math.PI * 2,
      r = i % 4 < 2 ? radius : radius * 0.82,
      x = Math.cos(angle) * r,
      y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    curveSegments: 3,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

const cubeEdgePairs: [number, number][] = [
  // Front face (z+)
  [4, 5],
  [5, 7],
  [7, 6],
  [6, 4],
  // Rear face (z-)
  [0, 1],
  [1, 3],
  [3, 2],
  [2, 0],
  // Depth edges (z- to z+)
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

function cubeCorners(
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
) {
  const pts: T.Vector3[] = [];
  for (let bits = 0; bits < 8; bits++) {
    pts.push(
      new T.Vector3(
        cx + (bits & 1 ? hx : -hx),
        cy + (bits & 2 ? hy : -hy),
        cz + (bits & 4 ? hz : -hz),
      ),
    );
  }
  return pts;
}

function connectStrut(
  parent: T.Group,
  a: T.Vector3,
  b: T.Vector3,
  radius: number,
  material: T.Material,
  radialSegments = 10,
) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const cyl = new T.Mesh(
    new T.CylinderGeometry(radius, radius, len, radialSegments, 1, false),
    material,
  );
  cyl.position.copy(a).addScaledVector(dir, 0.5);
  cyl.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  parent.add(cyl);
  return cyl;
}

export function createTimeline(
  f: Finishes,
  milestones: readonly EventMilestone[],
) {
  const root = new T.Group();
  root.position.set(
    SECTION_ANCHORS.timeline.x,
    SECTION_ANCHORS.timeline.y,
    SECTION_ANCHORS.timeline.z,
  );
  const machine = new T.Group();
  root.add(machine);

  const dark = new T.MeshPhysicalMaterial({
    color: "#161422",
    metalness: 0.75,
    roughness: 0.24,
    clearcoat: 0.85,
  });
  const cubeChrome = new T.MeshPhysicalMaterial({
    color: "#ded6ec",
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.45,
  });
  const glow = f.glow(PINK, 0.95) as T.MeshBasicMaterial;
  const violetGlow = f.glow(VIOLET, 0.7) as T.MeshBasicMaterial;
  const softGlow = f.glow(CYAN, 0.55) as T.MeshBasicMaterial;

  // Travelling neon pulse shader along the 12 primary cube edges
  const pulseMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uColorA: { value: new T.Color(PINK) },
      uColorB: { value: new T.Color(MAGENTA) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPhase;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float wave = 0.5 + 0.5 * sin(vUv.y * 6.28318 * 1.5 - uTime * 2.1 + uPhase);
        float pulse = pow(wave, 2.2);
        vec3 col = mix(uColorA, uColorB, 0.35 + 0.65 * wave);
        gl_FragColor = vec4(col * (0.65 + 0.85 * pulse), 0.38 + 0.48 * pulse);
      }
    `,
  });

  // Internal diagonal network shader (subtle controlled illumination)
  const diagMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new T.Color("#ff5288") },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float shimmer = 0.52 + 0.48 * sin(vUv.y * 9.42 - uTime * 1.45);
        gl_FragColor = vec4(uColor * (0.55 + 0.55 * shimmer), 0.32 + 0.34 * shimmer);
      }
    `,
  });

  // Left axle inlet pedestal & machined socket cap (receives Tracks->Timeline cable directly)
  mesh(new T.BoxGeometry(0.42, 2.75, 0.62), dark, machine, -5.1, -1.15, 0.2);
  const leftCap = mesh(
    new T.CylinderGeometry(0.62, 0.68, 0.62, 32),
    cubeChrome,
    machine,
    -5.2,
    0.15,
    0.2,
  );
  leftCap.rotation.z = Math.PI / 2;
  const leftCapGlow = mesh(
    new T.TorusGeometry(0.52, 0.032, 8, 36),
    glow,
    machine,
    -5.52,
    0.15,
    0.2,
  );
  leftCapGlow.rotation.y = Math.PI / 2;
  const leftSocket = mesh(
    new T.CylinderGeometry(0.16, 0.22, 0.28, 24),
    cubeChrome,
    machine,
    -5.64,
    0.15,
    0.2,
  );
  leftSocket.rotation.z = Math.PI / 2;

  // Three chrome calendar drums on one continuous axle
  const rollers: T.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const x = -3.2 + i * 2.35,
      group = new T.Group();
    machine.add(group);
    group.position.set(x, 0.15, 0.2);
    const geometry = new T.CylinderGeometry(1.48, 1.48, 2.02, 64, 1, false);
    geometry.rotateZ(Math.PI / 2);
    const material = new T.MeshPhysicalMaterial({
      map: rollerTexture(milestones, i),
      metalness: 0.65,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
    });
    mesh(geometry, material, group);
    for (const side of [-1, 1]) {
      const ring = mesh(
        new T.TorusGeometry(1.48, 0.075, 10, 64),
        cubeChrome,
        group,
        side * 0.98,
        0,
        0,
      );
      ring.rotation.y = Math.PI / 2;
      const inner = mesh(
        new T.TorusGeometry(1.26, 0.024, 6, 48),
        glow,
        group,
        side * 0.99,
        0,
        0,
      );
      inner.rotation.y = Math.PI / 2;
    }
    rollers.push(group);
  }

  // Continuous central axle spanning inlet cap -> drums -> clock
  mesh(
    new T.CylinderGeometry(0.21, 0.21, 10.6, 32),
    cubeChrome,
    machine,
    -0.2,
    0.15,
    0.2,
  ).rotation.z = Math.PI / 2;
  mesh(
    new T.CylinderGeometry(0.11, 0.11, 10.8, 20),
    glow,
    machine,
    -0.2,
    0.15,
    0.2,
  ).rotation.z = Math.PI / 2;

  // Stationary alignment cursor above the center drum reading window
  mesh(new T.BoxGeometry(0.08, 0.56, 0.06), glow, machine, -0.85, 1.88, 1.18);
  mesh(
    new T.ConeGeometry(0.12, 0.2, 3),
    glow,
    machine,
    -0.85,
    1.56,
    1.2,
  ).rotation.z = Math.PI;

  // Complete 360°-inspectable mechanical clock housing + rear gear train + side/top/bottom detail
  const clock = new T.Group();
  machine.add(clock);
  clock.position.set(5.45, 0.15, 0.2);
  mesh(new T.BoxGeometry(0.55, 2.55, 0.65), dark, machine, 5.45, -1.25, 0.2);

  const cylinder = (
    r: number,
    depth: number,
    material: T.Material,
    z: number,
  ) => {
    const geo = new T.CylinderGeometry(r, r, depth, 64);
    geo.rotateX(Math.PI / 2);
    return mesh(geo, material, clock, 0, 0, z);
  };
  cylinder(2.08, 0.9, cubeChrome, 0);
  cylinder(1.86, 0.14, dark, 0.48);
  cylinder(1.72, 0.08, new T.MeshBasicMaterial({ color: "#110e1c" }), 0.58);
  const bezel = mesh(
    new T.TorusGeometry(1.9, 0.13, 12, 96),
    cubeChrome,
    clock,
    0,
    0,
    0.62,
  );
  bezel.material = cubeChrome;
  const rimLight = mesh(
    new T.TorusGeometry(1.7, 0.028, 6, 96),
    glow,
    clock,
    0,
    0,
    0.65,
  );

  mesh(new T.TorusGeometry(1.9, 0.11, 12, 96), cubeChrome, clock, 0, 0, -0.46);
  mesh(new T.TorusGeometry(1.52, 0.024, 6, 64), violetGlow, clock, 0, 0, -0.5);
  mesh(new T.BoxGeometry(3.2, 0.22, 0.14), cubeChrome, clock, 0, 0, -0.56);

  const tickPoints: number[] = [];
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2,
      outer = 1.56,
      inner = i % 5 === 0 ? 1.32 : 1.44;
    tickPoints.push(Math.sin(angle) * inner, Math.cos(angle) * inner, 0.67);
    tickPoints.push(Math.sin(angle) * outer, Math.cos(angle) * outer, 0.67);
  }
  const marks = new T.BufferGeometry();
  marks.setAttribute("position", new T.Float32BufferAttribute(tickPoints, 3));
  clock.add(
    new T.LineSegments(
      marks,
      new T.LineBasicMaterial({
        color: "#f8ecff",
        transparent: true,
        opacity: 0.92,
      }),
    ),
  );

  const hands = [
    { length: 0.82, width: 0.08, material: f.pearl },
    { length: 1.18, width: 0.054, material: f.pearl },
    { length: 1.32, width: 0.026, material: glow },
  ].map(({ length, width, material }) => {
    const pivot = new T.Group();
    clock.add(pivot);
    mesh(
      new T.BoxGeometry(width, length, 0.045),
      material,
      pivot,
      0,
      length / 2,
      0.75,
    );
    return pivot;
  });
  mesh(new T.SphereGeometry(0.12, 20, 16), glow, clock, 0, 0, 0.82);

  const rearGears = [
    { x: -1.15, y: -1.05, radius: 0.78, teeth: 18 },
    { x: 0.15, y: -1.25, radius: 0.58, teeth: 14 },
    { x: 1.05, y: -0.75, radius: 0.44, teeth: 12 },
    { x: 0, y: 0.85, radius: 0.52, teeth: 14 },
  ].map((item, i) => {
    const cog = mesh(
      gear(item.teeth, item.radius, 0.16),
      i === 1 ? softGlow : i === 3 ? violetGlow : cubeChrome,
      clock,
      item.x,
      item.y,
      -0.66,
    );
    cog.userData.spin = i % 2 ? -1 : 1;
    return cog;
  });

  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const fin = mesh(
      new T.BoxGeometry(0.24, 0.34, 0.42),
      cubeChrome,
      clock,
      Math.cos(angle) * 2.12,
      Math.sin(angle) * 2.12,
      0,
    );
    fin.rotation.z = angle;
  }

  // Sleek dark machined support rails & grounded feet sitting cleanly inside the lower cube frame
  mesh(new T.BoxGeometry(11.4, 0.18, 1.3), dark, machine, 0.25, -2.5, 0.2);
  for (const x of [-5.1, -0.85, 5.45]) {
    mesh(
      new T.CylinderGeometry(0.14, 0.22, 0.65, 16),
      cubeChrome,
      machine,
      x,
      -2.88,
      0.2,
    );
    mesh(
      new T.CylinderGeometry(0.54, 0.66, 0.18, 28),
      cubeChrome,
      machine,
      x,
      -3.25,
      0.2,
    );
    mesh(
      new T.TorusGeometry(0.46, 0.02, 6, 32),
      glow,
      machine,
      x,
      -3.15,
      0.2,
    ).rotation.x = Math.PI / 2;
  }

  // Outgoing right socket from clock side -> sweeps smoothly down toward Registration
  const outSocket = mesh(
    new T.CylinderGeometry(0.16, 0.22, 0.3, 24),
    cubeChrome,
    machine,
    7.62,
    0.15,
    0.2,
  );
  outSocket.rotation.z = Math.PI / 2;
  const outRing = mesh(
    new T.TorusGeometry(0.18, 0.025, 8, 24),
    glow,
    machine,
    7.76,
    0.15,
    0.2,
  );
  outRing.rotation.y = Math.PI / 2;

  const exitEnd = new T.Vector3(11.4, -2.85, 1.0);
  const outgoing = new T.CatmullRomCurve3([
    new T.Vector3(7.76, 0.15, 0.2),
    new T.Vector3(8.8, -0.3, 0.4),
    new T.Vector3(9.8, -2.1, 0.8),
    exitEnd,
  ]);
  const cableMaterial = cubeChrome.clone(),
    cableCore = f.glow(PINK, 0.85);
  const outPipe = mesh(
    new T.TubeGeometry(outgoing, 64, 0.055, 8, false),
    cableMaterial,
    machine,
  );
  const outCore = mesh(
    new T.TubeGeometry(outgoing, 64, 0.022, 6, false),
    cableCore,
    machine,
  );
  // Handoff coupler ring at exitEnd so bridge spline overlaps with zero gap
  const outletCoupler = new T.Group();
  outletCoupler.position.copy(exitEnd);
  outletCoupler.quaternion.setFromUnitVectors(
    new T.Vector3(0, 0, 1),
    outgoing.getTangentAt(1),
  );
  const couplerSleeve = mesh(
    new T.CylinderGeometry(0.088, 0.088, 0.24, 16),
    cubeChrome,
    outletCoupler,
  );
  couplerSleeve.rotation.x = Math.PI / 2;
  mesh(new T.TorusGeometry(0.1, 0.022, 8, 20), glow, outletCoupler);
  machine.add(outletCoupler);

  // =========================================================================
  // ENGINEERED 3D CONTAINMENT CUBE (8 chrome spheres + 12 beams + inner network)
  // =========================================================================
  const cubeGroup = new T.Group();
  machine.add(cubeGroup);

  const cx = 0.95,
    cy = 0.15,
    cz = 0.2;
  const outerCorners = cubeCorners(cx, cy, cz, 7.55, 3.45, 2.75);
  const innerCorners = cubeCorners(cx, cy, cz, 6.75, 2.45, 1.85);

  const nodeRimMat = new T.MeshBasicMaterial({
    color: PINK,
    transparent: true,
    opacity: 0.85,
    toneMapped: false,
  });
  const cornerGeo = new T.SphereGeometry(0.28, 24, 18);
  const innerNodeGeo = new T.SphereGeometry(0.13, 16, 12);
  const collarRingGeo = new T.TorusGeometry(0.29, 0.02, 8, 28);

  const outerNodes: T.Mesh[] = [];
  outerCorners.forEach((pt) => {
    const node = mesh(cornerGeo, cubeChrome, cubeGroup, pt.x, pt.y, pt.z);
    outerNodes.push(node);
    const ring = mesh(collarRingGeo, nodeRimMat, cubeGroup, pt.x, pt.y, pt.z);
    ring.rotation.x = Math.PI / 2;
  });

  innerCorners.forEach((pt) => {
    mesh(innerNodeGeo, cubeChrome, cubeGroup, pt.x, pt.y, pt.z);
  });

  // 12 primary structural beams (chrome core + travelling neon pulse sleeve)
  cubeEdgePairs.forEach(([a, b], idx) => {
    const pa = outerCorners[a],
      pb = outerCorners[b];
    connectStrut(cubeGroup, pa, pb, 0.068, cubeChrome, 12);
    const mat = pulseMat.clone();
    mat.uniforms.uPhase.value = idx * 0.55;
    connectStrut(cubeGroup, pa, pb, 0.088, mat, 10);
  });

  // 12 thinner inner structural rails
  cubeEdgePairs.forEach(([a, b]) => {
    connectStrut(
      cubeGroup,
      innerCorners[a],
      innerCorners[b],
      0.028,
      cubeChrome,
      8,
    );
  });

  // 8 symmetrical corner-to-corner diagonal illuminated connections (outer <-> inner)
  const diagStruts: T.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const strut = connectStrut(
      cubeGroup,
      outerCorners[i],
      innerCorners[i],
      0.024,
      diagMat,
      8,
    );
    diagStruts.push(strut);
  }

  // Subtle depth-aware transparent containment glass panes (top, bottom, left, right, rear)
  const glassPaneMat = new T.MeshPhysicalMaterial({
    color: "#ffd6ea",
    metalness: 0.08,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.045,
    depthWrite: false,
    side: T.DoubleSide,
  });
  // Left & Right end glass panes
  for (const sx of [-1, 1]) {
    const sidePane = mesh(
      new T.PlaneGeometry(5.5, 6.9),
      glassPaneMat,
      cubeGroup,
      cx + sx * 7.55,
      cy,
      cz,
    );
    sidePane.rotation.y = Math.PI / 2;
  }
  // Top & Bottom glass panes
  for (const sy of [-1, 1]) {
    const capPane = mesh(
      new T.PlaneGeometry(15.1, 5.5),
      glassPaneMat,
      cubeGroup,
      cx,
      cy + sy * 3.45,
      cz,
    );
    capPane.rotation.x = Math.PI / 2;
  }
  // Rear containment pane
  mesh(
    new T.PlaneGeometry(15.1, 6.9),
    glassPaneMat,
    cubeGroup,
    cx,
    cy,
    cz - 2.75,
  );

  const inlet = new T.Vector3(-5.64, 0.15, 0.2);
  const outlet = exitEnd.clone();

  root.visible = false;
  return {
    root,
    machine,
    rollers,
    hands,
    rearGears,
    cubeGroup,
    outletCoupler,
    outerNodes,
    nodeRimMat,
    pulseMat,
    diagMat,
    outgoing,
    outPipes: [outPipe, outCore],
    glow,
    rimLight,
    inlet,
    outlet,
  };
}

export function updateTimeline(
  timeline: ReturnType<typeof createTimeline>,
  local: number,
  globalProgress: number,
  time: number,
  nowMs: number,
  reduced: boolean,
  scale: number,
) {
  const visible = globalProgress > 1.46;
  timeline.root.visible = visible;
  if (!visible) return;

  timeline.root.position.set(
    SECTION_ANCHORS.timeline.x,
    SECTION_ANCHORS.timeline.y,
    SECTION_ANCHORS.timeline.z,
  );
  timeline.machine.scale.setScalar(scale);
  timeline.machine.rotation.y = 0;

  // Align each milestone band upright facing +Z when selected
  const milestonePosition = timelineFocus(local);
  const angle = ((milestonePosition + 0.5) / 6) * Math.PI * 2;
  timeline.rollers.forEach((roller, index) => {
    roller.rotation.x =
      angle + (reduced ? 0 : Math.sin(time * 0.18 + index) * 0.005);
  });

  const hands = timeline.hands,
    clock = indiaClockAngles(nowMs);
  hands[0].rotation.z = -clock.hour;
  hands[1].rotation.z = -clock.minute;
  hands[2].rotation.z = -clock.second;

  timeline.rearGears.forEach((cog, index) => {
    const base = milestonePosition * 0.12 * (index % 2 ? -1 : 1);
    cog.rotation.z = base + (reduced ? 0 : time * 0.14 * (index % 2 ? -1 : 1));
  });

  // Smooth continuous neon pulse along the 12 cube edges + gentle corner node pulse
  const animT = reduced ? 0 : time;
  timeline.cubeGroup.traverse((obj) => {
    if (obj instanceof T.Mesh && obj.material instanceof T.ShaderMaterial) {
      obj.material.uniforms.uTime.value = animT;
    }
  });
  timeline.nodeRimMat.opacity = reduced
    ? 0.85
    : 0.68 + 0.28 * Math.sin(animT * 1.8);

  const exitCable = smooth(0.62, 0.78, local);
  for (const pipe of timeline.outPipes) {
    const geo = (pipe as T.Mesh).geometry;
    geo.setDrawRange(0, Math.floor(geo.index!.count * exitCable));
  }
  timeline.outletCoupler.visible = exitCable >= 0.98;
  timeline.root.updateMatrixWorld(true);
}
