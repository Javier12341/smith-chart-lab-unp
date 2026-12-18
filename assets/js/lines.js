/* =========================================================
   Smith Chart Lab — UNP EE3405
   lines.js · Pestaña "Líneas de transmisión"
   - Z_L al inicio y Zin(ℓ) al final del recorrido
   - Esquema sin encimamiento de textos
   - Gráficas |V| e |I| con más margen
   ========================================================= */

const LinesTab = (() => {
  const els = {};
  let state = {
    z0: 50,
    f: 2.4e9,
    er: 1,
    r: 1.46,
    x: 0.84,
    lineL: 0.25,
    stubType: "short",
    stubD: null,
    stubL: null
  };

  let lineChart = null;

  function cache() {
    [
      "lineLRange", "lineLNum",
      "lineLCmRange", "lineLCmNum",
      "btnShort", "btnOpen", "btnMatched",
      "lineScheme", "lineSmith", "linePlots",
      "lineFormula", "qwFormula", "lineLegend"
    ].forEach(id => els[id] = document.getElementById(id));
  }

  function init(lineChartInstance) {
    cache();
    lineChart = lineChartInstance;

    if (els.lineLRange && els.lineLNum) {
      els.lineLRange.addEventListener("input", () => {
        els.lineLNum.value = els.lineLRange.value;
        state.lineL = parseFloat(els.lineLRange.value);
        syncCmFromLambda();
        render();
      });
      els.lineLNum.addEventListener("input", () => {
        let v = parseFloat(els.lineLNum.value);
        if (!isFinite(v) || v < 0) v = 0;
        els.lineLRange.value = v;
        state.lineL = v;
        syncCmFromLambda();
        render();
      });
    }

    if (els.lineLCmRange && els.lineLCmNum) {
      els.lineLCmRange.addEventListener("input", () => {
        els.lineLCmNum.value = els.lineLCmRange.value;
        syncLambdaFromCm(parseFloat(els.lineLCmRange.value));
        render();
      });
      els.lineLCmNum.addEventListener("input", () => {
        let v = parseFloat(els.lineLCmNum.value);
        if (!isFinite(v) || v < 0) v = 0;
        els.lineLCmRange.value = v;
        syncLambdaFromCm(v);
        render();
      });
    }

    if (els.btnShort) {
      els.btnShort.addEventListener("click", () => {
        if (typeof UI !== "undefined") {
          UI.clearSolution();
          UI.setInputs(0, 0, syncFromLab);
        }
      });
    }
    if (els.btnOpen) {
      els.btnOpen.addEventListener("click", () => {
        if (typeof UI !== "undefined") {
          UI.clearSolution();
          UI.setInputs(1e6 / 50, 0, syncFromLab);
        }
      });
    }
    if (els.btnMatched) {
      els.btnMatched.addEventListener("click", () => {
        if (typeof UI !== "undefined") {
          UI.clearSolution();
          UI.setInputs(1, 0, syncFromLab);
        }
      });
    }

    if (window.ResizeObserver) {
      ["lineScheme", "lineSmith", "linePlots"].forEach(id => {
        const c = document.getElementById(id);
        if (c) {
          const ro = new ResizeObserver(() => render());
          ro.observe(c);
        }
      });
    }
    window.addEventListener("resize", render);
  }

  function syncCmFromLambda() {
    const lambda = lambdaLine(state.f, state.er);
    const cm = state.lineL * lambda * 100;
    if (els.lineLCmRange) els.lineLCmRange.value = Math.min(100, cm);
    if (els.lineLCmNum) els.lineLCmNum.value = cm.toFixed(2);
  }

  function syncLambdaFromCm(cm) {
    const lambda = lambdaLine(state.f, state.er);
    const lam = cm / (lambda * 100);
    state.lineL = lam;
    if (els.lineLRange) els.lineLRange.value = lam;
    if (els.lineLNum) els.lineLNum.value = lam.toFixed(3);
  }

  function syncFromLab(labState) {
    state.z0 = labState.z0;
    state.f = labState.f;
    state.er = labState.er;
    state.r = labState.r;
    state.x = labState.x;
    state.stubType = labState.stub;
    syncCmFromLambda();
    render();
  }

  function setStubSolution(d, l) {
    state.stubD = d;
    state.stubL = l;
    render();
  }

  function render() {
    if (!els.lineScheme) return;

    const lambda = lambdaLine(state.f, state.er);
    const beta = 2 * Math.PI / lambda;
    const gL = zToGamma(state.r, state.x);
    const gmag = gammaMag(gL);
    const gphase = Math.atan2(gL.im, gL.re);
    const vswr = vswrFromGammaMag(gmag);
    const rl = returnLossDb(gmag);

    const zinL = zinAtDistance(state.r, state.x, state.lineL);
    const z0 = state.z0;
    const ZinL = { r: zinL.r * z0, x: zinL.x * z0 };
    const gammaL = zToGamma(zinL.r, zinL.x);

    drawScheme(els.lineScheme);

    if (lineChart) {
      lineChart.clearStubPath();
      lineChart.setState(zinL.r, zinL.x);

      const path = [];
      const N = 120;
      for (let i = 0; i <= N; i++) {
        const d = (i / N) * state.lineL;
        path.push(zinAtDistance(state.r, state.x, d));
      }

      // Z_L al inicio y Zin(ℓ) al final
      const start = path[0];
      const end = path[path.length - 1];
      lineChart.setStubPath({ rPath: path, lPath: [] });
      lineChart.setIntersections(start, end);

      // Etiquetas dedicadas en la carta pequeña
      drawEndpointLabels(lineChart.getCanvas(), start, end);
    }

    drawPlots(els.linePlots, lambda, gmag, gphase, state.lineL);

    renderFormulas({ lambda, beta, gL, gmag, gphase, vswr, rl, zinL, ZinL, gammaL });
    renderQuarterWave();
  }

  /* ---------- Etiquetas de extremos en la carta pequeña ---------- */
  function drawEndpointLabels(canvas, start, end) {
    // Se dibujan como texto sobre el canvas después del render de la carta.
    // Para no interferir con el render propio de chart.js, usamos un overlay
    // simple con el mismo transform (HiDPI).
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cssW = canvas.width / dpr;
    const cssH = canvas.height / dpr;
    const cx = cssW / 2;
    const cy = cssH / 2;
    const R = Math.min(cssW, cssH) * 0.34;

    function toPx(p) {
      const g = zToGamma(p.r, p.x);
      return { x: cx + g.re * R, y: cy - g.im * R };
    }

    const pS = toPx(start);
    const pE = toPx(end);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = "bold 11px ui-monospace, monospace";
    ctx.textBaseline = "middle";

    // Z_L
    ctx.fillStyle = "#c9a227";
    ctx.textAlign = "right";
    ctx.fillText("Z_L", pS.x - 8, pS.y - 8);

    // Zin(ℓ)
    ctx.fillStyle = "#ff9f43";
    ctx.textAlign = "left";
    ctx.fillText("Zin(ℓ)", pE.x + 8, pE.y - 8);

    // Marcadores
    ctx.beginPath();
    ctx.arc(pS.x, pS.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#c9a227";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(pE.x, pE.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#ff9f43";
    ctx.fill();

    ctx.restore();
  }

  function drawScheme(canvas) {
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cssW = Math.max(320, Math.round(canvas.getBoundingClientRect().width || canvas.width));
    const cssH = Math.round(cssW * (canvas.height / canvas.width));
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = cssW, H = cssH;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#060b16";
    ctx.fillRect(0, 0, W, H);

    const padL = 60, padR = 60, padT = 70, padB = 50;
    const lineY = H / 2 + 10;
    const x0 = padL, x1 = W - padR;

    // Generador (texto arriba a la izquierda, sin chocar con ℓ)
    ctx.fillStyle = "#39d0ff";
    ctx.font = "11px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("Generador", x0, padT - 30);

    ctx.beginPath();
    ctx.arc(x0, lineY, 14, 0, Math.PI * 2);
    ctx.strokeStyle = "#39d0ff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x0 - 6, lineY);
    ctx.quadraticCurveTo(x0, lineY - 8, x0 + 6, lineY);
    ctx.quadraticCurveTo(x0, lineY + 8, x0 - 6, lineY);
    ctx.strokeStyle = "#39d0ff";
    ctx.stroke();

    // Línea
    ctx.beginPath();
    ctx.moveTo(x0 + 16, lineY);
    ctx.lineTo(x1 - 16, lineY);
    ctx.strokeStyle = "#8fa0c4";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Carga
    ctx.fillStyle = "#c9a227";
    ctx.fillText("Carga Z_L", x1, padT - 30);

    ctx.fillRect(x1 - 14, lineY - 14, 14, 28);
    ctx.strokeStyle = "#c9a227";
    ctx.stroke();

    // Longitud (arriba, centrada, con margen respecto a "Generador")
    const lambda = lambdaLine(state.f, state.er);
    const cm = state.lineL * lambda * 100;
    ctx.fillStyle = "#e8eefc";
    ctx.font = "12px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`ℓ = ${state.lineL.toFixed(3)} λ = ${cm.toFixed(2)} cm`, (x0 + x1) / 2, padT - 12);

    // Stub en paralelo
    if (state.stubD !== null) {
      const frac = Math.min(1, state.stubD / Math.max(state.lineL, 1e-6));
      const xs = x1 - 16 - frac * (x1 - x0 - 32);

      ctx.beginPath();
      ctx.moveTo(xs, lineY);
      ctx.lineTo(xs, lineY - 42);
      ctx.strokeStyle = "#7cffb2";
      ctx.lineWidth = 2.4;
      ctx.stroke();

      if (state.stubType === "short") {
        ctx.beginPath();
        ctx.moveTo(xs - 8, lineY - 42);
        ctx.lineTo(xs + 8, lineY - 42);
        ctx.strokeStyle = "#7cffb2";
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(xs, lineY - 46, 4, 0, Math.PI * 2);
        ctx.strokeStyle = "#7cffb2";
        ctx.stroke();
      }

      const lCm = (state.stubL || 0) * lambda * 100;
      ctx.fillStyle = "#7cffb2";
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "center";
      // Etiqueta del stub arriba, en su propia franja (padT - 46)
      ctx.fillText(`stub d=${state.stubD.toFixed(3)}λ l=${(state.stubL || 0).toFixed(3)}λ (${lCm.toFixed(1)} cm)`, xs, padT - 46);
    }
  }

  function drawPlots(canvas, lambda, gmag, gphase, lineL) {
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cssW = Math.max(320, Math.round(canvas.getBoundingClientRect().width || canvas.width));
    const cssH = Math.round(cssW * (canvas.height / canvas.width));
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = cssW, H = cssH;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#060b16";
    ctx.fillRect(0, 0, W, H);

    // Más espacio entre título, gráfica y etiquetas x
    const padL = 60, padR = 26, padT = 64, padB = 58;
    const gap = 48;
    const plotH = (H - padT - padB - gap) / 2;
    const plotW = W - padL - padR;

    const dMax = Math.max(0.001, lineL);

    function drawPanel(y0, title, fn, color) {
      ctx.strokeStyle = "rgba(120,160,220,0.14)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 5; i++) {
        const x = padL + plotW * (i / 5);
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y0 + plotH);
        ctx.stroke();

        const dv = dMax * (i / 5);
        ctx.fillStyle = "#8fa0c4";
        ctx.font = "10px ui-monospace, monospace";
        ctx.textAlign = "center";
        // Etiquetas x más separadas de la gráfica
        ctx.fillText(dv.toFixed(3) + "λ", x, y0 + plotH + 22);
      }

      for (let i = 0; i <= 4; i++) {
        const y = y0 + plotH * (i / 4);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(W - padR, y);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(200,220,255,0.45)";
      ctx.beginPath();
      ctx.moveTo(padL, y0);
      ctx.lineTo(padL, y0 + plotH);
      ctx.lineTo(W - padR, y0 + plotH);
      ctx.stroke();

      // Título con margen encima
      ctx.fillStyle = color;
      ctx.font = "bold 12px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(title, padL, y0 - 18);

      ctx.beginPath();
      const N = 300;
      for (let i = 0; i <= N; i++) {
        const d = (i / N) * dMax;
        const v = fn(d);
        const x = padL + plotW * (i / N);
        const y = y0 + plotH - (v / 2) * plotH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      return { xOf: (d) => padL + plotW * (d / dMax), yOf: (v) => y0 + plotH - (v / 2) * plotH };
    }

    const Vfn = (d) => {
      const ph = gphase - 2 * 2 * Math.PI * d;
      return Math.hypot(1 + gmag * Math.cos(ph), gmag * Math.sin(ph));
    };
    const Ifn = (d) => {
      const ph = gphase - 2 * 2 * Math.PI * d;
      return Math.hypot(1 - gmag * Math.cos(ph), -gmag * Math.sin(ph));
    };

    const Vmap = drawPanel(padT, "|V(d)| / |V⁺|", Vfn, "#39d0ff");
    const Imap = drawPanel(padT + plotH + gap, "|I(d)| / |I⁺|", Ifn, "#c9a227");

    const vmax = 1 + gmag;
    const vmin = 1 - gmag;
    const dVmax = ((gphase / (4 * Math.PI)) % 0.5 + 0.5) % 0.5;
    const dVmin = (((gphase + Math.PI) / (4 * Math.PI)) % 0.5 + 0.5) % 0.5;

    if (dVmax <= dMax) {
      const x = Vmap.xOf(dVmax);
      const y = Vmap.yOf(vmax);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#2e9e6b";
      ctx.fill();
      ctx.fillStyle = "#2e9e6b";
      ctx.font = "10px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Vmax ${dVmax.toFixed(3)}λ`, x + 6, y - 6);
    }
    if (dVmin <= dMax) {
      const x = Vmap.xOf(dVmin);
      const y = Vmap.yOf(vmin);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#b3453a";
      ctx.fill();
      ctx.fillStyle = "#b3453a";
      ctx.textAlign = "left";
      ctx.fillText(`Vmin ${dVmin.toFixed(3)}λ`, x + 6, y + 14);
    }

    const Imax = 1 + gmag;
    const Imin = 1 - gmag;
    if (dVmin <= dMax) {
      const x = Imap.xOf(dVmin);
      const y = Imap.yOf(Imax);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#2e9e6b";
      ctx.fill();
      ctx.fillStyle = "#2e9e6b";
      ctx.font = "10px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Imax ${dVmin.toFixed(3)}λ`, x + 6, y - 6);
    }
    if (dVmax <= dMax) {
      const x = Imap.xOf(dVmax);
      const y = Imap.yOf(Imin);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#b3453a";
      ctx.fill();
      ctx.fillStyle = "#b3453a";
      ctx.textAlign = "left";
      ctx.fillText(`Imin ${dVmax.toFixed(3)}λ`, x + 6, y + 14);
    }
  }

  function renderFormulas(d) {
    const lines = [];
    lines.push(`λ = c / (f √εᵣ) = ${d.lambda.toFixed(4)} m`);
    lines.push(`β = 2π / λ = ${d.beta.toFixed(3)} rad/m`);
    lines.push(``);
    lines.push(`Γ_L = (z_L − 1)/(z_L + 1) = ${d.gL.re.toFixed(4)} ${d.gL.im >= 0 ? "+" : "−"} j${Math.abs(d.gL.im).toFixed(4)}`);
    lines.push(`|Γ_L| = ${d.gmag.toFixed(4)}   ∠Γ_L = ${(d.gphase * 180 / Math.PI).toFixed(2)}°`);
    lines.push(`VSWR = ${d.vswr === Infinity ? "∞" : d.vswr.toFixed(2)}   RL = ${d.rl === Infinity ? ">60" : d.rl.toFixed(2)} dB`);
    lines.push(``);
    lines.push(`z_in(ℓ) = ${d.zinL.r.toFixed(4)} ${d.zinL.x >= 0 ? "+" : "−"} j${Math.abs(d.zinL.x).toFixed(4)}`);
    lines.push(`Z_in(ℓ) = ${d.ZinL.r.toFixed(2)} ${d.ZinL.x >= 0 ? "+" : "−"} j${Math.abs(d.ZinL.x).toFixed(2)} Ω`);
    lines.push(`Γ(ℓ) = ${d.gammaL.re.toFixed(4)} ${d.gammaL.im >= 0 ? "+" : "−"} j${Math.abs(d.gammaL.im).toFixed(4)}`);
    lines.push(``);
    lines.push(`ℓ = ${state.lineL.toFixed(3)} λ = ${(state.lineL * d.lambda * 100).toFixed(2)} cm`);

    if (els.lineFormula) els.lineFormula.textContent = lines.join("\n");
  }

  function renderQuarterWave() {
    const z0 = state.z0;
    const RL = state.r * z0;
    const lines = [];
    if (state.x !== 0) {
      lines.push("Transformador de cuarto de onda solo aplica a carga real (X_L = 0).");
      lines.push(`Actualmente X_L = ${(state.x * z0).toFixed(2)} Ω ≠ 0.`);
    } else if (RL <= 0) {
      lines.push("R_L = 0: no es posible calcular Z₀₁ para carga en corto.");
    } else {
      const z01 = Math.sqrt(z0 * RL);
      lines.push(`Z₀₁ = √(Z₀ · R_L) = √(${z0.toFixed(1)} · ${RL.toFixed(2)}) = ${z01.toFixed(2)} Ω`);
      lines.push(`Longitud: ℓ = λ/4 = ${(lambdaLine(state.f, state.er) / 4).toFixed(4)} m`);
    }
    if (els.qwFormula) els.qwFormula.textContent = lines.join("\n");
  }

  return { init, syncFromLab, setStubSolution };
})();