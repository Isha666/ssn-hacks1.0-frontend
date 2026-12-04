import * as T from "three";
import { random } from "./builders";
// One draw call for the atmospheric motes; all trajectories stay on the GPU.
export function magicField() {
  const rand = random(801),
    geo = new T.BufferGeometry(),
    positions = new Float32Array(6400 * 3),
    seeds = new Float32Array(6400 * 3);
  for (let i = 0; i < 6400; i++) {
    positions.set(
      [(rand() - 0.5) * 39, (rand() - 0.5) * 24, -3 - rand() * 10],
      i * 3,
    );
    seeds.set([rand(), rand(), rand()], i * 3);
  }
  geo.setAttribute("position", new T.BufferAttribute(positions, 3));
  geo.setAttribute("seed", new T.BufferAttribute(seeds, 3));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      progress: { value: 0 },
      ratio: { value: 1 },
      pointer: { value: new T.Vector2() },
      warmth: { value: 0 },
    },
    vertexShader: `attribute vec3 seed;uniform float time,progress,ratio,warmth;uniform vec2 pointer;varying vec3 color;varying float sparkle;void main(){vec3 p=position;float flow=time*(.28+seed.x*.55)+progress*17.;p.y=mod(p.y+12.+flow,24.)-12.;p.x+=sin(p.y*.4+seed.y*6.28+time*.09)*1.2;vec2 d=p.xy-pointer*vec2(15.,10.);float influence=exp(-dot(d,d)*.12);p.xy+=normalize(d+vec2(.001))*influence*1.4;p.xy+=pointer*(.2+seed.z*.6);p.z+=sin(time*.15+seed.z*9.)*.35;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;sparkle=step(.965,seed.x);gl_PointSize=clamp((17.+seed.z*32.+sparkle*55.)*ratio/-v.z,1.2,11.);color=mix(mix(vec3(.3,.82,.88),vec3(.78,.49,1.),seed.y),vec3(1.,.72,.27),warmth*.75);}`,
    fragmentShader: `varying vec3 color;varying float sparkle;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float core=exp(-d*d*34.);float cross=(exp(-abs(p.x)*65.)+exp(-abs(p.y)*65.))*exp(-d*7.);gl_FragColor=vec4(color,(core*.65+cross*sparkle*.22)*.75);}`,
  });
  const root = new T.Points(geo, material);
  root.frustumCulled = false;
  const trails = new Float32Array(32 * 72 * 3);
  for (let lane = 0; lane < 32; lane++) {
    const x = (rand() - 0.5) * 36,
      phase = rand();
    for (let j = 0; j < 72; j++)
      trails.set([x, phase, j / 71], (lane * 72 + j) * 3);
  }
  const trailGeometry = new T.BufferGeometry();
  trailGeometry.setAttribute("position", new T.BufferAttribute(trails, 3));
  const wisps = new T.Points(
    trailGeometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: material.uniforms,
      vertexShader: `uniform float time,progress,ratio;uniform vec2 pointer;varying float alpha;void main(){float tail=position.z;float y=mod(position.y*24.+time*.65+progress*20.,28.)-14.-tail*1.8;float a=y*.45+position.y*16.;vec3 p=vec3(position.x+sin(a)*1.5,y,-5.-position.y*8.);p.xy+=pointer*.8;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(22.*ratio/-v.z,1.,3.);alpha=(1.-tail)*.18;}`,
      fragmentShader: `varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.68,.7,1.,exp(-d*d*24.)*alpha);}`,
    }),
  );
  wisps.frustumCulled = false;
  root.add(wisps);
  return { root, material };
}
export function weaveEntrance(engine: T.Group) {
  engine.updateMatrixWorld(true);
  const samples: T.Vector3[] = [],
    rand = random(912),
    point = new T.Vector3();
  engine.traverse((object) => {
    if (!(object instanceof T.Mesh) || object instanceof T.InstancedMesh)
      return;
    const attr = object.geometry.getAttribute("position");
    if (!attr) return;
    const step = Math.max(1, Math.floor(attr.count / 180));
    for (let i = 0; i < attr.count; i += step) {
      point.fromBufferAttribute(attr, i).applyMatrix4(object.matrixWorld);
      samples.push(point.clone());
    }
  });
  const count = 6500,
    positions = new Float32Array(count * 3),
    seeds = new Float32Array(count * 3),
    geo = new T.BufferGeometry();
  for (let i = 0; i < count; i++) {
    samples[Math.floor(rand() * samples.length)].toArray(positions, i * 3);
    seeds.set([rand(), rand(), rand()], i * 3);
  }
  geo.setAttribute("position", new T.BufferAttribute(positions, 3));
  geo.setAttribute("seed", new T.BufferAttribute(seeds, 3));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { formation: { value: 0 }, ratio: { value: 1 } },
    vertexShader: `attribute vec3 seed;uniform float formation,ratio;varying vec3 c;varying float alpha;void main(){float h=clamp((position.y+5.)/11.,0.,1.);float f=smoothstep(h*.6,h*.6+.32,formation);float a=(h*3.+formation*3.)*6.283+seed.x*.8;vec3 wand=vec3(cos(a)*(2.+seed.y),-5.+formation*11.,sin(a)*(2.+seed.y));vec3 p=mix(wand,position,f);p+=vec3(sin(a*2.),cos(a),sin(a))*(1.-f)*seed.z*.4;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((18.+seed.z*18.)*ratio/-v.z,1.,5.);alpha=(1.-smoothstep(.85,1.,formation))*.8;c=mix(vec3(.65,.4,1.),vec3(.5,1.,.9),seed.x);}`,
    fragmentShader: `varying vec3 c;varying float alpha;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c,exp(-r*r*24.)*alpha);}`,
  });
  const root = new T.Points(geo, material);
  root.frustumCulled = false;
  const formation = { value: 0 },
    height = { value: -100 };
  engine.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    const mats = Array.isArray(object.material)
      ? object.material
      : [object.material];
    object.material = mats.map((source) => {
      const mat: T.Material = source;
      if (mat instanceof T.ShaderMaterial) return mat;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.assembly = formation;
        shader.uniforms.assemblyHeight = height;
        shader.vertexShader =
          "varying float assemblyY;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            `#include <project_vertex>
 vec4 assemblyPosition=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 assemblyPosition=instanceMatrix*assemblyPosition;
 #endif
 assemblyY=(modelMatrix*assemblyPosition).y;`,
          );
        shader.fragmentShader =
          "uniform float assembly,assemblyHeight;varying float assemblyY;\n" +
          shader.fragmentShader.replace(
            "#include <clipping_planes_fragment>",
            "#include <clipping_planes_fragment>\n if(assembly<.999 && assemblyY > assemblyHeight) discard;",
          );
      };
      mat.customProgramCacheKey = () => "woven-assembly";
      return mat;
    });
    if (!Array.isArray(object.material) || mats.length === 1)
      object.material = (object.material as T.Material[])[0];
  });
  const wand = new T.Group();
  const rod = new T.Mesh(
    new T.CylinderGeometry(0.016, 0.026, 0.75, 12),
    new T.MeshPhysicalMaterial({
      color: "#e8def4",
      metalness: 0.85,
      roughness: 0.15,
    }),
  );
  rod.position.y = -0.375;
  wand.add(rod);
  const tip = new T.Mesh(
    new T.IcosahedronGeometry(0.06, 1),
    new T.MeshBasicMaterial({
      color: new T.Color("#ffe7a2").multiplyScalar(3),
    }),
  );
  wand.add(tip);
  const haloGeo = new T.PlaneGeometry(0.65, 0.65),
    haloMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader:
        "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 u;void main(){vec2 p=u-.5;float r=length(p);float c=exp(-r*r*60.);float rays=(exp(-abs(p.x)*100.)+exp(-abs(p.y)*100.))*exp(-r*9.);gl_FragColor=vec4(mix(vec3(.7,.45,1.),vec3(1.,.9,.6),c),c*.9+rays*.45);}",
    });
  wand.add(new T.Mesh(haloGeo, haloMat));
  root.add(wand);
  const trailGeo = new T.BufferGeometry(),
    trailData = new Float32Array(220 * 3);
  for (let i = 0; i < 220; i++) trailData.set([i / 219, rand(), rand()], i * 3);
  trailGeo.setAttribute("position", new T.BufferAttribute(trailData, 3));
  const trail = new T.Points(
    trailGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { formation: formation },
      vertexShader:
        "uniform float formation;varying float alpha;void main(){float f=max(0.,formation-position.x*.15);float a=f*12.566;vec3 p=vec3(cos(a)*2.45,-4.8+f*9.8,sin(a)*2.45);p+=vec3(position.y-.5,position.z-.5,0.)*.15*position.x;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(35./-v.z,1.,5.);alpha=1.-position.x;}",
      fragmentShader:
        "varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.85,.67,1.,exp(-d*d*28.)*alpha*.85);}",
    }),
  );
  trail.frustumCulled = false;
  root.add(trail);
  return { root, material, formation, wand, height };
}
export function umbilical(material: T.Material) {
  const geo = new T.CylinderGeometry(0.045, 0.045, 1, 8, 56, true);
  geo.translate(0, 0.5, 0);
  const root = new T.Mesh(geo, material.clone()),
    start = { value: new T.Vector3() },
    end = { value: new T.Vector3() },
    endDirection = { value: new T.Vector3(0, -1, 0) };
  root.material.onBeforeCompile = (shader) => {
    shader.uniforms.cableStart = start;
    shader.uniforms.cableEnd = end;
    shader.uniforms.cableEndDirection = endDirection;
    shader.vertexShader =
      "uniform vec3 cableStart,cableEnd,cableEndDirection;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `float t=position.y;float length=distance(cableStart,cableEnd);vec3 c1=cableStart+vec3(0.,-length*.35,0.);vec3 c2=cableEnd-cableEndDirection*length*.35;float s=1.-t;vec3 center=s*s*s*cableStart+3.*s*s*t*c1+3.*s*t*t*c2+t*t*t*cableEnd;vec3 tangent=normalize(3.*s*s*(c1-cableStart)+6.*s*t*(c2-c1)+3.*t*t*(cableEnd-c2));vec3 side=normalize(cross(tangent,vec3(0.,0.,1.)));vec3 up=normalize(cross(side,tangent));vec3 transformed=center+side*position.x+up*position.z;`,
      );
  };
  root.material.customProgramCacheKey = () => "continuous-cable";
  root.frustumCulled = false;
  return { root, start, end, endDirection };
}
