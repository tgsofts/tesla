const Sim2 = (() => {
  const state = { mode: "charge", vin: 10, r: 1000, c: 100, t: 0, running: true };

  function tauSec() {
    return state.r * (state.c * 1e-6);
  }

  function voltageAt(t) {
    const tau = tauSec();
    if (state.mode === "charge") return state.vin * (1 - Math.exp(-t / tau));
    return state.vin * Math.exp(-t / tau);
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        {
          key: "mode",
          label: he ? "מצב עבודה" : "Mode",
          type: "toggle",
          val: state.mode,
          options: new Array(
            { value: "charge", label: he ? "טעינה" : "Charge" },
            { value: "discharge", label: he ? "פריקה" : "Discharge" }
          )
        },
        { key: "vin", label: he ? "מתח (V)" : "Voltage (V)", min: 2, max: 24, step: 1, unit: "V", val: state.vin },
        { key: "r", label: he ? "נגד (R)" : "Resistor (R)", min: 200, max: 10000, step: 100, unit: "Ω", val: state.r },
        { key: "c", label: he ? "קבל (C)" : "Capacitor (C)", min: 10, max: 500, step: 10, unit: "µF", val: state.c }
      );
    },
    setParam(key, val) {
      if (key === "mode") {
        state.mode = val;
        state.t = 0;
      } else if (key in state) {
        state[key] = Number(val);
      }
    },
    reset(play) {
      state.mode = "charge";
      state.vin = 10;
      state.r = 1000;
      state.c = 100;
      state.t = 0;
      state.running = Boolean(play);
    },
    togglePlay() {
      state.running = !state.running;
    },
    getMetrics(dict) {
      const he = dict.btnPlay.includes("הפעל");
      const tau = tauSec();
      const vc = voltageAt(state.t);
      const ic = ((state.mode === "charge" ? state.vin - vc : -vc) / state.r) * 1000;
      return new Array(
        { label: he ? "קבוע זמן (τ)" : "Time Const (τ)", value: `${(tau * 1000).toFixed(0)} ms` },
        { label: he ? "מתח קבל (Vc)" : "Cap Voltage", value: `${vc.toFixed(2)} V` },
        { label: he ? "זרם (Ic)" : "Current (Ic)", value: `${ic.toFixed(2)} mA` }
      );
    },
    update(dt) {
      if (!state.running) return false;
      const maxT = tauSec() * 5.2;
      state.t += dt * (tauSec() * 0.85);
      if (state.t > maxT) state.t = 0;
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const padL = 70;
      const padR = 40;
      const padT = 45;
      const padB = 55;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const tau = tauSec();
      const maxT = tau * 5;

      // Grid for 1τ..5τ
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      for (let k = 0; k <= 5; k++) {
        const x = padL + (k / 5) * gw;
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + gh);
        ctx.stroke();
        ctx.fillStyle = "#64748b";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${k}τ`, x, padT + gh + 22);
      }

      // Axes
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + gh);
      ctx.lineTo(padL + gw, padT + gh);
      ctx.stroke();

      // Vc(t) curve
      ctx.strokeStyle = state.mode === "charge" ? "#00ca72" : "#ff642e";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const ti = (i / 140) * maxT;
        const v = voltageAt(ti);
        const x = padL + (ti / maxT) * gw;
        const y = padT + gh - (v / Math.max(state.vin, 1)) * gh;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // 63.2% / 36.8% marker at 1τ
      const x1 = padL + gw / 5;
      const v1 = voltageAt(tau);
      const y1 = padT + gh - (v1 / state.vin) * gh;
      ctx.setLineDash(new Array(5, 5));
      ctx.strokeStyle = "#0073ea";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, y1);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1, padT + gh);
      ctx.stroke();
      ctx.setLineDash(new Array());
      ctx.fillStyle = "#0073ea";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(`${v1.toFixed(1)}V (1τ)`, x1 + 42, y1 - 8);

      // Moving cursor dot
      const tc = Math.min(state.t, maxT);
      const vc = voltageAt(tc);
      const cx = padL + (tc / maxT) * gw;
      const cy = padT + gh - (vc / state.vin) * gh;
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  };
})();
