import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createDragon } from './dragon';
import { createScenery, glowTexture, seededRandom } from './scenery';
import { destinations, DestinationId } from './destinations';
import { advanceFlight, chargeFraction, damp, fireballRadius, initialFlight } from './flight';

export interface WorldTelemetry {
  speed: number; altitude: number; charge: number; charging: boolean;
  x: number; z: number; yaw: number; nearest: DestinationId; distance: number;
  target: DestinationId | null;
  markers: { id: DestinationId; x: number; y: number; visible: boolean; distance: number }[];
}
type Shot = { mesh: THREE.Mesh; glow: THREE.Sprite; velocity: THREE.Vector3; age: number; radius: number };
type Burst = { points: THREE.Points; velocity: Float32Array; age: number };

export function createWorld(host: HTMLDivElement, onTelemetry: (value: WorldTelemetry) => void, onDiscover: (id: DestinationId) => void) {
  const compact = window.matchMedia('(max-width: 760px)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.2, 2100);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.3 : 1.7));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-label', 'Interactive dragon flight world. Use the portfolio menu for accessible navigation.');
  renderer.domElement.tabIndex = 0;
  host.appendChild(renderer.domElement);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 600), 0.5, 0.6, 1.1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const texture = glowTexture();
  const scenery = createScenery(scene, texture, compact);
  const dragon = createDragon(); scene.add(dragon.root);
  const state = initialFlight();
  const keys = new Set<string>();
  let flying = false, paused = false, destroyed = false;
  let target: DestinationId | null = null, lastDiscovery: DestinationId | null = null;
  let orbit = 0, elevation = 0.28, dragging = false, dragX = 0, dragY = 0;
  let charging = false, chargeTime = 0, time = 0, telemetryTime = 0;
  let raf = 0, previous = performance.now();
  let sound: AudioContext | null = null, soundGain: GainNode | null = null, soundSource: AudioBufferSourceNode | null = null;
  let audible = false;

  const chargeMat = new THREE.MeshBasicMaterial({ color: '#b8eaff', toneMapped: false });
  const chargeOrb = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), chargeMat);
  chargeOrb.visible = false; scene.add(chargeOrb);
  const chargeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: '#619fff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  chargeGlow.visible = false; scene.add(chargeGlow);
  const chargeLight = new THREE.PointLight('#72bdff', 0, 18, 1.5); scene.add(chargeLight);

  const trailLength = 75;
  function makeTrail() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(trailLength * 6), uv = new Float32Array(trailLength * 4), indices: number[] = [];
    for (let i = 0; i < trailLength; i++) {
      uv.set([0, i / (trailLength - 1), 1, i / (trailLength - 1)], i * 4);
      if (i < trailLength - 1) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geometry.setIndex(indices);
    const material = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { opacity: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv; uniform float opacity; void main(){float a=pow(1.-vUv.y,1.4)*sin(vUv.x*3.14159)*opacity;gl_FragColor=vec4(.64,.91,1.,a);}',
    });
    const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; scene.add(mesh);
    return { mesh, material, positions, history: Array.from({ length: trailLength }, () => new THREE.Vector3(state.x, state.y, state.z)), initialized: false };
  }
  const trails = [makeTrail(), makeTrail()];
  const shots: Shot[] = [], bursts: Burst[] = [];
  const forward = new THREE.Vector3(), temp = new THREE.Vector3(), look = new THREE.Vector3(), desiredCamera = new THREE.Vector3();
  const cameraLook = new THREE.Vector3(state.x - 10, state.y + 4, state.z - 35);
  camera.position.set(state.x + 18, state.y + 8, state.z + 31);

  function releaseCharge() {
    if (!charging || paused || !flying) return;
    const fraction = chargeFraction(chargeTime), radius = fireballRadius(fraction);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), new THREE.MeshBasicMaterial({ color: '#d1eaff', toneMapped: false }));
    dragon.mouth.getWorldPosition(mesh.position);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: '#619eff', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    glow.scale.setScalar(radius * 9); glow.position.copy(mesh.position);
    forward.set(0, 0, -1).applyQuaternion(dragon.root.quaternion);
    mesh.position.addScaledVector(forward, radius + 1.5);
    scene.add(mesh, glow);
    shots.push({ mesh, glow, velocity: forward.clone().multiplyScalar(80 + fraction * 32 + state.speed), age: 0, radius });
    if (shots.length > 12) removeShot(0);
    charging = false; chargeTime = 0;
  }

  function removeShot(index: number) {
    const shot = shots[index]; scene.remove(shot.mesh, shot.glow);
    shot.mesh.geometry.dispose(); (shot.mesh.material as THREE.Material).dispose(); shot.glow.material.dispose(); shots.splice(index, 1);
  }

  function burst(position: THREE.Vector3, radius: number) {
    const random = seededRandom(Math.floor(time * 1000));
    const count = compact ? 28 : 60, positions = new Float32Array(count * 3), velocity = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions.set(position.toArray(), i * 3);
      temp.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize().multiplyScalar((5 + random() * 12) * radius);
      velocity.set(temp.toArray(), i * 3);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({ map: texture, size: radius * 1.8, color: '#96caff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    points.frustumCulled = false; scene.add(points); bursts.push({ points, velocity, age: 0 });
  }

  function cancelInput() { keys.clear(); charging = false; chargeTime = 0; dragging = false; }
  function cancelPointer() { charging = false; chargeTime = 0; dragging = false; }
  const controls = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyQ', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  function keyDown(event: KeyboardEvent) {
    if (!flying || paused || (event.target as HTMLElement)?.matches('input, textarea, select')) return;
    if (controls.has(event.code)) { event.preventDefault(); keys.add(event.code); target = null; }
    if (event.code === 'KeyR') { orbit = 0; elevation = 0.28; }
  }
  function keyUp(event: KeyboardEvent) { keys.delete(event.code); }
  function pointerDown(event: PointerEvent) {
    if (!flying || paused) return;
    renderer.domElement.focus({ preventScroll: true });
    if (event.button === 2) { dragging = true; dragX = event.clientX; dragY = event.clientY; }
    if (event.button === 0) { charging = true; chargeTime = 0; }
    renderer.domElement.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent) {
    if (!dragging) return;
    orbit -= (event.clientX - dragX) * 0.006;
    elevation = Math.max(-0.2, Math.min(1.15, elevation + (event.clientY - dragY) * 0.005));
    dragX = event.clientX; dragY = event.clientY;
  }
  function pointerUp(event: PointerEvent) {
    if (event.button === 0) releaseCharge();
    if (event.button === 2) dragging = false;
    if (renderer.domElement.hasPointerCapture(event.pointerId)) renderer.domElement.releasePointerCapture(event.pointerId);
  }
  function contextMenu(event: Event) { event.preventDefault(); }
  function visibility() { cancelInput(); previous = performance.now(); }
  function resize() {
    const width = host.clientWidth, height = host.clientHeight;
    camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix();
    renderer.setSize(width, height); composer.setSize(width, height);
  }
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp); window.addEventListener('blur', cancelInput);
  document.addEventListener('visibilitychange', visibility);
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', pointerDown); canvas.addEventListener('pointermove', pointerMove); canvas.addEventListener('pointerup', pointerUp); canvas.addEventListener('pointercancel', cancelPointer); canvas.addEventListener('lostpointercapture', cancelPointer); canvas.addEventListener('contextmenu', contextMenu);

  function frame(now: number) {
    if (destroyed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - previous) / 1000, 0.05); previous = now;
    if (document.hidden) return;
    const active = flying && !paused;
    if (!paused && (!reduced || flying)) time += dt;
    if (active) {
      const destination = destinations.find(d => d.id === target);
      advanceFlight(state, keys, dt, destination ? [destination.position[0], destination.position[1] + 10, destination.position[2]] : null);
      // Keep the dragon outside solid rock while leaving the crystal approach open.
      for (const d of destinations) {
        const vertical = state.y - d.position[1];
        if (vertical < 5 && vertical > -d.radius * 2.1) {
          const radius = d.radius * Math.max(0.15, 1 + vertical / (d.radius * 2.2)) + 3;
          const dx = state.x - d.position[0], dz = state.z - d.position[2], distance = Math.hypot(dx, dz);
          if (distance < radius) {
            if (vertical > -3) state.y = d.position[1] + 5;
            else { state.x = d.position[0] + (dx / (distance || 1)) * radius; state.z = d.position[2] + (distance ? dz / distance : 1) * radius; state.speed *= 0.96; }
          }
        }
      }
    }
    dragon.root.position.set(state.x, state.y + (!active ? Math.sin(time * 1.5) * 0.3 : 0), state.z);
    dragon.root.rotation.set(state.pitch, state.yaw, state.roll, 'YXZ');
    const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    dragon.animate(time, state.speed, boost);
    dragon.root.updateMatrixWorld(true);
    scenery.update(time, paused || (reduced && !flying) ? 0 : dt);

    if (flying) {
      const distance = boost ? 23 : 20;
      desiredCamera.set(Math.sin(state.yaw + orbit) * distance * Math.cos(elevation), 2 + Math.sin(elevation) * distance, Math.cos(state.yaw + orbit) * distance * Math.cos(elevation)).add(dragon.root.position);
      look.copy(dragon.root.position).add(temp.set(-Math.sin(state.yaw) * 7, 2, -Math.cos(state.yaw) * 7));
    } else {
      desiredCamera.set(state.x + (compact ? 12 : 18), state.y + 8, state.z + (compact ? 43 : 31));
      look.set(state.x - (compact ? 2 : 10), state.y + 4, state.z - 35);
    }
    camera.position.lerp(desiredCamera, 1 - Math.exp(-3 * dt));
    cameraLook.lerp(look, 1 - Math.exp(-4 * dt)); camera.lookAt(cameraLook);
    camera.fov = damp(camera.fov, boost && active ? 65 : 55, 2, dt); camera.updateProjectionMatrix(); camera.updateMatrixWorld();

    for (let side = 0; side < 2; side++) {
      const trail = trails[side]; dragon.tips[side].getWorldPosition(temp);
      if (!trail.initialized || !active) { trail.history.forEach(point => point.copy(temp)); trail.initialized = true; }
      else { const last = trail.history.pop()!; last.copy(temp); trail.history.unshift(last); }
      for (let i = 0; i < trailLength; i++) {
        const point = trail.history[i], width = (boost ? 0.24 : 0.12) * (1 - i / trailLength) + 0.02;
        trail.positions.set([point.x, point.y + width, point.z, point.x, point.y - width, point.z], i * 6);
      }
      trail.mesh.geometry.attributes.position.needsUpdate = true;
      trail.material.uniforms.opacity.value = active ? Math.min(0.85, state.speed / 22) : 0;
    }
    if (charging && active) chargeTime += dt;
    const charge = chargeFraction(chargeTime);
    chargeOrb.visible = chargeGlow.visible = charging && active;
    chargeLight.intensity = charging && active ? 12 + charge * 40 : 0;
    if (charging && active) {
      dragon.mouth.getWorldPosition(temp);
      forward.set(0, 0, -1).applyQuaternion(dragon.root.quaternion);
      temp.addScaledVector(forward, 0.8 + charge);
      chargeOrb.position.copy(temp); chargeGlow.position.copy(temp); chargeLight.position.copy(temp);
      chargeOrb.scale.setScalar(fireballRadius(charge) * (0.9 + Math.sin(time * 25) * 0.05)); chargeGlow.scale.setScalar(4 + charge * 10);
    }
    if (!paused) {
      for (let i = shots.length - 1; i >= 0; i--) {
        const shot = shots[i]; shot.age += dt; shot.mesh.position.addScaledVector(shot.velocity, dt); shot.glow.position.copy(shot.mesh.position);
        const hit = destinations.some(d => Math.hypot(shot.mesh.position.x - d.position[0], shot.mesh.position.z - d.position[2]) < d.radius && shot.mesh.position.y < d.position[1] + 8 && shot.mesh.position.y > d.position[1] - d.radius * 1.6);
        if (hit || shot.age > 3.2) { burst(shot.mesh.position, shot.radius); removeShot(i); }
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]; b.age += dt;
        const positions = b.points.geometry.attributes.position.array as Float32Array;
        for (let j = 0; j < positions.length; j++) positions[j] += b.velocity[j] * dt;
        b.points.geometry.attributes.position.needsUpdate = true;
        (b.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - b.age);
        if (b.age > 1) { scene.remove(b.points); b.points.geometry.dispose(); (b.points.material as THREE.Material).dispose(); bursts.splice(i, 1); }
      }
    }
    if (sound && soundGain) soundGain.gain.setTargetAtTime(audible && active ? 0.02 + state.speed * 0.001 : 0, sound.currentTime, 0.2);

    telemetryTime += dt;
    if (telemetryTime > 0.1) {
      telemetryTime = 0;
      const distances = destinations.map(d => Math.hypot(state.x - d.position[0], state.y - d.position[1] - 10, state.z - d.position[2]));
      const nearestIndex = distances.indexOf(Math.min(...distances));
      const nearest = destinations[nearestIndex];
      if (lastDiscovery && distances[destinations.findIndex(d => d.id === lastDiscovery)] > 24) lastDiscovery = null;
      if (active && distances[nearestIndex] < 12 && lastDiscovery !== nearest.id) {
        lastDiscovery = nearest.id; target = null; paused = true; state.speed = 0; cancelInput(); onDiscover(nearest.id);
      }
      const markers = destinations.map((d, i) => {
        temp.set(d.position[0], d.position[1] + 22, d.position[2]); temp.project(camera);
        return { id: d.id, x: (temp.x * 0.5 + 0.5) * 100, y: (-temp.y * 0.5 + 0.5) * 100, visible: temp.z > -1 && temp.z < 1 && Math.abs(temp.x) < 0.92 && Math.abs(temp.y) < 0.8 && distances[i] < 460, distance: distances[i] };
      });
      onTelemetry({ speed: state.speed, altitude: state.y, charge, charging, x: state.x, z: state.z, yaw: state.yaw, nearest: nearest.id, distance: distances[nearestIndex], target, markers });
    }
    composer.render();
  }
  raf = requestAnimationFrame(frame);

  return {
    start() { flying = true; paused = false; state.speed = 12; cancelInput(); canvas.focus({ preventScroll: true }); },
    pause(value: boolean) { paused = value; cancelInput(); },
    travel(id: DestinationId) { flying = true; paused = false; target = id; lastDiscovery = null; orbit = 0; elevation = 0.28; cancelInput(); canvas.focus({ preventScroll: true }); },
    reset() { Object.assign(state, initialFlight()); target = null; lastDiscovery = null; orbit = 0; elevation = 0.28; cancelInput(); trails.forEach(t => { t.initialized = false; }); },
    control(code: string, held: boolean) { target = null; if (held) keys.add(code); else keys.delete(code); },
    charge(held: boolean) { if (!flying || paused) return; if (held) { charging = true; chargeTime = 0; } else releaseCharge(); },
    async toggleSound() {
      if (!sound) {
        sound = new AudioContext();
        const buffer = sound.createBuffer(1, sound.sampleRate * 3, sound.sampleRate);
        const data = buffer.getChannelData(0); let last = 0;
        for (let i = 0; i < data.length; i++) { last = (last + (Math.random() * 2 - 1) * 0.03) / 1.03; data[i] = last * 3; }
        soundSource = sound.createBufferSource(); soundSource.buffer = buffer; soundSource.loop = true;
        const filter = sound.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 650;
        soundGain = sound.createGain(); soundGain.gain.value = 0;
        soundSource.connect(filter); filter.connect(soundGain); soundGain.connect(sound.destination); soundSource.start();
      }
      await sound.resume(); audible = !audible; return audible;
    },
    destroy() {
      destroyed = true; cancelAnimationFrame(raf); observer.disconnect();
      window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); window.removeEventListener('blur', cancelInput); document.removeEventListener('visibilitychange', visibility);
      canvas.removeEventListener('pointerdown', pointerDown); canvas.removeEventListener('pointermove', pointerMove); canvas.removeEventListener('pointerup', pointerUp); canvas.removeEventListener('pointercancel', cancelPointer); canvas.removeEventListener('lostpointercapture', cancelPointer); canvas.removeEventListener('contextmenu', contextMenu);
      soundSource?.stop(); void sound?.close();
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
      scene.traverse(object => {
        if ('geometry' in object) geometries.add((object as THREE.Mesh).geometry);
        if ('material' in object) { const material = (object as THREE.Mesh).material; (Array.isArray(material) ? material : [material]).forEach(m => materials.add(m)); }
      });
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); texture.dispose();
      composer.passes.forEach(pass => pass.dispose()); composer.dispose(); renderer.dispose(); canvas.remove();
    },
  };
}

export type WorldEngine = ReturnType<typeof createWorld>;
