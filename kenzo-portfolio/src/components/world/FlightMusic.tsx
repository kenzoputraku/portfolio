'use client';

import { useEffect, useRef, useState } from 'react';

const TRACK = 'IpPIK4T068s'; // John Powell, Test Drive
const START_VOLUME = 14;

type Player = {
  playVideo(): void;
  setVolume(volume: number): void;
  isMuted(): boolean;
  unMute(): void;
  destroy(): void;
};
type PlayerApi = {
  Player: new (container: HTMLElement, options: {
    videoId: string;
    width: number;
    height: number;
    host: string;
    playerVars: Record<string, string | number>;
    events: {
      onReady(event: { target: Player }): void;
      onStateChange(event: { data: number }): void;
      onAutoplayBlocked(): void;
      onError(): void;
    };
  }) => Player;
};

let apiPromise: Promise<PlayerApi> | undefined;

function loadPlayer() {
  const browser = window as Window & { YT?: PlayerApi; onYouTubeIframeAPIReady?: () => void };
  if (browser.YT?.Player) return Promise.resolve(browser.YT);
  if (!apiPromise) {
    apiPromise = new Promise<PlayerApi>((resolve, reject) => {
      const script = document.createElement('script');
      const previous = browser.onYouTubeIframeAPIReady;
      function finish() {
        window.clearTimeout(timeout);
        browser.onYouTubeIframeAPIReady = previous;
        if (browser.YT?.Player) resolve(browser.YT);
        else {
          script.remove();
          apiPromise = undefined;
          reject(new Error('Music player unavailable'));
        }
      }
      const timeout = window.setTimeout(finish, 12000);
      browser.onYouTubeIframeAPIReady = () => { finish(); previous?.(); };
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = finish;
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

type Status = 'loading' | 'blocked' | 'playing' | 'paused' | 'unavailable';

export default function FlightMusic() {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [volume, setVolume] = useState(START_VOLUME);

  useEffect(() => {
    const container = host.current!;
    let disposed = false;
    let instance: Player | undefined;
    let started = false;
    const unavailable = () => { if (!disposed) setStatus('unavailable'); };
    const timeout = window.setTimeout(unavailable, 18000);

    // Retry only the initial autoplay request. A deliberate pause must survive flight input.
    function tryStart(event: Event) {
      if (started || !player.current || (event.target as Element)?.closest?.('.world-music')) return;
      player.current.playVideo();
    }
    function stopListening() {
      window.removeEventListener('click', tryStart, true);
      window.removeEventListener('keydown', tryStart, true);
    }
    window.addEventListener('click', tryStart, true);
    window.addEventListener('keydown', tryStart, true);

    loadPlayer().then(api => {
      if (disposed) return;
      const mount = document.createElement('div');
      container.appendChild(mount);
      instance = new api.Player(mount, {
        videoId: TRACK, host: 'https://www.youtube-nocookie.com', width: 200, height: 200,
        // A single-video playlist is required for YouTube's native repeat mode.
        playerVars: { origin: window.location.origin, loop: 1, playlist: TRACK, playsinline: 1, disablekb: 1, rel: 0 },
        events: {
          onReady({ target }) {
            if (disposed) return;
            window.clearTimeout(timeout);
            player.current = target;
            // Set the level before requesting playback, including on a fresh visit.
            target.setVolume(START_VOLUME);
            target.playVideo();
          },
          onAutoplayBlocked() {
            if (!disposed && !started) setStatus('blocked');
          },
          onStateChange({ data }) {
            if (disposed) return;
            if (data === 1) {
              started = true;
              stopListening();
              setStatus('playing');
            } else if (data === 2) setStatus(started ? 'paused' : 'blocked');
          },
          onError: unavailable,
        },
      });
    }).catch(unavailable);

    return () => {
      disposed = true;
      stopListening();
      window.clearTimeout(timeout);
      player.current = null;
      instance?.destroy();
    };
  }, []);

  function adjust(value: number) {
    setVolume(value);
    player.current?.setVolume(value);
    if (value && player.current?.isMuted()) player.current.unMute();
  }

  return (
    <aside className="world-player" aria-label="Test Drive by John Powell">
      <div className="world-record" ref={host} />
      <div className="world-mixer">
        {status === 'unavailable' ? (
          <a href="https://johnpowellscore.bandcamp.com/track/test-drive" target="_blank" rel="noopener noreferrer">
            Stream unavailable · Open on Bandcamp ↗
          </a>
        ) : (
          <>
            {status === 'blocked' || status === 'paused'
              ? <button onClick={() => player.current?.playVideo()}>▶ Play music</button>
              : <span>{status === 'loading' ? 'Loading…' : 'Test Drive'}</span>}
            <input type="range" aria-label="Music volume" min="0" max="100" value={volume}
              disabled={status === 'loading'} onChange={event => adjust(event.currentTarget.valueAsNumber)} />
            <span>{volume}%</span>
          </>
        )}
      </div>
    </aside>
  );
}
