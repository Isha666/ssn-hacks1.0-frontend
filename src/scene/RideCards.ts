import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Finishes } from "./builders";
import {
  contact,
  faqCategories,
  faqs,
  submissionSteps,
} from "../content/sections";

/**
 * Glass cards that ride the conduit in the Submission, FAQ and Contact stations.
 * They share the About cards' language (glass body, chrome frame, nebula, opaque
 * ink bed) without touching that section's code.
 */
const W = 3.7,
  H = 2.36,
  TEX_W = 768,
  TEX_H = 490;
const vertex =
  "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const nebulaGLSL = `varying vec2 vUv;uniform float time,hue,power;
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.55+noise(p*2.04)*.27+noise(p*4.1)*.13;}
void main(){vec2 q=abs(vUv-.5)-vec2(.455,.435);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.035;if(d>0.)discard;
vec2 p=vUv*3.;float n=fbm(vec3(p*1.5,time*.05+hue));float m=fbm(vec3(p*3.+n*3.,time*.05));
float streak=pow(max(0.,1.-abs(vUv.y-.78-.08*sin(vUv.x*5.+time*.2+hue)-m*.18)*7.),4.);
vec3 c=.55+.45*cos(vec3(0.,2.,4.)+hue+n*2.);gl_FragColor=vec4(c*(.25+streak*1.1)*power,(.25+streak*.25)*power);}`;

function canvas(w = TEX_W, h = TEX_H) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return { el, c: el.getContext("2d")! };
}
function finish(el: HTMLCanvasElement) {
  const texture = new T.CanvasTexture(el);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
function wrap(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
/** Shared ink bed and eyebrow strip, as on the About fact cards. */
function frame(c: CanvasRenderingContext2D, eyebrow: string, bedTop: number) {
  const bed = c.createLinearGradient(0, bedTop, 0, TEX_H);
  bed.addColorStop(0, "#11101df2");
  bed.addColorStop(1, "#10101b");
  c.fillStyle = bed;
  c.fillRect(13, bedTop, TEX_W - 26, TEX_H - bedTop - 10);
  c.fillStyle = "#151220";
  c.fillRect(27, 20, TEX_W - 70, 46);
  c.shadowColor = "#000";
  c.shadowBlur = 5;
  c.fillStyle = "#ffffff";
  c.font = "500 20px Space";
  c.fillText(eyebrow, 46, 51);
}

export function faqTexture(index: number) {
  const item = faqs[index],
    { el, c } = canvas();
  const category =
    faqCategories.find((x) => x.id === item.category)?.label ?? "";
  frame(
    c,
    `QUESTION ${String(index + 1).padStart(2, "0")} / ${faqs.length} · ${category.toUpperCase()}`,
    196,
  );
  c.fillStyle = "#d9c2ff";
  c.font = "700 118px Syne";
  c.fillText(String(index + 1).padStart(2, "0"), 44, 182);
  c.fillStyle = "#ffffff";
  let size = 50;
  let lines: string[] = [];
  do {
    c.font = `700 ${size}px Syne`;
    lines = wrap(c, item.question, TEX_W - 96);
    size -= 2;
  } while (lines.length > 3 && size > 30);
  lines.forEach((line, i) => c.fillText(line, 46, 262 + i * (size + 12)));
  c.fillStyle = item.pending ? "#ffd28a" : "#b8f3e8";
  c.font = "500 19px Space";
  c.fillText(
    item.pending ? "DETAILS PENDING CONFIRMATION" : "ANSWER BESIDE THE ORACLE",
    46,
    TEX_H - 34,
  );
  return finish(el);
}

export function stepTexture(index: number) {
  const step = submissionSteps[index],
    { el, c } = canvas();
  frame(c, `STEP ${String(index + 1).padStart(2, "0")} · THE UPLINK`, 228);
  c.fillStyle = "#ffffff";
  c.font = "700 112px Syne";
  c.fillText(step.label, 44, 196);
  c.fillStyle = "#f3effb";
  c.font = "400 32px Space";
  c.fillText(step.title, 46, 300);
  c.fillStyle = "#a9f6e6";
  c.font = "500 19px Space";
  c.fillText(
    [
      "GOOGLE ACCOUNT · TEAM LEAD · DEMO SIGN-IN",
      "TITLE · TRACK · PITCH · DESCRIPTION",
      "REPOSITORY · DEMO · VIDEO · DECK",
      "ORIGINAL WORK · RULES · SEAL",
    ][index],
    46,
    TEX_H - 40,
  );
  return finish(el);
}

export const chipLines: [string, string][] = [
  ["EMAIL", contact.email],
  [
    contact.organisers[0].name.toUpperCase(),
    `+91 ${contact.organisers[0].phone.replace(/(\d{5})(\d{5})/, "$1 $2")}`,
  ],
  [
    contact.organisers[1].name.toUpperCase(),
    `+91 ${contact.organisers[1].phone.replace(/(\d{5})(\d{5})/, "$1 $2")}`,
  ],
  ["VENUE", `${contact.venue}, ${contact.city}`],
];
export function chipTexture(index: number) {
  const { el, c } = canvas(768, 200);
  const [label, value] = chipLines[index];
  c.fillStyle = "#0f1020ee";
  c.beginPath();
  c.roundRect(6, 6, 756, 188, 40);
  c.fill();
  c.strokeStyle = "#7ec4ff";
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = "#9fd6ff";
  c.font = "500 26px Space";
  c.fillText(label, 44, 72);
  c.fillStyle = "#ffffff";
  let size = 50;
  do {
    c.font = `700 ${size}px Syne`;
    size -= 2;
  } while (c.measureText(value).width > 690 && size > 24);
  c.fillText(value, 42, 146);
  return finish(el);
}

export interface RideCard {
  root: T.Group;
  nebula: T.ShaderMaterial;
  rim: T.MeshBasicMaterial;
  text: T.MeshBasicMaterial;
  face: T.MeshPhysicalMaterial;
  /** Spring state used by the stations. */
  focus: number;
  focusV: number;
}

/** Geometry shared by every riding card. */
export function cardKit(f: Finishes) {
  const body = new RoundedBoxGeometry(W, H, 0.075, 3, 0.12),
    plane = new T.PlaneGeometry(W - 0.04, H - 0.04),
    rimPlane = new T.PlaneGeometry(W + 0.34, H + 0.34);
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
  round(shape, W + 0.07, H + 0.07, 0.14);
  round(hole, W, H, 0.12);
  shape.holes.push(hole);
  const bezel = new T.ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSize: 0.009,
    bevelThickness: 0.009,
    bevelSegments: 2,
    steps: 1,
  });
  const rimTexture = (() => {
    const { el, c } = canvas(256, 170);
    const g = c.createRadialGradient(128, 85, 40, 128, 85, 128);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.55, "#ffffff55");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 170);
    return finish(el);
  })();
  const make = (texture: T.Texture, hue: number, tint: string): RideCard => {
    const root = new T.Group();
    const face = new T.MeshPhysicalMaterial({
      color: tint,
      metalness: 0.22,
      roughness: 0.16,
      clearcoat: 1,
      envMapIntensity: 0.65,
      transparent: true,
    });
    root.add(new T.Mesh(body, face));
    const chrome = new T.Mesh(bezel, f.chrome);
    chrome.position.z = -0.01;
    root.add(chrome);
    const rim = new T.MeshBasicMaterial({
      map: rimTexture,
      color: "#ffffff",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    });
    const halo = new T.Mesh(rimPlane, rim);
    halo.position.z = -0.06;
    halo.renderOrder = -1;
    root.add(halo);
    const nebula = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 },
        hue: { value: hue },
        power: { value: 1 },
      },
      vertexShader: vertex,
      fragmentShader: nebulaGLSL,
    });
    const neb = new T.Mesh(plane, nebula);
    neb.position.z = 0.041;
    root.add(neb);
    const text = new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const ink = new T.Mesh(plane, text);
    ink.position.z = 0.058;
    root.add(ink);
    root.traverse((o) => (o.raycast = () => {}));
    return { root, nebula, rim, text, face, focus: 0, focusV: 0 };
  };
  return { make };
}

/** Small pill tags that circulate the signal loop. */
export function chipKit() {
  const plane = new T.PlaneGeometry(2.3, 0.6);
  return (texture: T.Texture) => {
    const material = new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const mesh = new T.Mesh(plane, material);
    mesh.renderOrder = 4;
    mesh.raycast = () => {};
    return { mesh, material };
  };
}
