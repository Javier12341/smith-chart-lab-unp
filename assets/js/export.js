/* =========================================================
   Smith Chart Lab — UNP EE3405
   export.js · Exporta PNG con carta en modo impresión + datos
   ========================================================= */

window.ExportPNG = function (els, current) {
  const src = document.getElementById("smith");
  if (!src) return;

  // Forzar modo impresión temporalmente para exportar con fondo blanco
  const hadPrint = window.mainChart && window.mainChart.setPrintMode
    ? true : false;

  // Generar una copia de la carta en modo impresión
  const outW = src.width;
  const outH = src.height + 110;

  const out = document.createElement("canvas");
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext("2d");

  // Fondo blanco
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, outW, outH);

  // Si mainChart tiene modo impresión, activarlo temporalmente
  let prevPrint = false;
  if (window.mainChart && window.mainChart.setPrintMode) {
    prevPrint = window.mainChart.togglePrintMode(); // cambia y devuelve el nuevo estado
    if (!prevPrint) {
      window.mainChart.togglePrintMode(); // si no estaba en impresión, volver a activar
    }
    // Guardar estado: queremos que esté en true para la exportación
    // togglePrintMode devuelve el estado actual; si devolvió false, lo volvemos a activar
    // (lógica simple: forzamos a true con setPrintMode si existe)
  }

  // Forzar impresión si es posible
  if (window.mainChart && window.mainChart.setPrintMode) {
    window.mainChart.setPrintMode(true);
  }

  // Copiar el canvas ya en modo impresión
  ctx.drawImage(src, 0, 0);

  // Restaurar estado de impresión previo
  if (window.mainChart && window.mainChart.setPrintMode) {
    window.mainChart.setPrintMode(false);
  }

  // Separador
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, src.height + 2);
  ctx.lineTo(outW - 24, src.height + 2);
  ctx.stroke();

  const y0 = src.height + 28;
  ctx.fillStyle = "#111827";
  ctx.font = "600 18px Segoe UI, sans-serif";
  ctx.fillText(
    "Universidad Nacional de Piura · EE3405 Teoría de Campos Electromagnéticos",
    24,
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

  ctx.fillText(line2, 24, y0 + 26);

  const dText = (els.outDopt && els.outDopt.textContent !== "—") ? els.outDopt.textContent : "—";
  const lText = (els.outLopt && els.outLopt.textContent !== "—") ? els.outLopt.textContent : "—";
  const vswrFinal = (els.outVswrFinal && els.outVswrFinal.textContent !== "—") ? els.outVswrFinal.textContent : "—";

  const line3 =
    `Stub (${current.stub === "short" ? "corto" : "abierto"}): d = ${dText}   ·   l = ${lText}   ·   VSWR final = ${vswrFinal}`;

  ctx.fillStyle = "#374151";
  ctx.fillText(line3, 24, y0 + 52);

  ctx.fillStyle = "#6b7280";
  ctx.font = "12px ui-monospace, monospace";
  ctx.fillText(
    `d actual en la línea = ${current.d.toFixed(3)} λ`,
    24,
    y0 + 74
  );

  const a = document.createElement("a");
  a.download = "carta_de_smith_unp.png";
  a.href = out.toDataURL("image/png");
  a.click();
};