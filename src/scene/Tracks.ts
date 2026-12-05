import * as T from "three";
import type { Finishes } from "./builders";
import { mesh, random } from "./builders";

const cyan = "#67f5ff";
const purple = "#b899ff";

function trackLabel(index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "rgba(5, 14, 25, 0.9)";
    context.beginPath();
    context.roundRect(6, 6, 500, 116, 20);
    context.fill();
    context.strokeStyle = "rgba(103, 245, 255, 0.72)";
    context.lineWidth = 3;
    context.stroke();
    context.fillStyle = "#e9f7ff";
    context.font = "700 48px Space, Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(`TRACK ${String(index + 1).padStart(2, "0")}`, 256, 64);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function crystal(
  root: T.Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  material: T.Material,
) {
  const stone = mesh(
    new T.OctahedronGeometry(scale, 0),
    material,
    root,
    x,
    y,
    z,
  );
  stone.rotation.set(0.12, 0.2, 0.18);
  stone.userData.rest = stone.position.clone();
  stone.userData.crystal = true;
}

function createSpecimen(index: number, root: T.Group, f: Finishes) {
  const glow = f.glow(index % 2 ? purple : cyan, 1.1);
  if (index === 0) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        r = i ? 0.34 + (i % 3) * 0.12 : 0;
      crystal(
        root,
        Math.cos(a) * r,
        -0.7 + (i % 4) * 0.2,
        Math.sin(a) * r,
        0.34 + (i % 3) * 0.1,
        f.pearl,
      );
    }
  } else if (index === 1) {
    for (let i = 0; i < 3; i++) {
      const ring = mesh(
        new T.TorusGeometry(0.62 + i * 0.14, 0.025, 8, 64),
        i === 1 ? glow : f.chrome,
        root,
        0,
        (i - 1) * 0.18,
        0,
      );
      ring.rotation.set(0.32 + i * 0.42, 0.2, 0.48 - i * 0.45);
      ring.userData.ring = i;
    }
  } else if (index === 2) {
    const points: T.Vector3[] = [];
    for (let i = 0; i <= 180; i++) {
      const t = i / 180,
        a = t * Math.PI * 5;
      points.push(
        new T.Vector3(
          Math.sin(a) * (0.32 + 0.38 * Math.sin(t * Math.PI)),
          (t - 0.5) * 1.55,
          Math.cos(a) * (0.32 + 0.38 * Math.sin(t * Math.PI)),
        ),
      );
    }
    mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 220, 0.018, 5, false),
      glow,
      root,
    );
    const second = mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          points.map((p) => new T.Vector3(p.z, p.y, -p.x)),
        ),
        220,
        0.012,
        5,
        false,
      ),
      f.chrome,
      root,
    );
    second.userData.knot = true;
  } else if (index === 3) {
    const box = new T.BoxGeometry(0.46, 0.46, 0.46);
    for (let i = 0; i < 4; i++) {
      const cube = mesh(
        box,
        i === 0 ? glow : f.pearl,
        root,
        (i - 1.5) * 0.4,
        i % 2 ? 0.22 : -0.22,
        ((i % 3) - 1) * 0.32,
      );
      cube.userData.cube = i;
    }
  } else {
    const rand = random(400 + index),
      points: number[] = [];
    for (let arm = 0; arm < 3; arm++)
      for (let i = 0; i < 340; i++) {
        const t = i / 340,
          a = (arm * Math.PI * 2) / 3 + t * 8.2 + (rand() - 0.5) * 0.28,
          r = 0.045 + t * 0.82;
        points.push(
          Math.cos(a) * r,
          Math.sin(a) * r * 0.68,
          (rand() - 0.5) * (0.12 + t * 0.08),
        );
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    const stars = new T.Points(
      geo,
      new T.PointsMaterial({
        color: "#d9eaff",
        size: 0.023,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    root.add(stars);
    stars.userData.galaxy = true;
    const core = mesh(
      new T.SphereGeometry(0.13, 16, 12),
      f.glow("#ffe1c9", 1.1),
      root,
    );
    core.userData.galaxy = true;
  }
}

export function createTracks(f: Finishes) {
  const root = new T.Group();
  root.position.set(30, 0, -1.5);
  const panels: T.Group[] = [],
    activeFrames: T.Group[] = [];
  const thresholdGeometry = new T.PlaneGeometry(14, 4.7, 18, 8);
  const thresholdPositions = thresholdGeometry.getAttribute("position");
  for (let i = 0; i < thresholdPositions.count; i++) {
    const x = thresholdPositions.getX(i);
    thresholdPositions.setZ(i, 0.035 * x * x);
  }
  thresholdPositions.needsUpdate = true;
  const thresholdIndex = thresholdGeometry.getIndex();
  if (thresholdIndex) {
    const openMesh: number[] = [];
    for (let i = 0; i < thresholdIndex.count; i += 3) {
      const ids = [
        thresholdIndex.getX(i),
        thresholdIndex.getX(i + 1),
        thresholdIndex.getX(i + 2),
      ];
      const x =
        ids.reduce((sum, id) => sum + thresholdPositions.getX(id), 0) / 3;
      const y =
        ids.reduce((sum, id) => sum + thresholdPositions.getY(id), 0) / 3;
      if (((x + 5) / 0.8) ** 2 + ((y + 2.15) / 0.52) ** 2 > 1)
        openMesh.push(...ids);
    }
    thresholdGeometry.setIndex(openMesh);
  }
  thresholdGeometry.computeVertexNormals();
  const thresholdMaterial = new T.MeshBasicMaterial({
    color: cyan,
    wireframe: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  mesh(thresholdGeometry, thresholdMaterial, root, 0, 0, -0.3);
  const railMaterial = f.chrome,
    darkMaterial = new T.MeshPhysicalMaterial({
      color: "#101b2b",
      metalness: 0.35,
      roughness: 0.28,
      clearcoat: 0.8,
      transparent: true,
      opacity: 0.92,
    });
  // A single shallow concave scaffold supports all five specimen bays.
  const railPts: T.Vector3[] = [];
  for (let i = 0; i < 5; i++) {
    const theta = ((i - 2) * 1.6) / 4,
      x = 5.5 * Math.sin(theta),
      z = 5.5 * (1 - Math.cos(theta));
    const bay = new T.Group();
    bay.position.set(x, 0, z);
    bay.rotation.y = -theta;
    root.add(bay);
    panels.push(bay);
    const frame = new T.Group();
    bay.add(frame);
    activeFrames.push(frame);
    mesh(new T.BoxGeometry(2.45, 4.1, 0.22), darkMaterial, bay, 0, 0.1, 0);
    for (const y of [-2.08, 2.2]) {
      const rail = mesh(
        new T.BoxGeometry(2.57, 0.095, 0.34),
        railMaterial,
        bay,
        0,
        y,
        0.12,
      );
      rail.userData.rail = true;
      mesh(
        new T.BoxGeometry(2.25, 0.025, 0.02),
        f.glow(cyan, 1.05),
        bay,
        0,
        y + (y > 0 ? -0.22 : 0.22),
        0.135,
      );
    }
    for (const xFoot of [-0.94, 0.94])
      mesh(
        new T.BoxGeometry(0.12, 0.34, 0.3),
        railMaterial,
        bay,
        xFoot,
        -2.3,
        0.12,
      );
    const inset = mesh(
      new T.BoxGeometry(2.2, 2.42, 0.035),
      f.dark,
      bay,
      0,
      -0.03,
      0.14,
    );
    inset.material = darkMaterial;
    createSpecimen(i, frame, f);
    frame.position.z = 0.43;
    const marker = mesh(
      new T.TorusGeometry(0.045, 0.012, 6, 16),
      f.glow(cyan, 1.05),
      bay,
      -0.98,
      1.67,
      0.22,
    );
    marker.rotation.z = Math.PI / 2;
    mesh(
      new T.PlaneGeometry(1.75, 0.44),
      new T.MeshBasicMaterial({
        map: trackLabel(i),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
      }),
      bay,
      0,
      1.65,
      0.2,
    );
    railPts.push(new T.Vector3(x, -2.2, z + 0.25));
  }
  for (const y of [-2.2, 2.3]) {
    root.updateMatrixWorld(true);
    const pts = panels.map((bay) =>
      root.worldToLocal(bay.localToWorld(new T.Vector3(0, y, 0.1))),
    );
    const curve = new T.CatmullRomCurve3(pts);
    mesh(
      new T.TubeGeometry(curve, 80, y < 0 ? 0.085 : 0.11, 10, false),
      railMaterial,
      root,
    );
    mesh(
      new T.TubeGeometry(curve, 80, 0.018, 6, false),
      f.glow(cyan, 1.02),
      root,
    );
  }
  const supports = new T.Group();
  root.add(supports);
  for (const i of [0, 2, 4])
    mesh(
      new T.CylinderGeometry(0.065, 0.11, 0.6, 12),
      railMaterial,
      supports,
      panels[i].position.x,
      -2.52,
      panels[i].position.z + 0.1,
    );
  // Ports and connecting cable are actual geometry with a single shared centerline.
  const inlet = new T.Vector3(-13.2, -3.9, 0.15),
    outlet = new T.Vector3(14.3, -3.05, 1.0);
  const incoming = new T.CatmullRomCurve3([
    inlet,
    new T.Vector3(-10.5, -3.05, 0.4),
    new T.Vector3(-7.2, -2.2, 1.3),
    new T.Vector3(-4.4, -2.2, 1.8),
  ]);
  const outgoing = new T.CatmullRomCurve3([
    new T.Vector3(4.4, -2.2, 1.8),
    new T.Vector3(7.5, -2.2, 1.4),
    new T.Vector3(11.2, -3.1, 0.9),
    outlet,
  ]);
  const incomingTube = mesh(
    new T.TubeGeometry(incoming, 56, 0.055, 8, false),
    railMaterial,
    root,
  );
  const outgoingTube = mesh(
    new T.TubeGeometry(outgoing, 56, 0.055, 8, false),
    railMaterial,
    root,
  );
  const core = [incoming, outgoing].map((curve) =>
    mesh(
      new T.TubeGeometry(curve, 56, 0.018, 6, false),
      f.glow(cyan, 1.05),
      root,
    ),
  );
  const rootStart = root.localToWorld(inlet.clone()),
    rootEnd = root.localToWorld(outlet.clone());
  root.visible = false;
  return {
    root,
    panels,
    activeFrames,
    incoming,
    outgoing,
    incomingTube,
    outgoingTube,
    core,
    thresholdMaterial,
    rootStart,
    rootEnd,
  };
}

export function updateTracks(
  tracks: ReturnType<typeof createTracks>,
  local: number,
  selected: number,
  time: number,
  reduced: boolean,
) {
  tracks.root.visible = local > 0.005;
  tracks.root.position.x = 30;
  tracks.root.rotation.y = -0.08 + 0.16 * local;
  tracks.thresholdMaterial.opacity =
    0.26 * (1 - T.MathUtils.smoothstep(local, 0.02, 0.2));
  const focus = Math.max(
    0,
    Math.min(4, Math.round(((local - 0.18) / 0.64) * 4)),
  );
  const entry = T.MathUtils.smoothstep(local, 0, 0.24);
  tracks.panels.forEach((bay, index) => {
    const active = index === selected || (selected < 0 && index === focus);
    const t = active ? 1 : 0;
    bay.position.z = 5.5 * (1 - Math.cos((index - 2) * 0.4)) - t * 0.38;
    bay.scale.set(
      T.MathUtils.lerp(0.03, active ? 1.035 : 0.95, entry),
      T.MathUtils.lerp(0.2, active ? 1.035 : 0.95, entry),
      active ? 1.035 : 0.95,
    );
  });
  tracks.activeFrames.forEach((frame, i) => {
    const active = i === selected || (selected < 0 && i === focus);
    frame.rotation.y = reduced ? 0 : Math.sin(time * 0.22 + i) * 0.12;
    frame.rotation.x = reduced ? 0 : Math.sin(time * 0.18 + i * 1.7) * 0.06;
    frame.children.forEach((object) => {
      if (object.userData.rest) {
        const rest = object.userData.rest as T.Vector3;
        const step =
          Math.sin(time * 1.1 + i + object.position.x) * (reduced ? 0 : 0.035);
        object.position.y = rest.y + step;
        if (object.userData.crystal) {
          const spread = active && !reduced ? 1.08 : 1;
          object.position.x = rest.x * spread;
          object.position.z = rest.z * spread;
        }
      }
      if (object.userData.ring !== undefined) {
        const ringIndex = Number(object.userData.ring);
        object.rotation.y = (ringIndex - 1) * 0.2 + (reduced ? 0 : time * 0.12);
      }
      if (object.userData.knot)
        object.scale.setScalar(
          1 + (active && !reduced ? Math.sin(time * 1.4) * 0.035 : 0),
        );
      if (object.userData.galaxy && object instanceof T.Points)
        object.rotation.z = reduced ? 0 : time * 0.025;
      if (object.userData.cube && !reduced)
        object.rotation.y =
          Math.sin(time * 0.65 + Number(object.userData.cube)) * 0.11;
    });
  });
  const reveal = Math.max(0, Math.min(1, local / 0.18));
  for (const tube of [
    tracks.incomingTube,
    tracks.outgoingTube,
    ...tracks.core,
  ]) {
    const count =
      tube.geometry.index?.count ??
      tube.geometry.getAttribute("position").count;
    tube.geometry.setDrawRange(0, Math.floor(count * reveal));
  }
  tracks.root.updateMatrixWorld(true);
}
