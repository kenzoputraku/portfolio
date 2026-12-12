import * as THREE from 'three';
import type { WeatherBlend } from './weather';

// The sky moves with the camera, but never rotates with it. All distances here
// are angular sizes on that sky, independent of the dragon's altitude.
const noise = `
  float hash(vec2 p) {
    vec3 p3 = fract(p.xyx * vec3(.1031, .1030, .0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float valueNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float clouds(vec2 p) {
    mat2 m = mat2(1.6,1.3,-1.3,1.6);
    float v = .55*valueNoise(p);
    p = m*p + 17.; v += .27*valueNoise(p);
    p = m*p + 31.; v += .13*valueNoise(p);
    return v + .05*valueNoise(m*p);
  }
`;

const atmosphere = `
  varying vec3 direction;
  uniform float time, night, span;
  ${noise}

  vec3 daylight(vec3 d) {
    float height = smoothstep(-.17,.36,d.y);
    vec3 sky = mix(vec3(.069,.342,1.), vec3(.002,.081,.48), sqrt(height));
    float haze = exp(-abs(d.y+.115)*9.);
    sky += vec3(.048,.095,.08)*haze;

    // Cloud deck below the islands. Project onto a plane for foreshortening
    // and use two wind speeds to keep the banks drifting past one another.
    if (d.y < -.065) {
      vec2 ground = d.xz / (.075-d.y);
      vec2 wind = vec2(.012*time,0.);
      float banks = clouds(ground*1.35-wind);
      float detail = clouds(ground*4.7-wind*2.+banks);
      float cover = smoothstep(.38,.62,banks*.78+detail*.35);
      vec3 ocean = mix(vec3(.011,.20,.59),vec3(.135,.5,.89),haze);
      vec3 mist = mix(vec3(.18,.49,.85),vec3(.91,1.08,1.25),detail);
      sky = mix(sky,mix(ocean,mist,cover*.77),smoothstep(.065,.34,-d.y));
    }

    if (d.z < -.35) {
      vec2 p = d.xy / -d.z;
      // The outer edge of the bow is red. Fade both ends into the haze.
      vec2 bow = vec2((p.x/span+.115)*.77,p.y+.157);
      float radius = length(bow);
      float band = (radius-.359)/.049;
      float mask = smoothstep(-.14,.05,band)*(1.-smoothstep(.93,1.14,band));
      mask *= smoothstep(-.07,.129,p.y);
      vec3 spectrum = .52+.48*cos(6.2831853*(vec3(.72,.39,.07)-band*.76));
      sky = mix(sky,spectrum*spectrum*.93+.031,.59*mask);
      sky += .018*exp(-abs(radius-.379)*21.)*smoothstep(-.1,.1,p.y);

      vec3 lightDir = normalize(vec3(.515*span,.189,-1.));
      float dist = length(d-lightDir) / (.051*min(1.,span*1.65));
      float angle = atan(p.y-.189,p.x-.515*span);
      float rays = pow(.5+.5*cos(12.*angle),9.) + .5*pow(.5+.5*cos(21.*angle),6.);
      sky += vec3(1.,.71,.24)*(.46*exp(-.86*dist)+.065*exp(-.33*dist));
      sky += vec3(1.,.8,.45)*(.39*rays*exp(-.76*dist)+.42*exp(-4.6*abs(dist-1.)));
      sky = mix(sky,vec3(3.8,2.15,.32),1.-smoothstep(.98,1.017,dist));
    }
    return sky;
  }

  void main() {
    vec3 d = normalize(direction);
    vec3 day = vec3(0.);
    if (night < 1.) day = daylight(d);
    if (night == 0.) { gl_FragColor = vec4(day,1.); return; }

    float horizon = exp(-abs(d.y+.085)*8.);
    vec3 dark = mix(vec3(.0018,.003,.016),vec3(.018,.065,.16),horizon);
    vec2 p = vec2(d.x+.55*d.z,d.y-.23*d.x+.18*d.z);
    float dust = clouds(p*7. + 18.);
    float band = exp(-abs(p.y+.22*(dust-.5))*11.);
    float filament = clouds(p*23.+dust*3.);
    vec3 tint = mix(vec3(.025,.11,.25),vec3(.19,.055,.28),dust);
    dark += tint * band * (filament*filament+.06) * smoothstep(-.23,.09,d.y);
    gl_FragColor = vec4(mix(day,dark,night),1.);
  }
`;

