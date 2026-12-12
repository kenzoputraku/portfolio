const TAU = Math.PI * 2;

// A soft canopy of rain, with individual splashes at different distances.
// Each channel has its own pattern. Wrap tails across the loop boundary.
export function renderRain(data: Float32Array, rate: number, random = Math.random) {
  const n = data.length;
  let bass = 0, mid = 0, air = 0;
  const low = 1 - Math.exp(-TAU * 160 / rate);
  const body = 1 - Math.exp(-TAU * 850 / rate);
  const high = 1 - Math.exp(-TAU * 5900 / rate);
  for (let i = 0; i < n; i++) {
    const noise = random() + random() - 1;
    bass += low * (noise - bass);
    mid += body * (noise - mid);
    air += high * (noise - air);
    const swell = 1 + .09 * Math.sin(TAU * i / n) + .06 * Math.sin(TAU * 3 * i / n);
    data[i] = ((mid - bass) * .3 + (air - mid) * .072 + bass * .28) * swell;
  }
  for (let j = 0; j < n / rate * 155; j++) {
    const start = Math.floor(random() * n);
    const near = random() ** 5;
    const life = .009 + random() * .028 + near * .028;
    const frequency = (650 + random() * 2300) * (1 - .39 * near);
    const gain = .035 + near * .21;
    let filtered = 0;
    for (let k = 0; k < rate * life; k++) {
      const t = k / rate, u = t / life;
      const envelope = Math.min(1, u * 19) * (1 - u) ** 3;
      filtered += .48 * (random() * 2 - 1 - filtered);
      const drop = Math.sin(TAU * frequency * t * (1 + .15 * u));
      data[(start + k) % n] += gain * envelope * (filtered + .32 * drop);
    }
  }
}

export function createRainAudio(context: AudioContext) {
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.connect(context.destination);
  let source: AudioBufferSourceNode | undefined;
  let volume = 0;
  return {
    set(level: number) {
      if (level === volume) return;
      if (level > 0 && !source) {
        // The rain is low-passed at 5.9 kHz. Keep first-use synthesis light on phones.
        const rate = 24000;
        const buffer = context.createBuffer(2, rate * 12, rate);
        renderRain(buffer.getChannelData(0), rate);
        renderRain(buffer.getChannelData(1), rate);
        source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start();
      }
      volume = level;
      gain.gain.setTargetAtTime(level * .38, context.currentTime, level > 0 ? .65 : .18);
    },
    dispose() {
      source?.stop();
      source?.disconnect();
      gain.disconnect();
    },
  };
}
