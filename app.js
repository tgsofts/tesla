(() => {
  const SIMS = {
    sim1: Sim1, sim2: Sim2, sim3: Sim3, sim4: Sim4, sim5: Sim5,
    sim6: Sim6, sim7: Sim7, sim8: Sim8, sim9: Sim9, sim10: Sim10
  };

    let currentLang = "he";
  let currentSimKey = "sim1";
  let lastFrame = performance.now();

  const canvas = document.getElementById("sim-canvas");
  const ctx = canvas.getContext("2d");
  const controlsPanel = document.getElementById("controls-panel");
  const presetsBar = document.getElementById("presets-bar");
  const metricsBar = document.getElementById("metrics-bar");
  const formulaBox = document.getElementById("formula-box");
  const simTitle = document.getElementById("sim-title");
  const btnPlay = document.getElementById("btn-play");
  const btnReset = document.getElementById("btn-reset");
  const btnLang = document.getElementById("btn-lang");
  const btnSound = document.getElementById("btn-sound");
  const btnShare = document.getElementById("btn-share");
  const toast = document.getElementById("toast");

  function loadFromURL() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("lang") && I18N[params.get("lang")]) currentLang = params.get("lang");
    if (params.get("sim") && SIMS[params.get("sim")]) currentSimKey = params.get("sim");
    const sim = SIMS[currentSimKey];
    params.forEach((val, key) => {
      if (key !== "lang" && key !== "sim" && key in sim.state) {
        sim.setParam(key, isNaN(val) ? val : parseFloat(val));
      }
    });
  }

  function applyLanguage() {
    const dict = I18N[currentLang];
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === "he" ? "rtl" : "ltr";
    btnLang.textContent = currentLang === "he" ? "English" : "עברית";

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });

    const num = currentSimKey.replace("sim", "");
    simTitle.textContent = dict[`tabSim${num}`] || "";
    formulaBox.textContent = dict[`formulaSim${num}`] || "";
    updatePlayBtn();
  }

  function updatePlayBtn() {
    const dict = I18N[currentLang];
    btnPlay.textContent = SIMS[currentSimKey].state.running ? dict.btnPause : dict.btnPlay;
  }

  function renderControls() {
    const dict = I18N[currentLang];
    const sim = SIMS[currentSimKey];
    const items = sim.getControls(dict);
    controlsPanel.innerHTML = "";

    items.forEach((item) => {
      const group = document.createElement("div");
      group.className = "control-group";

      if (item.type === "toggle") {
        group.innerHTML = `<div class="control-top"><span>${item.label}</span></div>`;
        const row = document.createElement("div");
        row.className = "toggle-group";
        item.options.forEach((opt) => {
          const b = document.createElement("button");
          b.className = `toggle-opt ${item.val === opt.value ? "active" : ""}`;
          b.textContent = opt.label;
          b.onclick = () => {
            SoundFX.pop(580);
            sim.setParam(item.key, opt.value);
            renderControls();
            renderMetrics();
          };
          row.appendChild(b);
        });
        group.appendChild(row);
      } else {
        const valSpan = document.createElement("span");
        valSpan.className = "control-val";
        valSpan.textContent = `${item.val} ${item.unit}`;

        const top = document.createElement("div");
        top.className = "control-top";
        top.innerHTML = `<span>${item.label}</span>`;
        top.appendChild(valSpan);

        const input = document.createElement("input");
        input.type = "range";
        input.min = item.min;
        input.max = item.max;
        input.step = item.step;
        input.value = item.val;

        input.oninput = (e) => {
          SoundFX.tick();
          sim.setParam(item.key, e.target.value);
          valSpan.textContent = `${e.target.value} ${item.unit}`;
          updatePlayBtn();
          renderMetrics();
        };

        group.appendChild(top);
        group.appendChild(input);
      }
      controlsPanel.appendChild(group);
    });
  }

  function renderMetrics() {
    const dict = I18N[currentLang];
    const metrics = SIMS[currentSimKey].getMetrics(dict);
    metricsBar.innerHTML = metrics
      .map((m) => `<div class="metric-item"><span class="metric-label">${m.label}</span><span class="metric-value">${m.value}</span></div>`)
      .join("");
  }

  function switchTab(simKey) {
    currentSimKey = simKey;
    document.querySelectorAll(".tab").forEach((t) => {
      const isActive = t.dataset.sim === simKey;
      t.classList.toggle("active", isActive);
      if (isActive) t.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    });
    applyLanguage();
    renderPresets();
    renderControls();
    renderMetrics();
  }

  document.getElementById("sim-tabs").addEventListener("click", (e) => {
    const tab = e.target.closest(".tab");
    if (!tab) return;
    SoundFX.pop(540);
    switchTab(tab.dataset.sim);
  });

  btnPlay.onclick = () => { SIMS[currentSimKey].togglePlay(); updatePlayBtn(); };
  btnReset.onclick = () => { SIMS[currentSimKey].reset(true); updatePlayBtn(); renderControls(); renderMetrics(); };
  btnLang.onclick = () => { SoundFX.pop(600); currentLang = currentLang === "he" ? "en" : "he"; applyLanguage(); renderControls(); renderMetrics(); };
  btnSound.onclick = () => { btnSound.textContent = SoundFX.toggleMute() ? "🔇" : "🔊"; };

  btnShare.onclick = async () => {
    SoundFX.chime();
    const sim = SIMS[currentSimKey];
    const url = new URL(window.location.href.split("?")[0]);
    url.searchParams.set("sim", currentSimKey);
    url.searchParams.set("lang", currentLang);
    Object.entries(sim.state).forEach(([k, v]) => {
      if (typeof v === "number" || typeof v === "string") url.searchParams.set(k, v);
    });
    try {
      await navigator.clipboard.writeText(url.toString());
      showToast(I18N[currentLang].copiedMsg);
    } catch {
      showToast(url.toString());
    }
  };

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function renderPresets() {
    const list = SIM_PRESETS[currentSimKey] || new Array();
    const sim = SIMS[currentSimKey];
    presetsBar.innerHTML = "";
    list.forEach((preset) => {
      const btn = document.createElement("button");
      btn.className = "preset-chip";
      btn.textContent = preset[currentLang];
      btn.onclick = () => {
        SoundFX.chime();
        Object.entries(preset.params).forEach(([k, v]) => sim.setParam(k, v));
        updatePlayBtn();
        renderControls();
        renderMetrics();
      };
      presetsBar.appendChild(btn);
    });
  }

  function loop(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    const sim = SIMS[currentSimKey];
    if (sim.update(dt)) updatePlayBtn();
    sim.draw(ctx, canvas.width, canvas.height);
    requestAnimationFrame(loop);
  }

  loadFromURL();
  switchTab(currentSimKey);
  requestAnimationFrame(loop);
})();
