/* =========================================================
   Smith Chart Lab — UNP EE3405
   wave.js · Onda estacionaria real v(d,t), envolvente ±|V|, incidente y reflejada
   - "Comparar con stub": continuidad en d_stub (envolvente y v(d,t))
   - Lado generador: amplitud |V(d_stub)| y fase del lado carga en d_stub
   - Con stub activo, oculta Vmin en leyenda (y Vmax si cae en zona adaptada)
   ========================================================= */

const WavePlot = (() => {
  let canvas, ctx;
  let W = 0, H = 0, dpr = 1;

  let state = { r: 1.46, x: 0.84, f: 2.4e9, er: 1, d: 0, stubD: null };
  let playing = true;
  let speed = 1;
  let compareStub = false;

  let rafId = null;
  let t0 = performance.now();
  let lastTime = 0;

  const opts = {
    instant: true,
    envelope: true,
    incident: true,
    reflected: true
  };

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    setupHiDPI();
    startLoop();

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => resize());
      ro.observe(canvas);
    }
    window.addEventListener("resize", resize);
  }

  function setupHiDPI() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(320, Math.round(rect.width || canvas.width));
    const cssH = Math.max(200, Math.round(cssW * (canvas.height / canvas.width)));
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W = cssW;
    H = cssH;
  }

  function resize() {
    setupHiDPI();
    draw((performance.now() - t0) / 1000);
  }

  function setState(r, x, extra) {
    state.r = r;
    state.x = x;
    if (extra) {
      if (extra.f !== undefined) state.f = extra.f;
      if (extra.er !== undefined) state.er = extra.er;
      if (extra.d !== undefined) state.d = extra.d;
      if (extra.stubD !== undefined) state.stubD = extra.stubD;
    }
    draw((performance.now() - t0) / 1000);
  }

  function setStubD(d) {
    state.stubD = d;
    draw((performance.now() - t0) / 1000);
  }

  function setPlaying(on) {
    playing = !!on;
    if (playing) {
      t0 = performance.now() - lastTime * 1000;
      startLoop();
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setSpeed(v) { speed = Math.max(0, Math.min(2, v)); }
  function setCompare(on) { compareStub = !!on; }
  function setVisibility(key, on) { if (key in opts) opts[key] = !!on; }

  function startLoop() {
    if (rafId) return;
    function loop(now) {
      if (!playing) { rafId = null; return; }
      lastTime = (now - t0) / 1000;
      draw(lastTime);
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  function onTabShown() {
    setupHiDPI();
    draw((performance.now() - t0) / 1000);
    if (playing && !rafId) startLoop();
  }

  function draw(time) {
    if (!W || !H) return;

    const padL = 68, padR = 26, padT = 34, padB = 56;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#060b16";
    ctx.fillRect(0, 0, W, H);

    const g = zToGamma(state.r, state.x);
    const gmag = Math.hypot(g.re, g.im);
    const gphase = Math.atan2(g.im, g.re);

    const vswr = (gmag >= 0.9999) ? Infinity : (1 + gmag) / (1 - gmag);
    const vmax = 1 + gmag;
    const vmin = 1 - gmag;

    const lambda = (typeof lambdaLine === "function")
      ? lambdaLine(state.f, state.er)
      : 299792458 / (state.f * Math.sqrt(state.er));

    const xOf = (d) => padL + plotW * (1 - d);

    const yMin = -2, yMax = 2;
    const yOf = (v) => padT + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

    // Rejilla
    ctx.strokeStyle = "rgba(120,160,220,0.14)";
    ctx.lineWidth = 1;

    for (let i = 0; i <= 10; i++) {
      const d = i / 10;
      const x = xOf(d);
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, H - padB);
      ctx.stroke();

      const cmVal = d * lambda * 100;
      ctx.fillStyle = "#8fa0c4";
      ctx.font = "10px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(d.toFixed(1) + "λ", x, H - padB + 14);
      ctx.fillStyle = "#6f7fa6";
      ctx.fillText(cmVal.toFixed(1) + " cm", x, H - padB + 28);
    }

    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i / 4);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();

      const val = yMax - (yMax - yMin) * (i / 4);
      ctx.fillStyle = "#8fa0c4";
      ctx.font = "10px ui-monospace, monospace";
      ctx.textAlign = "right";
      ctx.fillText(val.toFixed(1), padL - 8, y + 3);
    }

    // Eje Y=0
    ctx.beginPath();
    ctx.moveTo(padL, yOf(0));
    ctx.lineTo(W - padR, yOf(0));
    ctx.strokeStyle = "rgba(200,220,255,0.35)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Ejes
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, H - padB);
    ctx.lineTo(W - padR, H - padB);
    ctx.strokeStyle = "rgba(200,220,255,0.45)";
    ctx.stroke();

    ctx.fillStyle = "#8fa0c4";
    ctx.font = "11px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillText("Generador ←", padL + 4, padT - 12);
    ctx.textAlign = "right";
    ctx.fillText("← Carga (Z_L)", W - padR - 4, padT - 12);

    ctx.save();
    ctx.translate(16, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillStyle = "#8fa0c4";
    ctx.font = "11px ui-monospace, monospace";
    ctx.fillText("v(d,t), |V(d)| / |V⁺|", 0, 0);
    ctx.restore();

    /* ---------- Stub: adaptación ---------- */
    const dStub = (state.stubD !== null && isFinite(state.stubD)) ? state.stubD : null;
    const useCompare = compareStub && dStub !== null;

    // Valor de |V| y fase en d_stub (para continuidad en el lado generador)
    let vAtStub = 1;
    let phaseAtStub = 0; // fase de Γ(d) en d_stub
    if (useCompare) {
      const phStub = gphase - 2 * 2 * Math.PI * dStub;
      vAtStub = Math.hypot(1 + gmag * Math.cos(phStub), gmag * Math.sin(phStub));
      if (vAtStub < 1e-3) vAtStub = 1;
      phaseAtStub = phStub;
    }

    const omega = 2 * Math.PI * 0.6 * speed;
    const beta = 2 * Math.PI;

    // Incidente: cos(ωt + βd)
    function incAt(d) {
      if (useCompare && d >= dStub) {
        // Lado generador: amplitud vAtStub y fase del lado carga en d_stub
        return vAtStub * Math.cos(omega * time + beta * (d - dStub) + phaseAtStub);
      }
      return Math.cos(omega * time + beta * d);
    }

    // Reflejada: |Γ| cos(ωt − βd + φ_Γ)
    function refAt(d) {
      if (useCompare && d >= dStub) return 0;
      return gmag * Math.cos(omega * time - beta * d + gphase);
    }

    // Envolvente ±|1 + Γ e^{−j2βd}|
    function envAt(d) {
      if (useCompare && d >= dStub) return vAtStub;
      const ph = gphase - 2 * beta * d;
      return Math.hypot(1 + gmag * Math.cos(ph), gmag * Math.sin(ph));
    }

    // 1) Incidente
    if (opts.incident) {
      ctx.beginPath();
      const N = 600;
      for (let i = 0; i <= N; i++) {
        const d = i / N;
        const val = incAt(d);
        const x = xOf(d), y = yOf(val);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(57,208,255,0.85)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2) Reflejada
    if (opts.reflected) {
      ctx.beginPath();
      const N = 600;
      for (let i = 0; i <= N; i++) {
        const d = i / N;
        const val = refAt(d);
        const x = xOf(d), y = yOf(val);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(255,95,162,0.85)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3) Envolvente ±|V(d)|
    if (opts.envelope) {
      ctx.beginPath();
      const N = 600;
      for (let i = 0; i <= N; i++) {
        const d = i / N;
        const mag = envAt(d);
        const x = xOf(d), y = yOf(mag);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#c9a227";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([]);
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const d = i / N;
        const mag = envAt(d);
        const x = xOf(d), y = yOf(-mag);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(201,162,39,0.65)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // 4) Instantánea v(d,t)
    if (opts.instant) {
      ctx.beginPath();
      const N = 600;
      for (let i = 0; i <= N; i++) {
        const d = i / N;
        const val = incAt(d) + refAt(d);
        const x = xOf(d), y = yOf(val);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#39d0ff";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([]);
      ctx.stroke();
    }

    // 5) Vmax / Vmin
    const phi = gphase;
    function normHalf(v) {
      let r = v % 0.5;
      if (r < 0) r += 0.5;
      return r;
    }
    const dVmax = normHalf(phi / (4 * Math.PI));
    const dVmin = normHalf((phi + Math.PI) / (4 * Math.PI));

    const hideVmax = useCompare && dVmax >= dStub;
    const hideVmin = useCompare && dVmin >= dStub;

    if (gmag > 1e-6 && !hideVmax) {
      const xMax = xOf(dVmax);
      ctx.beginPath();
      ctx.arc(xMax, yOf(vmax), 4, 0, Math.PI * 2);
      ctx.fillStyle = "#2e9e6b";
      ctx.fill();
      ctx.fillStyle = "#2e9e6b";
      ctx.font = "10px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Vmax ${dVmax.toFixed(3)}λ = ${vmax.toFixed(2)}`, xMax + 6, yOf(vmax) - 6);
    }

    if (gmag > 1e-6 && !hideVmin) {
      const xMin = xOf(dVmin);
      ctx.beginPath();
      ctx.arc(xMin, yOf(vmin), 4, 0, Math.PI * 2);
      ctx.fillStyle = "#b3453a";
      ctx.fill();
      ctx.fillStyle = "#b3453a";
      ctx.fillText(`Vmin ${dVmin.toFixed(3)}λ = ${vmin.toFixed(2)}`, xMin + 6, yOf(vmin) + 14);
    }

    // 6) Marca del stub
    if (dStub !== null) {
      const xStub = xOf(dStub);
      ctx.beginPath();
      ctx.moveTo(xStub, padT);
      ctx.lineTo(xStub, H - padB);
      ctx.strokeStyle = "rgba(124,255,178,0.9)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(124,255,178,0.95)";
      ctx.font = "10px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Stub en d = ${dStub.toFixed(3)}λ`, xStub + 6, padT + 14);
    }

    // Título
    ctx.textAlign = "center";
    ctx.fillStyle = "#e8eefc";
    ctx.font = "12px ui-monospace, monospace";
    const vswrStr = (vswr === Infinity) ? "∞" : vswr.toFixed(2);
    ctx.fillText(`VSWR = ${vswrStr}   |Γ| = ${gmag.toFixed(3)}   λ = ${lambda.toFixed(4)} m`, W / 2, padT - 12);

    renderLegend(gmag, vswr, dVmax, dVmin, vmax, vmin, hideVmax, hideVmin);
  }

  function renderLegend(gmag, vswr, dVmax, dVmin, vmax, vmin, hideVmax, hideVmin) {
    const el = document.getElementById("waveLegend");
    if (!el) return;

    const items = [
      { color: "#39d0ff", swatch: true, label: "v(d,t) instantáneo" },
      { color: "#c9a227", swatch: true, label: `Envolvente ±|V(d)| · VSWR=${vswr === Infinity ? "∞" : vswr.toFixed(2)}` },
      { color: "rgba(57,208,255,0.85)", swatch: true, label: "Incidente cos(ωt+βd)" },
      { color: "rgba(255,95,162,0.85)", swatch: true, label: `Reflejada |Γ|cos(ωt−βd+φ) · |Γ|=${gmag.toFixed(3)}` }
    ];

    if (!hideVmax) {
      items.push({ color: "#2e9e6b", swatch: false, label: `Vmax = ${vmax.toFixed(2)} en d=${dVmax.toFixed(3)}λ` });
    }
    if (!hideVmin) {
      items.push({ color: "#b3453a", swatch: false, label: `Vmin = ${vmin.toFixed(2)} en d=${dVmin.toFixed(3)}λ` });
    }

    el.innerHTML = items.map(it => {
      const icon = it.swatch
        ? `<span class="lg-swatch" style="background:${it.color}"></span>`
        : `<i class="lg-dot" style="background:${it.color}"></i>`;
      return `<span class="lg-item">${icon}${it.label}</span>`;
    }).join("");
  }

  return {
    init,
    setState,
    setStubD,
    setPlaying,
    setSpeed,
    setCompare,
    setVisibility,
    onTabShown,
    resize
  };
})();