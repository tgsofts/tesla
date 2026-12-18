const Sim3 = (() => {
  const state = { type: "lpf", r: 1600, c: 100, freq: 1000, phase: 0, running: true };

  function cutoffHz() {
    return 1 / (2 * Math.PI * state.r * (state.c * 1e-9));
  }

  function gainAt(f) {
    const fc = cutoffHz();
    const ratio = f / fc;
    if (state.type === "lpf") return 1 / Math.sqrt(1 + ratio * ratio);
    return ratio / Math.sqrt(1 + ratio * ratio);
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        {
          key: "type",
          label: he ? "סוג מסנן" : "Filter Type",
          type: "toggle",
          val: state.type,
          options: new Array(
            { value: "lpf", label: he ? "מעביר נמוכים (LPF)" : "Low-Pass (LPF)" },
            { value: "hpf", label: he ? "מעביר גבוהים (HPF)" : "High-Pass (HPF)" }
          )
        },
        { key: "r", label: he ? "נגד (R)" : "Resistor (R)", min: 100, max: 10000, step: 100, unit: "Ω", val: state.r },
        { key: "c", label: he ? "קבל (C)" : "Capacitor (C)", min: 10, max: 1000, step: 10, unit: "nF", val: state.c },
        { key: "freq", label: he ? "תדר אות (f)" : "Signal Freq (f)", min: 50, max: 10000, step: 50, unit: "Hz", val: state.freq }
      );
    },
    setParam(key, val) {
      if (key === "type") state.type = val;
      else if (key in state) state[key] = Number(val);
    },
    reset(play) {
      state.type = "lpf";
      state.r = 1600;
      state.c = 100;
      state.freq = 1000;
      state.phase = 0;
      state.running = Boolean(play);
    },
    togglePlay() {
      state.running = !state.running;
    },
    getMetrics(dict) {
      const he = dict.btnPlay.includes("הפעל");
      const fc = cutoffHz();
      const g = gainAt(state.freq);
      const db = 20 * Math.log10(Math.max(g, 1e-4));
      return new Array(
        { label: he ? "תדר קיטעון (fc)" : "Cutoff (fc)", value: `${fc.toFixed(0)} Hz` },
        { label: he ? "הגבר |H(f)|" : "Gain |H(f)|", value: `${g.toFixed(3)}` },
        { label: he ? "הגבר ב-dB" : "Gain (dB)", value: `${db.toFixed(1)} dB` }
      );
    },
    update(dt) {
      if (!state.running) return false;
      state.phase = (state.phase + dt * 6) % (Math.PI * 2);
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const padL = 70;
      const padR = 36;
      const padT = 40;
      const padB = 55;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const fMin = 50;
      const fMax = 10000;
      const toX = (f) => padL + ((Math.log10(f) - Math.log10(fMin)) / (Math.log10(fMax) - Math.log10(fMin))) * gw;
      const toY = (db) => padT + ((-db) / 30) * gh;

      // Grid lines (dB)
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      const dbTicks = new Array(0, -3, -10, -20, -30);
      dbTicks.forEach((db) => {
        const y = toY(db);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + gw, y);
        ctx.stroke();
        ctx.fillStyle = "#64748b";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`${db} dB`, padL - 10, y + 4);
      });

      // Frequency labels
      const fTicks = new Array(50, 100, 500, 1000, 5000, 10000);
      ctx.textAlign = "center";
      fTicks.forEach((f) => {
        const x = toX(f);
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + gh);
        ctx.stroke();
        ctx.fillStyle = "#64748b";
        ctx.fillText(f >= 1000 ? `${f / 1000}kHz` : `${f}Hz`, x, padT + gh + 22);
      });

      // Magnitude curve
      ctx.strokeStyle = "#a25ddc";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const f = fMin * Math.pow(fMax / fMin, i / 160);
        const db = Math.max(-30, 20 * Math.log10(Math.max(gainAt(f), 1e-4)));
        const x = toX(f);
        const y = toY(db);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Cutoff marker
      const fc = Math.min(Math.max(cutoffHz(), fMin), fMax);
      const xFc = toX(fc);
      ctx.setLineDash(new Array(5, 5));
      ctx.strokeStyle = "#0073ea";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(xFc, padT);
      ctx.lineTo(xFc, padT + gh);
      ctx.stroke();
      ctx.setLineDash(new Array());
      ctx.fillStyle = "#0073ea";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(`fc=${cutoffHz().toFixed(0)}Hz`, xFc, padT - 12);

      // Operating frequency dot
      const dbCur = Math.max(-30, 20 * Math.log10(Math.max(gainAt(state.freq), 1e-4)));
      const pulse = state.running ? 1.2 * Math.sin(state.phase) : 0;
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(toX(state.freq), toY(dbCur), 7 + pulse, 0, Math.PI * 2);
      ctx.fill();
    }
  };
})();
