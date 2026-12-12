import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, PerspectiveCamera, Scene, Vector3 } from 'three';
import ts from 'typescript';

function worldModuleUrl(name) {
  const source = readFileSync(new URL(`../src/components/world/${name}.ts`, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 } }).outputText;
  const code = compiled.replace(/from '(three[^']*|\.\/\w+)'/g, (_, path) => {
    const url = path.startsWith('./') ? worldModuleUrl(path.slice(2)) : import.meta.resolve(path);
    return `from '${url}'${path.endsWith('.json') ? " with { type: 'json' }" : ''}`;
  });
  return `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
}
const worldModule = name => import(worldModuleUrl(name));
const { initialFlight, advanceFlight, chargeFraction, fireballRadius, startLoop, advanceLoop, LOOP_RADIUS, LOOP_SECONDS } = await worldModule('flight');
const { destinations } = await worldModule('destinations');
const { weatherAt, blendWeather } = await worldModule('weather');
const { createRainAudio, renderRain } = await worldModule('rainAudio');
const { advanceLeg, planLeg, tourStops, STOP_SECONDS, APPROACH_SECONDS } = await worldModule('guidance');
const { createIslandLabels } = await worldModule('labels');
const { BLAST_SECONDS, renderExplosion, renderBreath, createFlightEffects } = await worldModule('flightEffects');
const { createIslandField, MAX_BREAKABLES, RESPAWN_SECONDS } = await worldModule('islands');
function simulate(keys, seconds, fps = 60, state = initialFlight(), target = null) {
  for (let frame = 0; frame < seconds * fps; frame++) advanceFlight(state, new Set(keys), 1 / fps, target);
  return state;
}
test('weather cycles every two minutes, including manual starts and missed ticks', () => {
  assert.equal(weatherAt('Clear', 119999), 'Clear');
  assert.equal(weatherAt('Clear', 120000), 'Rain');
  assert.equal(weatherAt('Clear', 240000), 'Mist');
  assert.equal(weatherAt('Clear', 360000), 'Snow');
  assert.equal(weatherAt('Clear', 480000), 'Clear');
  assert.equal(weatherAt('Snow', 120000), 'Clear');
  assert.equal(weatherAt('Rain', 720001), 'Snow');
  const blend = { rain: 1, mist: 0, snow: 0 };
  blendWeather(blend, 'Snow', .5);
  assert.ok(blend.rain > 0 && blend.rain < 1 && blend.snow === 1 - blend.rain);
  blendWeather(blend, 'Clear', 6);
  assert.ok(blend.rain + blend.snow < .005);
});

test('rain has steady ambience and headroom, fades, and reuses one stereo loop', () => {
  let seed = 52;
  const samples = new Float32Array(24000);
  renderRain(samples, 24000, () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const rms = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
  assert.ok(rms > .025 && rms < .1);
  assert.ok(samples.every(sample => Math.abs(sample) < 1));
  const events = [];
  const gain = { setTargetAtTime(value, now, fade) { events.push([value, fade]); } };
  const node = { connect() {}, disconnect() {} };
  const source = { ...node, start() { this.starts++; }, starts: 0, stop() { this.stopped = true; } };
  const rain = createRainAudio({
    currentTime: 0, destination: node, createGain: () => ({ ...node, gain }),
    createBuffer: (channels, length) => {
      assert.equal(channels, 2);
      return { getChannelData: () => new Float32Array(length) };
    },
    createBufferSource: () => source,
  });
  rain.set(0);
  assert.equal(source.starts, 0);
  for (const volume of [1, 1, .45, 0, 1]) rain.set(volume);
  assert.equal(source.starts, 1);
  assert.equal(source.loop, true);
  assert.equal(events.length, 4);
  assert.ok(events[0][0] > events[1][0] && events[1][0] > 0 && events[2][0] === 0);
  assert.ok(events.every(([, fade]) => fade > 0));
  rain.dispose();
  assert.equal(source.stopped, true);
});

test('tour reaches every island in one minute of active flight and can pause midair', () => {
  const state = initialFlight();
  assert.deepEqual(tourStops.map(s => s.destination), destinations);
  assert.equal(tourStops.length * STOP_SECONDS, 60);
  for (const [index, { destination, story }] of tourStops.entries()) {
    assert.ok(story.length > 20);
    const leg = planLeg(state, destination, index);
    const [x, y, z] = destination.position;
    assert.equal(advanceLeg(state, leg, 2), false);
    const midair = { ...state };
    leg.holding = true;
    assert.equal(advanceLeg(state, leg, 12), false);
    assert.deepEqual(state, midair);
    leg.holding = false;
    assert.equal(advanceLeg(state, leg, APPROACH_SECONDS - 2), false);
    const approach = { ...state };
    assert.ok(Math.hypot(state.x - x, state.z - z) < destination.radius && state.y > y);
    assert.equal(advanceLeg(state, leg, STOP_SECONDS - APPROACH_SECONDS), true);
    assert.ok(Math.hypot(state.x - approach.x, state.z - approach.z) > 5);
    assert.ok(Math.hypot(state.x - x, state.z - z) < destination.radius && state.y > y);
  }
});

test('guided flight moves to the intended crystal from different altitudes and headings', () => {
  for (const destination of destinations) {
    const [x, y, z] = destination.position;
    for (const state of [initialFlight(), { ...initialFlight(), x: -414, y: 124, z: -345, yaw: 9.35 }]) {
      const leg = planLeg(state, destination);
      assert.ok(leg.duration > 0 && leg.duration <= 9);
      assert.equal(advanceLeg(state, leg, leg.duration / 2), false);
      assert.notEqual(state.z, leg.origin.z);
      assert.equal(advanceLeg(state, leg, leg.duration / 2), true);
      assert.ok(Math.hypot(state.x - x, state.y - y - 10, state.z - z) < 12);
      assert.ok(Math.abs(state.x - 6 * Math.sin(state.yaw) - x) < 1e-6);
      assert.ok(Math.abs(state.z - 6 * Math.cos(state.yaw) - z) < 1e-6);
    }
  }
});

test('ground blasts have a clear attack, sustained rumble and silent endpoints', () => {
  for (const rate of [44100, 48000]) {
    let seed = 73;
    const samples = new Float32Array(Math.ceil(rate * BLAST_SECONDS));
    renderExplosion(samples, rate, () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
    const rms = (start, end) => {
      const audio = samples.subarray(start * rate, end * rate);
      return Math.sqrt(audio.reduce((sum, value) => sum + value * value, 0) / audio.length);
    };
    assert.ok(samples.every(value => Math.abs(value) <= .59));
    assert.ok(samples[0] === 0 && samples.at(-1) === 0);
    const attack = rms(0, .15), tail = rms(.65, 1);
    assert.ok(attack > .12 && tail > .015 && tail < attack / 2);
    assert.ok(rms(BLAST_SECONDS - .1, BLAST_SECONDS) < .001);
  }
});
test('breath sustains through the loop point at common playback rates', () => {
  for (const rate of [44100, 48000]) {
    const data = new Float32Array(Math.ceil(rate * 2.85));
    let seed = 98;
    const start = renderBreath(data, rate, () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
    assert.ok(data.every(value => Math.abs(value) <= 1));
    assert.ok(data.some(value => Math.abs(value) > .35));
    assert.ok(Math.abs(data.at(-1) - data[Math.round(start * rate) - 1]) < .001);
  }
});

test('breath swells gently, settles at full charge and fades on release or mute', () => {
  const sources = [], gains = [];
  const node = { connect: next => next, disconnect() {} };
  const param = () => ({ value: 1, setTargetAtTime(value) { this.value = value; } });
  const effects = createFlightEffects({
    sampleRate: 44100, currentTime: 1, destination: node,
    createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
    createGain() { const gain = param(); gains.push(gain); return { ...node, gain }; },
    createBiquadFilter: () => ({ ...node, frequency: param() }),
    createBufferSource: () => ({
      ...node, playbackRate: param(), start() { sources.push(this); }, stop(time) { this.stopTime = time; },
    }),
  });
  effects.breathe(0);
  const startPitch = sources[0].playbackRate.value, startLevel = gains[1].value;
  effects.breathe(.5);
  const midway = gains[1].value;
  effects.breathe(.95);
  const peak = gains[1].value;
  effects.breathe(1);
  effects.breathe(1);
  assert.equal(sources.length, 1);
  assert.ok(sources[0].loop && sources[0].playbackRate.value > startPitch && gains[1].value > startLevel);
  assert.ok(startLevel < midway && midway < peak && peak <= .16);
  assert.ok(gains[1].value < peak * .8, 'Holding a full charge should ease the breath back');
  assert.ok(sources[0].playbackRate.value < startPitch * 1.2, 'Keep the pitch rise subtle');
  effects.stopBreath();
  effects.stopBreath();
  assert.equal(gains[1].value, 0);
  assert.ok(sources[0].stopTime > 1 && sources[0].stopTime < 1.2);
  effects.breathe(.25);
  effects.setEnabled(false);
  assert.equal(gains[0].value, 0);
  assert.equal(gains[2].value, 0);
  assert.ok(sources[1].stopTime < 1.2);
  effects.setEnabled(true);
  assert.equal(gains[0].value, 1);
  assert.equal(sources.length, 2);
});

test('W advances, S brakes, and Shift is faster than normal flight', () => {
  const normal = simulate(['KeyW'], 5), boost = simulate(['KeyW', 'ShiftLeft'], 5);
  assert.ok(normal.z < 0); assert.ok(boost.z < normal.z - 50); assert.ok(boost.speed > normal.speed * 1.6);
  assert.ok(simulate(['KeyS'], 4, 60, normal).speed < 0.01);
});
test('diagonal turns go in the correct directions and bank smoothly', () => {
  const right = simulate(['KeyW', 'KeyD'], 1), left = simulate(['KeyW', 'KeyA'], 1);
  assert.ok(right.x > 0 && right.z < 84 && right.roll < 0);
  assert.ok(left.x < 0 && left.z < 84 && left.roll > 0);
  assert.ok(Math.abs(right.x + left.x) < 0.001);
});
test('flight remains consistent at 30, 60, and 120 frames per second', () => {
  const slow = simulate(['KeyW'], 8, 30), fast = simulate(['KeyW'], 8, 120);
  assert.ok(Math.abs(slow.speed - fast.speed) < 0.001); assert.ok(Math.abs(slow.z - fast.z) < 0.4);
});
test('climb and descend obey the altitude bounds', () => {
  assert.equal(simulate(['KeyW', 'Space'], 40).y, 175); assert.equal(simulate(['KeyW', 'KeyQ'], 40).y, 5);
});
test('a victory loop travels in a vertical circle, inverts at the crest and exits level at the entry speed', () => {
  for (const fps of [30, 60, 120]) {
    const state = { ...initialFlight(), speed: 12, yaw: 1.24 };
    const entry = { ...state };
    const loop = startLoop(state);
    for (let frame = 1; frame <= LOOP_SECONDS * fps; frame++) {
      const done = advanceLoop(state, loop, new Set(), 1 / fps);
      const dx = state.x - entry.x, dz = state.z - entry.z;
      assert.ok(Math.abs(Math.hypot(dx, dz, state.y - entry.y - LOOP_RADIUS) - LOOP_RADIUS) < 1e-6);
      assert.ok(Math.abs(dx * Math.cos(entry.yaw) - dz * Math.sin(entry.yaw)) < 1e-6);
      if (frame === LOOP_SECONDS * fps / 2) {
        assert.ok(Math.abs(state.pitch - Math.PI) < 1e-6);
        assert.equal(state.y, entry.y + 2 * LOOP_RADIUS);
        assert.equal(state.roll, 0);
        assert.equal(done, false);
      }
    }
    assert.equal(advanceLoop(state, loop, new Set(), .001), true);
    assert.deepEqual(state, { ...entry, pitch: 0, roll: 0 });
    advanceFlight(state, new Set(['KeyA']), .05);
    assert.ok(state.yaw > entry.yaw);
  }
});
test('steering, altitude, throttle and brake all respond during the dive and persist at exit', () => {
  function dive(...controls) {
    const state = { ...initialFlight(), speed: 12 };
    const loop = startLoop(state);
    const keys = new Set(controls);
    for (let i = 0; i < 72; i++) advanceLoop(state, loop, new Set(), 1 / 60);
    for (let i = 0; i < 26; i++) advanceLoop(state, loop, keys, 1 / 60);
    const midair = { ...state };
    for (let i = 0; i < 120; i++) if (advanceLoop(state, loop, keys, 1 / 60)) break;
    return { midair, state };
  }
  const left = dive('KeyA', 'Space'), right = dive('KeyD', 'KeyQ');
  assert.ok(left.midair.yaw > .45 && right.midair.yaw < -.45);
  assert.ok(left.midair.roll > 0 && right.midair.roll < 0);
  assert.ok(left.midair.y > right.midair.y + 2);
  assert.ok(left.state.yaw > 1 && right.state.yaw < -1);
  assert.ok(left.state.y > 37 && right.state.y < 37);
  const brake = dive('KeyS'), boost = dive('ShiftLeft'), normal = dive('KeyW');
  assert.ok(boost.midair.speed > normal.midair.speed && normal.midair.speed > brake.midair.speed);
  assert.ok(boost.state.speed > 35 && brake.state.speed < 1);
});
test('guided flight can approach all six crystal locations', () => {
  for (const {position: [x,y,z]} of destinations) {
    const target = [x,y+10,z];
    const state = initialFlight(); let arrived = false;
    for (let frame = 0; frame < 60 * 60; frame++) {
      advanceFlight(state, new Set(), 1 / 60, target);
      if (Math.hypot(state.x-target[0],state.y-target[1],state.z-target[2]) < 12) { arrived = true; break; }
    }
    assert.ok(arrived, `Could not approach ${target}`);
  }
});
test('3D labels and flight shortcuts stay above crystals and clear of one another', () => {
  const buttons = [];
  const layer = { hidden: false, querySelector() {
    const button = { style: {}, classList: { toggle() {} } };
    buttons.push(button);
    return button;
  }};
  const labels = createIslandLabels(layer);
  const camera = new PerspectiveCamera(55, 1, .2, 2100);
  let draws = 0;
  const renderer = {
    autoClear: true, clearDepth() {},
    render(scene, view) {
      draws++;
      const boxes = [];
      assert.ok(scene.children[0].visible, 'The nearby About island should have a label');
      scene.children.forEach((mesh, i) => {
        assert.equal(mesh.visible, buttons[i].style.visibility === 'visible');
        if (!mesh.visible) return;
        const bounds = new Box3().setFromObject(mesh);
        const crystal = new Vector3(...destinations[i].position);
        crystal.y += 14;
        crystal.project(camera);
        assert.ok(bounds.min.y > (1 + crystal.y) * view.top / 2);
        assert.ok(bounds.max.z - bounds.min.z > 1);
        assert.ok(boxes.every(box => !box.intersectsBox(bounds)));
        boxes.push(bounds);
      });
    },
  };
  for (const [width, height] of [[1280, 720], [390, 844]]) {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const distance = Math.max(20, 19.5 / camera.aspect);
    const angle = .28 - .2 * Math.max(0, 1 - 20 / distance);
    camera.position.set(0, 39 + distance * Math.sin(angle), 84 + distance * Math.cos(angle));
    camera.lookAt(0, 41.3, 77);
    camera.updateMatrixWorld();
    labels.resize(width, height);
    labels.render(renderer, camera, true, null);
    assert.equal(renderer.autoClear, true);
  }
  layer.hidden = true;
  labels.render(renderer, camera, true, null);
  assert.equal(draws, 2);
  // A dragon passing in front of a title must also hide that title's click area.
  layer.hidden = false;
  const [left, top] = buttons[0].style.transform.match(/[\d.]+/g).map(Number);
  const x = left + parseFloat(buttons[0].style.width) / 2;
  const y = top + parseFloat(buttons[0].style.height) / 2;
  const dragon = new Vector3(2 * x / 390 - 1, 1 - 2 * y / 844, .99).unproject(camera);
  labels.render({ ...renderer, render() {} }, camera, true, 'about', dragon);
  assert.equal(buttons[0].style.visibility, 'hidden');
  labels.dispose();
  assert.ok(buttons.every(b => b.style.visibility === 'hidden'));
});
test('charge grows with hold time, caps at 2.4 seconds, and scales the shot', () => {
  assert.equal(chargeFraction(-1), 0); assert.equal(chargeFraction(1.2), 0.5); assert.equal(chargeFraction(2.4), 1); assert.equal(chargeFraction(100), 1);
  assert.equal(fireballRadius(chargeFraction(0)), 0.35); assert.equal(fireballRadius(chargeFraction(2.4)), 2);
  assert.ok(fireballRadius(chargeFraction(1.8)) > fireballRadius(chargeFraction(0.3)));
});

function makeField() {
  let seed = 73;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  return createIslandField(destinations, initialFlight(), random);
}

test('direct contact and plasma share one score and cannot double-count a shattered island', () => {
  const field = makeField();
  const player = initialFlight();
  const [first, second] = field.slots;
  const [x, y, z] = first.position;
  const body = { x, y, z, speed: 46 };
  assert.equal(field.collide(body, 'guided'), null);
  assert.equal(field.hits, 0);
  assert.equal(field.collide(body), first);
  assert.equal(field.collide(body), null);
  assert.equal(field.strike(player, body, 1), null);
  assert.equal(field.hits, 1);
  const end = { x: second.position[0], y: player.y, z: second.position[2] };
  assert.equal(field.trace(player, end, .35).broken, second);
  assert.equal(field.hits, 1);
  assert.equal(field.strike(player, end, .35).broken, second);
  assert.equal(field.collide({ ...end, speed: 46 }), null);
  assert.equal(field.hits, 2);
  field.advance(RESPAWN_SECONDS + .1, player);
  assert.equal(field.hits, 2);
});

test('a cliff cannot award a second point from the loop itself or from continuing to push forward', () => {
  const field = makeField();
  const [x, y, z] = destinations[0].position;
  const state = { ...initialFlight(), x, y: 5, z: z + 17, speed: 46 };
  field.collide(state);
  assert.equal(field.hits, 1);
  const loop = startLoop(state);
  for (let i = 0; i < 145; i++) {
    if (advanceLoop(state, loop, new Set(), 1 / 60)) break;
    const priorZ = state.z;
    field.collide(state, 'loop');
    loop.origin.z += state.z - priorZ;
  }
  assert.ok(state.z > z + 25, 'The loop moved away from the cliff');
  for (let i = 0; i < 400; i++) {
    advanceFlight(state, new Set(), 1 / 60);
    field.collide(state);
  }
  assert.equal(field.hits, 1);
  state.y = y + 10;
  field.collide(state);
  assert.equal(field.hits, 1);
  state.y = 5;
  state.z = z + 17;
  field.collide(state);
  assert.equal(field.hits, 2);
});

test('night makes the dragon white and daylight restores the original materials', async () => {
  const { createDragon } = await worldModule('dragon');
  const dragon = createDragon();
  const skin = dragon.root.children[0].material;
  const day = skin.color.clone();
  dragon.setNight(1);
  assert.equal(skin.color.getHex(), 0xffffff);
  assert.ok(skin.emissive.r > 0);
  dragon.setNight(0);
  assert.ok(day.equals(skin.color));
  assert.equal(skin.emissive.getHex(), 0);
});

test('daytime dragons circle independently, remain distant and disappear at night', async () => {
  const { createSkyDragons } = await worldModule('dragon');
  const scene = new Scene(), camera = new PerspectiveCamera();
  camera.position.set(0,45,105);
  const update = createSkyDragons(scene);
  update(0,camera,0);
  assert.equal(scene.children.length,3);
  const initial = scene.children.map(d => d.position.clone());
  update(2,camera,0);
  scene.children.forEach((dragon,i) => {
    assert.ok(dragon.visible && dragon.position.distanceTo(initial[i]) > 10);
    assert.equal(dragon.children.length,2);
    assert.equal(dragon.children[0].rotation.z,-dragon.children[1].rotation.z);
  });
  camera.position.copy(scene.children[0].position);
  update(2,camera,0);
  assert.equal(scene.children[0].visible,false);
  update(2,camera,1);
  assert.ok(scene.children.every(dragon => !dragon.visible));
  camera.position.set(0,45,105);
  update(2,camera,0);
  assert.ok(scene.children.every(dragon => dragon.visible));
});

test('a charged shot stops at each crystal island without damaging it', () => {
  const field = makeField();
  const before = structuredClone(destinations);
  for (const { position: [x,y,z] } of destinations) {
    const hit = field.strike({x,y:y+30,z}, {x,y:y-10,z}, fireballRadius(1));
    assert.ok(hit && hit.t > 0 && hit.t < 1);
    assert.equal(hit.broken, null);
  }
  assert.deepEqual(destinations, before);
  assert.equal(field.hits, destinations.length);
  assert.ok(field.slots.every(s => s.cooldown === 0));
});

test('a fast shot hits the nearest island once, respects the taper and includes the plasma radius', () => {
  const field = makeField();
  const [far,near] = field.slots;
  far.position = [0,50,175];
  near.position = [0,50,125];
  far.radius = near.radius = 10;
  const shoot = (x,y,r) => field.strike({x,y,z:105}, {x,y,z:195}, r);
  assert.equal(shoot(9,35,1), null);
  assert.equal(shoot(11,50,.35), null);
  assert.equal(shoot(11,50,2).broken, near);
  assert.equal(shoot(0,50,1).broken, far);
  assert.equal(shoot(0,50,1), null);
});

test('the two opening targets can be aimed at without breaking them before release', () => {
  const field = makeField();
  const player = initialFlight();
  for (const slot of field.slots.slice(0,2)) {
    const [x,,z] = slot.position;
    const target = { x, y: player.y, z };
    assert.equal(field.trace(player, target, .35).broken, slot);
    assert.equal(slot.cooldown, 0);
    assert.equal(field.strike(player, target, .35).broken, slot);
    assert.equal(field.trace(player, target, .35), null);
  }
});

test('simultaneous destruction and repeated replacements respect the pool cap, delay and clearances', () => {
  const field = makeField();
  const player = {x:215,y:38,z:-190};
  assert.equal(field.slots.length, MAX_BREAKABLES);
  for (let round = 0; round < 50; round++) {
    const previous = field.slots.map(s => s.position);
    for (const slot of field.slots) {
      const [x,y,z] = slot.position;
      assert.equal(field.strike({x,y,z:z+35}, {x,y,z}, .35).broken, slot);
    }
    field.advance(RESPAWN_SECONDS - .1, player);
    assert.ok(field.slots.every(s => s.cooldown > 0));
    field.advance(.11, player);
    assert.equal(field.slots.length, MAX_BREAKABLES);
    field.slots.forEach((s,i) => {
      const [x,,z] = s.position;
      assert.equal(s.cooldown, 0);
      assert.notDeepEqual(s.position, previous[i]);
      assert.ok(Math.hypot(x-player.x,z-player.z) > s.radius+63);
      assert.ok(Math.hypot(x,z+140) <= 550);
      for (const other of [...destinations, ...field.slots]) {
        if (other === s) continue;
        assert.ok(Math.hypot(x-other.position[0],z-other.position[2]) > s.radius+other.radius+26);
      }
    });
  }
});
