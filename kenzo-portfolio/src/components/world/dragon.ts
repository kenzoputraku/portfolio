import * as THREE from 'three';

// A single low-poly mesh for the head, neck, body and tail of the distant
// dragons. The three flyers share this mesh and the player's wing outline.
function distantBody() {
  const vertices: number[] = [], indices: number[] = [];
  const rings = [ // distance along spine, height, radius
    [-4.2,.19,.04], [-3.85,.2,.43], [-3.25,.33,.66], [-2.72,.35,.51],
    [-2,.13,.41], [-.65,0,.91], [.62,-.06,.79], [1.72,-.2,.47],
    [3,-.51,.28], [5,-.24,.19], [6.6,.34,.11], [7.62,.27,.01],
  ];
  const sides = 8;
  rings.forEach(([z,y,r], row) => {
    for (let i = 0; i < sides; i++) {
      const angle = i * Math.PI * 2 / sides;
      vertices.push(Math.sin(angle)*r, y+Math.cos(angle)*r*.84, z);
      if (!row) continue;
      const a = row*sides+i, b = row*sides+(i+1)%sides;
      indices.push(a,b,b-sides, a,b-sides,a-sides);
    }
  });
  for (const sign of [-1,1]) {
    const i = vertices.length/3;
    // Swept horns, tucked hind legs and the two fins at the tip of the tail.
    vertices.push(.27*sign,.66,-3.64, .51*sign,.56,-2.87, .87*sign,1.47,-2.21,
      .42*sign,-.36,.53, .65*sign,-.89,1.83, .95*sign,-.69,2.43, .46*sign,-.26,1.41,
      0,.07,5.8, 1.38*sign,.29,7.16, .39*sign,.18,7.74, 0,.28,7.32);
    indices.push(i,i+1,i+2, i+3,i+4,i+5, i+3,i+5,i+6, i+7,i+8,i+9, i+7,i+9,i+10);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createSkyDragons(scene: THREE.Scene) {
  const body = distantBody();
  const membranes = [wingGeometry(-1, 6), wingGeometry(1, 6)];
  const routes = [
    { phase: .69, rate: .094, height: 106, depth: -236, size: 1.76, color: '#204567' },
    { phase: .31, rate: .094, height: 95, depth: -252, size: 1.37, color: '#235b61' },
    { phase: -.83, rate: -.073, height: 137, depth: -340, size: 1.72, color: '#583f64' },
  ];
  const flyers = routes.map(route => {
    const material = new THREE.MeshStandardMaterial({
      color: route.color, flatShading: true, side: THREE.DoubleSide, transparent: true, fog: false,
    });
    const root = new THREE.Mesh(body, material);
    root.name = 'Distant dragon';
    root.scale.setScalar(route.size);
    const wings = membranes.map((geometry, side) => {
      const wing = new THREE.Mesh(geometry, material);
      wing.position.set(side ? .46 : -.46,.12,-.58);
      root.add(wing);
      return wing;
    });
    scene.add(root);
    return { root, wings, route };
  });

  return (time: number, camera: THREE.Camera, night: number) => {
    for (const { root, wings, route } of flyers) {
      root.visible = night < 1;
      if (!root.visible) continue;
      const a = route.phase + time*route.rate;
      const climb = a*2.1 + route.phase;
      const beat = time*(3.6+route.phase*.32) + route.phase*7;
      const flap = .5 * THREE.MathUtils.smoothstep(Math.sin(beat*.19),-.64,.4);
      root.position.set(145*Math.sin(a)-30, route.height+8*Math.sin(climb)-flap*Math.cos(beat), route.depth+107*Math.cos(a));
      // Turn along the tangent of each route, banking into the tighter bends.
      const dx = 145*Math.cos(a)*route.rate, dz = -107*Math.sin(a)*route.rate;
      const pitch = Math.atan2(16.8*Math.cos(climb)*route.rate, Math.hypot(dx,dz));
      const bank = Math.sign(route.rate)*(.13+.24*Math.sin(a)**2);
      root.rotation.set(pitch, Math.atan2(-dx,-dz), bank, 'YXZ');
      const lift = .14 + flap*Math.sin(beat);
      wings[0].rotation.set(.06,-.12,-lift,'YXZ');
      wings[1].rotation.set(.06,.12,lift,'YXZ');
      // These are scenery. Fade them out before the player can fly into one.
      root.material.opacity = (1-night) * THREE.MathUtils.smoothstep(camera.position.distanceTo(root.position),65,155);
      root.visible = root.material.opacity > .01;
    }
  };
}

function ellipsoid(parent: THREE.Object3D, material: THREE.Material, position: number[], scale: number[], detail = 24) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, detail, 16), material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  parent.add(mesh);
  return mesh;
}

