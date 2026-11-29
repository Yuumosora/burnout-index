/* stats.js — все статистические расчёты без внешних библиотек.
   Работает и в браузере (window.Stats), и в Node.js (require). */
(function (root) {
  'use strict';
  const S = {};

  /* ---------- специальные функции ---------- */
  function lgamma(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
      -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) { y += 1; ser += c[j] / y; }
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }

  // регуляризованная неполная бета-функция I_x(a,b)
  function betacf(a, b, x) {
    const FPMIN = 1e-300, EPS = 3e-14;
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c; h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function betai(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
    return 1 - bt * betacf(b, a, 1 - x) / b;
  }

  // регуляризованная нижняя неполная гамма-функция P(a,x)
  function gammp(a, x) {
    if (x <= 0) return 0;
    if (x < a + 1) {
      let ap = a, sum = 1 / a, del = sum;
      for (let n = 0; n < 500; n++) {
        ap++; del *= x / ap; sum += del;
        if (Math.abs(del) < Math.abs(sum) * 1e-14) break;
      }
      return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
    }
    let b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d;
      const del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-14) break;
    }
    return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
  }

  /* ---------- распределения ---------- */
  function erf(x) { return (x < 0 ? -1 : 1) * gammp(0.5, x * x); }
  S.normCdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
  S.normPdf = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  S.tCdf = (t, df) => {
    const p = 0.5 * betai(df / 2, 0.5, df / (df + t * t));
    return t > 0 ? 1 - p : p;
  };
  S.chi2Cdf = (x, k) => gammp(k / 2, x / 2);
  S.fCdf = (f, d1, d2) => f <= 0 ? 0 : betai(d1 / 2, d2 / 2, d1 * f / (d1 * f + d2));

  function bisect(cdf, p, lo, hi) {
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (cdf(mid) < p) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  S.normQ = p => bisect(S.normCdf, p, -10, 10);
  S.tQ = (p, df) => bisect(x => S.tCdf(x, df), p, -2000, 2000);
  S.chi2Q = (p, k) => bisect(x => S.chi2Cdf(x, k), p, 0, 5000);

  const pTwoT = (t, df) => 2 * (1 - S.tCdf(Math.abs(t), df));
  const pTwoZ = z => 2 * (1 - S.normCdf(Math.abs(z)));

  /* ---------- описательная статистика ---------- */
  S.mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  S.variance = a => { const m = S.mean(a); return a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1); };
  S.sd = a => Math.sqrt(S.variance(a));
  S.median = a => {
    const b = a.slice().sort((x, y) => x - y), n = b.length;
    return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2;
  };

  // доверительный интервал для среднего (t-распределение)
  S.meanCI = (a, conf = 0.95) => {
    const n = a.length, mean = S.mean(a), sd = S.sd(a), se = sd / Math.sqrt(n);
    const tcrit = S.tQ(1 - (1 - conf) / 2, n - 1);
    return { n, mean, sd, se, tcrit, lo: mean - tcrit * se, hi: mean + tcrit * se };
  };

  // одновыборочный t-тест  H0: mu = mu0
  S.oneSampleT = (a, mu0) => {
    const n = a.length, se = S.sd(a) / Math.sqrt(n), df = n - 1;
    const t = (S.mean(a) - mu0) / se;
    return { t, df, p: pTwoT(t, df) };
  };

  /* ---------- корреляция и регрессия ---------- */
  S.corr = (x, y, conf = 0.95) => {
    const n = x.length, mx = S.mean(x), my = S.mean(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) {
      sxy += (x[i] - mx) * (y[i] - my);
      sxx += (x[i] - mx) ** 2;
      syy += (y[i] - my) ** 2;
    }
    if (sxx === 0 || syy === 0) return null;
    const r = sxy / Math.sqrt(sxx * syy);
    const df = n - 2;
    const t = Math.abs(r) === 1 ? Infinity : r * Math.sqrt(df / (1 - r * r));
    const p = Math.abs(r) === 1 ? 0 : pTwoT(t, df);
    let lo = null, hi = null;
    if (n > 3 && Math.abs(r) < 1) {
      const z = Math.atanh(r), se = 1 / Math.sqrt(n - 3), zc = S.normQ(1 - (1 - conf) / 2);
      lo = Math.tanh(z - zc * se); hi = Math.tanh(z + zc * se);
    }
    return { n, r, r2: r * r, t, df, p, lo, hi };
  };

  S.linreg = (x, y) => {
    const n = x.length, mx = S.mean(x), my = S.mean(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) {
      sxy += (x[i] - mx) * (y[i] - my);
      sxx += (x[i] - mx) ** 2;
      syy += (y[i] - my) ** 2;
    }
    if (sxx === 0) return null;
    const b1 = sxy / sxx, b0 = my - b1 * mx;
    let sse = 0;
    for (let i = 0; i < n; i++) sse += (y[i] - (b0 + b1 * x[i])) ** 2;
    const df = n - 2, se1 = Math.sqrt(sse / df / sxx);
    const t = b1 / se1;
    return { n, b0, b1, r2: syy === 0 ? 0 : 1 - sse / syy, se1, t, df, p: pTwoT(t, df), sigma: Math.sqrt(sse / df) };
  };

  function matInv(A) {
    const n = A.length;
    const M = A.map((row, i) => row.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < 1e-12) return null;
      [M[c], M[piv]] = [M[piv], M[c]];
      const d = M[c][c];
      for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = M[r][c];
        if (f !== 0) for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j];
      }
    }
    return M.map(row => row.slice(n));
  }

  // множественная линейная регрессия (МНК через нормальные уравнения)
  S.multireg = (X, y) => {
    const n = y.length, k = X[0].length, p = k + 1;
    if (n <= p) return null;
    const D = X.map(r => [1].concat(r));
    const XtX = Array.from({ length: p }, () => new Array(p).fill(0));
    const Xty = new Array(p).fill(0);
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < p; a++) {
        Xty[a] += D[i][a] * y[i];
        for (let b = 0; b < p; b++) XtX[a][b] += D[i][a] * D[i][b];
      }
    }
    const inv = matInv(XtX);
    if (!inv) return null;
    const beta = inv.map(row => row.reduce((s, v, j) => s + v * Xty[j], 0));
    const my = S.mean(y);
    let sse = 0, sst = 0;
    for (let i = 0; i < n; i++) {
      const fit = D[i].reduce((s, v, j) => s + v * beta[j], 0);
      sse += (y[i] - fit) ** 2;
      sst += (y[i] - my) ** 2;
    }
    const df = n - p, s2 = sse / df;
    const r2 = sst === 0 ? 0 : 1 - sse / sst;
    const coefs = beta.map((b, j) => {
      const se = Math.sqrt(s2 * inv[j][j]), t = b / se;
      return { b, se, t, p: pTwoT(t, df) };
    });
    const F = ((sst - sse) / k) / s2;
    const tcrit = S.tQ(0.975, df);
    return {
      n, k, df, beta, coefs, r2, adjR2: 1 - (1 - r2) * (n - 1) / df, sigma: Math.sqrt(s2),
      F, pF: 1 - S.fCdf(F, k, df),
      predict(xv) {
        const v = [1].concat(xv);
        const yhat = v.reduce((s, a, j) => s + a * beta[j], 0);
        let q = 0;
        for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) q += v[a] * inv[a][b] * v[b];
        const sePred = Math.sqrt(s2 * (1 + q));
        return { yhat, lo: yhat - tcrit * sePred, hi: yhat + tcrit * sePred };
      }
    };
  };

  /* ---------- сравнение групп ---------- */
  // t-тест Уэлча для двух независимых средних
  S.welch = (a, b, conf = 0.95) => {
    const n1 = a.length, n2 = b.length, m1 = S.mean(a), m2 = S.mean(b);
    const v1 = S.variance(a) / n1, v2 = S.variance(b) / n2;
    const se = Math.sqrt(v1 + v2), t = (m1 - m2) / se;
    const df = (v1 + v2) ** 2 / (v1 * v1 / (n1 - 1) + v2 * v2 / (n2 - 1));
    const tc = S.tQ(1 - (1 - conf) / 2, df);
    return { n1, n2, m1, m2, diff: m1 - m2, se, t, df, p: pTwoT(t, df), lo: m1 - m2 - tc * se, hi: m1 - m2 + tc * se };
  };

  // F-тест равенства двух дисперсий (двусторонний)
  S.fTest = (a, b) => {
    const v1 = S.variance(a), v2 = S.variance(b), d1 = a.length - 1, d2 = b.length - 1;
    const F = v1 / v2, c = S.fCdf(F, d1, d2);
    return { v1, v2, F, d1, d2, p: Math.min(1, 2 * Math.min(c, 1 - c)) };
  };

  // z-тест для двух долей
  S.prop2 = (x1, n1, x2, n2, conf = 0.95) => {
    const p1 = x1 / n1, p2 = x2 / n2, pp = (x1 + x2) / (n1 + n2);
    const sePool = Math.sqrt(pp * (1 - pp) * (1 / n1 + 1 / n2));
    const z = sePool === 0 ? 0 : (p1 - p2) / sePool;
    const se = Math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2), zc = S.normQ(1 - (1 - conf) / 2);
    return { p1, p2, pooled: pp, z, p: sePool === 0 ? 1 : pTwoZ(z), diff: p1 - p2, lo: p1 - p2 - zc * se, hi: p1 - p2 + zc * se };
  };

  // хи-квадрат критерий независимости для таблицы сопряжённости
  S.chiSqIndep = table => {
    const R = table.length, C = table[0].length;
    const rt = table.map(r => r.reduce((s, v) => s + v, 0));
    const ct = table[0].map((_, j) => table.reduce((s, r) => s + r[j], 0));
    const N = rt.reduce((s, v) => s + v, 0);
    let chi2 = 0, minE = Infinity;
    const expected = table.map((r, i) => r.map((o, j) => {
      const e = rt[i] * ct[j] / N;
      minE = Math.min(minE, e);
      chi2 += (o - e) ** 2 / e;
      return e;
    }));
    const df = (R - 1) * (C - 1);
    return { chi2, df, p: df > 0 ? 1 - S.chi2Cdf(chi2, df) : 1, expected, minE, N };
  };

  S.histogram = (vals, lo, hi, bins) => {
    const w = (hi - lo) / bins, counts = new Array(bins).fill(0);
    vals.forEach(v => { counts[Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / w)))]++; });
    return { counts, width: w };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  else root.Stats = S;
})(typeof window !== 'undefined' ? window : globalThis);
