import * as T from "three";
import { smooth } from "../motion/choreography";
export function sectionGates() {
  const root = new T.Group();
  const material = new T.MeshStandardMaterial({
    color: "#b8a6d2",
    metalness: 0.55,
    roughness: 0.4,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const membrane = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      crossing: { value: 0 },
      mode: { value: 0 },
      opacity: { value: 0 },
      warmth: { value: 0 },
    },
    vertexShader: `uniform float crossing;varying vec2 u;void main(){u=uv;vec3 p=position;p.z+=sin(p.x*6.+crossing*6.283)*sin(p.y*5.-crossing*4.)*.17;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 u;uniform float opacity,warmth,crossing,mode;void main(){vec2 p=(u-.5)*2.;float radius=length(p);float rim=exp(-pow((radius-.93)*18.,2.));float gx=fract(u.x*52.),gy=fract(u.y*38.);float grid=1.-smoothstep(.012,.012+fwidth(u.x*52.)*1.5,min(gx,1.-gx));grid+=1.-smoothstep(.012,.012+fwidth(u.y*38.)*1.5,min(gy,1.-gy));float seam=exp(-pow((p.x-sin(p.y*5.+crossing*4.)*.13)*38.,2.));vec3 color=mix(vec3(.59,.45,.81),vec3(.87,.57,.2),warmth);float web= rim*.25+grid*.12+seam*.13;
float mist=exp(-radius*radius*1.6)*(.12+.1*sin(p.x*5.+p.y*3.+crossing*8.));
vec2 cell=floor(u*vec2(36.,24.));float noise=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);float pixels=step(noise,1.-crossing)*.2*(1.-smoothstep(.75,1.4,radius));
float effect=mode<.5?web:mode<1.5?mist:pixels;
gl_FragColor=vec4(color,effect*opacity);}`,
  });
  const shells = Array.from({ length: 3 }, (_, i) => {
    const mesh = new T.Mesh(new T.TorusGeometry(1, 0.009, 7, 96), material);
    mesh.scale.set(1.5, 1, 1);
    mesh.position.z = -i * 0.23;
    root.add(mesh);
    return mesh;
  });
  const surface = new T.Mesh(new T.PlaneGeometry(3, 2, 36, 24), membrane);
  root.add(surface);
  const direction = new T.Vector3(),
    orientation = new T.Quaternion(),
    angle = new T.Quaternion();
  function update(progress: number, camera: T.Camera, warmth: number) {
    const ranges = [
      [0.075, 0.215],
      [0.69, 0.825],
      [0.855, 0.95],
    ];
    const index = ranges.findIndex(
      ([start, end]) => progress > start && progress < end,
    );
    root.visible = index >= 0;
    if (index < 0) return;
    const [start, end] = ranges[index],
      u = smooth(start, end, progress),
      envelope = Math.sin(u * Math.PI);
    camera.getWorldDirection(direction);
    root.position.copy(camera.position).addScaledVector(direction, 17 - u * 20);
    orientation.copy(camera.quaternion);
    angle.setFromEuler(
      new T.Euler(
        index === 1 ? (1 - u) * 1.05 : 0,
        index === 2 ? (1 - u) * 0.95 : 0,
        index === 0 ? 0.07 : 0,
      ),
    );
    root.quaternion.copy(orientation).multiply(angle);
    if (index === 1) root.position.y -= (1 - u) * 2.5;
    if (index === 2) root.position.x += (1 - u) * 4;
    root.scale.setScalar(4.4);
    shells.forEach((shell, i) => {
      shell.visible = index === 0;
      shell.scale.set(
        1.5 * (1 + envelope * 0.035 * i),
        1 + envelope * 0.035 * i,
        1,
      );
    });
    material.color.set("#b8a6d2").lerp(new T.Color("#d6a258"), warmth);
    material.opacity = envelope * 0.36;
    membrane.uniforms.crossing.value = u;
    membrane.uniforms.mode.value = index;
    membrane.uniforms.opacity.value = envelope * 0.55;
    membrane.uniforms.warmth.value = warmth;
  }
  return { root, update };
}

export function barrierStrength(progress: number) {
  for (const [start, end] of [
    [0.075, 0.215],
    [0.69, 0.825],
    [0.855, 0.95],
  ])
    if (progress > start && progress < end)
      return Math.sin(smooth(start, end, progress) * Math.PI) * 0.16;
  return 0;
}
