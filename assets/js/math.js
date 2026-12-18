/* =========================================================
   Smith Chart Lab — UNP EE3405
   math.js · Motor de física y solver analítico de stub paralelo
   ========================================================= */

const C0 = 299792458; // m/s

function zToGamma(r, x) {
  const a = r - 1, b = x;
  const c = r + 1, d = x;
  const den = c * c + d * d;
  return { re: (a * c + b * d) / den, im: (b * c - a * d) / den };
}

function gammaToZ(gRe, gIm) {
  const a = 1 + gRe, b = gIm;
  const c = 1 - gRe, d = -gIm;
  const den = c * c + d * d;
  return { r: (a * c + b * d) / den, x: (b * c - a * d) / den };
}

function gammaMag(g) { return Math.hypot(g.re, g.im); }
function gammaPhaseDeg(g) { return Math.atan2(g.im, g.re) * 180 / Math.PI; }
function vswrFromGammaMag(m) { return m >= 0.9999 ? Infinity : (1 + m) / (1 - m); }
function returnLossDb(m) { return m <= 1e-9 ? Infinity : -20 * Math.log10(m); }
function lambdaLine(fHz, er) { return C0 / (fHz * Math.sqrt(er)); }

function zinAtDistance(r, x, dLambda) {
  const beta = 2 * Math.PI;
  const t = Math.tan(beta * dLambda);
  const zr = r, zi = x;
  const numRe = zr, numIm = zi + t;
  const denRe = 1 - zi * t, denIm = zr * t;
  const den = denRe * denRe + denIm * denIm;
  return {
    r: (numRe * denRe + numIm * denIm) / den,
    x: (numIm * denRe - numRe * denIm) / den
  };
}

function yFromZ(r, x) {
  const den = r * r + x * x;
  if (den === 0) return { g: Infinity, b: Infinity };
  return { g: r / den, b: -x / den };
}

function solveSingleStubAnalytic(r, x) {
  if (r < 0 || !isFinite(r) || !isFinite(x)) {
    return { ok: false, reason: "Carga inválida (r < 0 o no finita)." };
  }

  const yL = yFromZ(r, x);
  const gLgamma = zToGamma(r, x);
  const gmag = gammaMag(gLgamma);

  if (gmag < 1e-9) {
    return {
      ok: true,
      alreadyMatched: true,
      solutions: [
        { d: 0, lShort: 0.25, lOpen: 0, gAtR1: 1, bAtR1: 0, rPath: [], lPath: [] }
      ]
    };
  }

  if (r === 0) {
    return {
      ok: false,
      reactiveOnly: true,
      reason: "Una carga reactiva pura (r = 0) no puede adaptarse con un stub en paralelo."
    };
  }

  const phi = Math.atan2(gLgamma.im, gLgamma.re);
  const acosVal = Math.acos(-gmag);

  function normalizeD(d) {
    let res = d % 0.5;
    if (res < 0) res += 0.5;
    return res;
  }

  const dCandidates = [
    normalizeD((phi + acosVal) / (4 * Math.PI)),
    normalizeD((phi - acosVal) / (4 * Math.PI))
  ];

  const uniqueD = [];
  for (const d of dCandidates) {
    if (!uniqueD.some(u => Math.abs(u - d) < 1e-6)) uniqueD.push(d);
  }

  const solutions = [];

  for (const d of uniqueD) {
    const zin = zinAtDistance(r, x, d);
    const yin = yFromZ(zin.r, zin.x);
    const bAtR1 = yin.b;

    let lShort;
    if (Math.abs(bAtR1) < 1e-12) {
      lShort = 0.25;
    } else {
      let betaL = Math.atan(1 / bAtR1);
      if (betaL < 0) betaL += Math.PI;
      lShort = betaL / (2 * Math.PI);
    }

    let lOpen;
    if (Math.abs(bAtR1) < 1e-12) {
      lOpen = 0;
    } else {
      let betaL = Math.atan(-bAtR1);
      if (betaL < 0) betaL += Math.PI;
      lOpen = betaL / (2 * Math.PI);
    }

    const rPath = [];
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const dd = (i / steps) * d;
      const phase = -2 * 2 * Math.PI * dd;
      const re = gLgamma.re * Math.cos(phase) - gLgamma.im * Math.sin(phase);
      const im = gLgamma.re * Math.sin(phase) + gLgamma.im * Math.cos(phase);
      const z = gammaToZ(re, im);
      rPath.push({ r: z.r, x: z.x });
    }

    const lPath = [];
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const yk = { g: 1, b: bAtR1 * (1 - k) };
      const den = yk.g * yk.g + yk.b * yk.b;
      if (den === 0) continue;
      const zr = yk.g / den;
      const zi = -yk.b / den;
      lPath.push({ r: zr, x: zi });
    }

    solutions.push({
      d,
      lShort,
      lOpen,
      gAtR1: yin.g,
      bAtR1,
      rPath,
      lPath
    });
  }

  solutions.sort((a, b) => a.d - b.d);
  return { ok: true, solutions };
}

function verifyStudentSolution(r, x, dLambda, lLambda, stubType) {
  if (dLambda < 0 || dLambda > 0.5 || lLambda < 0 || lLambda > 0.5) {
    return { ok: false, message: "d y l deben estar entre 0 y 0.5 λ.", error: Infinity };
  }

  const zin = zinAtDistance(r, x, dLambda);
  const yin = yFromZ(zin.r, zin.x);

  let bStub;
  const betaL = 2 * Math.PI * lLambda;
  if (stubType === "short") {
    const cot = Math.cos(betaL) / Math.sin(betaL);
    bStub = -cot;
  } else {
    bStub = Math.tan(betaL);
  }

  const bTotal = yin.b + bStub;
  const gTotal = yin.g;
  const errG = Math.abs(gTotal - 1);
  const errB = Math.abs(bTotal);

  const ok = (errG < 0.02 && errB < 0.02);
  const message = ok
    ? "¡Solución correcta! La carga queda adaptada (Γ ≈ 0)."
    : `Aún no: Re(y_in) = ${gTotal.toFixed(3)} (debe ser 1), b_total = ${bTotal.toFixed(3)} (debe ser 0).`;

  return { ok, yinAtD: yin, bAtD: yin.b, bStub, bTotal, gTotal, errG, errB, message };
}