// Rounded cumulus silhouettes with a sunlit upper edge and a blue shadow base.
// Each bank covers only a small patch of sky, so the fine noise stays local.
const cumulus = `
  varying vec2 p;
  uniform float night, seed;
  ${noise}
  float puff(vec2 q, vec2 center, float radius) {
    return radius - length(q-center);
  }
  void main() {
    vec2 q = p;
    vec2 uv = q+seed;
    float billow = clouds(uv*4.);
    float fine = clouds(uv*18.);
    q.y += .14*(billow-.5)+.056*(fine-.5);
    q.x += .105*(clouds(uv.yx*5.)-.5);
    float base = .17-length(vec2(q.x*.21,q.y+.13));
    float pile = puff(q,vec2(-.48,-.067),.2+seed*.012);
    pile = max(pile,puff(q,vec2(-.26,.025),.225));
    pile = max(pile,puff(q,vec2(.01,.076),.29+.065*sin(seed*8.)));
    pile = max(pile,puff(q,vec2(.315,-.016),.211));
    pile = max(pile,puff(q,vec2(.56,-.104),.137+.061*billow));
    float edge = min(max(base,pile),q.y+.231);
    float density = smoothstep(-.036,.045,edge)*smoothstep(-.236,-.064,q.y);
    float lit = smoothstep(-.17,.27,q.y+.21*(billow-.45)+.09*(fine-.5));
    float rim = exp(-abs(edge)*17.)*smoothstep(-.095,.14,q.y);
    vec3 color = mix(vec3(.14,.38,.83),vec3(1.09,1.13,1.23),lit);
    color += vec3(.36,.31,.22)*rim;
    gl_FragColor = vec4(color, density*(1.-night)*.97);
  }
`;

function createCloudBanks(sky: THREE.Group, night: { value: number }, random: () => number) {
  const geometry = new THREE.PlaneGeometry(2,1);
  const layers = [new THREE.Group(), new THREE.Group()];
  sky.add(...layers);
  for (let layerIndex = 0; layerIndex < layers.length; layerIndex++) {
    const layer = layers[layerIndex];
    const count = layerIndex ? 13 : 22;
    for (let i = 0; i < count; i++) {
      const angle = (i + (layerIndex ? .58 : .18) + .16*random()) * 2*Math.PI/count;
      const width = layerIndex ? .18+.16*random() : .16+.1*random();
      const altitude = layerIndex ? .008+.085*random() : -.062+.066*random();
      const material = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { night, seed: { value: random()*5 } },
        vertexShader: 'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: cumulus,
      });
      const cloud = new THREE.Mesh(geometry,material);
      cloud.position.set(Math.sin(angle),altitude,-Math.cos(angle)).multiplyScalar(1250);
      cloud.rotation.y = -angle;
      cloud.scale.set(1250*width*(i%2 ? 1 : -1),1250*width*(.59+random()*.62),1);
      cloud.renderOrder = -8+layerIndex;
      layer.add(cloud);
    }
  }
  return (time: number) => {
    for (let i = 0; i < layers.length; i++) {
      layers[i].visible = night.value < 1;
      layers[i].rotation.y = -time*(i ? .006 : .0025);
    }
  };
}

const moon = `
  void main() {
    float r = length(p);
    vec3 halo = vec3(.15,.32,.68);
    if (r > 1.) {
      gl_FragColor = vec4(halo,night*exp(-2.5*(r-1.))*(1.-smoothstep(2.,3.,r)));
      return;
    }
    vec3 n = vec3(p,sqrt(1.-r*r));
    vec2 uv = p*3.6 + n.z*.75;
    float seas = smoothstep(.36,.63,clouds(uv)+.12*clouds(uv*5.));
    float rock = .48 + .56*seas + .28*clouds(uv*21.);
    float phase = smoothstep(-.16,.48,dot(n,normalize(vec3(-.58,.4,1.))));
    vec3 albedo = mix(vec3(.018,.038,.085),vec3(.89,1.1,1.35)*rock,phase);
    gl_FragColor = vec4(albedo + .19*halo,night);
  }
`;

