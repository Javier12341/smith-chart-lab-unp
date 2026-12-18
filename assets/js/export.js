/* =========================================================
   Smith Chart Lab — UNP EE3405
   export.js · Exporta PNG con carta en modo impresión + logo UNP
   - Precarga de logo robusta (ruta absoluta, onload, timeout)
   - Dibuja el logo en la esquina superior derecha y en el pie
   ========================================================= */

(function () {
  "use strict";

  // Ruta absoluta al logo, independiente de dónde se abra index.html
  const LOGO_URL = (function () {
    try {
      // Si el script se carga desde assets/js/export.js, subimos dos niveles
      const scripts = document.getElementsByTagName("script");
      for (let i = scripts.length - 1; i >= 0; i--) {
        const s = scripts[i].src || "";
        if (s.indexOf("export.js") !== -1) {
          return new URL("../../assets/img/logo-unp.png", s).href;
        }
      }
      // Fallback: relativo a la página
      return new URL("assets/img/logo-unp.png", window.location.href).href;
    } catch (e) {
      return "assets/img/logo-unp.png";
    }
  })();

  // Precarga del logo (una sola vez)
  window.__logoImg = new Image();
  window.__logoImg.crossOrigin = "anonymous";
  window.__logoImg.src = LOGO_URL;

  window.__logoReady = new Promise(function (resolve) {
    if (window.__logoImg.complete && window.__logoImg.naturalWidth > 0) {
      resolve(window.__logoImg);
      return;
    }
    const done = function (ok) {
      resolve(ok ? window.__logoImg : null);
    };
    window.__logoImg.onload = function () { done(true); };
    window.__logoImg.onerror = function () { done(false); };
    // Timeout de seguridad para no bloquear el export
    setTimeout(function () { done(window.__logoImg.complete); }, 1500);
  });

  window.ExportPNG = function (els, current) {
    const src = document.getElementById("smith");
    if (!src) return;

    // Esperar a que el logo esté listo (o falle)
    window.__logoReady.then(function (logo) {
      generarPNG(src, current, els, logo);
    });
  };

  function generarPNG(src, current, els, logo) {
    const marginX = 24;
    const footerH = 132;

    const out = document.createElement("canvas");
    out.width = src.width;
    out.height = src.height + footerH;
    const ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Fondo blanco
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);

    // Carta en modo impresión
    const chart = window.mainChart;
    const prevPrint = chart && chart.setPrintMode ? chart.togglePrintMode ? null : null : null;

    if (chart && chart.setPrintMode) chart.setPrintMode(true);
    ctx.drawImage(src, 0, 0);
    if (chart && chart.setPrintMode) chart.setPrintMode(false);

    // Logo en la esquina superior derecha de la carta
    if (logo && logo.naturalWidth > 0) {
      const size = 64;
      ctx.drawImage(logo, out.width - size - 18, 18, size, size);
    }

    // Separador
    ctx.strokeStyle = "#1f2937";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(marginX, src.height + 2);
    ctx.lineTo(out.width - marginX, src.height + 2);
    ctx.stroke();

    // Bloque de pie
    const y0 = src.height + 34;
    let textX = marginX;

    // Logo en el pie (esquina inferior izquierda del bloque)
    if (logo && logo.naturalWidth > 0) {
      const logoSize = 52;
      ctx.drawImage(logo, marginX, y0 - 22, logoSize, logoSize);
      textX = marginX + logoSize + 14;
    } else {
      // Si no hay logo, dibuja un marcador mínimo con iniciales para no romper el layout
      ctx.fillStyle = "#111827";
      ctx.font = "600 20px Segoe UI, sans-serif";
      ctx.fillText("UNP", marginX, y0 + 6);
      textX = marginX + 54;
    }

    // Texto institucional
    ctx.fillStyle = "#111827";
    ctx.font = "600 18px Segoe UI, sans-serif";
    ctx.fillText(
      "Universidad Nacional de Piura · EE3405 Teoría de Campos Electromagnéticos",
      textX,
      y0
    );

    const lambda = lambdaLine(current.f, current.er);
    const zLr = (current.r * current.z0).toFixed(1);
    const zLi = Math.abs(current.x * current.z0).toFixed(1);
    const sign = current.x >= 0 ? "+" : "−";

    ctx.fillStyle = "#111827";
    ctx.font = "14px ui-monospace, monospace";
    const line2 =
      `Z_L = ${zLr} ${sign} j${zLi} Ω   ·   Z₀ = ${current.z0.toFixed(1)} Ω   ·   ` +
      `f = ${(current.f / 1e9).toFixed(2)} GHz   ·   εᵣ = ${current.er.toFixed(2)}   ·   ` +
      `λ = ${lambda.toFixed(4)} m`;
    ctx.fillText(line2, textX, y0 + 26);

    const dText = (els.outDopt && els.outDopt.textContent !== "—") ? els.outDopt.textContent : "—";
    const lText = (els.outLopt && els.outLopt.textContent !== "—") ? els.outLopt.textContent : "—";
    const vswrFinal = (els.outVswrFinal && els.outVswrFinal.textContent !== "—") ? els.outVswrFinal.textContent : "—";

    const line3 =
      `Stub (${current.stub === "short" ? "corto" : "abierto"}): d = ${dText}   ·   l = ${lText}   ·   VSWR final = ${vswrFinal}`;
    ctx.fillStyle = "#374151";
    ctx.fillText(line3, textX, y0 + 52);

    ctx.fillStyle = "#6b7280";
    ctx.font = "12px ui-monospace, monospace";
    ctx.fillText(`d actual en la línea = ${current.d.toFixed(3)} λ`, textX, y0 + 74);

    const a = document.createElement("a");
    a.download = "carta_de_smith_unp.png";
    a.href = out.toDataURL("image/png");
    a.click();
  }
})();
