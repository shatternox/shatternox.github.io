// Synthesised soundtrack for the investigation playback.
// No external audio files: everything is generated with the Web Audio API,
// so it stays self-contained on GitHub Pages and starts only after the
// user presses "Play full case" (a valid gesture to unlock audio).

const STORE_KEY = "ad-map-sound";

// Pleasant bell frequencies per stage tone.
const TONE_NOTES = {
  baseline: [523.25, 784.0],   // C5 + G5, calm
  signal: [587.33, 880.0],     // D5 + A5, attention
  risk: [466.16, 622.25],      // Bb4 + Eb5, tense
  protection: [329.63, 415.3], // E4 + Ab4, guarded
  contained: [392.0, 587.33],  // G4 + D5, settling
  verified: [659.25, 987.77],  // E5 + B5, bright resolve
};

export function createAudio() {
  let ctx = null;
  let master = null;
  let ambient = null;
  let muted = read();

  function read() {
    try { return localStorage.getItem(STORE_KEY) === "off"; } catch { return false; }
  }
  function persist() {
    try { localStorage.setItem(STORE_KEY, muted ? "off" : "on"); } catch { /* ignore */ }
  }

  function ensure() {
    if (ctx) return ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function resume() {
    const c = ensure();
    if (c && c.state === "suspended") c.resume();
    return c;
  }

  function now() { return ctx.currentTime; }

  // --- building blocks -------------------------------------------------

  function noiseBuffer(seconds) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function blip({ type = "sine", from, to = from, gain = 0.1, start = 0, dur = 0.2, filter }) {
    const t0 = now() + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let tail = g;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || "lowpass";
      f.frequency.value = filter.freq || 1800;
      g.connect(f); tail = f;
    }
    osc.connect(g); tail.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  // --- ambient pad -----------------------------------------------------

  function startAmbient() {
    if (!ensure() || muted) return;
    if (ambient) return;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now());
    bus.gain.exponentialRampToValueAtTime(0.14, now() + 2.2);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 520;
    lp.Q.value = 0.6;
    bus.connect(lp); lp.connect(master);

    const voices = [110, 164.81, 220].map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 2 ? "triangle" : "sine";
      osc.frequency.value = freq;
      osc.detune.value = (i - 1) * 4;
      const vg = ctx.createGain();
      vg.gain.value = i === 2 ? 0.18 : 0.4;
      osc.connect(vg); vg.connect(bus);
      osc.start();
      return osc;
    });

    // slow filter sweep = breathing texture
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.06;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain); lfoGain.connect(lp.frequency);
    lfo.start();

    // airy noise bed
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(3);
    noise.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = "bandpass"; nf.frequency.value = 900; nf.Q.value = 0.8;
    const ng = ctx.createGain(); ng.gain.value = 0.04;
    noise.connect(nf); nf.connect(ng); ng.connect(bus);
    noise.start();

    ambient = { bus, voices, lfo, noise };
  }

  function stopAmbient() {
    if (!ambient) return;
    const node = ambient;
    ambient = null;
    const t = now();
    node.bus.gain.cancelScheduledValues(t);
    node.bus.gain.setValueAtTime(node.bus.gain.value, t);
    node.bus.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    setTimeout(() => {
      try {
        node.voices.forEach((o) => o.stop());
        node.lfo.stop();
        node.noise.stop();
      } catch { /* already stopped */ }
    }, 1300);
  }

  // --- one-shot cues ---------------------------------------------------

  let lastKey = 0;
  function key() {
    if (!ctx || muted) return;
    const t = now();
    if (t - lastKey < 0.012) return; // avoid buzzsaw on fast typing
    lastKey = t;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.03);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 1400 + Math.random() * 700;
    f.Q.value = 6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + 0.04);
  }

  function run() {
    if (!ctx || muted) return;
    blip({ type: "triangle", from: 330, to: 523.25, gain: 0.08, dur: 0.16, filter: { freq: 2600 } });
    blip({ type: "sine", from: 110, to: 92, gain: 0.07, dur: 0.22, start: 0.0 });
  }

  function ping(tone) {
    if (!ctx || muted) return;
    const [a, b] = TONE_NOTES[tone] || TONE_NOTES.baseline;
    blip({ type: "sine", from: a, gain: 0.11, dur: 0.9, filter: { freq: 5200 } });
    blip({ type: "sine", from: b, gain: 0.05, dur: 0.7, start: 0.04, filter: { freq: 6000 } });
    if (tone === "risk" || tone === "protection") {
      blip({ type: "square", from: a * 0.5, gain: 0.03, dur: 0.5, start: 0.18, filter: { freq: 900 } });
    }
  }

  function reveal() {
    if (!ctx || muted) return;
    blip({ type: "sine", from: 880, to: 1320, gain: 0.04, dur: 0.14, filter: { freq: 6000 } });
  }

  // --- public API ------------------------------------------------------

  function setMuted(next) {
    muted = next;
    persist();
    if (!ctx) { if (!muted) resume(); return; }
    const t = now();
    master.gain.cancelScheduledValues(t);
    master.gain.linearRampToValueAtTime(muted ? 0 : 0.5, t + 0.2);
    if (muted) stopAmbient();
  }

  return {
    get muted() { return muted; },
    resume, startAmbient, stopAmbient,
    key, run, ping, reveal, setMuted,
    toggle() { setMuted(!muted); return muted; },
  };
}
