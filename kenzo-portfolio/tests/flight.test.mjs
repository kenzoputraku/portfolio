import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Scene } from 'three';
import ts from 'typescript';

function worldModule(name) {
  const source = readFileSync(new URL(`../src/components/world/${name}.ts`, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 } }).outputText;
  const code = compiled.replace("from 'three'", `from '${import.meta.resolve('three')}'`);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}
const { initialFlight, advanceFlight, chargeFraction, fireballRadius } = await worldModule('flight');
const { destinations } = await worldModule('destinations');
const { createIslandField, MAX_BREAKABLES, RESPAWN_SECONDS } = await worldModule('islands');
function simulate(keys, seconds, fps = 60, state = initialFlight(), target = null) {
  for (let frame = 0; frame < seconds * fps; frame++) advanceFlight(state, new Set(keys), 1 / fps, target);
  return state;
}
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
