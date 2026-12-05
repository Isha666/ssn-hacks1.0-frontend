import { useEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { materials, disposeTree } from "./builders";
import {
  accents,
  backdrop,
  forge,
  glowTexture,
  motes,
  oracle,
  signalLoop,
  STATIONS,
  workshopCable,
  shaftDecks,
} from "./WorkshopParts";
import { clamp, mix, smooth, spring } from "../motion/choreography";
import { TRANSMIT_SECONDS } from "../motion/workshop";
import type { WorkshopModel } from "../motion/workshop";
import { faqs, tracks } from "../content/sections";

interface Props {
  model: MutableRefObject<WorkshopModel>;
  onReady: () => void;
}

const SIDE = [1, -1, 1];
const tmpA = new T.Vector3(),
  tmpB = new T.Vector3(),
  tmpC = new T.Color(),
  tmpD = new T.Color(),
  up = new T.Vector3(0, 1, 0),
  matrix = new T.Matrix4(),
  inverse = new T.Matrix4(),
  quat = new T.Quaternion(),
  scaleV = new T.Vector3();

const trackColors = [
  ...tracks.map((x) => new T.Color(x.color)),
  new T.Color("#8ff3ff"),
];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const now = () => performance.now() / 1000;

function Scene({ model, onReady }: Props) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const state = useRef({
    time: 0,
    station: model.current.station,
    stationV: 0,
    completion: 0,
    completionV: 0,
    launch: 0,
    orbit: Math.PI / 2,
    orbitV: 0,
    loopX: 0,
    loopY: 0,
    ready: false,
    frames: 0,
    trackColor: new T.Color("#8ff3ff"),
  });
  const parts = useMemo(() => {
    const f = materials(),
      glow = glowTexture(),
      root = new T.Group(),
      sky = backdrop(),
      floor = shaftDecks(f),
      cable = workshopCable(f),
      forgePart = forge(f, glow),
      oraclePart = oracle(f, glow, faqs.length),
      signal = signalLoop(f, glow),
      dust = motes(gl.domElement.clientWidth < 650 ? 1400 : 2800);
    root.add(
      sky.root,
      floor.root,
      cable.root,
      forgePart.root,
      oraclePart.root,
      signal.root,
      dust.root,
    );
    root.traverse((o) => (o.raycast = () => {}));
    // A small light studio baked into an environment map gives the chrome its sheen.
    const studio = new T.Scene();
    studio.background = new T.Color("#111322");
    for (const [x, y, z, w, h, color, power] of [
      [-5, 2, 4, 2.5, 12, "#eaf6ff", 12],
      [5, 1, 1, 1.4, 11, "#d9ccff", 16],
      [0, 7, 0, 8, 3, "#ffffff", 10],
      [-3, 0, -5, 2, 10, "#8ffff0", 7],
      [4, -2, -3, 4, 6, "#a8c8ff", 5],
      [0, -4, 4, 8, 1, "#3a5cff", 3],
      [0, 2, 7, 1, 9, "#ffffff", 6],
    ] as const) {
      const panel = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          color: new T.Color(color).multiplyScalar(power * 0.12),
          side: T.DoubleSide,
        }),
      );
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      studio.add(panel);
    }
    const pmrem = new T.PMREMGenerator(gl),
      env = pmrem.fromScene(studio, 0.12, 0.1, 60);
    pmrem.dispose();
    disposeTree(studio);
    return {
      root,
      sky,
      floor,
      cable,
      forge: forgePart,
      oracle: oraclePart,
      signal,
      dust,
      env,
      glow,
    };
  }, [gl]);

  useEffect(() => {
    scene.environment = parts.env.texture;
    // Compile up front so the first scroll into view does not hitch.
    gl.compile(scene, camera);
    const wake = () => invalidate();
    window.addEventListener("workshop-invalidate", wake);
    return () => {
      window.removeEventListener("workshop-invalidate", wake);
      scene.environment = null;
      parts.env.dispose();
      parts.glow.dispose();
      disposeTree(parts.root);
    };
  }, [parts, scene, gl, camera, invalidate]);

  useFrame((_, delta) => {
    const m = model.current,
      s = state.current,
      dt = Math.min(delta, 1 / 20),
      animate = !m.paused && !m.reduced;
    if (animate) s.time += dt;
    const t = s.time;
    const settle = m.reduced ? 1 : dt;

    // Station travel follows scroll with a soft spring (instant for reduced motion).
    if (m.reduced) s.station = m.station;
    else {
      const next = spring(s.station, s.stationV, m.station, settle, 6.5);
      s.station = next.position;
      s.stationV = next.velocity;
    }
    const st = clamp(s.station, 0, 2),
      i0 = Math.min(1, Math.floor(st)),
      frac = st - i0;
    const aspect = size.width / Math.max(1, size.height),
      wide = aspect > 1.05,
      offset = wide ? 3.4 * Math.min(1.35, aspect / 1.6) : 0;
    // The camera keeps descending the shaft, continuing the journey above.
    const ease = frac * frac * (3 - 2 * frac),
      fx = mix(-SIDE[i0] * offset, -SIDE[i0 + 1] * offset, ease),
      fy = mix(STATIONS[i0], STATIONS[i0 + 1], frac),
      arc = Math.sin(frac * Math.PI),
      drop = (1 - smooth(0, 1, m.enter)) * 11;
    const cam = camera as T.PerspectiveCamera;
    const distance = wide ? 13.2 : 17.5;
    const sway = animate ? 1 : 0;
    // Scroll swings the camera around each sculpture while the framing offset holds,
    // so the stage keeps moving under the copy instead of sitting still.
    const yaw =
        0.34 * Math.sin(m.progress * Math.PI * 4.5) +
        arc * 0.5 +
        m.pointerX * 0.12 * sway,
      radius = distance + arc * 3.2,
      cy = Math.cos(yaw),
      sy = Math.sin(yaw);
    cam.position.set(
      sy * radius + fx * cy,
      fy +
        (wide ? 0.9 : 2.2) +
        drop -
        m.pointerY * 0.5 * sway +
        Math.sin(m.progress * Math.PI * 3) * 0.6,
      cy * radius - fx * sy,
    );
    cam.lookAt(fx * cy, fy + (wide ? 0.25 : -1.6) + drop * 0.55, -fx * sy);
    if (cam.fov !== (wide ? 38 : 44)) {
      cam.fov = wide ? 38 : 44;
      cam.updateProjectionMatrix();
    }

    // Palette follows the stations.
    tmpC.copy(accents[i0].a).lerp(accents[i0 + 1].a, ease);
    tmpD.copy(accents[i0].b).lerp(accents[i0 + 1].b, ease);
    const sky = parts.sky.material.uniforms;
    sky.time.value = t;
    sky.aspect.value = aspect;
    sky.colorA.value.copy(tmpC);
    sky.colorB.value.copy(tmpD);
    const dust = parts.dust.material.uniforms;
    dust.time.value = t;
    dust.pixel.value = gl.getPixelRatio();
    dust.colorA.value.copy(tmpC);
    dust.colorB.value.copy(tmpD);
    parts.floor.pools.forEach((pool, i) => {
      pool.uniforms.time.value = t;
      pool.uniforms.power.value =
        0.45 + 0.75 * Math.max(0, 1 - Math.abs(st - i));
    });
    const sinceSurge = now() - m.pulse;
    const surge = sinceSurge >= 0 ? Math.exp(-sinceSurge * 1.6) : 0;
    const cable = parts.cable.material.uniforms;
    cable.time.value = t;
    cable.reveal.value = m.reduced
      ? 1
      : clamp(0.06 + smooth(0, 1, m.enter) * 0.2 + (st / 2) * 0.76);
    cable.surge.value = surge;
    sky.flash.value = surge;

    // ---------------- Forge
    const fg = parts.forge;
    if (m.reduced) s.completion = m.completion;
    else {
      const c = spring(s.completion, s.completionV, m.completion, dt, 5);
      s.completion = c.position;
      s.completionV = c.velocity;
    }
    const c = clamp(s.completion);
    let launchTarget = 0;
    if (m.transmit !== "idle") {
      launchTarget = m.reduced
        ? 1
        : clamp((now() - m.transmitStart) / TRANSMIT_SECONDS);
    }
    s.launch = m.reduced
      ? launchTarget
      : launchTarget > s.launch
        ? launchTarget
        : Math.max(launchTarget, s.launch - dt * 0.8);
    // After the launch the sealed capsule descends back onto the pedestal.
    const back =
      m.transmit === "sent"
        ? m.reduced
          ? 1
          : smooth(0, 1, (now() - m.transmitStart - TRANSMIT_SECONDS) / 1.8)
        : 0;
    const L = s.launch,
      rise = smooth(0.22, 0.72, L) * (1 - back),
      flash = smooth(0.68, 0.76, L) * (1 - smooth(0.8, 1, L)),
      open = smooth(0.05, 0.25, L) * (1 - back);
    const track = tracks.find((x) => x.id === m.track);
    s.trackColor.lerp(
      trackColors[track ? tracks.indexOf(track) : 5],
      m.reduced ? 1 : Math.min(1, dt * 3),
    );
    fg.coreMat.color.copy(s.trackColor).multiplyScalar(0.6 + c * 0.9);
    fg.coreHalo.material.color.copy(s.trackColor);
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
    fg.liquid.uniforms.color.value.copy(s.trackColor).lerp(tmpC, 0.4);
    fg.artifact.rotation.y = t * 0.4 + L * 8;
    fg.artifact.rotation.x = Math.sin(t * 0.3) * 0.2;
    fg.lattice.material.opacity = smooth(0.75, 1, c) * 0.75;
    fg.core.scale.setScalar(0.6 + c * 0.6);
    // Shards orbit loose, then dock onto the crystal as each requirement is met.
    fg.artifact.updateWorldMatrix(true, false);
    inverse.copy(fg.artifact.matrixWorld).invert();
    fg.shardData.forEach((shard, i) => {
      const a = smooth(shard.threshold, shard.threshold + 0.1, c);
      const angle = shard.orbit + t * shard.speed;
      // Loose position in forge space, converted into the rotating artifact space.
      tmpA
        .set(
          Math.cos(angle) * shard.radius,
          STATIONS[0] + shard.height + Math.sin(t * 0.7 + i) * 0.15,
          Math.sin(angle) * shard.radius,
        )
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
    fg.arms.forEach((arm) => {
      arm.rotation.z = -open * 0.75;
    });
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
    fg.light.intensity = 6 + c * 8 + flash * 20;
    fg.light.color.copy(s.trackColor);

    // ---------------- Oracle
    const or = parts.oracle;
    const count = or.tokens.length;
    const phase = clamp(m.faqPhase, 0, count - 1),
      active = Math.round(phase);
    // Scroll turns the orbit continuously; each question faces the viewer at its stop.
    // Aim the active token at the camera's bearing, offset slightly toward the copy.
    const bearing = Math.atan2(cam.position.z, cam.position.x) - 0.35;
    const goal = bearing - (phase / count) * Math.PI * 2;
    const turn = wrap(goal - s.orbit);
    if (m.reduced) s.orbit += turn;
    else {
      const o = spring(s.orbit, s.orbitV, s.orbit + turn, dt, 4.2);
      s.orbit = o.position;
      s.orbitV = o.velocity;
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
        m.reduced ? 1 : Math.min(1, dt * 6),
      );
      token.dim = mix(token.dim, 1, m.reduced ? 1 : Math.min(1, dt * 5));
      const angle = token.base + s.orbit,
        radius = 3.2 + (isActive ? 0.75 : 0);
      token.root.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle * 2 + t * 0.6) * 0.22 + (isActive ? 0.25 : 0),
        Math.sin(angle) * radius,
      );
      token.root.scale.setScalar(token.scale);
      token.root.lookAt(cam.position);
      token.body.opacity = 0.35 + token.dim * 0.65;
      token.face.opacity = token.dim;
      token.edge.visible = isActive;
    });
    // Light beam from the core to the active question.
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
    or.light.intensity = 8 + surge * 14;

    // ---------------- Signal loop
    const sg = parts.signal;
    const tx = m.pointerX * 0.5,
      ty = m.pointerY * 0.3;
    s.loopX = mix(s.loopX, ty, m.reduced ? 1 : Math.min(1, dt * 2.5));
    s.loopY = mix(s.loopY, tx, m.reduced ? 1 : Math.min(1, dt * 2.5));
    sg.loop.rotation.set(
      s.loopX,
      Math.sin(t * 0.22) * 0.38 + s.loopY,
      Math.sin(t * 0.17) * 0.04,
    );
    sg.signalMat.uniforms.time.value = t;
    sg.signalMat.uniforms.surge.value = surge;
    sg.waves.uniforms.time.value = t;
    sg.waves.uniforms.surge.value = surge;
    sg.wavePlane.lookAt(cam.position);
    sg.hubHalo.scale.setScalar(2.2 + Math.sin(t * 2.4) * 0.25 + surge * 2.5);
    sg.satellites.forEach((sat, i) => {
      sg.lemniscate.getPoint((((t * 0.06 + i / 3) % 1) + 1) % 1, sat.position);
    });
    sg.light.intensity = 8 + surge * 16;

    // Skip far-away stations entirely.
    fg.root.visible = st < 1.6;
    or.root.visible = st > 0.2 && st < 2.6;
    sg.root.visible = st > 1.1;

    // Report ready once the shaders have rendered a few frames.
    if (!s.ready && ++s.frames > 3) {
      s.ready = true;
      onReady();
    }
    if (
      !animate &&
      (Math.abs(s.stationV) > 1e-3 ||
        Math.abs(s.completionV) > 1e-3 ||
        Math.abs(s.orbitV) > 1e-3)
    )
      invalidate();
    if (!animate && (m.transmit !== "idle" || surge > 0.01)) invalidate();
  });

  return <primitive object={parts.root} dispose={null} />;
}

export default function Workshop({
  model,
  onReady,
  running,
}: Props & { running: boolean }) {
  return (
    <Canvas
      frameloop={running ? "always" : "demand"}
      dpr={[0.85, typeof window !== "undefined" && innerWidth < 900 ? 1 : 1.25]}
      camera={{ fov: 38, near: 0.1, far: 120, position: [0, 1, 14] }}
      gl={{
        alpha: false,
        antialias: true,
        powerPreference: "high-performance",
      }}
      onCreated={({ gl }) => {
        gl.toneMapping = T.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.78;
        gl.setClearColor("#07070f");
      }}
    >
      <ambientLight intensity={0.35} color="#9aa0ff" />
      <directionalLight position={[6, 9, 7]} intensity={1.1} color="#e8e4ff" />
      <directionalLight
        position={[-8, 3, -4]}
        intensity={0.6}
        color="#7ff5ff"
      />
      <Scene model={model} onReady={onReady} />
    </Canvas>
  );
}
