import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Finishes } from "./builders";
import { mesh, random } from "./builders";
import { noiseGLSL } from "./FactoryParts";

export const FLOOR_Y = -3.6;

const worldVertex = `varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec2 vUv;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=position;vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
const uvVertex =
  "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";

export function glowTexture(size = 128) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.55)");
  g.addColorStop(0.5, "rgba(255,255,255,.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function halo(texture: T.Texture, color: string, scale: number) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  sprite.scale.setScalar(scale);
  return sprite;
}

/** Cheap fresnel glass: bright rims, slow light streaks, no transmission pass. */
export function fresnelGlass(color: string, strength = 1) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      tint: { value: new T.Color(color) },
      time: { value: 0 },
      power: { value: strength },
    },
    vertexShader: worldVertex,
    fragmentShader: `uniform vec3 tint;uniform float time,power;varying vec3 vN,vV,vP;
void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);
float streak=smoothstep(.965,1.,sin(vP.y*2.2+vP.x*1.4-time*.7)*.5+.5)*.35;
vec3 c=tint*(.06+f*1.25*power)+vec3(.9,.95,1.)*(f*.3+streak);
gl_FragColor=vec4(c,.05+f*.5*power+streak*.4);}`,
  });
}

function textTexture(
  lines: { text: string; font: string; y: number; color: string }[],
  w = 256,
  h = 256,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.shadowColor = line.color;
    ctx.shadowBlur = 18;
    ctx.fillText(line.text, w / 2, line.y);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Full-screen nebula backdrop whose palette follows the active station. */
export function rimRing(
  radius: number,
  y: number,
  color: string,
  parent: T.Object3D,
  tube = 0.035,
) {
  const ring = mesh(
    new T.TorusGeometry(radius, tube, 10, 96),
    new T.MeshBasicMaterial({
      color: new T.Color(color).multiplyScalar(1.4),
      toneMapped: false,
    }),
    parent,
    0,
    y,
    0,
  );
  ring.rotation.x = Math.PI / 2;
  return ring;
}

/** Tiered chrome pedestal with recessed emissive rims, shared by every station. */
export function pedestal(f: Finishes, color: string, scale = 1) {
  const root = new T.Group();
  const tiers: [number, number, number, T.Material][] = [
    [2.35, 0.32, FLOOR_Y + 0.16, f.chrome],
    [1.95, 0.22, FLOOR_Y + 0.43, f.dark],
    [1.55, 0.24, FLOOR_Y + 0.66, f.chrome],
  ];
  for (const [r, h, y, mat] of tiers) {
    mesh(new T.CylinderGeometry(r, r * 1.03, h, 72), mat, root, 0, y, 0);
    rimRing(r + 0.012, y + h / 2 - 0.035, color, root, 0.022);
  }
  rimRing(2.42, FLOOR_Y + 0.05, color, root, 0.05);
  root.scale.setScalar(scale);
  root.position.y = FLOOR_Y * (1 - scale);
  return root;
}

// ---------------------------------------------------------------- Forge (Submission)

export function forge(f: Finishes, glow: T.Texture) {
  const root = new T.Group();
  const teal = "#3cf7c8";
  root.add(pedestal(f, teal));
  const ticks = new T.InstancedMesh(
    new T.BoxGeometry(0.05, 0.03, 0.22),
    new T.MeshBasicMaterial({ color: "#8ffff0", toneMapped: false }),
    60,
  );
  const tm = new T.Matrix4();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    tm.makeRotationY(-a).setPosition(
      Math.cos(a) * 2.75,
      FLOOR_Y + 0.03,
      Math.sin(a) * 2.75,
    );
    ticks.setMatrixAt(i, tm);
  }
  const tickRing = new T.Group();
  tickRing.add(ticks);
  root.add(tickRing);

  // Glass capsule that carries the build.
  const capsule = new T.Group();
  capsule.position.y = 0.1;
  root.add(capsule);
  const glass = fresnelGlass(teal, 1.1);
  mesh(new T.CapsuleGeometry(1.05, 2.5, 10, 48), glass, capsule);
  const capMat = f.chrome;
  for (const s of [1, -1]) {
    const cap = mesh(
      new T.CylinderGeometry(0.72, 0.98, 0.32, 48),
      capMat,
      capsule,
      0,
      s * 1.95,
      0,
    );
    cap.rotation.x = s > 0 ? 0 : Math.PI;
    rimRing(0.86, s * 1.8, teal, capsule, 0.025);
    mesh(
      new T.CylinderGeometry(0.14, 0.2, 0.35, 20),
      f.dark,
      capsule,
      0,
      s * 2.25,
      0,
    );
  }
  // Liquid energy whose level follows form completion.
  const liquid = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      fill: { value: 0 },
      color: { value: new T.Color(teal) },
    },
    vertexShader:
      "varying vec3 vP;varying vec2 vUv;void main(){vP=position;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 vP;varying vec2 vUv;uniform float time,fill;uniform vec3 color;${noiseGLSL}
void main(){float level=mix(-1.75,1.75,fill)+sin(vUv.x*18.85+time*2.)*.05+sin(vUv.x*6.28*3.-time*1.3)*.03;
if(vP.y>level)discard;float edge=smoothstep(level-.12,level,vP.y);
float bubbles=pow(noise(vec3(vUv.x*30.,vP.y*6.-time*1.6,time*.2)),6.)*2.;
float body=.12+.25*smoothstep(-1.75,level,vP.y);
gl_FragColor=vec4(color*(body+edge*1.4+bubbles),1.);}`,
  });
  mesh(new T.CylinderGeometry(0.93, 0.93, 3.5, 64, 1, true), liquid, capsule);

  // The artifact: shards that fly in from orbit as the submission takes shape.
  const artifact = new T.Group();
  capsule.add(artifact);
  const coreMat = new T.MeshBasicMaterial({
    color: new T.Color("#8ff3ff").multiplyScalar(1.3),
    toneMapped: false,
  });
  const core = mesh(new T.IcosahedronGeometry(0.36, 0), coreMat, artifact);
  const coreHalo = halo(glow, "#6ff5ff", 2.4);
  artifact.add(coreHalo);
  const shardSource = new T.IcosahedronGeometry(0.78, 1).getAttribute(
    "position",
  );
  const unique: T.Vector3[] = [];
  for (let i = 0; i < shardSource.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(shardSource, i);
    if (!unique.some((u) => u.distanceToSquared(v) < 1e-4)) unique.push(v);
  }
  const rand = random(911);
  const shardMat = new T.MeshPhysicalMaterial({
    color: "#c7fff3",
    metalness: 0.55,
    roughness: 0.18,
    clearcoat: 1,
    emissive: new T.Color("#1bd6b0"),
    emissiveIntensity: 0.35,
  });
  const shards = new T.InstancedMesh(
    new T.TetrahedronGeometry(0.2, 0),
    shardMat,
    unique.length,
  );
  const shardData = unique.map((target, i) => {
    const dir = target.clone().normalize();
    const radius = 3.1 + rand() * 1.8;
    return {
      target,
      threshold: (i / unique.length) * 0.92,
      orbit: Math.atan2(dir.z, dir.x) + rand() * 0.6,
      radius,
      height: -1.2 + rand() * 3.4,
      speed: 0.12 + rand() * 0.18,
      spin: new T.Vector3(rand(), rand(), rand()).normalize(),
    };
  });
  artifact.add(shards);
  const lattice = new T.LineSegments(
    new T.EdgesGeometry(new T.IcosahedronGeometry(1.02, 1)),
    new T.LineBasicMaterial({
      color: "#8ffff0",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  artifact.add(lattice);

  // Gyroscope rings that spin faster as the payload charges.
  const gyros = [2.05, 2.35, 2.65].map((r, i) => {
    const g = new T.Group();
    g.position.y = 0.1;
    root.add(g);
    mesh(new T.TorusGeometry(r, 0.04, 12, 160), f.chrome, g);
    const beads = new T.InstancedMesh(
      new T.SphereGeometry(0.055, 10, 10),
      new T.MeshBasicMaterial({
        color: new T.Color(i === 1 ? "#b9a2ff" : teal).multiplyScalar(1.3),
        toneMapped: false,
      }),
      6,
    );
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      tm.makeTranslation(Math.cos(a) * r, Math.sin(a) * r, 0);
      beads.setMatrixAt(k, tm);
    }
    g.add(beads);
    g.rotation.set(Math.PI / 2 + (i - 1) * 0.5, i * 0.7, 0);
    return g;
  });

  // Clamp arms that hold the capsule and swing open for launch.
  const arms = [0, 1, 2, 3].map((k) => {
    const pivot = new T.Group();
    pivot.rotation.y = (k / 4) * Math.PI * 2 + Math.PI / 4;
    root.add(pivot);
    const arm = new T.Group();
    arm.position.set(1.45, FLOOR_Y + 0.8, 0);
    pivot.add(arm);
    const path = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.45, 1.1, 0),
      new T.Vector3(0.3, 2.4, 0),
      new T.Vector3(-0.28, 3.05, 0),
    ]);
    mesh(new T.TubeGeometry(path, 40, 0.07, 10), f.chrome, arm);
    mesh(new T.SphereGeometry(0.13, 16, 16), f.dark, arm);
    const claw = mesh(new T.SphereGeometry(0.11, 16, 16), f.pearl, arm);
    claw.position.copy(path.getPoint(1));
    const tip = halo(glow, teal, 0.5);
    tip.position.copy(path.getPoint(1));
    arm.add(tip);
    return arm;
  });

  // Launch portal and beam.
  const portal = new T.Group();
  portal.position.y = 6.2;
  root.add(portal);
  mesh(new T.TorusGeometry(1.45, 0.09, 16, 120), f.chrome, portal).rotation.x =
    Math.PI / 2;
  const portalRim = rimRing(1.45, 0, teal, portal, 0.035);
  portalRim.scale.setScalar(1.035);
  const vortex = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      power: { value: 0.15 },
      color: { value: new T.Color(teal) },
    },
    vertexShader: uvVertex,
    fragmentShader: `varying vec2 vUv;uniform float time,power;uniform vec3 color;
void main(){vec2 p=(vUv-.5)*2.;float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x);
float s=sin(a*5.+r*14.-time*3.)*.5+.5;float v=pow(s,3.)*smoothstep(1.,.1,r)+exp(-r*4.)*1.4;
gl_FragColor=vec4(color*v*power,1.);}`,
  });
  mesh(new T.CircleGeometry(1.42, 64), vortex, portal).rotation.x =
    -Math.PI / 2;
  const beam = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      power: { value: 0 },
      color: { value: new T.Color(teal) },
    },
    vertexShader: uvVertex,
    fragmentShader: `varying vec2 vUv;uniform float time,power;uniform vec3 color;
void main(){float streak=pow(sin(vUv.x*62.83+time*4.)*.5+.5,8.)*.6+pow(fract(vUv.y*3.-time*1.8),6.);
float edge=smoothstep(0.,.15,vUv.y)*smoothstep(1.,.75,vUv.y);
gl_FragColor=vec4(color*(.25+streak)*edge*power,1.);}`,
  });
  const beamMesh = mesh(
    new T.CylinderGeometry(0.95, 1.1, 10, 48, 1, true),
    beam,
    root,
    0,
    1.4,
    0,
  );
  beamMesh.visible = false;
  const burst = mesh(
    new T.TorusGeometry(1, 0.03, 8, 120),
    new T.MeshBasicMaterial({
      color: new T.Color("#bffff4").multiplyScalar(1.4),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
    root,
    0,
    6.2,
    0,
  );
  burst.rotation.x = Math.PI / 2;
  const portalHalo = halo(glow, teal, 3.5);
  portal.add(portalHalo);
  const light = new T.PointLight("#3cf7c8", 8, 10);
  light.position.set(0, 0.2, 1.4);
  root.add(light);
  return {
    root,
    capsule,
    glass,
    liquid,
    artifact,
    core,
    coreMat,
    coreHalo,
    shards,
    shardData,
    lattice,
    gyros,
    arms,
    portal,
    vortex,
    beam,
    beamMesh,
    burst,
    portalHalo,
    tickRing,
    light,
  };
}

// ---------------------------------------------------------------- Oracle (FAQ)

export function oracle(f: Finishes, glow: T.Texture, count: number) {
  const root = new T.Group();
  const violet = "#b37bff";
  root.add(pedestal(f, violet, 0.9));
  // Suspension stem descending from above, like the hero chandelier.
  mesh(new T.CylinderGeometry(0.05, 0.05, 6, 12), f.chrome, root, 0, 7.2, 0);
  const crown = mesh(
    new T.CylinderGeometry(0.35, 1.15, 0.38, 48),
    f.chrome,
    root,
    0,
    4.35,
    0,
  );
  crown.rotation.y = 0.3;
  rimRing(1.12, 4.18, violet, root, 0.025);
  const drops = new T.InstancedMesh(
    new T.OctahedronGeometry(0.1, 0),
    f.pearl,
    10,
  );
  const m = new T.Matrix4();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    m.makeScale(0.8, 1.9, 0.8).setPosition(
      Math.cos(a) * 1.05,
      3.85 - (i % 2) * 0.2,
      Math.sin(a) * 1.05,
    );
    drops.setMatrixAt(i, m);
  }
  root.add(drops);
  // Column from pedestal to sphere.
  mesh(
    new T.CylinderGeometry(0.12, 0.22, 2.6, 24),
    f.chrome,
    root,
    0,
    FLOOR_Y + 2.0,
    0,
  );

  const sphere = new T.Group();
  sphere.position.y = 0.55;
  root.add(sphere);
  const plasma = new T.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      colorA: { value: new T.Color(violet) },
      colorB: { value: new T.Color("#ff5fd2") },
      pulse: { value: 0 },
    },
    vertexShader: worldVertex,
    fragmentShader: `varying vec3 vN,vV,vP;uniform float time,pulse;uniform vec3 colorA,colorB;${noiseGLSL}
void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);
float n=fbm(vP*2.4+vec3(0.,time*.25,time*.12));float m=fbm(vP*5.+n*2.-time*.2);
vec3 c=mix(colorA,colorB,smoothstep(.3,.7,m))*(.35+n*1.1)+vec3(1.)*pow(m,4.)*1.8;
c+=colorA*f*1.6+colorB*pulse*.8;gl_FragColor=vec4(c,1.);}`,
  });
  const core = mesh(new T.DodecahedronGeometry(0.82, 0), plasma, sphere);
  const coreShell = mesh(
    new T.IcosahedronGeometry(1.08, 0),
    fresnelGlass(violet, 0.9),
    sphere,
  );
  sphere.add(halo(glow, violet, 4.2));
  const rings = [0, 1, 2].map((i) => {
    const g = new T.Group();
    sphere.add(g);
    mesh(new T.TorusGeometry(1.6 + i * 0.12, 0.035, 10, 140), f.chrome, g);
    const studs = new T.InstancedMesh(
      new T.BoxGeometry(0.03, 0.14, 0.03),
      new T.MeshBasicMaterial({
        color: new T.Color(i === 1 ? "#ff9be0" : "#d5b6ff").multiplyScalar(1.2),
        toneMapped: false,
      }),
      24,
    );
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2,
        r = 1.6 + i * 0.12;
      m.makeRotationZ(a).setPosition(Math.cos(a) * r, Math.sin(a) * r, 0);
      studs.setMatrixAt(k, m);
    }
    g.add(studs);
    g.rotation.set(i * 1.05, i * 0.6, i * 0.35);
    return g;
  });

  // Question tokens orbiting on a tilted ellipse, one per FAQ entry.
  const orbit = new T.Group();
  orbit.position.y = 0.55;
  orbit.rotation.x = 0.16;
  root.add(orbit);
  const tokenGeo = new RoundedBoxGeometry(0.72, 0.72, 0.14, 4, 0.08);
  const tokens = Array.from({ length: count }, (_, i) => {
    const g = new T.Group();
    orbit.add(g);
    const body = new T.MeshPhysicalMaterial({
      color: "#2a2142",
      metalness: 0.7,
      roughness: 0.22,
      clearcoat: 1,
      transparent: true,
    });
    mesh(tokenGeo, body, g);
    const face = new T.MeshBasicMaterial({
      map: textTexture([
        {
          text: String(i + 1).padStart(2, "0"),
          font: "700 64px Syne, sans-serif",
          y: 104,
          color: "#f1e6ff",
        },
        {
          text: "?",
          font: "700 70px Syne, sans-serif",
          y: 178,
          color: "#c79cff",
        },
      ]),
      transparent: true,
      toneMapped: false,
      depthWrite: false,
    });
    const front = mesh(new T.PlaneGeometry(0.64, 0.64), face, g, 0, 0, 0.075);
    front.renderOrder = 2;
    const back = front.clone();
    back.rotation.y = Math.PI;
    back.position.z = -0.075;
    g.add(back);
    const edge = rimRing(0.47, 0, violet, g, 0.012);
    edge.rotation.x = 0;
    edge.scale.set(1, 1, 1);
    edge.visible = false;
    return {
      root: g,
      body,
      face,
      edge,
      base: (i / count) * Math.PI * 2,
      scale: 1,
      dim: 1,
    };
  });
  const beam = mesh(
    new T.CylinderGeometry(0.02, 0.02, 1, 8, 1, true),
    new T.MeshBasicMaterial({
      color: new T.Color("#e2c8ff").multiplyScalar(1.4),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      toneMapped: false,
    }),
    root,
  );
  // Drifting question-mark glyphs.
  const glyphTexture = textTexture(
    [
      {
        text: "?",
        font: "700 150px Syne, sans-serif",
        y: 136,
        color: "#ffffff",
      },
    ],
    256,
    256,
  );
  const rand = random(431);
  const glyphs = Array.from({ length: 22 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glyphTexture,
        color: rand() > 0.5 ? "#c79cff" : "#ff9be0",
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    );
    const s = 0.25 + rand() * 0.45;
    sprite.scale.setScalar(s);
    root.add(sprite);
    return {
      sprite,
      angle: rand() * Math.PI * 2,
      radius: 3.6 + rand() * 3,
      y: -2.6 + rand() * 6.5,
      speed: 0.04 + rand() * 0.08,
    };
  });
  const light = new T.PointLight("#c58cff", 10, 9);
  light.position.set(0, 0.6, 1.8);
  root.add(light);
  return {
    root,
    sphere,
    core,
    coreShell,
    plasma,
    rings,
    orbit,
    tokens,
    beam,
    glyphs,
    light,
  };
}

