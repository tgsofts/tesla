const Sim7 = (() => {
  const state = { mode: "inv", rin: 10, rf: 20, vin: 2.0, vrail: 12, phase: 0, running: true };

  function computeGain() {
    return state.mode === "inv" ? -(state.rf / state.rin) : 1 + state.rf / state.rin;
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        {
          key: "mode",
          label: he ? "תצורת מגבר" : "Configuration",
          type: "toggle",
          val: state.mode,
          options: new Array(
            { value: "inv", label: he ? "מהפך (Inverting)" : "Inverting" },
            { value: "noninv", label: he ? "לא-מהפך (Non-Inv)" : "Non-Inverting" }
          )
        },
        { key: "rin", label: he ? "נגד כניסה (Rin)" : "Input Res (Rin)", min: 1, max: 50, step: 1, unit: "kΩ", val: state.rin },
        { key: "rf", label: he ? "נגד משוב (Rf)" : "Feedback (Rf)", min: 1, max: 100, step: 1, unit: "kΩ", val: state.rf },
        { key: "vin", label: he ? "משרעת כניסה (Vp)" : "Input Peak (Vp)", min: 0.2, max: 6, step: 0.2, unit: "V", val: state.vin },
        { key: "vrail", label: he ? "מתח אספקה (±V)" : "Supply Rail (±V)", min: 5, max: 18, step: 1, unit: "V", val: state.vrail }
      );
    },
    setParam(key, val) {
      if (key === "mode") state.mode = val;
      else if (key in state) state[key] = Number(val);
    },
    reset(play) {
      state.mode = "inv";
      state.rin = 10;
      state.rf = 20;
      state.vin = 2.0;
      state.vrail = 12;
      state.phase = 0;
      state.running = Boolean(play);
    },
    togglePlay() {
      state.running = !state.running;
    },
    getMetrics(dict) {
      const he = dict.btnPlay.includes("הפעל");
      const av = computeGain();
      const rawPeak = Math.abs(av * state.vin);
      const voutPeak = Math.min(state.vrail, rawPeak);
      const clipped = rawPeak > state.vrail;
      return new Array(
        { label: he ? "הגבר מתח (Av)" : "Voltage Gain", value: `${av.toFixed(2)} V/V` },
        { label: he ? "שיא מוצא (Vout)" : "Output Peak", value: `${voutPeak.toFixed(2)} V` },
        { label: he ? "מצב אות" : "Signal", value: clipped ? (he ? "קטום" : "CLIPPED") : (he ? "לינארי" : "LINEAR") }
      );
    },
    update(dt) {
      if (!state.running) return false;
      state.phase = (state.phase + dt * 3.2) % (Math.PI * 2);
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const padL = 65;
      const padR = 35;
      const padT = 38;
      const padB = 42;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const midY = padT + gh / 2;
      const vScale = Math.max(state.vrail * 1.15, 14);
      const toY = (v) => midY - (v / vScale) * (gh / 2);
      const av = computeGain();

      // Zero axis
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, midY);
      ctx.lineTo(padL + gw, midY);
      ctx.stroke();

      // Supply rail lines
      ctx.setLineDash(new Array(6, 5));
      ctx.strokeStyle = "#e2445c";
      ctx.lineWidth = 1.6;
      const yTop = toY(state.vrail);
      const yBot = toY(-state.vrail);
      ctx.beginPath();
      ctx.moveTo(padL, yTop);
      ctx.lineTo(padL + gw, yTop);
      ctx.moveTo(padL, yBot);
      ctx.lineTo(padL + gw, yBot);
      ctx.stroke();
      ctx.setLineDash(new Array());

      ctx.fillStyle = "#e2445c";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`+${state.vrail}V`, padL - 8, yTop + 4);
      ctx.fillText(`-${state.vrail}V`, padL - 8, yBot + 4);
      ctx.fillStyle = "#64748b";
      ctx.fillText("0V", padL - 8, midY + 4);

      // Vin wave
      ctx.strokeStyle = "#0073ea";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const theta = (i / 200) * Math.PI * 4 - state.phase;
        const vin = Math.sin(theta) * state.vin;
        const x = padL + (i / 200) * gw;
        const y = toY(vin);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Vout wave (with rail clipping)
      ctx.strokeStyle = "#575fcf";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const theta = (i / 200) * Math.PI * 4 - state.phase;
        const rawOut = Math.sin(theta) * state.vin * av;
        const vout = Math.max(-state.vrail, Math.min(state.vrail, rawOut));
        const x = padL + (i / 200) * gw;
        const y = toY(vout);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };
})();
