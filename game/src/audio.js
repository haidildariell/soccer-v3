// audio.js — all sound is synthesised with WebAudio: a kick thump, a pass
// tap, the referee's whistle and a crowd that swells when a goal goes in.
// No audio files, no network; the context wakes on the first user gesture.

export function createAudio() {
  let ctx = null;
  let crowdGain = null;

  function wake() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    // A soft bed of crowd noise: looped filtered noise, gain follows play.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.015;
    src.connect(filter).connect(crowdGain).connect(ctx.destination);
    src.start();
  }

  function blip(freq, dur, gain, type = 'sine', slide = 0) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  return {
    wake,
    kick: () => blip(120, 0.12, 0.25, 'triangle', -60),
    pass: () => blip(220, 0.06, 0.12, 'triangle', -40),
    whistle: (long = false) => {
      blip(2350, long ? 0.7 : 0.22, 0.08, 'square');
      setTimeout(() => blip(2350, long ? 0.7 : 0.22, 0.08, 'square'), 90);
    },
    goal: () => {
      if (!ctx || !crowdGain) return;
      crowdGain.gain.cancelScheduledValues(ctx.currentTime);
      crowdGain.gain.setValueAtTime(0.16, ctx.currentTime);
      crowdGain.gain.exponentialRampToValueAtTime(0.02, ctx.currentTime + 2.8);
      blip(523, 0.3, 0.1, 'triangle');
      setTimeout(() => blip(659, 0.3, 0.1, 'triangle'), 110);
      setTimeout(() => blip(784, 0.5, 0.12, 'triangle'), 220);
    },
    setCrowd: (level) => {
      if (!ctx || !crowdGain) return;
      const target = 0.012 + level * 0.05;
      crowdGain.gain.setTargetAtTime(target, ctx.currentTime, 0.4);
    },
  };
}
