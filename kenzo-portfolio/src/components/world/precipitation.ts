import * as THREE from 'three';
import type { WeatherBlend } from './weather';

// Each drop lives in a repeating volume in world space. Wrapping around the
// camera keeps nearby streaks fast and distant curtains slow without CPU uploads.
export function createPrecipitation(scene: THREE.Scene, compact: boolean, reduced: boolean) {
  const plane = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(plane.index);
  geometry.setAttribute('position', plane.attributes.position);
  const count = (compact ? 4200 : 10500) / (reduced ? 4 : 1);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;
  function layer(snow: boolean) {
    const uniforms = { clock: { value: 0 }, amount: { value: 0 }, snow: { value: snow } };
    const material = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      vertexShader: `
        uniform float clock, amount;
        uniform bool snow;
        attribute vec4 seed;
        varying vec2 local;
        varying float opacity;
        void main() {
          float phase = seed.w * 628.;
          float fall = (snow ? 2.2 : 30.) * (.7 + .56 * seed.w);
          vec3 drift = vec3(snow ? 1.2 : 4.6, -fall, .6);
          vec3 pos = seed.xyz * 72. + clock * drift;
          if (snow) pos.xz += vec2(sin(phase+clock*.86),cos(phase+clock*.72)) * 1.08;
          vec3 rel = mod(pos-cameraPosition+36.,72.)-36.;
          vec3 view = mat3(viewMatrix)*rel;
          float depth = -view.z;
          local = position.xy * 2.;
          float size = (.5 + seed.w) * (snow ? .045 : .012);
          vec2 axis = normalize((mat3(viewMatrix)*drift).xy+vec2(.0001));
          vec2 crossAxis = vec2(-axis.y,axis.x);
          view.xy += crossAxis * local.x * size + axis * local.y * (snow ? size : .23 + seed.w*.31);
          opacity = amount * smoothstep(1.6,5.,depth) * (1.-smoothstep(23.,36.,length(rel)));
          opacity *= snow ? .85 : .28 + .23*seed.w;
          gl_Position = projectionMatrix * vec4(view,1.);
        }
      `,
      fragmentShader: `
        varying vec2 local;
        varying float opacity;
        uniform bool snow;
        void main() {
          float coverage = 1. - smoothstep(.06,1.,dot(local,local));
          vec3 color = snow ? vec3(1.1,1.25,1.45) : vec3(.52,.79,1.);
          gl_FragColor = vec4(color, opacity*coverage);
        }
      `,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    scene.add(mesh);
    return (time: number, amount: number) => {
      mesh.visible = amount > .005;
      uniforms.clock.value = time * (reduced ? .38 : 1);
      uniforms.amount.value = amount;
    };
  }
  const rain = layer(false), snow = layer(true);
  return (time: number, blend: WeatherBlend) => {
    rain(time, blend.rain);
    snow(time, blend.snow);
  };
}
