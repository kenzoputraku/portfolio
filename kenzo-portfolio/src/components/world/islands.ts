import type { Destination } from './destinations';
import { LOOP_RADIUS } from './flight';

export const MAX_BREAKABLES = 16;
export const RESPAWN_SECONDS = 2.8;
type Point = { x: number; y: number; z: number };
type Island = Pick<Destination, 'position' | 'radius'>;
export type Breakable = Island & { cooldown: number };

// Reuse one slot per island. A failed placement stays hidden and retries later.
export function createIslandField(protectedIslands: readonly Island[], start: Point, random = Math.random) {
  const slots: Breakable[] = [];
  let hits = 0;
  let touching: Island | null = null;
  function place(slot: Breakable, player: Point, starterSide = 0) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const nearby = slot.radius > 0 && attempt < 16;
      const angle = random() * 2 * Math.PI;
      const distance = nearby ? 130 + random() * 225 : 535 * Math.sqrt(random());
      let x = (nearby ? player.x : 0) + Math.sin(angle) * distance;
      let z = (nearby ? player.z : -140) + Math.cos(angle) * distance;
      let y = 25 + random() * 116;
      let radius = 10 + random() * 13;
      if (starterSide && attempt < 16) {
        // Two easy targets flank the route to the first crystal at cruise height.
        x = starterSide * (62 + random() * 8);
        z = -12 + random() * 16;
        radius = 11 + random() * 4;
        y = start.y + radius * (.35 + .32 * random());
      }
      // Preserve the opening skyline and the guided routes through the central islands.
      const depth = start.z + 15 - z;
      if (depth > 0 && Math.abs(x) < depth + radius && y + radius * .2 > 40 + depth * .08) continue;
      if (!starterSide && z > -430 && z < 90 && Math.abs(x) < 185) continue;
      if (Math.hypot(x,z+140) > 550 || Math.hypot(x-start.x,z-start.z) < radius+64 ||
          Math.hypot(x-player.x,z-player.z) < radius+64) continue;
      if (protectedIslands.some(d => Math.hypot(x-d.position[0],z-d.position[2]) < radius+d.radius+27)) continue;
      if (slots.some(s => s.cooldown <= 0 && Math.hypot(x-s.position[0],z-s.position[2]) < radius+s.radius+44)) continue;
      if (slot.radius && Math.hypot(x-slot.position[0],z-slot.position[2]) < 85) continue;
      slot.position = [x,y,z];
      slot.radius = radius;
      slot.cooldown = 0;
      return;
    }
    slot.cooldown = .5;
  }

  for (let i = 0; i < MAX_BREAKABLES; i++) {
    const slot: Breakable = { position: [0,0,0], radius: 0, cooldown: 0 };
    place(slot, start, i === 0 ? -1 : i === 1 ? 1 : 0);
    slots.push(slot);
  }
  function trace(from: Point, to: Point, radius: number) {
    let t = Infinity;
    let broken: Breakable | null = null;
    for (const island of protectedIslands) t = Math.min(t, contact(from, to, radius, island, 13));
    for (const slot of slots) {
      if (slot.cooldown > 0) continue;
      const hit = contact(from, to, radius, slot, slot.radius * .17);
      if (hit < t) { t = hit; broken = slot; }
    }
    return t <= 1 ? { t, broken } : null;
  }

  const solids: (Island | Breakable)[] = [...protectedIslands, ...slots];
  function impact(broken: Breakable | null) {
    hits++;
    if (broken) broken.cooldown = RESPAWN_SECONDS;
  }

  return {
    slots, trace,
    get hits() { return hits; },
    // The crystal approach stays open above the rim. Keep contact latched
    // until the dragon clears the rock, even if it keeps pushing against it.
    collide(player: Point & { speed: number }, mode: 'free' | 'guided' | 'loop' = 'free') {
      for (const island of solids) {
        const rock = 'cooldown' in island ? island : null;
        if (rock && (rock.cooldown > 0 || mode === 'guided')) continue;
        const [x, y, z] = island.position, height = player.y - y;
        const dx = player.x - x, dz = player.z - z, distance = Math.hypot(dx, dz);
        const radius = island.radius * Math.max(.15, 1 + Math.min(0, height) / (island.radius * 2.2)) + 3;
        const bottom = -island.radius * 2.1;
        // A cliff can push the entire loop back by its radius. Flying straight
        // back to the same wall after the dive is still the original impact.
        const clear = height > 7 || height < bottom - 2 || distance > island.radius + 3 + LOOP_RADIUS + 2;
        if (touching === island && mode !== 'loop' && clear) touching = null;
        if (height >= 5 || height <= bottom || distance >= radius) continue;
        if (rock) {
          impact(rock);
          return rock;
        }
        if (mode === 'free' && touching !== island) impact(null);
        touching = island;
        if (height > -3 && mode !== 'loop') player.y = y + 5;
        else {
          player.x = x + (distance ? dx / distance : 0) * radius;
          player.z = z + (distance ? dz / distance : 1) * radius;
          player.speed *= .96;
        }
      }
      return null;
    },
    advance(dt: number, player: Point) {
      for (const slot of slots) {
        if (slot.cooldown <= 0) continue;
        slot.cooldown -= dt;
        if (slot.cooldown <= 0) place(slot, player);
      }
    },
    strike(from: Point, to: Point, radius: number) {
      const hit = trace(from, to, radius);
      if (hit) impact(hit.broken);
      return hit;
    },
  };
}

// Sweep the entire frame's travel, including the plasma radius. Clip the segment
// to the island's height, then intersect a wide rim and a tapered underside.
function contact(from: Point, to: Point, radius: number, island: Island, top: number) {
  const [cx, cy, cz] = island.position, r = island.radius;
  const x = from.x - cx, y = from.y - cy, z = from.z - cz;
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  if (Math.abs(x) > r+radius+Math.abs(dx) || Math.abs(z) > r+radius+Math.abs(dz)) return Infinity;

  function slice(bottom: number, ceiling: number, slope: number) {
    let begin = 0, end = 1;
    if (dy === 0) {
      if (y < bottom || y > ceiling) return Infinity;
    } else {
      const u = (bottom-y)/dy, v = (ceiling-y)/dy;
      begin = Math.max(0, Math.min(u,v));
      end = Math.min(1, Math.max(u,v));
      if (begin > end) return Infinity;
    }
    const ox = x+dx*begin, oz = z+dz*begin;
    const width = r+radius+slope*(y+dy*begin+.22*r);
    const a = dx*dx+dz*dz-(slope*dy)**2;
    const b = ox*dx+oz*dz-width*slope*dy;
    const c = ox*ox+oz*oz-width*width;
    if (c <= 0) return begin;
    const disc = b*b-a*c;
    if (disc < 0) return Infinity;
    const root = c / (Math.sqrt(disc)-b);
    return root >= 0 && root <= end-begin ? begin+root : Infinity;
  }
  return Math.min(slice(-.22*r, top+radius, 0), slice(-2.1*r-radius, -.22*r, .49));
}
