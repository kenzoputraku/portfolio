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
