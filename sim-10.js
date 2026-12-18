const Sim10 = (() => {
  const state = { vcc: 12, duty: 50, freq: 5, rload: 100, phase: 0, running: true };

  function compute() {
    const d = state.duty / 100;
    const vAvg = state.vcc * d;
    const pAvg = ((state.vcc * state.vcc) / state.rload) * d;
    return { d, vAvg, pAvg };
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        { key: "vcc", label: he ? "מתח אספקה (Vcc)" : "Supply (Vcc)", min: 3.3, max: 24, step: 0.5, unit: "V", val: state.vcc },
        { key: "duty", label: he ? "מחזור פעולה (Duty)" : "Duty Cycle", min: 0, max: 100, step: 1, unit: "%", val: state.duty },
        { key: "freq", label: he ? "קצב תצוגה" : "Cycles Shown", min: 2, max: 12, step: 1, unit: "", val: state.freq },
        { key: "rload", label: he ? "נגד עומס (R)" : "Load (R)", min: 10, max: 500, step: 10, unit: "Ω", val: state.rload }
      );
    },
    setParam(key, val) {
      if (key in state) state[key] = Number(val);
    },
    reset(play) {
      state.vcc = 12;
      state.duty = 50;
      state.freq = 5;
      state.rload = 100;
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
        { label: he ? "מתח ממוצע (Vavg)" : "Avg Voltage", value: `${m.vAvg.toFixed(2)} V` },
        { label: he ? "הספק ממוצע (P)" : "Avg Power", value: `${m.pAvg.toFixed(2)} W` },
        { label: he ? "מחזור פעולה" : "Duty Cycle", value: `${state.duty} %` }
      );
    },
    update(dt) {
      if (!state.running) return false;
      state.phase = (state.phase + dt * 0.55) % 1;
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const m = compute();
      const padL = 65;
      const padR = 135;
      const padT = 48;
      const padB = 52;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const yLow = padT + gh;
      const yHigh = padT;
      const toY = (v) => yLow - (v / state.vcc) * gh;

      // Baseline
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, yLow);
      ctx.lineTo(padL + gw, yLow);
      ctx.stroke();

      // PWM pulse train
      const samples = 300;
      ctx.strokeStyle = "#ffab00";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = ((i / samples) * state.freq + state.phase) % 1;
        const v = u < m.d ? state.vcc : 0;
        const x = padL + (i / samples) * gw;
        const y = toY(v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Average voltage dashed line
      const yAvg = toY(m.vAvg);
      ctx.setLineDash(new Array(6, 5));
      ctx.strokeStyle = "#0073ea";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(padL, yAvg);
      ctx.lineTo(padL + gw, yAvg);
      ctx.stroke();
      ctx.setLineDash(new Array());
      ctx.fillStyle = "#0073ea";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`Vavg = ${m.vAvg.toFixed(1)}V`, padL + 8, yAvg - 8);

      // Load glow indicator on the right
      const cx = w - 68;
      const cy = padT + gh / 2;
      const glowR = 26 + m.d * 24;
      ctx.fillStyle = `rgba(255, 171, 0, ${0.12 + m.d * 0.5})`;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#ffab00";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${state.duty}%`, cx, cy + 5);
    }
  };
})();
