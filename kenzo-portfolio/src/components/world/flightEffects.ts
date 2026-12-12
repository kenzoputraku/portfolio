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

// Turbulent air passes through two resonant bands. Irregular throat pulses
// give the lower band a growl while the top band stays airy.
export function renderBreath(data: Float32Array, rate: number, random = Math.random) {
  const low = 1 - Math.exp(-TAU * 240 / rate);
  const high = 1 - Math.exp(-TAU * 3100 / rate);
  let chest = 0, air = 0, phase = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate, noise = random() * 2 - 1;
    chest += low * (noise - chest);
    air += high * (noise - air);
    phase += TAU * (55 + 5 * Math.sin(11 * t) + 3 * Math.sin(37 * t) + 48 * chest) / rate;
    const pulse = .65 + .35 * Math.sin(phase + .45 * Math.sin(phase * .5));
    const throat = Math.sin(phase) + .55 * Math.sin(2 * phase) + .35 * Math.sin(3 * phase);
    const growl = (2.8 * chest + .27 * throat) * pulse;
    const hiss = (air - chest) * (.48 + .25 * pulse);
    data[i] = Math.tanh(growl + hiss) * (.88 + .12 * Math.sin(16 * t));
  }
  // Blend the end into the lead-in so holding full charge loops without clicks.
  const overlap = Math.round(rate * .15);
  for (let i = 0; i < overlap; i++) {
    const end = data.length - overlap + i;
    data[end] += (data[i] - data[end]) * (i / overlap);
  }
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
    filter.frequency.value = 850;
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
      voice.source.playbackRate.setTargetAtTime(.82 + charge * .49, now, .055);
      voice.filter.frequency.setTargetAtTime(850 + charge * 2900, now, .055);
      voice.level.gain.setTargetAtTime(.14 + charge * .21, now, .065);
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
