const Sim1 = (() => {
  const state = { vin: 12, r1: 1000, r2: 1000, rl: 10000, running: true, phase: 0 };

  function compute() {
    const rPar = (state.r2 * state.rl) / (state.r2 + state.rl);
    const req = state.r1 + rPar;
    const iTotal = state.vin / req;
    const vout = iTotal * rPar;
    const vUnloaded = state.vin * (state.r2 / (state.r1 + state.r2));
    return { rPar, req, iTotal, vout, vUnloaded };
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        { key: "vin", label: he ? "מתח מקור (Vin)" : "Source Voltage (Vin)", min: 1, max: 24, step: 0.5, unit: "V", val: state.vin },
        { key: "r1", label: he ? "נגד עליון (R1)" : "Top Resistor (R1)", min: 100, max: 10000, step: 100, unit: "Ω", val: state.r1 },
        { key: "r2", label: he ? "נגד תחתון (R2)" : "Bottom Resistor (R2)", min: 100, max: 10000, step: 100, unit: "Ω", val: state.r2 },
        { key: "rl", label: he ? "נגד עומס (RL)" : "Load Resistor (RL)", min: 100, max: 100000, step: 100, unit: "Ω", val: state.rl }
      );
    },
    setParam(key, val) {
      if (key in state) state[key] = Number(val);
    },
    reset(play) {
      state.vin = 12;
      state.r1 = 1000;
      state.r2 = 1000;
      state.rl = 10000;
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
        { label: he ? "מתח מוצא (Vout)" : "Output (Vout)", value: `${m.vout.toFixed(2)} V` },
        { label: he ? "ללא עומס" : "Unloaded", value: `${m.vUnloaded.toFixed(2)} V` },
        { label: he ? "זרם כולל" : "Total Current", value: `${(m.iTotal * 1000).toFixed(2)} mA` }
      );
    },
    update(dt) {
      if (!state.running) return false;
      const m = compute();
      state.phase = (state.phase + dt * Math.min(240, 25 + m.iTotal * 6000)) % 1000;
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const m = compute();

      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(120, 340);
      ctx.lineTo(120, 95);
      ctx.lineTo(360, 95);
      ctx.lineTo(360, 340);
      ctx.lineTo(120, 340);
      ctx.moveTo(360, 215);
      ctx.lineTo(540, 215);
      ctx.lineTo(540, 340);
      ctx.lineTo(360, 340);
      ctx.stroke();

      // Animated current dots
      ctx.fillStyle = "#0073ea";
      for (let i = 0; i < 8; i++) {
        const t = ((state.phase * 0.004 + i / 8) % 1);
        let x = 120;
        let y = 340;
        if (t < 0.25) { x = 120; y = 340 - (t / 0.25) * 245; }
        else if (t < 0.5) { x = 120 + ((t - 0.25) / 0.25) * 240; y = 95; }
        else if (t < 0.75) { x = 360; y = 95 + ((t - 0.5) / 0.25) * 245; }
        else { x = 360 - ((t - 0.75) / 0.25) * 240; y = 340; }
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Source circle
      ctx.fillStyle = "#eef4ff";
      ctx.strokeStyle = "#0073ea";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(120, 218, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${state.vin.toFixed(1)}V`, 120, 223);

      // Resistor boxes
      function drawRes(cx, cy, label, sub, color) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.fillRect(cx - 28, cy - 32, 56, 64);
        ctx.strokeRect(cx - 28, cy - 32, 56, 64);
        ctx.fillStyle = "#1e293b";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText(label, cx, cy - 4);
        ctx.fillStyle = "#64748b";
        ctx.font = "11px sans-serif";
        ctx.fillText(sub, cx, cy + 14);
      }

      drawRes(360, 152, "R1", `${state.r1}Ω`, "#0073ea");
      drawRes(360, 278, "R2", `${state.r2}Ω`, "#00ca72");
      drawRes(540, 278, "RL", `${state.rl}Ω`, "#ff642e");

      // Output comparison bars
      const bx = 635;
      const by = 340;
      const maxH = 220;
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(bx, by - maxH, 42, maxH);
      ctx.fillRect(bx + 62, by - maxH, 42, maxH);

      const hUn = (m.vUnloaded / state.vin) * maxH;
      const hOut = (m.vout / state.vin) * maxH;
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(bx, by - hUn, 42, hUn);
      ctx.fillStyle = "#0073ea";
      ctx.fillRect(bx + 62, by - hOut, 42, hOut);

      ctx.fillStyle = "#334155";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("Ideal", bx + 21, by + 20);
      ctx.fillText("Load", bx + 83, by + 20);
      ctx.fillText(`${m.vUnloaded.toFixed(1)}V`, bx + 21, by - hUn - 8);
      ctx.fillText(`${m.vout.toFixed(1)}V`, bx + 83, by - hOut - 8);
    }
  };
})();
