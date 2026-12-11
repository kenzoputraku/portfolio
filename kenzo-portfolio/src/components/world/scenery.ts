import * as THREE from 'three';
import { destinations, Destination } from './destinations';

export function seededRandom(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

export function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.12, 'rgba(255,255,255,0.65)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.16)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function rockGeometry(radius: number, random: () => number) {
  const segments = 13;
  const rings = [[0, 0.83], [-0.18, 1], [-0.68, 0.8], [-1.28, 0.46], [-2.1, 0.06]];
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const color = new THREE.Color();
  for (let row = 0; row < rings.length; row++) {
    for (let i = 0; i < segments; i++) {
      const theta = i / segments * Math.PI * 2;
      const r = radius * rings[row][1] * (0.8 + random() * 0.35);
      positions.push(Math.cos(theta) * r, radius * rings[row][0] + random() * radius * 0.15, Math.sin(theta) * r);
      color.setHSL(0.52 + random() * 0.06, 0.12 + random() * 0.12, 0.16 + random() * 0.15);
      colors.push(color.r, color.g, color.b);
      if (row < rings.length - 1) {
        const a = row * segments + i, b = row * segments + (i + 1) % segments;
        indices.push(a, b, b + segments, a, b + segments, a + segments);
      }
    }
  }
  positions.push(0, radius * 0.045, 0); colors.push(0.11, 0.2, 0.16);
  for (let i = 0; i < segments; i++) indices.push(segments * rings.length, (i + 1) % segments, i);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  return geo;
}

function makeIsland(destination: Destination, index: number, texture: THREE.Texture) {
  const random = seededRandom(62 + index * 321);
  const group = new THREE.Group();
  group.position.fromArray(destination.position);
  const r = destination.radius;
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.96 });
  group.add(new THREE.Mesh(rockGeometry(r, random), rockMat));
  const mossMat = new THREE.MeshStandardMaterial({ color: '#41685a', roughness: 1, flatShading: true });
  const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), mossMat);
  cap.scale.set(r * 0.86, r * 0.16, r * 0.81); cap.position.y = 0.35; group.add(cap);

  // Instanced vegetation keeps the forest inexpensive to render.
  const treeCount = 28;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.35, 1, 5), new THREE.MeshStandardMaterial({ color: '#30423a', roughness: 1 }), treeCount);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#507867', roughness: 0.92, flatShading: true }), treeCount * 3);
  const object = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const angle = random() * Math.PI * 2, distance = r * (0.4 + random() * 0.35);
    const x = Math.cos(angle) * distance, z = Math.sin(angle) * distance;
    const h = 3.5 + random() * 5.5, y = 1.5;
    object.position.set(x, y + h / 2, z); object.scale.set(1, h, 1); object.rotation.set(0, random() * 6, 0); object.updateMatrix();
    trunks.setMatrixAt(i, object.matrix);
    for (let j = 0; j < 3; j++) {
      object.position.set(x + (random() - 0.5) * 2, y + h * (0.65 + j * 0.17), z + (random() - 0.5) * 2);
      object.scale.set(1.9 + random(), 1.3 + random() * 1.4, 1.8 + random()); object.updateMatrix(); crowns.setMatrixAt(i * 3 + j, object.matrix);
      crowns.setColorAt(i * 3 + j, new THREE.Color().setHSL(0.39 + random() * 0.08, 0.19 + random() * 0.25, 0.22 + random() * 0.14));
    }
  }
  group.add(trunks, crowns);

  // Broken stone terraces around the crystal.
  const terraceMat = new THREE.MeshStandardMaterial({ color: '#859c92', roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(5.2 - i * 0.7, 5.6 - i * 0.7, 0.55, 8), terraceMat);
    terrace.position.y = 2.7 + i * 0.5; terrace.rotation.y = i * 0.15; group.add(terrace);
  }
  const crystalGroup = new THREE.Group();
  crystalGroup.position.y = 8.4;
  const crystalMat = new THREE.MeshStandardMaterial({ color: destination.color, emissive: destination.color, emissiveIntensity: 2.4, metalness: 0.3, roughness: 0.15, flatShading: true });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.1), crystalMat);
  crystal.scale.y = 2.4; crystalGroup.add(crystal);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(crystal.geometry), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.65 }));
  edges.scale.copy(crystal.scale); crystalGroup.add(edges);
  for (let i = 0; i < 4; i++) {
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), crystalMat);
    shard.position.set(Math.cos(i * Math.PI / 2) * 3.5, -2 + i * 0.35, Math.sin(i * Math.PI / 2) * 3.5);
    shard.scale.y = 2; shard.rotation.z = 0.2; crystalGroup.add(shard);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: destination.color, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.set(30, 30, 1); crystalGroup.add(halo);
  group.add(crystalGroup);
  const light = new THREE.PointLight(destination.color, 36, 32, 1.5); light.position.y = 8; group.add(light);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7.3, 0.035, 5, 80), new THREE.MeshBasicMaterial({ color: destination.color, transparent: true, opacity: 0.45 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 4.5; group.add(ring);

  const vinePositions: number[] = [];
  for (let i = 0; i < 28; i++) {
    const angle = random() * Math.PI * 2, length = 8 + random() * r;
    const x = Math.cos(angle) * r * 0.8, z = Math.sin(angle) * r * 0.8;
    for (let j = 0; j < 6; j++) {
      vinePositions.push(x + Math.sin(j) * 0.55, -j / 6 * length, z, x + Math.sin(j + 1) * 0.55, -(j + 1) / 6 * length, z);
    }
  }
  const vineGeo = new THREE.BufferGeometry(); vineGeo.setAttribute('position', new THREE.Float32BufferAttribute(vinePositions, 3));
  group.add(new THREE.LineSegments(vineGeo, new THREE.LineBasicMaterial({ color: '#517a69' })));

  const waterMaterial = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
    uniforms: { time: { value: 0 }, color: { value: new THREE.Color('#b7f3ee') } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vUv; uniform float time; uniform vec3 color; void main(){ float streak=pow(.5+.5*sin(vUv.x*75.+sin(vUv.y*20.-time*3.)),4.); float edge=sin(vUv.x*3.14159); float fade=smoothstep(0.,.35,vUv.y); gl_FragColor=vec4(color,edge*fade*(.17+streak*.42)); }',
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3, r * 2.3), waterMaterial);
  water.position.set(r * 0.45, -r * 1.12, r * 0.73); water.rotation.y = 0.5; group.add(water);
  const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: '#e3f6f3', opacity: 0.28, depthWrite: false }));
  mist.position.copy(water.position); mist.position.y -= r * 0.7; mist.scale.set(20, 15, 1); group.add(mist);
  return { group, crystalGroup, waterMaterial, ring };
}

