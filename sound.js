const SoundFX = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (!ctx && !muted) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
  }

  function tone(freq, type = "sine", duration = 0.08, gainVal = 0.08) {
    if (muted) return;
    ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    tick() { tone(850, "triangle", 0.025, 0.04); },
    pop(freq = 560) { tone(freq, "sine", 0.09, 0.09); },
    thud() { tone(140, "triangle", 0.14, 0.11); },
    chime() {
      tone(660, "sine", 0.11, 0.08);
      setTimeout(() => tone(880, "sine", 0.14, 0.08), 75);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    }
  };
})();
