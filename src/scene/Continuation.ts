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
import {
  cardKit,
  chipKit,
  chipLines,
  chipTexture,
  faqTexture,
  stepTexture,
} from "./RideCards";
import type { RideCard } from "./RideCards";
import { clamp, mix, smooth, spring } from "../motion/choreography";
import { TRANSMIT_SECONDS } from "../motion/workshop";
import type { WorkshopModel } from "../motion/workshop";
import { faqs, tracks } from "../content/sections";

/**
 * The journey after Registration. A second conduit, built like the first, drops out of
 * Registration's outgoing socket and spirals down around three stations: the Submission forge,
 * the FAQ oracle and the Contact signal loop, where it ends. One scroll value drives
 * everything together, as on the About helix: the comet head draws the wire ahead of
 * the camera, the forge boots and turns, cards ride the spirals, and the finale pulls
 * back to show the whole conduit carrying a signal home.
 */
const SEGMENTS = 900,
  RADIAL = 8;
const signalGLSL = `varying vec2 vUv;uniform float time,opacity,surge,head,ret,retPower;
void main(){float beam=pow(max(0.,sin(vUv.y*6.283)),10.);
vec3 c=mix(vec3(.65,.2,1.),vec3(.3,1.,1.),sin(vUv.x*61.)*.5+.5);c=mix(vec3(.35,1.,.78),c,smoothstep(.0,.07,vUv.x));
float run=pow(fract(vUv.x*26.-time*.45),10.)*(1.+surge*3.);
float behind=head-vUv.x;float hot=behind>0.?exp(-behind*28.):0.;
float back=exp(-abs(vUv.x-ret)*90.)*retPower;
vec3 col=c*(1.+run*1.6)+vec3(1.,.92,.8)*hot*1.6+vec3(.75,.95,1.)*back*3.;
gl_FragColor=vec4(col,beam*.8*opacity*(1.+hot+back*2.));}`;

function conduit(f: Finishes, glowMap: T.Texture) {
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
      head: { value: 0 },
      ret: { value: 1 },
      retPower: { value: 0 },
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
  // The comet that draws the wire ahead of the camera.
  const head = mesh(
    new T.SphereGeometry(0.11, 16, 12),
    f.glow("#fff4e0", 1.1),
    root,
  );
  const headHalo = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color: "#a8ffe0",
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  headHalo.scale.setScalar(1.6);
  head.add(headHalo);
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
      "attribute vec3 data;uniform float time,drawHead;uniform vec3 path[128];varying vec3 c;void main(){float t=fract(data.x+time*.02)*drawHead;float id=t*126.;int k=int(id);vec3 p=mix(path[k],path[k+1],fract(id));float a=data.y*6.283+time*.2;p+=vec3(cos(a),sin(a),sin(a*2.))*(.1+data.z*.18);c=mix(vec3(.7,.35,1.),vec3(.4,1.,.95),data.y);c=mix(vec3(.4,1.,.8),c,smoothstep(0.,.08,t));vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(16./-v.z,.8,2.8);}",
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
    head.visible = revealed > 0.002 && revealed < 0.999;
    head.position.copy(curve.getPointAt(revealed));
    dustMat.uniforms.drawHead.value = revealed;
    signal.uniforms.head.value = revealed;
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
    headHalo,
    setPath,
    setReveal,
  };
}