function bone(parent: THREE.Object3D, material: THREE.Material, points: THREE.Vector3[], radius: number) {
  const curve = new THREE.CatmullRomCurve3(points);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, radius, 5, false), material);
  parent.add(mesh);
  return mesh;
}

function wingGeometry(sign: number, detail: number) {
  // Swept leading edge and scalloped trailing edge, with real membrane topology.
  const outline = new THREE.Shape();
  outline.moveTo(0, 0);
  outline.quadraticCurveTo(1.3, 0.95, 2.25, 1.08);
  outline.quadraticCurveTo(4.2, 1.25, 7.3, 0.1);
  outline.quadraticCurveTo(5.6, -0.45, 5.7, -2.25);
  outline.quadraticCurveTo(4.2, -1.3, 3.7, -3.05);
  outline.quadraticCurveTo(2.4, -1.6, 1.85, -2.7);
  outline.quadraticCurveTo(0.65, -1.75, 0, -1.5);
  outline.closePath();
  const geometry = new THREE.ShapeGeometry(outline, detail);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), oldY = p.getY(i);
    p.setXYZ(i, sign * x, Math.sin(x / 7.3 * Math.PI) * 0.28, -oldY);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** An original, procedural night dragon. All geometry is local and can be replaced with a rigged GLB. */
