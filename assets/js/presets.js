const PRESETS = [
  { name: "Antena dipolo (73 + j42 Ω)", r: 73 / 50, x: 42 / 50 },
  { name: "WiFi 2.4 GHz (carga capacitiva)", r: 0.6, x: -1.2 },
  { name: "Carga inductiva (50 + j80 Ω)", r: 1.0, x: 1.6 },
  { name: "Carga capacitiva (30 − j60 Ω)", r: 0.6, x: -1.2 },
  { name: "Adaptada perfecta (50 + j0 Ω)", r: 1.0, x: 0.0 },
  { name: "Línea de 75 Ω con carga 50 Ω", r: 50 / 75, x: 0.0 }
];