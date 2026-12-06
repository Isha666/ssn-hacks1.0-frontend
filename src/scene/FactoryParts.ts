import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import type { Finishes } from "./builders";
import { mesh, random } from "./builders";
import glyphs from "./prizeGlyphs.json";
export const noiseGLSL = `float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}float fbm(vec3 p){return noise(p)*.55+noise(p*2.04)*.27+noise(p*4.1)*.13;}`;
const vertex =
  "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
export function atmosphere() {
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      aspect: { value: 1 },
      warmth: { value: 0 },
      mint: { value: 0 },
    },
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: `varying vec2 vUv;uniform float time,aspect,warmth,mint;${noiseGLSL}void main(){vec2 p=vUv;float n=fbm(vec3(p*vec2(aspect,1.)*3.,time*.018));vec3 baseNavy=vec3(.019,.018,.04);vec3 regMintBase=vec3(.014,.032,.038);vec3 c=mix(mix(baseNavy,vec3(.083,.049,.022),warmth),regMintBase,mint);float g=exp(-length((p-vec2(.87,.23))*vec2(2.,1.5))*3.);float h=exp(-length((p-vec2(.1,.1))*vec2(1.5,2.))*3.);vec3 gCol=mix(mix(vec3(.12,.035,.22),vec3(.35,.193,.065),warmth),vec3(.02,.24,.18),mint);vec3 hCol=mix(mix(vec3(.015,.12,.13),vec3(.23,.119,.039),warmth),vec3(.04,.18,.16),mint);c+=gCol*g*(.5+n)+hCol*h*(.4+n);float cloud=pow(max(0.,n-.3),3.)*.2;c+=mix(vec3(.1,.06,.18),vec3(.04,.16,.13),mint)*cloud;gl_FragColor=vec4(c,1.);}`,
  });
  const root = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  root.frustumCulled = false;
  root.renderOrder = -100;
  return { root, material };
}
export function reflectiveFloor() {
  const root = new T.Group(),
    floor = new Reflector(new T.PlaneGeometry(70, 70), {
      textureWidth: 768,
      textureHeight: 512,
      color: 0x514260,
      clipBias: 0.003,
    });
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4.55;
  const floorMaterial = floor.material as T.ShaderMaterial;
  floorMaterial.transparent = true;
  floorMaterial.depthWrite = false;
  floorMaterial.vertexShader = floorMaterial.vertexShader
    .replace("varying vec4 vUv;", "varying vec4 vUv; varying vec3 vWorld;")
    .replace(
      "vUv = textureMatrix * vec4( position, 1.0 );",
      "vUv = textureMatrix * vec4( position, 1.0 ); vWorld=(modelMatrix*vec4(position,1.)).xyz;",
    );
  floorMaterial.fragmentShader = floorMaterial.fragmentShader
    .replace("varying vec4 vUv;", "varying vec4 vUv; varying vec3 vWorld;")
    .replace(
      "blendOverlay( base.rgb, color ), 1.0",
      "blendOverlay( base.rgb, color ), exp(-length(vWorld.xz)*.12)*.25",
    );
  root.add(floor);
  const mist = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, warmth: { value: 0 }, mint: { value: 0 } },
    vertexShader: vertex,
    fragmentShader: `varying vec2 vUv;uniform float time,warmth,mint;${noiseGLSL}void main(){vec2 p=(vUv-.5)*2.;float n=fbm(vec3(p*7.,time*.025));float glow=exp(-length(p*vec2(.8,3.))*3.)*.25;vec3 c=mix(vec3(.4,.1,.9),vec3(.1,.6,.7),smoothstep(-.4,.5,p.x));c=mix(c,vec3(.8,.32,.04),warmth*.7);c=mix(c,vec3(.12,.85,.62),mint*.78);gl_FragColor=vec4(c,glow*(n+.25));}`,
  });
  mesh(new T.PlaneGeometry(35, 35), mist, root, 0, -4.52, 0).rotation.x =
    -Math.PI / 2;
  return { root, floor, mist };
}
export function sculptureDust(
  spiral: T.Group,
  count: number,
  curve: T.CatmullRomCurve3,
) {
  const rand = random(461),
    geo = new T.BufferGeometry(),
    positions = new Float32Array(count * 3),
    destinations = new Float32Array(count * 3),
    data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const geometry = (spiral.children[i % 3] as T.Mesh).geometry,
      attr =
        geometry.morphAttributes.position?.[0] ?? geometry.attributes.position,
      index = Math.floor(rand() * attr.count);
    positions.set(
      [attr.getX(index), attr.getY(index), attr.getZ(index)],
      i * 3,
    );
    const angle = rand() * Math.PI * 2,
      radius = 2 + rand() * 4;
    destinations.set(
      [Math.cos(angle) * radius, (rand() - 0.5) * 8, Math.sin(angle) * radius],
      i * 3,
    );
    data.set([rand(), rand(), rand()], i * 3);
  }
  geo.setAttribute("position", new T.BufferAttribute(positions, 3));
  geo.setAttribute("destination", new T.BufferAttribute(destinations, 3));
  geo.setAttribute("data", new T.BufferAttribute(data, 3));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      spread: { value: 0 },
      drawHead: { value: 0 },
      path: {
        value: Array.from({ length: 96 }, (_, i) => curve.getPointAt(i / 95)),
      },
      scroll: { value: 0 },
      gather: { value: 0 },
      opacity: { value: 0 },
      ratio: { value: 1 },
    },
    vertexShader: `attribute vec3 destination,data;uniform float time,spread,gather,ratio,scroll,drawHead;uniform vec3 path[96];varying vec3 c;varying float alpha;void main(){float id=fract(data.x+time*.06)*drawHead*94.;int k=int(id);vec3 target=mix(path[k],path[k+1],fract(id));vec3 p=mix(mix(position,destination,spread),target,gather);float lift=fract(data.z+time*.065+scroll*.8);p+=vec3(sin(data.x*20.+lift*4.)*.4,lift*2.8,cos(data.x*20.+lift*4.)*.4)*smoothstep(.72,1.,data.y)*(1.-gather);p+=vec3(sin(time*.3+data.x*20.),cos(time*.3+data.y*20.),sin(time*.2+data.z*20.))*.12*spread;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((10.+data.x*15.)/-v.z,1.,4.)*ratio;c=mix(vec3(.75,.6,.95),vec3(.4,.85,.8),data.y);alpha=.3+data.z*.7;}`,
    fragmentShader:
      "varying vec3 c;varying float alpha;uniform float opacity;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c,exp(-d*d*12.)*alpha*opacity);}",
  });
  return { root: new T.Points(geo, material), material };
}
export function prizeMechanism(f: Finishes) {
  const root = new T.Group(),
    letters: T.Group[] = [],
    drops: { payload: T.Group; wire: T.Mesh; length: number }[] = [],
    colliders: {
      anchor: number;
      length: number;
      width: number;
      height: number;
      mass: number;
    }[] = [];
  const frame = f.chrome.clone();
  frame.color.set("#c5c2ce");
  frame.roughness = 0.3;
  frame.envMapIntensity = 0.65;
  const gold = new T.MeshPhysicalMaterial({
      color: "#fff0c8",
      emissive: "#ffe0a1",
      emissiveIntensity: 0.19,
      metalness: 0.82,
      roughness: 0.3,
      clearcoat: 1,
      envMapIntensity: 0.65,
    }),
    side = new T.MeshStandardMaterial({
      color: "#e4b86d",
      metalness: 0.9,
      roughness: 0.25,
    }),
    amber = f.glow("#ffbf30", 3.0);
  const amount = "₹70,000",
    data = glyphs as Record<
      string,
      { d: string; advance: number; units: number }
    >,
    total = [...amount].reduce(
      (sum, char) => sum + data[char].advance / data[char].units,
      0,
    ),
    scale = 9.25 / total;
  let advance = -4.625;
  for (const [i, char] of [...amount].entries()) {
    const glyph = data[char],
      width = (glyph.advance / glyph.units) * scale;
    const parsed = new SVGLoader().parse(
      `<svg xmlns="http://www.w3.org/2000/svg"><path d="${glyph.d}" fill="#ffffff" fill-rule="evenodd"/></svg>`,
    );
    const pivot = new T.Group();
    pivot.position.set(advance + width * 0.5, 3.55, 0);
    root.add(pivot);
    const payload = new T.Group();
    pivot.add(payload);
    const geometries: T.ExtrudeGeometry[] = [];
    for (const path of parsed.paths)
      for (const shape of SVGLoader.createShapes(path))
        geometries.push(
          new T.ExtrudeGeometry(shape, {
            depth: glyph.units * 0.22,
            bevelEnabled: true,
            bevelThickness: glyph.units * 0.025,
            bevelSize: glyph.units * 0.012,
            bevelSegments: 3,
            steps: 1,
            curveSegments: 10,
          }),
        );
    const bounds = new T.Box3();
    for (const geo of geometries) {
      geo.computeBoundingBox();
      bounds.union(geo.boundingBox!);
    }
    const sx = scale / glyph.units,
      sy = char === "," ? sx * 1.3 : 2.1 / (bounds.max.y - bounds.min.y);
    for (const geo of geometries) {
      geo.scale(sx, sy, sx);
      geo.translate(
        -width * 0.5,
        char === "," ? -3.1 : -1.05 - bounds.max.y * sy,
        0,
      );
      payload.add(new T.Mesh(geo, [gold, side]));
    }
    const box = new T.Box3();
    for (const geo of geometries) {
      geo.computeBoundingBox();
      box.union(geo.boundingBox!);
    }
    const wireLength = Math.max(0.1, -box.max.y);
    const wire = mesh(
      new T.CylinderGeometry(0.012, 0.012, wireLength, 8),
      frame,
      pivot,
      0,
      -wireLength / 2,
      0,
    );
    mesh(
      new T.CylinderGeometry(0.045, 0.045, 0.095, 10),
      gold,
      payload,
      0,
      -wireLength,
      0,
    );
    colliders.push({
      anchor: pivot.position.x,
      length: -(box.min.y + box.max.y) / 2,
      width: box.max.x - box.min.x,
      height: box.max.y - box.min.y,
      mass: char === "," ? 0.25 : 1,
    });
    letters.push(pivot);
    drops.push({ payload, wire, length: wireLength });
    advance += width;
    mesh(
      new T.SphereGeometry(0.025, 8, 6),
      amber,
      root,
      advance - width * 0.5,
      3.55,
      0.04,
    );
    if (i === 2) continue;
  }
  // The numerals are held by an actual frame with rounded shoulders and anchored feet.
  const arch = new T.CatmullRomCurve3(
    [
      new T.Vector3(-4.95, -4, 0),
      new T.Vector3(-4.95, 2.9, 0),
      new T.Vector3(-4.75, 3.65, 0),
      new T.Vector3(-4.2, 3.8, 0),
      new T.Vector3(4.2, 3.8, 0),
      new T.Vector3(4.75, 3.65, 0),
      new T.Vector3(4.95, 2.9, 0),
      new T.Vector3(4.95, -4, 0),
    ],
    false,
    "centripetal",
  );
  mesh(new T.TubeGeometry(arch, 120, 0.16, 12, false), frame, root);
  const topRail = mesh(
    new RoundedBoxGeometry(8.8, 0.6, 0.6, 4, 0.12),
    frame,
    root,
    0,
    3.7,
    0,
  );
  topRail.geometry.computeVertexNormals();
  for (const x of [-4.95, 4.95]) {
    mesh(new T.CylinderGeometry(0.53, 0.58, 0.14, 32), gold, root, x, -4.0, 0);
    mesh(new T.CylinderGeometry(0.4, 0.44, 0.32, 32), frame, root, x, -3.78, 0);
    mesh(new T.CylinderGeometry(0.19, 0.25, 0.34, 24), gold, root, x, -3.45, 0);
    const trim = mesh(
      new T.TorusGeometry(0.42, 0.016, 6, 48),
      amber,
      root,
      x,
      -3.82,
      0,
    );
    trim.rotation.x = Math.PI / 2;
  }
  mesh(new T.CylinderGeometry(1.0, 1.0, 0.78, 64), frame, root, 0, 3.65, 0.05);
  const rim = mesh(
    new T.TorusGeometry(1.0, 0.026, 8, 64),
    amber,
    root,
    0,
    3.36,
    0.05,
  );
  rim.rotation.x = Math.PI / 2;
  for (const x of [-2.9, 2.9])
    mesh(new T.BoxGeometry(1.2, 0.026, 0.02), amber, root, x, 3.73, 0.25);
  mesh(new T.CylinderGeometry(1.75, 1.85, 0.35, 64), frame, root, 0, -3.85, 0);
  mesh(new T.CylinderGeometry(1.72, 1.72, 0.025, 64), side, root, 0, -3.65, 0);
  const baseGlow = mesh(
    new T.TorusGeometry(1.8, 0.018, 8, 80),
    amber,
    root,
    0,
    -3.91,
    0,
  );
  baseGlow.rotation.x = Math.PI / 2;
  const lids = [1, -1].map((sign) => {
    const hinge = new T.Group();
    hinge.position.set(sign * 1.7, -3.61, 0);
    root.add(hinge);
    const geo = new T.CylinderGeometry(
      1.7,
      1.7,
      0.11,
      48,
      1,
      false,
      sign === 1 ? 0 : Math.PI,
      Math.PI,
    );
    geo.translate(-sign * 1.7, 0, 0);
    mesh(geo, frame, hinge);
    const lipCurve = new T.CatmullRomCurve3(
      Array.from({ length: 33 }, (_, i) => {
        const a = (i / 32) * Math.PI;
        return new T.Vector3(
          sign * 1.7 * Math.sin(a) - sign * 1.7,
          0.065,
          1.7 * Math.cos(a),
        );
      }),
    );
    mesh(new T.TubeGeometry(lipCurve, 48, 0.018, 7, false), amber, hinge);
    return hinge;
  });
  const laurel = new T.Group();
  root.add(laurel);
  laurel.scale.set(1.6, 1.3, 1);
  laurel.position.y = 1.08;
  const leafFinish = new T.MeshPhysicalMaterial({
    color: "#d8d2e2",
    metalness: 0.7,
    roughness: 0.24,
    clearcoat: 1,
    envMapIntensity: 1.1,
  });
  for (const sign of [-1, 1]) {
    const branch = new T.CatmullRomCurve3([
      new T.Vector3(0, -3.6, 0),
      new T.Vector3(sign * 0.7, -2.8, 0),
      new T.Vector3(sign * 1.3, -1.75, -0.1),
    ]);
    mesh(new T.TubeGeometry(branch, 36, 0.025, 7, false), gold, laurel);
    for (let i = 0; i < 5; i++) {
      const shape = new T.Shape();
      shape.moveTo(0, 0);
      shape.bezierCurveTo(0.45, 0.1, 0.65, 0.6, 0.23, 1.1);
      shape.bezierCurveTo(0.12, 0.7, -0.22, 0.38, 0, 0);
      const geo = new T.ExtrudeGeometry(shape, {
        depth: 0.035,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.018,
        bevelSegments: 2,
        curveSegments: 14,
      });
      const leaf = new T.Mesh<T.BufferGeometry>(geo, [leafFinish, side]);
      laurel.add(leaf);
      leaf.position.set(
        sign * (0.12 + i * 0.22),
        -3.5 + i * 0.32,
        Math.sin(i) * 0.08,
      );
      leaf.scale.set(sign * (1 - i * 0.07), 1 - i * 0.06, 1);
      const position = geo.getAttribute("position") as T.BufferAttribute;
      for (let j = 0; j < position.count; j++)
        position.setZ(
          j,
          position.getZ(j) +
            0.22 * Math.sin((position.getY(j) * Math.PI) / 1.1),
        );
      position.needsUpdate = true;
      geo.deleteAttribute("normal");
      geo.deleteAttribute("uv");
      const smoothLeaf = mergeVertices(geo, 0.0001);
      smoothLeaf.computeVertexNormals();
      leaf.geometry = smoothLeaf;
      geo.dispose();
      leaf.rotation.set(0.12, sign * 0.45, sign * (-0.65 + i * 0.12));
    }
  }
  // Recessed amber lighting sits inside the silver chassis, rather than tinting it gold.
  mesh(
    new T.CylinderGeometry(0.86, 0.86, 0.16, 64),
    amber,
    root,
    0,
    3.22,
    0.05,
  );
  mesh(new T.CylinderGeometry(0.7, 0.82, 0.12, 48), frame, root, 0, 3.09, 0.05);
  mesh(
    new RoundedBoxGeometry(8.5, 0.035, 0.04, 2, 0.015),
    amber,
    root,
    0,
    1.27,
    -0.22,
  );
  mesh(
    new T.CylinderGeometry(0.045, 0.045, 8.7, 12),
    side,
    root,
    0,
    1.27,
    -0.25,
  ).rotation.z = Math.PI / 2;
  for (const x of [-4.95, 4.95]) {
    mesh(
      new RoundedBoxGeometry(0.035, 6.5, 0.035, 2, 0.012),
      amber,
      root,
      x,
      -0.13,
      0.16,
    );
    for (const y of [-3.7, 2.9])
      mesh(
        new T.TorusGeometry(0.18, 0.022, 8, 32),
        amber,
        root,
        x,
        y,
        0.06,
      ).rotation.x = Math.PI / 2;
  }
  // A visible input socket joins the conduit to the left shoulder.
  mesh(
    new T.CylinderGeometry(0.14, 0.14, 0.24, 24),
    frame,
    root,
    -4.95,
    3.8,
    0,
  );
  mesh(
    new T.TorusGeometry(0.13, 0.025, 8, 32),
    amber,
    root,
    -4.95,
    3.93,
    0,
  ).rotation.x = Math.PI / 2;
  // A matching outgoing socket on the right pedestal foot continues the conduit toward Tracks.
  const outletSocket = mesh(
    new T.CylinderGeometry(0.12, 0.14, 0.24, 24),
    frame,
    root,
    5.06,
    -3.72,
    0,
  );
  outletSocket.rotation.z = Math.PI / 2;
  const outletRing = mesh(
    new T.TorusGeometry(0.12, 0.022, 8, 32),
    amber,
    root,
    5.18,
    -3.72,
    0,
  );
  outletRing.rotation.y = Math.PI / 2;
  const light = new T.PointLight("#ffd199", 16, 14, 2);
  light.position.set(0, 2.2, 3);

  root.add(light);
  const pedestalLight = new T.PointLight("#ffbb27", 1.5, 5, 2);
  pedestalLight.position.set(0, -3.5, 0.5);
  root.add(pedestalLight);
  return {
    root,
    letters,
    drops,
    gold,
    side,
    colliders,
    lids,
    laurel,
    outletLocal: new T.Vector3(5.18, -3.72, 0),
  };
}
