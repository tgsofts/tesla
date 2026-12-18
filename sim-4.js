const Sim4 = (() => {
  const state = { topology: "full", vp: 12, c: 220, rl: 220, phase: 0, running: true };

  function compute() {
    const vd = state.topology === "full" ? 1.4 : 0.7;
    const vPeakOut = Math.max(0, state.vp - vd);
    const fRipple = state.topology === "full" ? 100 : 50;
    const iLoad = vPeakOut / state.rl;
    const vr = Math.min(vPeakOut, iLoad / (fRipple * (state.c * 1e-6)));
    const vdc = Math.max(0, vPeakOut - vr / 2);
    return { vPeakOut, fRipple, iLoad, vr, vdc };
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        {
          key: "topology",
          label: he ? "סוג מיישר" : "Rectifier",
          type: "toggle",
          val: state.topology,
          options: new Array(
            { value: "full", label: he ? "גל מלא (גשר)" : "Full-Wave Bridge" },
            { value: "half", label: he ? "חצי גל" : "Half-Wave" }
          )
        },
        { key: "vp", label: he ? "מתח שיא AC (Vp)" : "AC Peak (Vp)", min: 5, max: 24, step: 0.5, unit: "V", val: state.vp },
        { key: "c", label: he ? "קבל סינון (C)" : "Filter Cap (C)", min: 1, max: 1000, step: 10, unit: "µF", val: state.c },
        { key: "rl", label: he ? "נגד עומס (RL)" : "Load (RL)", min: 50, max: 1000, step: 10, unit: "Ω", val: state.rl }
      );
    },
    setParam(key, val) {
      if (key === "topology") state.topology = val;
      else if (key in state) state[key] = Number(val);
    },
    reset(play) {
      state.topology = "full";
      state.vp = 12;
      state.c = 220;
      state.rl = 220;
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
        { label: he ? "מתח ישר ממוצע" : "Avg DC Out", value: `${m.vdc.toFixed(2)} V` },
        { label: he ? "אדווה (Vr p-p)" : "Ripple (Vr)", value: `${m.vr.toFixed(2)} V` },
        { label: he ? "זרם עומס" : "Load Current", value: `${(m.iLoad * 1000).toFixed(1)} mA` }
      );
    },
    update(dt) {
      if (!state.running) return false;
      state.phase = (state.phase + dt * 2.2) % (Math.PI * 2);
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const padL = 65;
      const padR = 35;
      const padT = 40;
      const padB = 50;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const m = compute();
      const vMax = 25;
      const yZero = padT + gh;
      const toY = (v) => yZero - (Math.max(0, v) / vMax) * gh;

      // Grid
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      for (let v = 0; v <= 25; v += 5) {
        const y = toY(v);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + gw, y);
        ctx.stroke();
        ctx.fillStyle = "#64748b";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`${v}V`, padL - 10, y + 4);
      }

      // Raw rectified waveform
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.setLineDash(new Array(5, 4));
      ctx.beginPath();
      const tau = state.rl * (state.c * 1e-6);
      const totalTime = 0.04; // 2 cycles of 50Hz
      const dtSim = totalTime / 240;
      let vCap = 0;
      const capPoints = new Array();

      for (let i = 0; i <= 240; i++) {
        const t = i * dtSim;
        const ang = 2 * Math.PI * 50 * t + state.phase;
        const rawSin = Math.sin(ang);
        const vRect = state.topology === "full"
          ? Math.max(0, Math.abs(rawSin) * state.vp - 1.4)
          : Math.max(0, rawSin * state.vp - 0.7);
        const x = padL + (i / 240) * gw;
        const y = toY(vRect);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);

        if (vRect >= vCap) vCap = vRect;
        else vCap = vCap * Math.exp(-dtSim / Math.max(tau, 1e-5));
        capPoints.push({ x, y: toY(vCap) });
      }
      ctx.stroke();
      ctx.setLineDash(new Array());

      // Filtered capacitor voltage
      ctx.strokeStyle = "#ff642e";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      capPoints.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      // Average DC reference line
      const yDc = toY(m.vdc);
      ctx.strokeStyle = "#0073ea";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, yDc);
      ctx.lineTo(padL + gw, yDc);
      ctx.stroke();
      ctx.fillStyle = "#0073ea";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`Vdc ≈ ${m.vdc.toFixed(1)}V`, padL + 10, yDc - 8);
    }
  };
})();
