const Sim5 = (() => {
  const state = { vin: 12, vz: 5.1, rs: 220, rl: 500, phase: 0, running: true };

  function compute() {
    const vTh = state.vin * (state.rl / (state.rs + state.rl));
    const regulated = vTh >= state.vz;
    const vout = regulated ? state.vz : vTh;
    const is = (state.vin - vout) / state.rs;
    const il = vout / state.rl;
    const iz = regulated ? Math.max(0, is - il) : 0;
    const pz = vout * iz;
    return { regulated, vout, is, il, iz, pz };
  }

  return {
    state,
    getControls(dict) {
      const he = dict.btnPlay.includes("הפעל");
      return new Array(
        { key: "vin", label: he ? "מתח כניסה (Vin)" : "Input Voltage (Vin)", min: 4, max: 24, step: 0.5, unit: "V", val: state.vin },
        { key: "vz", label: he ? "מתח זנר (Vz)" : "Zener Voltage (Vz)", min: 3.3, max: 12, step: 0.1, unit: "V", val: state.vz },
        { key: "rs", label: he ? "נגד טורי (Rs)" : "Series Resistor (Rs)", min: 50, max: 1000, step: 10, unit: "Ω", val: state.rs },
        { key: "rl", label: he ? "נגד עומס (RL)" : "Load Resistor (RL)", min: 50, max: 2500, step: 25, unit: "Ω", val: state.rl }
      );
    },
    setParam(key, val) {
      if (key in state) state[key] = Number(val);
    },
    reset(play) {
      state.vin = 12;
      state.vz = 5.1;
      state.rs = 220;
      state.rl = 500;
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
        { label: he ? "זרם זנר (Iz)" : "Zener Current", value: `${(m.iz * 1000).toFixed(1)} mA` },
        { label: he ? "הספק זנר (Pz)" : "Zener Power", value: `${(m.pz * 1000).toFixed(0)} mW` }
      );
    },
    update(dt) {
      if (!state.running) return false;
      state.phase = (state.phase + dt * 4) % 100;
      return false;
    },
    draw(ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      const m = compute();

      // Schematic lines
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(110, 330);
      ctx.lineTo(110, 110);
      ctx.lineTo(520, 110);
      ctx.lineTo(520, 330);
      ctx.lineTo(110, 330);
      ctx.moveTo(350, 110);
      ctx.lineTo(350, 330);
      ctx.stroke();

      // Source
      ctx.fillStyle = "#eef4ff";
      ctx.strokeStyle = "#0073ea";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(110, 220, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${state.vin.toFixed(1)}V`, 110, 225);

      // Rs box
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#0073ea";
      ctx.fillRect(185, 86, 86, 48);
      ctx.strokeRect(185, 86, 86, 48);
      ctx.fillStyle = "#1e293b";
      ctx.fillText(`Rs ${state.rs}Ω`, 228, 115);

      // Zener symbol
      ctx.fillStyle = m.regulated ? "#fce7f3" : "#f1f5f9";
      ctx.strokeStyle = m.regulated ? "#ff5ac4" : "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(324, 240);
      ctx.lineTo(376, 240);
      ctx.lineTo(350, 195);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(318, 195);
      ctx.lineTo(326, 195);
      ctx.lineTo(374, 195);
      ctx.lineTo(382, 203);
      ctx.stroke();
      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(`Vz ${state.vz.toFixed(1)}V`, 350, 268);

      // RL box
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#00ca72";
      ctx.fillRect(490, 185, 60, 72);
      ctx.strokeRect(490, 185, 60, 72);
      ctx.fillStyle = "#1e293b";
      ctx.fillText("RL", 520, 217);
      ctx.fillText(`${state.rl}Ω`, 520, 236);

      // Status badge & current bars
      ctx.fillStyle = m.regulated ? "#e6f9f0" : "#ffecef";
      ctx.fillRect(600, 95, 160, 38);
      ctx.fillStyle = m.regulated ? "#00854d" : "#b8293d";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(m.regulated ? "REGULATED" : "DROPOUT", 680, 119);

      const maxMa = Math.max(40, m.is * 1000 * 1.15);
      const bars = new Array(
        { label: "Is", val: m.is * 1000, color: "#0073ea" },
        { label: "Iz", val: m.iz * 1000, color: "#ff5ac4" },
        { label: "IL", val: m.il * 1000, color: "#00ca72" }
      );
      bars.forEach((b, idx) => {
        const bx = 610 + idx * 52;
        const bh = (b.val / maxMa) * 160;
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(bx, 330 - 160, 34, 160);
        ctx.fillStyle = b.color;
        ctx.fillRect(bx, 330 - bh, 34, bh);
        ctx.fillStyle = "#334155";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText(b.label, bx + 17, 348);
        ctx.fillText(`${b.val.toFixed(0)}`, bx + 17, 330 - bh - 6);
      });
    }
  };
})();
