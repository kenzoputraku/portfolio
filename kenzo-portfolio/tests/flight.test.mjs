import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/world/flight.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 } }).outputText;
const { initialFlight, advanceFlight, chargeFraction, fireballRadius } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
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
  for (const target of [[0,32,-45],[-94,53,-122],[92,68,-156],[-49,87,-276],[139,41,-326],[-145,46,-377]]) {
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
