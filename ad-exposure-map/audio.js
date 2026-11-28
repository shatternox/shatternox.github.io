// Soundtrack for the investigation playback.
// Music bed: a real generated track (assets/ambient-music.mp3, ElevenLabs),
// looped seamlessly through the Web Audio graph so it can fade and sit under
// the synthesised interface cues (typing clicks, run tone, stage bells).
// Everything is self-contained and only starts after "Play full case".

const STORE_KEY = "ad-map-sound";
const MUSIC_URL = new URL("./assets/ambient-music.mp3?v=1", import.meta.url);
const MUSIC_LEVEL = 0.9;

// Gentle bell frequencies per stage tone (kept low to avoid piercing).
const TONE_NOTES = {
  baseline: [392.0, 587.33],
  signal: [440.0, 659.25],
  risk: [349.23, 466.16],
  protection: [293.66, 392.0],
  contained: [392.0, 523.25],
  verified: [523.25, 784.0],
};

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = read();

  // music state
  let musicBuffer = null;
  let musicLoading = null;
  let musicSrc = null;
  let musicGain = null;
  let musicWanted = false;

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
    master.gain.value = muted ? 0 : 0.6;
    master.connect(ctx.destination);
    return ctx;
  }

  function resume() {
    const c = ensure();
    if (c && c.state === "suspended") c.resume();
    return c;
  }

  function now() { return ctx.currentTime; }

  // --- synthesised interface cues -------------------------------------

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
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let tail = g;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || "lowpass";
      f.frequency.value = filter.freq || 1800;
      g.connect(f); tail = f;
    }
    osc.connect(g); tail.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.08);
  }

  let lastKey = 0;
  function key() {
    if (!ctx || muted) return;
    const t = now();
    if (t - lastKey < 0.012) return; // avoid buzzsaw on fast typing
    lastKey = t;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.028);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 1300 + Math.random() * 600;
    f.Q.value = 5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.03, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + 0.04);
  }

  function run() {
    if (!ctx || muted) return;
    blip({ type: "triangle", from: 294, to: 440, gain: 0.05, dur: 0.16, filter: { freq: 2400 } });
    blip({ type: "sine", from: 98, to: 82, gain: 0.04, dur: 0.22 });
  }

  function ping(tone) {
    if (!ctx || muted) return;
    const [a, b] = TONE_NOTES[tone] || TONE_NOTES.baseline;
    blip({ type: "sine", from: a, gain: 0.06, dur: 0.85, filter: { freq: 4200 } });
    blip({ type: "sine", from: b, gain: 0.028, dur: 0.6, start: 0.05, filter: { freq: 4800 } });
  }

  function reveal() {
    if (!ctx || muted) return;
    blip({ type: "sine", from: 740, to: 1040, gain: 0.02, dur: 0.12, filter: { freq: 5000 } });
  }

  // --- music bed -------------------------------------------------------

  function loadMusic() {
    if (musicBuffer) return Promise.resolve(musicBuffer);
    if (!musicLoading) {
      musicLoading = fetch(MUSIC_URL)
        .then((r) => { if (!r.ok) throw new Error(`music ${r.status}`); return r.arrayBuffer(); })
        .then((buf) => ctx.decodeAudioData(buf))
        .then((decoded) => (musicBuffer = decoded))
        .catch((err) => { musicLoading = null; throw err; });
    }
    return musicLoading;
  }

  function startAmbient() {
    if (!ensure() || muted) return;
    musicWanted = true;
    if (musicSrc) return;
    loadMusic().then((buf) => {
      if (!musicWanted || muted || musicSrc || !ctx) return;
      const t = now();
      musicGain = ctx.createGain();
      musicGain.gain.setValueAtTime(0.0001, t);
      musicGain.gain.linearRampToValueAtTime(MUSIC_LEVEL, t + 2.5); // smooth fade-in
      musicGain.connect(master);
      musicSrc = ctx.createBufferSource();
      musicSrc.buffer = buf;
      musicSrc.loop = true;
      musicSrc.connect(musicGain);
      musicSrc.start();
    }).catch(() => { /* no music file / decode failure: cues still play */ });
  }

  function stopAmbient() {
    musicWanted = false;
    if (!musicSrc) return;
    const src = musicSrc;
    const g = musicGain;
    musicSrc = null;
    musicGain = null;
    const t = now();
    try {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
      g.gain.linearRampToValueAtTime(0.0001, t + 1.0);
    } catch { /* ignore */ }
    setTimeout(() => { try { src.stop(); } catch { /* already stopped */ } }, 1200);
  }

  // --- public API ------------------------------------------------------

  function setMuted(next) {
    muted = next;
    persist();
    if (!ctx) { if (!muted) resume(); return; }
    const t = now();
    master.gain.cancelScheduledValues(t);
    master.gain.linearRampToValueAtTime(muted ? 0 : 0.6, t + 0.2);
    if (muted) stopAmbient();
  }

  return {
    get muted() { return muted; },
    resume, startAmbient, stopAmbient,
    key, run, ping, reveal, setMuted,
    toggle() { setMuted(!muted); return muted; },
  };
}
