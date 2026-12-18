const Sim6 = (() => {
  const state = { vcc: 12, vbb: 2.0, rb: 47000, rc: 1000, beta: 150, phase: 0, running: true };

  function compute() {
    const vbe = 0.7;
    const vceSat = 0.2;
    const ib = state.vbb > vbe ? (state.vbb - vbe) / state.rb : 0;
    const icSat = (state.vcc - vceSat) / state.rc;
    let region = "ACTIVE";
    let ic = state.beta * ib;
    let vce = state.vcc - ic * state.rc;

    if (ib <= 0) {
      region = "CUTOFF";
      ic = 0;
      vce = state.vcc;
    } else if (ic >= icSat) {
      region = "SATURATION";
      ic = icSat;
      vce = vceSat;
    }
    return { region, ib, ic, icSat, vce };
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        { key: "vcc", label: he ? "מתח אספקה (Vcc)" : "Supply (Vcc)", min: 5, max: 24, step: 0.5, unit: "V", val: state.vcc },
        { key: "vbb", label: he ? "מתח בסיס (Vbb)" : "Base Drive (Vbb)", min: 0, max: 6, step: 0.1, unit: "V", val: state.vbb },
        { key: "rb", label: he ? "נגד בסיס (Rb)" : "Base Res (Rb)", min: 2000, max: 100000, step: 1000, unit: "Ω", val: state.rb },
        { key: "rc", label: he ? "נגד קולקטור (Rc)" : "Collector Res (Rc)", min: 200, max: 4700, step: 100, unit: "Ω", val: state.rc },
        { key: "beta", label: he ? "הגבר זרם (β)" : "Beta (hFE)", min: 50, max: 300, step: 10, unit: "", val: state.beta }
      );
    },
    setParam(key, val) {
      if (key in state) state[key] = Number(val);
    },
    reset(play) {
      state.vcc = 12;
      state.vbb = 2.0;
      state.rb = 47000;
      state.rc = 1000;
      state.beta = 150;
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
        { label: he ? "זרם קולקטור (Ic)" : "Collector (Ic)", value: `${(m.ic * 1000).toFixed(2)} mA` },
        { label: he ? "מתח Vce" : "Vce", value: `${m.vce.toFixed(2)} V` },
        { label: he ? "מצב עבודה" : "Region", value: m.region }
      );
    },
    update(dt) {
      if (!state.running) return false;
      state.phase = (state.phase + dt * 5) % (Math.PI * 2);
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const m = compute();
      const padL = 75;
      const padR = 45;
      const padT = 48;
      const padB = 55;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const maxIc = Math.max(0.015, (state.vcc / state.rc) * 1.15);
      const toX = (v) => padL + (v / state.vcc) * gw;
      const toY = (i) => padT + gh - (i / maxIc) * gh;

      // Grid & axes
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      for (let k = 0; k <= 4; k++) {
        const y = padT + (k / 4) * gh;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + gw, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + gh);
      ctx.lineTo(padL + gw, padT + gh);
      ctx.stroke();

      // DC Load line
      ctx.strokeStyle = "#00b8d9";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(state.vcc / state.rc));
      ctx.lineTo(toX(state.vcc), toY(0));
      ctx.stroke();

      // Q-point
      const qx = toX(m.vce);
      const qy = toY(m.ic);
      const pulse = state.running ? 1.4 * Math.sin(state.phase) : 0;
      ctx.fillStyle = "#ff642e";
      ctx.beginPath();
      ctx.arc(qx, qy, 8 + pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`Q (${m.vce.toFixed(1)}V, ${(m.ic * 1000).toFixed(1)}mA) — ${m.region}`, padL + 14, padT + 20);

      ctx.fillStyle = "#64748b";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`0V`, padL, padT + gh + 22);
      ctx.fillText(`Vce = ${state.vcc.toFixed(1)}V`, padL + gw - 30, padT + gh + 22);
    }
  };
})();
