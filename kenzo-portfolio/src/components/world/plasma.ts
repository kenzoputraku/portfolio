import * as THREE from 'three';

const turbulence = `
  uniform float time;
  float hash(vec2 p) {
    vec3 q = fract(p.xyx*vec3(.1031,.103,.0973));
    q += dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float fire(vec2 p) {
    return .57*noise2(p)+.28*noise2(p*2.11+4.7)+.15*noise2(p*4.31+8.2);
  }
`;

// A view-facing core stays round in the chase camera and in side views.
// Counter-rotating noise layers break its outline into curling blue flames.
const core = `
  varying vec2 p;
  ${turbulence}
  void main() {
    float r = length(p);
    if (r>2.8) discard;
    float a = atan(p.y,p.x)+time*2.8-r*2.;
    vec2 radial = vec2(cos(a),sin(a));
    float flow = fire(radial*3.7 + vec2(r*2.4-time*4.,time*2.));
    float jets = fire(radial*7. - vec2(r*2.+time*1.8,r*3.1));
    float edge = r + .46*(flow-.5) + .18*(jets-.5);
    float heart = 1.-smoothstep(.24,.81,edge);
    float flame = 1.-smoothstep(.54,1.1+jets*.8,edge);
    float curl = exp(-abs(edge-.94-.17*sin(3.*a+time*4.))*29.);
    float wisps = smoothstep(.48,.85,flow)*exp(-abs(r-1.2)*2.8);
    float arc = exp(-abs(r-1.29-.24*sin(a*2.+r+time*3.))*48.)*smoothstep(.3,.7,jets);
    vec3 color = vec3(.007,.095,.72)*exp(-r*r*.62);
    color += vec3(.003,.18,1.9)*(flame+2.*wisps);
    color += vec3(.04,1.35,3.)*(curl+.9*arc+flame*flow);
    color += vec3(2.6,4.4,5.7)*heart;
    gl_FragColor = vec4(color,clamp(flame+heart+arc+curl+.65*exp(-r*r*.55),0.,1.));
  }
`;

// A tapered, twisting tube points back along the actual flight path.
const wake = `
  varying vec2 vUv;
  ${turbulence}
  void main() {
    float t = vUv.y;
    float a = vUv.x*6.2831853+t*5.-time*5.;
    vec2 ring = vec2(cos(a),sin(a));
    float flow = fire(ring*3.4+vec2(t*7.-time*6.,t*3.));
    float thread = pow(.5+.5*sin(5.*a+flow*6.),5.);
    float flames = smoothstep(.17+t*.65,.68+t*.5,flow+.3*thread);
    vec3 color = mix(vec3(.008,.12,1.55),vec3(.04,1.15,3.),thread);
    gl_FragColor = vec4(color,flames*(1.-t)*smoothstep(0.,.1,t)*.86);
  }
`;

export function createPlasma(scene: THREE.Scene) {
  const uniforms = { time: { value: 0 } };
  const sphere = new THREE.PlaneGeometry(5.6,5.6);
  const energy = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 p;
      void main() {
        p = position.xy;
        vec4 center = modelViewMatrix*vec4(0.,0.,0.,1.);
        center.xy += p*length(modelMatrix[0].xyz);
        gl_Position = projectionMatrix*center;
      }`,
    fragmentShader: core,
  });
  const tube = new THREE.CylinderGeometry(.04,1,1,48,32,true);
  tube.translate(0,.5,0);
  tube.rotateX(Math.PI/2);
  const flames = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `
      uniform float time;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        float t = uv.y, a = uv.x*6.2831853+t*5.-time*5.;
        vec3 v = position;
        v.xy *= 1.+.22*sin(5.*a)+.12*sin(8.*a+time*4.);
        v.xy += t*.25*vec2(sin(t*10.-time*4.),cos(t*13.+time*4.));
        gl_Position = projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
    fragmentShader: wake,
  });
  function makeOrb() {
    const root = new THREE.Group();
    const head = new THREE.Mesh(sphere,energy);
    const tail = new THREE.Mesh(tube,flames);
    head.renderOrder = 3;
    tail.renderOrder = 2;
    root.add(head,tail);
    root.visible = false;
    scene.add(root);
    return { root, tail };
  }
  const charge = makeOrb();
  const pool = Array.from({ length: 12 },makeOrb);
  const light = new THREE.PointLight('#309fff',0,26,1.5);
  scene.add(light);
  return {
    charge, pool, light,
    update(time: number) { uniforms.time.value = time; },
  };
}
