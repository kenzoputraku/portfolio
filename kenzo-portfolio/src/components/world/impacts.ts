import * as THREE from 'three';

// Radii are relative to the island. A bright core collapses as two wavefronts
// expand, leaving slower, twinkling fragments in the air behind the dragon.
const flash = `
  uniform float age;
  varying vec2 p;
  void main() {
    float r = length(p);
    if (r > 1.) discard;
    float a = atan(p.y,p.x);
    float wave = 1. - exp(-age * 3.4);
    float ripples = sin(9.*a+age*9.)*.012 + sin(17.*a-5.*age)*.009;
    float front = r - .92*wave + ripples;
    float rim = exp(-abs(front)*126.) + .27*exp(-abs(front)*24.);
    float echo = exp(-abs(r - wave*.72 - ripples)*95.);
    float rays = pow(.5+.5*cos(14.*a + 1.8*sin(7.*a+age*4.)),8.);
    float beam = exp(-abs(p.y)*110.-abs(p.x)*3.5);
    float nova = exp(-r*r*(21.+age*140.)) + beam + .35*rays*exp(-r*3.);
    vec3 glow = vec3(.12,.62,4.2)*exp(-r*4.)*(1.-smoothstep(.1,.65,age));
    glow += vec3(3.8,6.,7.)*nova*exp(-age*5.);
    glow += (vec3(.18,2.,3.8)*rim + vec3(.73,.24,2.)*echo)*(1.-smoothstep(.16,.86,age));
    gl_FragColor = vec4(glow,1.-smoothstep(.94,1.,r));
  }
`;

const sparks = `
  uniform float age;
  uniform float size;
  attribute float seed;
  varying float energy;
  varying vec3 tint;
  void main() {
    float t = max(0.,age - .13*fract(seed*37.));
    vec3 v = position * (.38 + (1.-exp(-t*2.2))*(1.2 + seed*1.9));
    v.y += .48*t - t*t*.46;
    v.xz += .22*t*vec2(sin(9.*t + seed*61.),cos(7.*t + seed*49.));
    vec4 view = modelViewMatrix * vec4(v,1.);
    gl_Position = projectionMatrix * view;
    float twinkle = .5+.5*sin(14.*t+seed*63.);
    float fade = 1.-smoothstep(.45,1.1+seed*.95,t);
    energy = fade*(.55+.45*twinkle);
    gl_PointSize = clamp(size * (.36 + .85*twinkle*twinkle) * (seed>.86 ? 1.8 : 1.) / max(1.,-view.z), 2., 49.);
    tint = seed>.78 ? vec3(3.8,1.45,.2) : mix(vec3(.38,.4,4.),vec3(.02,2.8,3.7),seed*1.28);
  }
`;

// Use a fixed pool so even back-to-back hits allocate no new shader resources.
export function createImpacts(scene: THREE.Scene, compact: boolean, reduced: boolean) {
  const plane = new THREE.PlaneGeometry(2,2);
  const stars = new THREE.BufferGeometry();
  const count = compact ? 105 : 210;
  const positions = new Float32Array(count * 3), seeds = new Float32Array(count);
  const direction = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    direction.randomDirection().toArray(positions, i * 3);
    seeds[i] = Math.random();
  }
  stars.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  stars.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
  const pool = Array.from({ length: 4 }, () => {
    const root = new THREE.Group();
    const uniforms = { age: { value: 0 }, size: { value: 1 } };
    const options = { uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const pulse = new THREE.Mesh(plane, new THREE.ShaderMaterial({
      ...options,
      vertexShader: `varying vec2 p;
        void main(){
          p = position.xy;
          vec4 center = modelViewMatrix * vec4(0.,0.,0.,1.);
          center.xy += p * length(modelMatrix[0].xyz);
          gl_Position = projectionMatrix * center;
        }`,
      fragmentShader: flash,
    }));
    const embers = new THREE.Points(stars, new THREE.ShaderMaterial({
      ...options, vertexShader: sparks,
      fragmentShader: `varying float energy; varying vec3 tint;
        void main(){
          vec2 d = abs(gl_PointCoord*2.-1.);
          float r = length(d);
          float star = exp(-min(d.x,d.y)*23.)*(1.-smoothstep(0.,1.,r));
          vec3 color = tint*(.48*exp(-r*r*5.)+star) + vec3(3.)*exp(-r*r*34.);
          gl_FragColor = vec4(color,energy);
        }`,
    }));
    embers.frustumCulled = false;
    root.visible = false;
    root.add(pulse, embers);
    scene.add(root);
    return { root, pulse, uniforms };
  });
  let next = 0;
  return {
    blast(center: THREE.Vector3, radius: number) {
      const { root, pulse, uniforms } = pool[next];
      next = (next + 1) % pool.length;
      root.position.copy(center);
      root.scale.setScalar(radius);
      root.rotation.y = Math.random() * Math.PI * 2;
      root.visible = true;
      pulse.visible = true;
      pulse.scale.setScalar(reduced ? 1.3 : 2.55);
      uniforms.age.value = reduced ? .18 : 0;
      uniforms.size.value = radius * (compact ? 85 : 125);
    },
    update(dt: number, camera: THREE.Camera) {
      let kick = 0;
      for (const { root, uniforms, pulse } of pool) {
        if (!root.visible) continue;
        const age = uniforms.age.value += dt;
        const distance = camera.position.distanceTo(root.position);
        // Keep the expanding front local, even when the dragon rams the island.
        pulse.scale.setScalar(Math.min(reduced ? 1.3 : 2.55, .63 * distance / root.scale.x));
        pulse.visible = age < .88;
        root.visible = age < 2.1;
        if (!reduced) kick = Math.max(kick, Math.exp(-age * 6));
      }
      return kick;
    },
  };
}
