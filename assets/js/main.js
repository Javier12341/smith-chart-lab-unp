/* =========================================================
   Smith Chart Lab — UNP EE3405
   main.js · Orquestador con pestañas (Lab, Onda, Práctica, Líneas)
   - drawGuidedPath en ámbito de módulo (accesible desde showTab)
   ========================================================= */

(function () {
  "use strict";

  const state = {
    r: 1.46,
    x: 0.84,
    z0: 50,
    f: 2.4e9,
    er: 1,
    stub: "short",
    d: 0,
    stubD: null
  };
  window.__smithState = state;

  let guidedTarget = null;
  let guidedStudent = { d: 0.2, l: 0.15, stub: "short" };
  let guidedState = { r: 1.0, x: 0.0 };
  let guidedSolutionShown = false;

  const smithCanvas = document.getElementById("smith");
  const guidedCanvas = document.getElementById("smithGuided");
  const waveCanvas = document.getElementById("wave");
  const lineSmithCanvas = document.getElementById("lineSmith");

  let mainChart = null;
  let guidedChart = null;
  let lineChart = null;

  /* ---------------------------------------------------------
     drawGuidedPath en ámbito de módulo (accesible desde showTab)
     --------------------------------------------------------- */
  function drawGuidedPath() {
    if (!guidedChart) return;
    if (!guidedTarget) {
      guidedChart.clearStubPath();
      return;
    }

    const d = guidedStudent.d;
    const l = guidedStudent.l;
    const stub = guidedStudent.stub;

    // Trayectoria 1: círculo |Γ| constante de 0 a d
    const gL = zToGamma(guidedTarget.r, guidedTarget.x);
    const rPath = [];
    const N = 80;
    for (let i = 0; i <= N; i++) {
      const dd = (i / N) * d;
      const phase = -2 * 2 * Math.PI * dd;
      const re = gL.re * Math.cos(phase) - gL.im * Math.sin(phase);
      const im = gL.re * Math.sin(phase) + gL.im * Math.cos(phase);
      const z = gammaToZ(re, im);
      rPath.push({ r: z.r, x: z.x });
    }

    // Trayectoria 2: stub propuesto (longitud l) en el punto d
    const zin = zinAtDistance(guidedTarget.r, guidedTarget.x, d);
    const yin = yFromZ(zin.r, zin.x);
    const betaL = 2 * Math.PI * l;
    let bStub;
    if (stub === "short") {
      const cot = Math.cos(betaL) / Math.sin(betaL);
      bStub = -cot;
    } else {
      bStub = Math.tan(betaL);
    }

    const lPath = [];
    const K = 60;
    for (let i = 0; i <= K; i++) {
      const k = i / K;
      const yk = { g: yin.g, b: yin.b + bStub * k };
      const den = yk.g * yk.g + yk.b * yk.b;
      if (den === 0) continue;
      const zr = yk.g / den;
      const zi = -yk.b / den;
      lPath.push({ r: zr, x: zi });
    }

    guidedChart.setStubPath({ rPath, lPath });
  }
  window.drawGuidedPath = drawGuidedPath;

  function showTab(name) {
    document.querySelectorAll(".tab").forEach(t => {
      t.classList.toggle("active", t.dataset.tab === name);
    });
    document.querySelectorAll(".tab-panel").forEach(p => {
      p.classList.toggle("active", p.id === "panel-" + name);
    });

    requestAnimationFrame(() => {
      if (name === "lab" && mainChart) mainChart.onTabShown();
      if (name === "guided" && guidedChart) {
        guidedChart.onTabShown();
        if (typeof window.drawGuidedPath === "function") window.drawGuidedPath();
      }
      if (name === "wave" && typeof WavePlot !== "undefined") WavePlot.onTabShown();
      if (name === "lines" && lineChart) {
        lineChart.onTabShown();
        if (typeof LinesTab !== "undefined") LinesTab.syncFromLab(state);
      }
    });
  }
  window.showTab = showTab;

  function bindTabs() {
    document.querySelectorAll(".tab").forEach(t => {
      t.addEventListener("click", () => showTab(t.dataset.tab));
    });
    window.addEventListener("keydown", e => {
      if (["1", "2", "3", "4"].includes(e.key)) {
        const map = ["lab", "wave", "guided", "lines"];
        showTab(map[Number(e.key) - 1]);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindTabs();

    if (typeof SmithChart !== "undefined" && smithCanvas) {
      mainChart = SmithChart.createInstance(
        smithCanvas,
        (r, x) => {
          UI.clearSolution();
          UI.setInputs(r, x, onChange);
        },
        { legendId: "chartLegend" }
      );
      window.mainChart = mainChart;
    }

    if (typeof SmithChart !== "undefined" && guidedCanvas) {
      guidedChart = SmithChart.createInstance(
        guidedCanvas,
        (r, x) => {
          guidedState.r = r;
          guidedState.x = x;
          updateGuidedStatus();
        },
        { legendId: "chartLegendGuided" }
      );
    }

    if (typeof SmithChart !== "undefined" && lineSmithCanvas) {
      lineChart = SmithChart.createInstance(lineSmithCanvas, null, { legendId: null });
    }

    if (typeof WavePlot !== "undefined" && waveCanvas) {
      WavePlot.init(waveCanvas);
    }

    if (typeof LinesTab !== "undefined") {
      LinesTab.init(lineChart);
    }

    function onChange(c) {
      state.r = c.r;
      state.x = c.x;
      state.z0 = c.z0;
      state.f = c.f;
      state.er = c.er;
      state.stub = c.stub;
      state.d = c.d;

      if (mainChart) mainChart.setState(c.r, c.x);
      if (typeof WavePlot !== "undefined") {
        WavePlot.setState(c.r, c.x, { f: c.f, er: c.er, d: c.d, stubD: state.stubD });
      }
      if (typeof LinesTab !== "undefined") {
        LinesTab.syncFromLab(state);
      }

      if (guidedTarget) updateGuidedStatus();
    }

    if (typeof UI !== "undefined") {
      UI.bind(onChange);
      UI.renderResults(UI.current());
      if (mainChart) mainChart.setState(UI.current().r, UI.current().x);
      if (typeof WavePlot !== "undefined") {
        WavePlot.setState(UI.current().r, UI.current().x, {
          f: UI.current().f,
          er: UI.current().er,
          d: UI.current().d,
          stubD: state.stubD
        });
      }
    }

    /* ---------- Controles de la pestaña 2 ---------- */
    const btnWavePlay = document.getElementById("btnWavePlay");
    const btnWaveCompare = document.getElementById("btnWaveCompare");
    const waveSpeedRange = document.getElementById("waveSpeedRange");
    const waveSpeedNum = document.getElementById("waveSpeedNum");
    const chkInstant = document.getElementById("chkInstant");
    const chkEnvelope = document.getElementById("chkEnvelope");
    const chkIncident = document.getElementById("chkIncident");
    const chkReflected = document.getElementById("chkReflected");

    let wavePlaying = true;
    if (btnWavePlay) {
      btnWavePlay.addEventListener("click", () => {
        wavePlaying = !wavePlaying;
        if (typeof WavePlot !== "undefined" && WavePlot.setPlaying) {
          WavePlot.setPlaying(wavePlaying);
        }
        btnWavePlay.textContent = wavePlaying ? "Pausar" : "Reanudar";
      });
    }

    if (btnWaveCompare) {
      btnWaveCompare.addEventListener("click", () => {
        const on = !btnWaveCompare.classList.contains("active");
        btnWaveCompare.classList.toggle("active", on);
        if (typeof WavePlot !== "undefined" && WavePlot.setCompare) {
          WavePlot.setCompare(on);
        }
      });
    }

    if (waveSpeedRange && waveSpeedNum) {
      waveSpeedRange.addEventListener("input", () => {
        waveSpeedNum.value = waveSpeedRange.value;
        if (typeof WavePlot !== "undefined" && WavePlot.setSpeed) {
          WavePlot.setSpeed(parseFloat(waveSpeedRange.value));
        }
      });
      waveSpeedNum.addEventListener("input", () => {
        let v = parseFloat(waveSpeedNum.value);
        if (!isFinite(v)) v = 1;
        v = Math.max(0, Math.min(2, v));
        waveSpeedRange.value = v;
        if (typeof WavePlot !== "undefined" && WavePlot.setSpeed) {
          WavePlot.setSpeed(v);
        }
      });
    }

    function bindCheck(el, key) {
      if (!el) return;
      el.addEventListener("change", () => {
        if (typeof WavePlot !== "undefined" && WavePlot.setVisibility) {
          WavePlot.setVisibility(key, el.checked);
        }
      });
    }
    bindCheck(chkInstant, "instant");
    bindCheck(chkEnvelope, "envelope");
    bindCheck(chkIncident, "incident");
    bindCheck(chkReflected, "reflected");

    /* ---------- Práctica guiada ---------- */
    const btnGuided = document.getElementById("btnGuided");
    const btnGuidedCheck = document.getElementById("btnGuidedCheck");
    const btnGuidedShow = document.getElementById("btnGuidedShow");
    const guidedText = document.getElementById("guidedText");
    const guidedStatus = document.getElementById("guidedStatus");
    const guidedDot = document.getElementById("guidedDot");

    const guidedDRange = document.getElementById("guidedDRange");
    const guidedDNum = document.getElementById("guidedDNum");
    const guidedLRange = document.getElementById("guidedLRange");
    const guidedLNum = document.getElementById("guidedLNum");
    const guidedStubType = document.getElementById("guidedStubType");

    guidedTarget = null;
    guidedState = { r: 1.0, x: 0.0 };
    if (guidedChart) {
      guidedChart.setState(guidedState.r, guidedState.x);
      guidedChart.clearStubPath();
    }

    function newGuided() {
      const r = 0.3 + Math.random() * 2.2;
      const x = Math.random() * 5 - 2.5;
      guidedTarget = { r, x };
      guidedState.r = r;
      guidedState.x = x;
      guidedSolutionShown = false;

      const zr = (r * state.z0).toFixed(1);
      const zi = Math.abs(x * state.z0).toFixed(1);
      const sign = x >= 0 ? "+" : "−";

      if (guidedText) {
        guidedText.textContent =
          `Carga propuesta: Z_L = ${zr} ${sign} j${zi} Ω ` +
          `(normalizada: ${r.toFixed(2)} ${sign} j${Math.abs(x).toFixed(2)}). ` +
          `Ingresa d y l para adaptarla; el sistema verificará tu propuesta.`;
      }

      if (guidedChart) {
        guidedChart.setState(r, x);
        if (typeof window.drawGuidedPath === "function") window.drawGuidedPath();
      }
      updateGuidedStatus();
    }

    function showGuidedSolution() {
      if (!guidedTarget) {
        guidedStatus.textContent = "Genera primero una carga de práctica.";
        guidedDot.className = "dot warn";
        return;
      }
      const sol = solveSingleStubAnalytic(guidedTarget.r, guidedTarget.x);
      if (!sol.ok || !sol.solutions || sol.solutions.length === 0) {
        guidedStatus.textContent = sol.reason || "No hay solución con stub simple.";
        guidedDot.className = "dot bad";
        return;
      }
      const s = sol.solutions[0];
      guidedSolutionShown = true;
      if (guidedChart) {
        guidedChart.setStubPath({ rPath: s.rPath, lPath: s.lPath });
      }
      guidedStatus.textContent =
        `Solución 1: d = ${s.d.toFixed(3)} λ, l = ${(guidedStudent.stub === "short" ? s.lShort : s.lOpen).toFixed(3)} λ.`;
      guidedDot.className = "dot ok";
    }

    function updateGuidedStatus() {
      if (!guidedTarget) return;
      const g = zToGamma(guidedState.r, guidedState.x);
      const m = gammaMag(g);

      if (!guidedStatus || !guidedDot) return;

      if (m <= 0.05) {
        guidedStatus.textContent = "¡Carga adaptada! |Γ| ≤ 0.05";
        guidedDot.className = "dot ok";
      } else if (m <= 0.2) {
        guidedStatus.textContent = "Casi: |Γ| = " + m.toFixed(3);
        guidedDot.className = "dot warn";
      } else {
        guidedStatus.textContent = "Desadaptado: |Γ| = " + m.toFixed(3);
        guidedDot.className = "dot bad";
      }
    }

    function syncGuidedD() {
      if (!guidedDRange || !guidedDNum) return;
      guidedDRange.addEventListener("input", () => {
        guidedDNum.value = guidedDRange.value;
        guidedStudent.d = parseFloat(guidedDRange.value);
        if (typeof window.drawGuidedPath === "function") window.drawGuidedPath();
      });
      guidedDNum.addEventListener("input", () => {
        let v = parseFloat(guidedDNum.value);
        if (!isFinite(v)) v = 0;
        v = Math.max(0, Math.min(0.5, v));
        guidedDRange.value = v;
        guidedStudent.d = v;
        if (typeof window.drawGuidedPath === "function") window.drawGuidedPath();
      });
    }

    function syncGuidedL() {
      if (!guidedLRange || !guidedLNum) return;
      guidedLRange.addEventListener("input", () => {
        guidedLNum.value = guidedLRange.value;
        guidedStudent.l = parseFloat(guidedLRange.value);
        if (typeof window.drawGuidedPath === "function") window.drawGuidedPath();
      });
      guidedLNum.addEventListener("input", () => {
        let v = parseFloat(guidedLNum.value);
        if (!isFinite(v)) v = 0;
        v = Math.max(0, Math.min(0.5, v));
        guidedLRange.value = v;
        guidedStudent.l = v;
        if (typeof window.drawGuidedPath === "function") window.drawGuidedPath();
      });
    }

    syncGuidedD();
    syncGuidedL();

    if (guidedStubType) {
      guidedStubType.querySelectorAll("button").forEach(b => {
        b.addEventListener("click", () => {
          guidedStubType.querySelectorAll("button").forEach(x => x.classList.remove("active"));
          b.classList.add("active");
          guidedStudent.stub = b.dataset.val;
          if (typeof window.drawGuidedPath === "function") window.drawGuidedPath();
        });
      });
    }

    if (btnGuidedCheck) {
      btnGuidedCheck.addEventListener("click", () => {
        if (!guidedTarget) {
          guidedStatus.textContent = "Genera primero una carga de práctica.";
          guidedDot.className = "dot warn";
          return;
        }
        const res = verifyStudentSolution(
          guidedTarget.r,
          guidedTarget.x,
          guidedStudent.d,
          guidedStudent.l,
          guidedStudent.stub
        );
        guidedStatus.textContent = res.message;
        guidedDot.className = res.ok ? "dot ok" : "dot warn";
      });
    }

    if (btnGuidedShow) {
      btnGuidedShow.addEventListener("click", showGuidedSolution);
    }

    if (btnGuided) btnGuided.addEventListener("click", newGuided);

    if (guidedText) {
      guidedText.textContent =
        "Presiona «Nueva carga de práctica» para generar un reto de adaptación.";
    }
    if (guidedStatus) guidedStatus.textContent = "—";
    if (guidedDot) guidedDot.className = "dot bad";

    /* ---------- Controles de la carta ---------- */
    const btnResetView = document.getElementById("btnResetView");
    const btnPrintMode = document.getElementById("btnPrintMode");
    const btnDragMode = document.getElementById("btnDragMode");

    if (btnResetView) {
      btnResetView.addEventListener("click", () => {
        if (mainChart) mainChart.resetView();
      });
    }

    if (btnPrintMode) {
      btnPrintMode.addEventListener("click", () => {
        if (mainChart) {
          const on = mainChart.togglePrintMode();
          btnPrintMode.classList.toggle("active", on);
        }
      });
    }

    if (btnDragMode) {
      btnDragMode.addEventListener("click", () => {
        if (mainChart) {
          const mode = mainChart.toggleDragMode();
          btnDragMode.textContent = (mode === "gamma")
            ? "Arrastrar: sobre |Γ|"
            : "Arrastrar: libre";
          btnDragMode.classList.toggle("active", mode === "gamma");
        }
      });
    }

    /* ---------- Botones superiores ---------- */
    const btnZoom = document.getElementById("btnZoom");
    if (btnZoom) {
      btnZoom.addEventListener("click", () => {
        document.body.classList.toggle("zoomed");
        btnZoom.textContent = document.body.classList.contains("zoomed") ? "Reducir" : "Agrandar";
        setTimeout(() => {
          if (mainChart) mainChart.resize();
          if (guidedChart) guidedChart.resize();
          if (lineChart) lineChart.resize();
          if (typeof WavePlot !== "undefined") WavePlot.resize();
        }, 60);
      });
    }

    const btnExport = document.getElementById("btnExport");
    if (btnExport) {
      btnExport.addEventListener("click", () => {
        if (window.ExportPNG) window.ExportPNG({}, state);
      });
    }

    window.addEventListener("keydown", e => {
      if (e.key === "r" || e.key === "R") {
        UI.clearSolution();
        UI.setInputs(1.0, 0.0, onChange);
      }
      if (e.key === "f" || e.key === "F") {
        if (btnZoom) btnZoom.click();
      }
    });

  });
})();