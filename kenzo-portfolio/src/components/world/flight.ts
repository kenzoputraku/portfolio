/** Flight simulation is independent of rendering so controls remain consistent at any frame rate. */
export interface FlightState {
  x: number; y: number; z: number;
  yaw: number; pitch: number; roll: number; speed: number;
}

export const initialFlight = (): FlightState => ({ x: 0, y: 37, z: 84, yaw: 0, pitch: 0, roll: 0, speed: 0 });
export const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const angleDifference = (target: number, current: number) => Math.atan2(Math.sin(target - current), Math.cos(target - current));
export const MAX_CHARGE_SECONDS = 2.4;
export const chargeFraction = (seconds: number) => Math.max(0, Math.min(1, seconds / MAX_CHARGE_SECONDS));
export const fireballRadius = (charge: number) => 0.35 + Math.max(0, Math.min(1, charge)) * 1.65;

export const LOOP_SECONDS = 2.4;
export const LOOP_RADIUS = 8.5;

export function startLoop(state: FlightState) {
  return { origin: { ...state }, elapsed: 0, blend: 0 };
}

// Steer the plane of the loop using the normal flight controls. Only carry
// excess forward speed, so cruising still draws a closed circle in the sky.
export function advanceLoop(state: FlightState, loop: ReturnType<typeof startLoop>, keys: ReadonlySet<string>, dt: number) {
  const { origin } = loop;
  const { x, z } = origin;
  advanceFlight(origin, keys, dt);
  const carry = Math.max(0, origin.speed - 12) * .01;
  origin.x = x + (origin.x - x) * carry;
  origin.z = z + (origin.z - z) * carry;
  const pace = 1 + (origin.speed - 12) * .014;
  loop.elapsed = Math.min(LOOP_SECONDS, loop.elapsed + dt * pace);
  const phase = 2 * Math.PI * loop.elapsed / LOOP_SECONDS;
  const angle = phase + .18 * Math.sin(phase);
  const forward = LOOP_RADIUS * Math.sin(angle);
  const ease = Math.min(1, loop.elapsed / .64, (LOOP_SECONDS - loop.elapsed) / .64);
  loop.blend = ease * ease * (3 - 2 * ease);
  state.x = origin.x - Math.sin(origin.yaw) * forward;
  state.z = origin.z - Math.cos(origin.yaw) * forward;
  state.y = origin.y + LOOP_RADIUS * (1 - Math.cos(angle));
  state.yaw = origin.yaw;
  state.pitch = angle + origin.pitch;
  state.roll = origin.roll;
  const tangentialSpeed = pace * 2 * Math.PI * LOOP_RADIUS / LOOP_SECONDS * (1 + .18 * Math.cos(phase));
  state.speed = origin.speed + (tangentialSpeed - origin.speed) * loop.blend;
  if (loop.elapsed < LOOP_SECONDS) return false;
  Object.assign(state, origin);
  return true;
}

export function advanceFlight(state: FlightState, keys: ReadonlySet<string>, dt: number, target?: [number, number, number] | null) {
  dt = Math.min(Math.max(dt, 0), 0.05);
  let turn = Number(keys.has('KeyA') || keys.has('ArrowLeft')) - Number(keys.has('KeyD') || keys.has('ArrowRight'));
  const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const brake = keys.has('KeyS') || keys.has('ArrowDown');
  let speed = brake ? 0 : boost ? 46 : (keys.has('KeyW') || keys.has('ArrowUp')) ? 27 : 12;
  let pitch = (Number(keys.has('Space')) - Number(keys.has('KeyQ'))) * 0.55;

  if (target) {
    const dx = target[0] - state.x, dz = target[2] - state.z;
    const horizontal = Math.hypot(dx, dz);
    turn = Math.max(-1, Math.min(1, angleDifference(Math.atan2(-dx, -dz), state.yaw) * 2));
    pitch = Math.max(-0.55, Math.min(0.55, Math.atan2(target[1] - state.y, horizontal)));
    speed = Math.min(33, Math.max(7, horizontal * 0.55));
  }
  // Gently turn toward the archipelago at the edge of the playable sky.
  if (Math.hypot(state.x, state.z + 140) > 650) {
    turn = Math.max(-1, Math.min(1, angleDifference(Math.atan2(state.x, state.z + 140), state.yaw) * 2));
  }
  state.speed = damp(state.speed, speed, brake ? 3 : 1.6, dt);
  state.yaw += turn * (boost ? 0.9 : 1.25) * dt;
  state.pitch = damp(state.pitch, pitch, 3, dt);
  state.roll = damp(state.roll, turn * 0.55, 4, dt);
  state.x -= Math.sin(state.yaw) * Math.cos(state.pitch) * state.speed * dt;
  state.z -= Math.cos(state.yaw) * Math.cos(state.pitch) * state.speed * dt;
  state.y = Math.max(5, Math.min(175, state.y + Math.sin(state.pitch) * state.speed * dt));
  return state;
}
