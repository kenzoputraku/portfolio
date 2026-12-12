'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { WorldEngine, WorldTelemetry } from './engine';
import { destinations, DestinationId } from './destinations';
import About from '@/components/sections/About';
import Experience from '@/components/sections/Experience';
import Projects from '@/components/sections/Projects';
import Education from '@/components/sections/Education';
import Skills from '@/components/sections/Skills';
import Contact from '@/components/sections/Contact';
import FlightMusic from './FlightMusic';
import DragonChat from './DragonChat';
import { TourButton, TourPanel, WeatherControl } from './SkyControls';
import './world.css';
import './dragonChat.css';
import './skyControls.css';

type Panel = DestinationId | 'atlas' | 'help' | 'chat' | null;
const sections = { about: About, experience: Experience, projects: Projects, education: Education, skills: Skills, contact: Contact };

function WingMark() {
  return <svg viewBox="0 0 50 40" fill="none" aria-hidden="true"><path d="M25 27C18 12 10 8 2 9c6 5 7 10 7 15 5-4 9-1 16 7 7-8 11-11 16-7 0-5 1-10 7-15-8-1-16 3-23 18Z" stroke="currentColor" strokeWidth="1.4"/><path d="m25 27 0 9M25 24l-3-7 3 2 3-2-3 7Z" fill="currentColor"/></svg>;
}

function Diamond({ color }: { color?: string }) {
  return <svg className="world-diamond" viewBox="0 0 24 32" fill="none" style={{ color }} aria-hidden="true"><path d="m12 1 10 14-10 16L2 15 12 1Z" stroke="currentColor"/><path d="m12 1 3 14-3 16-3-16 3-14ZM2 15h20" stroke="currentColor" opacity=".5"/></svg>;
}

const controls = [
  ['W / S', 'Accelerate / slow down'], ['A / D', 'Bank left / right'], ['Shift', 'Boost your speed'],
  ['Space / Q', 'Climb / descend'], ['Right drag', 'Look around your dragon'], ['Hold left click', 'Charge plasma; release to fire'],
  ['R', 'Recenter the camera'], ['N', 'Switch between day and night'], ['M / Esc', 'Open the atlas / pause'], ['1 – 6', 'Open a portfolio section'],
];

