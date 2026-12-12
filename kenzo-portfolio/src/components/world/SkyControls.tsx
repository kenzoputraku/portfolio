'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { FiCheck, FiChevronDown, FiCloudRain, FiCloudSnow, FiCompass, FiMoon, FiPause, FiPlay, FiSkipForward, FiSun, FiVolume2, FiVolumeX, FiWind, FiX } from 'react-icons/fi';
import type { WorldEngine, WorldTelemetry } from './engine';
import { weatherAt, weatherTypes, WEATHER_INTERVAL, type Weather } from './weather';
import { tourStops } from './guidance';
import type { DestinationId } from './destinations';

const icons = { Clear: FiSun, Rain: FiCloudRain, Mist: FiWind, Snow: FiCloudSnow };

export const WeatherControl = memo(function WeatherControl({ engine, night }: { engine: WorldEngine | null; night: boolean }) {
  const [weather, setWeather] = useState<Weather>('Clear');
  const [rainSound, setRainSound] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [cycle, setCycle] = useState({ initial: 'Clear' as Weather });
  const Icon = weather === 'Clear' && night ? FiMoon : icons[weather];

  useEffect(() => {
    if (!engine) return;
    const start = performance.now();
    let timer: number;
    // Anchor each change to the start, even if a background tab missed a tick.
    const tick = () => {
      window.clearTimeout(timer);
      const elapsed = performance.now() - start;
      setWeather(weatherAt(cycle.initial, elapsed));
      timer = window.setTimeout(tick, Math.ceil(WEATHER_INTERVAL - elapsed % WEATHER_INTERVAL));
    };
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [engine, cycle]);

  useEffect(() => { engine?.setWeather(weather, rainSound); }, [engine, weather, rainSound]);

  useEffect(() => {
    if (!expanded) return;
    function dismiss(event: Event) {
      if (!menu.current?.contains(event.target as Node)) setExpanded(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setExpanded(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [expanded]);

  return (
    <div className="weather-control" ref={menu}>
      <button ref={trigger} className="weather-trigger" disabled={!engine} title={'Weather · ' + weather + ' · Changes every 2 minutes'}
        aria-label={'Weather: ' + weather} aria-expanded={expanded} aria-controls="weather-options" onClick={() => setExpanded(!expanded)}>
        <Icon size={17} aria-hidden /><span>{weather}</span><FiChevronDown size={12} aria-hidden />
      </button>
      {expanded && <div className="weather-options" id="weather-options">
        <p>Weather</p><small>Changes every 2 minutes</small>
        {weatherTypes.map(type => {
          const Symbol = type === 'Clear' && night ? FiMoon : icons[type];
          return <button key={type} aria-pressed={weather === type} onClick={() => {
            setCycle({ initial: type });
            setExpanded(false);
            trigger.current?.focus();
          }}><Symbol aria-hidden />{type}{type === weather && <FiCheck aria-hidden />}</button>;
        })}
        <button className="weather-sound" aria-pressed={rainSound} onClick={() => setRainSound(!rainSound)}>
          {rainSound ? <FiVolume2 /> : <FiVolumeX />} Rain sounds <span>{rainSound ? 'On' : 'Off'}</span>
        </button>
      </div>}
    </div>
  );
});

export function TourButton({ start, ready }: { start: () => void; ready: boolean }) {
  return <button className="tour-start" disabled={!ready} onClick={start}>
    <FiPlay aria-hidden /> Autopilot tour <span>1 min</span>
  </button>;
}

export function TourPanel({ tour, engine, open }: {
  tour: NonNullable<WorldTelemetry['tour']>;
  engine: WorldEngine;
  open: (id: DestinationId) => void;
}) {
  const { index, holding, progress } = tour;
  const { destination, story } = tourStops[index];
  const next = index === tourStops.length - 1 ? 'Finish tour' : 'Next stop';
  return (
    <aside className="tour-panel" aria-label="Autopilot tour">
      <div className="tour-progress" aria-hidden="true">
        {tourStops.map(({ destination: item }, i) => <span key={item.id}>
          <i style={{ transform: 'scaleX(' + (i < index ? 1 : i === index ? progress : 0) + ')' }} />
        </span>)}
      </div>
      <div className="tour-row">
        <span className="tour-count"><FiCompass /> {holding ? 'Paused' : 'Autopilot'} · {index + 1} / {tourStops.length}</span>
        <button onClick={engine.toggleTour} aria-label={holding ? 'Resume tour' : 'Pause tour'} title={holding ? 'Resume tour' : 'Pause tour'}>
          {holding ? <FiPlay /> : <FiPause />}
        </button>
        <button onClick={engine.skipStop} aria-label={next} title={next}><FiSkipForward /></button>
        <button onClick={engine.takeControl} aria-label="Exit tour and fly" title="Exit tour and fly"><FiX size={18} /></button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <button className="tour-story" onClick={() => open(destination.id)} title={'Open ' + destination.title}>
          {destination.title} <span aria-hidden="true">↗</span>
        </button>
        <p>{story}</p>
      </div>
    </aside>
  );
}