const saturn = `
  void main() {
    vec2 q = mat2(.94,-.342,.342,.94)*p;
    float r = length(q);
    float ring = length(q*vec2(1.,3.75));
    float density = smoothstep(1.23,1.49,ring)*(1.-smoothstep(2.23,2.31,ring));
    density *= .47+.42*valueNoise(vec2(ring*53.,12.))+.1*sin(ring*77.);
    density *= smoothstep(.013,.04,abs(ring-1.93));
    vec3 color = vec3(.08,.044,.045);
    float alpha = .47*exp(-2.*max(0.,r-1.));
    if (r <= 1.) {
      vec3 n = vec3(q,sqrt(1.-r*r));
      float latitude = q.y+.27*n.z;
      float belt = .4*valueNoise(vec2(latitude*52.,7.))+.6*valueNoise(vec2(latitude*12.,3.));
      color = mix(vec3(.44,.22,.18),vec3(1.3,.98,.58),belt);
      float light = max(0.,dot(n,normalize(vec3(-.86,.54,.48))));
      color = color*(.065+.95*light)+vec3(.018,.026,.065);
      if(q.y<0. && ring>1.2 && ring<2.25) color *= .56;
      alpha = 1.;
      if(q.y>0.) density = 0.;
    }
    float shadow = smoothstep(.02,.35,q.y+.36*q.x)*smoothstep(.15,.8,q.x);
    color = mix(color,vec3(1.2,.88,.61)*(1.-.62*shadow),density);
    gl_FragColor = vec4(color,night*max(alpha,density));
  }
`;

// The far side of the accretion disk bends around the shadow. The near
// side passes in front of it, with a brighter, blue-shifted approaching edge.
const blackHole = `
  void main() {
    vec2 q = mat2(.985,.174,-.174,.985)*p;
    float r = length(q);
    float a = atan(q.y,q.x);
    float swirl = valueNoise(vec2(7.*r,cos(3.*a-time*.55)*1.7));
    float lens = length(vec2(q.x,q.y*(q.y>0. ? 1. : 1.26)));
    float arc = exp(-abs(lens-1.15)*5.) * (.48+.85*swirl);
    float diskRadius = length(vec2(q.x,6.*(q.y+.09)));
    float diskWidth = .046+.061*abs(q.x);
    float disk = exp(-abs(q.y+.09)/diskWidth) * (1.-smoothstep(1.,3.65,abs(q.x)));
    float streak = valueNoise(vec2(diskRadius*18.,sin(a)*15.-time*.6));
    float rim = exp(-abs(r-1.)*42.);
    vec3 tint = mix(vec3(1.,.29,.07),vec3(1.,.57,.26),.5-.5*sin(a));
    vec3 color = tint*(arc*1.65+rim*1.9) * smoothstep(.94,1.01,r);
    color += mix(vec3(1.,.33,.065),vec3(1.,.88,.6),streak*streak) *
             disk*(1.8+1.15*streak)*clamp(1.-q.x*.3,.4,1.65);
    color += vec3(.24,.042,.021)*exp(-abs(r-1.)*1.7)*step(1.,r);
    float alpha = max(1.-smoothstep(1.25,2.85,r),min(1.,disk*4.));
    gl_FragColor = vec4(color,night*alpha);
  }
`;

