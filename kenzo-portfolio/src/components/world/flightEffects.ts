// Synthesize both effects once, then vary the playback for each impact and charge.
const TAU = 2 * Math.PI;
export const BLAST_SECONDS = 2.5;

export function renderExplosion(data: Float32Array, rate: number, random = Math.random) {
  const low = 1 - Math.exp(-TAU * 95 / rate);
  const mid = 1 - Math.exp(-TAU * 460 / rate);
  const high = 1 - Math.exp(-TAU * 2450 / rate);
  let ground = 0, rubble = 0, crack = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate, noise = random() * 2 - 1;
    ground += low * (noise - ground);
    rubble += mid * (noise - rubble);
    crack += high * (noise - crack);
    // A short fracture, a deep pressure wave, then a slower rolling aftershock.
    // Harmonics give the bass weight on speakers that cannot reproduce 39 Hz.
    const phase = TAU * (39 * t + 4.8 * (1 - Math.exp(-24 * t)));
    const boom = (Math.sin(phase) + .45 * Math.sin(phase * 2.03) + .23 * Math.sin(phase * 3.1)) * Math.exp(-6 * t);
    const roll = ground * 9 * (1 + .28 * Math.sin(23 * t)) * Math.exp(-2.35 * t);
    const debris = (rubble - ground) * 3.7 * Math.exp(-3.9 * t) + (crack - rubble) * 1.4 * Math.exp(-19 * t);
    data[i] = (boom + roll + debris) * Math.min(1, t * 600);
  }

  // Falling boulders become smaller and less frequent as the ground settles.
  for (let n = 0; n < 28; n++) {
    const delay = .04 + 1.32 * random() ** 2;
    const start = Math.floor(rate * delay);
    const decay = 10 + random() * 32;
    const pitch = 52 + 210 * random();
    const weight = .72 * Math.exp(-2 * delay);
    for (let i = start; i < Math.min(data.length, start + rate * .38); i++) {
      const t = (i - start) / rate;
      const thud = Math.sin(TAU * pitch * t) + .4 * Math.sin(TAU * pitch * 2.42 * t);
      data[i] += weight * (thud + .38 * (random() - .5)) * Math.exp(-t * decay) * Math.min(1, t * 700);
    }
  }
  for (let i = 0; i < data.length; i++) {
    data[i] = .58 * Math.tanh(data[i]) * Math.min(1, (data.length - 1 - i) / (rate * .35));
  }
}

// Filter rushing air through the chest, throat and mouth. The resonances
// share one stream of noise, without a sustained oscillator underneath.
function breathBand(rate: number, hz: number, q: number) {
  const angle = TAU * hz / rate;
  const alpha = Math.sin(angle) / (2 * q);
  const gain = alpha / (1 + alpha);
  const a = 2 * Math.cos(angle) / (1 + alpha);
  const b = (1 - alpha) / (1 + alpha);
  let last = 0, previous = 0;
  return (difference: number) => {
    const value = gain * difference + a * last - b * previous;
    previous = last;
    last = value;
    return value;
  };
}

export function renderBreath(data: Float32Array, rate: number, random = Math.random) {
  const chest = breathBand(rate, 135, 1.8);
  const throat = breathBand(rate, 425, 1.45);
  const air = breathBand(rate, 1190, 1.1);
  const scale = Math.sqrt(rate / 48000);
  let previous = 0, older = 0, phase = 0, drift = 0, pressure = 0;
  for (let i = 0; i < data.length; i++) {
    const noise = random() * 2 - 1;
    const difference = noise - older;
    older = previous;
    previous = noise;
    // Vary air pressure slowly. The faster flutter only colours the low growl.
    drift += (noise - drift) * (42 / rate);
    pressure += (drift - pressure) * (16 / rate);
    phase += TAU * (37 + 390 * drift * scale) / rate;
    const flutter = .86 + .14 * Math.sin(phase);
    const growl = 3.65 * chest(difference) * flutter;
    const rush = 1.27 * throat(difference) + .51 * air(difference);
    const swell = 1 + .2 * Math.tanh(pressure * scale * 90);
    data[i] = (growl + rush) * scale * swell;
  }
  // An equal-power crossfade keeps the full-charge loop even at the seam.
  const overlap = Math.round(rate * .24);
  for (let i = 0; i < overlap; i++) {
    const end = data.length - overlap + i;
    const angle = Math.PI * .5 * i / (overlap - 1);
    data[end] = data[end] * Math.cos(angle) + data[i] * Math.sin(angle);
  }
  for (let i = 0; i < data.length; i++) data[i] = Math.tanh(data[i]);
  return overlap / rate;
}

export function createFlightEffects(context: AudioContext) {
  const buffer = context.createBuffer(1, Math.ceil(BLAST_SECONDS * context.sampleRate), context.sampleRate);
  renderExplosion(buffer.getChannelData(0), context.sampleRate);
  const breath = context.createBuffer(1, Math.ceil(2.85 * context.sampleRate), context.sampleRate);
  const loopStart = renderBreath(breath.getChannelData(0), context.sampleRate);
  const output = context.createGain();
  output.connect(context.destination);

  function startBreath() {
    const source = context.createBufferSource();
    source.buffer = breath;
    source.loop = true;
    source.loopStart = loopStart;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    const level = context.createGain();
    level.gain.value = 0;
    source.connect(filter).connect(level).connect(output);
    source.onended = () => { source.disconnect(); filter.disconnect(); level.disconnect(); };
    source.start();
    return { source, filter, level, charge: -1 };
  }

  let voice: ReturnType<typeof startBreath> | undefined;
  function stopBreath() {
    if (!voice) return;
    voice.level.gain.setTargetAtTime(0, context.currentTime, .027);
    voice.source.stop(context.currentTime + .16);
    voice = undefined;
  }

  return {
    stopBreath,
    breathe(charge: number) {
      voice ??= startBreath();
      if (voice.charge === charge) return;
      voice.charge = charge;
      const now = context.currentTime;
      const rise = charge * charge * (3 - 2 * charge);
      voice.source.playbackRate.setTargetAtTime(.92 + rise * .15, now, .09);
      voice.filter.frequency.setTargetAtTime(620 + rise * 900, now, .1);
      // Let the breath settle once the plasma is ready, even if held indefinitely.
      const sustain = charge === 1;
      voice.level.gain.setTargetAtTime(sustain ? .115 : .075 + rise * .085, now, sustain ? .38 : .115);
    },
    setEnabled(enabled: boolean) {
      if (!enabled) stopBreath();
      output.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, .012);
    },
    explode(radius: number, distance: number, pan: number) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = 1.15 - .015 * radius + (Math.random() - .5) * .09;
      const level = context.createGain();
      level.gain.value = .37 + .63 / (1 + (distance / 165) ** 2);
      const stereo = context.createStereoPanner();
      stereo.pan.value = Math.max(-.75, Math.min(.75, pan));
      source.connect(level).connect(stereo).connect(output);
      source.onended = () => { source.disconnect(); level.disconnect(); stereo.disconnect(); };
      source.start();
    },
  };
}
