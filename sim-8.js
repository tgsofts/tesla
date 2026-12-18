const Sim8 = (() => {
  const state = { r1: 10, r2: 47, c: 10, phase: 0, running: true };

  function compute() {
    const r1Ohm = state.r1 * 1000;
    const r2Ohm = state.r2 * 1000;
    const cFarad = state.c * 1e-6;
    const tHigh = 0.693 * (r1Ohm + r2Ohm) * cFarad;
    const tLow = 0.693 * r2Ohm * cFarad;
    const period = tHigh + tLow;
    const freq = 1 / period;
    const duty = (tHigh / period) * 100;
    return { tHigh, tLow, period, freq, duty };
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        { key: "r1", label: he ? "נגד R1" : "Resistor R1", min: 1, max: 100, step: 1, unit: "kΩ", val: state.r1 },
        { key: "r2", label: he ? "נגד R2" : "Resistor R2", min: 1, max: 100, step: 1, unit: "kΩ", val: state.r2 },
        { key: "c", label: he ? "קבל תזמון (C)" : "Timing Cap (C)", min: 0.5, max: 47, step: 0.5, unit: "µF", val: state.c }
      );
    },
    setParam(key, val) {
      if (key in state) state[key] = Number(val);
    },
    reset(play) {
      state.r1 = 10;
      state.r2 = 47;
      state.c = 10;
      state.phase = 0;
      state.running = Boolean(play);
    },
    togglePlay() {
      state.running = !state.running;
    },
    getMetrics(dict) {
      const he = dict.btnPlay.includes("הפעל");
      const m = compute();
      return new Array(
        { label: he ? "תדר מוצא (f)" : "Frequency", value: `${m.freq.toFixed(2)} Hz` },
        { label: he ? "מחזור פעולה (Duty)" : "Duty Cycle", value: `${m.duty.toFixed(1)} %` },
        { label: he ? "זמן מחזור (T)" : "Period (T)", value: `${(m.period * 1000).toFixed(0)} ms` }
      );
    },
    update(dt) {
      if (!state.running) return false;
      state.phase = (state.phase + dt * 0.65) % 1;
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const m = compute();
      const d = m.duty / 100;
      const padL = 70;
      const padR = 35;
      const padT = 40;
      const padB = 45;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const toY = (norm) => padT + gh - norm * gh;

      // 1/3 Vcc and 2/3 Vcc threshold lines
      ctx.setLineDash(new Array(5, 5));
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padL, toY(1 / 3));
      ctx.lineTo(padL + gw, toY(1 / 3));
      ctx.moveTo(padL, toY(2 / 3));
      ctx.lineTo(padL + gw, toY(2 / 3));
      ctx.stroke();
      ctx.setLineDash(new Array());

      ctx.fillStyle = "#64748b";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("2/3 Vcc", padL - 8, toY(2 / 3) + 4);
      ctx.fillText("1/3 Vcc", padL - 8, toY(1 / 3) + 4);
      ctx.fillText("Vcc", padL - 8, toY(1) + 4);
      ctx.fillText("0V", padL - 8, toY(0) + 4);

      // Output square wave (2.5 cycles)
      ctx.strokeStyle = "#e2445c";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i <= 250; i++) {
        const u = ((i / 250) * 2.5 + state.phase) % 1;
        const out = u < d ? 0.92 : 0.06;
        const x = padL + (i / 250) * gw;
        const y = toY(out);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Capacitor sawtooth-exponential wave between 1/3 and 2/3
      ctx.strokeStyle = "#0073ea";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 250; i++) {
        const u = ((i / 250) * 2.5 + state.phase) % 1;
        const vc = u < d
          ? 1 / 3 + (1 / 3) * (u / Math.max(d, 0.01))
          : 2 / 3 - (1 / 3) * ((u - d) / Math.max(1 - d, 0.01));
        const x = padL + (i / 250) * gw;
        const y = toY(vc);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };
})();
