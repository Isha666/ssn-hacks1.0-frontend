import * as T from "three";
import type { Finishes } from "./builders";
import { mesh, random } from "./builders";
import {
  FLOOR_Y,
  forge,
  glowTexture,
  oracle,
  signalLoop,
} from "./WorkshopParts";
import { clamp, mix, smooth, spring } from "../motion/choreography";
import { TRANSMIT_SECONDS } from "../motion/workshop";
import type { WorkshopModel } from "../motion/workshop";
import { faqs, tracks } from "../content/sections";

/**
 * The journey after the prize: a second conduit, built like the first, leaves the
 * ₹70,000 frame's right shoulder and carries the camera to the Submission forge,
 * the FAQ oracle and the Contact signal loop, where it terminates.
 */
const SEGMENTS = 900,
  RADIAL = 8;
const signalGLSL = `varying vec2 vUv;uniform float time,opacity,surge;void main(){float beam=pow(max(0.,sin(vUv.y*6.283)),10.);vec3 c=mix(vec3(.65,.2,1.),vec3(.3,1.,1.),sin(vUv.x*61.)*.5+.5);c=mix(vec3(1.,.65,.12),c,smoothstep(.0,.07,vUv.x));float run=pow(fract(vUv.x*26.-time*.45),10.)*(1.+surge*3.);gl_FragColor=vec4(c*(1.+run*1.6),beam*.8*opacity);}`;

function conduit(f: Finishes) {
  const root = new T.Group();
  const curve = new T.CatmullRomCurve3(
    [new T.Vector3(), new T.Vector3(1, 0, 0)],
    false,
    "centripetal",
  );
  const cableMaterial = f.chrome.clone();
  const signal = new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      opacity: { value: 1 },
      surge: { value: 0 },
    },
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: signalGLSL,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const cable = new T.Mesh(new T.BufferGeometry(), cableMaterial),
    glow = new T.Mesh(new T.BufferGeometry(), signal);
  root.add(cable, glow);
  // Collars every so often, exactly like the first conduit's markers.
  const markerMaterial = f.glow("#c0a3ff", 2.6),
    markers = Array.from({ length: 30 }, (_, i) => {
      const ring = mesh(
        new T.TorusGeometry(0.085, 0.026, 8, 20),
        markerMaterial,
        root,
      );
      ring.userData.path = (i + 0.5) / 30;
      return ring;
    });
  const head = mesh(
    new T.SphereGeometry(0.075, 12, 8),
    f.glow("#c7b3e7", 1),
    root,
  );
  // Sparks travelling along the drawn part of the conduit.
  const rand = random(512),
    count = 900,
    data = new Float32Array(count * 3),
    geo = new T.BufferGeometry();
  for (let i = 0; i < count; i++) data.set([rand(), rand(), rand()], i * 3);
  geo.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  );
  geo.setAttribute("data", new T.BufferAttribute(data, 3));
  const dustMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      opacity: { value: 1 },
      drawHead: { value: 0 },
      path: {
        value: Array.from({ length: 128 }, () => new T.Vector3()),
      },
    },
    vertexShader:
      "attribute vec3 data;uniform float time,drawHead;uniform vec3 path[128];varying vec3 c;void main(){float t=fract(data.x+time*.02)*drawHead;float id=t*126.;int k=int(id);vec3 p=mix(path[k],path[k+1],fract(id));float a=data.y*6.283+time*.2;p+=vec3(cos(a),sin(a),sin(a*2.))*(.1+data.z*.18);c=mix(vec3(.7,.35,1.),vec3(.4,1.,.95),data.y);c=mix(vec3(1.,.72,.22),c,smoothstep(0.,.08,t));vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(16./-v.z,.8,2.8);}",
    fragmentShader:
      "varying vec3 c;uniform float opacity;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c,exp(-r*r*22.)*.6*opacity);}",
  });
  const sparks = new T.Points(geo, dustMat);
  sparks.frustumCulled = false;
  root.add(sparks);
  let revealed = 0;
  const setReveal = (value: number) => {
    revealed = clamp(value);
    for (const tube of [cable, glow])
      tube.geometry.setDrawRange(
        0,
        Math.floor(revealed * SEGMENTS) * RADIAL * 6,
      );
    markers.forEach((ring) => (ring.visible = revealed >= ring.userData.path));
    head.visible = revealed > 0 && revealed < 0.999;
    head.position.copy(curve.getPointAt(revealed));
    dustMat.uniforms.drawHead.value = revealed;
  };
  const setPath = (points: T.Vector3[]) => {
    curve.points = points;
    curve.updateArcLengths();
    cable.geometry.dispose();
    glow.geometry.dispose();
    cable.geometry = new T.TubeGeometry(curve, SEGMENTS, 0.07, RADIAL, false);
    glow.geometry = new T.TubeGeometry(curve, SEGMENTS, 0.079, RADIAL, false);
    markers.forEach((ring) => {
      ring.position.copy(curve.getPointAt(ring.userData.path));
      ring.quaternion.setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        curve.getTangentAt(ring.userData.path),
      );
    });
    dustMat.uniforms.path.value.forEach((point: T.Vector3, i: number) =>
      point.copy(curve.getPointAt(i / 127)),
    );
    setReveal(revealed);
  };
  return {
    root,
    curve,
    signal,
    dustMat,
    markerMaterial,
    setPath,
    setReveal,
  };
}

