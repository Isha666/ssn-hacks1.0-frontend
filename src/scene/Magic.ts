import * as T from "three";
import { random } from "./builders";
// One draw call for the atmospheric motes; all trajectories stay on the GPU.
export function magicField() {
  const rand = random(801),
    geo = new T.BufferGeometry(),
    positions = new Float32Array(2400 * 3),
    seeds = new Float32Array(2400 * 3);
  for (let i = 0; i < 2400; i++) {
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
    },
    vertexShader: `attribute vec3 seed;uniform float time,progress,ratio;varying vec3 color;void main(){vec3 p=position;p.y=mod(p.y+12.+time*(.12+seed.x*.22)+progress*12.,24.)-12.;p.x+=sin(p.y*.35+seed.y*6.28+progress*5.)*.65;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((10.+seed.z*20.)*ratio/-v.z,1.2,4.2);color=mix(vec3(.44,.86,.85),vec3(.7,.47,1.),seed.y);}`,
    fragmentShader: `varying vec3 color;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(color,exp(-r*r*26.)*.56);}`,
  });
  const root = new T.Points(geo, material);
  root.frustumCulled = false;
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
  const formation = { value: 0 };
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
        shader.vertexShader =
          "varying float assemblyY;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            "#include <project_vertex>\n assemblyY=(modelMatrix*vec4(transformed,1.)).y;",
          );
        shader.fragmentShader =
          "uniform float assembly;varying float assemblyY;\n" +
          shader.fragmentShader.replace(
            "#include <clipping_planes_fragment>",
            "#include <clipping_planes_fragment>\n if(assembly<.999 && assemblyY > -6.+assembly*14.) discard;",
          );
      };
      mat.customProgramCacheKey = () => "woven-assembly";
      return mat;
    });
    if (!Array.isArray(object.material) || mats.length === 1)
      object.material = (object.material as T.Material[])[0];
  });
  return { root, material, formation };
}
export function umbilical(material: T.Material) {
  const geo = new T.CylinderGeometry(0.045, 0.045, 1, 8, 56, true);
  geo.translate(0, 0.5, 0);
  const root = new T.Mesh(geo, material.clone()),
    start = { value: new T.Vector3() },
    end = { value: new T.Vector3() };
  root.material.onBeforeCompile = (shader) => {
    shader.uniforms.cableStart = start;
    shader.uniforms.cableEnd = end;
    shader.vertexShader =
      "uniform vec3 cableStart,cableEnd;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `float t=position.y;vec3 mid=(cableStart+cableEnd)*.5+vec3(-.65,0.,.45);vec3 center=(1.-t)*(1.-t)*cableStart+2.*(1.-t)*t*mid+t*t*cableEnd;vec3 tangent=normalize(2.*(1.-t)*(mid-cableStart)+2.*t*(cableEnd-mid));vec3 side=normalize(cross(tangent,vec3(0.,0.,1.)));vec3 up=normalize(cross(side,tangent));vec3 transformed=center+side*position.x+up*position.z;`,
      );
  };
  root.material.customProgramCacheKey = () => "continuous-cable";
  root.frustumCulled = false;
  return { root, start, end };
}
