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
    fragmentShader: `varying vec2 u;uniform float opacity,warmth,crossing,mode;void main(){vec2 p=(u-.5)*2.;float radius=length(p);float rim=exp(-pow((radius-.93)*18.,2.));float angle=atan(p.y,p.x);
float spokes=abs(sin(9.*angle+radius*2.3));
float rings=abs(sin(26.*radius+1.7*abs(sin(9.*angle))));
float radialThread=1.-smoothstep(.035,.095,spokes);
float crossThread=1.-smoothstep(.05,.16,rings);
float opening=smoothstep(.12,.23,radius)*(1.-smoothstep(.9,1.25,radius));
vec3 color=mix(vec3(.8,.65,1.),vec3(.87,.57,.2),warmth);
float web=opening*(.68*radialThread+.42*crossThread)+rim*.24;
float mist=exp(-radius*radius*1.6)*(.12+.1*sin(p.x*5.+p.y*3.+crossing*8.));
float effect=mode<.5?web:mist;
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
      new T.Euler(index === 1 ? (1 - u) * 1.05 : 0, 0, index === 0 ? 0.07 : 0),
    );
    root.quaternion.copy(orientation).multiply(angle);
    if (index === 1) root.position.y -= (1 - u) * 2.5;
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
  ])
    if (progress > start && progress < end)
      return Math.sin(smooth(start, end, progress) * Math.PI) * 0.16;
  return 0;
}