export interface ContinuationFrame {
  /** Station value along the conduit: 0 prize, 1 forge, 2 oracle, 3 signal loop. */
  travel: number;
  faqPhase: number;
  time: number;
  dt: number;
  animate: boolean;
  reduced: boolean;
  pointerX: number;
  pointerY: number;
  camera: T.Camera;
  work: WorkshopModel;
}

const tmpA = new T.Vector3(),
  tmpB = new T.Vector3(),
  up = new T.Vector3(0, 1, 0),
  matrix = new T.Matrix4(),
  inverse = new T.Matrix4(),
  quat = new T.Quaternion(),
  scaleV = new T.Vector3();
const trackColors = [
  ...tracks.map((x) => new T.Color(x.color)),
  new T.Color("#8ff3ff"),
];
const accent = new T.Color("#3cf7c8");
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const now = () => performance.now() / 1000;

export function continuation(f: Finishes) {
  const root = new T.Group(),
    glowMap = glowTexture(),
    line = conduit(f),
    fg = forge(f, glowMap),
    or = oracle(f, glowMap, faqs.length),
    sg = signalLoop(f, glowMap),
    stations = [fg.root, or.root, sg.root];
  root.add(line.root, ...stations);
  // An outlet socket under the prize pedestal, where the second conduit leaves.
  const socket = new T.Group();
  mesh(new T.CylinderGeometry(0.2, 0.26, 0.24, 24), f.chrome, socket);
  mesh(
    new T.TorusGeometry(0.13, 0.025, 8, 32),
    f.glow("#ffbf30", 3),
    socket,
    0,
    0.13,
    0,
  ).rotation.x = Math.PI / 2;
  socket.traverse((o) => (o.raycast = () => {}));
  // A terminal collar where the conduit enters the signal loop's pedestal.
  const terminal = mesh(
    new T.TorusGeometry(0.16, 0.05, 10, 32),
    f.glow("#7ec4ff", 2.4),
    root,
  );
  // The stations glow through emissive materials: adding point lights here would make
  // every material in the shared scene shade them, all the way from the hero.
  [fg.light, or.light, sg.light].forEach((light) => light.removeFromParent());
  const state = {
    completion: 0,
    completionV: 0,
    launch: 0,
    orbit: Math.PI / 2,
    orbitV: 0,
    loopX: 0,
    loopY: 0,
    trackColor: new T.Color("#8ff3ff"),
  };
  // Arc-length parameter of each stop on the conduit and the matching camera framing.
  const anchors = [0, 0, 0, 0],
    framing = Array.from({ length: 4 }, () => ({
      position: new T.Vector3(),
      aim: new T.Vector3(),
    }));

  /**
   * The conduit drops out of the prize pedestal and keeps falling: it spirals down
   * around each station (like the About helix around the chandelier), leaves through
   * the pedestal and drops to the next one. The camera descends with it.
   */
  const layout = (
    prize: T.Object3D,
    prizeFraming: { position: T.Vector3; aim: T.Vector3 },
    portrait: boolean,
    phone: boolean,
  ) => {
    const p = prize.scale.x,
      s = p * 1.08,
      px = prize.position.x,
      // Forge and signal loop sit where the prize sat; the oracle swaps sides with its copy.
      shift = portrait ? 0 : 5.6,
      xs = [px, px - shift, px],
      ys = [1, 2, 3].map((i) => prize.position.y - i * Math.max(17.5 * p, 14)),
      radii = [3.7, 4.6, 3.6];
    stations.forEach((station, i) => {
      station.position.set(xs[i], ys[i], 0);
      station.scale.setScalar(s);
      station.updateMatrixWorld(true);
    });
    prize.updateMatrixWorld(true);
    prize.add(socket);
    socket.position.set(0, -4.12, 0);
    socket.rotation.x = Math.PI;
    const at = (x: number, y: number, z: number) => new T.Vector3(x, y, z),
      points = [
        prize.localToWorld(new T.Vector3(0, -4.2, 0)),
        prize.localToWorld(new T.Vector3(0, -5.4, 0.2)),
      ];
    const stopPoints: number[] = [];
    // A falling S-bend between stops, then a downward spiral around the station.
    const descend = (
      fromX: number,
      fromY: number,
      x: number,
      y: number,
      r: number,
    ) => {
      const top = y + 5.4 * s,
        drop = fromY - top;
      points.push(
        at(mix(fromX, x, 0.15) - 1.6 * s, fromY - drop * 0.3, 1.1 * s),
        at(mix(fromX, x, 0.6) + 1.4 * s, fromY - drop * 0.62, 0.4 * s),
        at(x - r * s * 0.55, top + 0.6 * s, 1.4 * s),
      );
      const turns = 1.25,
        steps = 14,
        spiralTop = y + 4.2 * s,
        spiralBottom = y - 3.15 * s;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps,
          a = Math.PI * 0.75 + t * turns * Math.PI * 2;
        if (k === Math.round(steps * 0.45)) stopPoints.push(points.length);
        points.push(
          at(
            x + Math.cos(a) * r * s,
            mix(spiralTop, spiralBottom, t),
            Math.sin(a) * r * s,
          ),
        );
      }
    };
    let fromX = px,
      fromY = points[1].y;
    xs.forEach((x, i) => {
      descend(fromX, fromY, x, ys[i], radii[i]);
      if (i < 2) {
        // Pass under the pedestal and keep falling out of its centre.
        points.push(
          at(x + 0.4 * s, ys[i] - 4.35 * s, 0.6 * s),
          at(x, ys[i] - 5.6 * s, 0.2 * s),
        );
        fromX = x;
        fromY = ys[i] - 5.6 * s;
      }
    });
    // The last spiral settles into the signal loop's pedestal, where the conduit ends.
    const end = at(xs[2] + 1.1 * s, ys[2] + (FLOOR_Y + 0.64) * s, 1.2 * s);
    points.push(end);
    line.setPath(points);
    terminal.position.copy(end);
    terminal.scale.setScalar(s / 0.88);
    terminal.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      line.curve.getTangentAt(1),
    );
    const samples = 3000;
    stopPoints.forEach((index, i) => {
      const target = points[index];
      let best = 0,
        distance = Infinity;
      for (let k = 0; k <= samples; k++) {
        const d = line.curve.getPointAt(k / samples).distanceToSquared(target);
        if (d < distance) {
          distance = d;
          best = k / samples;
        }
      }
      anchors[i + 1] = best;
    });
    anchors[0] = 0;
    // Same camera distance and height relationship as the prize shot.
    framing[0].position.copy(prizeFraming.position);
    framing[0].aim.copy(prizeFraming.aim);
    const toPrize = prizeFraming.position.x - px,
      aimHeight = prizeFraming.aim.y - prize.position.y,
      eyeHeight = prizeFraming.position.y - prize.position.y;
    xs.forEach((x, i) => {
      const offset = portrait ? 0 : i === 1 ? -toPrize : toPrize,
        // Phones keep the sculpture in the upper half, above the copy.
        lift = phone ? 3.8 : portrait ? 2.6 : 0;
      framing[i + 1].aim.set(x + offset, ys[i] + aimHeight - lift, 0);
      framing[i + 1].position.set(
        x + offset,
        ys[i] + eyeHeight - lift,
        prizeFraming.position.z,
      );
    });
  };

  const cameraAt = (travel: number, position: T.Vector3, aim: T.Vector3) => {
    const i = Math.min(2, Math.floor(clamp(travel, 0, 3))),
      e = clamp(travel - i),
      anchor = line.curve.getPointAt(mix(anchors[i], anchors[i + 1], e)),
      from = line.curve.getPointAt(anchors[i]),
      to = line.curve.getPointAt(anchors[i + 1]);
    // Descend between framings; the conduit's own bends sway the camera as it rides.
    tmpA.copy(from).lerp(to, e);
    const sway = anchor.sub(tmpA).multiplyScalar(0.3);
    sway.z *= 0.4;
    position
      .copy(framing[i].position)
      .lerp(framing[i + 1].position, e)
      .add(sway);
    position.z += Math.sin(e * Math.PI) * 2.5;
    aim
      .copy(framing[i].aim)
      .lerp(framing[i + 1].aim, e)
      .add(sway);
  };

  const update = (frame: ContinuationFrame) => {
    const { time: t, dt, animate, reduced, camera, work: m } = frame,
      travel = clamp(frame.travel, 0, 3);
    // The conduit is drawn just ahead of the camera, as on the way to the prize.
    const ahead = clamp(travel + 0.65, 0, 3),
      k = Math.min(2, Math.floor(ahead)),
      reveal = reduced
        ? 1
        : Math.max(0.012, mix(anchors[k], anchors[k + 1], ahead - k));
    line.setReveal(travel >= 2.999 ? 1 : reveal);
    const sinceSurge = now() - m.pulse,
      surge = sinceSurge >= 0 ? Math.exp(-sinceSurge * 1.6) : 0;
    line.signal.uniforms.time.value = t;
    line.signal.uniforms.surge.value = surge;
    line.dustMat.uniforms.time.value = t;
    line.dustMat.uniforms.opacity.value = smooth(0, 0.3, travel);
    line.root.visible = true;
    // Only the stations near the camera render.
    stations.forEach((station, i) => {
      station.visible = Math.abs(travel - (i + 1)) < 1.15;
    });
    // ---------------- Forge
    if (reduced) state.completion = m.completion;
    else {
      const c = spring(
        state.completion,
        state.completionV,
        m.completion,
        dt,
        5,
      );
      state.completion = c.position;
      state.completionV = c.velocity;
    }
    const c = clamp(state.completion);
    const launchTarget =
      m.transmit === "idle"
        ? 0
        : reduced
          ? 1
          : clamp((now() - m.transmitStart) / TRANSMIT_SECONDS);
    state.launch = reduced
      ? launchTarget
      : launchTarget > state.launch
        ? launchTarget
        : Math.max(launchTarget, state.launch - dt * 0.8);
    const back =
      m.transmit === "sent"
        ? reduced
          ? 1
          : smooth(0, 1, (now() - m.transmitStart - TRANSMIT_SECONDS) / 1.8)
        : 0;
    const L = state.launch,
      rise = smooth(0.22, 0.72, L) * (1 - back),
      flash = smooth(0.68, 0.76, L) * (1 - smooth(0.8, 1, L)),
      open = smooth(0.05, 0.25, L) * (1 - back);
    const track = tracks.find((x) => x.id === m.track);
    state.trackColor.lerp(
      trackColors[track ? tracks.indexOf(track) : 5],
      reduced ? 1 : Math.min(1, dt * 3),
    );
    if (fg.root.visible) {
      fg.coreMat.color.copy(state.trackColor).multiplyScalar(0.6 + c * 0.9);
      fg.coreHalo.material.color.copy(state.trackColor);
      fg.coreHalo.material.opacity = 0.25 + c * 0.75;
      fg.coreHalo.scale.setScalar(1.6 + c * 1.6 + flash * 3);
      fg.capsule.position.y = 0.1 + rise * 6.1 + Math.sin(t * 1.1) * 0.04;
      fg.capsule.scale.setScalar(1 - smooth(0.7, 0.85, L) * 0.65 * (1 - back));
      fg.capsule.rotation.y = t * 0.15 + rise * 4;
      fg.glass.uniforms.time.value = t;
      fg.glass.uniforms.power.value = 0.9 + c * 0.6;
      fg.liquid.uniforms.time.value = t;
      fg.liquid.uniforms.fill.value =
        c * (1 - smooth(0.7, 0.85, L)) + back * 0.97;
      fg.liquid.uniforms.color.value.copy(state.trackColor).lerp(accent, 0.4);
      fg.artifact.rotation.y = t * 0.4 + L * 8;
      fg.artifact.rotation.x = Math.sin(t * 0.3) * 0.2;
      fg.lattice.material.opacity = smooth(0.75, 1, c) * 0.75;
      fg.core.scale.setScalar(0.6 + c * 0.6);
      // Shards orbit loose in forge space, then dock onto the crystal per requirement.
      fg.root.updateMatrixWorld(true);
      inverse.copy(fg.artifact.matrixWorld).invert();
      fg.shardData.forEach((shard, i) => {
        const a = smooth(shard.threshold, shard.threshold + 0.1, c),
          angle = shard.orbit + t * shard.speed;
        tmpA
          .set(
            Math.cos(angle) * shard.radius,
            shard.height + Math.sin(t * 0.7 + i) * 0.15,
            Math.sin(angle) * shard.radius,
          )
          .applyMatrix4(fg.root.matrixWorld)
          .applyMatrix4(inverse);
        tmpB.copy(shard.target).multiplyScalar(1 + (1 - a) * 0.02);
        tmpA.lerp(tmpB, a * a * (3 - 2 * a));
        quat.setFromAxisAngle(shard.spin, (1 - a) * (t * 1.4 + i));
        scaleV.setScalar(0.65 + a * 0.55);
        if (a > 0.98) quat.setFromUnitVectors(up, tmpB.normalize());
        matrix.compose(tmpA, quat, scaleV);
        fg.shards.setMatrixAt(i, matrix);
      });
      fg.shards.instanceMatrix.needsUpdate = true;
      fg.gyros.forEach((g, i) => {
        const speed = (0.12 + c * 0.55 + open * 4) * (i % 2 ? -1 : 1);
        g.rotation.z += animate ? dt * speed : 0;
        g.position.y = 0.1 + rise * (2 + i * 0.6);
        g.scale.setScalar(1 + open * 0.12 * (i + 1));
      });
      fg.arms.forEach((arm) => (arm.rotation.z = -open * 0.75));
      fg.tickRing.rotation.y = -t * 0.08;
      fg.beamMesh.visible = (L > 0.15 && L < 0.98) || (back > 0 && back < 1);
      fg.beam.uniforms.time.value = t;
      fg.beam.uniforms.power.value =
        smooth(0.15, 0.3, L) * (1 - smooth(0.82, 0.98, L)) * 1.2 +
        Math.sin(back * Math.PI) * 0.7;
      fg.vortex.uniforms.time.value = t;
      fg.vortex.uniforms.power.value =
        0.18 + smooth(0.1, 0.5, L) * 0.9 + (m.transmit === "sent" ? 0.2 : 0);
      fg.portal.rotation.y = t * 0.2;
      fg.portalHalo.material.opacity =
        0.2 + flash * 0.8 + (m.transmit === "sent" ? 0.35 : 0);
      const burst = smooth(0.7, 1, L);
      fg.burst.scale.setScalar(1.4 + burst * 6);
      (fg.burst.material as T.MeshBasicMaterial).opacity =
        L > 0.7 && L < 1 ? (1 - burst) * 0.9 : 0;
    }
    // ---------------- Oracle: scroll turns the orbit; each question faces the viewer.
    if (or.root.visible) {
      const count = or.tokens.length,
        phase = clamp(frame.faqPhase, 0, count - 1),
        active = Math.round(phase),
        bearing =
          Math.atan2(
            camera.position.z - or.root.position.z,
            camera.position.x - or.root.position.x,
          ) + 0.35,
        goal = bearing - (phase / count) * Math.PI * 2,
        turn = wrap(goal - state.orbit);
      if (reduced) state.orbit += turn;
      else {
        const o = spring(
          state.orbit,
          state.orbitV,
          state.orbit + turn,
          dt,
          4.2,
        );
        state.orbit = o.position;
        state.orbitV = o.velocity;
      }
      or.plasma.uniforms.time.value = t;
      or.plasma.uniforms.pulse.value = surge;
      or.core.rotation.set(t * 0.21, t * 0.33, 0);
      or.coreShell.rotation.set(-t * 0.12, -t * 0.18, 0);
      (or.coreShell.material as T.ShaderMaterial).uniforms.time.value = t;
      or.rings.forEach((r, i) => {
        r.rotation.x += animate ? dt * (0.08 + i * 0.05) : 0;
        r.rotation.y += animate ? dt * (0.05 - i * 0.03) : 0;
      });
      or.tokens.forEach((token, i) => {
        const isActive = i === active;
        token.scale = mix(
          token.scale,
          isActive ? 1.55 : 1,
          reduced ? 1 : Math.min(1, dt * 6),
        );
        const angle = token.base + state.orbit,
          radius = 3.2 + (isActive ? 0.75 : 0);
        token.root.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle * 2 + t * 0.6) * 0.22 + (isActive ? 0.25 : 0),
          Math.sin(angle) * radius,
        );
        token.root.scale.setScalar(token.scale);
        token.root.lookAt(camera.position);
        token.body.opacity = 1;
        token.face.opacity = 1;
        token.edge.visible = isActive;
      });
      const target = or.tokens[active].root;
      target.getWorldPosition(tmpA);
      or.root.worldToLocal(tmpA);
      tmpB.set(0, 0.55, 0);
      const length = tmpA.distanceTo(tmpB);
      or.beam.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
      or.beam.quaternion.setFromUnitVectors(
        up,
        tmpA.clone().sub(tmpB).normalize(),
      );
      or.beam.scale.set(1 + surge * 2, length, 1 + surge * 2);
      or.glyphs.forEach((g) => {
        const a = g.angle + t * g.speed;
        g.sprite.position.set(
          Math.cos(a) * g.radius,
          g.y + Math.sin(t * 0.5 + g.angle * 3) * 0.3,
          Math.sin(a) * g.radius - 1,
        );
      });
    }
    // ---------------- Signal loop: the conduit terminates here.
    if (sg.root.visible) {
      state.loopX = mix(
        state.loopX,
        frame.pointerY * 0.3,
        reduced ? 1 : Math.min(1, dt * 2.5),
      );
      state.loopY = mix(
        state.loopY,
        frame.pointerX * 0.5,
        reduced ? 1 : Math.min(1, dt * 2.5),
      );
      sg.loop.rotation.set(
        state.loopX,
        Math.sin(t * 0.22) * 0.38 + state.loopY,
        Math.sin(t * 0.17) * 0.04,
      );
      sg.signalMat.uniforms.time.value = t;
      sg.signalMat.uniforms.surge.value = surge;
      sg.waves.uniforms.time.value = t;
      sg.waves.uniforms.surge.value = surge;
      sg.wavePlane.lookAt(camera.position);
      sg.hubHalo.scale.setScalar(2.2 + Math.sin(t * 2.4) * 0.25 + surge * 2.5);
      sg.satellites.forEach((sat, i) => {
        sg.lemniscate.getPoint(
          (((t * 0.06 + i / 3) % 1) + 1) % 1,
          sat.position,
        );
      });
    }
    terminal.visible = travel > 2;
    return (
      Math.abs(state.completionV) > 1e-3 ||
      Math.abs(state.orbitV) > 1e-3 ||
      m.transmit === "sending" ||
      surge > 0.01
    );
  };

  return {
    root,
    layout,
    cameraAt,
    update,
    dispose: () => glowMap.dispose(),
  };
}
