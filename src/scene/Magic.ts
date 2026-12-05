import * as T from "three";
import { random } from "./builders";
const readingGLSL = `float readingOpacity(vec4 clip,float phase,float edge){vec2 q=clip.xy/clip.w;float area=(1.-smoothstep(edge-.1,edge+.1,q.x))*smoothstep(-.55,-.4,q.y)*(1.-smoothstep(.65,.78,q.y));float readingPhase=smoothstep(.77,.82,phase)*(1.-smoothstep(.9,.935,phase));return 1.-area*readingPhase*.65;}`;
// One draw call for the atmospheric motes; all trajectories stay on the GPU.
export function magicField() {
  const rand = random(801),
    geo = new T.BufferGeometry(),
    positions = new Float32Array(1800 * 3),
    seeds = new Float32Array(1800 * 3);
  for (let i = 0; i < 1800; i++) {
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
    blending: T.NormalBlending,
    uniforms: {
      time: { value: 0 },
      progress: { value: 0 },
      ratio: { value: 1 },
      pointer: { value: new T.Vector2() },
      warmth: { value: 0 },
      readingEdge: { value: 0.15 },
    },
    vertexShader: `attribute vec3 seed;uniform float time,progress,ratio,warmth;uniform vec2 pointer;varying vec3 color;varying float sparkle;varying float coinFade;uniform float readingEdge;${readingGLSL}void main(){
      float flow=time*(1.+seed.x*1.1)+progress*12.;
      float rising=mod(seed.y*24.+time*(.75+seed.z*.35),24.)-12.;float strand=floor(seed.x*5.);float ribbon=sin(rising*.38+strand*1.25+time*.18);vec3 rise=vec3((strand-2.)*4.+ribbon*1.1+(seed.z-.5)*.55,rising,-5.-seed.z*4.);
      float angle=seed.x*6.283+time*(.25+seed.z*.2)+progress*5.;float radius=4.+seed.y*4.;
      vec3 orbit=vec3(cos(angle)*radius,sin(angle)*radius*.64,-5.+sin(angle+seed.y*3.)*1.6);
      float circle=smoothstep(.12,.27,progress)*(1.-smoothstep(.68,.82,progress));
      vec3 p=mix(rise,orbit,circle);
      float stream=smoothstep(.69,.82,progress)*(1.-smoothstep(.91,.97,progress));
      float lane=fract(seed.x+time*.12);vec3 river=vec3(-9.+lane*18.,sin(lane*6.28+seed.y*2.)*2.+(seed.z-.5)*2.,-5.-seed.y*2.);
      p=mix(p,river,stream);
      float wheel=smoothstep(.92,.99,progress);vec3 rings=vec3(cos(angle)*(4.+seed.y*3.),sin(angle)*(4.+seed.y*3.)*.7,-5.-seed.z*4.);p=mix(p,rings,wheel);
      vec2 d=p.xy-pointer*vec2(15.,10.);float influence=exp(-dot(d,d)*.1);p.xy+=normalize(d+vec2(.001))*influence*2.;p.xy+=pointer*(.35+seed.z*.7);
      vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((55.+seed.z*45.)*ratio/-v.z,2.5,7.);sparkle=0.;coinFade=(1.-smoothstep(.875,.925,progress))*readingOpacity(gl_Position,progress,readingEdge);color=mix(mix(vec3(.38,.76,.81),vec3(.72,.5,.9),seed.y),vec3(.72,.5,.9),0.);}`,
    fragmentShader: `varying vec3 color;varying float coinFade;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(color,exp(-d*d*20.)*.85*coinFade);}`,
  });
  const root = new T.Points(geo, material);
  root.frustumCulled = false;
  const trails = new Float32Array(12 * 48 * 3);
  for (let lane = 0; lane < 12; lane++) {
    const x = (rand() - 0.5) * 36,
      phase = rand();
    for (let j = 0; j < 48; j++)
      trails.set([x, phase, j / 47], (lane * 48 + j) * 3);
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
      vertexShader: `uniform float time,progress,ratio;uniform vec2 pointer;varying float alpha;uniform float warmth,readingEdge;${readingGLSL}void main(){float tail=position.z;float y=mod(position.y*24.+time*1.6+progress*20.,28.)-14.-tail*2.5;float a=y*.45+position.y*16.;vec3 rise=vec3(position.x+sin(a)*1.5,y,-5.-position.y*6.);float angle=position.y*6.283+time*.4-tail*.36+progress*4.;vec3 orbit=vec3(cos(angle)*(4.5+abs(position.x)*.17),sin(angle)*(3.+abs(position.x)*.12),-4.-position.y*3.);float swirl=smoothstep(.12,.3,progress);vec3 p=mix(rise,orbit,swirl);p.xy+=pointer*.9;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(65.*ratio/-v.z,2.,5.);alpha=(1.-tail)*.65*(1.-smoothstep(.875,.925,progress))*readingOpacity(gl_Position,progress,readingEdge);}`,
      fragmentShader: `varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.55,.64,.83,exp(-d*d*20.)*alpha);}`,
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
      color: new T.Color("#ffe7a2").multiplyScalar(1.1),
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
    endDirection = { value: new T.Vector3(0, -1, 0) },
    reveal = { value: 0 };
  root.material.onBeforeCompile = (shader) => {
    shader.uniforms.cableStart = start;
    shader.uniforms.cableReveal = reveal;
    shader.uniforms.cableEnd = end;
    shader.uniforms.cableEndDirection = endDirection;
    shader.vertexShader =
      "uniform vec3 cableStart,cableEnd,cableEndDirection;varying float cableT;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `float t=position.y;cableT=t;float length=distance(cableStart,cableEnd);vec3 c1=cableStart+vec3(0.,-length*.35,0.);vec3 c2=cableEnd-cableEndDirection*length*.35;float s=1.-t;vec3 center=s*s*s*cableStart+3.*s*s*t*c1+3.*s*t*t*c2+t*t*t*cableEnd;vec3 tangent=normalize(3.*s*s*(c1-cableStart)+6.*s*t*(c2-c1)+3.*t*t*(cableEnd-c2));vec3 side=normalize(cross(tangent,vec3(0.,0.,1.)));vec3 up=normalize(cross(side,tangent));vec3 transformed=center+side*position.x+up*position.z;`,
      );
    shader.fragmentShader =
      "uniform float cableReveal;varying float cableT;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\n if(cableT>cableReveal) discard;",
      );
  };
  root.material.customProgramCacheKey = () => "continuous-cable";
  root.frustumCulled = false;
  return { root, start, end, endDirection, reveal };
}

// Spatial erosion is tied only to scroll, so reversing scroll restores the same surface.
export function helixBreakup(spiral: T.Group) {
  const breakup = { value: 0 };
  spiral.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    const mat = object.material as T.Material,
      assemble = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, renderer) => {
      assemble.call(mat, shader, renderer);
      shader.uniforms.breakup = breakup;
      shader.vertexShader =
        "varying vec3 breakupPosition;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "breakupPosition=transformed;\n#include <project_vertex>",
        );
      shader.fragmentShader =
        "uniform float breakup;varying vec3 breakupPosition;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          "#include <clipping_planes_fragment>\n float chip=fract(sin(dot(floor(breakupPosition*7.),vec3(12.9898,78.233,37.719)))*43758.5453);if(breakup>.001&&chip<breakup)discard;",
        );
    };
    mat.customProgramCacheKey = () => "assembled-spatial-breakup";
  });
  return breakup;
}
