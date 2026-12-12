import { destinations, type Destination } from './destinations';
import { angleDifference, type FlightState } from './flight';

export const STOP_SECONDS = 10;
export const APPROACH_SECONDS = 6.5;
export const tourStops = destinations.map(destination => ({
  destination,
  story: {
    about: 'Kenzo is a software engineer in Seattle who builds cloud services, iOS apps and machine learning projects.',
    projects: 'His projects range from a photo-based nutrition app to a model that spots AI-generated images.',
    experience: 'At AWS, Kenzo works on Amazon S3. At ServiceNow, he helped Stream Connect grow from 2 to 50 customers.',
    education: 'Kenzo graduated cum laude in Computer Science at UC San Diego with a 3.94 GPA.',
    skills: 'His toolkit includes Java, Python, Swift, Kafka, Apache Spark and Iceberg.',
    contact: 'Have an idea or a role in mind? Reach Kenzo by email or find him on LinkedIn and GitHub.',
  }[destination.id],
}));

export function planLeg(state: FlightState, destination: Destination, stop: number | null = null) {
  const [x, y, z] = destination.position;
  const distance = Math.hypot(x - state.x, z - state.z);
  const bearing = distance < .01 ? state.yaw : Math.atan2(state.x - x, state.z - z);
  const turn = angleDifference(bearing, state.yaw);
  const tour = stop !== null;
  return {
    origin: { ...state }, destination, stop, elapsed: 0, holding: false, turn,
    duration: tour ? STOP_SECONDS : Math.min(9, Math.max(2.5, distance / 44, Math.abs(y - state.y) / 25)),
    radius: tour ? destination.radius * .75 : 6,
    arc: Math.min(55, distance * .21),
    side: turn < 0 ? -1 : 1,
  };
}

export type Leg = ReturnType<typeof planLeg>;
const smooth = (x: number) => x * x * (3 - 2 * x);

// Fly a curved approach above the cliffs. On tour, circle the crystal slowly
// during the last few seconds, keeping the dragon between the camera and island.
export function advanceLeg(state: FlightState, leg: Leg, seconds: number) {
  if (leg.holding) return false;
  leg.elapsed = Math.min(leg.duration, leg.elapsed + seconds);
  const { origin, radius, arc, side, turn } = leg;
  const [x, y, z] = leg.destination.position;
  const tour = leg.stop !== null;
  const approach = tour ? APPROACH_SECONDS : leg.duration;
  const phase = Math.min(1, leg.elapsed / approach);
  const t = smooth(phase);
  const orbit = tour ? smooth(Math.max(0, (leg.elapsed - approach) / (STOP_SECONDS - approach))) : 0;
  const heading = origin.yaw + turn + side * orbit * .94;
  const lift = Math.sin(Math.PI * t);
  const curve = side * arc * .52 * lift;
  const px = state.x, py = state.y, pz = state.z;
  state.x = origin.x + (x + Math.sin(heading) * radius - origin.x) * t + Math.cos(heading) * curve;
  state.z = origin.z + (z + Math.cos(heading) * radius - origin.z) * t - Math.sin(heading) * curve;
  state.y = origin.y + (y + (tour ? 16 : 10) - origin.y) * t + arc * lift;
  const desired = Math.atan2(state.x - x, state.z - z);
  const face = smooth(Math.min(1, phase * 3));
  state.yaw = origin.yaw + (turn + angleDifference(desired, origin.yaw + turn)) * face;
  state.roll = origin.roll * (1 - face) + side * (.34 * Math.sin(Math.PI * face) - .2 * lift + .13 * Math.sin(Math.PI * orbit));
  state.pitch = origin.pitch * (1 - face) + .29 * Math.sin(2 * Math.PI * t);
  state.speed = seconds > 0 ? Math.hypot(state.x - px, state.y - py, state.z - pz) / seconds : state.speed;
  return leg.elapsed >= leg.duration;
}
