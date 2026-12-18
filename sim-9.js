const Sim9 = (() => {
  const state = { r: 20, l: 10, c: 10, freq: 503, phase: 0, running: true };

  function compute(f) {
    const lH = state.l * 1e-3;
    const cF = state.c * 1e-6;
    const f0 = 1 / (2 * Math.PI * Math.sqrt(lH * cF));
    const xl = 2 * Math.PI * f * lH;
    const xc = 1 / (2 * Math.PI * f * cF);
    const z = Math.sqrt(state.r * state.r + (xl - xc) * (xl - xc));
    const q = (1 / state.r) * Math.sqrt(lH / cF);
    return { f0, xl, xc, z, q };
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        { key: "r", label: he ? "התנגדות (R)" : "Resistance (R)", min: 5, max: 100, step: 5, unit: "Ω", val: state.r },
        { key: "l", label: he ? "השראות (L)" : "Inductance (L)", min: 1, max: 50, step: 1, unit: "mH", val: state.l },
        { key: "c", label: he ? "קיבול (C)" : "Capacitance (C)", min: 1, max: 50, step: 1, unit: "µF", val: state.c },
        { key: "freq", label: he ? "תדר מקור (f)" : "Source Freq (f)", min: 100, max: 1500, step: 5, unit: "Hz", val: state.freq }
      );
    },
    setParam(key, val) {
      if (key in state) state[key] = Number(val);
    },
    reset(play) {
      state.r = 20;
      state.l = 10;
      state.c = 10;
      state.freq = 503;
      state.phase = 0;
      state.running = Boolean(play);
    },
    togglePlay() {
      state.running = !state.running;
    },
    getMetrics(dict) {
      const he = dict.btnPlay.includes("הפעל");
      const m = compute(state.freq);
      return new Array(
        { label: he ? "תדר תהודה (f0)" : "Resonance (f0)", value: `${m.f0.toFixed(0)} Hz` },
        { label: he ? "עכבה (Z)" : "Impedance (Z)", value: `${m.z.toFixed(1)} Ω` },
        { label: he ? "גורם איכות (Q)" : "Quality (Q)", value: `${m.q.toFixed(2)}` }
      );
    },
    update(dt) {
      if (!state.running) return false;
      state.phase = (state.phase + dt * 5) % (Math.PI * 2);
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const padL = 70;
      const padR = 35;
      const padT = 42;
      const padB = 52;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const fMin = 100;
      const fMax = 1500;
      const toX = (f) => padL + ((f - fMin) / (fMax - fMin)) * gw;
      const maxI = 1 / state.r;
      const toY = (iNorm) => padT + gh - iNorm * gh;

      // Grid
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      for (let f = 100; f <= 1500; f += 200) {
        const x = toX(f);
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + gh);
        ctx.stroke();
        ctx.fillStyle = "#64748b";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${f}Hz`, x, padT + gh + 22);
      }

      // Resonance current curve (normalized to Imax = V/R)
      ctx.strokeStyle = "#00a896";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= 180; i++) {
        const f = fMin + (i / 180) * (fMax - fMin);
        const mf = compute(f);
        const iNorm = (1 / mf.z) / maxI;
        const x = toX(f);
        const y = toY(iNorm);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Resonance vertical marker
      const cur = compute(state.freq);
      if (cur.f0 >= fMin && cur.f0 <= fMax) {
        const xf0 = toX(cur.f0);
        ctx.setLineDash(new Array(5, 5));
        ctx.strokeStyle = "#0073ea";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(xf0, padT);
        ctx.lineTo(xf0, padT + gh);
        ctx.stroke();
        ctx.setLineDash(new Array());
        ctx.fillStyle = "#0073ea";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(`f0=${cur.f0.toFixed(0)}Hz`, xf0, padT - 12);
      }

      // Active frequency marker
      const iCurNorm = (1 / cur.z) / maxI;
      const pulse = state.running ? 1.3 * Math.sin(state.phase) : 0;
      ctx.fillStyle = "#ff642e";
      ctx.beginPath();
      ctx.arc(toX(state.freq), toY(iCurNorm), 7.5 + pulse, 0, Math.PI * 2);
      ctx.fill();
    }
  };
})();
