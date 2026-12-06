import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Finishes } from "./builders";
import { mesh, random } from "./builders";
import { clamp, mix, smooth } from "../motion/choreography";
import type {
  RegistrationRecord,
  RegistrationWorkflowStatus,
} from "../content/registration";

const MINT = "#5ffad1";
const GOLD = "#ffbf5e";

export interface ReceiptPreviewData {
  teamName: string;
  leaderName: string;
  trackName: string;
  teamSize: number;
  referenceId: string;
  mode: "live" | "demo";
  paymentStatus: "pending" | "paid" | "cancelled" | "failed";
}

function createGaugeTexture(): T.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, c.width, c.height);

  // Place markings centered on the front (+Z) arc of the cylinder UV
  const cx = c.width * 0.5;
  g.strokeStyle = "rgba(235, 255, 248, 0.85)";
  g.fillStyle = "rgba(235, 255, 248, 0.95)";
  g.textBaseline = "middle";
  g.font = "600 28px Space, sans-serif";

  for (let i = 1; i <= 7; i++) {
    const frac = i / 8;
    const y = c.height * (1 - frac);
    const isMid = i === 4;
    const w = isMid ? 44 : 24;
    g.lineWidth = isMid ? 4 : 2.5;
    g.beginPath();
    g.moveTo(cx - w * 0.5, y);
    g.lineTo(cx + w * 0.5, y);
    g.stroke();
    if (isMid) {
      g.fillText("50%", cx + 32, y + 1);
    }
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function drawReceiptCanvas(
  canvas: HTMLCanvasElement,
  data: ReceiptPreviewData | null,
) {
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext("2d")!;

  // Warm cream thermal paper base with soft roller top shadow
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#e2c8a8");
  bg.addColorStop(0.14, "#f7e9d7");
  bg.addColorStop(0.85, "#f9efe2");
  bg.addColorStop(1, "#ead4ba");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Subtle vertical edge shading for physical paper roundness
  const edge = g.createLinearGradient(0, 0, w, 0);
  edge.addColorStop(0, "rgba(65, 42, 24, 0.14)");
  edge.addColorStop(0.08, "rgba(65, 42, 24, 0)");
  edge.addColorStop(0.92, "rgba(65, 42, 24, 0)");
  edge.addColorStop(1, "rgba(65, 42, 24, 0.16)");
  g.fillStyle = edge;
  g.fillRect(0, 0, w, h);

  g.textAlign = "center";
  g.textBaseline = "middle";
  const cx = w * 0.5;

  if (!data) {
    // Clean idle feed edge before user submits
    g.fillStyle = "#3c3734";
    g.font = "700 44px Syne, sans-serif";
    g.fillText("SSN HACKS 1.0", cx, 240);
    g.strokeStyle = "rgba(40, 36, 34, 0.35)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(150, 340);
    g.lineTo(w - 150, 340);
    g.stroke();
    g.fillStyle = "#5c534c";
    g.font = "600 28px Space, sans-serif";
    g.fillText("PRINTER STANDBY", cx, 430);
    g.font = "500 24px Space, sans-serif";
    g.fillText("COMPLETE TEAM FORM TO PRINT SLIP", cx, 505);
    return;
  }

  // Top branding
  g.fillStyle = "#181920";
  g.font = "700 54px Syne, sans-serif";
  g.fillText("SSN HACKS 1.0", cx, 195);

  // Flanked subtitle: — REGISTRATION SLIP —
  g.font = "600 26px Space, sans-serif";
  g.fillStyle = "#484441";
  g.fillText("REGISTRATION SLIP", cx, 286);
  g.strokeStyle = "rgba(32, 30, 34, 0.45)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(112, 286);
  g.lineTo(275, 286);
  g.moveTo(w - 275, 286);
  g.lineTo(w - 112, 286);
  g.stroke();

  // Team Name hero line fitted with measureText so long names stay crisp
  const teamLabel = data.teamName.trim().toUpperCase() || "REGISTERED TEAM";
  let fontSize = 74;
  while (fontSize > 32) {
    g.font = `700 ${fontSize}px Syne, sans-serif`;
    if (g.measureText(teamLabel).width <= w - 140) break;
    fontSize -= 4;
  }
  g.fillStyle = "#111319";
  g.fillText(teamLabel, cx, 425);

  // Supporting leader / track / size metadata
  g.fillStyle = "#3a3634";
  g.font = "600 26px Space, sans-serif";
  const subMeta = `${data.leaderName.toUpperCase()}  ·  ${data.teamSize}/4 MEMBERS`;
  g.fillText(subMeta.slice(0, 40), cx, 525);

  g.fillStyle = "#534b46";
  g.font = "500 24px Space, sans-serif";
  g.fillText(data.trackName.toUpperCase(), cx, 578);

  // Application preview / mode + reference ID
  g.fillStyle = "#2b2a30";
  g.font = "600 28px Space, sans-serif";
  const statusHead =
    data.mode === "demo"
      ? "APPLICATION PREVIEW · DEMO"
      : "APPLICATION RECORDED";
  g.fillText(statusHead, cx, 675);

  g.fillStyle = "#5a514c";
  g.font = "600 23px Space, sans-serif";
  g.fillText(`REF: ${data.referenceId}`, cx, 735);

  // Status badge pill with clock icon matching storyboard 06-registration.png
  const pillW = 680;
  const pillH = 120;
  const pillX = cx - pillW * 0.5;
  const pillY = 825;
  const radius = 26;
  const isPaid = data.paymentStatus === "paid";
  const strokeCol = isPaid
    ? "#188f69"
    : data.paymentStatus === "failed"
      ? "#b43d48"
      : "#c49438";
  const fillCol = isPaid
    ? "rgba(24, 143, 105, 0.10)"
    : data.paymentStatus === "failed"
      ? "rgba(180, 61, 72, 0.08)"
      : "rgba(196, 148, 56, 0.09)";
  const badgeText =
    data.paymentStatus === "paid"
      ? "PAYMENT CONFIRMED"
      : data.paymentStatus === "cancelled"
        ? "PAYMENT CANCELLED"
        : data.paymentStatus === "failed"
          ? "PAYMENT FAILED"
          : "PAYMENT PENDING";

  g.save();
  g.beginPath();
  g.roundRect(pillX, pillY, pillW, pillH, radius);
  g.fillStyle = fillCol;
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = strokeCol;
  g.stroke();

  // Clock icon on left inside pill
  const iconX = pillX + 94;
  const iconY = pillY + pillH * 0.5;
  g.strokeStyle = "#1e2028";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(iconX, iconY, 27, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(iconX, iconY - 14);
  g.lineTo(iconX, iconY);
  g.lineTo(iconX + 11, iconY + 7);
  g.stroke();

  g.fillStyle = "#181a22";
  g.font = "700 32px Space, sans-serif";
  g.fillText(badgeText, cx + 28, iconY + 2);
  g.restore();

  // Bottom perforated receipt tear footer
  g.strokeStyle = "rgba(40, 36, 34, 0.25)";
  g.setLineDash([10, 12]);
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(90, h - 180);
  g.lineTo(w - 90, h - 180);
  g.stroke();
  g.setLineDash([]);

  g.fillStyle = "#5c534c";
  g.font = "500 22px Space, sans-serif";
  g.fillText(
    data.mode === "demo"
      ? "PREVIEW SLIP · NOT A FINAL CONFIRMATION"
      : "SSN COLLEGE OF ENGINEERING · CHENNAI",
    cx,
    h - 115,
  );
}

export function createRegistration(f: Finishes) {
  const root = new T.Group();
  root.position.set(80, 0, -1.5);

  const machine = new T.Group();
  root.add(machine);

  const chrome = f.chrome.clone();
  chrome.color.set("#d2dbe4");
  chrome.roughness = 0.16;
  chrome.metalness = 0.94;
  chrome.envMapIntensity = 0.9;

  const brushed = f.chrome.clone();
  brushed.color.set("#aeb8c4");
  brushed.roughness = 0.28;
  brushed.metalness = 0.9;

  const copper = new T.MeshStandardMaterial({
    color: "#c78548",
    metalness: 0.9,
    roughness: 0.24,
  });

  const dark = new T.MeshStandardMaterial({
    color: "#0e121a",
    metalness: 0.55,
    roughness: 0.42,
  });

  const mintGlow = f.glow(MINT, 1.3);
  const goldGlow = new T.MeshBasicMaterial({
    color: GOLD,
    toneMapped: false,
  });

  // =========================================================================
  // 1. LEFT CONDUIT INLET + SCULPTURAL WAVY GLASS HALO & CONNECTOR
  // =========================================================================
  const inlet = new T.Vector3(-6.85, 0.92, 0.15);

  // Copper inlet collar & mounting sleeve receiving the cable from Time Engine
  const leftCollar = mesh(
    new T.CylinderGeometry(0.17, 0.21, 0.34, 24),
    copper,
    machine,
    inlet.x + 0.16,
    inlet.y,
    inlet.z,
  );
  leftCollar.rotation.z = Math.PI / 2;
  const leftGlowRing = mesh(
    new T.TorusGeometry(0.19, 0.024, 8, 24),
    mintGlow,
    machine,
    inlet.x + 0.02,
    inlet.y,
    inlet.z,
  );
  leftGlowRing.rotation.y = Math.PI / 2;

  // Sculpted 3D wavy perimeter rail wrapping gently around the glass form zone
  const haloPoints = [
    new T.Vector3(-6.68, 0.92, 0.15),
    new T.Vector3(-6.45, 2.02, 0.28),
    new T.Vector3(-4.55, 1.72, -0.14),
    new T.Vector3(-2.35, 2.08, 0.24),
    new T.Vector3(-1.05, 1.48, 0.08),
    new T.Vector3(-0.95, 0.1, -0.18),
    new T.Vector3(-1.18, -1.78, 0.22),
    new T.Vector3(-3.85, -2.05, -0.12),
    new T.Vector3(-6.28, -1.85, 0.26),
    new T.Vector3(-6.65, -0.45, -0.05),
  ];
  const haloCurve = new T.CatmullRomCurve3(haloPoints, true, "centripetal");
  const haloGlassMat = new T.MeshPhysicalMaterial({
    color: "#b8fff0",
    metalness: 0.18,
    roughness: 0.12,
    clearcoat: 1,
    transparent: true,
    opacity: 0.42,
  });
  mesh(
    new T.TubeGeometry(haloCurve, 128, 0.068, 12, true),
    haloGlassMat,
    machine,
  );

  // Dual-tone glowing perimeter flow shader (mint + subtle amber/gold highlights)
  const haloFlowMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0 },
    },
    vertexShader:
      "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime, uBoost;
      void main() {
        float beam = pow(max(0.0, sin(vUv.y * 3.14159)), 2.2);
        float flow = 0.62 + 0.38 * sin(vUv.x * 24.0 - uTime * (1.8 + uBoost * 3.5));
        float goldMask = pow(max(0.0, sin(vUv.x * 12.566 + 0.8)), 4.0);
        vec3 col = mix(vec3(0.32, 0.98, 0.78), vec3(1.0, 0.75, 0.35), goldMask * 0.72);
        gl_FragColor = vec4(col, beam * flow * (0.68 + uBoost * 0.3));
      }
    `,
  });
  mesh(
    new T.TubeGeometry(haloCurve, 128, 0.036, 8, true),
    haloFlowMat,
    machine,
  );

  // Curved bridge pipe carrying conduit energy from right corner of glass sheet into printer intake
  const panelToPrinterCurve = new T.CatmullRomCurve3([
    new T.Vector3(-1.05, 1.48, 0.08),
    new T.Vector3(-0.35, 0.92, 0.12),
    new T.Vector3(0.28, 0.42, 0.14),
    new T.Vector3(0.95, 0.38, 0.16),
  ]);
  mesh(
    new T.TubeGeometry(panelToPrinterCurve, 40, 0.052, 10, false),
    chrome,
    machine,
  );
  mesh(
    new T.TubeGeometry(panelToPrinterCurve, 40, 0.028, 8, false),
    haloFlowMat,
    machine,
  );

  // =========================================================================
  // 2. RIGHT 3D REGISTRATION MACHINE CHASSIS, ROLLER, GEARS & TANK
  // =========================================================================
  const printer = new T.Group();
  printer.position.set(2.95, -0.45, 0.2);
  printer.rotation.y = -0.32;
  machine.add(printer);

  // Copper shoulder intake coupling mounted to left wall of printer
  const shoulderIntake = mesh(
    new T.CylinderGeometry(0.15, 0.19, 0.32, 22),
    copper,
    printer,
    -2.06,
    0.83,
    -0.04,
  );
  shoulderIntake.rotation.z = Math.PI / 2;

  // 4 machined chrome corner feet + rubberized leveling pads
  for (const fx of [-1.62, 1.62]) {
    for (const fz of [-0.72, 0.72]) {
      mesh(
        new T.CylinderGeometry(0.28, 0.36, 0.24, 24),
        chrome,
        printer,
        fx,
        -1.52,
        fz,
      );
      mesh(
        new T.CylinderGeometry(0.42, 0.46, 0.14, 24),
        chrome,
        printer,
        fx,
        -1.68,
        fz,
      );
      mesh(
        new T.CylinderGeometry(0.45, 0.47, 0.07, 24),
        dark,
        printer,
        fx,
        -1.78,
        fz,
      );
    }
  }

  // Lower structural bedplate & chassis core
  mesh(
    new RoundedBoxGeometry(3.85, 0.46, 2.15, 4, 0.12),
    chrome,
    printer,
    0,
    -1.22,
    0,
  );
  mesh(
    new RoundedBoxGeometry(3.5, 1.48, 1.85, 4, 0.14),
    dark,
    printer,
    0,
    -0.36,
    -0.12,
  );

  // Beveled industrial chrome left & right rounded side shells (extruded profile)
  const cheekShape = new T.Shape();
  cheekShape.moveTo(-1.12, -1.05);
  cheekShape.lineTo(1.12, -1.05);
  cheekShape.absarc(1.12, -0.35, 0.7, -Math.PI / 2, Math.PI / 2, false);
  cheekShape.lineTo(0.85, 0.58);
  cheekShape.quadraticCurveTo(0.1, 0.85, -1.05, 0.56);
  cheekShape.absarc(-1.05, -0.35, 0.91, Math.PI / 2, (Math.PI * 3) / 2, false);
  cheekShape.closePath();

  const cheekGeo = new T.ExtrudeGeometry(cheekShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  cheekGeo.rotateY(Math.PI / 2);

  for (const sx of [-1.96, 1.56]) {
    mesh(cheekGeo, chrome, printer, sx, 0.1, 0);
  }

  // Rear upper chrome arch shell & deck bridge supporting the glass reservoir
  mesh(
    new RoundedBoxGeometry(3.62, 0.62, 1.45, 4, 0.18),
    chrome,
    printer,
    0,
    0.66,
    -0.25,
  );
  // Subtle curved top cowl shroud behind the front roller
  const upperArch = mesh(
    new T.CylinderGeometry(0.68, 0.68, 3.4, 32, 1, false, 0, Math.PI),
    brushed,
    printer,
    0,
    0.45,
    0.05,
  );
  upperArch.rotation.z = Math.PI / 2;

  // Dual glowing golden vent bars on the right flank (exact storyboard signature!)
  const ventGlowMeshes: T.Mesh[] = [];
  for (const vy of [-0.08, -0.28]) {
    const bar = mesh(
      new RoundedBoxGeometry(0.08, 0.085, 0.54, 2, 0.03),
      goldGlow,
      printer,
      2.02,
      vy,
      0.34,
    );
    ventGlowMeshes.push(bar);
  }

  // Front drive roller across paper slot (rotates cleanly with feed distance)
  const roller = new T.Group();
  roller.position.set(0, 0.44, 0.88);
  printer.add(roller);
  const rollerBody = mesh(
    new T.CylinderGeometry(0.42, 0.42, 3.24, 40),
    chrome,
    roller,
  );
  rollerBody.rotation.z = Math.PI / 2;
  // Subtle dark knurl rings along roller so physical spin reads unmistakably
  for (const rx of [-1.2, -0.45, 0.45, 1.2]) {
    const band = mesh(
      new T.TorusGeometry(0.424, 0.014, 8, 36),
      dark,
      roller,
      rx,
      0,
      0,
    );
    band.rotation.y = Math.PI / 2;
  }

  // Internal golden backlit paper slot bar + subtle point light
  const slotBar = mesh(
    new RoundedBoxGeometry(3.16, 0.12, 0.16, 2, 0.04),
    goldGlow,
    printer,
    0,
    0.04,
    0.9,
  );
  ventGlowMeshes.push(slotBar);

  // Visible bronze/gold internal gears mounted inside front cheek recesses
  const gearShape = (teeth: number, radius: number) => {
    const s = new T.Shape();
    const inner = radius * 0.78;
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const r = i % 2 === 0 ? radius : inner;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    return new T.ExtrudeGeometry(s, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
  };
  const internalGears = [
    { x: -1.48, y: -0.2, z: 0.42, r: 0.34, t: 14, dir: 1 },
    { x: 1.44, y: -0.2, z: 0.42, r: 0.34, t: 14, dir: -1 },
  ].map((gCfg) => {
    const cog = mesh(
      gearShape(gCfg.t, gCfg.r),
      copper,
      printer,
      gCfg.x,
      gCfg.y,
      gCfg.z,
    );
    cog.rotation.y = Math.PI / 2;
    cog.userData.dir = gCfg.dir;
    return cog;
  });

  // =========================================================================
  // 3. TOP CYLINDRICAL GLASS TANK WITH 50% MARKINGS & ANIMATED MINT LIQUID
  // =========================================================================
  const tankGroup = new T.Group();
  tankGroup.position.set(0.45, 0.96, -0.2);
  printer.add(tankGroup);

  // Stepped chrome mounting collar
  mesh(
    new T.CylinderGeometry(1.12, 1.18, 0.22, 36),
    chrome,
    tankGroup,
    0,
    0.04,
    0,
  );
  mesh(
    new T.CylinderGeometry(1.04, 1.08, 0.12, 36),
    copper,
    tankGroup,
    0,
    0.18,
    0,
  );

  // Lathe glass bottle silhouette with domed shoulder + machined top cap
  const jarProfile = [
    new T.Vector2(1.04, 0.22),
    new T.Vector2(1.04, 1.48),
    new T.Vector2(1.0, 1.72),
    new T.Vector2(0.84, 1.94),
    new T.Vector2(0.54, 2.08),
    new T.Vector2(0.46, 2.18),
    new T.Vector2(0.46, 2.28),
  ];
  const glassJarMat = new T.MeshPhysicalMaterial({
    color: "#e6fff8",
    metalness: 0.05,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: T.DoubleSide,
  });
  mesh(new T.LatheGeometry(jarProfile, 40), glassJarMat, tankGroup);

  // Top chrome lid cap
  mesh(
    new T.CylinderGeometry(0.58, 0.56, 0.24, 32),
    chrome,
    tankGroup,
    0,
    2.36,
    0,
  );
  mesh(new T.CylinderGeometry(0.5, 0.5, 0.07, 32), dark, tankGroup, 0, 2.24, 0);

  // 50% etched gauge decal on front cylinder face
  const gaugeTex = createGaugeTexture();
  mesh(
    new T.CylinderGeometry(1.055, 1.055, 1.45, 36, 1, true),
    new T.MeshBasicMaterial({
      map: gaugeTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    }),
    tankGroup,
    0,
    0.96,
    0,
  );

  // Dynamic emerald-mint glowing liquid column inside tank (smooth fill shader)
  const liquidMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFill: { value: 0.5 },
      uActive: { value: 0 },
    },
    vertexShader: `
      varying float vHeight;
      varying float vAngle;
      varying vec3 vNormalView;
      uniform float uTime, uFill;
      void main() {
        vHeight = clamp((position.y + 0.72) / 1.44, 0.0, 1.0);
        vAngle = atan(position.z, position.x);
        vec3 p = position;
        float surfaceMask = exp(-abs(vHeight - uFill) * 14.0);
        p.y += sin(position.x * 5.0 + uTime * 2.8) * cos(position.z * 5.0 - uTime * 2.2) * 0.025 * surfaceMask;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying float vHeight;
      varying float vAngle;
      varying vec3 vNormalView;
      uniform float uTime, uFill, uActive;
      void main() {
        if (vHeight > uFill + 0.015) discard;
        float depthGrad = smoothstep(0.0, max(0.08, uFill), vHeight);
        float meniscus = exp(-abs(vHeight - uFill) * 48.0);
        float shimmer = 0.88 + 0.12 * sin(vAngle * 3.0 + vHeight * 8.0 - uTime * 2.4);
        vec3 deepCol = vec3(0.06, 0.56, 0.38);
        vec3 midCol = vec3(0.22, 0.98, 0.72);
        vec3 topCol = vec3(0.68, 1.0, 0.90);
        vec3 col = mix(deepCol, midCol, depthGrad) * shimmer + topCol * meniscus * (1.05 + uActive * 0.45);
        float fresnel = pow(1.0 - abs(vNormalView.z), 1.5);
        float alpha = clamp(0.82 + meniscus * 0.16 + fresnel * 0.14, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  mesh(
    new T.CylinderGeometry(0.92, 0.92, 1.44, 36, 18, false),
    liquidMat,
    tankGroup,
    0,
    0.96,
    0,
  );

  // Rising micro-bubbles inside the green reservoir
  const bubbleCount = 44;
  const bubbleRand = random(911);
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleSeeds = new Float32Array(bubbleCount * 3);
  for (let i = 0; i < bubbleCount; i++) {
    const a = bubbleRand() * Math.PI * 2;
    const r = Math.sqrt(bubbleRand()) * 0.78;
    const h = bubbleRand();
    bubblePos.set([Math.cos(a) * r, h * 1.44, Math.sin(a) * r], i * 3);
    bubbleSeeds.set(
      [bubbleRand(), 0.22 + bubbleRand() * 0.45, bubbleRand()],
      i * 3,
    );
  }
  const bubbleGeo = new T.BufferGeometry();
  bubbleGeo.setAttribute("position", new T.BufferAttribute(bubblePos, 3));
  bubbleGeo.setAttribute("aSeed", new T.BufferAttribute(bubbleSeeds, 3));
  const bubbleMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uFill: { value: 0.5 },
      uRatio: { value: 1 },
    },
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime, uFill, uRatio;
      varying float vVisible;
      void main() {
        float life = fract(aSeed.x + uTime * aSeed.y * 0.45);
        float maxH = max(0.08, uFill) * 1.38;
        vec3 p = vec3(position.x, 0.25 + life * maxH, position.z);
        p.x += sin(uTime * 2.0 + aSeed.z * 6.283) * 0.03;
        vVisible = smoothstep(0.0, 0.15, life) * (1.0 - smoothstep(0.82, 1.0, life));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((16.0 + aSeed.z * 14.0) / -mv.z, 2.0, 6.0) * uRatio;
      }
    `,
    fragmentShader: `
      varying float vVisible;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(0.68, 1.0, 0.88, exp(-d * d * 10.0) * 0.85 * vVisible);
      }
    `,
  });
  tankGroup.add(new T.Points(bubbleGeo, bubbleMat));

  // =========================================================================
  // 4. CURVED TRANSPARENT FLUID PIPES + CHROME RETURN CONDUIT
  // =========================================================================
  const tankOutletPort = new T.Vector3(0.45 - 1.03, 0.96 + 1.15, -0.2);
  const deckInletPort = new T.Vector3(-1.32, 0.84, 0.08);
  const fluidPipeCurve = new T.CatmullRomCurve3([
    tankOutletPort,
    new T.Vector3(-1.15, 2.08, -0.14),
    new T.Vector3(-1.38, 1.65, 0.02),
    deckInletPort,
  ]);
  // Copper elbow collars on glass tube
  const tankPipeCollar = mesh(
    new T.CylinderGeometry(0.14, 0.14, 0.2, 20),
    copper,
    printer,
    tankOutletPort.x + 0.02,
    tankOutletPort.y,
    tankOutletPort.z,
  );
  tankPipeCollar.rotation.z = Math.PI / 2;
  mesh(
    new T.CylinderGeometry(0.15, 0.19, 0.22, 20),
    copper,
    printer,
    deckInletPort.x,
    deckInletPort.y + 0.06,
    deckInletPort.z,
  );

  // Clear outer glass pipe + glowing flowing fluid stream
  mesh(
    new T.TubeGeometry(fluidPipeCurve, 44, 0.125, 16, false),
    glassJarMat,
    printer,
  );
  const pipeFlowMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0 },
    },
    vertexShader:
      "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime, uBoost;
      void main() {
        float beam = pow(max(0.0, sin(vUv.y * 3.14159)), 1.8);
        float surge = 0.55 + 0.45 * sin(vUv.x * 16.0 - uTime * (2.6 + uBoost * 5.0));
        vec3 col = mix(vec3(0.18, 0.96, 0.68), vec3(0.45, 0.98, 1.0), surge * 0.4);
        gl_FragColor = vec4(col, beam * surge * (0.78 + uBoost * 0.22));
      }
    `,
  });
  mesh(
    new T.TubeGeometry(fluidPipeCurve, 44, 0.072, 10, false),
    pipeFlowMat,
    printer,
  );

  // Secondary parallel chrome stabilization pipe
  const returnPipeCurve = new T.CatmullRomCurve3([
    new T.Vector3(0.45 - 1.02, 0.96 + 0.85, -0.22),
    new T.Vector3(-0.98, 1.76, -0.14),
    new T.Vector3(-1.02, 0.86, 0.02),
  ]);
  mesh(
    new T.TubeGeometry(returnPipeCurve, 36, 0.068, 14, false),
    chrome,
    printer,
  );

  // =========================================================================
  // 5. PHYSICAL S-CURVED 3D EMERGING RECEIPT MESH
  // =========================================================================
  const receiptCanvas = document.createElement("canvas");
  receiptCanvas.width = 1024;
  receiptCanvas.height = 1408;
  drawReceiptCanvas(receiptCanvas, null);
  const receiptTexture = new T.CanvasTexture(receiptCanvas);
  receiptTexture.colorSpace = T.SRGBColorSpace;
  receiptTexture.anisotropy = 8;

  const receiptCurve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.34, -0.18), // inside housing behind roller
    new T.Vector3(0, 0.24, 0.94), // emerging straight beneath upper roller
    new T.Vector3(0, -0.54, 1.68), // curving forward and downward
    new T.Vector3(0, -1.86, 2.68), // draping gracefully onto dark glossy table
    new T.Vector3(0, -1.74, 3.55), // soft upward front paper curl
  ]);
  const cols = 18;
  const rows = 44;
  const receiptGeo = new T.BufferGeometry();
  const vertCount = (cols + 1) * (rows + 1);
  const receiptPositions = new Float32Array(vertCount * 3);
  const receiptUvs = new Float32Array(vertCount * 2);
  const receiptIndices: number[] = [];

  for (let j = 0; j <= rows; j++) {
    const vCoord = 1 - j / rows; // row 0 = trailing top inside slot (v=1), row rows = leading tip (v=0)
    for (let i = 0; i <= cols; i++) {
      const idx = j * (cols + 1) + i;
      receiptUvs[idx * 2] = i / cols;
      receiptUvs[idx * 2 + 1] = vCoord;
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      receiptIndices.push(a, c, b, b, c, d);
    }
  }
  receiptGeo.setAttribute(
    "position",
    new T.BufferAttribute(receiptPositions, 3),
  );
  receiptGeo.setAttribute("uv", new T.BufferAttribute(receiptUvs, 2));
  receiptGeo.setIndex(receiptIndices);

  const receiptMat = new T.MeshStandardMaterial({
    map: receiptTexture,
    roughness: 0.78,
    metalness: 0.02,
    side: T.DoubleSide,
  });
  const receiptMesh = new T.Mesh(receiptGeo, receiptMat);
  printer.add(receiptMesh);

  const tmpPt = new T.Vector3();
  const tmpTan = new T.Vector3();
  const tmpRight = new T.Vector3(1, 0, 0);
  const tmpNorm = new T.Vector3();
  const sheetSpan = 0.82;
  const halfWidth = 1.24;

  const updateReceiptGeometry = (
    feed: number,
    ambientTime: number,
    reduced: boolean,
  ) => {
    const fVal = clamp(feed);
    // Feed ranges from faint standby lip (0.14) to full draped slip (0.99)
    const tipS = mix(0.24, 0.99, fVal);
    const pos = receiptGeo.attributes.position as T.BufferAttribute;

    for (let j = 0; j <= rows; j++) {
      const rowFrac = j / rows;
      const rawS = tipS - (1 - rowFrac) * sheetSpan;
      const s = clamp(rawS, 0.015, 1.0);
      receiptCurve.getPointAt(s, tmpPt);
      receiptCurve.getTangentAt(s, tmpTan);
      tmpNorm.crossVectors(tmpRight, tmpTan).normalize();

      // Hide excess unprinted top behind the slot inside chassis cavity cleanly
      if (rawS < 0.12) {
        tmpPt.y -= (0.12 - rawS) * 0.4;
      }

      const breath =
        reduced || fVal < 0.2
          ? 0
          : Math.sin(ambientTime * 1.45 - rowFrac * 1.8) *
            0.022 *
            smooth(0.4, 1, rowFrac);
      const flare = 1 + smooth(0.55, 1, rowFrac) * 0.06;

      for (let i = 0; i <= cols; i++) {
        const uOffset = (i / cols - 0.5) * 2;
        const arch = Math.cos(uOffset * Math.PI * 0.5) * 0.03 * rowFrac;
        const idx = j * (cols + 1) + i;
        pos.setXYZ(
          idx,
          tmpPt.x + uOffset * halfWidth * flare,
          tmpPt.y + tmpNorm.y * (arch + breath),
          tmpPt.z + tmpNorm.z * (arch + breath),
        );
      }
    }
    pos.needsUpdate = true;
    receiptGeo.computeVertexNormals();
  };
  updateReceiptGeometry(0.14, 0, true);

  // =========================================================================
  // 6. OUTGOING SOCKET ON LOWER RIGHT FOR FUTURE CONTACT HANDOFF
  // =========================================================================
  const outletLocalPrinter = new T.Vector3(2.2, -1.48, -0.45);
  const outSocket = mesh(
    new T.CylinderGeometry(0.14, 0.18, 0.28, 20),
    chrome,
    printer,
    outletLocalPrinter.x,
    outletLocalPrinter.y,
    outletLocalPrinter.z,
  );
  outSocket.rotation.z = Math.PI / 2;
  const outRing = mesh(
    new T.TorusGeometry(0.16, 0.022, 8, 22),
    mintGlow,
    printer,
    outletLocalPrinter.x + 0.14,
    outletLocalPrinter.y,
    outletLocalPrinter.z,
  );
  outRing.rotation.y = Math.PI / 2;

  // Subtle dark floor glow pool under the printer + emerging receipt (mint + warm amber)
  const floorPoolMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
    vertexShader:
      "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime, uBoost;
      void main() {
        vec2 q = (vUv - 0.5) * 2.0;
        float r = length(q);
        float mintPool = exp(-r * r * 3.2) * (0.16 + uBoost * 0.08);
        float warmCore = exp(-length(q - vec2(0.0, 0.25)) * 3.8) * (0.2 + uBoost * 0.14);
        vec3 col = vec3(0.14, 0.92, 0.68) * mintPool + vec3(1.0, 0.72, 0.34) * warmCore;
        gl_FragColor = vec4(col * (1.0 - smoothstep(0.65, 1.0, r)), 0.85);
      }
    `,
  });
  const floorPool = mesh(
    new T.PlaneGeometry(14, 10),
    floorPoolMat,
    machine,
    0.8,
    -2.25,
    1.1,
  );
  floorPool.rotation.x = -Math.PI / 2;

  // Lightweight ambient floating mint motes around the Registration stage
  const moteCount = 120;
  const moteRand = random(977);
  const motePos = new Float32Array(moteCount * 3);
  const moteSeed = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos.set(
      [
        (moteRand() - 0.35) * 14,
        (moteRand() - 0.5) * 6.5,
        (moteRand() - 0.5) * 5.0,
      ],
      i * 3,
    );
    moteSeed.set([moteRand(), 0.3 + moteRand() * 0.7, moteRand()], i * 3);
  }
  const moteGeo = new T.BufferGeometry();
  moteGeo.setAttribute("position", new T.BufferAttribute(motePos, 3));
  moteGeo.setAttribute("aSeed", new T.BufferAttribute(moteSeed, 3));
  const moteMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uRatio: { value: 1 } },
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime, uRatio;
      varying float vAlpha;
      void main() {
        vec3 pos = position;
        pos.y += sin(uTime * aSeed.y + aSeed.x * 6.283) * 0.35;
        pos.x += cos(uTime * 0.45 * aSeed.y + aSeed.z * 6.283) * 0.25;
        vAlpha = 0.25 + 0.35 * sin(uTime * 1.1 + aSeed.x * 12.0);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((18.0 + aSeed.z * 18.0) / -mv.z, 1.5, 4.5) * uRatio;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float dist = length(gl_PointCoord - 0.5);
        if (dist > 0.5) discard;
        gl_FragColor = vec4(0.38, 0.98, 0.80, exp(-dist * dist * 12.0) * max(0.0, vAlpha));
      }
    `,
  });
  machine.add(new T.Points(moteGeo, moteMat));

  // Compute outlet relative to machineRoot
  printer.updateMatrixWorld(true);
  const outlet = outletLocalPrinter.clone().applyMatrix4(printer.matrix);

  let currentReceiptKey = "";
  let smoothedFill = 0.24;
  let smoothedFeed = 0.14;
  let lastFeedTick = 0.14;
  let rollerSpin = 0;

  const setReceipt = (data: ReceiptPreviewData | null) => {
    const key = data ? JSON.stringify(data) : "__idle__";
    if (key === currentReceiptKey) return;
    currentReceiptKey = key;
    drawReceiptCanvas(receiptCanvas, data);
    receiptTexture.needsUpdate = true;
  };

  root.visible = false;
  return {
    root,
    machine,
    printer,
    roller,
    internalGears,
    inlet,
    outlet,
    liquidMat,
    bubbleMat,
    pipeFlowMat,
    haloFlowMat,
    floorPoolMat,
    moteMat,
    goldGlow,
    ventGlowMeshes,
    setReceipt,
    updateReceiptGeometry,
    state: {
      get smoothedFill() {
        return smoothedFill;
      },
      set smoothedFill(v: number) {
        smoothedFill = v;
      },
      get smoothedFeed() {
        return smoothedFeed;
      },
      set smoothedFeed(v: number) {
        smoothedFeed = v;
      },
      get lastFeedTick() {
        return lastFeedTick;
      },
      set lastFeedTick(v: number) {
        lastFeedTick = v;
      },
      get rollerSpin() {
        return rollerSpin;
      },
      set rollerSpin(v: number) {
        rollerSpin = v;
      },
    },
  };
}

