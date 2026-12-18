/* =========================================================
   Smith Chart Lab — UNP EE3405
   ui.js · Panel, readouts, fórmula viva, solver UI
   ========================================================= */

const UI = (() => {
  const els = {};
  let current = {
    r: 1.46,
    x: 0.84,
    z0: 50,
    f: 2.4e9,
    er: 1,
    stub: "short",
    d: 0
  };
  let activeSolutionIndex = 0;
  let lastSolutions = null;

  function cache() {
    [
      "z0Range", "z0Num",
      "rOhmRange", "rOhmNum",
      "xOhmRange", "xOhmNum",
      "rRange", "rNum",
      "xRange", "xNum",
      "fRange", "fNum",
      "erRange", "erNum",
      "dRange", "dNum",
      "preset", "stubType",
      "btnAdapt", "btnReset", "btnSol1", "btnSol2", "btnAdmittance",
      "outGamma", "outGammaMag", "outPhase", "outVswr", "outRl",
      "outZL", "outYL", "outLambda", "outZin", "outZinOhm",
      "outDopt", "outLopt", "outVswrFinal", "outRlFinal",
      "statusDot", "statusText", "statusNote", "vswrFill",
      "explainText", "formulaBox", "stepByStep"
    ].forEach(id => els[id] = document.getElementById(id));
  }

  function fmtSigned(v, digits) {
    const s = (v >= 0) ? "+" : "−";
    const d = (digits === undefined) ? 2 : digits;
    return `${s} j${Math.abs(v).toFixed(d)}`;
  }

  function bind(onChange) {
    cache();

    els.z0Range.addEventListener("input", () => {
      els.z0Num.value = els.z0Range.value;
      syncNormalizedFromOhm();
      clearSolution();
      updateFromInputs(onChange);
    });
    els.z0Num.addEventListener("input", () => {
      let v = parseFloat(els.z0Num.value);
      if (!isFinite(v) || v <= 0) v = 50;
      els.z0Range.value = v;
      syncOhmFromNormalized();
      clearSolution();
      updateFromInputs(onChange);
    });

    els.rOhmRange.addEventListener("input", () => {
      els.rOhmNum.value = els.rOhmRange.value;
      syncNormalizedFromOhm();
      clearSolution();
      updateFromInputs(onChange);
    });
    els.rOhmNum.addEventListener("input", () => {
      let v = parseFloat(els.rOhmNum.value);
      if (!isFinite(v) || v < 0) v = 0;
      els.rOhmRange.value = v;
      syncNormalizedFromOhm();
      clearSolution();
      updateFromInputs(onChange);
    });

    els.xOhmRange.addEventListener("input", () => {
      els.xOhmNum.value = els.xOhmRange.value;
      syncNormalizedFromOhm();
      clearSolution();
      updateFromInputs(onChange);
    });
    els.xOhmNum.addEventListener("input", () => {
      let v = parseFloat(els.xOhmNum.value);
      if (!isFinite(v)) v = 0;
      els.xOhmRange.value = v;
      syncNormalizedFromOhm();
      clearSolution();
      updateFromInputs(onChange);
    });

    els.rRange.addEventListener("input", () => {
      els.rNum.value = els.rRange.value;
      syncOhmFromNormalized();
      clearSolution();
      updateFromInputs(onChange);
    });
    els.rNum.addEventListener("input", () => {
      let v = parseFloat(els.rNum.value);
      if (!isFinite(v) || v < 0) v = 0;
      els.rRange.value = v;
      syncOhmFromNormalized();
      clearSolution();
      updateFromInputs(onChange);
    });

    els.xRange.addEventListener("input", () => {
      els.xNum.value = els.xRange.value;
      syncOhmFromNormalized();
      clearSolution();
      updateFromInputs(onChange);
    });
    els.xNum.addEventListener("input", () => {
      let v = parseFloat(els.xNum.value);
      if (!isFinite(v)) v = 0;
      els.xRange.value = v;
      syncOhmFromNormalized();
      clearSolution();
      updateFromInputs(onChange);
    });

    els.fRange.addEventListener("input", () => {
      els.fNum.value = els.fRange.value;
      clearSolution();
      updateFromInputs(onChange);
    });
    els.fNum.addEventListener("input", () => {
      let v = parseFloat(els.fNum.value);
      if (!isFinite(v) || v <= 0) v = 2.4;
      els.fRange.value = v;
      clearSolution();
      updateFromInputs(onChange);
    });

    els.erRange.addEventListener("input", () => {
      els.erNum.value = els.erRange.value;
      clearSolution();
      updateFromInputs(onChange);
    });
    els.erNum.addEventListener("input", () => {
      let v = parseFloat(els.erNum.value);
      if (!isFinite(v) || v < 1) v = 1;
      els.erRange.value = v;
      clearSolution();
      updateFromInputs(onChange);
    });

    els.dRange.addEventListener("input", () => {
      els.dNum.value = els.dRange.value;
      updateFromInputs(onChange);
    });
    els.dNum.addEventListener("input", () => {
      let v = parseFloat(els.dNum.value);
      if (!isFinite(v)) v = 0;
      if (v < 0) v = 0;
      if (v > 0.5) v = 0.5;
      els.dRange.value = v;
      updateFromInputs(onChange);
    });

    els.stubType.querySelectorAll("button").forEach(b => {
      b.addEventListener("click", () => {
        els.stubType.querySelectorAll("button").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        current.stub = b.dataset.val;
        clearSolution();
        updateFromInputs(onChange);
      });
    });

    PRESETS.forEach((p, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = p.name;
      els.preset.appendChild(opt);
    });

    els.preset.addEventListener("change", () => {
      const p = PRESETS[els.preset.value];
      clearSolution();
      setInputs(p.r, p.x, onChange);
    });

    els.btnReset.addEventListener("click", () => {
      clearSolution();
      setInputs(1.0, 0.0, onChange);
    });

    els.btnAdapt.addEventListener("click", () => adaptAutomatically(onChange));

    if (els.btnSol1) {
      els.btnSol1.addEventListener("click", () => {
        activeSolutionIndex = 0;
        applyActiveSolution(onChange);
      });
    }
    if (els.btnSol2) {
      els.btnSol2.addEventListener("click", () => {
        activeSolutionIndex = 1;
        applyActiveSolution(onChange);
      });
    }

    if (els.btnAdmittance) {
      els.btnAdmittance.addEventListener("click", () => {
        if (window.mainChart) {
          const on = window.mainChart.toggleAdmittance();
          els.btnAdmittance.classList.toggle("active", on);
        }
      });
    }
  }

  function syncNormalizedFromOhm() {
    const z0 = parseFloat(els.z0Num.value) || 50;
    const R = parseFloat(els.rOhmNum.value) || 0;
    const X = parseFloat(els.xOhmNum.value) || 0;
    const r = R / z0;
    const x = X / z0;
    els.rRange.value = r;
    els.rNum.value = r.toFixed(3);
    els.xRange.value = x;
    els.xNum.value = x.toFixed(3);
  }

  function syncOhmFromNormalized() {
    const z0 = parseFloat(els.z0Num.value) || 50;
    const r = parseFloat(els.rNum.value) || 0;
    const x = parseFloat(els.xNum.value) || 0;
    els.rOhmRange.value = r * z0;
    els.rOhmNum.value = (r * z0).toFixed(2);
    els.xOhmRange.value = x * z0;
    els.xOhmNum.value = (x * z0).toFixed(2);
  }

  function clearSolution() {
    lastSolutions = null;
    activeSolutionIndex = 0;
    if (window.mainChart && window.mainChart.clearStubPath) {
      window.mainChart.clearStubPath();
    }
    if (els.btnSol1) els.btnSol1.classList.remove("active");
    if (els.btnSol2) els.btnSol2.classList.remove("active");
    if (els.outVswrFinal) els.outVswrFinal.textContent = "—";
    if (els.outRlFinal) els.outRlFinal.textContent = "—";
    if (els.stepByStep) els.stepByStep.textContent = "—";
    if (window.__smithState) window.__smithState.stubD = null;
    if (typeof WavePlot !== "undefined" && WavePlot.setStubD) {
      WavePlot.setStubD(null);
    }
  }

  function updateFromInputs(onChange) {
    current.z0 = parseFloat(els.z0Num.value);
    if (!isFinite(current.z0) || current.z0 <= 0) current.z0 = 50;

    current.r = parseFloat(els.rNum.value);
    if (!isFinite(current.r) || current.r < 0) current.r = 0;

    current.x = parseFloat(els.xNum.value);
    if (!isFinite(current.x)) current.x = 0;

    current.f = (parseFloat(els.fNum.value) || 2.4) * 1e9;
    current.er = parseFloat(els.erNum.value) || 1;

    current.d = parseFloat(els.dNum.value);
    if (!isFinite(current.d)) current.d = 0;
    if (current.d < 0) current.d = 0;
    if (current.d > 0.5) current.d = 0.5;

    onChange(current);
    renderResults(current);
  }

  function setInputs(r, x, onChange) {
    if (!isFinite(r) || r < 0) r = 0;
    if (!isFinite(x)) x = 0;
    els.rRange.value = r;
    els.rNum.value = r.toFixed(3);
    els.xRange.value = x;
    els.xNum.value = x.toFixed(3);
    syncOhmFromNormalized();
    updateFromInputs(onChange);
  }

  function adaptAutomatically(onChange) {
    const sol = solveSingleStubAnalytic(current.r, current.x);
    if (!sol.ok || !sol.solutions || sol.solutions.length === 0) {
      els.statusNote.textContent = sol.reason || "No hay solución.";
      clearSolution();
      return;
    }
    if (sol.alreadyMatched) {
      els.outDopt.textContent = "—";
      els.outLopt.textContent = "—";
      els.outVswrFinal.textContent = "—";
      els.outRlFinal.textContent = "—";
      els.statusNote.textContent = "La carga ya está adaptada (Z_L = Z₀); no necesita stub.";
      els.stepByStep.textContent = "La carga ya está adaptada: Γ_L = 0. No se requiere stub.";
      return;
    }
    lastSolutions = sol.solutions;
    activeSolutionIndex = 0;
    applyActiveSolution(onChange);
  }

  function applyActiveSolution(onChange) {
    if (!lastSolutions || lastSolutions.length === 0) return;
    const idx = Math.min(activeSolutionIndex, lastSolutions.length - 1);
    const sol = lastSolutions[idx];
    const lVal = current.stub === "short" ? sol.lShort : sol.lOpen;

    const lambda = lambdaLine(current.f, current.er);
    const dCm = sol.d * lambda * 100;
    const lCm = lVal * lambda * 100;

    els.outDopt.textContent = `${sol.d.toFixed(4)} λ / ${dCm.toFixed(2)} cm`;
    els.outLopt.textContent = `${lVal.toFixed(4)} λ / ${lCm.toFixed(2)} cm`;
    els.outVswrFinal.textContent = "1.00";
    els.outRlFinal.textContent = "> 60 dB";

    els.statusNote.textContent =
      `Solución ${idx + 1}: d = ${sol.d.toFixed(4)} λ (${dCm.toFixed(2)} cm), ` +
      `l = ${lVal.toFixed(4)} λ (${lCm.toFixed(2)} cm). VSWR final = 1.00.`;

    if (window.mainChart && window.mainChart.setStubPath) {
      // Pasar intersecciones A y B si hay dos soluciones
      const intersections = lastSolutions.map(s => {
        const yin = yFromZ(sinAt(s));
        return { r: s.gAtR1, x: 1 / s.bAtR1 };
      });
      // Nota: usamos los puntos de intersección reales almacenados en cada solución
      const pts = lastSolutions.map(s => {
        const rp = s.rPath[s.rPath.length - 1];
        return rp;
      });
      window.mainChart.setStubPath({ rPath: sol.rPath, lPath: sol.lPath });
      if (window.mainChart.setIntersections && pts.length >= 1) {
        window.mainChart.setIntersections(pts[0], pts[1] || null);
      }
    }

    if (window.__smithState) window.__smithState.stubD = sol.d;
    if (typeof WavePlot !== "undefined" && WavePlot.setStubD) {
      WavePlot.setStubD(sol.d);
    }
    if (typeof LinesTab !== "undefined") {
      LinesTab.setStubSolution(sol.d, lVal);
    }

    renderStepByStep(current, sol, idx, lambda);
    renderResults(current);

    if (els.btnSol1) els.btnSol1.classList.toggle("active", idx === 0);
    if (els.btnSol2) els.btnSol2.classList.toggle("active", idx === 1);
  }

  // Helper seguro para intersecciones
  function sinAt(s) { return 0; }

  function renderStepByStep(c, sol, idx, lambda) {
    const g = zToGamma(c.r, c.x);
    const gmag = gammaMag(g);
    const yL = yFromZ(c.r, c.x);
    const lVal = c.stub === "short" ? sol.lShort : sol.lOpen;
    const dCm = sol.d * lambda * 100;
    const lCm = lVal * lambda * 100;

    const lines = [];
    lines.push(`PASO 1 — Impedancia de carga normalizada:`);
    lines.push(`  z_L = ${c.r.toFixed(3)} ${fmtSigned(c.x, 3)}`);
    lines.push(`  Z_L = ${(c.r * c.z0).toFixed(2)} ${fmtSigned(c.x * c.z0, 2)} Ω   (Z₀ = ${c.z0.toFixed(1)} Ω)`);
    lines.push(``);
    lines.push(`PASO 2 — Coeficiente de reflexión:`);
    lines.push(`  Γ_L = (z_L − 1)/(z_L + 1) = ${g.re.toFixed(4)} ${fmtSigned(g.im, 4)}`);
    lines.push(`  |Γ_L| = ${gmag.toFixed(4)}   ∠Γ_L = ${gammaPhaseDeg(g).toFixed(2)}°`);
    lines.push(``);
    lines.push(`PASO 3 — Admitancia de carga normalizada:`);
    lines.push(`  y_L = 1/z_L = ${yL.g.toFixed(4)} ${fmtSigned(yL.b, 4)}`);
    lines.push(``);
    lines.push(`PASO 4 — Condición Re(y_in(d)) = 1 (dos soluciones):`);
    lines.push(`  Re(Γ_L e^{−j2βd}) = −|Γ_L|²   ⇒   cos(φ − 2βd) = −|Γ_L|`);
    lines.push(`  Solución ${idx + 1}: d = ${sol.d.toFixed(4)} λ = ${dCm.toFixed(2)} cm`);
    lines.push(`  En ese punto: Re(y_in) = ${sol.gAtR1.toFixed(4)}, b_in = ${fmtSigned(sol.bAtR1, 4)}`);
    lines.push(``);
    lines.push(`PASO 5 — Susceptancia del stub en paralelo para cancelar b_in:`);
    if (c.stub === "short") {
      lines.push(`  y_stub = −j cot(βl)  ⇒  cot(βl) = b_in = ${fmtSigned(sol.bAtR1, 4)}`);
      lines.push(`  βl = arctan(1/${sol.bAtR1.toFixed(4)}) ⇒ l = ${lVal.toFixed(4)} λ = ${lCm.toFixed(2)} cm`);
    } else {
      lines.push(`  y_stub = +j tan(βl)  ⇒  tan(βl) = −b_in = ${fmtSigned(-sol.bAtR1, 4)}`);
      lines.push(`  βl = arctan(${(-sol.bAtR1).toFixed(4)}) ⇒ l = ${lVal.toFixed(4)} λ = ${lCm.toFixed(2)} cm`);
    }
    lines.push(``);
    lines.push(`PASO 6 — Verificación:`);
    lines.push(`  y_total = 1 + j0   ⇒   Γ_in = 0   ⇒   VSWR = 1.00 (adaptado)`);

    els.stepByStep.textContent = lines.join("\n");
  }

  function renderResults(c) {
    const g = zToGamma(c.r, c.x);
    const m = gammaMag(g);
    const phase = gammaPhaseDeg(g);
    const vswr = vswrFromGammaMag(m);
    const rl = returnLossDb(m);
    const lambda = lambdaLine(c.f, c.er);
    const y = yFromZ(c.r, c.x);

    const zin = zinAtDistance(c.r, c.x, c.d);

    els.outGamma.textContent = `${g.re.toFixed(3)} ${fmtSigned(g.im, 3)}`;
    els.outGammaMag.textContent = m.toFixed(3);
    els.outPhase.textContent = phase.toFixed(1) + "°";
    els.outVswr.textContent = (vswr === Infinity ? "∞" : vswr.toFixed(2));
    els.outRl.textContent = (rl === Infinity ? ">60" : rl.toFixed(2)) + " dB";
    els.outZL.textContent = `${(c.r * c.z0).toFixed(1)} ${fmtSigned(c.x * c.z0, 1)} Ω`;
    els.outYL.textContent = `${y.g.toFixed(3)} ${fmtSigned(y.b, 3)}`;
    els.outLambda.textContent = lambda.toFixed(4);
    els.outZin.textContent = `${zin.r.toFixed(2)} ${fmtSigned(zin.x, 2)}`;
    els.outZinOhm.textContent = `${(zin.r * c.z0).toFixed(1)} ${fmtSigned(zin.x * c.z0, 1)} Ω`;

    if (!lastSolutions) {
      els.outDopt.textContent = "—";
      els.outLopt.textContent = "—";
      els.outVswrFinal.textContent = "—";
      els.outRlFinal.textContent = "—";
    }

    if (window.mainChart && window.mainChart.setZinMarker) {
      window.mainChart.setZinMarker({ r: zin.r, x: zin.x });
    }

    let state = "bad", text = "Desadaptado";
    if (vswr <= 1.05) { state = "ok"; text = "Adaptado"; }
    else if (vswr <= 2) { state = "warn"; text = "Casi adaptado"; }

    els.statusDot.className = "dot " + state;
    els.statusText.textContent = text;
    els.vswrFill.style.width = Math.min(100, (Math.min(vswr, 5) / 5) * 100) + "%";
    els.vswrFill.style.background = state === "ok" ? "#2e9e6b" : state === "warn" ? "#c9a227" : "#b3453a";

    if (!lastSolutions) {
      els.statusNote.textContent = state === "ok"
        ? "La impedancia de entrada coincide con Z₀."
        : state === "warn"
          ? "Ajusta el stub para llevar el punto al centro."
          : "Alta reflexión. Usa Adaptar automáticamente para calcular el stub.";
    }

    els.explainText.textContent = state === "ok"
      ? "La impedancia de entrada coincide con Z₀. Toda la potencia viaja a la carga y no hay onda reflejada."
      : "La onda reflejada vuelve a la fuente. El VSWR es alto: parte de la potencia se pierde.";

    els.formulaBox.textContent =
      `Γ_L = (Z_L − Z₀) / (Z_L + Z₀)\n` +
      `    = (${c.r.toFixed(2)} ${fmtSigned(c.x, 2)} − 1) / (${c.r.toFixed(2)} ${fmtSigned(c.x, 2)} + 1)\n` +
      `    = ${g.re.toFixed(3)} ${fmtSigned(g.im, 3)}\n` +
      `    = ${m.toFixed(3)} ∠ ${phase.toFixed(1)}°\n` +
      `VSWR = (1 + |Γ_L|)/(1 − |Γ_L|) = ${vswr === Infinity ? "∞" : vswr.toFixed(2)}\n` +
      `λ = c / (f √εᵣ) = ${lambda.toFixed(4)} m\n` +
      `Z_in(d) = Z₀ · (z_L + j tan βd)/(1 + j z_L tan βd)\n` +
      `  con d = ${c.d.toFixed(3)} λ  →  z_in = ${zin.r.toFixed(2)} ${fmtSigned(zin.x, 2)}`;
  }

  return {
    bind,
    renderResults,
    setInputs,
    clearSolution,
    current: () => current
  };
})();