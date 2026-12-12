# Kenzo's floating-island portfolio

A browser-based dragon flight world built with Next.js, React, TypeScript, and Three.js. Six floating islands open the existing About, Projects, Experience, Education, Skills, and Contact sections. The atlas provides direct access without flying. The previous page remains at `/portfolio/classic/`.

## Run locally

On Windows, after installing dependencies, double-click `Start-Portfolio.cmd` in the repository root. Keep its terminal open while visiting [the local portfolio](http://localhost:3000/portfolio/). Closing the server terminal stops the local preview.

```sh
npm ci
npm run dev
```

Open the local URL printed by Next.js. In development, `/` redirects to `/portfolio/` on the same port. On Windows you can start the server with `npm.cmd run dev` from the `kenzo-portfolio` folder.

Webpack development, Turbopack development, and the GitHub Pages build use separate output directories so switching between them keeps their generated files separate.

```sh
npm run lint
npm run test:flight
npm run test:chat
npm run build
```

The build creates a static site in `out/`. No server, account, paid API, or secret is required at runtime.

## Controls

| Input | Action |
| --- | --- |
| W / S | Accelerate / brake |
| A / D | Turn and bank; combine with W for forward turns |
| Shift | Boost |
| Space / Q | Climb / descend |
| Right mouse drag | Orbit the camera |
| R | Recenter camera |
| N or the moon/sun button | Toggle night mode before or during flight |
| Weather menu | Preview a sky or toggle rain sounds |
| Autopilot tour | Fly to all six islands from the welcome screen or atlas |
| Ask more about me | Ask the dragon a question or request a flight |
| Hold left mouse, then release | Charge and fire blue plasma |
| M | Atlas with direct navigation and guided flight |
| Escape / H | Pause and open the flight manual |
| 1-6 | Open portfolio sections in atlas order |

The dragon cruises when W is released; hold S to stop. Charge reaches its maximum after 2.4 seconds. Touch controls provide direction, altitude, boost, and plasma. Flights pause while portfolio panels are open. Losing window focus clears held controls. Getting within 12 world units of a crystal opens its section.

During the day, three distant dragons circle above drifting cloud banks. Look toward the starting horizon to see the sun and a rainbow. At night the dragon turns white under a star field, the Moon, Saturn, and a black hole. Press N again to restore daylight.

The weather changes every two minutes through clear skies, rain, mist and snow. Picking a weather type restarts the timer from that choice. Stereo rain fades in during showers after a click, tap or keypress enables browser audio. The rain sound control works independently of wind, music and flight effects.

Autopilot spends ten seconds on each island and finishes by opening Contact. Pause, skip ahead or select a stop's title to read its story. Use the exit button, steer or charge plasma to take over. The dragon guide answers questions locally. Try “What distributed systems experience does he have?” followed by “Fly there” or ask “Take me to his AWS experience.” You can also open a story directly from an answer.

Fly into an island or hit it with plasma to add a point to the Islands hit counter. Each impact triggers a vertical victory loop. Keep steering, climbing, braking or boosting through the dive. The score lasts until you reload the page. Guided approaches and crystal visits do not score points.

The six crystal islands are permanent. An amber crosshair marks a cracked island. One hit shatters it. After 2.8 seconds of play, a replacement spawns elsewhere. Up to 16 destructible islands can be present at once.

John Powell’s “Test Drive” streams through the YouTube player on repeat at 14% volume. It needs an internet connection. If the browser blocks autoplay, starting the adventure or pressing Play music starts playback. The SFX button toggles the dragon’s breath while charging plasma and the rumble of shattering islands. Both effects work offline and are independent of music and wind.

## Art and implementation

- `src/components/world/DragonWorld.tsx`: React UI, atlas, dialogs, touch controls, and existing portfolio content.
- `engine.ts`: rendering, camera, collisions, crystal interactions, wind trails, plasma, optional wind audio, and cleanup.
- `dragon.ts` renders the original procedural dragon with day and night materials, animated wings, and an articulated tail.
- `scenery.ts` builds the floating rocks, instanced forests, waterfalls, crystals, clouds, and lighting.
- `sky.ts` draws the atmosphere, stars, and celestial objects.
- `plasma.ts` renders the animated energy core, blue flame trails, and local lighting.
- `impacts.ts` draws the expanding shockwaves, light burst and drifting sparks.
- `islands.ts` handles the island pool, random placement, impact prediction, and respawn timing.
- `flight.ts`: frame-rate-independent controls and charge sizing, covered by simulation tests.
- `destinations.ts`: island positions, labels, colors, and section mapping.
- `world.css`: responsive interface and reduced-motion presentation.

The world is generated locally in code and has no paid asset dependencies. The dragon is a stylized first-pass asset, not a film-quality character. A future art upgrade can replace `createDragon()` with a custom rigged GLB and flight clips while preserving the controller, wingtip attachments, and mouth attachment. Blender can be used for modeling, rigging, UVs, and export. A 3D generator is optional; generated meshes still need animation and web optimization. Image/video tools such as Higgsfield are optional for concept art, not required for this world.

WebGL failure leaves the atlas accessible. Reduced-motion preferences stop idle animation; flight begins only after the visitor chooses to enter. Sound starts muted and is synthesized locally after an explicit click.
