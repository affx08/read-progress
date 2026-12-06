// Synthesised "achievement" chime: bell arpeggio -> warm chord + low thump + sparkles, through a small reverb.
function playChime() {
  const ctx = new AudioContext();
  const t0 = ctx.currentTime + 0.05;
  const out = ctx.createGain(); out.gain.value = 0.45; out.connect(ctx.destination);
  const verb = ctx.createConvolver(), wet = ctx.createGain(); wet.gain.value = 0.35;
  const ir = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  verb.buffer = ir; out.connect(verb).connect(wet).connect(ctx.destination);
  
  function tone(freq, t, dur, vol, type = 'sine', endFreq) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  const bell = (f, t, dur, v) => { tone(f, t, dur, v); tone(f * 2, t, dur * 0.5, v * 0.25); tone(f * 4.07, t, dur * 0.18, v * 0.08); };
  
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, t0 + i * 0.085, 0.9, 0.32));
  const chord = t0 + 0.4;
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(f => { bell(f, chord, 2.4, 0.18); tone(f * 1.003, chord, 2.2, 0.05, 'triangle'); });
  tone(140, chord, 0.45, 0.5, 'sine', 55);
  for (let i = 0; i < 7; i++) tone(2000 + Math.random() * 1800, chord + 0.15 + i * 0.11 + Math.random() * 0.05, 0.35, 0.05);
  return ctx;
}
