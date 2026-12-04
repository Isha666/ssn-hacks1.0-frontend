import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import {
  chapter,
  cardPhase,
  emphasis,
  mix,
  smooth,
  spring,
} from "../motion/choreography";
import {
  createCard,
  createEngine,
  createThread,
  disposeTree,
  materials,
  mesh,
  random,
} from "./builders";
import type { MutableRefObject } from "react";

export interface MotionModel {
  progress: number;
  selected: number | null;
  pointerX: number;
  pointerY: number;
  paused: boolean;
  reduced: boolean;
  visible: boolean;
}
interface Props {
  model: MutableRefObject<MotionModel>;
  onReady: () => void;
  onFact: (index: number) => void;
}

function Scene({ model, onReady, onFact }: Props) {
  const { gl, scene, camera, invalidate, size } = useThree();
  const interactions = useRef({
    weights: new Float32Array(4),
    velocities: new Float32Array(4),
  });
  const clock = useRef(0),
    ready = useRef(false),
    offset = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const objects = useMemo(() => {
    const f = materials(),
      root = new T.Group(),
      engine = createEngine(f),
      thread = createThread(f),
      cards = Array.from({ length: 4 }, (_, i) => createCard(i, f));
    root.add(engine.root, thread.root, ...cards.map((c) => c.root));
    const heroCableMaterial = f.chrome.clone();
    heroCableMaterial.transparent = true;
    const heroCable = mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3([
          new T.Vector3(2.6, -3.5, 0.2),
          new T.Vector3(3.3, -3.8, 0.3),
          new T.Vector3(5, -3.9, 0.1),
          new T.Vector3(9, -4.1, 0),
        ]),
        64,
        0.043,
        7,
        false,
      ),
      heroCableMaterial,
      root,
    );
    const rand = random(),
      starsGeometry = new T.BufferGeometry(),
      starPositions = new Float32Array(350 * 3);
    for (let i = 0; i < 350; i++)
      starPositions.set(
        [(rand() - 0.5) * 45, (rand() - 0.5) * 26, -8 - rand() * 12],
        i * 3,
      );
    starsGeometry.setAttribute(
      "position",
      new T.BufferAttribute(starPositions, 3),
    );
    root.add(
      new T.Points(
        starsGeometry,
        new T.PointsMaterial({
          color: "#c3b3ec",
          size: 0.014,
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
        }),
      ),
    );
    const floorMaterial = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader:
        "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 vUv;uniform float time;void main(){vec2 p=(vUv-.5)*2.;float g=exp(-length(p*vec2(1.,4.))*4.);vec3 c=mix(vec3(.4,.12,.8),vec3(.1,.65,.65),vUv.x);gl_FragColor=vec4(c,g*.22);}",
    });
    mesh(
      new T.PlaneGeometry(30, 8),
      floorMaterial,
      root,
      0,
      -4.1,
      -1,
    ).rotation.x = -Math.PI / 2;
    // Shared environment generated locally: broad studio reflections, no HDR download.
    const studio = new T.Scene();
    studio.background = new T.Color("#292032");
    for (const [x, y, z, w, h, power, color] of [
      [-5, 2, 4, 3, 10, 4, "#f5eaff"],
      [5, 1, 0, 2, 12, 5, "#ddd1ff"],
      [0, 7, 1, 8, 3, 5, "#ffffff"],
      [-4, 0, -5, 2, 10, 3, "#a680ff"],
      [4, -2, -3, 4, 6, 2, "#a1f4ec"],
      [0, -4, 4, 8, 1, 2, "#784bdd"],
    ] as const) {
      const panel = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          color: new T.Color(color).multiplyScalar(power),
          side: T.DoubleSide,
        }),
      );
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      studio.add(panel);
    }
    const generator = new T.PMREMGenerator(gl),
      env = generator.fromScene(studio, 0.025, 0.1, 60);
    generator.dispose();
    disposeTree(studio);
    return {
      root,
      engine,
      thread,
      cards,
      env,
      heroCable,
      heroCableMaterial,
      dummy: new T.Object3D(),
    };
  }, [gl]);
  useEffect(() => {
    scene.environment = objects.env.texture;
    return () => {
      scene.environment = null;
      objects.env.dispose();
      disposeTree(objects.root);
    };
  }, [objects, scene]);
  useEffect(() => {
    invalidate();
  }, [size, invalidate]);
  useEffect(() => {
    const wake = () => invalidate();
    window.addEventListener("scene-invalidate", wake);
    return () => window.removeEventListener("scene-invalidate", wake);
  }, [invalidate]);
  useFrame((state, rawDt) => {
    const m = model.current,
      dt = Math.min(rawDt, 0.04),
      p = m.progress,
      s = chapter(p);
    if (!m.paused && !m.reduced && m.visible) clock.current += dt;
    const t = clock.current,
      portrait = size.width / size.height < 1,
      phone = size.width < 600;
    const { engine, thread, cards } = objects;
    const springX = spring(
        offset.current.x,
        offset.current.vx,
        m.pointerX * 0.12,
        dt,
      ),
      springY = spring(
        offset.current.y,
        offset.current.vy,
        m.pointerY * 0.06,
        dt,
      );
    offset.current = {
      x: springX.position,
      y: springY.position,
      vx: springX.velocity,
      vy: springY.velocity,
    };
    camera.position.set(0, portrait ? 0.15 : 0.3, portrait ? 15.5 : 14.7);
    camera.lookAt(0, portrait ? 0 : 0.1, 0);
    const heroScale = phone ? 0.55 : portrait ? 0.83 : 1;
    const aboutScale = phone ? 0.24 : portrait ? 0.5 : 0.56;
    engine.root.scale.setScalar(mix(heroScale, aboutScale, s.opening));
    engine.root.position.set(
      mix(
        phone ? 0.6 : portrait ? 1.6 : 2.2,
        phone ? 1.8 : portrait ? 1.6 : 1.4,
        s.opening,
      ),
      mix(
        phone ? -2.55 : portrait ? -1.1 : 0,
        phone ? 0 : portrait ? 1.5 : 2,
        s.opening,
      ),
      mix(0, -1, s.opening),
    );
    engine.root.rotation.set(
      0.035,
      mix(-0.2, 0.25, s.opening) + offset.current.x,
      0.02 + offset.current.y * 0.12,
    );
    engine.spiral.rotation.y = m.reduced ? 0 : t * 0.025;
    engine.spiral.scale.setScalar(1 - smooth(0.15, 0.44, p) * 0.2);
    engine.spiral.visible = p < 0.6;
    engine.spiral.children.forEach((o) => {
      if (o instanceof T.Mesh) {
        o.material.transparent = true;
        o.material.opacity = 1 - smooth(0.24, 0.58, p);
      }
    });
    engine.ribs.forEach((rib, i) => {
      const a = (i * Math.PI) / 3;
      rib.rotation.set(
        Math.sin(a) * s.opening * 0.47,
        0,
        -Math.cos(a) * s.opening * 0.47,
      );
    });
    engine.glassParts.forEach((glass, i) => {
      const a = ((i + 0.5) * Math.PI) / 3;
      glass.position.set(
        Math.cos(a) * s.opening * 0.65,
        -0.145 + s.opening * Math.sin(a) * 0.2,
        Math.sin(a) * s.opening * 0.65,
      );
      glass.rotation.y = s.opening * 0.11;
      const mat = glass.material as T.MeshPhysicalMaterial;
      mat.opacity = 0.1 * (1 - s.opening * 0.85);
    });
    engine.city.root.rotation.y = m.reduced ? 0 : t * 0.045;
    engine.city.water.uniforms.time.value = t;
    engine.city.cars.children.forEach((car, i) => {
      const a = t * 0.18 + i * 1.256;
      car.position.set(
        Math.cos(a) * (1 + i * 0.025),
        -0.1 + Math.sin(a * 2) * 0.3,
        Math.sin(a),
      );
      car.rotation.y = -a;
    });
    const threadReveal = smooth(0.12, 0.31, p);
    thread.cableMaterial.opacity = threadReveal;
    thread.signal.uniforms.opacity.value = threadReveal;
    thread.dustMat.uniforms.opacity.value = threadReveal;
    objects.heroCableMaterial.opacity = 1 - threadReveal;
    objects.heroCable.visible = threadReveal < 1;
    const scatter = smooth(0.15, 0.4, p);
    engine.fragments.visible = p > 0.15 && p < 0.5;
    engine.fragmentSeeds.forEach((v, i) => {
      objects.dummy.position.copy(v).multiplyScalar(1 + scatter * 0.6);
      objects.dummy.position.y += scatter * Math.sin(i) * 0.5;
      objects.dummy.scale.setScalar(
        Math.sin(scatter * Math.PI) * (0.45 + (i % 4) * 0.2),
      );
      objects.dummy.rotation.set(scatter * i * 0.07, scatter * i * 0.1, 0);
      objects.dummy.updateMatrix();
      engine.fragments.setMatrixAt(i, objects.dummy.matrix);
    });
    engine.fragments.instanceMatrix.needsUpdate = true;
    thread.root.visible = true;
    thread.root.scale.setScalar(portrait ? 0.72 : 1);
    thread.root.position.set(portrait ? -0.5 : 0, portrait ? -0.9 : 0, 0);
    thread.root.rotation.z = portrait ? -0.13 : 0;
    thread.signal.uniforms.time.value = t;
    thread.dustMat.uniforms.time.value = t;
    let interactionActive = false,
      totalInteraction = 0;
    for (let i = 0; i < 4; i++) {
      const target = m.selected === i ? 1 : 0;
      const next = m.reduced
        ? { position: target, velocity: 0 }
        : spring(
            interactions.current.weights[i],
            interactions.current.velocities[i],
            target,
            dt,
            12,
          );
      interactions.current.weights[i] = next.position;
      interactions.current.velocities[i] = next.velocity;
      totalInteraction += next.position;
      interactionActive ||=
        Math.abs(next.position - target) > 0.001 ||
        Math.abs(next.velocity) > 0.001;
    }
    totalInteraction = Math.min(1, totalInteraction);
    const entrance = s.cards;
    cards.forEach((card, i) => {
      const focus = Math.min(
          1,
          emphasis(p, i, null) * (1 - totalInteraction) +
            interactions.current.weights[i],
        ),
        phase = m.reduced ? 0 : Math.sin(t * 0.24 + i * 1.7) * 0.07;
      let x: number, y: number, z: number, scale: number;
      if (phone) {
        const selected = interactions.current.weights.reduce(
          (sum, w, i) => sum + w * i,
          cardPhase(p) * (1 - totalInteraction),
        );
        const delta = i - selected;
        const weight = Math.max(0, 1 - Math.abs(delta));
        x = delta * 1.55;
        y = -1.35 + Math.abs(delta) * 0.5;
        z = -2.5 + weight * 4.5;
        scale = 0.64 + weight * 0.32;
      } else if (portrait) {
        const initial = [
          [-1.3, -1.4, 0],
          [0.5, -2.1, 1.7],
          [1.9, -0.5, -1.1],
          [1.9, 1.1, -2],
        ][i];
        x = initial[0] + Math.sin(i * 1.7 + p * 1.8) * 0.16;
        x = mix(x, 0.5, focus * 0.35);
        y = mix(initial[1], -1.9, focus * 0.65);
        z = mix(initial[2], 2.1, focus);
        scale = 0.76 + focus * 0.08;
      } else {
        const initial = [
          [-1.25, -1.1, -0.4],
          [1.75, -1.65, 1.3],
          [5, -0.65, -1.2],
          [4.6, 1.65, -2],
        ][i];
        x = initial[0] + Math.sin(i * 1.7 + p * 2) * 0.35;
        x = mix(x, 2.3, focus * 0.65);
        y = mix(initial[1], -1.3, focus * 0.8);
        z = mix(initial[2], 2.1, focus);
        scale = 0.98 + focus * 0.23;
      }
      if (!portrait && size.width < 1150) {
        x += 1.15;
        scale *= 0.82;
      }
      card.root.visible = entrance > 0.005;
      card.root.position.set(
        x,
        y + phase + (1 - entrance) * -3,
        z - (1 - entrance) * 5,
      );
      card.root.scale.setScalar(scale * entrance);
      card.root.rotation.set(
        0.025 + phase * 0.25,
        (phone ? 0 : [0.13, -0.06, -0.19, -0.2][i]) * (1 - focus * 0.7) +
          offset.current.x * 0.1,
        phone ? 0 : Math.sin(i * 2.4) * 0.035,
      );
      card.art.rotation.y = t * (i === 1 ? 0.09 : 0.14) + i * 0.3;
      card.art.rotation.z = Math.sin(t * 0.2 + i) * 0.07;
      card.nebula.uniforms.time.value = t;
    });
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
    if (m.visible && !m.reduced && (!m.paused || interactionActive))
      state.invalidate();
  });
  return (
    <>
      <hemisphereLight args={["#cfc1f5", "#171026", 1.2]} />
      <directionalLight position={[-4, 6, 7]} intensity={2.8} color="#e8dfff" />
      <pointLight
        position={[4, 1, 3]}
        intensity={30}
        color="#b480ff"
        distance={16}
      />
      <pointLight
        position={[-3, -2, 2]}
        intensity={22}
        color="#91e9e0"
        distance={14}
      />
      <primitive
        object={objects.root}
        dispose={null}
        onPointerOver={(e: {
          object: T.Object3D;
          stopPropagation: () => void;
        }) => {
          const i = objects.cards.findIndex((c) => {
            let o: T.Object3D | null = e.object;
            while (o) {
              if (o === c.root) return true;
              o = o.parent;
            }
            return false;
          });
          if (i >= 0) {
            e.stopPropagation();
            model.current.selected = i;
            invalidate();
          }
        }}
        onPointerOut={() => {
          model.current.selected = null;
          invalidate();
        }}
        onClick={(e: { object: T.Object3D; stopPropagation: () => void }) => {
          const i = objects.cards.findIndex((c) => {
            let o: T.Object3D | null = e.object;
            while (o) {
              if (o === c.root) return true;
              o = o.parent;
            }
            return false;
          });
          if (i >= 0) {
            e.stopPropagation();
            onFact(i);
            invalidate();
          }
        }}
      />
    </>
  );
}
export default function Experience(props: Props) {
  const dpr =
    typeof window === "undefined"
      ? 1
      : Math.min(window.devicePixelRatio, window.innerWidth < 900 ? 1.25 : 1.5);
  return (
    <Canvas
      frameloop="demand"
      dpr={dpr}
      camera={{ fov: 38, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = T.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.82;
        gl.setClearColor("#111020", 0);
      }}
    >
      <Scene {...props} />
    </Canvas>
  );
}
