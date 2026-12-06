import { sectionGates, barrierStrength } from "./SectionGates";
import { useEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { floatingCoins } from "./Coins";
import { continuation } from "./Continuation";
import { afterChapter, faqPhase } from "../motion/workshop";
import type { WorkshopModel } from "../motion/workshop";
import { magicField, weaveEntrance, umbilical, helixBreakup } from "./Magic";
import {
  attachSceneInput,
  applyInspection,
  defaultView,
  markView,
} from "./SceneInput";
import type { ViewInput } from "./SceneInput";
import { createPendulums, stepPendulums } from "../motion/pendulums";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import {
  SECTION_ANCHORS,
  chapter,
  helixTravel,
  journeyMint,
  journeyWarmth,
  prizeArrival,
  pathReveal,
  mix,
  orbitPose,
  smooth,
  spring,
  trackProgress,
  timelineProgress,
  registrationProgress,
} from "../motion/choreography";
import {
  createCard,
  createEngine,
  createThread,
  disposeTree,
  materials,
  random,
} from "./builders";
import {
  atmosphere,
  reflectiveFloor,
  sculptureDust,
  prizeMechanism,
} from "./FactoryParts";
import { createTracks, updateTracks } from "./Tracks";
import { createTimeline, updateTimeline } from "./Timeline";
import { createRegistration, updateRegistration } from "./Registration";
import { milestones } from "../content/event";
import type {
  RegistrationRecord,
  RegistrationWorkflowStatus,
} from "../content/registration";

const cssEpsilon = (value: number) => (Math.abs(value) < 1e-10 ? 0 : value);

function getCameraCSSMatrix(matrix: T.Matrix4): string {
  const e = matrix.elements;
  return `matrix3d(${cssEpsilon(e[0])},${cssEpsilon(-e[1])},${cssEpsilon(e[2])},${cssEpsilon(e[3])},${cssEpsilon(e[4])},${cssEpsilon(-e[5])},${cssEpsilon(e[6])},${cssEpsilon(e[7])},${cssEpsilon(e[8])},${cssEpsilon(-e[9])},${cssEpsilon(e[10])},${cssEpsilon(e[11])},${cssEpsilon(e[12])},${cssEpsilon(-e[13])},${cssEpsilon(e[14])},${cssEpsilon(e[15])})`;
}

function getObjectCSSMatrix(matrix: T.Matrix4): string {
  const e = matrix.elements;
  return `matrix3d(${cssEpsilon(e[0])},${cssEpsilon(e[1])},${cssEpsilon(e[2])},${cssEpsilon(e[3])},${cssEpsilon(-e[4])},${cssEpsilon(-e[5])},${cssEpsilon(-e[6])},${cssEpsilon(-e[7])},${cssEpsilon(e[8])},${cssEpsilon(e[9])},${cssEpsilon(e[10])},${cssEpsilon(e[11])},${cssEpsilon(e[12])},${cssEpsilon(e[13])},${cssEpsilon(e[14])},${cssEpsilon(e[15])})`;
}

function createBridgeConduit(
  f: ReturnType<typeof materials>,
  startHex: string,
  endHex: string,
) {
  const root = new T.Group();
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(1, 0, 0),
    new T.Vector3(2, 0, 0),
    new T.Vector3(3, 0, 0),
  ]);
  const segments = 128;
  const chromeMat = f.chrome.clone();
  chromeMat.transparent = true;
  const tube = new T.Mesh(
    new T.TubeGeometry(curve, segments, 0.058, 8, false),
    chromeMat,
  );
  const coreMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      opacity: { value: 1 },
      cStart: { value: new T.Color(startHex) },
      cEnd: { value: new T.Color(endHex) },
    },
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 vUv;uniform float time,opacity;uniform vec3 cStart,cEnd;void main(){float beam=pow(max(0.,sin(vUv.y*6.283)),8.);float pulse=0.72+0.28*sin(vUv.x*26.-time*3.6);vec3 midTint=vec3(0.68,0.45,1.0);vec3 c=vUv.x<0.5?mix(cStart,midTint,smoothstep(0.08,0.5,vUv.x)):mix(midTint,cEnd,smoothstep(0.5,0.92,vUv.x));gl_FragColor=vec4(c*pulse,beam*0.9*opacity);}",
  });
  const core = new T.Mesh(
    new T.TubeGeometry(curve, segments, 0.066, 8, false),
    coreMat,
  );
  root.add(tube, core);
  const collarMat = new T.MeshBasicMaterial({
    color: endHex,
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
  });
  const metallicJointMat = f.chrome.clone();
  const collars = Array.from({ length: 6 }, (_, i) => {
    const group = new T.Group();
    const u = (i + 0.45) / 6;
    group.userData.u = u;
    const sleeve = new T.Mesh(
      new T.CylinderGeometry(0.088, 0.088, 0.22, 16),
      metallicJointMat,
    );
    sleeve.rotation.x = Math.PI / 2;
    const glowRing = new T.Mesh(
      new T.TorusGeometry(0.098, 0.022, 8, 20),
      collarMat,
    );
    group.add(sleeve, glowRing);
    root.add(group);
    return group;
  });
  let endpointSignature = "";
  const setWaypoints = (waypoints: T.Vector3[]) => {
    const sig = waypoints
      .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`)
      .join("|");
    if (sig === endpointSignature || waypoints.length < 2) return;
    endpointSignature = sig;
    curve.points = waypoints.map((p) => p.clone());
    curve.curveType = "catmullrom";
    curve.tension = 0.42;
    curve.updateArcLengths();
    tube.geometry.dispose();
    tube.geometry = new T.TubeGeometry(curve, segments, 0.058, 8, false);
    core.geometry.dispose();
    core.geometry = new T.TubeGeometry(curve, segments, 0.066, 8, false);
    collars.forEach((joint) => {
      const u = joint.userData.u as number;
      joint.position.copy(curve.getPointAt(u));
      joint.quaternion.setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        curve.getTangentAt(u),
      );
    });
  };
  const setReveal = (amount: number, time: number) => {
    const clamped = T.MathUtils.clamp(amount, 0, 1);
    root.visible = clamped > 0.002;
    if (!root.visible) return;
    const count = Math.floor(clamped * segments) * 48;
    tube.geometry.setDrawRange(0, count);
    core.geometry.setDrawRange(0, count);
    chromeMat.opacity = 1;
    coreMat.uniforms.opacity.value = 1;
    coreMat.uniforms.time.value = time;
    collars.forEach((joint) => {
      joint.visible = clamped >= (joint.userData.u as number);
    });
  };
  setReveal(0, 0);
  return { root, curve, setWaypoints, setReveal };
}
export interface MotionModel {
  progress: number;
  scrollProgress: number;
  /** Progress through the continuation after the prize (Submission, FAQ, Contact). */
  after: number;
  work: WorkshopModel;
  selected: number | null;
  trackSelected: number | null;
  pointerX: number;
  pointerY: number;
  paused: boolean;
  reduced: boolean;
  visible: boolean;
  view: ViewInput;
  regCompletion: number;
  regTeamSize: number;
  regWorkflow: RegistrationWorkflowStatus;
  regRecord: RegistrationRecord | null;
}
interface Props {
  model: MutableRefObject<MotionModel>;
  onReady: () => void;
  onFact: (index: number) => void;
  onTrack: (index: number) => void;
}
function Factory({ model, onReady, onFact, onTrack }: Props) {
  const { gl, scene, camera, size, invalidate, setDpr } = useThree(),
    quality = useRef({
      low:
        navigator.hardwareConcurrency <= 4 ||
        ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ??
          8) <= 4,
      samples: 0,
      total: 0,
    }),
    time = useRef(0),
    previousProgress = useRef(0),
    bookMountKey = useRef(""),
    carpetKey = useRef(""),
    regDesiredSpan = useRef(5.15),
    regDomWidth = useRef(475),
    scrollImpulse = useRef(0),
    ready = useRef(false),
    shadersReady = useRef(false),
    entrance = useRef(0),
    prizeLanded = useRef(false),
    trackCamFocus = useRef(0),
    inspection = useRef(defaultView()),
    warm = useRef({ progress: -1, frames: 0 }),
    motion = useRef({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      weights: new Float32Array(4),
      velocities: new Float32Array(4),
    });
  const parts = useMemo(() => {
    const f = materials(),
      root = new T.Group(),
      engine = createEngine(f),
      thread = createThread(f),
      cards = Array.from({ length: 4 }, (_, i) => createCard(i, f));
    const dust = sculptureDust(
        engine.spiral,
        gl.domElement.clientWidth < 650 ? 5000 : 9500,
        thread.curve,
      ),
      background = atmosphere(),
      gates = sectionGates(),
      floor = reflectiveFloor(),
      prize = prizeMechanism(f),
      tracks = createTracks(f),
      timeline = createTimeline(f, milestones),
      registration = createRegistration(f, gl.domElement.clientWidth < 600),
      prizeToTracks = createBridgeConduit(f, "#ffc13b", "#67f5ff"),
      tracksToTimeline = createBridgeConduit(f, "#67f5ff", "#ff648f"),
      timelineToRegistration = createBridgeConduit(f, "#ff648f", "#5ffad1"),
      pendulums = createPendulums(prize.colliders),
      magic = magicField(),
      coins = floatingCoins(
        gl.domElement.clientWidth < 650
          ? 24
          : gl.domElement.clientWidth >= 1024
            ? 66
            : 42,
      ),
      weave = weaveEntrance(engine.root),
      breakup = helixBreakup(engine.spiral),
      intake = umbilical(f.chrome),
      outlet = umbilical(f.chrome),
      onward = continuation(f);
    dust.material.uniforms.path.value = thread.dustMat.uniforms.path.value;
    const primary = engine.spiral.children[0] as T.Mesh;
    const terminals = [
      primary.geometry.getAttribute("position"),
      primary.geometry.morphAttributes.position?.[0] ??
        primary.geometry.getAttribute("position"),
    ].map((attribute) => {
      const point = new T.Vector3();
      for (let i = 0; i < 20; i++)
        point.add(new T.Vector3().fromBufferAttribute(attribute, i));
      return point.multiplyScalar(1 / 20);
    });
    root.add(
      magic.root,
      coins.root,
      gates.root,
      intake.root,
      outlet.root,
      onward.root,
    );
    engine.root.add(weave.root);
    root.add(dust.root, engine.seed);
    root.add(
      engine.root,
      thread.root,
      background.root,
      floor.root,
      prize.root,
      ...cards.map((card) => card.root),
      tracks.root,
      timeline.root,
      registration.root,
      prizeToTracks.root,
      tracksToTimeline.root,
      timelineToRegistration.root,
    );
    // Only the fact cards need hit testing; background particles and coins use the global cursor.
    const interactive = new Set<T.Object3D>([
      ...cards.map((card) => card.root),
      ...tracks.panels,
    ]);
    const decorative = (object: T.Object3D) => {
      if (interactive.has(object)) return;
      object.raycast = () => {};
      object.children.forEach(decorative);
    };
    decorative(root);
    prize.root.position.x = 16.8;
    const prizeLights: T.PointLight[] = [];
    prize.root.traverse((object) => {
      if (object instanceof T.PointLight) prizeLights.push(object);
    });
    prizeLights.forEach((light) => {
      light.userData.localPosition = light.position.clone();
      light.userData.power = light.intensity;
      root.add(light);
    });

    const rand = random(17),
      starGeo = new T.BufferGeometry(),
      starPositions = new Float32Array(420 * 3),
      starColors = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      starPositions.set(
        [(rand() - 0.5) * 55, (rand() - 0.5) * 25, -6 - rand() * 12],
        i * 3,
      );
      starColors.set(
        [0.25 + rand() * 0.4, 0.25 + rand() * 0.3, 0.5 + rand() * 0.5],
        i * 3,
      );
    }
    starGeo.setAttribute("position", new T.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("color", new T.BufferAttribute(starColors, 3));
    const stars = new T.Points(
      starGeo,
      new T.PointsMaterial({
        size: 0.012,
        vertexColors: true,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
    );
    root.add(stars);
    const studio = new T.Scene();
    studio.background = new T.Color("#15111e");
    for (const [x, y, z, w, h, color, power] of [
      [-5, 2, 4, 2.5, 12, "#f3eaff", 12],
      [5, 1, 1, 1.4, 11, "#e4ccff", 16],
      [0, 7, 0, 8, 3, "#ffffff", 10],
      [-3, 0, -5, 2, 10, "#b8a0ff", 7],
      [4, -2, -3, 4, 6, "#a1f4ec", 4],
      [0, -4, 4, 8, 1, "#6b3acc", 3],
      [0, 2, 7, 1, 9, "#ffffff", 6],
      [1, 3, 8, 10, 8, "#fff5dc", 2.8],
    ] as const) {
      const box = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          color: new T.Color(color).multiplyScalar(power * 0.12),
          side: T.DoubleSide,
        }),
      );
      box.position.set(x, y, z);
      box.lookAt(0, 0, 0);
      studio.add(box);
    }
    const pmrem = new T.PMREMGenerator(gl),
      env = pmrem.fromScene(studio, 0.14, 0.1, 60);
    pmrem.dispose();
    disposeTree(studio);
    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));

    composer.addPass(new OutputPass());
    return {
      root,
      stars,
      engine,
      thread,
      cards,
      dust,
      background,
      gates,
      floor,
      prize,
      prizeLights,
      env,
      composer,
      pendulums,
      terminals,
      magic,
      coins,
      weave,
      breakup,
      intake,
      outlet,
      tracks,
      timeline,
      registration,
      prizeToTracks,
      tracksToTimeline,
      timelineToRegistration,
      onward,
    };
  }, [gl, scene, camera]);
  useEffect(() => {
    scene.environment = parts.env.texture;
    let alive = true;
    parts.root.traverse((object) => {
      if (object instanceof T.Mesh) {
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const material of materials) {
          const map = (material as T.MeshBasicMaterial).map;
          if (map) gl.initTexture(map);
        }
      }
    });
    void gl.compileAsync(scene, camera).then(() => {
      if (alive) {
        // Upload geometry and exercise the real material variants before scrolling can reveal them.
        const saved: {
          object: T.Object3D;
          visible: boolean;
          culled: boolean;
        }[] = [];
        parts.root.traverse((object) => {
          saved.push({
            object,
            visible: object.visible,
            culled: object.frustumCulled,
          });
          object.visible = true;
          object.frustumCulled = false;
        });
        parts.floor.root.visible = false;
        parts.engine.root.visible = false;
        const target = new T.WebGLRenderTarget(32, 32, {
            type: T.HalfFloatType,
          }),
          previous = gl.getRenderTarget();
        try {
          gl.setRenderTarget(target);
          gl.render(scene, camera);
        } finally {
          gl.setRenderTarget(previous);
          target.dispose();
          saved.forEach(({ object, visible, culled }) => {
            object.visible = visible;
            object.frustumCulled = culled;
          });
        }
        shadersReady.current = true;
        invalidate();
      }
    });

    return () => {
      alive = false;
      scene.environment = null;
      parts.env.dispose();
      parts.floor.floor.getRenderTarget().dispose();
      parts.composer.dispose();
      parts.onward.dispose();

      disposeTree(parts.root);
    };
  }, [parts, scene, gl, camera, invalidate]);
  useEffect(() => {
    parts.composer.setPixelRatio(gl.getPixelRatio());
    parts.composer.setSize(size.width, size.height);
    parts.background.material.uniforms.aspect.value = size.width / size.height;
    const portrait = size.width / size.height < 1,
      phone = size.width < 600,
      scale = phone ? 0.48 : portrait ? 0.65 : 0.88,
      center = portrait ? 14 : 16.8,
      timelineScale = phone ? 0.56 : portrait ? 0.72 : 0.84,
      regScale = phone ? 0.58 : portrait ? 0.72 : 0.9;
    parts.thread.setDestination(
      new T.Vector3(-4.95 * scale, 3.8 * scale, 0)
        .applyAxisAngle(new T.Vector3(0, 1, 0), -0.18)
        .add(new T.Vector3(center, -(phone ? 1.1 : 0.9), 0)),
    );

    parts.prize.root.scale.setScalar(scale);
    parts.prize.root.position.set(center, phone ? -1.1 : -0.9, 0);
    parts.prize.root.rotation.y = -0.18;
    parts.prize.root.updateMatrixWorld(true);
    const prizeOut = parts.prize.root.localToWorld(
      parts.prize.outletLocal.clone(),
    );

    parts.tracks.root.position.set(
      SECTION_ANCHORS.tracks.x,
      SECTION_ANCHORS.tracks.y,
      SECTION_ANCHORS.tracks.z,
    );
    parts.tracks.root.rotation.y = 0;
    parts.tracks.root.updateMatrixWorld(true);
    const tracksIn = parts.tracks.root.localToWorld(parts.tracks.inlet.clone());
    const tracksOut = parts.tracks.root.localToWorld(
      parts.tracks.outlet.clone(),
    );

    parts.timeline.root.position.set(
      SECTION_ANCHORS.timeline.x,
      SECTION_ANCHORS.timeline.y,
      SECTION_ANCHORS.timeline.z,
    );
    parts.timeline.machine.scale.setScalar(timelineScale);
    parts.timeline.root.updateMatrixWorld(true);
    const timelineIn = parts.timeline.machine.localToWorld(
      parts.timeline.inlet.clone(),
    );
    const timelineOut = parts.timeline.machine.localToWorld(
      parts.timeline.outlet.clone(),
    );

    parts.registration.root.position.set(
      SECTION_ANCHORS.registration.x,
      SECTION_ANCHORS.registration.y,
      SECTION_ANCHORS.registration.z,
    );
    parts.registration.machine.scale.setScalar(regScale);
    parts.registration.machine.rotation.y = 0;
    parts.registration.root.updateMatrixWorld(true);
    const regIn = parts.registration.machine.localToWorld(
      parts.registration.getInletLocal(portrait),
    );

    // Monotonic descending diagonal 3D spline paths plunging deeper into (-Y, -Z)
    parts.prizeToTracks.setWaypoints([
      prizeOut,
      prizeOut.clone().add(new T.Vector3(1.8, -0.55, -2.2)),
      prizeOut
        .clone()
        .lerp(tracksIn, 0.42)
        .add(new T.Vector3(-0.3, -1.35, -0.8)),
      prizeOut
        .clone()
        .lerp(tracksIn, 0.74)
        .add(new T.Vector3(0.4, -1.65, -2.2)),
      tracksIn.clone().add(new T.Vector3(-1.6, -0.75, 1.1)),
      tracksIn,
    ]);
    parts.tracksToTimeline.setWaypoints([
      tracksOut,
      tracksOut.clone().add(new T.Vector3(2.2, -0.85, -2.6)),
      tracksOut
        .clone()
        .lerp(timelineIn, 0.38)
        .add(new T.Vector3(-0.4, -1.6, 1.2)),
      tracksOut
        .clone()
        .lerp(timelineIn, 0.72)
        .add(new T.Vector3(0.5, -2.0, -2.2)),
      timelineIn.clone().add(new T.Vector3(-2.4, -1.05, 1.3)),
      timelineIn,
    ]);
    parts.timelineToRegistration.setWaypoints(
      portrait
        ? [
            timelineOut,
            timelineOut.clone().add(new T.Vector3(1.0, -1.0, -2.5)),
            timelineOut
              .clone()
              .lerp(regIn, 0.36)
              .add(new T.Vector3(-0.6, -1.5, -1.0)),
            timelineOut
              .clone()
              .lerp(regIn, 0.72)
              .add(new T.Vector3(-2.35, -0.95, 0.45)),
            regIn.clone().add(new T.Vector3(-1.15, -0.45, 0.45)),
            regIn.clone().add(new T.Vector3(0.08, 0, 0)),
          ]
        : [
            timelineOut,
            timelineOut.clone().add(new T.Vector3(1.4, -1.2, -3.2)),
            timelineOut
              .clone()
              .lerp(regIn, 0.38)
              .add(new T.Vector3(-0.2, -1.65, -1.2)),
            timelineOut
              .clone()
              .lerp(regIn, 0.72)
              .add(new T.Vector3(-0.4, -1.35, 0.4)),
            regIn.clone().add(new T.Vector3(-1.4, -0.45, 0.6)),
            regIn.clone().add(new T.Vector3(0.08, 0, 0)),
          ],
    );

    // The second conduit leaves Registration's outgoing socket and drops down the shaft
    // to Submission, FAQ and Contact. Stations keep the prize shot's scale and framing.
    parts.registration.machine.updateMatrixWorld(true);
    const regOut = parts.registration.machine.localToWorld(
      parts.registration.outlet.clone(),
    );
    // Stations hang below Registration at the same offsets wherever its anchor sits.
    const regAnchor = SECTION_ANCHORS.registration,
      regScaleOnward = phone ? 0.58 : portrait ? 0.72 : 0.9;
    parts.onward.layout({
      start: regOut,
      x: regAnchor.x + (portrait ? (phone ? 2.5 : 2.3) * regScaleOnward : 2.8),
      y: regAnchor.y + (phone ? -1.1 : -0.9),
      z: regAnchor.z + 1.5,
      scale: phone ? 0.48 : portrait ? 0.65 : 0.88,
      relation: {
        toStation: portrait ? 0 : -2.8,
        aimHeight: phone ? 0.85 : 1.1,
        eyeHeight: phone ? 2.4 : 2.2,
        distance: 14.5,
      },
      portrait,
      phone,
    });
    invalidate();
  }, [parts, size, gl, invalidate]);
  useEffect(
    () => attachSceneInput(gl.domElement, model.current.view, invalidate),
    [gl, model, invalidate],
  );
  useEffect(() => {
    const raycaster = new T.Raycaster();
    const pointer = new T.Vector2();
    const pick = (event: MouseEvent | PointerEvent) => {
      if (!parts.tracks.root.visible) return -1;
      const rect = gl.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(parts.tracks.panels, true)[0];
      return hit
        ? parts.tracks.panels.findIndex(
            (panel) => panel.getObjectById(hit.object.id) !== undefined,
          )
        : -1;
    };
    const move = (event: PointerEvent) => {
      const index = pick(event);
      if (index >= 0 && model.current.trackSelected !== index) {
        model.current.trackSelected = index;
        invalidate();
      }
    };
    const click = (event: MouseEvent) => {
      const index = pick(event);
      if (index >= 0) {
        model.current.trackSelected = index;
        onTrack(index);
        invalidate();
      }
    };
    const leave = () => {
      model.current.trackSelected = null;
      invalidate();
    };
    gl.domElement.addEventListener("pointermove", move, { passive: true });
    gl.domElement.addEventListener("click", click);
    gl.domElement.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      gl.domElement.removeEventListener("pointermove", move);
      gl.domElement.removeEventListener("click", click);
      gl.domElement.removeEventListener("pointerleave", leave);
    };
  }, [parts, gl, camera, model, onTrack, invalidate]);
  useEffect(() => {
    const wake = () => invalidate();
    window.addEventListener("scene-invalidate", wake);
    return () => window.removeEventListener("scene-invalidate", wake);
  }, [invalidate]);
  useEffect(() => {
    const tick = () => {
      if (!document.hidden) invalidate();
    };
    const interval = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [invalidate]);
  useFrame((state, rawDt) => {
    const m = model.current,
      p = m.progress,
      c = chapter(p),
      dt = Math.min(rawDt, 0.05),
      portrait = size.width / size.height < 1,
      phone = size.width < 600;
    if (!m.paused && !m.reduced && m.visible) time.current += dt;
    const t = time.current;
    if (
      shadersReady.current &&
      entrance.current >= 2.4 &&
      !m.paused &&
      !m.reduced &&
      Math.abs(p - previousProgress.current) < 0.0001 &&
      rawDt < 0.3 &&
      !quality.current.low
    ) {
      quality.current.samples++;
      quality.current.total += rawDt;
      if (quality.current.samples >= 90) {
        if (quality.current.total / quality.current.samples > 0.034)
          quality.current.low = true;
        quality.current.samples = quality.current.total = 0;
      }
    }
    if (quality.current.low && gl.getPixelRatio() > 0.85) {
      setDpr(0.85);
      parts.composer.setPixelRatio(0.85);
    }
    parts.floor.root.visible = p < 1.03;
    parts.floor.floor.visible = p < 1.03 && !quality.current.low;
    parts.magic.root.geometry.setDrawRange(
      0,
      quality.current.low ? 1000 : 1800,
    );
    gl.domElement.dataset.quality = quality.current.low ? "efficient" : "full";
    scrollImpulse.current = T.MathUtils.lerp(
      scrollImpulse.current,
      p - previousProgress.current,
      0.25,
    );
    previousProgress.current = p;
    const pointerX = spring(
        motion.current.x,
        motion.current.vx,
        m.reduced ? 0 : m.pointerX,
        dt,
        7,
      ),
      pointerY = spring(
        motion.current.y,
        motion.current.vy,
        m.reduced ? 0 : m.pointerY,
        dt,
        7,
      );
    motion.current.x = pointerX.position;
    motion.current.vx = pointerX.velocity;
    motion.current.y = pointerY.position;
    motion.current.vy = pointerY.velocity;
    const trackLocal = trackProgress(p),
      timelineLocal = timelineProgress(p),
      regLocal = registrationProgress(p),
      gather = smooth(0.09, 0.25, p),
      station = smooth(0.838, 0.891, p) * (1 - smooth(0.904, 0.945, p)),
      travel = 0.65 * smooth(0.838, 0.891, p) + 0.35 * smooth(0.904, 0.945, p),
      warmth = journeyWarmth(p),
      mint = journeyMint(p),
      ride = helixTravel(p),
      scale = phone ? 0.64 : portrait ? 0.86 : 1;
    const { engine, thread, cards, dust, prize } = parts;
    const onward = afterChapter(m.after),
      cool = smooth(0.05, 0.9, onward.travel),
      ambientWarmth = warmth * (1 - cool);
    if (m.reduced || m.paused || p > 0.035) entrance.current = 2.4;
    else if (ready.current && shadersReady.current)
      entrance.current = Math.min(2.4, entrance.current + dt);
    const formed = smooth(0, 2.4, entrance.current);
    const recede = smooth(0.66, 0.84, p);
    engine.root.scale.setScalar(
      scale * mix(1, 0.56, recede) * mix(1, portrait ? 0.55 : 0.7, travel),
    );
    engine.root.position.set(
      mix(phone ? 0.55 : portrait ? 1.5 : 2.45, 0, gather),
      phone
        ? mix(-2.45, -0.8, gather)
        : portrait
          ? mix(-1.2, -0.35, gather)
          : 0,
      -5 * recede,
    );
    engine.root.position.x = mix(
      engine.root.position.x,
      mix(phone ? 2.1 : 3.8, portrait ? 11.3 : 9.1, travel),
      recede,
    );
    engine.root.position.y = mix(
      engine.root.position.y,
      mix(phone ? 1.9 : 1.25, 4.3, travel),
      recede,
    );
    if (p < 0.035) {
      const arrive = smooth(0.78, 1, formed);
      engine.root.position.x *= arrive;
      engine.root.position.y = mix(
        phone ? -0.5 : 0,
        engine.root.position.y,
        arrive,
      );
    }
    engine.root.rotation.set(
      0,
      mix(0.15 + gather * 0.7, 0, smooth(0.68, 0.8, p)),
      (0.07 - Math.sin(p * Math.PI) * 0.12) * (1 - travel),
    );
    document.documentElement.dataset.sceneIntro =
      formed >= 1 ? "ready" : "building";
    const draw = pathReveal(p);
    gl.domElement.dataset.pathReveal = draw.toFixed(3);
    parts.intake.reveal.value = smooth(0.78, 1, formed);
    parts.outlet.reveal.value = smooth(0.69, 0.78, p);
    const pipeEnd =
      Math.floor(mix(draw, 0.20625, smooth(0.846, 0.873, p)) * 160) / 160;
    thread.setReveal(pipeEnd);
    gl.domElement.dataset.chainLinks = String(
      thread.assembleChain(
        0.12 * smooth(0.872, 0.89, p) + 0.88 * smooth(0.91, 0.932, p),
      ),
    );
    parts.weave.formation.value = formed;
    parts.weave.material.uniforms.formation.value = formed;
    parts.weave.material.uniforms.ratio.value = gl.getPixelRatio();
    parts.weave.root.visible = formed < 1;
    const wandAngle = formed * Math.PI * 4;
    parts.weave.wand.position.set(
      Math.cos(wandAngle) * 2.45,
      -4.8 + formed * 9.8,
      Math.sin(wandAngle) * 2.45,
    );
    parts.weave.wand.rotation.z = -0.5 + Math.sin(wandAngle) * 0.45;
    engine.city.cars.visible = formed > 0.58;
    gl.domElement.dataset.formation = formed.toFixed(3);
    const axisLength = mix(mix(8.6, 12.8, gather), 7.2, c.dissolve),
      axisMid = 0.6 * c.dissolve;
    engine.spine.scale.y = axisLength;
    engine.spine.position.y = axisMid;
    engine.axisCaps.forEach(
      (mount, i) =>
        (mount.position.y = axisMid + ((i === 0 ? -1 : 1) * axisLength) / 2),
    );
    engine.root.updateMatrixWorld(true);
    parts.weave.height.value = engine.root.localToWorld(
      parts.weave.wand.position.clone(),
    ).y;
    engine.city.root.traverse((object) => {
      if (
        object instanceof T.Mesh &&
        object.material instanceof T.ShaderMaterial
      )
        object.visible = formed > 0.42;
    });
    parts.intake.end.value.copy(
      engine.root.localToWorld(
        new T.Vector3(0, engine.axisCaps[1].position.y, 0),
      ),
    );
    parts.intake.start.value
      .copy(parts.intake.end.value)
      .add(new T.Vector3(-4, 8, -1));

    parts.outlet.end.value.copy(thread.curve.getPointAt(0));
    parts.outlet.endDirection.value.copy(thread.curve.getTangentAt(0));
    parts.intake.root.visible = true;
    parts.outlet.root.visible = true;

    parts.magic.root.visible = p < 0.925 || onward.travel > 0.02;
    // The second conduit hangs off Registration; skip drawing it earlier on.
    parts.onward.root.visible = p > 2 || onward.travel > 0;
    parts.stars.visible = p < 0.925;
    parts.magic.material.uniforms.time.value = t;
    parts.magic.material.uniforms.progress.value = p;
    parts.magic.material.uniforms.ratio.value = gl.getPixelRatio();
    parts.magic.material.uniforms.pointer.value.set(
      motion.current.x,
      -motion.current.y,
    );
    parts.magic.material.uniforms.warmth.value = ambientWarmth;
    parts.magic.material.uniforms.readingEdge.value = phone
      ? 0.95
      : portrait
        ? 0.7
        : 0.15;
    thread.barrierWarp.value = m.reduced ? 0 : barrierStrength(p);
    engine.spiral.rotation.y = (ride.rotation + t * 0.025) * (1 - c.dissolve);
    engine.spiral.scale.setScalar(1 - c.dissolve * 0.13);
    engine.spiral.visible = c.dissolve < 0.999;
    parts.breakup.value = c.dissolve;
    engine.spiral.children.forEach((object, i) => {
      const arm = object as T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>;
      arm.material.opacity = i === 0 ? 1 : gather;
      arm.morphTargetInfluences![0] = gather;
      arm.visible = arm.material.opacity > 0.002;
    });
    engine.spiral.updateWorldMatrix(true, false);
    parts.outlet.start.value.copy(
      (engine.spiral.children[0] as T.Mesh).localToWorld(
        parts.terminals[0].clone().lerp(parts.terminals[1], gather),
      ),
    );
    parts.outlet.start.value.lerp(
      engine.root.localToWorld(
        new T.Vector3(0, engine.axisCaps[0].position.y, 0),
      ),
      c.dissolve,
    );
    const conversion = smooth(0.715, 0.785, p);
    engine.city.root.scale.setScalar(1);
    engine.casingMaterials.forEach((material) => {
      material.opacity = 1 - smooth(0.755, 0.835, p) * 0.16;
    });
    engine.seed.visible = p > 0.715 && p < 0.9;
    engine.seed.scale.setScalar(
      Math.sin(conversion * Math.PI * 0.7) * 1.8 + 0.3,
    );
    if (p < 0.785)
      engine.seed.position
        .copy(engine.root.position)
        .add(new T.Vector3(0, -0.17 * scale, 0));
    else
      engine.seed.position.copy(
        thread.curve.getPointAt(smooth(0.785, 0.9, p) * 0.55),
      );
    engine.ribs.forEach((rib, i) => {
      const a = (i * Math.PI) / 3;
      rib.rotation.set(
        Math.sin(a) * c.opening * 0.18,
        0,
        -Math.cos(a) * c.opening * 0.18,
      );
      rib.visible = true;
    });
    engine.glassParts.forEach((glass) => {
      glass.position.set(0, -0.145, 0);
      (glass.material as T.MeshPhysicalMaterial).opacity = 0.1;
    });
    engine.fragments.visible = false;
    engine.city.root.rotation.y = t * 0.055;
    engine.city.water.uniforms.time.value = t;
    engine.city.cars.children.forEach((car, i) => {
      const a = t * 0.18 + i * 1.256;
      car.position.set(Math.cos(a), -0.1 + Math.sin(a * 2) * 0.3, Math.sin(a));
      car.rotation.y = -a;
    });
    dust.root.visible = p > 0.08 && p < 0.915;
    dust.material.uniforms.time.value = t;
    dust.material.uniforms.drawHead.value = draw;
    dust.material.uniforms.scroll.value = p;
    dust.material.uniforms.ratio.value = gl.getPixelRatio();
    dust.material.uniforms.spread.value = c.dissolve;
    dust.material.uniforms.gather.value = smooth(0.79, 0.9, p);
    const dustGather = dust.material.uniforms.gather.value;
    dust.root.position
      .copy(engine.root.position)
      .multiplyScalar(1 - dustGather);
    dust.root.scale.setScalar(
      mix(engine.root.scale.x * engine.spiral.scale.x, 1, dustGather),
    );
    dust.root.rotation.set(
      engine.root.rotation.x * (1 - dustGather),
      (engine.root.rotation.y + engine.spiral.rotation.y) * (1 - dustGather),
      engine.root.rotation.z * (1 - dustGather),
    );
    dust.material.uniforms.opacity.value =
      (0.2 + Math.sin(c.dissolve * Math.PI) * 0.2) *
      (1 - smooth(0.87, 0.915, p));
    const threadReveal = smooth(0, 0.04, draw);
    thread.root.visible = true;
    thread.cableMaterial.opacity = threadReveal;
    thread.cableMaterial.emissive.set("#ffc13b");
    thread.cableMaterial.emissiveIntensity = warmth * 0.22;
    thread.markerMaterial.color
      .set("#c0a3ff")
      .lerp(new T.Color("#ffc13b"), warmth);
    thread.signal.uniforms.opacity.value = threadReveal;
    thread.signal.uniforms.time.value = t;
    thread.signal.uniforms.warmth.value = warmth;
    thread.dustMat.uniforms.warmth.value = warmth;
    thread.dustMat.uniforms.time.value = t;
    thread.dustMat.uniforms.opacity.value =
      threadReveal * Math.sqrt(draw) * (1 - smooth(0.875, 0.925, p));
    const animateCards = !m.reduced && !m.paused;
    let settling = false;
    cards.forEach((card, i) => {
      const target = m.selected === i ? 1 : 0,
        next = m.reduced
          ? { position: target, velocity: 0 }
          : spring(
              motion.current.weights[i],
              motion.current.velocities[i],
              target,
              dt,
              10,
            );
      motion.current.weights[i] = next.position;
      motion.current.velocities[i] = next.velocity;
      settling ||=
        Math.abs(next.position - target) > 0.001 ||
        Math.abs(next.velocity) > 0.001;
      const orbit = orbitPose(p, i),
        blend = smooth(0.075, 0.23, p),
        leave = smooth(0.65, 0.76, p),
        focus = next.position;
      const initial = [
        [-1.55, -2.25, 1.9, -0.12],
        [1.9, -2.35, 2.4, 0.07],
        [5.15, -1.7, 0.35, -0.3],
        [2.8, 1.9, -2, -0.15],
      ][i];
      let x = mix(initial[0], orbit.x, blend),
        y = mix(initial[1], orbit.y, blend),
        z = mix(initial[2], orbit.z, blend),
        s = mix(0.9, 1.02, blend) * mix(0.58, 1, orbit.front);
      x = mix(x, x * 0.92, focus * 0.4);
      z += focus * 0.25;
      y += Math.sin(t * 0.2 + i) * 0.045 * (m.reduced ? 0 : 1);
      if (phone) {
        x *= 0.7;
        y = mix(-3.25, orbit.y - 1.15, blend);
        s *= mix(0.67, 1.0, orbit.front);
        z *= 0.68;
      } else if (portrait) {
        x *= 0.87;
        y -= 0.7;
        s *= 0.88;
      }
      card.root.position.set(x, y + ride.descent + leave * 5, z - leave * 4);
      card.root.rotation.set(
        0.035 + Math.sin(t * 0.2 + i) * 0.015,
        mix(initial[3], Math.sin(orbit.angle) * 0.3, blend) * (1 - focus * 0.8),
        Math.sin(orbit.angle) * 0.04 * blend,
      );
      card.root.scale.setScalar(s * smooth(0.07, 0.22, p) * (1 - leave * 0.45));
      card.root.visible = p > 0.07 && leave < 0.999;
      card.art.rotation.set(
        0.04,
        t * 0.15 + i * 0.3 + card.nebula.uniforms.time.value * 1.4,
        Math.sin(t * 0.2 + i) * 0.08,
      );
      card.nebula.uniforms.time.value =
        animateCards && m.selected === i
          ? card.nebula.uniforms.time.value + dt * 2.8
          : card.nebula.uniforms.time.value;
    });
    const standBuild = smooth(0.932, 0.947, p);
    gl.domElement.dataset.standBuild = standBuild.toFixed(3);
    prize.root.visible = standBuild > 0 && p < 1.15;
    const prizeScale = phone ? 0.48 : portrait ? 0.65 : 0.88;
    prize.root.scale.set(
      prizeScale,
      prizeScale * (m.reduced ? 1 : standBuild),
      prizeScale,
    );
    updateTracks(
      parts.tracks,
      trackLocal,
      p,
      m.trackSelected ?? -1,
      t,
      dt,
      m.reduced || m.paused,
    );
    updateTimeline(
      parts.timeline,
      timelineLocal,
      p,
      t,
      Date.now(),
      m.reduced || m.paused,
      phone ? 0.56 : portrait ? 0.72 : 0.84,
    );
    updateRegistration(
      parts.registration,
      regLocal,
      p,
      t,
      dt,
      m.reduced || m.paused,
      phone ? 0.58 : portrait ? 0.72 : 0.9,
      {
        completion: m.regCompletion,
        teamSize: m.regTeamSize,
        desiredSpan: regDesiredSpan.current,
        domWidthPx: regDomWidth.current,
        portrait,
        workflow: m.regWorkflow,
        record: m.regRecord,
      },
      gl.getPixelRatio(),
    );
    // Registration hands over to the conduit; once the camera is past it, stop drawing it.
    if (onward.travel > 1.3) parts.registration.root.visible = false;
    parts.prizeToTracks.setReveal(smooth(0.995, 1.115, p), t);
    parts.tracksToTimeline.setReveal(smooth(1.5, 1.65, p), t);
    parts.timelineToRegistration.setReveal(smooth(2.015, 2.22, p), t);

    prize.root.position.y = phone ? -1.1 : -0.9;
    prize.root.position.x = portrait ? 14 : 16.8;
    prize.root.rotation.y = -0.18;
    prize.root.updateWorldMatrix(true, false);
    parts.prizeLights.forEach((light) => {
      light.position.copy(
        prize.root.localToWorld(light.userData.localPosition.clone()),
      );
      light.intensity = light.userData.power * warmth;
    });

    const revealChest = smooth(0.938, 0.955, p);
    const chestPhase = (t % 5.2) / 5.2;
    const chestCycle = (1 - Math.cos(chestPhase * 2 * Math.PI)) * 0.5;
    const opened = m.reduced
      ? 1
      : revealChest * mix(1, chestCycle, smooth(0.975, 0.99, p));
    prize.lids.forEach((lid, i) => {
      const retract = smooth(0.6, 1, opened);
      lid.rotation.z = (i === 0 ? -1 : 1) * opened * 1.25;
      lid.scale.setScalar(1 - retract);
      lid.position.y = -3.61 - retract * 0.23;
      lid.visible = retract < 0.999;
    });
    prize.laurel.scale.x = 1.6 * mix(0.06, 1, opened);
    prize.laurel.rotation.y = (1 - opened) * 0.6;
    const assembled = prizeArrival(p, 6).amount > 0.995;
    if (prizeLanded.current && p < 0.91) {
      Object.assign(parts.pendulums, createPendulums(prize.colliders));
      prizeLanded.current = false;
    }
    if (assembled) {
      prizeLanded.current = true;
      if (prize.root.visible && !m.paused && !m.reduced)
        stepPendulums(parts.pendulums, dt);
    }
    prize.letters.forEach((letter, i) => {
      const arrival = prizeArrival(p, i);
      letter.visible = m.reduced || arrival.amount > 0.001;
      // Keep the suspension point fixed at the crossbar as the wire pays out.
      const { payload, wire, length } = prize.drops[i];
      const lift = m.reduced ? 0 : (arrival.offset / 8) * length;
      payload.position.y = lift;
      wire.scale.y = Math.max(0.01, (length - lift) / length);
      wire.position.y = -(length - lift) / 2;
      letter.rotation.z = m.reduced
        ? 0
        : parts.pendulums.bodies[i].angle * arrival.amount;
      letter.rotation.x = 0;
      letter.position.z = 0;
    });
    gl.domElement.dataset.prizeAssembled = String(assembled);
    gl.domElement.dataset.prizeOpened = opened.toFixed(3);
    gl.domElement.dataset.prizeDrop = prizeArrival(p, 3).offset.toFixed(3);
    gl.domElement.dataset.sceneWarmth = warmth.toFixed(3);
    gl.domElement.dataset.helixTurn = ride.rotation.toFixed(3);
    gl.domElement.dataset.helixDescent = ride.descent.toFixed(3);
    gl.domElement.dataset.cardTextClear = String(
      parts.cards.every((card) => {
        const bounds = card.root.userData.inkBounds;
        return (
          bounds.value.bottom + 15 <= bounds.unit.top &&
          bounds.unit.bottom + 15 <= bounds.detail[0].top &&
          bounds.detail.at(-1).bottom < 730
        );
      }),
    );
    gl.domElement.dataset.shaderPrograms = String(
      gl.info.programs?.length ?? 0,
    );
    gl.domElement.dataset.shadersReady = String(shadersReady.current);
    gl.domElement.dataset.collisions = String(parts.pendulums.collisions);
    parts.background.material.uniforms.time.value = t;
    parts.background.material.uniforms.warmth.value = ambientWarmth;
    parts.background.material.uniforms.mint.value = mint * (1 - cool);
    parts.floor.mist.uniforms.time.value = t;
    parts.floor.mist.uniforms.warmth.value = warmth;
    parts.floor.mist.uniforms.mint.value = mint;
    // Scroll samples the very same arc-length-parameterized curve used by the wire.
    const anchor = thread.pointAt(travel),
      start = thread.curve.getPointAt(0),
      finish = thread.curve.getPointAt(1);
    const finalX = (portrait ? 14 : 14) - finish.x;
    camera.position.set(
      anchor.x + mix(0, finalX, travel),
      anchor.y +
        mix(
          mix(phone ? 4.5 : 6, 1.2, gather) - start.y,
          1.3 - finish.y,
          travel,
        ),
      anchor.z +
        mix(15.5 - Math.sin(p * Math.PI) * 1.5, 14.5 - finish.z, travel),
    );
    const aim = new T.Vector3(
      anchor.x + mix(0, finalX, travel),
      anchor.y +
        mix(
          (phone ? -0.25 : 0.2) - start.y,
          (phone ? -0.25 : 0.2) - finish.y,
          travel,
        ),
      anchor.z * (1 - travel),
    );
    camera.position.y += ride.descent;
    aim.y += ride.descent;
    const offset = anchor.clone().sub(aim).multiplyScalar(station);
    camera.position.add(offset);
    aim.add(offset);

    // Unified continuous camera path from Prizes -> Tracks -> Time Engine
    if (p > 0.995) {
      const bay = Math.max(
        0,
        Math.min(
          4,
          m.trackSelected ?? Math.round(((trackLocal - 0.18) / 0.64) * 4),
        ),
      );
      trackCamFocus.current = m.reduced
        ? bay
        : T.MathUtils.lerp(trackCamFocus.current, bay, 1 - Math.exp(-7 * dt));
      const focusBay = trackCamFocus.current;

      const tAnchor = SECTION_ANCHORS.tracks;
      const eAnchor = SECTION_ANCHORS.timeline;
      const rAnchor = SECTION_ANCHORS.registration;

      // Tracks resting camera & aim relative to descending Tracks anchor
      const tracksCamPos = portrait
        ? new T.Vector3(
            tAnchor.x + (focusBay - 2) * 1.1,
            tAnchor.y + (phone ? 0.35 : 0.25),
            tAnchor.z +
              (phone ? (m.trackSelected !== null ? 26.0 : 29.0) : 26.0),
          )
        : new T.Vector3(
            tAnchor.x - 3.8 + (focusBay - 2) * 0.55,
            tAnchor.y + 0.35,
            tAnchor.z + (m.trackSelected !== null ? 19.5 : 21.1),
          );
      const tracksAim = portrait
        ? new T.Vector3(
            tAnchor.x + (focusBay - 2) * 1.1,
            tAnchor.y - 0.15,
            tAnchor.z + 1.6,
          )
        : new T.Vector3(
            tAnchor.x - 3.6 + (focusBay - 2) * 0.65,
            tAnchor.y + 0.05,
            tAnchor.z + 1.6,
          );

      // Time Engine resting camera & aim relative to descending Timeline anchor
      const timelineScale = phone ? 0.56 : portrait ? 0.72 : 0.84;
      const aspect = size.width / Math.max(1, size.height);
      const desktopTimeZ = aspect < 1.5 ? 27.3 : 25.3;
      const timelineCamPos = portrait
        ? new T.Vector3(
            eAnchor.x + 0.95 * timelineScale,
            eAnchor.y + (phone ? 0.45 : 0.4),
            eAnchor.z + (phone ? 29.5 : 25.3),
          )
        : new T.Vector3(
            eAnchor.x - 5.0,
            eAnchor.y + 0.55,
            eAnchor.z + desktopTimeZ,
          );
      const timelineAim = portrait
        ? new T.Vector3(
            eAnchor.x + 0.95 * timelineScale,
            eAnchor.y,
            eAnchor.z + 0.3,
          )
        : new T.Vector3(eAnchor.x - 4.65, eAnchor.y + 0.05, eAnchor.z + 0.3);

      const tPrizeToTracks = smooth(0.995, 1.115, p);
      const tTracksToTime = smooth(1.5, 1.66, p);
      const tTimeToReg = smooth(2.02, 2.28, p);

      const regScale = phone ? 0.58 : portrait ? 0.72 : 0.9;
      let regCamPos: T.Vector3;
      let regAim: T.Vector3;
      if (portrait) {
        const fovRad = T.MathUtils.degToRad(
          (camera as T.PerspectiveCamera).fov || 39,
        );
        const regDist = Math.max(
          12.0,
          (7.8 * regScale) /
            (0.88 * 2 * Math.tan(fovRad * 0.5) * Math.max(0.35, aspect)),
        );
        const portraitPxPerWorld = (size.width * 0.88) / (7.8 * regScale);
        const stageEl = gl.domElement.closest(".stage");
        const overlayEl = stageEl?.querySelector<HTMLElement>(
          ".registration-mobile-overlay",
        );
        const headingEl = overlayEl?.querySelector<HTMLElement>(
          ".registration-heading",
        );
        const headingHeight = headingEl ? headingEl.offsetHeight + 16 : 96;
        const carpetTopViewportPx = (phone ? 68 : 76) + headingHeight + 24;
        const offsetAboveCenterPx = size.height * 0.5 - carpetTopViewportPx;
        const topRollerWorldY = rAnchor.y + (1.95 + 2.38) * regScale;
        const scrollPx = overlayEl ? overlayEl.scrollTop : 0;
        const regAimY =
          topRollerWorldY -
          (offsetAboveCenterPx + scrollPx) / Math.max(10, portraitPxPerWorld);
        regCamPos = new T.Vector3(
          rAnchor.x,
          regAimY + 0.12,
          rAnchor.z + regDist,
        );
        regAim = new T.Vector3(rAnchor.x, regAimY, rAnchor.z + 0.25);
      } else {
        regCamPos = new T.Vector3(
          rAnchor.x - 1.25,
          rAnchor.y + 0.35,
          rAnchor.z + (aspect < 1.5 ? 21.0 : 19.2),
        );
        regAim = new T.Vector3(
          rAnchor.x - 1.05,
          rAnchor.y - 0.65,
          rAnchor.z + 1.6,
        );
      }

      if (tTracksToTime <= 0.001) {
        // Prizes -> Tracks descending diagonal bridge transition
        const bridgePt = parts.prizeToTracks.curve.getPointAt(tPrizeToTracks);
        const arc = Math.sin(tPrizeToTracks * Math.PI);
        camera.position.lerp(tracksCamPos, tPrizeToTracks);
        camera.position.y += arc * 0.65;
        camera.position.z += arc * 1.6;
        aim.lerp(tracksAim, tPrizeToTracks);
        aim.x = mix(aim.x, bridgePt.x, arc * 0.2);
        aim.y = mix(aim.y, bridgePt.y, arc * 0.2);
        aim.z = mix(aim.z, bridgePt.z, arc * 0.16);
      } else if (tTimeToReg <= 0.001) {
        // Tracks -> Time Engine descending diagonal bridge transition
        const bridgePt = parts.tracksToTimeline.curve.getPointAt(tTracksToTime);
        const arc = Math.sin(tTracksToTime * Math.PI);
        camera.position.copy(tracksCamPos).lerp(timelineCamPos, tTracksToTime);
        camera.position.y += arc * 0.75;
        camera.position.z += arc * 1.8;
        aim.copy(tracksAim).lerp(timelineAim, tTracksToTime);
        aim.x = mix(aim.x, bridgePt.x, arc * 0.18);
        aim.y = mix(aim.y, bridgePt.y, arc * 0.18);
        aim.z = mix(aim.z, bridgePt.z, arc * 0.16);
      } else {
        // Time Engine -> Registration descending diagonal bridge handoff
        const bridgePt =
          parts.timelineToRegistration.curve.getPointAt(tTimeToReg);
        const arc = Math.sin(tTimeToReg * Math.PI);
        camera.position.copy(timelineCamPos).lerp(regCamPos, tTimeToReg);
        camera.position.y += arc * 0.75;
        camera.position.z += arc * 1.8;
        aim.copy(timelineAim).lerp(regAim, tTimeToReg);
        aim.x = mix(aim.x, bridgePt.x, arc * 0.18);
        aim.y = mix(aim.y, bridgePt.y, arc * 0.18);
        aim.z = mix(aim.z, bridgePt.z, arc * 0.16);
      }
      if (timelineLocal > 0)
        gl.domElement.dataset.timeFocus = timelineLocal.toFixed(3);
      if (p > 2.01) {
        gl.domElement.dataset.regFeed =
          parts.registration.state.smoothedFeed.toFixed(3);
        gl.domElement.dataset.regFill =
          parts.registration.state.smoothedFill.toFixed(3);
        gl.domElement.dataset.regUnroll =
          parts.registration.state.smoothedUnroll.toFixed(3);
      }
      if (
        Math.abs(trackCamFocus.current - bay) > 0.002 ||
        m.regWorkflow === "validating" ||
        m.regWorkflow === "printing" ||
        (p > 2.01 &&
          (Math.abs(
            parts.registration.state.smoothedFeed -
              (m.regWorkflow === "ready" ? 1 : 0.14),
          ) > 0.004 ||
            Math.abs(
              parts.registration.state.smoothedDrop - regDesiredSpan.current,
            ) > 0.008))
      ) {
        settling = true;
      }
    }
    // After Registration the camera keeps riding a wire: the conduit to the stations.
    if (onward.travel > 0)
      parts.onward.cameraAt(
        onward.travel,
        onward.dwell,
        onward.finale,
        m.reduced,
        camera.position,
        aim,
      );
    const activeView =
      c.registration > 0.35
        ? {
            ...m.view,
            zoom: T.MathUtils.clamp(m.view.zoom, 0.78, 1.32),
            panX: T.MathUtils.clamp(m.view.panX, -2.2, 2.2),
            panY: T.MathUtils.clamp(m.view.panY, -1.4, 1.4),
          }
        : m.view;

    const inspecting = applyInspection(
      camera,
      aim,
      activeView,
      inspection.current,
      dt,
      m.reduced,
    );
    // Keep the atmosphere behind the current view throughout the wire journey.
    parts.magic.root.position.copy(camera.position);
    parts.magic.root.quaternion.copy(camera.quaternion);
    parts.magic.root.translateZ(-15);
    // Two visible mount points connect the physical conduit to the HTML/CSS book spine.
    if (p >= 0.846) {
      camera.updateMatrixWorld();
      const key = [
        size.width,
        size.height,
        p,
        p < 0.94 ? Math.floor(t * 30) : 0,
        ...camera.matrixWorld.elements,
      ].join(":");
      if (key !== bookMountKey.current) {
        bookMountKey.current = key;
        const stage = gl.domElement.closest(".stage");
        const book = stage?.querySelector<HTMLElement>(".brochure-actions");
        const mounts = stage?.querySelector<SVGSVGElement>(".brochure-mounts");
        if (book && mounts) {
          const project = (u: number) => {
            const point = (
              u === 1 ? thread.chainStart.clone() : thread.pointAt(u)
            ).project(camera);
            return {
              x: ((1 + point.x) * size.width) / 2,
              y: ((1 - point.y) * size.height) / 2,
              z: point.z,
            };
          };
          const center = project(0.65);
          const ports = [project(pipeEnd), project(1)];
          const depth = -thread
            .pointAt(0.65)
            .applyMatrix4(camera.matrixWorldInverse).z;
          const visible = depth > 0.2 && ports.every((port) => port.z < 1);
          book.style.visibility = mounts.style.visibility = visible
            ? "visible"
            : "hidden";
          // A camera-facing book at a fixed wire coordinate. Recede as the prize takes focus.
          const scale =
            (14.5 / Math.max(1, depth)) * (1 - 0.68 * smooth(0.912, 0.94, p));
          const half = (book.offsetHeight * scale) / 2;
          book.style.transform = `translate(${center.x}px,${center.y}px) translate(-50%,-50%) scale(${scale})`;
          const width = Math.max(3, book.offsetWidth * scale * 0.014);
          mounts.style.setProperty("--silk-width", width + "px");
          ports.forEach(({ x, y }, i) => {
            const end = center.y + (i === 0 ? half : -half);
            const bend = (y - end) * 0.62;
            const slack = Math.min(
              size.height * 0.13,
              Math.hypot(x - center.x, y - end) * 0.48,
            );
            const gust = m.reduced
              ? 0
              : (1 - smooth(0.912, 0.94, p)) *
                (0.42 * Math.sin(t * 1.7 + i) + 0.16 * Math.sin(t * 2.8 + i));
            mounts.children[i + 2].setAttribute("r", String(width * 0.6));
            const ribbonPath =
              i === 1
                ? `M ${x} ${y} C ${x - (x - center.x) * 0.38} ${y + slack * (0.85 + gust)}, ${center.x + slack * 0.28} ${end - slack * 1.4}, ${center.x} ${end}`
                : `M ${x} ${y} C ${x + slack * (i === 0 ? 1 + gust : -1 + gust)} ${y - slack * 0.32}, ${center.x - slack * (0.65 + gust)} ${end + bend}, ${center.x} ${end}`;
            mounts.children[i].setAttribute("d", ribbonPath);
            mounts.children[i + 2].setAttribute("cx", String(x));
            mounts.children[i + 2].setAttribute("cy", String(y));
          });
        }
      }
    }
    // Attach DOM registration form directly onto carpetSurfaceAnchor in 3D via exact Three.js CSS3D projection
    if (p > 2.0) {
      const stageEl = gl.domElement.closest(".stage");
      const regEl = stageEl?.querySelector<HTMLElement>(".registration-ui");
      if (regEl) {
        const stage3dEl = regEl.querySelector<HTMLElement>(
          ".registration-3d-stage",
        );
        const cam3dEl = regEl.querySelector<HTMLElement>(
          ".registration-3d-camera",
        );
        const panelEl = regEl.querySelector<HTMLElement>(".registration-panel");
        const bodyEl = regEl.querySelector<HTMLElement>(
          ".registration-scroll-body",
        );
        const overlayEl = regEl.querySelector<HTMLElement>(
          ".registration-mobile-overlay",
        );
        camera.updateMatrixWorld();
        parts.registration.carpetSurfaceAnchor.updateMatrixWorld();

        const hostW = gl.domElement.clientWidth || size.width;
        const hostH = gl.domElement.clientHeight || size.height;
        const fovDeg = (camera as T.PerspectiveCamera).fov || 39;
        const fovPx =
          (0.5 / Math.tan(T.MathUtils.degToRad(fovDeg * 0.5))) * hostH;

        const domW = panelEl ? panelEl.offsetWidth : phone ? 356 : 475;
        const domH = bodyEl ? bodyEl.offsetHeight : 380;
        regDomWidth.current = domW;
        const worldPerDomPx = 6.38 / Math.max(240, domW);
        regDesiredSpan.current = T.MathUtils.clamp(
          domH * worldPerDomPx + 0.64,
          4.4,
          18.5,
        );

        // Determine if camera is viewing the front (+Z) side of the 3D carpet surface
        const anchorForward = new T.Vector3(0, 0, 1).transformDirection(
          parts.registration.carpetSurfaceAnchor.matrixWorld,
        );
        const anchorPos = new T.Vector3().setFromMatrixPosition(
          parts.registration.carpetSurfaceAnchor.matrixWorld,
        );
        const isFrontFacing =
          anchorForward.dot(camera.position.clone().sub(anchorPos)) > 0.04;
        const rearView = !isFrontFacing;

        // Clip bottom of DOM cleanly against live bottom roller during entrance unroll animation
        const unrollVal = parts.registration.state.smoothedUnroll;
        const openWorldH = Math.max(
          0,
          2.38 - parts.registration.state.botY - 0.62,
        );
        const availDomPx = openWorldH / worldPerDomPx;
        const clipBottomPx = Math.max(0, Math.round(domH - availDomPx));

        if (stage3dEl && cam3dEl && panelEl) {
          stage3dEl.style.perspective = `${fovPx.toFixed(2)}px`;
          cam3dEl.style.transform = `translate3d(${(hostW * 0.5).toFixed(2)}px,${(hostH * 0.5).toFixed(2)}px,${fovPx.toFixed(2)}px) ${getCameraCSSMatrix(camera.matrixWorldInverse)}`;
          panelEl.style.transform = `${getObjectCSSMatrix(parts.registration.carpetSurfaceAnchor.matrixWorld)} translate(-50%,0%)`;
          if (bodyEl) {
            bodyEl.style.clipPath =
              clipBottomPx > 2
                ? `inset(0px 0px ${clipBottomPx}px 0px)`
                : "none";
          }
        }

        if (portrait && overlayEl) {
          const carpetSlot = overlayEl.querySelector<HTMLElement>(
            ".registration-carpet-slot",
          );
          const machineSlot = overlayEl.querySelector<HTMLElement>(
            ".registration-machine-slot",
          );
          const scaleFactor = phone ? 0.58 : 0.72;
          const aspectVal = size.width / Math.max(1, size.height);
          const fovRad = T.MathUtils.degToRad(fovDeg);
          const pxPerWorld =
            ((size.width * 0.88) / (7.8 * scaleFactor)) *
            (aspectVal > 0 ? 1 : 1);
          void fovRad;
          const carpetSlotPx = Math.max(
            260,
            Math.round(
              parts.registration.state.smoothedDrop * scaleFactor * pxPerWorld +
                28,
            ),
          );
          const machineSlotPx = Math.max(
            230,
            Math.round(5.45 * scaleFactor * pxPerWorld),
          );
          if (carpetSlot) carpetSlot.style.height = `${carpetSlotPx}px`;
          if (machineSlot) machineSlot.style.height = `${machineSlotPx}px`;
        }

        const nextKey = `${unrollVal.toFixed(2)}:${rearView}`;
        if (carpetKey.current !== nextKey) {
          carpetKey.current = nextKey;
          regEl.dataset.rearView = String(rearView);
          regEl.style.setProperty("--unroll", unrollVal.toFixed(3));
        }
      }
    }
    gl.domElement.dataset.moneyOnly = String(
      p >= 0.94 &&
        !parts.magic.root.visible &&
        !dust.root.visible &&
        thread.dustMat.uniforms.opacity.value === 0,
    );
    parts.gates.update(p, camera, warmth);
    if (m.reduced) parts.gates.root.visible = false;
    const coinOrigin = prize.root.localToWorld(new T.Vector3(0, -3.83, 0)),
      coinPointer = new T.Vector3(
        m.pointerX * 2,
        -m.pointerY * 2,
        0.5,
      ).unproject(camera),
      ray = new T.Ray(
        camera.position.clone(),
        coinPointer.sub(camera.position).normalize(),
      ),
      plane = new T.Plane().setFromNormalAndCoplanarPoint(
        camera.getWorldDirection(new T.Vector3()),
        prize.root.position,
      );
    const hit =
      ray.intersectPlane(plane, new T.Vector3()) ?? prize.root.position.clone();
    parts.coins.update(
      t,
      warmth,
      prize.root.position.x,
      smooth(0.945, 0.975, p) * (1 - smooth(1.01, 1.11, p)),

      hit,
      coinOrigin,
      dt,
      m.paused || m.reduced,
      p,
      m.reduced ? 0 : scrollImpulse.current,
      opened,
      chestPhase,
      p >= 0.99 && !m.reduced,
    );
    // The prize's coins stay with the prize once the camera rides on down the conduit.
    if (onward.travel > 0.55) parts.coins.root.visible = false;
    gl.domElement.dataset.coinsVisible = String(parts.coins.root.visible);
    gl.domElement.dataset.coinPointer = hit
      .toArray()
      .map((n) => n.toFixed(2))
      .join(",");

    const onwardBusy = parts.onward.update({
      travel: onward.travel,
      dwell: onward.dwell,
      finale: onward.finale,
      faqPhase: faqPhase(m.after),
      time: t,
      dt,
      animate: !m.paused && !m.reduced,
      reduced: m.reduced,
      pointerX: motion.current.x,
      pointerY: motion.current.y,
      camera,
      work: m.work,
    });
    gl.domElement.dataset.afterTravel = onward.travel.toFixed(3);
    markView(gl, inspection.current);
    const sourceScreen = engine.root.position.clone().project(camera);
    gl.domElement.dataset.sourceScreen = `${sourceScreen.x.toFixed(3)},${sourceScreen.y.toFixed(3)}`;
    gl.domElement.dataset.sourceConnected = String(
      parts.outlet.root.visible && parts.intake.root.visible,
    );
    gl.domElement.dataset.wandVisible = String(parts.weave.root.visible);

    gl.domElement.dataset.wireParameter = travel.toFixed(4);
    gl.domElement.dataset.cameraAnchor = anchor
      .toArray()
      .map((v) => v.toFixed(3))
      .join(",");
    if (Math.abs(warm.current.progress - p) > 0.00001) {
      warm.current.progress = p;
      warm.current.frames = 3;
    }
    gl.domElement.dataset.helixDissolved = String(c.dissolve >= 0.999);
    gl.info.reset();
    parts.composer.render();
    gl.domElement.dataset.drawCalls = String(gl.info.render.calls);
    gl.domElement.dataset.triangles = String(gl.info.render.triangles);
    if (warm.current.frames > 0) {
      warm.current.frames--;
      if (m.visible) state.invalidate();
    }
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
    if ((inspecting || onwardBusy) && m.visible) state.invalidate();
    if (
      m.visible &&
      !m.reduced &&
      (!m.paused || settling || inspecting || formed < 1)
    )
      state.invalidate();
  }, 1);
  return (
    <>
      <hemisphereLight args={["#d4c5ff", "#1c102b", 1.2]} />
      <directionalLight position={[-4, 7, 7]} intensity={1.8} color="#eee7ff" />
      <pointLight
        position={[3, 1, 4]}
        intensity={12}
        color="#b07aff"
        distance={18}
      />
      <pointLight
        position={[5, -2, -2]}
        intensity={10}
        color="#84ffec"
        distance={15}
      />
      <pointLight
        position={[14, 1, 4]}
        intensity={12}
        color="#ffcf92"
        distance={18}
      />
      <primitive
        object={parts.root}
        dispose={null}
        onPointerOver={(e: {
          object: T.Object3D;
          stopPropagation: () => void;
        }) => {
          const index = parts.cards.findIndex((card) => {
            let o: T.Object3D | null = e.object;
            while (o) {
              if (o === card.root) return true;
              o = o.parent;
            }
            return false;
          });
          if (index >= 0) {
            e.stopPropagation();
            model.current.selected = index;
            invalidate();
          }
        }}
        onPointerOut={() => {
          model.current.selected = null;
          invalidate();
        }}
        onClick={(e: { object: T.Object3D; stopPropagation: () => void }) => {
          const index = parts.cards.findIndex((card) => {
            let o: T.Object3D | null = e.object;
            while (o) {
              if (o === card.root) return true;
              o = o.parent;
            }
            return false;
          });
          if (index >= 0) {
            e.stopPropagation();
            onFact(index);
            invalidate();
          }
        }}
      />
    </>
  );
}
export default function Experience(props: Props) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[0.85, typeof window !== "undefined" && innerWidth < 900 ? 1 : 1.25]}
      camera={{ fov: 39, near: 0.1, far: 220 }}
      gl={{
        alpha: false,
        antialias: true,
        powerPreference: "high-performance",
      }}
      onCreated={({ gl }) => {
        gl.info.autoReset = false;
        gl.toneMapping = T.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.72;
        gl.setClearColor("#090914");
      }}
    >
      <Factory {...props} />
    </Canvas>
  );
}