export function createScenery(scene: THREE.Scene, texture: THREE.Texture, compact: boolean) {
  scene.fog = new THREE.FogExp2('#9bbdc4', 0.0019);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vPosition; void main(){vPosition=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vPosition;
      void main(){vec3 d=normalize(vPosition); float h=max(d.y,0.);
      vec3 col=mix(vec3(.59,.73,.76),vec3(.055,.18,.24),pow(h,.52));
      float sunset=pow(max(0.,dot(d,normalize(vec3(-.9,.04,-.7)))),9.);
      col=mix(col,vec3(.89,.72,.61),sunset*.58);
      col=mix(col,vec3(.55,.70,.72),1.-smoothstep(-.4,0.,d.y));
      gl_FragColor=vec4(col,1.); }`,
  }));
  scene.add(sky);
  scene.add(new THREE.HemisphereLight('#c5e8f2', '#3c4c52', 2.9));
  const sun = new THREE.DirectionalLight('#ffe3bf', 3.4); sun.position.set(-150, 180, 100); scene.add(sun);
  const rim = new THREE.DirectionalLight('#7edfff', 2); rim.position.set(80, 60, -200); scene.add(rim);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(29, 36, 24), new THREE.MeshBasicMaterial({ color: '#e2e9dd', fog: false }));
  moon.position.set(310, 360, -1000); scene.add(moon);
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: '#d5f1eb', transparent: true, opacity: 0.2, fog: false, depthWrite: false }));
  moonHalo.position.copy(moon.position); moonHalo.scale.set(180, 180, 1); scene.add(moonHalo);

  const islands = destinations.map((destination, i) => { const island = makeIsland(destination, i, texture); scene.add(island.group); return island; });
  const random = seededRandom(8721);
  const distantMat = new THREE.MeshStandardMaterial({ color: '#5c7d82', roughness: 1, flatShading: true });
  for (let i = 0; i < 28; i++) {
    const island = new THREE.Mesh(rockGeometry(9 + random() * 25, random), distantMat);
    const side = i % 2 ? -1 : 1;
    island.position.set(side * (180 + random() * 450), -25 + random() * 150, 30 - random() * 900);
    island.rotation.y = random() * 6; scene.add(island);
  }

  const clouds: THREE.Sprite[] = [];
  const cloudMat = new THREE.SpriteMaterial({ map: texture, color: '#d4e6e3', transparent: true, opacity: 0.26, depthWrite: false, fog: true });
  for (let i = 0; i < (compact ? 45 : 90); i++) {
    const cloud = new THREE.Sprite(cloudMat);
    cloud.position.set((random() - 0.5) * 1500, -55 + random() * 55, 300 - random() * 1500);
    cloud.scale.set(130 + random() * 230, 25 + random() * 60, 1); scene.add(cloud); clouds.push(cloud);
  }
  const motesGeo = new THREE.BufferGeometry();
  const motes: number[] = [];
  for (let i = 0; i < 450; i++) motes.push((random() - 0.5) * 500, random() * 150, 150 - random() * 650);
  motesGeo.setAttribute('position', new THREE.Float32BufferAttribute(motes, 3));
  const particles = new THREE.Points(motesGeo, new THREE.PointsMaterial({ map: texture, color: '#d4ffec', size: 0.8, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(particles);
  return {
    update(time: number, dt: number) {
      islands.forEach((island, i) => {
        island.crystalGroup.position.y = 8.4 + Math.sin(time * 1.3 + i) * 0.5;
        island.crystalGroup.rotation.y = time * 0.18;
        island.waterMaterial.uniforms.time.value = time;
        island.ring.rotation.z = time * 0.1;
      });
      for (const cloud of clouds) { cloud.position.x += dt * 0.8; if (cloud.position.x > 780) cloud.position.x = -780; }
      particles.rotation.y = Math.sin(time * 0.025) * 0.03;
    },
  };
}