export default function DragonWorld() {
  const labelLayer = useRef<HTMLDivElement>(null);
  const crosshair = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDialogElement>(null);
  const [engine, setEngine] = useState<WorldEngine | null>(null);
  const ready = !!engine;
  const [error, setError] = useState(false), [flying, setFlying] = useState(false);
  const [panel, setPanel] = useState<Panel>(null), [telemetry, setTelemetry] = useState<WorldTelemetry | null>(null);
  const [visited, setVisited] = useState<DestinationId[]>([]), [sound, setSound] = useState(false), [soundError, setSoundError] = useState(false);
  const [showMusic, setShowMusic] = useState(true);
  const [effects, setEffects] = useState(true);
  const [labels, setLabels] = useState(true);

  const [night, setNight] = useState(false);
  useEffect(() => { engine?.setNight(night); }, [night, engine]);
  useEffect(() => { if (flying) engine?.start(); }, [flying, engine]);

  const visit = useCallback((id: DestinationId) => {
    setVisited(previous => previous.includes(id) ? previous : [...previous, id]);
  }, []);
  const open = useCallback((id: Panel) => {
    setPanel(id);
    if (id && id !== 'atlas' && id !== 'help' && id !== 'chat') visit(id);
  }, [visit]);

  useEffect(() => {
    let disposed = false;
    let world: WorldEngine | undefined;
    import('./engine').then(({ createWorld }) => {
      if (disposed || !host.current || !crosshair.current || !labelLayer.current) return;
      try {
        world = createWorld(host.current, crosshair.current, labelLayer.current, setTelemetry, open, visit);
        setEngine(world);
      } catch (exception) {
        console.error('The flight world could not initialize:', exception);
        setError(true);
      }
    }).catch(() => { if (!disposed) setError(true); });
    return () => { disposed = true; world?.destroy(); };
  }, [open, visit]);

  useEffect(() => {
    engine?.pause(!!panel);
    const showStory = panel && panel !== 'chat';
    if (showStory && !dialog.current?.open) dialog.current?.showModal();
    if (showStory && dialog.current) dialog.current.scrollTop = 0;
    if (!showStory && dialog.current?.open) dialog.current?.close();
  }, [panel, engine]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.matches('input, textarea, select')) return;
      if (panel) return;
      if (event.code === 'KeyN' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && ready) setNight(value => !value);
      if (event.code === 'KeyM') { event.preventDefault(); open('atlas'); }
      if (event.code === 'Escape' || event.code === 'KeyH') { event.preventDefault(); open('help'); }
      const index = Number(event.key) - 1;
      if (index >= 0 && index < destinations.length && Number.isInteger(index)) open(destinations[index].id);
    }
    window.addEventListener('keydown', handleKey); return () => window.removeEventListener('keydown', handleKey);
  }, [open, panel, ready]);

  function begin() { engine?.start(); setFlying(true); setPanel(null); }
  const travel = useCallback((id: DestinationId) => {
    if (!engine) { open(id); return; }
    setFlying(true);
    setPanel(null);
    engine.travel(id);
  }, [engine, open]);
  function tour() { setFlying(true); setPanel(null); engine?.startTour(); }
  function touchControl(code: string, held: boolean) { engine?.control(code, held); }

  const destination = destinations.find(d => d.id === panel);
  const nearest = destinations.find(d => d.id === telemetry?.nearest) ?? destinations[0];
  const Section = destination ? sections[destination.id] : null;
  const selectedIndex = destinations.findIndex(d => d.id === panel);

  return (
    <main className={`sky-world ${flying ? 'is-flying' : 'is-intro'} ${night ? 'is-night' : ''} ${showMusic ? 'has-music' : ''} ${error ? 'world-fallback' : ''} ${telemetry?.tour ? 'is-touring' : ''}`}>
      <div ref={host} className="world-canvas" onPointerEnter={() => {
        // Restore flight keys when returning from the embedded music controls.
        if (flying && document.activeElement instanceof HTMLIFrameElement) {
          host.current?.querySelector('canvas')?.focus({ preventScroll: true });
        }
      }} />
      <div className="world-vignette" aria-hidden="true" />
      <div className="world-grain" aria-hidden="true" />
      <a className="world-skip" href="#portfolio-navigation" onClick={event => { event.preventDefault(); open('atlas'); }}>Skip flight and browse the portfolio</a>

      <header className="world-header">
        <button className="world-brand" onClick={() => open('about')} aria-label="About Kenzo Ku">
          <WingMark /><span>KENZO KU<span className="world-brand-sub">A WORLD OF POSSIBILITIES</span></span>
        </button>
        <nav aria-label="Portfolio navigation" id="portfolio-navigation" className="world-nav">
          <button onClick={() => open('about')}>About</button>
          <button onClick={() => open('projects')}>Selected work</button>
          <button onClick={() => open('contact')}>Say hello <span aria-hidden="true">↗</span></button>
        </nav>
        <div className="world-header-actions">
          <WeatherControl engine={engine} night={night} />
          <button className="world-sky-toggle" disabled={!ready} onClick={() => setNight(value => !value)}
            aria-label="Night mode" aria-pressed={night} aria-keyshortcuts="N" title={night ? 'Switch to daylight (N)' : 'Switch to night (N)'}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {night ? <><circle cx="12" cy="12" r="4.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.3 2.3M18 18l2 2M4 20l2.3-2.3M18 6l2-2"/></>
                : <><path d="M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z"/><path d="M17.5 2.5v6m-3-3h6M13 10v2m-1-1h2"/></>}
            </svg>
            <span>{night ? 'Day mode' : 'Night mode'}</span><span className="world-key">N</span>
          </button>
          <button className="world-atlas-button" aria-label="The atlas" onClick={() => open('atlas')}><span className="atlas-symbol" aria-hidden="true">⊹</span><span>The atlas</span><span className="world-key">M</span></button>
        </div>
      </header>

      <DragonChat visible={panel === 'chat'} onNavigate={open} onFly={ready ? travel : undefined} />

      {!flying && <section className="world-intro" aria-labelledby="world-title">
        <div className="world-eyebrow"><span /> AN INTERACTIVE PORTFOLIO</div>
        <h1 id="world-title">Stay curious.<br /><em>Take flight.</em></h1>
        <p>I’m Kenzo, a software engineer with a curious mind.<br className="desktop-break" /> Come explore the things I build, one island at a time.</p>
        <div className="world-intro-actions">
          <button className="world-primary" onClick={begin} disabled={!ready || error}><WingMark />{error ? 'Flight unavailable' : ready ? 'Begin the adventure' : 'Preparing your dragon…'}<span aria-hidden="true">↗</span></button>
          <TourButton start={tour} ready={ready} />
          <button className="world-text-button" onClick={() => open('atlas')}>Just the portfolio <span aria-hidden="true">→</span></button>
        </div>
        {error ? <p className="world-small-note" role="status">This browser couldn’t start the 3D world. Every portfolio section is still available in the atlas.</p> : <p className="world-small-note"><span className="world-tiny-star" aria-hidden="true">✧</span> Your dragon is ready. There’s a whole world to discover.</p>}
      </section>}

      <div ref={labelLayer} className="world-markers" role="group" aria-label="Island destinations" hidden={!labels}>
        {destinations.map(item => (
          <button key={item.id} className="world-marker" data-destination={item.id}
            onClick={() => travel(item.id)} aria-label={`Fly to ${item.title}`} />
        ))}
      </div>

      <div className="world-aim-area" aria-hidden="true">
        <div ref={crosshair} className="world-crosshair" hidden={!flying}><i /></div>
      </div>
      {flying && <>
        {telemetry?.tour && engine && <TourPanel tour={telemetry.tour} engine={engine} open={open} />}
        <div className={`world-flight-status ${telemetry?.looping ? 'is-looping' : ''}`} role="status">
          <span className="world-status-light" />
          {telemetry?.target && !telemetry.tour && <button className="cancel-route" onClick={engine?.takeControl} aria-label="Cancel guided flight" title="Cancel guided flight">×</button>}
          {telemetry?.looping ? 'Victory loop' : telemetry?.target ? `Flying to ${destinations.find(d => d.id === telemetry.target)?.title}` : 'Free flight'}
          <span className="world-status-divider" />
          <span className="world-hits">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <path d="m2 8 4-4h12l4 4-10 13L2 8Z" fill="currentColor" fillOpacity=".14"/>
              <path d="M2 8h20M14 4l-4 4 4 3-4 4 2 6"/>
            </svg>
            Islands hit <strong key={telemetry?.hits}>{String(telemetry?.hits ?? 0).padStart(2, '0')}</strong>
          </span>
        </div>
        <div className={`world-charge ${telemetry?.charging ? 'is-charging' : ''}`} role="status" aria-label={telemetry?.charging ? `Plasma charge ${Math.round(telemetry.charge * 100)} percent` : undefined}>
          <div><span>PLASMA CHARGE</span><b>{Math.round((telemetry?.charge ?? 0) * 100)}%</b></div>
          <div className="world-charge-track"><span style={{ width: `${(telemetry?.charge ?? 0) * 100}%` }} /></div>
          <small>Release to fire</small>
        </div>
        <div className="world-flight-instruments">
          <div><span>AIRSPEED</span><strong>{Math.round(telemetry?.speed ?? 0)}<small> m/s</small></strong><div className="speed-track"><i style={{ width: `${(telemetry?.speed ?? 0) / 46 * 100}%` }} /></div></div>
          <div><span>ALTITUDE</span><strong>{Math.round(telemetry?.altitude ?? 37)}<small> m</small></strong></div>
          <button onClick={() => travel(nearest.id)} className="world-nearest"><Diamond color={nearest.color} /><span>NEAREST ISLAND<strong>{nearest.title} <small>{Math.round(telemetry?.distance ?? 0)} m</small></strong></span><span aria-hidden="true">↗</span></button>
        </div>
        <div className="world-mini-map" aria-label="Archipelago map">
          <span className="mini-map-north">N</span>
          <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90"/><circle cx="100" cy="100" r="60"/><circle cx="100" cy="100" r="30"/><path d="M100 10v180M10 100h180"/>
            {destinations.map(item => <g key={item.id} transform={`translate(${100 + item.position[0] * 0.27},${100 + (item.position[2] + 140) * 0.27})`}><ellipse rx="8" ry="5" fill={item.color} opacity=".15"/><circle r="2.5" fill={item.color} stroke="none"/></g>)}
            <g transform={`translate(${Math.max(12, Math.min(188, 100 + (telemetry?.x ?? 0) * 0.27))},${Math.max(12, Math.min(188, 100 + ((telemetry?.z ?? 84) + 140) * 0.27))}) rotate(${-(telemetry?.yaw ?? 0) * 180 / Math.PI})`}><path d="m0 -5 3 8-3-2-3 2Z" fill="#f3ecd8" stroke="none"/></g>
          </svg>
          <button onClick={() => open('atlas')}>THE ARCHIPELAGO <span aria-hidden="true">↗</span></button>
        </div>
        <div className="world-touch-controls" aria-label="Touch flight controls">
          <div className="touch-direction">{[['KeyW', '↑', 'Accelerate'], ['KeyA', '←', 'Turn left'], ['KeyS', '↓', 'Slow down'], ['KeyD', '→', 'Turn right']].map(([code, icon, label]) => <button key={code} className={code} aria-label={label} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); touchControl(code, true); }} onPointerUp={() => touchControl(code, false)} onPointerCancel={() => touchControl(code, false)} onLostPointerCapture={() => touchControl(code, false)}>{icon}</button>)}</div>
          <div className="touch-actions">{[['Space', 'Climb'], ['KeyQ', 'Descend'], ['ShiftLeft', 'Boost']].map(([code, label]) => <button key={code} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); touchControl(code, true); }} onPointerUp={() => touchControl(code, false)} onPointerCancel={() => touchControl(code, false)} onLostPointerCapture={() => touchControl(code, false)}>{label}</button>)}<button className="touch-fire" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); engine?.charge(true); }} onPointerUp={() => engine?.charge(false)} onPointerCancel={() => engine?.cancelCharge()} onLostPointerCapture={() => engine?.cancelCharge()}>Plasma</button></div>
        </div>
      </>}

      <footer className="world-footer">
        <div className="world-discovery"><span className="world-discovery-count">{String(visited.length).padStart(2, '0')}<span> / 06</span></span><div><strong>ISLANDS DISCOVERED</strong><span>{telemetry?.tour ? 'Steer at any time to take control.' : flying ? 'Fly close to a crystal to open its story.' : 'Six islands. A few stories. Endless curiosity.'}</span></div></div>
        {showMusic && <FlightMusic />}
        <div className="world-footer-controls">
          {flying && <button onClick={() => setLabels(v => !v)} aria-pressed={labels}>{labels ? 'Hide labels' : 'Show labels'}</button>}
          <button onClick={() => open('help')} aria-label="Flight manual"><span className="world-help-icon" aria-hidden="true">?</span><span>Flight manual</span></button>
          <button className="world-music" aria-label="Background music" aria-pressed={showMusic}
            title={showMusic ? 'Turn off music' : 'Play Test Drive on repeat'} onClick={() => setShowMusic(value => !value)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <path d="M9 18V6l12-3v12M9 10l12-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="15" rx="3" ry="2.5"/>
              {!showMusic && <path d="M2 2l20 20" />}
            </svg>
            <span>Music {showMusic ? 'on' : 'off'}</span>
          </button>
          <button className="world-effects" disabled={!ready} aria-label="Dragon breath and island explosion sounds"
            aria-pressed={effects} title={effects ? 'Mute breath and explosions' : 'Enable breath and explosions'}
            onClick={() => { engine?.setEffects(!effects); setEffects(!effects); }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m10 4 2.3 6.7L19 13l-6.7 2.3L10 22l-2.3-6.7L1 13l6.7-2.3L10 4ZM19 2v6m-3-3h6"/>
              {!effects && <path d="m2 2 20 20" />}
            </svg>
            <span>SFX {effects ? 'on' : 'off'}</span>
          </button>
          <button disabled={!ready} onClick={async () => { try { setSound(await engine!.toggleSound()); } catch { setSoundError(true); } }} aria-label={sound ? 'Mute wind sound' : 'Enable wind sound'} aria-pressed={sound} className="world-sound"><span aria-hidden="true">{sound ? '◖))' : '◖×'}</span><span>{sound ? 'Wind on' : 'Wind off'}</span></button>
        </div>
      </footer>
      {soundError && <span role="status" className="world-audio-error">Wind audio is unavailable in this browser.</span>}

      <dialog ref={dialog} className={`world-dialog ${panel === 'atlas' ? 'atlas-dialog' : ''}`} aria-labelledby="world-dialog-title" onCancel={event => { event.preventDefault(); setPanel(null); }} onClick={event => { if (event.target === event.currentTarget) setPanel(null); }}>
        <div className="world-dialog-inner">
          <div className="world-dialog-top"><span><WingMark /> KENZO’S ARCHIPELAGO</span><button className="world-close" onClick={() => setPanel(null)} aria-label="Close panel">× <span>ESC</span></button></div>
          {panel === 'atlas' && <>
            <div className="world-dialog-heading"><span className="world-eyebrow">CHOOSE YOUR NEXT CHAPTER</span><h2 id="world-dialog-title">A world to <em>explore.</em></h2><p>Follow your curiosity. Fly to an island, or open its story right here.</p></div>
            <div className="world-atlas-grid">{destinations.map((item, i) => <article key={item.id} style={{ '--island-color': item.color } as React.CSSProperties} className="world-island-card"><div className="island-card-heading"><span>0{i + 1}</span><Diamond color={item.color} /><span>{visited.includes(item.id) ? 'DISCOVERED' : 'UNEXPLORED'}</span></div><p>{item.name}</p><h3>{item.title}</h3><div className="island-card-actions"><button onClick={() => open(item.id)}>Open story <span aria-hidden="true">↗</span></button><button disabled={!ready || error} onClick={() => travel(item.id)} aria-label={`Fly to ${item.title}`}><WingMark /> Fly here</button></div></article>)}</div>
            <div className="atlas-tour">
              <TourButton start={tour} ready={ready} />
              <p className="world-atlas-footnote">Visit all six islands automatically. Steer at any time to take control.</p>
            </div>
          </>}
          {panel === 'help' && <>
            <div className="world-dialog-heading"><span className="world-eyebrow">GET TO KNOW YOUR DRAGON</span><h2 id="world-dialog-title">A little flight <em>school.</em></h2><p>Keep moving, follow the glow, and see where your curiosity takes you.</p></div>
            <div className="world-controls-list">{controls.map(([key, action]) => <div key={key}><kbd>{key}</kbd><span>{action}</span></div>)}</div>
            <p className="world-manual-note">Combine W + A or W + D for forward turns. Hold S to brake. Fly into an island or hit it with plasma to score a point and do a victory loop. Keep steering, climbing or boosting through the dive. An amber crosshair marks a cracked island. These shatter and reappear elsewhere. The six crystal islands stay intact. Hold left click or the Plasma button for 2.4 seconds for a full charge.</p>
            <div className="world-help-actions"><button className="world-primary" disabled={!ready || error} onClick={flying ? () => setPanel(null) : begin}>{flying ? 'Back to the skies' : 'Take flight'} <span aria-hidden="true">↗</span></button><button className="world-text-button" onClick={() => { engine?.reset(); setPanel(null); }}>Return to starting point</button></div>
          </>}
          {destination && Section && <>
            <div className="world-dialog-heading"><span className="world-eyebrow" style={{ color: destination.color }}>ISLAND 0{selectedIndex + 1} — {destination.name.toUpperCase()}</span><h2 id="world-dialog-title">{destination.title}<em>.</em></h2><p>{destination.subtitle}</p></div>
            <div className="world-portfolio-section"><Section /></div>
            <div className="world-story-footer"><button className="world-text-button" onClick={() => open('atlas')}>← Back to the atlas</button><button className="world-text-button" onClick={() => open(destinations[(selectedIndex + 1) % destinations.length].id)}>Next island: {destinations[(selectedIndex + 1) % destinations.length].title} →</button></div>
          </>}
        </div>
      </dialog>
      <noscript><p className="world-noscript">The dragon world needs JavaScript. <a href="/portfolio/classic/">Read the standard portfolio.</a></p></noscript>
    </main>
  );
}
