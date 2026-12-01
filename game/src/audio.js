// audio.js — all sound is synthesised with WebAudio: no audio files, no network.
// A tiny synth: short blips for clicks, filtered noise for water, a little
// arpeggio for harvest, a two-note chime for a new day.

export function makeSounds() {
  let ctx = null;
  let muted = false;

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when) {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    const t = ac.currentTime + (when || 0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur, gain) {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const g = ac.createGain();
    g.gain.value = gain || 0.15;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    setMuted(m) { muted = m; },
    isMuted() { return muted; },
    blip() { tone(660, 0.07, 'triangle', 0.08); },
    plant() { tone(220, 0.1, 'sine', 0.14); tone(330, 0.08, 'sine', 0.1, 0.05); },
    water() { noise(0.35, 0.12); tone(520, 0.12, 'sine', 0.05, 0.1); },
    pick() { tone(523, 0.09, 'triangle', 0.12); tone(659, 0.09, 'triangle', 0.12, 0.07); tone(784, 0.14, 'triangle', 0.12, 0.14); },
    coins() { tone(880, 0.08, 'square', 0.06); tone(1174, 0.16, 'square', 0.06, 0.07); },
    chime() { tone(392, 0.18, 'sine', 0.1); tone(587, 0.28, 'sine', 0.1, 0.14); },
  };
}
