import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createIslandLabels } from './labels';
import { createDragon } from './dragon';
import { createPlasma } from './plasma';
import { createImpacts } from './impacts';
import { createFlightEffects } from './flightEffects';
import type { Breakable } from './islands';
import { createScenery, glowTexture, seededRandom } from './scenery';
import { destinations, DestinationId } from './destinations';
import { advanceFlight, advanceLoop, angleDifference, chargeFraction, damp, fireballRadius, initialFlight, startLoop } from './flight';

export interface WorldTelemetry {
  speed: number; altitude: number; charge: number; charging: boolean;
  x: number; z: number; yaw: number; nearest: DestinationId; distance: number;
  target: DestinationId | null; hits: number; looping: boolean;
}
type Shot = {
  orb: ReturnType<typeof createPlasma>['charge'];
  velocity: THREE.Vector3; age: number; radius: number;
};
type Debris = { mesh: THREE.InstancedMesh; directions: THREE.Vector3[]; age: number; radius: number };
type Burst = { points: THREE.Points; velocity: Float32Array; age: number };

const SHOT_LIFETIME = 3.2;
const launchSpeed = (charge: number, speed: number) => 80 + charge * 32 + speed;

export function createWorld(host: HTMLDivElement, crosshair: HTMLDivElement, labelLayer: HTMLDivElement, onTelemetry: (value: WorldTelemetry) => void, onDiscover: (id: DestinationId) => void) {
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
  const labels = createIslandLabels(labelLayer);
  const texture = glowTexture();
  const scenery = createScenery(scene, texture, compact);
  const dragon = createDragon(); scene.add(dragon.root);
  const state = initialFlight();
  let loop: ReturnType<typeof startLoop> | null = null;
  const keys = new Set<string>();
  let flying = false, paused = false, destroyed = false;
  let target: DestinationId | null = null, lastDiscovery: DestinationId | null = null;
  let night = 0, nightTarget = 0;
  let orbit = 0, elevation = 0.28, dragging = false, dragX = 0, dragY = 0;
  let charging = false, chargeTime = 0, time = 0, telemetryTime = 0;
  let raf = 0, previous = performance.now();
  let sound: AudioContext | null = null, soundGain: GainNode | null = null, soundSource: AudioBufferSourceNode | null = null;
  let audible = false;
  let effectsEnabled = true;
  let effects: ReturnType<typeof createFlightEffects> | undefined;

  // Unlock on a flight gesture, before a collision can happen in a later frame.
  function enableAudio() {
    if (!effectsEnabled && !audible) return;
    if (typeof AudioContext === 'undefined') return;
    try {
      sound ??= new AudioContext();
      if (sound.state !== 'running') void sound.resume().catch(() => {});
      if (effectsEnabled) effects ??= createFlightEffects(sound);
    } catch {
      // A browser may deny audio. Flight still works and the next gesture retries.
    }
  }

  const plasma = createPlasma(scene);
  const impacts = createImpacts(scene, compact, reduced);
  const debris: Debris[] = [];
  const fragment = new THREE.Object3D();
  const previousShot = new THREE.Vector3();
  const muzzle = new THREE.Vector3(), aim = new THREE.Vector3();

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
  const cameraLook = new THREE.Vector3();
  let firstFrame = true, narrow = compact, introDistance = 43, introHeight = 6;

  function beginCharge() {
    if (!flying || paused || charging) return;
    enableAudio();
    charging = true;
    chargeTime = 0;
    if (effectsEnabled) effects?.breathe(0);
  }

  function cancelCharge() {
    charging = false;
    chargeTime = 0;
    effects?.stopBreath();
  }

  function releaseCharge() {
    if (!charging || paused || !flying) return;
    const fraction = chargeFraction(chargeTime), radius = fireballRadius(fraction);
    if (shots.length === plasma.pool.length) removeShot(0);
    const orb = plasma.pool.find(item => !item.root.visible)!;
    dragon.mouth.getWorldPosition(orb.root.position);
    orb.root.visible = true;
    orb.root.scale.setScalar(radius);
    orb.root.quaternion.copy(dragon.root.quaternion);
    forward.set(0, 0, -1).applyQuaternion(dragon.root.quaternion);
    shots.push({ orb, velocity: forward.clone().multiplyScalar(launchSpeed(fraction, state.speed)), age: 0, radius });
    cancelCharge();
  }

  function removeShot(index: number) {
    shots[index].orb.root.visible = false;
    shots.splice(index, 1);
  }

  function shatter(rock: Breakable) {
    const count = compact ? 16 : 32;
    const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), new THREE.MeshStandardMaterial({
      flatShading: true, emissive: '#58eaff', emissiveIntensity: 1.8,
    }), count);
    const directions = Array.from({ length: count }, (_, i) => {
      mesh.setColorAt(i, new THREE.Color(i % 4 ? '#516174' : '#cb8050'));
      return new THREE.Vector3().randomDirection().multiplyScalar(.45 + Math.random() * .85);
    });
    mesh.position.fromArray(rock.position);
    mesh.position.y -= rock.radius * .55;
    if (effectsEnabled && effects) {
      const relative = mesh.position.clone().applyMatrix4(camera.matrixWorldInverse);
      const distance = relative.length();
      effects.explode(rock.radius, distance, relative.x / Math.max(1, distance));
    }
    mesh.frustumCulled = false;
    scene.add(mesh);
    impacts.blast(mesh.position, rock.radius);
    debris.push({ mesh, directions, age: 0, radius: rock.radius });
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

  function cancelInput() { keys.clear(); cancelPointer(); }
  function cancelPointer() { cancelCharge(); dragging = false; }
  const controls = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyQ', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  function keyDown(event: KeyboardEvent) {
    if (!flying || paused || (event.target as HTMLElement)?.matches('input, textarea, select')) return;
    if (!event.repeat) enableAudio();
    if (controls.has(event.code)) { event.preventDefault(); keys.add(event.code); target = null; }
    if (event.code === 'KeyR') { orbit = 0; elevation = 0.28; }
  }
  function keyUp(event: KeyboardEvent) { keys.delete(event.code); }
  function pointerDown(event: PointerEvent) {
    if (!flying || paused) return;
    renderer.domElement.focus({ preventScroll: true });
    if (event.button === 2) { dragging = true; dragX = event.clientX; dragY = event.clientY; }
    if (event.button === 0) beginCharge();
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
    // Keep the opening wingspan clear of the player on the right or below.
    narrow = width <= 760;
    const music = host.closest('.has-music');
    const space = Math.max(1, width * .46 - (music ? 214 : 0));
    introDistance = narrow ? Math.max(43, 19.5 / camera.aspect) : Math.max(31, 17 * height / space);
    introHeight = narrow && music ? 13 : 6;
    renderer.setSize(width, height); composer.setSize(width, height);
    labels.resize(width, height);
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
    const beforeHits = scenery.field.hits;
    if (!paused && (!reduced || flying)) time += dt;
    if (active) {
      const destination = destinations.find(d => d.id === target);
      if (loop) {
        const finished = advanceLoop(state, loop, keys, dt);
        // Move the circle outward if a solid cliff blocks the pull-up.
        temp.set(state.x, state.y, state.z);
        const broken = scenery.field.collide(state, 'loop');
        if (broken) shatter(broken);
        loop.origin.x += state.x - temp.x;
        loop.origin.y += state.y - temp.y;
        loop.origin.z += state.z - temp.z;
        if (finished) loop = null;
      } else {
        advanceFlight(state, keys, dt, destination ? [destination.position[0], destination.position[1] + 10, destination.position[2]] : null);
        const broken = scenery.field.collide(state, destination ? 'guided' : 'free');
        if (broken) shatter(broken);
        else if (scenery.field.hits > beforeHits) impacts.blast(temp.set(state.x, state.y, state.z), 5);
      }
    }
    const flourish = loop?.blend ?? 0;
    dragon.root.position.set(state.x, state.y + (!flying ? Math.sin(time * 1.5) * 0.3 : 0), state.z);
    dragon.root.rotation.set(state.pitch, state.yaw, state.roll, 'YXZ');
    const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    dragon.animate(time, state.speed, boost, flourish);
    dragon.root.updateMatrixWorld(true);
    if (flying) {
      // Frame the entire loop from the side. Keep the horizon level, even upside down.
      const anchor = loop?.origin ?? state;
      const normalDistance = (boost ? 1.15 : 1) * Math.max(20, 19.5 / camera.aspect);
      const distance = THREE.MathUtils.lerp(normalDistance, Math.max(38, 34 / camera.aspect), flourish);
      const angle = elevation - .2 * Math.max(0, 1 - 20 / distance);
      const side = Math.sin(orbit) < 0 ? -1 : 1;
      // Let the shockwave bloom in view before swinging to the side.
      const swing = !reduced && loop ? THREE.MathUtils.smoothstep(loop.elapsed, .26, .93) * flourish : 0;
      const azimuth = state.yaw + orbit + angleDifference(side * 1.15, orbit) * swing;
      desiredCamera.set(anchor.x + Math.sin(azimuth) * distance * Math.cos(angle), anchor.y + 2 + Math.sin(angle) * distance, anchor.z + Math.cos(azimuth) * distance * Math.cos(angle));
      const lead = 7 * (1 - flourish);
      look.set(anchor.x - Math.sin(state.yaw) * lead, anchor.y + 4.3 + 6.1 * flourish, anchor.z - Math.cos(state.yaw) * lead);
    } else {
      const introOffset = narrow ? 0 : -9;
      desiredCamera.set(state.x + introOffset, state.y + (narrow ? 17 : 12), state.z + introDistance);
      look.set(state.x + introOffset, state.y + introHeight, state.z - 35);
    }
    if (firstFrame) {
      camera.position.copy(desiredCamera);
      cameraLook.copy(look);
      firstFrame = false;
    }
    camera.position.lerp(desiredCamera, 1 - Math.exp(-(loop ? 8 : 3) * dt));
    cameraLook.lerp(look, 1 - Math.exp(-(loop ? 8 : 4) * dt)); camera.lookAt(cameraLook);
    const kick = impacts.update(active ? dt : 0, camera);
    camera.fov = damp(camera.fov, (boost && active ? 65 : 55) + 6 * kick, kick > .01 ? 15 : 2, dt);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();

    if (night !== nightTarget) {
      night = reduced ? nightTarget : THREE.MathUtils.clamp(night + (nightTarget ? 1 : -1) * dt * 1.6, 0, 1);
      dragon.setNight(night);
      bloom.strength = .5 + .15 * night;
    }
    if (active) scenery.field.advance(dt, state);

    for (let side = 0; side < 2; side++) {
      const trail = trails[side]; dragon.tips[side].getWorldPosition(temp);
      if (!trail.initialized || !active) { trail.history.forEach(point => point.copy(temp)); trail.initialized = true; }
      else { const last = trail.history.pop()!; last.copy(temp); trail.history.unshift(last); }
      for (let i = 0; i < trailLength; i++) {
        const point = trail.history[i], width = ((boost ? 0.24 : 0.12) + .16 * flourish) * (1 - i / trailLength) + 0.02;
        // Give the ribbon depth as well as height so vertical climbs leave a visible arc.
        const wx = width * Math.sin(state.yaw) * flourish, wz = width * Math.cos(state.yaw) * flourish;
        trail.positions.set([point.x - wx, point.y + width, point.z - wz, point.x + wx, point.y - width, point.z + wz], i * 6);
      }
      trail.mesh.geometry.attributes.position.needsUpdate = true;
      trail.material.uniforms.opacity.value = active ? Math.min(0.85, state.speed / 22) : 0;
    }
    if (charging && active) chargeTime += dt;
    const charge = chargeFraction(chargeTime);
    if (charging && active && effectsEnabled) effects?.breathe(charge);
    plasma.update(time);
    const { root, tail } = plasma.charge;
    root.visible = charging && active;
    plasma.light.intensity = 0;
    if (root.visible) {
      dragon.mouth.getWorldPosition(root.position);
      forward.set(0, 0, -1).applyQuaternion(dragon.root.quaternion);
      root.position.addScaledVector(forward, 1 + charge * 1.7);
      root.quaternion.copy(dragon.root.quaternion);
      root.scale.setScalar(fireballRadius(charge) * (1 + Math.sin(time * 21) * .045));
      tail.scale.z = 1.3;
      plasma.light.position.copy(root.position);
      plasma.light.intensity = 20 + charge * 75;
    }
    if (!paused) {
      for (let i = shots.length - 1; i >= 0; i--) {
        const shot = shots[i], position = shot.orb.root.position;
        previousShot.copy(position);
        shot.age += dt;
        position.addScaledVector(shot.velocity, dt);
        shot.orb.tail.scale.z = Math.min(8, shot.age * 70 / shot.radius);
        const hit = scenery.field.strike(previousShot, position, shot.radius);
        if (hit || shot.age > SHOT_LIFETIME) {
          if (hit) position.lerpVectors(previousShot, position, hit.t);
          if (hit?.broken) shatter(hit.broken);
          else if (hit) impacts.blast(position, 4.5 + 3 * shot.radius);
          else burst(position, shot.radius * 1.6);
          removeShot(i);
        }
      }
      for (let i = debris.length - 1; i >= 0; i--) {
        const b = debris[i];
        b.age += dt;
        if (b.age >= 1.5) {
          scene.remove(b.mesh);
          b.mesh.dispose();
          b.mesh.geometry.dispose();
          (b.mesh.material as THREE.Material).dispose();
          debris.splice(i, 1);
          continue;
        }
        (b.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.5 * Math.exp(-6 * b.age);
        b.directions.forEach((v, j) => {
          fragment.position.copy(v).multiplyScalar(b.radius * (.48 + b.age * 1.7));
          fragment.position.y -= 14 * b.age * b.age;
          fragment.rotation.set(j + v.x * b.age * 4, v.y * b.age * 5, j * .36);
          const size = (.12 + (j % 5) * .035) * b.radius * (1 - b.age / 1.5);
          fragment.scale.set(size * .65, size * 1.2, size * .83);
          fragment.updateMatrix();
          b.mesh.setMatrixAt(j, fragment.matrix);
        });
        b.mesh.instanceMatrix.needsUpdate = true;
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
    if (!charging && shots.length) {
      const last = shots[shots.length - 1];
      plasma.light.position.copy(last.orb.root.position);
      plasma.light.intensity = 45 * last.radius;
    }
    const scored = scenery.field.hits > beforeHits;
    if (scored && !loop) loop = startLoop(state);
    scenery.update(time, paused || (reduced && !flying) ? 0 : dt, camera, night);
    if (loop && !charging) crosshair.style.visibility = 'hidden';
    else if (active) {
      // Project the actual flight path even when banking or orbiting the camera.
      dragon.mouth.getWorldPosition(muzzle);
      forward.set(0, 0, -1).applyQuaternion(dragon.root.quaternion);
      const range = launchSpeed(charge, state.speed) * SHOT_LIFETIME;
      aim.copy(muzzle).addScaledVector(forward, range);
      const hit = scenery.field.trace(muzzle, aim, fireballRadius(charge));
      aim.copy(muzzle).addScaledVector(forward, hit ? range * hit.t : 140).project(camera);
      crosshair.style.visibility = aim.z > -1 && aim.z < 1 ? 'visible' : 'hidden';
      crosshair.style.left = `${50 + aim.x * 50}%`;
      crosshair.style.top = `${50 - aim.y * 50}%`;
      crosshair.classList.toggle('on-target', !!hit?.broken);
    }
    if (sound && soundGain) soundGain.gain.setTargetAtTime(audible && active ? 0.02 + state.speed * 0.001 : 0, sound.currentTime, 0.2);

    telemetryTime += dt;
    if (scored || telemetryTime > 0.1) {
      telemetryTime = 0;
      const distances = destinations.map(d => Math.hypot(state.x - d.position[0], state.y - d.position[1] - 10, state.z - d.position[2]));
      const nearestIndex = distances.indexOf(Math.min(...distances));
      const nearest = destinations[nearestIndex];
      if (lastDiscovery && distances[destinations.findIndex(d => d.id === lastDiscovery)] > 24) lastDiscovery = null;
      if (active && !loop && distances[nearestIndex] < 12 && lastDiscovery !== nearest.id) {
        lastDiscovery = nearest.id; target = null; paused = true; state.speed = 0; cancelInput(); onDiscover(nearest.id);
      }
      onTelemetry({ speed: state.speed, altitude: state.y, charge, charging, x: state.x, z: state.z, yaw: state.yaw, nearest: nearest.id, distance: distances[nearestIndex], target, hits: scenery.field.hits, looping: !!loop });
    }
    composer.render();
    labels.render(renderer, camera, flying, target);
  }
  raf = requestAnimationFrame(frame);

  return {
    setNight(value: boolean) { nightTarget = Number(value); },
    start() {
      if (flying) return;
      enableAudio();
      flying = true; paused = false; state.speed = 12; cancelInput(); canvas.focus({ preventScroll: true });
    },
    pause(value: boolean) { paused = value; cancelInput(); },
    travel(id: DestinationId) {
      enableAudio();
      if (loop) { state.pitch = 0; state.roll = 0; loop = null; }
      flying = true; paused = false; target = id; lastDiscovery = null; orbit = 0; elevation = 0.28; cancelInput(); canvas.focus({ preventScroll: true });
    },
    reset() {
      loop = null;
      while (shots.length) removeShot(shots.length - 1);
      Object.assign(state, initialFlight()); target = null; lastDiscovery = null; orbit = 0; elevation = 0.28; cancelInput(); trails.forEach(t => { t.initialized = false; });
    },
    control(code: string, held: boolean) { target = null; if (held) keys.add(code); else keys.delete(code); },
    charge(held: boolean) { if (held) beginCharge(); else releaseCharge(); },
    cancelCharge,
    setEffects(enabled: boolean) {
      effectsEnabled = enabled;
      if (enabled) enableAudio();
      effects?.setEnabled(enabled);
    },
    async toggleSound() {
      sound ??= new AudioContext();
      if (!soundSource) {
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
      labels.dispose();
      effects?.stopBreath(); soundSource?.stop(); void sound?.close();
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
      scene.traverse(object => {
        if (object instanceof THREE.InstancedMesh) object.dispose();
        if ('geometry' in object) geometries.add((object as THREE.Mesh).geometry);
        if ('material' in object) { const material = (object as THREE.Mesh).material; (Array.isArray(material) ? material : [material]).forEach(m => materials.add(m)); }
      });
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); texture.dispose();
      composer.passes.forEach(pass => pass.dispose()); composer.dispose(); renderer.dispose(); canvas.remove();
    },
  };
}

export type WorldEngine = ReturnType<typeof createWorld>;
