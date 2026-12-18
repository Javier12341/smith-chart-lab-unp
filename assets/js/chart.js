/* =========================================================
   Smith Chart Lab — UNP EE3405
   chart.js · Carta de Smith técnica
   - Flecha de sentido de giro sobre círculo |Γ| de la carga
   - Etiquetas exteriores en radios distintos y con margen
   - Radio de carta reducido (0.34) para no cortar etiquetas
   ========================================================= */

function createSmithChartInstance(canvasEl, dragCb, opts) {
  opts = opts || {};
  const canvas = canvasEl;
  const ctx = canvas.getContext("2d");

  let cssW = 0, cssH = 0, W = 0, H = 0, dpr = 1;
  let cx = 0, cy = 0, R = 0;

  let zoom = 1;
  let panX = 0, panY = 0;

  let state = { r: 1.46, x: 0.84 };
  let onDrag = dragCb || null;
  let stubPath = null;
  let showStub = false;
  let showAdmittance = false;
  let markers = {};
  let zinMarker = null;
  let intersectionA = null;
  let intersectionB = null;

  let dragMode = "free";
  let pointer = { x: 0, y: 0, inside: false };
  let dragging = false;
  let draggingPan = false;
  let activePointerId = null;
  let lastPan = { x: 0, y: 0 };
  let pinch = { active: false, dist0: 0, zoom0: 1 };

  let printMode = false;

  const themeDark = {
    bg: "#060b16",
    gridR: "rgba(120,160,220,0.28)",
    gridR1: "rgba(120,160,220,0.75)",
    gridX: "rgba(201,162,39,0.24)",
    outer: "rgba(201,162,39,0.9)",
    axis: "rgba(200,220,255,0.45)",
    text: "#e8eefc",
    textMuted: "#8fa0c4",
    textDim: "#6f7fa6",
    labelR: "rgba(200,220,255,0.85)",
    labelX: "rgba(201,162,39,0.9)",
    labelG: "rgba(57,208,255,0.9)",
    admG1: "rgba(57,208,255,0.7)",
    admG: "rgba(57,208,255,0.22)",
    admB: "rgba(180,120,255,0.20)",
    angle: "rgba(143,160,196,0.65)",
    angleText: "rgba(220,235,255,0.95)",
    waveG: "rgba(124,255,178,0.85)",
    waveText: "rgba(160,255,200,0.95)",
    waveLoad: "rgba(255,170,90,0.55)",
    dirText: "rgba(124,255,178,0.95)",
    dirText2: "rgba(255,170,90,0.95)",
    vswr: "rgba(255,95,162,0.85)",
    vswrText: "#ff5fa2",
    g1: "rgba(57,208,255,0.85)",
    zL: "#c9a227",
    yL: "#39d0ff",
    intA: "#1e4fa3",
    intB: "#7c5cff",
    vmax: "#2e9e6b",
    vmin: "#b3453a",
    zin: "#ff9f43",
    stub1: "rgba(57,208,255,0.9)",
    stub2: "rgba(124,255,178,0.95)",
    tooltipBg: "rgba(8,14,28,0.95)",
    tooltipBorder: "rgba(201,162,39,0.8)",
    tooltipText: "#e8eefc",
    arrow: "rgba(201,162,39,0.95)"
  };

  const themeLight = {
    bg: "#ffffff",
    gridR: "rgba(40,60,100,0.35)",
    gridR1: "rgba(40,60,100,0.9)",
    gridX: "rgba(120,90,20,0.4)",
    outer: "rgba(30,30,30,0.9)",
    axis: "rgba(30,30,30,0.6)",
    text: "#111827",
    textMuted: "#374151",
    textDim: "#6b7280",
    labelR: "#1f2937",
    labelX: "#7c5a10",
    labelG: "#0b5f9e",
    admG1: "rgba(11,95,158,0.8)",
    admG: "rgba(11,95,158,0.35)",
    admB: "rgba(110,60,180,0.35)",
    angle: "rgba(55,65,81,0.7)",
    angleText: "#111827",
    waveG: "rgba(20,120,60,0.85)",
    waveText: "#065f46",
    waveLoad: "rgba(160,80,10,0.7)",
    dirText: "#065f46",
    dirText2: "#9a3412",
    vswr: "rgba(180,30,90,0.85)",
    vswrText: "#9d174d",
    g1: "rgba(11,95,158,0.9)",
    zL: "#a16207",
    yL: "#0b5f9e",
    intA: "#1e40af",
    intB: "#6d28d9",
    vmax: "#15803d",
    vmin: "#b91c1c",
    zin: "#c2410c",
    stub1: "rgba(11,95,158,0.9)",
    stub2: "rgba(20,120,60,0.95)",
    tooltipBg: "rgba(255,255,255,0.98)",
    tooltipBorder: "rgba(30,30,30,0.6)",
    tooltipText: "#111827",
    arrow: "rgba(30,30,30,0.85)"
  };

  function C() { return printMode ? themeLight : themeDark; }

  function setupHiDPI() {
    const rect = canvas.getBoundingClientRect();
    cssW = Math.max(320, Math.round(rect.width || canvas.width));
    cssH = Math.round(cssW * (canvas.height / canvas.width));
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W = cssW;
    H = cssH;
    cx = W / 2;
    cy = H / 2;
    // Radio reducido para dejar margen a las etiquetas exteriores
    R = Math.min(W, H) * 0.34;
  }

  function gToPx(g) {
    return {
      x: cx + panX + (g.re * zoom) * R,
      y: cy + panY - (g.im * zoom) * R
    };
  }

  function zToPx(r, x) {
    return gToPx(zToGamma(r, x));
  }

  function pxToGamma(px, py) {
    return {
      re: ((px - cx - panX) / (zoom * R)),
      im: -((py - cy - panY) / (zoom * R))
    };
  }

  function fmtSigned(v, digits) {
    const s = (v >= 0) ? "+" : "−";
    const d = (digits === undefined) ? 2 : digits;
    return `${s} j${Math.abs(v).toFixed(d)}`;
  }

  const R_VALUES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 3, 4, 5];
  const X_VALUES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 3, 4];

  function drawR(r, col, lw) {
    const rad = (1 / (r + 1)) * R * zoom;
    const ccx = cx + panX + (r / (r + 1)) * R * zoom;
    ctx.beginPath();
    ctx.arc(ccx, cy + panY, rad, 0, Math.PI * 2);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  function drawX(x, col, lw) {
    if (Math.abs(x) < 1e-4) return;
    const Rarc = (1 / Math.abs(x)) * R * zoom;
    const ccx = cx + panX + R * zoom;
    const ccy = cy + panY - (1 / x) * R * zoom;
    ctx.beginPath();
    ctx.arc(ccx, ccy, Rarc, 0, Math.PI * 2);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  function drawImpedanceGrid() {
    const t = C();
    R_VALUES.forEach(r => {
      const isMain = (r === 1);
      drawR(r, isMain ? t.gridR1 : t.gridR, isMain ? 1.6 : 1);
    });

    X_VALUES.forEach(v => {
      drawX(v, t.gridX, 1);
      drawX(-v, t.gridX, 1);
    });

    ctx.beginPath();
    ctx.arc(cx + panX, cy + panY, R * zoom, 0, Math.PI * 2);
    ctx.strokeStyle = t.outer;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + panX - R * zoom, cy + panY);
    ctx.lineTo(cx + panX + R * zoom, cy + panY);
    ctx.strokeStyle = t.axis;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function drawAdmittanceGrid() {
    const t = C();
    R_VALUES.forEach(g => {
      const isMain = (g === 1);
      const rad = (1 / (g + 1)) * R * zoom;
      const ccx = cx + panX - (g / (g + 1)) * R * zoom;
      ctx.beginPath();
      ctx.arc(ccx, cy + panY, rad, 0, Math.PI * 2);
      ctx.strokeStyle = isMain ? t.admG1 : t.admG;
      ctx.lineWidth = isMain ? 1.5 : 1;
      ctx.stroke();
    });

    X_VALUES.forEach(v => {
      [v, -v].forEach(b => {
        const Rarc = (1 / Math.abs(b)) * R * zoom;
        const ccx = cx + panX - R * zoom;
        const ccy = cy + panY + (1 / b) * R * zoom;
        ctx.beginPath();
        ctx.arc(ccx, ccy, Rarc, 0, Math.PI * 2);
        ctx.strokeStyle = t.admB;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    });
  }

  /* ---------- Escalas exteriores: radios distintos ---------- */
  function drawOuterScales() {
    const t = C();
    const rAngle = R * zoom + 14;   // marcas de ángulo
    const rWave  = R * zoom + 56;   // marcas de λ (más afuera)

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Anillo de ángulo
    ctx.font = "bold 9px ui-monospace, monospace";
    for (let deg = -180; deg <= 180; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      const x1 = cx + panX + Math.cos(rad) * (R * zoom + 2);
      const y1 = cy + panY - Math.sin(rad) * (R * zoom + 2);
      const x2 = cx + panX + Math.cos(rad) * rAngle;
      const y2 = cy + panY - Math.sin(rad) * rAngle;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = t.angle;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (deg % 90 === 0) {
        // Etiqueta de ángulo pegada al anillo de ángulo
        const lx = cx + panX + Math.cos(rad) * (rAngle + 11);
        const ly = cy + panY - Math.sin(rad) * (rAngle + 11);
        ctx.fillStyle = t.angleText;
        ctx.fillText(`${deg}°`, lx, ly);
      }
    }

    // Anillo de longitudes de onda (0.5λ por vuelta), 0λ en 180°, horario
    ctx.font = "bold 9px ui-monospace, monospace";
    const N = 10;
    for (let i = 0; i < N; i++) {
      const frac = i * (0.5 / N);
      const theta = Math.PI + (frac / 0.5) * 2 * Math.PI;
      const px = cx + panX + Math.cos(theta) * rWave;
      const py = cy + panY + Math.sin(theta) * rWave;

      const tx1 = cx + panX + Math.cos(theta) * (rAngle + 2);
      const ty1 = cy + panY + Math.sin(theta) * (rAngle + 2);
      const tx2 = cx + panX + Math.cos(theta) * rWave;
      const ty2 = cy + panY + Math.sin(theta) * rWave;

      ctx.beginPath();
      ctx.moveTo(tx1, ty1);
      ctx.lineTo(tx2, ty2);
      ctx.strokeStyle = t.waveG;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Etiqueta de λ en su propio radio (más externo)
      const labelR = rWave + 12;
      const lx = cx + panX + Math.cos(theta) * labelR;
      const ly = cy + panY + Math.sin(theta) * labelR;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.fillStyle = t.waveText;
      ctx.fillText(`${frac.toFixed(2)}λ`, 0, 0);
      ctx.restore();
    }

    // Anillo hacia la carga (antihorario)
    for (let i = 0; i < N; i++) {
      const frac = i * (0.5 / N);
      const theta = Math.PI - (frac / 0.5) * 2 * Math.PI;
      const tx1 = cx + panX + Math.cos(theta) * (rAngle + 2);
      const ty1 = cy + panY + Math.sin(theta) * (rAngle + 2);
      const tx2 = cx + panX + Math.cos(theta) * (rAngle + 10);
      const ty2 = cy + panY + Math.sin(theta) * (rAngle + 10);
      ctx.beginPath();
      ctx.moveTo(tx1, ty1);
      ctx.lineTo(tx2, ty2);
      ctx.strokeStyle = t.waveLoad;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawInnerLabels() {
    const t = C();
    ctx.save();
    ctx.font = "10px ui-monospace, monospace";

    [0.2, 0.5, 1, 2, 5].forEach(r => {
      const g = zToGamma(r, 0);
      const p = gToPx(g);
      ctx.fillStyle = t.labelR;
      ctx.fillText(`r=${r}`, p.x - 10, p.y + 14);
    });

    [0.5, 1, 2, 4].forEach(x => {
      [-x, x].forEach(v => {
        const g = zToGamma(0, v);
        const p = gToPx(g);
        ctx.fillStyle = t.labelX;
        ctx.fillText(`x=${v}`, p.x + 4, p.y - 4);
      });
    });

    if (showAdmittance) {
      [0.5, 1, 2].forEach(gv => {
        const g = zToGamma(gv, 0);
        const p = gToPx({ re: -g.re, im: 0 });
        ctx.fillStyle = t.labelG;
        ctx.fillText(`g=${gv}`, p.x - 10, p.y - 6);
      });
    }

    ctx.restore();
  }

  /* ---------- Etiquetas fijas: g=1, VSWR, A/B, flecha ---------- */
  function drawFixedLabels() {
    const t = C();

    // Círculo g=1
    const g1rad = (1 / 2) * R * zoom;
    const g1cx = cx + panX - (1 / 2) * R * zoom;
    ctx.beginPath();
    ctx.arc(g1cx, cy + panY, g1rad, 0, Math.PI * 2);
    ctx.strokeStyle = t.g1;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = t.labelG;
    ctx.font = "10px ui-monospace, monospace";
    ctx.fillText("g=1", g1cx - 6, cy + panY - g1rad - 6);

    // Círculo de VSWR constante
    const gL = zToGamma(state.r, state.x);
    const gmag = gammaMag(gL);
    const vswr = (gmag >= 0.9999) ? Infinity : (1 + gmag) / (1 - gmag);
    const vswrRad = gmag * R * zoom;
    ctx.beginPath();
    ctx.arc(cx + panX, cy + panY, vswrRad, 0, Math.PI * 2);
    ctx.strokeStyle = t.vswr;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = t.vswrText;
    ctx.font = "bold 10px ui-monospace, monospace";
    const vswrLabel = `VSWR = ${vswr === Infinity ? "∞" : vswr.toFixed(2)}`;
    ctx.fillText(vswrLabel, cx + panX + 8, cy + panY - vswrRad - 8);

    // Puntos A y B
    if (intersectionA) {
      const pA = zToPx(intersectionA.r, intersectionA.x);
      ctx.beginPath();
      ctx.arc(pA.x, pA.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = t.intA;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px ui-monospace, monospace";
      ctx.fillText("A", pA.x + 7, pA.y - 6);
    }
    if (intersectionB) {
      const pB = zToPx(intersectionB.r, intersectionB.x);
      ctx.beginPath();
      ctx.arc(pB.x, pB.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = t.intB;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px ui-monospace, monospace";
      ctx.fillText("B", pB.x + 7, pB.y - 6);
    }
  }

  /* ---------- Flecha de sentido de giro sobre |Γ| de la carga ---------- */
  function drawRotationArrow() {
    const t = C();
    const gL = zToGamma(state.r, state.x);
    const gmag = gammaMag(gL);
    if (gmag < 1e-6) return;

    const rArc = gmag * R * zoom; // radio del círculo de |Γ| constante
    const cxA = cx + panX;
    const cyA = cy + panY;

    // Arco en la parte superior del círculo de |Γ|, de ángulo 120° a 60°
    // (en coordenadas matemáticas: 60° → 120°, recorrido antihorario en pantalla?
    // Para sentido horario, empezamos en 120° y vamos a 60° pasando por 90°).
    const aStart = 120 * Math.PI / 180;
    const aEnd   =  60 * Math.PI / 180;

    // Dibujar arco en sentido horario: de aStart a aEnd.
    // En canvas, ángulos crecen en sentido horario desde +X porque Y está invertido.
    // Usamos ángulo matemático θ y coordenadas (cx + r cos θ, cy - r sin θ).
    // Recorrido horario en pantalla = θ decreciente. De 120° a 60°: θ decrece.
    const steps = 24;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const th = aStart + (aEnd - aStart) * (i / steps);
      const px = cxA + Math.cos(th) * rArc;
      const py = cyA - Math.sin(th) * rArc;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = t.arrow;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Punta de flecha en aEnd, tangente al círculo (sentido horario)
    const thEnd = aEnd;
    const pxEnd = cxA + Math.cos(thEnd) * rArc;
    const pyEnd = cyA - Math.sin(thEnd) * rArc;

    // Vector tangente en sentido horario (θ decreciente): d/dθ (cosθ, -sinθ) * (-1)
    // = (sinθ, cosθ) con signo - → (-sinθ, -cosθ) * (-1) = (sinθ, cosθ)? 
    // Derivada de (cosθ, -sinθ) respecto a θ es (-sinθ, -cosθ).
    // Como θ decrece (horario), la dirección es (sinθ, cosθ).
    const tx = Math.sin(thEnd);
    const ty = Math.cos(thEnd);
    const ang = Math.atan2(ty, tx);

    const headLen = 10;
    const headAng = 0.5;
    ctx.beginPath();
    ctx.moveTo(pxEnd, pyEnd);
    ctx.lineTo(pxEnd - headLen * Math.cos(ang - headAng), pyEnd - headLen * Math.sin(ang - headAng));
    ctx.lineTo(pxEnd - headLen * Math.cos(ang + headAng), pyEnd - headLen * Math.sin(ang + headAng));
    ctx.closePath();
    ctx.fillStyle = t.arrow;
    ctx.fill();
  }

  function drawStubPath() {
    if (!stubPath || !showStub) return;
    const t = C();
    const { rPath, lPath } = stubPath;

    if (rPath && rPath.length > 1) {
      ctx.beginPath();
      rPath.forEach((p, i) => {
        const px = zToPx(p.r, p.x);
        if (i === 0) ctx.moveTo(px.x, px.y);
        else ctx.lineTo(px.x, px.y);
      });
      ctx.strokeStyle = t.stub1;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([]);
      ctx.stroke();
    }

    if (lPath && lPath.length > 1) {
      ctx.beginPath();
      lPath.forEach((p, i) => {
        const px = zToPx(p.r, p.x);
        if (i === 0) ctx.moveTo(px.x, px.y);
        else ctx.lineTo(px.x, px.y);
      });
      ctx.strokeStyle = t.stub2;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([]);
      ctx.stroke();
    }
  }

  function computeMarkers() {
    const gL = zToGamma(state.r, state.x);
    const gMag = gammaMag(gL);
    const yL = yFromZ(state.r, state.x);
    const phi = Math.atan2(gL.im, gL.re);

    function normHalf(v) {
      let r = v % 0.5;
      if (r < 0) r += 0.5;
      return r;
    }

    const dVmax = normHalf(phi / (4 * Math.PI));
    const dVmin = normHalf((phi + Math.PI) / (4 * Math.PI));

    let intersection = null;
    if (stubPath && stubPath.rPath && stubPath.rPath.length > 0) {
      intersection = stubPath.rPath[stubPath.rPath.length - 1];
    }

    markers = {
      zL: { r: state.r, x: state.x },
      yL: { g: yL.g, b: yL.b },
      intersection,
      dVmax,
      dVmin,
      gammaMag: gMag,
      phi
    };
  }

  function drawMarkers() {
    const t = C();

    const pZL = zToPx(state.r, state.x);
    ctx.beginPath();
    ctx.arc(pZL.x, pZL.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = t.zL;
    ctx.fill();
    ctx.strokeStyle = printMode ? "#111827" : "#0a1220";
    ctx.lineWidth = 2;
    ctx.stroke();

    const nearSame = zinMarker &&
      Math.abs(zinMarker.r - state.r) < 1e-3 &&
      Math.abs(zinMarker.x - state.x) < 1e-3;

    const labelText = `Z_L = ${state.r.toFixed(2)} ${fmtSigned(state.x, 2)}`;
    ctx.font = "12px ui-monospace, monospace";
    const textW = ctx.measureText(labelText).width;
    const placeLeft = (pZL.x + 12 + textW > W - 6);
    ctx.fillStyle = t.text;
    if (placeLeft) {
      ctx.textAlign = "right";
      ctx.fillText(labelText, pZL.x - 12, pZL.y - 10);
      ctx.textAlign = "left";
    } else {
      ctx.fillText(labelText, pZL.x + 12, pZL.y - 10);
    }

    const gZ = zToGamma(state.r, state.x);
    const pYL = gToPx({ re: -gZ.re, im: -gZ.im });
    ctx.beginPath();
    ctx.arc(pYL.x, pYL.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = t.yL;
    ctx.fill();
    ctx.strokeStyle = printMode ? "#111827" : "#0a1220";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const gMag = markers.gammaMag;
    if (gMag > 1e-6) {
      const pVmax = gToPx({ re: gMag, im: 0 });
      ctx.beginPath();
      ctx.arc(pVmax.x, pVmax.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = t.vmax;
      ctx.fill();

      const pVmin = gToPx({ re: -gMag, im: 0 });
      ctx.beginPath();
      ctx.arc(pVmin.x, pVmin.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = t.vmin;
      ctx.fill();
    }

    if (zinMarker && !nearSame) {
      const pZin = zToPx(zinMarker.r, zinMarker.x);
      ctx.beginPath();
      ctx.arc(pZin.x, pZin.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = t.zin;
      ctx.fill();
      ctx.strokeStyle = printMode ? "#111827" : "#0a1220";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const txt = `Z_in(d) = ${zinMarker.r.toFixed(2)} ${fmtSigned(zinMarker.x, 2)}`;
      ctx.font = "11px ui-monospace, monospace";
      const w = ctx.measureText(txt).width;
      const left = (pZin.x + 10 + w > W - 6);
      ctx.fillStyle = t.zin;
      if (left) {
        ctx.textAlign = "right";
        ctx.fillText(txt, pZin.x - 10, pZin.y + 16);
        ctx.textAlign = "left";
      } else {
        ctx.fillText(txt, pZin.x + 10, pZin.y + 16);
      }
    }
  }

  /* ---------- Tooltip ---------- */
  function drawTooltip() {
    if (!pointer.inside || dragging) return;
    const t = C();
    const g = pxToGamma(pointer.x, pointer.y);
    const gmag = Math.hypot(g.re, g.im);
    if (gmag >= 1) return;

    const z = gammaToZ(g.re, g.im);
    const vswr = (gmag >= 0.9999) ? Infinity : (1 + gmag) / (1 - gmag);
    const phaseDeg = Math.atan2(g.im, g.re) * 180 / Math.PI;

    const phi = Math.atan2(g.im, g.re);
    let d = (-phi) / (4 * Math.PI);
    d = ((d % 0.5) + 0.5) % 0.5;

    const lines = [
      `r = ${z.r.toFixed(3)}   x = ${z.x.toFixed(3)}`,
      `|Γ| = ${gmag.toFixed(3)}   ∠Γ = ${phaseDeg.toFixed(1)}°`,
      `VSWR = ${vswr === Infinity ? "∞" : vswr.toFixed(2)}   d = ${d.toFixed(3)} λ`
    ];

    ctx.font = "11px ui-monospace, monospace";
    const padX = 8, padY = 6, lh = 14;
    let maxW = 0;
    lines.forEach(l => maxW = Math.max(maxW, ctx.measureText(l).width));
    const bw = maxW + padX * 2;
    const bh = lines.length * lh + padY * 2;

    let bx = pointer.x + 14;
    let by = pointer.y + 14;
    if (bx + bw > W - 6) bx = pointer.x - bw - 14;
    if (by + bh > H - 6) by = pointer.y - bh - 14;
    if (bx < 6) bx = 6;
    if (by < 6) by = 6;

    ctx.fillStyle = t.tooltipBg;
    ctx.strokeStyle = t.tooltipBorder;
    ctx.lineWidth = 1;
    roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = t.tooltipText;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    lines.forEach((l, i) => {
      ctx.fillText(l, bx + padX, by + padY + i * lh);
    });
    ctx.textBaseline = "alphabetic";
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderLegend() {
    const legendId = opts.legendId;
    if (!legendId) return;
    const el = document.getElementById(legendId);
    if (!el) return;

    const items = [
      { color: themeDark.zL, label: `Z_L (${state.r.toFixed(2)} ${fmtSigned(state.x, 2)})` },
      { color: themeDark.yL, label: `y_L (${markers.yL ? markers.yL.g.toFixed(2) : "—"} ${markers.yL ? fmtSigned(markers.yL.b, 2) : "—"})` },
      { color: themeDark.intA, label: "Intersección A (sol. 1)" },
      { color: themeDark.intB, label: "Intersección B (sol. 2)" },
      { color: themeDark.vmax, label: `V_max (d=${markers.dVmax !== undefined ? markers.dVmax.toFixed(3) : "—"} λ)` },
      { color: themeDark.vmin, label: `V_min (d=${markers.dVmin !== undefined ? markers.dVmin.toFixed(3) : "—"} λ)` }
    ];

    if (zinMarker) {
      items.push({ color: themeDark.zin, label: `Z_in(d) (${zinMarker.r.toFixed(2)} ${fmtSigned(zinMarker.x, 2)})` });
    }

    el.innerHTML = items.map(it =>
      `<span class="lg-item"><i class="lg-dot" style="background:${it.color}"></i>${it.label}</span>`
    ).join("");
  }

  function draw() {
    if (!W) return;
    const t = C();

    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, W, H);

    drawOuterScales();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + panX, cy + panY, R * zoom, 0, Math.PI * 2);
    ctx.clip();

    drawImpedanceGrid();
    if (showAdmittance) drawAdmittanceGrid();
    drawStubPath();
    computeMarkers();
    drawMarkers();
    drawFixedLabels();
    drawRotationArrow();

    ctx.restore();

    drawInnerLabels();
    drawTooltip();
    renderLegend();
  }

  /* ---------- Interacción ---------- */
  function bindPointer() {
    canvas.addEventListener("pointerdown", ev => {
      const rect = canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;

      if (ev.button === 2 || ev.ctrlKey) {
        draggingPan = true;
        activePointerId = ev.pointerId;
        lastPan = { x: px, y: py };
        try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
        ev.preventDefault();
        return;
      }

      dragging = true;
      activePointerId = ev.pointerId;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      handleDrag(px, py);
    });

    canvas.addEventListener("pointermove", ev => {
      const rect = canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;

      pointer.x = px;
      pointer.y = py;
      pointer.inside = true;

      if (draggingPan && ev.pointerId === activePointerId) {
        panX += (px - lastPan.x);
        panY += (py - lastPan.y);
        lastPan = { x: px, y: py };
        draw();
        return;
      }

      if (dragging && ev.pointerId === activePointerId) {
        handleDrag(px, py);
        return;
      }

      draw();
    });

    canvas.addEventListener("pointerup", ev => {
      if (ev.pointerId === activePointerId) {
        dragging = false;
        draggingPan = false;
        activePointerId = null;
      }
      draw();
    });
    canvas.addEventListener("pointercancel", ev => {
      if (ev.pointerId === activePointerId) {
        dragging = false;
        draggingPan = false;
        activePointerId = null;
      }
      draw();
    });
    canvas.addEventListener("pointerleave", () => {
      pointer.inside = false;
      draw();
    });
    canvas.addEventListener("contextmenu", e => e.preventDefault());

    canvas.addEventListener("wheel", ev => {
      ev.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
      const newZoom = Math.max(0.6, Math.min(4, zoom * factor));

      const g = pxToGamma(px, py);
      zoom = newZoom;
      panX = px - cx - g.re * zoom * R;
      panY = py - cy + g.im * zoom * R;

      draw();
    }, { passive: false });

    canvas.addEventListener("touchstart", ev => {
      if (ev.touches.length === 2) {
        pinch.active = true;
        const dx = ev.touches[0].clientX - ev.touches[1].clientX;
        const dy = ev.touches[0].clientY - ev.touches[1].clientY;
        pinch.dist0 = Math.hypot(dx, dy);
        pinch.zoom0 = zoom;
        ev.preventDefault();
      }
    }, { passive: false });

    canvas.addEventListener("touchmove", ev => {
      if (pinch.active && ev.touches.length === 2) {
        const dx = ev.touches[0].clientX - ev.touches[1].clientX;
        const dy = ev.touches[0].clientY - ev.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const factor = dist / pinch.dist0;
        zoom = Math.max(0.6, Math.min(4, pinch.zoom0 * factor));
        draw();
        ev.preventDefault();
      }
    }, { passive: false });

    canvas.addEventListener("touchend", ev => {
      if (ev.touches.length < 2) pinch.active = false;
    }, { passive: false });
  }

  function handleDrag(px, py) {
    const g = pxToGamma(px, py);
    const gmag = Math.hypot(g.re, g.im);
    if (gmag >= 1) return;

    if (dragMode === "gamma") {
      const gL = zToGamma(state.r, state.x);
      const gMag = gammaMag(gL);
      const newPhi = Math.atan2(g.im, g.re);
      const newRe = gMag * Math.cos(newPhi);
      const newIm = gMag * Math.sin(newPhi);
      const z = gammaToZ(newRe, newIm);
      state.r = Math.max(0, Math.min(5, z.r));
      state.x = Math.max(-4, Math.min(4, z.x));
    } else {
      const z = gammaToZ(g.re, g.im);
      state.r = Math.max(0, Math.min(5, z.r));
      state.x = Math.max(-4, Math.min(4, z.x));
    }

    clearStubPathInternal();
    draw();
    if (onDrag) onDrag(state.r, state.x);
  }

  function clearStubPathInternal() {
    stubPath = null;
    showStub = false;
    zinMarker = null;
    intersectionA = null;
    intersectionB = null;
  }

  function setState(r, x) {
    state.r = r;
    state.x = x;
    draw();
  }

  function setStubPath(path) {
    stubPath = path;
    showStub = !!path;

    if (path && path.intersections && path.intersections.length >= 1) {
      intersectionA = path.intersections[0];
      intersectionB = path.intersections[1] || null;
    } else {
      intersectionA = null;
      intersectionB = null;
    }

    draw();
  }

  function clearStubPath() {
    clearStubPathInternal();
    draw();
  }

  function setAdmittance(on) {
    showAdmittance = !!on;
    draw();
  }

  function toggleAdmittance() {
    showAdmittance = !showAdmittance;
    draw();
    return showAdmittance;
  }

  function setZinMarker(z) {
    zinMarker = z;
    draw();
  }

  function setDragMode(mode) {
    dragMode = (mode === "gamma") ? "gamma" : "free";
  }

  function toggleDragMode() {
    dragMode = (dragMode === "free") ? "gamma" : "free";
    return dragMode;
  }

  function setPrintMode(on) {
    printMode = !!on;
    draw();
  }

  function togglePrintMode() {
    printMode = !printMode;
    draw();
    return printMode;
  }

  function resetView() {
    zoom = 1;
    panX = 0;
    panY = 0;
    draw();
  }

  function resize() {
    setupHiDPI();
    draw();
  }

  function onTabShown() {
    resize();
  }

  function init() {
    setupHiDPI();
    bindPointer();
    draw();

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => resize());
      ro.observe(canvas);
    } else {
      window.addEventListener("resize", resize);
    }
  }

  init();

  return {
    setState,
    setStubPath,
    clearStubPath,
    setAdmittance,
    toggleAdmittance,
    setZinMarker,
    setDragMode,
    toggleDragMode,
    setPrintMode,
    togglePrintMode,
    resetView,
    resize,
    onTabShown,
    draw,
    getCanvas: () => canvas,
    setIntersections: (a, b) => { intersectionA = a; intersectionB = b; draw(); }
  };
}

const SmithChart = {
  createInstance: createSmithChartInstance
};