// ---------------------------------------------------------------- Signal loop (Contact)

/** A figure-eight with a gentle depth twist, centred on the antenna crossing. */
class Lemniscate extends T.Curve<T.Vector3> {
  constructor() {
    super();
  }
  getPoint(t: number, target = new T.Vector3()) {
    const a = t * Math.PI * 2,
      d = 1 + Math.sin(a) ** 2;
    return target.set(
      (2.7 * Math.cos(a)) / d,
      (2.7 * Math.sin(a) * Math.cos(a)) / d + 1.35,
      0.55 * Math.sin(a),
    );
  }
}

export function signalLoop(f: Finishes, glow: T.Texture) {
  const root = new T.Group();
  const blue = "#4aa8ff";
  root.add(pedestal(f, blue, 0.95));
  mesh(
    new T.CylinderGeometry(0.09, 0.16, 3.3, 20),
    f.chrome,
    root,
    0,
    FLOOR_Y + 2.35,
    0,
  );
  mesh(new T.SphereGeometry(0.24, 24, 24), f.dark, root, 0, 0.2, 0);
  const loop = new T.Group();
  loop.position.y = 0.2;
  root.add(loop);
  const lemniscate = new Lemniscate();
  mesh(new T.TubeGeometry(lemniscate, 360, 0.2, 24, true), f.chrome, loop);
  const signalMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      surge: { value: 0 },
      color: { value: new T.Color(blue) },
    },
    vertexShader: uvVertex,
    fragmentShader: `varying vec2 vUv;uniform float time,surge;uniform vec3 color;
void main(){float p=pow(fract(vUv.x*3.-time*.35),14.)*2.2+pow(fract(vUv.x*9.+time*.6),30.);
float band=smoothstep(.35,.5,vUv.y)*smoothstep(.65,.5,vUv.y);
gl_FragColor=vec4(color*(.18+p*(1.+surge*2.))*(.3+band),1.);}`,
  });
  mesh(new T.TubeGeometry(lemniscate, 360, 0.215, 16, true), signalMat, loop);
  // Antenna and hub at the crossing.
  mesh(new T.CylinderGeometry(0.035, 0.05, 1.7, 12), f.chrome, loop, 0, 2.2, 0);
  const hubMat = new T.MeshBasicMaterial({
    color: new T.Color("#9fd6ff").multiplyScalar(1.4),
    toneMapped: false,
  });
  const hub = mesh(new T.SphereGeometry(0.2, 24, 24), hubMat, loop, 0, 3.15, 0);
  const hubHalo = halo(glow, blue, 2.6);
  hubHalo.position.copy(hub.position);
  loop.add(hubHalo);
  const waves = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      surge: { value: 0 },
      color: { value: new T.Color(blue) },
    },
    vertexShader: uvVertex,
    fragmentShader: `varying vec2 vUv;uniform float time,surge;uniform vec3 color;
void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float a=atan(p.y,abs(p.x));
float lobe=smoothstep(1.05,.55,abs(a));
float w=fract(r*2.6-time*.45);float ring=smoothstep(.05,0.,abs(w-.5)-.44);
float fade=smoothstep(1.,.25,r)*smoothstep(.08,.2,r);
gl_FragColor=vec4(color*ring*lobe*fade*(.7+surge*2.),1.);}`,
  });
  const wavePlane = mesh(
    new T.PlaneGeometry(6.4, 6.4),
    waves,
    loop,
    0,
    3.15,
    0,
  );
  wavePlane.renderOrder = 3;
  const satellites = [0, 1, 2].map((i) => {
    const s = halo(glow, i === 1 ? "#7ef0ff" : blue, 0.55);
    loop.add(s);
    return s;
  });
  const light = new T.PointLight("#58a8ff", 10, 10);
  light.position.set(0, 1.6, 2.2);
  root.add(light);
  return {
    root,
    loop,
    lemniscate,
    signalMat,
    hub,
    hubHalo,
    waves,
    wavePlane,
    satellites,
    light,
  };
}