export interface RegistrationLiveInput {
  completion: number;
  workflow: RegistrationWorkflowStatus;
  record: RegistrationRecord | null;
  feedOverride?: number;
}

export function updateRegistration(
  reg: ReturnType<typeof createRegistration>,
  _local: number,
  globalProgress: number,
  time: number,
  dt: number,
  reduced: boolean,
  scale: number,
  live: RegistrationLiveInput,
  pixelRatio: number,
) {
  const visible = globalProgress > 2.01;
  reg.root.visible = visible;
  if (!visible) return;

  reg.root.position.set(80, 0, -1.5);
  const entry = smooth(2.03, 2.24, globalProgress);
  reg.machine.scale.setScalar(scale);
  reg.machine.rotation.y = (1 - entry) * -0.04;

  const activeBoost =
    live.workflow === "validating"
      ? 0.65
      : live.workflow === "printing"
        ? 1.0
        : 0;
  const targetFill =
    live.workflow === "ready" || live.workflow === "printing"
      ? 0.96
      : clamp(0.18 + live.completion * 0.78, 0.18, 0.96);

  reg.state.smoothedFill = reduced
    ? targetFill
    : T.MathUtils.lerp(
        reg.state.smoothedFill,
        targetFill,
        1 - Math.exp(-5.5 * dt),
      );

  const targetFeed =
    live.feedOverride !== undefined
      ? live.feedOverride
      : live.workflow === "validating"
        ? 0.08
        : live.workflow === "printing" || live.workflow === "ready"
          ? 1.0
          : 0.14;

  if (reduced) {
    reg.state.smoothedFeed = targetFeed;
  } else {
    // Physical ~1 second roller emergence (speed ~0.95/sec during printing, smooth return otherwise)
    const diff = targetFeed - reg.state.smoothedFeed;
    const rate = live.workflow === "printing" ? 0.94 : 2.8;
    if (Math.abs(diff) <= rate * dt) reg.state.smoothedFeed = targetFeed;
    else reg.state.smoothedFeed += Math.sign(diff) * rate * dt;
  }

  // Update canvas slip preview when submission data exists
  if (live.record) {
    reg.setReceipt({
      teamName: live.record.teamName,
      leaderName: live.record.leaderName,
      trackName: live.record.trackName,
      teamSize: live.record.teamSize,
      referenceId: live.record.referenceId,
      mode: live.record.mode,
      paymentStatus: live.record.paymentStatus,
    });
  } else {
    reg.setReceipt(null);
  }

  // Match roller angular displacement accurately to physical paper feed (angle = distance / r)
  const deltaFeed = reg.state.smoothedFeed - reg.state.lastFeedTick;
  reg.state.lastFeedTick = reg.state.smoothedFeed;
  reg.state.rollerSpin += (deltaFeed * 4.1) / 0.42;
  if (
    !reduced &&
    (live.workflow === "validating" || live.workflow === "printing")
  ) {
    reg.state.rollerSpin += dt * (live.workflow === "printing" ? 1.8 : 2.8);
  }
  reg.roller.rotation.x = reg.state.rollerSpin;

  reg.internalGears.forEach((cog) => {
    const dir = cog.userData.dir as number;
    cog.rotation.z =
      (reg.state.rollerSpin * 0.65 + (reduced ? 0 : time * 0.25)) * dir;
  });

  // Animate tank liquid, bubbles, conduit pulses & golden output slot lighting
  const animT = reduced ? 0 : time;
  reg.liquidMat.uniforms.uTime.value = animT;
  reg.liquidMat.uniforms.uFill.value = reg.state.smoothedFill;
  reg.liquidMat.uniforms.uActive.value = activeBoost;

  reg.bubbleMat.uniforms.uTime.value = animT;
  reg.bubbleMat.uniforms.uFill.value = reg.state.smoothedFill;
  reg.bubbleMat.uniforms.uRatio.value = pixelRatio;

  reg.pipeFlowMat.uniforms.uTime.value = animT;
  reg.pipeFlowMat.uniforms.uBoost.value = activeBoost;

  reg.haloFlowMat.uniforms.uTime.value = animT;
  reg.haloFlowMat.uniforms.uBoost.value = activeBoost;

  reg.floorPoolMat.uniforms.uTime.value = animT;
  reg.floorPoolMat.uniforms.uBoost.value = activeBoost;

  reg.moteMat.uniforms.uTime.value = animT;
  reg.moteMat.uniforms.uRatio.value = pixelRatio;

  // Golden side indicator vents & internal slot glow brighten cleanly when printing
  const goldPulse = reduced
    ? 1.0
    : 0.92 + 0.08 * Math.sin(animT * 2.2) + activeBoost * 0.28;
  reg.goldGlow.color.set("#ffbf5e").multiplyScalar(goldPulse);

  reg.updateReceiptGeometry(reg.state.smoothedFeed, animT, reduced);
  reg.root.updateMatrixWorld(true);
}