export function createDragon() {
  const root = new THREE.Group();
  root.name = 'Night dragon';
  const skin = new THREE.MeshStandardMaterial({ color: '#182b39', roughness: 0.48, metalness: 0.34 });
  const belly = new THREE.MeshStandardMaterial({ color: '#344954', roughness: 0.65, metalness: 0.1 });
  const ridge = new THREE.MeshStandardMaterial({ color: '#294757', roughness: 0.4, metalness: 0.4 });
  const membrane = new THREE.MeshStandardMaterial({ color: '#183441', roughness: 0.72, metalness: 0.15, side: THREE.DoubleSide });
  const veins = new THREE.MeshStandardMaterial({ color: '#457e86', emissive: '#163c48', emissiveIntensity: 0.5, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#c5ff9a', emissive: '#a0f66b', emissiveIntensity: 2 });
  const pupil = new THREE.MeshBasicMaterial({ color: '#03151a' });
  const moonlit = ([
    [skin, '#ffffff'], [belly, '#d5e5fa'], [ridge, '#9cb7dc'],
    [membrane, '#edf6ff'], [veins, '#86c4ff'],
  ] as const).map(([surface, color]) => ({
    surface, original: surface.color.clone(), white: new THREE.Color(color), metalness: surface.metalness,
  }));

  ellipsoid(root, skin, [0, 0, 0], [0.85, 0.66, 1.9]);
  ellipsoid(root, belly, [0, -0.25, -0.1], [0.7, 0.42, 1.65]);
  ellipsoid(root, skin, [0, 0.1, -1.65], [0.67, 0.53, 1]);
  const head = new THREE.Group();
  head.position.set(0, 0.13, -2.28);
  root.add(head);
  ellipsoid(head, skin, [0, 0, 0], [0.97, 0.48, 0.85]);
  ellipsoid(head, skin, [0, -0.12, -0.53], [0.72, 0.29, 0.5]);
  ellipsoid(head, belly, [0, -0.26, -0.25], [0.73, 0.13, 0.64]);
  for (const sign of [-1, 1]) {
    const eye = ellipsoid(head, eyeMat, [sign * 0.73, 0.08, -0.48], [0.26, 0.19, 0.11]);
    eye.rotation.y = sign * -0.55;
    const slit = ellipsoid(head, pupil, [sign * 0.75, 0.085, -0.565], [0.045, 0.155, 0.025]);
    slit.rotation.y = sign * -0.55;
    ellipsoid(head, pupil, [sign * 0.31, -0.04, -0.92], [0.075, 0.04, 0.02]);
    const ear = ellipsoid(head, skin, [sign * 0.72, 0.38, 0.42], [0.22, 0.59, 0.23]);
    ear.rotation.z = sign * -0.4;
    ear.rotation.x = -0.6;
    const fin = ellipsoid(head, skin, [sign * 0.88, -0.02, 0.48], [0.15, 0.22, 0.49]);
    fin.rotation.y = sign * 0.5;
    // Tucked hind legs and three little talons.
    const leg = ellipsoid(root, skin, [sign * 0.72, -0.4, 1.15], [0.32, 0.35, 0.75]);
    leg.rotation.y = sign * -0.22;
    for (let j = 0; j < 3; j++) ellipsoid(root, ridge, [sign * (0.53 + j * 0.16), -0.58, 1.76], [0.055, 0.055, 0.24]);
  }
  for (let j = 0; j < 10; j++) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35 + Math.sin(j * 0.4) * 0.1, 3), ridge);
    fin.position.set(0, 0.62 - Math.abs(j - 3) * 0.027, -1.25 + j * 0.36);
    fin.rotation.x = -0.5;
    root.add(fin);
  }

  const wings: THREE.Group[] = [];
  const tips: THREE.Object3D[] = [];
  for (const sign of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(sign * 0.55, 0.16, -0.65);
    root.add(wing);
    wings.push(wing);
    wing.add(new THREE.Mesh(wingGeometry(sign, 18), membrane));
    const paths = [
      [[0, 0, 0], [sign * 2.25, 0.25, -1.08], [sign * 4.3, 0.3, -0.95], [sign * 7.3, 0, -0.1]],
      [[sign * 2.25, 0.26, -1.08], [sign * 4.2, 0.24, 0.55], [sign * 5.7, 0, 2.25]],
      [[sign * 2.25, 0.26, -1.08], [sign * 3.1, 0.25, 0.9], [sign * 3.7, 0, 3.05]],
      [[sign * 2.25, 0.26, -1.08], [sign * 1.9, 0.2, 1.3], [sign * 1.85, 0, 2.7]],
    ];
    paths.forEach((path, i) => bone(wing, i ? veins : skin, path.map(v => new THREE.Vector3(...v as [number, number, number])), i ? 0.028 : 0.1));
    const tip = new THREE.Object3D();
    tip.position.set(sign * 7.3, 0, -0.1);
    wing.add(tip);
    tips.push(tip);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0, 1.4);
  root.add(tail);
  const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(0, -0.15, 1.1), new THREE.Vector3(0, -0.1, 2.5), new THREE.Vector3(0, 0.1, 4.1)]);
  // Taper a tubular tail along its length.
  const tailGeometry = new THREE.TubeGeometry(tailCurve, 28, 0.3, 10, false);
  const tp = tailGeometry.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const u = Math.floor(i / 11) / 28;
    const center = tailCurve.getPointAt(u);
    const taper = 1 - u * 0.91;
    tp.setXYZ(i, center.x + (tp.getX(i) - center.x) * taper, center.y + (tp.getY(i) - center.y) * taper, tp.getZ(i));
  }
  tailGeometry.computeVertexNormals();
  tail.add(new THREE.Mesh(tailGeometry, skin));
  for (const sign of [-1, 1]) {
    const fin = new THREE.Shape();
    fin.moveTo(0, 0); fin.quadraticCurveTo(sign * 0.9, 0.2, sign * 1.65, -0.6);
    fin.quadraticCurveTo(sign * 1.3, -1.3, sign * 0.45, -1.05); fin.lineTo(0, -0.65); fin.closePath();
    const geo = new THREE.ShapeGeometry(fin, 12);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, membrane);
    mesh.position.set(0, 0.08, 3.3);
    tail.add(mesh);
  }
  const mouth = new THREE.Object3D();
  mouth.position.set(0, -0.04, -3.3);
  root.add(mouth);

  return {
    root, tips, mouth,
    setNight(amount: number) {
      for (const { surface, original, white, metalness } of moonlit) {
        surface.color.lerpColors(original, white, amount);
        surface.metalness = metalness * (1 - amount);
        // Keep the wings and underside legible even when flying away from the moon.
        if (surface !== veins) surface.emissive.copy(white).multiplyScalar(0.21 * amount);
      }
      veins.emissiveIntensity = 0.5 + 3 * amount;
    },
    animate(time: number, speed: number, boost: boolean, loop = 0) {
      const flap = Math.sin(time * (boost ? 6.2 : 3.5));
      const amplitude = (boost ? 0.17 : 0.28) * (1 - .8 * loop);
      wings[0].rotation.z = -(0.06 + flap * amplitude);
      wings[1].rotation.z = 0.06 + flap * amplitude;
      const sweep = 0.05 + speed * 0.0015 + .44 * loop;
      wings[0].rotation.y = -sweep;
      wings[1].rotation.y = sweep;
      tail.rotation.y = Math.sin(time * 2) * 0.09;
      tail.rotation.x = Math.sin(time * 1.6) * 0.035 - .27 * loop;
      head.rotation.x = Math.sin(time * 1.8) * 0.025 + .18 * loop;
    },
  };
}
