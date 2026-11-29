/* model.js — разбор CSV из Google Таблицы, расчёт индекса выгорания и весь анализ.
   Работает и в браузере (window.Model), и в Node.js. */
(function (root) {
  'use strict';
  const Stats = root.Stats || require('./stats.js');
  const M = {};

  /* Столбцы CSV: 0 = Timestamp, 1..7 = факторы, 8..13 = шесть вопросов о выгорании.
     codes — номер выбранного варианта (1,2,3...), vals — числовое значение для расчётов. */
  M.PREDICTORS = [
    { key: 'sleep',    col: 1, vals: [4.5, 5.5, 6.5, 7.5, 8.5], labels: ['<5', '5–6', '6–7', '7–8', '>8'] },
    { key: 'study',    col: 2, vals: [1, 3, 5, 7, 9],           labels: ['<2', '2–4', '4–6', '6–8', '>8'] },
    { key: 'screen',   col: 3, vals: [1, 3, 5, 7, 9],           labels: ['<2', '2–4', '4–6', '6–8', '>8'] },
    { key: 'activity', col: 4, vals: [0, 1.5, 3.5, 6],          labels: ['0', '1–2', '3–4', '5–7'] },
    { key: 'caffeine', col: 5, vals: [0, 1, 2, 3.5],            labels: ['0', '1', '2', '3+'] },
    { key: 'work',     col: 6, vals: [0, 5.5, 15.5, 25],        labels: ['0', '1–10', '11–20', '>20'] },
    { key: 'support',  col: 7, vals: [1, 2, 3, 4, 5],           labels: ['1', '2', '3', '4', '5'] }
  ];
  M.BURNOUT_COLS = [8, 9, 10, 11, 12, 13];
  M.MIN_N_REGRESSION = M.PREDICTORS.length + 10; // минимум наблюдений для множественной регрессии

  // индекс 0–100: сумма шести ответов (6..30) -> шкала 0..100
  M.burnoutIndex = sum => (sum - 6) / 24 * 100;
  M.level = idx => (idx < 33 ? 'low' : idx < 66 ? 'mid' : 'high');

  /* ---------- CSV ---------- */
  M.parseCSV = text => {
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.some(c => c !== '')) rows.push(row);
        row = [];
      } else cell += ch;
    }
    row.push(cell);
    if (row.some(c => c !== '')) rows.push(row);
    return rows;
  };

  const leadInt = s => { const m = /^\s*(\d+)/.exec(s == null ? '' : String(s)); return m ? parseInt(m[1], 10) : NaN; };

  // превращает CSV в массив валидных респондентов; некорректные строки пропускает
  M.parseResponses = text => {
    const table = M.parseCSV(text);
    const out = [], bad = []; let skipped = 0;
    for (let r = 1; r < table.length; r++) { // строка 0 — заголовки
      const line = table[r];
      const codes = {}, x = {};
      let ok = true;
      for (const p of M.PREDICTORS) {
        const c = leadInt(line[p.col]);
        if (!(c >= 1 && c <= p.vals.length)) { ok = false; break; }
        codes[p.key] = c; x[p.key] = p.vals[c - 1];
      }
      let sum = 0;
      if (ok) for (const col of M.BURNOUT_COLS) {
        const v = leadInt(line[col]);
        if (!(v >= 1 && v <= 5)) { ok = false; break; }
        sum += v;
      }
      if (!ok) { skipped++; bad.push(r + 1); continue; }
      const index = M.burnoutIndex(sum);
      out.push({ codes, x, index, level: M.level(index) });
    }
    return { rows: out, skipped, bad };
  };

  /* ---------- анализ ---------- */
  M.analyze = rows => {
    const n = rows.length;
    const res = { n };
    if (n < 3) return res;
    const idx = rows.map(r => r.index);

    res.overview = Object.assign(Stats.meanCI(idx), {
      median: Stats.median(idx),
      test50: Stats.oneSampleT(idx, 50),
      levels: { low: 0, mid: 0, high: 0 }
    });
    rows.forEach(r => res.overview.levels[r.level]++);

    // корреляции и простые регрессии
    res.corr = {}; res.simple = {};
    for (const p of M.PREDICTORS) {
      const xs = rows.map(r => r.x[p.key]);
      res.corr[p.key] = Stats.corr(xs, idx);
      res.simple[p.key] = Stats.linreg(xs, idx);
    }

    // множественная регрессия
    if (n >= M.MIN_N_REGRESSION) {
      const X = rows.map(r => M.PREDICTORS.map(p => r.x[p.key]));
      res.multi = Stats.multireg(X, idx);
    }
    res.xMeans = {};
    M.PREDICTORS.forEach(p => { res.xMeans[p.key] = Stats.mean(rows.map(r => r.x[p.key])); });

    // группы: работающие vs неработающие
    const works = rows.filter(r => r.codes.work >= 2).map(r => r.index);
    const noWork = rows.filter(r => r.codes.work === 1).map(r => r.index);
    if (works.length >= 3 && noWork.length >= 3) {
      res.groups = { welch: Stats.welch(works, noWork), f: Stats.fTest(works, noWork) };
    }

    // доли: высокий уровень выгорания при сне <=6 ч и >6 ч
    const short = rows.filter(r => r.codes.sleep <= 2), long = rows.filter(r => r.codes.sleep >= 3);
    if (short.length >= 2 && long.length >= 2) {
      const hs = short.filter(r => r.level === 'high').length, hl = long.filter(r => r.level === 'high').length;
      res.prop = Object.assign({ x1: hs, n1: short.length, x2: hl, n2: long.length },
        Stats.prop2(hs, short.length, hl, long.length));
    }

    // хи-квадрат: подработка (да/нет) × уровень выгорания
    const lv = ['low', 'mid', 'high'];
    let table = [rows.filter(r => r.codes.work >= 2), rows.filter(r => r.codes.work === 1)]
      .map(g => lv.map(l => g.filter(r => r.level === l).length));
    table = table.filter(r => r.reduce((s, v) => s + v, 0) > 0);
    const keepCols = lv.map((_, j) => table.reduce((s, r) => s + r[j], 0) > 0);
    table = table.map(r => r.filter((_, j) => keepCols[j]));
    if (table.length === 2 && table[0].length >= 2) {
      res.chi = Object.assign({ table, cols: lv.filter((_, j) => keepCols[j]) }, Stats.chiSqIndep(table));
    }
    return res;
  };

  // прогноз по модели для набора кодов (индексы вариантов 1..k)
  M.predict = (analysis, codes) => {
    if (!analysis || !analysis.multi) return null;
    const xv = M.PREDICTORS.map(p => p.vals[codes[p.key] - 1]);
    const pr = analysis.multi.predict(xv);
    const clip = v => Math.max(0, Math.min(100, v));
    return { yhat: clip(pr.yhat), lo: clip(pr.lo), hi: clip(pr.hi), raw: pr.yhat, xv };
  };

  /* ---------- демо-данные (пока форма не подключена) ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  M.demoCSV = (n, seed) => {
    const rnd = mulberry32(seed);
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
    const pick = w => { let u = rnd(), s = 0; for (let i = 0; i < w.length; i++) { s += w[i]; if (u < s) return i + 1; } return w.length; };
    const lines = ['Timestamp,Q1,Q2,Q3,Q4,Q5,Q6,Q7,B1,B2,B3,B4,B5,B6'];
    for (let i = 0; i < n; i++) {
      const sl = pick([0.08, 0.22, 0.35, 0.27, 0.08]), st = pick([0.1, 0.25, 0.3, 0.25, 0.1]),
        sc = pick([0.08, 0.22, 0.3, 0.25, 0.15]), ac = pick([0.25, 0.35, 0.28, 0.12]),
        ca = pick([0.3, 0.3, 0.25, 0.15]), wk = pick([0.45, 0.25, 0.2, 0.1]),
        su = pick([0.05, 0.12, 0.28, 0.35, 0.2]);
      const latent = 48 - 7 * (sl - 3) + 4 * (st - 3) + 3 * (sc - 3) - 4 * (ac - 2.5) + 2.5 * (ca - 2.5) + 3 * (wk - 2) - 5 * (su - 3) + gauss() * 9;
      const items = [];
      for (let j = 0; j < 6; j++) items.push(Math.max(1, Math.min(5, Math.round(1 + latent / 100 * 4 + gauss() * 0.7))));
      lines.push(['demo', sl, st, sc, ac, ca, wk, su].concat(items).join(','));
    }
    return lines.join('\n');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.Model = M;
})(typeof window !== 'undefined' ? window : globalThis);
