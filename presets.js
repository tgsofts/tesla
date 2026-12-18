const SIM_PRESETS = {
  sim1: new Array(
    { he: "מחלק חצי (ללא עומס)", en: "Unloaded 1:2", params: { vin: 12, r1: 1000, r2: 1000, rl: 100000 } },
    { he: "העמסה כבדה", en: "Heavy Load", params: { vin: 12, r1: 1000, r2: 1000, rl: 470 } },
    { he: "מוצא 3.3V מ-5V", en: "5V to 3.3V", params: { vin: 5, r1: 1000, r2: 2000, rl: 50000 } }
  ),
  sim2: new Array(
    { he: "טעינה מהירה", en: "Fast Charge", params: { mode: "charge", vin: 10, r: 1000, c: 100 } },
    { he: "טעינה איטית", en: "Slow Charge", params: { mode: "charge", vin: 12, r: 4700, c: 220 } },
    { he: "פריקת קבל", en: "Discharge", params: { mode: "discharge", vin: 10, r: 2200, c: 150 } }
  ),
  sim3: new Array(
    { he: "LPF שמע (1kHz)", en: "Audio LPF", params: { type: "lpf", r: 1600, c: 100, freq: 1000 } },
    { he: "LPF הנחתה", en: "Attenuated", params: { type: "lpf", r: 1600, c: 100, freq: 6000 } },
    { he: "HPF צימוד", en: "Coupling HPF", params: { type: "hpf", r: 1600, c: 100, freq: 400 } }
  ),
  sim4: new Array(
    { he: "גשר ללא קבל", en: "Bridge Raw", params: { topology: "full", vp: 12, c: 1, rl: 220 } },
    { he: "גשר מסונן", en: "Bridge Filtered", params: { topology: "full", vp: 12, c: 470, rl: 220 } },
    { he: "חצי גל", en: "Half-Wave", params: { topology: "half", vp: 12, c: 220, rl: 220 } }
  ),
  sim5: new Array(
    { he: "ייצוב 5.1V תקין", en: "Regulated 5.1V", params: { vin: 12, vz: 5.1, rs: 220, rl: 500 } },
    { he: "יציאה מייצוב", en: "Dropout", params: { vin: 9, vz: 5.1, rs: 330, rl: 120 } },
    { he: "זרם זנר גבוה", en: "High Zener I", params: { vin: 15, vz: 5.1, rs: 120, rl: 2000 } }
  ),
  sim6: new Array(
    { he: "תחום פעיל", en: "Active Region", params: { vcc: 12, vbb: 2.0, rb: 47000, rc: 1000, beta: 150 } },
    { he: "רוויה (מפסק)", en: "Saturation", params: { vcc: 12, vbb: 5.0, rb: 10000, rc: 1000, beta: 150 } },
    { he: "קיטעון", en: "Cutoff", params: { vcc: 12, vbb: 0.4, rb: 22000, rc: 1000, beta: 150 } }
  ),
  sim7: new Array(
    { he: "מהפך x-2", en: "Inv -2", params: { mode: "inv", rin: 10, rf: 20, vin: 2.0, vrail: 12 } },
    { he: "לא-מהפך x3", en: "Non-Inv +3", params: { mode: "noninv", rin: 10, rf: 20, vin: 2.0, vrail: 12 } },
    { he: "קטימה ברוויה", en: "Rail Clipping", params: { mode: "noninv", rin: 5, rf: 45, vin: 2.5, vrail: 12 } }
  ),
  sim8: new Array(
    { he: "הבהוב איטי", en: "Slow Blink", params: { r1: 10, r2: 47, c: 10 } },
    { he: "כמעט 50%", en: "Near 50% Duty", params: { r1: 1, r2: 47, c: 4.7 } },
    { he: "צליל מהיר", en: "Fast Pulse", params: { r1: 4.7, r2: 10, c: 1 } }
  ),
  sim9: new Array(
    { he: "תהודה מדויקת", en: "At Resonance", params: { r: 20, l: 10, c: 10, freq: 503 } },
    { he: "השראותי", en: "Inductive", params: { r: 20, l: 10, c: 10, freq: 900 } },
    { he: "קיבולי", en: "Capacitive", params: { r: 20, l: 10, c: 10, freq: 250 } }
  ),
  sim10: new Array(
    { he: "עמעום 25%", en: "25% Dim", params: { vcc: 12, duty: 25, freq: 5, rload: 100 } },
    { he: "חצי הספק 50%", en: "50% Power", params: { vcc: 12, duty: 50, freq: 5, rload: 100 } },
    { he: "עומס גבוה 80%", en: "80% Drive", params: { vcc: 24, duty: 80, freq: 8, rload: 100 } }
  )
};