export function createSky(scene: THREE.Scene, random: () => number) {
  const sky = new THREE.Group();
  const uniforms = { time: { value: 0 }, night: { value: 0 }, span: { value: 1 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: 'varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: atmosphere,
  }));
  dome.renderOrder = -10;
  sky.add(dome);
  // Render the weather in front of the sky and planets, behind the islands.
  const cover = { ...uniforms, rain: { value: 0 }, mist: { value: 0 }, snow: { value: 0 } };
  const deck = new THREE.Mesh(dome.geometry, new THREE.ShaderMaterial({
    uniforms: cover, transparent: true, depthWrite: false, side: THREE.BackSide,
    vertexShader: dome.material.vertexShader,
    fragmentShader: `
      varying vec3 direction;
      uniform float time, night, rain, mist, snow;
      ${noise}
      void main() {
        vec3 d = normalize(direction);
        vec2 wind = vec2(time*.042,time*.009);
        vec2 uv = d.xz/(.48+abs(d.y)) + d.xy*.26;
        float a = clouds(uv*3.-wind);
        float billow = clouds(uv*6.+a*2.-wind*1.7);
        float horizon = exp(-abs(d.y+.06)*4.);
        float light = clamp(.28*horizon+.68*a+.6*billow-.23,0.,1.);
        vec3 overcast = mix(vec3(.019,.038,.076),vec3(.25,.41,.52),light);
        vec3 frost = mix(vec3(.085,.18,.30),vec3(.62,.79,.89),light);
        vec3 fog = mix(vec3(.33,.37,.52),vec3(.97,.76,.58),horizon*.72+billow*.28);
        vec3 color = rain*overcast + snow*frost + mist*fog;
        color /= max(.001, rain+snow+mist);
        color *= mix(vec3(1.), vec3(.085,.115,.23),night);
        float opacity = rain*.992 + snow*.9 + mist*(.24+.72*horizon);
        gl_FragColor = vec4(color,opacity);
      }`,
  }));
  deck.renderOrder = -2;
  sky.add(deck);
  const heavens = new THREE.Group();
  sky.add(heavens);
  scene.add(sky);

  const positions = [], seeds = [];
  for (let i = 0; i < 7200; i++) {
    const angle = random()*Math.PI*2, y = random()*1.22-.22;
    const radius = Math.sqrt(1-y*y);
    positions.push(radius*Math.sin(angle)*1600, y*1600, radius*Math.cos(angle)*1600);
    seeds.push(random());
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  stars.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 1));
  const points = new THREE.Points(stars, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, night;
      attribute float seed;
      varying float brightness;
      void main() {
        float size = pow(seed,10.);
        brightness = (.24+1.3*size)*(.85+.15*sin(time*1.7+seed*200.));
        brightness *= night*smoothstep(-300.,160.,position.y);
        gl_PointSize = 2.+size*5.;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying float brightness;
      void main() {
        vec2 q = abs(gl_PointCoord*2.-1.);
        float glow = exp(-7.*dot(q,q)) + .19*exp(-12.*min(q.x,q.y))*(1.-length(q));
        gl_FragColor = vec4(.78,.88,1.,brightness*max(glow,0.));
      }`,
  }));
  points.renderOrder = -5;
  heavens.add(points);

  function body(shader: string, extent: number) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2*extent, 2*extent), new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p; uniform float time, night; ${noise} ${shader}`,
    }));
    mesh.renderOrder = -4;
    heavens.add(mesh);
    return mesh;
  }
  const lunar = body(moon, 3), planet = body(saturn, 2.5), hole = body(blackHole, 3.8);
  function place(mesh: THREE.Mesh, x: number, y: number, radius: number) {
    mesh.position.set(x,y,-1).normalize().multiplyScalar(1450);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), mesh.position, sky.up));
    mesh.scale.setScalar(1450*radius);
  }
  const updateClouds = createCloudBanks(sky, uniforms.night, random);
  let aspect = 0;
  return (camera: THREE.PerspectiveCamera, time: number, night: number, weather: WeatherBlend) => {
    sky.position.copy(camera.position);
    uniforms.time.value = time;
    uniforms.night.value = night;
    deck.visible = weather.rain + weather.mist + weather.snow > .005;
    cover.rain.value = weather.rain;
    cover.mist.value = weather.mist;
    cover.snow.value = weather.snow;
    heavens.visible = night > 0;
    updateClouds(time);
    if (camera.aspect !== aspect) {
      aspect = camera.aspect;
      const span = Math.min(1,aspect/1.5);
      uniforms.span.value = span;
      const size = Math.min(1,span*1.4);
      place(hole, -.41*span, .213, .047*size);
      place(lunar, .175*span, .168, .061*size);
      place(planet, .54*span, .207, .056*size);
    }
  };
}