export interface ContinuationFrame {
  /** Station value along the conduit: 0 Registration, 1 forge, 2 oracle, 3 signal loop. */
  travel: number;
  /** Scroll inside each station's stop, 0..1. */
  dwell: [number, number, number];
  finale: number;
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
  tmpC = new T.Vector3(),
  up = new T.Vector3(0, 1, 0),
  matrix = new T.Matrix4(),
  inverse = new T.Matrix4(),
  quat = new T.Quaternion(),
  facing = new T.Quaternion(),
  outward = new T.Quaternion(),
  euler = new T.Euler(),
  scaleV = new T.Vector3();
const trackColors = [
  ...tracks.map((x) => new T.Color(x.color)),
  new T.Color("#8ff3ff"),
];
const accent = new T.Color("#3cf7c8"),
  white = new T.Color("#ffffff"),
  teal = new T.Color("#3cf7c8"),
  violet = new T.Color("#c79cff");
const now = () => performance.now() / 1000;
/** Each station's spiral turns 1.25 times; t = 0 at its top, 1 at its bottom. */
const TURNS = 1.25,
  START = Math.PI * 0.75,
  /** The point of each spiral nearest the camera (sin(angle) = 1). */
  FRONT = (Math.PI * 2.5 - START) / (TURNS * Math.PI * 2);

export function continuation(f: Finishes) {
  const root = new T.Group(),
    glowMap = glowTexture(),
    line = conduit(f, glowMap),
    fg = forge(f, glowMap),
    or = oracle(f, glowMap),
    sg = signalLoop(f, glowMap),
    stations = [fg.root, or.root, sg.root];
  root.add(line.root, ...stations);
  // A terminal collar where the conduit enters the signal loop's pedestal.
  const terminal = mesh(
    new T.TorusGeometry(0.16, 0.05, 10, 32),
    f.glow("#7ec4ff", 2.4),
    root,
  );
  // The stations glow through emissive materials: adding point lights here would make
  // every material in the shared scene shade them, all the way from the hero.
  [fg.light, or.light, sg.light].forEach((light) => light.removeFromParent());

  // Cards that ride the spirals: four submission steps and every FAQ question.
  const kit = cardKit(f);
  const steps = [0, 1, 2, 3].map((i) =>
    kit.make(stepTexture(i), 2.6 + i * 0.35, "#101f1e"),
  );
  const questions = faqs.map((_, i) =>
    kit.make(faqTexture(i), 4.4 + i * 0.4, "#171320"),
  );
  root.add(...steps.map((c) => c.root), ...questions.map((c) => c.root));
  // Contact tags circulating the signal loop.
  const chip = chipKit();
  const chips = chipLines.map((_, i) => chip(chipTexture(i)));
  chips.forEach((c) => sg.loop.add(c.mesh));

  const state = {
    completion: 0,
    completionV: 0,
    launch: 0,
    step: 0,
    stepV: 0,
    loopX: 0,
    loopY: 0,
    trackColor: new T.Color("#8ff3ff"),
  };
  // Arc-length parameter of each stop on the conduit and the matching camera framing.
  const anchors = [0, 0, 0, 0],
    framing = Array.from({ length: 4 }, () => ({
      position: new T.Vector3(),
      aim: new T.Vector3(),
    })),
    spirals = [0, 1, 2].map(() => ({
      x: 0,
      z: 0,
      top: 0,
      bottom: 0,
      radius: 1,
      scale: 1,
    }));
  const spiralAt = (i: number, t: number, out: T.Vector3) => {
    const sp = spirals[i],
      a = START + t * TURNS * Math.PI * 2;
    return out.set(
      sp.x + Math.cos(a) * sp.radius,
      mix(sp.top, sp.bottom, t),
      sp.z + Math.sin(a) * sp.radius,
    );
  };

  /**
   * The conduit leaves Registration's outgoing socket and keeps falling: it spirals
   * down around each station (like the About helix around the chandelier), leaves
   * through the pedestal and drops to the next one. The camera descends with it.
   */
  const layout = (o: {
    /** World point where the conduit leaves Registration. */
    start: T.Vector3;
    /** Column the stations stand on, the reference height and their scale. */
    x: number;
    y: number;
    z: number;
    scale: number;
    /** The prize shot's camera relation, reused at every station. */
    relation: {
      toStation: number;
      aimHeight: number;
      eyeHeight: number;
      distance: number;
    };
    portrait: boolean;
    phone: boolean;
  }) => {
    const { portrait } = o,
      p = o.scale,
      s = p * 1.08,
      px = o.x,
      z0 = o.z,
      // Forge and signal loop share a column; the oracle swaps sides with its copy.
      shift = portrait ? 0 : 5.6,
      xs = [px, px - shift, px],
      ys = [1, 2, 3].map((i) => o.y - i * Math.max(17.5 * p, 14)),
      radii = [3.7, 4.6, 3.6];
    stations.forEach((station, i) => {
      station.position.set(xs[i], ys[i], z0);
      station.scale.setScalar(s);
      station.updateMatrixWorld(true);
      Object.assign(spirals[i], {
        x: xs[i],
        z: z0,
        top: ys[i] + 4.2 * s,
        bottom: ys[i] - 3.15 * s,
        radius: radii[i] * s,
        scale: s,
      });
    });
    const at = (x: number, y: number, z: number) => new T.Vector3(x, y, z0 + z),
      points = [
        o.start.clone(),
        o.start.clone().add(new T.Vector3(0.9 * s, -0.25 * s, 0.35 * s)),
        o.start.clone().add(new T.Vector3(1.4 * s, -1.6 * s, 0.6 * s)),
      ];
    const stopPoints: number[] = [];
    // A falling S-bend between stops, then a downward spiral around the station.
    const descend = (fromX: number, fromY: number, i: number) => {
      const x = xs[i],
        r = radii[i],
        top = ys[i] + 5.4 * s,
        drop = fromY - top;
      points.push(
        at(mix(fromX, x, 0.15) - 1.6 * s, fromY - drop * 0.3, 1.1 * s),
        at(mix(fromX, x, 0.6) + 1.4 * s, fromY - drop * 0.62, 0.4 * s),
        at(x - r * s * 0.55, top + 0.6 * s, 1.4 * s),
      );
      const count = 14;
      for (let k = 0; k <= count; k++) {
        if (k === Math.round(count * 0.45)) stopPoints.push(points.length);
        points.push(spiralAt(i, k / count, new T.Vector3()));
      }
    };
    let fromX = points[2].x,
      fromY = points[2].y;
    xs.forEach((x, i) => {
      descend(fromX, fromY, i);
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
    const samples = 3000,
      table = Array.from({ length: samples + 1 }, (_, k) =>
        line.curve.getPointAt(k / samples),
      );
    stopPoints.forEach((index, i) => {
      let best = 0,
        distance = Infinity;
      table.forEach((point, k) => {
        const d = point.distanceToSquared(points[index]);
        if (d < distance) {
          distance = d;
          best = k / samples;
        }
      });
      anchors[i + 1] = best;
    });
    anchors[0] = 0;
    // Each station is framed at the prize shot's relation; the ride starts from
    // Registration's live shot (see cameraAt).
    const r = o.relation;
    xs.forEach((x, i) => {
      const offset = i === 1 ? -r.toStation : r.toStation,
        // Phones keep the sculpture in the upper half, above the copy.
        lift = o.phone ? 3.8 : portrait ? 2.6 : 0;
      framing[i + 1].aim.set(x + offset, ys[i] + r.aimHeight - lift, z0);
      framing[i + 1].position.set(
        x + offset,
        ys[i] + r.eyeHeight - lift,
        z0 + r.distance,
      );
    });
  };

  const cameraAt = (
    travel: number,
    dwell: [number, number, number],
    finale: number,
    reduced: boolean,
    position: T.Vector3,
    aim: T.Vector3,
  ) => {
    // The first leg starts from Registration's own shot, which the caller has just
    // placed in position and aim, so the ride never jumps however that shot is framed.
    if (travel < 1) {
      framing[0].position.copy(position);
      framing[0].aim.copy(aim);
    }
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
    // While stopped, scroll orbits the camera around the station's aim point.
    const near = [1, 2, 3].map((k) =>
        Math.max(0, 1 - Math.abs(travel - k) * 2.5),
      ),
      yaw = reduced
        ? 0
        : near[0] * (dwell[0] - 0.5) * 0.5 +
          near[1] * (dwell[1] - 0.5) * 0.36 +
          near[2] * (dwell[2] - 0.5) * 0.4;
    tmpB.copy(position).sub(aim).applyAxisAngle(up, yaw);
    position.copy(aim).add(tmpB);
    // The closing pull-back: up and away until the conduit above is in view.
    position.z += finale * 17;
    position.y += finale * 7.5;
    aim.y += finale * 6.5;
  };

  /** Places a riding card on a spiral, turned outward and toward the viewer by focus. */
  const ride = (
    card: RideCard,
    station: number,
    t: number,
    size: number,
    camera: T.Camera,
    visible: number,
  ) => {
    const sp = spirals[station],
      a = START + t * TURNS * Math.PI * 2;
    spiralAt(station, t, card.root.position);
    tmpC.set(Math.cos(a), 0, Math.sin(a));
    card.root.position.addScaledVector(
      tmpC,
      (0.25 + card.focus * 1.25) * sp.scale,
    );
    // The card in focus rises clear of the HUD, level with the station's heart.
    card.root.position.y += card.focus * 1.7 * sp.scale;
    euler.set(0, Math.atan2(tmpC.x, tmpC.z), 0);
    outward.setFromEuler(euler);
    card.root.lookAt(camera.position);
    facing.copy(card.root.quaternion);
    card.root.quaternion.copy(outward).slerp(facing, 0.3 + card.focus * 0.7);
    card.root.scale.setScalar(
      size * sp.scale * mix(1, 1.42, card.focus) * visible,
    );
    card.root.visible = visible > 0.01;
  };
  const springFocus = (
    card: RideCard,
    target: number,
    dt: number,
    reduced: boolean,
  ) => {
    if (reduced) {
      card.focus = target;
      card.focusV = 0;
      return;
    }
    const next = spring(card.focus, card.focusV, target, dt, 9);
    card.focus = next.position;
    card.focusV = next.velocity;
  };

  const update = (frame: ContinuationFrame) => {
    const {
        time: t,
        dt,
        animate,
        reduced,
        camera,
        work: m,
        dwell,
        finale,
      } = frame,
      travel = clamp(frame.travel, 0, 3);
    let busy = false;
    // The conduit is drawn just ahead of the camera, as along the journey above.
    const ahead = clamp(travel + 0.65, 0, 3),
      k = Math.min(2, Math.floor(ahead)),
      reveal = reduced
        ? 1
        : Math.max(0.012, mix(anchors[k], anchors[k + 1], ahead - k));
    line.setReveal(travel >= 2.999 ? 1 : reveal);
    const sinceSurge = now() - m.pulse,
      surge = sinceSurge >= 0 ? Math.exp(-sinceSurge * 1.6) : 0;
    const signal = line.signal.uniforms;
    signal.time.value = t;
    signal.surge.value = surge;
    // The finale sends a signal back up the whole conduit toward Registration.
    signal.ret.value = 1 - finale;
    signal.retPower.value =
      smooth(0, 0.08, finale) * (1 - smooth(0.92, 1, finale));
    line.dustMat.uniforms.time.value = t;
    line.dustMat.uniforms.opacity.value = smooth(0, 0.3, travel);
    line.headHalo.material.color
      .set("#a8ffe0")
      .lerp(accent, smooth(0.2, 1.2, travel));
    line.headHalo.scale.setScalar(1.4 + Math.sin(t * 6) * 0.15);
    // Only the stations near the camera render, until the finale shows them all.
    // Nothing renders before the ride starts: the stations are far off-screen.
    stations.forEach((station, i) => {
      station.visible =
        travel > 0.001 && (Math.abs(travel - (i + 1)) < 1.15 || finale > 0.01);
    });

    // ---------------- Forge: boots on arrival, turns with scroll, rides the steps.
    const boot = reduced ? 1 : smooth(0.45, 1, travel);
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
    const stepTarget = m.transmit === "sent" ? 3.6 : m.step;
    if (reduced) state.step = stepTarget;
    else {
      const next = spring(state.step, state.stepV, stepTarget, dt, 7);
      state.step = next.position;
      state.stepV = next.velocity;
    }
    if (fg.root.visible) {
      fg.root.rotation.y = (dwell[0] - 0.5) * 1.1;
      fg.coreMat.color.copy(state.trackColor).multiplyScalar(0.6 + c * 0.9);
      fg.coreHalo.material.color.copy(state.trackColor);
      fg.coreHalo.material.opacity = (0.25 + c * 0.75) * boot;
      fg.coreHalo.scale.setScalar(1.6 + c * 1.6 + flash * 3);
      // Before arrival the capsule hangs high and the cage is folded open.
      fg.capsule.position.y =
        0.1 + rise * 6.1 + (1 - boot) * 3.4 + Math.sin(t * 1.1) * 0.04;
      fg.capsule.scale.setScalar(
        (1 - smooth(0.7, 0.85, L) * 0.65 * (1 - back)) * mix(0.7, 1, boot),
      );
      fg.capsule.rotation.y = t * 0.15 + rise * 4 + (1 - boot) * 2;
      fg.glass.uniforms.time.value = t;
      fg.glass.uniforms.power.value = (0.9 + c * 0.6) * mix(0.3, 1, boot);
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
          angle = shard.orbit + t * shard.speed,
          spread = mix(1.8, 1, boot);
        tmpA
          .set(
            Math.cos(angle) * shard.radius * spread,
            shard.height + Math.sin(t * 0.7 + i) * 0.15,
            Math.sin(angle) * shard.radius * spread,
          )
          .applyMatrix4(fg.root.matrixWorld)
          .applyMatrix4(inverse);
        tmpB.copy(shard.target).multiplyScalar(1 + (1 - a) * 0.02);
        tmpA.lerp(tmpB, a * a * (3 - 2 * a));
        quat.setFromAxisAngle(shard.spin, (1 - a) * (t * 1.4 + i));
        scaleV.setScalar((0.65 + a * 0.55) * mix(0.2, 1, boot));
        if (a > 0.98) quat.setFromUnitVectors(up, tmpB.normalize());
        matrix.compose(tmpA, quat, scaleV);
        fg.shards.setMatrixAt(i, matrix);
      });
      fg.shards.instanceMatrix.needsUpdate = true;
      fg.gyros.forEach((g, i) => {
        const speed = (0.12 + c * 0.55 + open * 4) * (i % 2 ? -1 : 1);
        g.rotation.z += animate ? dt * speed : 0;
        g.position.y =
          0.1 + rise * (2 + i * 0.6) + (1 - boot) * (2.5 + i * 1.4);
        g.scale.setScalar((1 + open * 0.12 * (i + 1)) * mix(0.35, 1, boot));
      });
      fg.arms.forEach((arm) => (arm.rotation.z = -(open + (1 - boot)) * 0.75));
      fg.tickRing.rotation.y = -t * 0.08 - dwell[0] * 1.6;
      fg.beamMesh.visible = (L > 0.15 && L < 0.98) || (back > 0 && back < 1);
      fg.beam.uniforms.time.value = t;
      fg.beam.uniforms.power.value =
        smooth(0.15, 0.3, L) * (1 - smooth(0.82, 0.98, L)) * 1.2 +
        Math.sin(back * Math.PI) * 0.7;
      fg.vortex.uniforms.time.value = t;
      fg.vortex.uniforms.power.value =
        (0.18 + smooth(0.1, 0.5, L) * 0.9 + (m.transmit === "sent" ? 0.2 : 0)) *
        boot;
      fg.portal.rotation.y = t * 0.2;
      fg.portalHalo.material.opacity =
        (0.2 + flash * 0.8 + (m.transmit === "sent" ? 0.35 : 0)) * boot;
      const burst = smooth(0.7, 1, L);
      fg.burst.scale.setScalar(1.4 + burst * 6);
      (fg.burst.material as T.MeshBasicMaterial).opacity =
        L > 0.7 && L < 1 ? (1 - burst) * 0.9 : 0;
    }
    // Step plates ride the forge's spiral; the form's current step comes to the front.
    steps.forEach((card, i) => {
      const done = m.transmit === "sent" || i < m.step,
        active = !done && i === m.step;
      springFocus(card, active ? 1 : 0, dt, reduced);
      const position =
          FRONT + (i - state.step) * 0.19 + (dwell[0] - 0.5) * 0.08,
        fade =
          smooth(FRONT - 0.26, FRONT - 0.12, position) *
          (1 - smooth(0.93, 1, position)) *
          boot *
          (fg.root.visible ? 1 : 0);
      ride(card, 0, position, 0.38, camera, fade);
      card.nebula.uniforms.time.value = t;
      card.nebula.uniforms.power.value = active ? 1 : done ? 0.75 : 0.45;
      card.rim.color.copy(active ? white : teal);
      card.rim.opacity = active
        ? 0.55 + Math.sin(t * 3) * 0.12
        : done
          ? 0.4 + flash
          : 0;
      busy ||= Math.abs(card.focusV) > 1e-3;
    });
    busy ||= Math.abs(state.stepV) > 1e-3 || Math.abs(state.completionV) > 1e-3;

    // ---------------- Oracle: questions ride the wire; each scroll brings the next round.
    const count = faqs.length,
      phase = clamp(frame.faqPhase, 0, count - 1),
      active = Math.round(phase),
      oracleBoot = reduced ? 1 : smooth(1.45, 2, travel);
    if (or.root.visible) {
      or.plasma.uniforms.time.value = t;
      or.plasma.uniforms.pulse.value =
        surge + Math.max(0, 1 - Math.abs(phase - active) * 4) * 0.4;
      or.core.rotation.set(t * 0.21 + phase * 0.6, t * 0.33 + phase * 0.9, 0);
      or.coreShell.rotation.set(-t * 0.12 - phase * 0.3, -t * 0.18, 0);
      (or.coreShell.material as T.ShaderMaterial).uniforms.time.value = t;
      // The armillary turns a step for every question, like the helix per fact.
      or.sphere.rotation.y = phase * 0.55;
      or.sphere.scale.setScalar(mix(0.4, 1, oracleBoot));
      or.rings.forEach((r, i) => {
        r.rotation.x += animate ? dt * (0.08 + i * 0.05) : 0;
        r.rotation.y += animate ? dt * (0.05 - i * 0.03) : 0;
      });
      or.glyphs.forEach((g) => {
        const a = g.angle + t * g.speed + phase * 0.25;
        g.sprite.position.set(
          Math.cos(a) * g.radius,
          g.y + Math.sin(t * 0.5 + g.angle * 3) * 0.3,
          Math.sin(a) * g.radius - 1,
        );
      });
    }
    questions.forEach((card, i) => {
      springFocus(
        card,
        Math.max(0, 1 - Math.abs(phase - i) * 1.4),
        dt,
        reduced,
      );
      const position = FRONT + (i - phase) * 0.15,
        fade =
          // Answered questions slip away up the wire instead of turning their backs.
          smooth(FRONT - 0.21, FRONT - 0.1, position) *
          (1 - smooth(0.9, 1, position)) *
          oracleBoot *
          (or.root.visible ? 1 : 0);
      ride(card, 1, position, 0.44, camera, fade);
      card.nebula.uniforms.time.value = t;
      card.nebula.uniforms.power.value = 0.45 + card.focus * 0.55;
      card.rim.color.copy(violet).lerp(white, card.focus * 0.5);
      card.rim.opacity = card.focus * 0.6;
      busy ||= Math.abs(card.focusV) > 1e-3;
    });
    // A beam from the core to the question at the front.
    if (or.root.visible) {
      const target = questions[active].root;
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
      or.beam.visible = oracleBoot > 0.5;
    }

    // ---------------- Signal loop: the conduit plugs in, the loop wakes, tags circulate.
    const signalBoot = reduced ? 1 : smooth(2.5, 3, travel);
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
        Math.sin(t * 0.22) * 0.38 + state.loopY + (dwell[2] - 0.5) * 0.9,
        Math.sin(t * 0.17) * 0.04,
      );
      sg.loop.scale.setScalar(mix(0.3, 1, signalBoot));
      const wake = signalBoot * (1 + finale * 0.45);
      sg.signalMat.uniforms.time.value = t;
      sg.signalMat.uniforms.surge.value = surge + finale;
      sg.waves.uniforms.time.value = t;
      sg.waves.uniforms.surge.value = surge + finale * 0.8;
      sg.wavePlane.scale.setScalar(Math.max(0.01, wake));
      sg.wavePlane.lookAt(camera.position);
      sg.hubHalo.scale.setScalar(
        (2.2 + Math.sin(t * 2.4) * 0.25 + surge * 2.5) * signalBoot,
      );
      sg.satellites.forEach((sat, i) => {
        sg.lemniscate.getPoint(
          (((t * 0.06 + i / 3 + dwell[2] * 0.5) % 1) + 1) % 1,
          sat.position,
        );
      });
      // Organiser tags travel the figure-eight as you scroll.
      chips.forEach((tag, i) => {
        sg.lemniscate.getPoint(
          (((i / chips.length + 0.1 + dwell[2] * 0.45 + t * 0.008) % 1) + 1) %
            1,
          tag.mesh.position,
        );
        tag.mesh.position.z += 0.9;
        tag.mesh.position.y += 0.5;
        tag.mesh.lookAt(camera.position);
        tag.mesh.scale.setScalar(1.05 * signalBoot);
        tag.material.opacity = smooth(0.4, 1, signalBoot);
      });
    }
    terminal.visible = travel > 2;
    return (
      busy ||
      Math.abs(state.loopX - frame.pointerY * 0.3) > 1e-3 ||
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
