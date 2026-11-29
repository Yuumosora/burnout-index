/* app.js — интерфейс: загрузка данных из Google Таблицы, перевод EN/RU/KZ, калькулятор, графики. */
(function () {
  'use strict';
  const { Stats, Model } = window;
  const CFG = window.CONFIG || {};
  const P = Model.PREDICTORS;

  /* ===================== переводы ===================== */
  const I18N = {
    en: {
      appTitle: 'Student Burnout Index',
      subtitle: 'Live statistics from our student survey and a calculator that predicts your burnout index',
      live: 'Live', updated: 'Updated', demoTag: 'DEMO',
      demoBanner: 'Demo data: the survey is not connected yet (see README). The numbers below are simulated.',
      offline: 'Connection problem. Showing the last loaded data.',
      notPublic: 'The sheet is private. Share it as “Anyone with the link can view”.',
      disclaimer: 'Educational project. The index is inspired by burnout questionnaires but is not a medical test.',
      respondents: 'Respondents', noData: 'No responses yet. Be the first to take the survey!',
      skippedNote: 'Ignored {k} response row(s) with empty or unreadable answers (table rows: {rows}). Check that every answer starts with a number like "3)" and no cell is empty.',
      needMin: 'Responses received: {k}. Statistics appear from 3 responses, the calculator from {n}.',
      calcTitle: 'Burnout calculator',
      calcHint: 'Choose your habits. A multiple regression model fitted on the live survey data predicts your index (0–100).',
      predicted: 'Predicted index', interval: '95% prediction interval', level: 'Level',
      low: 'Low', mid: 'Moderate', high: 'High',
      percentile: 'Higher than {p}% of respondents', zscore: 'z-score vs. respondents',
      drivers: 'What moves your score (vs. the average respondent)',
      raises: 'raises', lowers: 'lowers',
      needMore: 'The regression model needs at least {n} responses (now {k}).',
      overviewTitle: 'Overall statistics', mean: 'Mean', sd: 'Standard deviation', se: 'Standard error',
      ci95: '95% CI for the mean', median: 'Median', test50: 'Test H0: μ = 50',
      levelsDist: 'Distribution by level', histTitle: 'Histogram with fitted normal curve', yourScore: 'your predicted index',
      corrTitle: 'Correlation: factors vs. burnout index', corrHint: 'Click a row to see its scatter plot and simple regression.',
      colFactor: 'Factor', colStrength: 'Strength', colCI: '95% CI', colP: 'p-value',
      negl: 'negligible', weak: 'weak', moder: 'moderate', strong: 'strong',
      scatterTitle: 'Scatter plot and regression line', slope: 'Slope b1', intercept: 'Intercept',
      sig: 'statistically significant', notSig: 'not significant',
      multiTitle: 'Multiple regression', colCoef: 'Coefficient', adjR2: 'Adjusted R²',
      overallF: 'Overall F-test', sigma: 'Residual SD (σ)', interceptRow: 'Intercept',
      groupsTitle: 'Group comparisons', groupsNeed: 'Not enough respondents in both groups yet.',
      welchTitle: 'Welch t-test: working vs. not working', worksGrp: 'Part-time job', noWorkGrp: 'No job', diff: 'Difference of means',
      fTitle: 'F-test for equal variances (same groups)',
      propTitle: 'Two proportions: high burnout, sleep ≤ 6 h vs. > 6 h', shortSleep: 'Sleep ≤ 6 h', longSleep: 'Sleep > 6 h', share: 'share with high burnout',
      chiTitle: 'Chi-square test of independence: job × burnout level',
      minExpWarn: 'Warning: some expected counts are below 5, so the result is approximate.',
      reject: 'Reject H0 (p < 0.05)', keep: 'Fail to reject H0 (p ≥ 0.05)',
      methodsTitle: 'Formulas used',
      m1: 'Confidence interval for a mean', m2: 'Standardization (z-score)', m3: 'Pearson correlation and its test',
      m4: 'Least-squares regression', m5: 'Welch two-sample t-test', m6: 'F-test for two variances',
      m7: 'Two-proportion z-test', m8: 'Chi-square test of independence', m9: 'Prediction interval',
      f_sleep: 'Sleep (h/night)', f_study: 'Study (h/day)', f_screen: 'Screen time (h/day)', f_activity: 'Exercise (days/week)',
      f_caffeine: 'Caffeine (cups/day)', f_work: 'Part-time work (h/week)', f_support: 'Social support (1–5)',
      foot: 'Data: anonymous Google Form survey · all statistics are computed in your browser.'
    },
    ru: {
      appTitle: 'Индекс выгорания студента',
      subtitle: 'Живая статистика по студенческому опросу и калькулятор, который прогнозирует ваш индекс выгорания',
      live: 'Онлайн', updated: 'Обновлено', demoTag: 'ДЕМО',
      demoBanner: 'Демо-данные: опрос ещё не подключён (см. README). Цифры ниже смоделированы.',
      offline: 'Проблема со связью. Показаны последние загруженные данные.',
      notPublic: 'Таблица закрыта. Откройте доступ «Все, у кого есть ссылка, могут просматривать».',
      disclaimer: 'Учебный проект. Индекс основан на опросниках о выгорании, но не является медицинским тестом.',
      respondents: 'Респондентов', noData: 'Ответов пока нет. Пройдите опрос первым!',
      skippedNote: 'Пропущено строк: {k} (пустые или нечитаемые ответы; строки таблицы: {rows}). Проверь, что каждый ответ начинается с номера вида «3)» и нет пустых ячеек.',
      needMin: 'Получено ответов: {k}. Статистика появится от 3 ответов, калькулятор от {n}.',
      calcTitle: 'Калькулятор выгорания',
      calcHint: 'Выберите свои привычки. Модель множественной регрессии, обученная на живых данных опроса, спрогнозирует ваш индекс (0–100).',
      predicted: 'Прогноз индекса', interval: '95% прогнозный интервал', level: 'Уровень',
      low: 'Низкий', mid: 'Умеренный', high: 'Высокий',
      percentile: 'Выше, чем у {p}% респондентов', zscore: 'z-оценка относительно респондентов',
      drivers: 'Что влияет на ваш результат (относительно среднего респондента)',
      raises: 'повышает', lowers: 'снижает',
      needMore: 'Для регрессионной модели нужно минимум {n} ответов (сейчас {k}).',
      overviewTitle: 'Общая статистика', mean: 'Среднее', sd: 'Стандартное отклонение', se: 'Стандартная ошибка',
      ci95: '95% ДИ для среднего', median: 'Медиана', test50: 'Проверка H0: μ = 50',
      levelsDist: 'Распределение по уровням', histTitle: 'Гистограмма и подогнанная нормальная кривая', yourScore: 'ваш прогноз индекса',
      corrTitle: 'Корреляция: факторы и индекс выгорания', corrHint: 'Нажмите на строку, чтобы увидеть диаграмму рассеяния и простую регрессию.',
      colFactor: 'Фактор', colStrength: 'Сила связи', colCI: '95% ДИ', colP: 'p-значение',
      negl: 'ничтожная', weak: 'слабая', moder: 'умеренная', strong: 'сильная',
      scatterTitle: 'Диаграмма рассеяния и линия регрессии', slope: 'Наклон b1', intercept: 'Свободный член',
      sig: 'статистически значимо', notSig: 'не значимо',
      multiTitle: 'Множественная регрессия', colCoef: 'Коэффициент', adjR2: 'Скорректированный R²',
      overallF: 'F-тест модели в целом', sigma: 'Остаточное СКО (σ)', interceptRow: 'Свободный член',
      groupsTitle: 'Сравнение групп', groupsNeed: 'Пока недостаточно респондентов в обеих группах.',
      welchTitle: 't-тест Уэлча: работающие и неработающие', worksGrp: 'Есть подработка', noWorkGrp: 'Без подработки', diff: 'Разность средних',
      fTitle: 'F-тест равенства дисперсий (те же группы)',
      propTitle: 'Две доли: высокое выгорание при сне ≤ 6 ч и > 6 ч', shortSleep: 'Сон ≤ 6 ч', longSleep: 'Сон > 6 ч', share: 'доля с высоким выгоранием',
      chiTitle: 'Хи-квадрат критерий независимости: подработка × уровень выгорания',
      minExpWarn: 'Внимание: некоторые ожидаемые частоты меньше 5, результат приближённый.',
      reject: 'Отвергаем H0 (p < 0.05)', keep: 'Не отвергаем H0 (p ≥ 0.05)',
      methodsTitle: 'Использованные формулы',
      m1: 'Доверительный интервал для среднего', m2: 'Стандартизация (z-оценка)', m3: 'Корреляция Пирсона и её проверка',
      m4: 'Регрессия методом наименьших квадратов', m5: 'Двухвыборочный t-тест Уэлча', m6: 'F-тест для двух дисперсий',
      m7: 'z-тест для двух долей', m8: 'Хи-квадрат критерий независимости', m9: 'Прогнозный интервал',
      f_sleep: 'Сон (ч/ночь)', f_study: 'Учёба (ч/день)', f_screen: 'Экранное время (ч/день)', f_activity: 'Спорт (дней/нед.)',
      f_caffeine: 'Кофеин (чашек/день)', f_work: 'Подработка (ч/нед.)', f_support: 'Социальная поддержка (1–5)',
      foot: 'Данные: анонимный опрос в Google Forms · вся статистика считается в вашем браузере.'
    },
    kk: {
      appTitle: 'Студенттің эмоционалдық күйіп қалу индексі',
      subtitle: 'Студенттер сауалнамасының тірі статистикасы және күйіп қалу индексіңізді болжайтын калькулятор',
      live: 'Тікелей', updated: 'Жаңартылды', demoTag: 'ДЕМО',
      demoBanner: 'Демо-деректер: сауалнама әлі қосылмаған (README қараңыз). Төмендегі сандар модельденген.',
      offline: 'Байланыс мәселесі. Соңғы жүктелген деректер көрсетілуде.',
      notPublic: 'Кесте жабық. «Сілтемесі бар кез келген адам көре алады» қолжетімділігін қосыңыз.',
      disclaimer: 'Оқу жобасы. Индекс күйіп қалу сауалнамаларына негізделген, бірақ медициналық тест емес.',
      respondents: 'Респонденттер', noData: 'Әзірге жауаптар жоқ. Сауалнамаға бірінші қатысыңыз!',
      skippedNote: 'Өткізілген жолдар: {k} (бос немесе оқылмайтын жауаптар; кесте жолдары: {rows}). Әр жауап «3)» сияқты нөмірден басталуын тексеріңіз.',
      needMin: 'Алынған жауаптар: {k}. Статистика 3 жауаптан, калькулятор {n} жауаптан бастап шығады.',
      calcTitle: 'Күйіп қалу калькуляторы',
      calcHint: 'Әдеттеріңізді таңдаңыз. Сауалнаманың тірі деректері бойынша құрылған көпфакторлы регрессия моделі индексіңізді (0–100) болжайды.',
      predicted: 'Болжамды индекс', interval: '95% болжам аралығы', level: 'Деңгей',
      low: 'Төмен', mid: 'Орташа', high: 'Жоғары',
      percentile: 'Респонденттердің {p}%-ынан жоғары', zscore: 'Респонденттерге қатысты z-баға',
      drivers: 'Нәтижеңізге не әсер етеді (орташа респондентпен салыстырғанда)',
      raises: 'арттырады', lowers: 'төмендетеді',
      needMore: 'Регрессия моделіне кемінде {n} жауап қажет (қазір {k}).',
      overviewTitle: 'Жалпы статистика', mean: 'Орташа', sd: 'Стандартты ауытқу', se: 'Стандартты қате',
      ci95: 'Орташаның 95% сенім аралығы', median: 'Медиана', test50: 'H0: μ = 50 тексеру',
      levelsDist: 'Деңгейлер бойынша бөлінуі', histTitle: 'Гистограмма және қалыпты қисық', yourScore: 'сіздің болжамды индексіңіз',
      corrTitle: 'Корреляция: факторлар және күйіп қалу индексі', corrHint: 'Шашыраңқы диаграмма мен қарапайым регрессияны көру үшін жолды басыңыз.',
      colFactor: 'Фактор', colStrength: 'Байланыс күші', colCI: '95% СА', colP: 'p-мән',
      negl: 'елеусіз', weak: 'әлсіз', moder: 'орташа', strong: 'күшті',
      scatterTitle: 'Шашыраңқы диаграмма және регрессия сызығы', slope: 'Көлбеу b1', intercept: 'Бос мүше',
      sig: 'статистикалық маңызды', notSig: 'маңызды емес',
      multiTitle: 'Көпфакторлы регрессия', colCoef: 'Коэффициент', adjR2: 'Түзетілген R²',
      overallF: 'Модельдің жалпы F-тесті', sigma: 'Қалдық ауытқу (σ)', interceptRow: 'Бос мүше',
      groupsTitle: 'Топтарды салыстыру', groupsNeed: 'Екі топта да респонденттер әзірге жеткіліксіз.',
      welchTitle: 'Уэлч t-тесті: жұмыс істейтіндер мен істемейтіндер', worksGrp: 'Жарым жұмысы бар', noWorkGrp: 'Жұмысы жоқ', diff: 'Орташалар айырмасы',
      fTitle: 'Дисперсиялар теңдігінің F-тесті (сол топтар)',
      propTitle: 'Екі үлес: жоғары күйіп қалу, ұйқы ≤ 6 сағ және > 6 сағ', shortSleep: 'Ұйқы ≤ 6 сағ', longSleep: 'Ұйқы > 6 сағ', share: 'жоғары деңгей үлесі',
      chiTitle: 'Тәуелсіздіктің хи-квадрат критерийі: жұмыс × күйіп қалу деңгейі',
      minExpWarn: 'Назар аударыңыз: кейбір күтілетін жиіліктер 5-тен аз, нәтиже шамамен алынған.',
      reject: 'H0 қабылданбайды (p < 0.05)', keep: 'H0 жоққа шығарылмайды (p ≥ 0.05)',
      methodsTitle: 'Қолданылған формулалар',
      m1: 'Орташаның сенім аралығы', m2: 'Стандарттау (z-баға)', m3: 'Пирсон корреляциясы және оны тексеру',
      m4: 'Ең кіші квадраттар регрессиясы', m5: 'Уэлч екі таңдамалы t-тесті', m6: 'Екі дисперсияға арналған F-тест',
      m7: 'Екі үлеске арналған z-тест', m8: 'Тәуелсіздіктің хи-квадрат критерийі', m9: 'Болжам аралығы',
      f_sleep: 'Ұйқы (сағ/түн)', f_study: 'Оқу (сағ/күн)', f_screen: 'Экран уақыты (сағ/күн)', f_activity: 'Спорт (күн/апта)',
      f_caffeine: 'Кофеин (кесе/күн)', f_work: 'Жарым жұмыс (сағ/апта)', f_support: 'Әлеуметтік қолдау (1–5)',
      foot: 'Деректер: Google Forms анонимді сауалнамасы · барлық статистика браузеріңізде есептеледі.'
    }
  };

  const FORMULAS = [
    ['m1', 'x̄ ± t* · s/√n ,  df = n − 1'],
    ['m2', 'z = (x − x̄) / s'],
    ['m3', 'r = Σ(x−x̄)(y−ȳ) / √(Σ(x−x̄)² · Σ(y−ȳ)²) ,  t = r·√(n−2) / √(1−r²)'],
    ['m4', 'b1 = Sxy/Sxx ,  b0 = ȳ − b1·x̄ ;  β = (XᵀX)⁻¹Xᵀy ,  R² = 1 − SSE/SST'],
    ['m5', 't = (x̄₁ − x̄₂) / √(s₁²/n₁ + s₂²/n₂)'],
    ['m6', 'F = s₁² / s₂² ,  df = (n₁−1, n₂−1)'],
    ['m7', 'z = (p̂₁ − p̂₂) / √( p̂(1−p̂)(1/n₁ + 1/n₂) )'],
    ['m8', 'χ² = Σ (O − E)² / E ,  E = row·col / N ,  df = (r−1)(c−1)'],
    ['m9', 'ŷ ± t*·σ·√(1 + xᵀ(XᵀX)⁻¹x)']
  ];

  /* ===================== состояние ===================== */
  function pickLang() {
    try { const s = localStorage.getItem('lang'); if (s && I18N[s]) return s; } catch (e) { /* ignore */ }
    const n = (navigator.language || 'en').toLowerCase();
    return n.startsWith('ru') ? 'ru' : n.startsWith('kk') ? 'kk' : 'en';
  }
  const state = {
    lang: pickLang(), rows: [], analysis: null, demo: false, err: null,
    updated: null, lastText: null, sel: 'sleep', calc: {}
  };
  P.forEach(p => { state.calc[p.key] = Math.ceil(p.vals.length / 2); });

  const t = (k, v) => {
    let s = (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k;
    if (v) Object.keys(v).forEach(x => { s = s.replace('{' + x + '}', v[x]); });
    return s;
  };
  const f = (x, d) => (Number.isFinite(x) ? x.toFixed(d == null ? 2 : d) : '—');
  const pf = p => (p < 0.001 ? '<0.001' : p.toFixed(3));
  const decision = p => (p < 0.05 ? '<b class="ok">' + t('reject') + '</b>' : '<b class="no">' + t('keep') + '</b>');
  const strength = r => { const a = Math.abs(r); return t(a < 0.1 ? 'negl' : a < 0.3 ? 'weak' : a < 0.5 ? 'moder' : 'strong'); };
  const $ = id => document.getElementById(id);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /* ===================== загрузка данных ===================== */
  function dataUrl() {
    if (CFG.CSV_URL) return CFG.CSV_URL;
    if (CFG.SHEET_ID) {
      let u = 'https://docs.google.com/spreadsheets/d/' + CFG.SHEET_ID + '/gviz/tq?tqx=out:csv';
      if (CFG.SHEET_NAME) u += '&sheet=' + encodeURIComponent(CFG.SHEET_NAME);
      return u;
    }
    return null;
  }

  async function load() {
    const url = dataUrl();
    let text;
    if (!url) {
      state.demo = true; state.err = null;
      text = Model.demoCSV(120, 42);
    } else {
      try {
        const r = await fetch(url + (url.includes('?') ? '&' : '?') + '_=' + Date.now(), { cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        text = await r.text();
        if (/^\s*</.test(text)) throw new Error('notPublic');
        state.demo = false; state.err = null;
      } catch (e) {
        state.err = e.message === 'notPublic' ? 'notPublic' : 'offline';
        renderStatus();
        if (!state.analysis) renderMain();
        return;
      }
    }
    state.updated = new Date();
    if (text !== state.lastText) {
      state.lastText = text;
      const pr = Model.parseResponses(text);
      state.rows = pr.rows; state.skipped = pr.skipped; state.bad = pr.bad;
      state.analysis = Model.analyze(state.rows);
      renderMain();
    }
    renderStatus();
  }

  /* ===================== отрисовка ===================== */
  function renderStatus() {
    const A = state.analysis, n = A ? A.n : 0;
    const dot = state.err ? 'off' : state.demo ? 'demo' : '';
    const time = state.updated ? state.updated.toLocaleTimeString() : '…';
    $('status').innerHTML = '<span class="dot ' + dot + '"></span>' +
      (state.demo ? t('demoTag') : t('live')) + ' · ' + t('respondents') + ': <b>' + n + '</b> · ' + t('updated') + ' ' + time;
  }

  function renderChrome() {
    document.documentElement.lang = state.lang;
    document.title = t('appTitle');
    $('title').textContent = t('appTitle');
    $('subtitle').textContent = t('subtitle');
    $('foot').textContent = t('foot');
    document.querySelectorAll('#lang button').forEach(b => b.classList.toggle('on', b.dataset.l === state.lang));
    renderStatus();
  }

  const card = (title, hint, body) =>
    '<section class="card"><h2>' + title + '</h2>' + (hint ? '<p class="hint">' + hint + '</p>' : '') + body + '</section>';

  function renderMain() {
    const A = state.analysis;
    let h = '';
    if (state.demo) h += '<div class="banner demo">' + t('demoBanner') + '</div>';
    if (state.err) h += '<div class="banner err">' + t(state.err) + '</div>';
    if (state.skipped > 0) h += '<div class="banner demo">' + t('skippedNote', { k: state.skipped, rows: state.bad.slice(0, 30).join(', ') + (state.bad.length > 30 ? '…' : '') }) + '</div>';
    h += '<p class="note">' + t('disclaimer') + '</p>';
    if (!A || !A.overview) {
      const k = A ? A.n : 0;
      h += card(t('overviewTitle'), '', '<p>' + (k > 0 ? t('needMin', { k: k, n: Model.MIN_N_REGRESSION }) : t('noData')) + '</p>');
    } else {
      h += calcCard(A) + overviewCard(A) + corrCard(A) + multiCard(A) + groupsCard(A);
    }
    h += methodsCard();
    $('app').innerHTML = h;
    bindMain();
    if (A && A.overview) { updateCalc(); if (!$('calcOut')) drawHist(); drawScatter(); }
  }

  /* ---------- калькулятор ---------- */
  function calcCard(A) {
    let body;
    if (!A.multi) {
      body = '<p>' + t('needMore', { n: Model.MIN_N_REGRESSION, k: A.n }) + '</p>';
    } else {
      const inputs = P.map(p => {
        const opts = p.labels.map((l, i) => '<option value="' + (i + 1) + '"' + (state.calc[p.key] === i + 1 ? ' selected' : '') + '>' + l + '</option>').join('');
        return '<label class="f">' + t('f_' + p.key) + '<select data-k="' + p.key + '">' + opts + '</select></label>';
      }).join('');
      body = '<div class="inputs">' + inputs + '</div><div id="calcOut" style="margin-top:20px"></div>';
    }
    return card(t('calcTitle'), A.multi ? t('calcHint') : '', body);
  }

  function updateCalc() {
    const A = state.analysis, out = $('calcOut');
    if (!out || !A || !A.multi) return;
    const pr = Model.predict(A, state.calc);
    const y = pr.yhat, lvl = Model.level(y);
    const pct = Math.round(100 * state.rows.filter(r => r.index <= y).length / state.rows.length);
    const z = (y - A.overview.mean) / A.overview.sd;
    const contrib = P.map((p, j) => ({ key: p.key, v: A.multi.beta[j + 1] * (pr.xv[j] - A.xMeans[p.key]) }))
      .sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
    const mx = Math.max(...contrib.map(c => Math.abs(c.v)), 1e-9);
    const drivers = contrib.map(c => {
      const up = c.v > 0;
      return '<div class="bar"><span class="lbl">' + t('f_' + c.key) + '</span><span class="tr"><span class="fill" style="display:block;width:' +
        Math.max(2, Math.abs(c.v) / mx * 100) + '%;background:' + (up ? 'var(--high)' : 'var(--low)') + '"></span></span>' +
        '<span class="v" title="' + (up ? t('raises') : t('lowers')) + '">' + (up ? '▲ +' : '▼ ') + f(c.v, 1) + '</span></div>';
    }).join('');
    out.innerHTML =
      '<div class="grid2"><div>' +
      '<div class="hint" style="margin:0">' + t('predicted') + '</div>' +
      '<div class="big">' + f(y, 0) + ' <span class="badge ' + lvl + '">' + t(lvl) + '</span></div>' +
      '<div class="range"><span class="seg" style="left:' + pr.lo + '%;width:' + Math.max(0.5, pr.hi - pr.lo) + '%"></span><span class="mk" style="left:' + y + '%"></span></div>' +
      '<div class="scale"><span>0</span><span>33</span><span>66</span><span>100</span></div>' +
      '<p class="hint" style="margin-top:10px">' + t('interval') + ': <b>' + f(pr.lo, 0) + ' – ' + f(pr.hi, 0) + '</b><br>' +
      t('percentile', { p: pct }) + '<br>' + t('zscore') + ': <b>' + f(z, 2) + '</b></p></div>' +
      '<div><div class="hint">' + t('drivers') + '</div>' + drivers + '</div></div>';
    drawHist(y);
  }

  /* ---------- общая статистика ---------- */
  function overviewCard(A) {
    const o = A.overview, L = o.levels, N = A.n;
    const tile = (v, l) => '<div class="tile"><b>' + v + '</b><span>' + l + '</span></div>';
    const lv = ['low', 'mid', 'high'].map(k => {
      const pc = L[k] / N * 100;
      return '<div class="bar"><span class="lbl">' + t(k) + '</span><span class="tr"><span class="fill" style="display:block;width:' + pc +
        '%;background:var(--' + k + ')"></span></span><span class="v">' + L[k] + ' (' + f(pc, 0) + '%)</span></div>';
    }).join('');
    const body =
      '<div class="tiles">' + tile(N, t('respondents')) + tile(f(o.mean, 1), t('mean')) + tile(f(o.sd, 1), t('sd')) +
      tile(f(o.se, 2), t('se')) + tile(f(o.lo, 1) + ' – ' + f(o.hi, 1), t('ci95')) + tile(f(o.median, 1), t('median')) + '</div>' +
      '<div class="res">' + t('test50') + ': t = ' + f(o.test50.t) + ', df = ' + o.test50.df + ', p = ' + pf(o.test50.p) + ' → ' + decision(o.test50.p) + '</div>' +
      '<div class="grid2"><div><h3>' + t('levelsDist') + '</h3>' + lv + '</div><div><h3>' + t('histTitle') + '</h3><canvas id="hist"></canvas></div></div>';
    return card(t('overviewTitle'), '', body);
  }

  /* ---------- корреляции ---------- */
  function corrCard(A) {
    const list = P.map(p => ({ p, c: A.corr[p.key] })).filter(x => x.c).sort((a, b) => Math.abs(b.c.r) - Math.abs(a.c.r));
    const rows = list.map(({ p, c }) =>
      '<tr class="pick' + (state.sel === p.key ? ' on' : '') + '" data-sel="' + p.key + '"><td>' + t('f_' + p.key) + '</td><td class="n">' + f(c.r) +
      '</td><td class="n">' + (c.lo == null ? '—' : f(c.lo) + ' … ' + f(c.hi)) + '</td><td class="n">' + pf(c.p) + '</td><td>' + strength(c.r) +
      '</td><td><span class="' + (c.p < 0.05 ? 'sig' : 'ns') + '">' + (c.p < 0.05 ? '✔ ' + t('sig') : t('notSig')) + '</span></td></tr>').join('');
    const s = A.simple[state.sel];
    const sim = s ? '<div class="res">ŷ = ' + f(s.b0) + (s.b1 < 0 ? ' − ' : ' + ') + f(Math.abs(s.b1)) + '·x &nbsp;|&nbsp; ' + t('slope') + ' = ' + f(s.b1) +
      ' &nbsp;|&nbsp; R² = ' + f(s.r2, 3) + ' &nbsp;|&nbsp; t = ' + f(s.t) + ', df = ' + s.df + ', p = ' + pf(s.p) + ' → ' + decision(s.p) + '</div>' : '';
    const body = '<div class="scroll"><table><thead><tr><th>' + t('colFactor') + '</th><th class="n">r</th><th class="n">' + t('colCI') + '</th><th class="n">' +
      t('colP') + '</th><th>' + t('colStrength') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<h3>' + t('scatterTitle') + ': ' + t('f_' + state.sel) + '</h3><canvas id="scatter"></canvas>' + sim;
    return card(t('corrTitle'), t('corrHint'), body);
  }

  /* ---------- множественная регрессия ---------- */
  function multiCard(A) {
    const m = A.multi;
    if (!m) return card(t('multiTitle'), '', '<p>' + t('needMore', { n: Model.MIN_N_REGRESSION, k: A.n }) + '</p>');
    const names = [t('interceptRow')].concat(P.map(p => t('f_' + p.key)));
    const rows = m.coefs.map((c, j) =>
      '<tr><td>' + names[j] + '</td><td class="n">' + f(c.b) + '</td><td class="n">' + f(c.se) + '</td><td class="n">' + f(c.t) +
      '</td><td class="n">' + pf(c.p) + '</td><td>' + (c.p < 0.05 ? '<span class="sig">✔</span>' : '') + '</td></tr>').join('');
    const body =
      '<div class="tiles"><div class="tile"><b>' + f(m.r2, 3) + '</b><span>R²</span></div><div class="tile"><b>' + f(m.adjR2, 3) + '</b><span>' + t('adjR2') + '</span></div>' +
      '<div class="tile"><b>' + f(m.sigma, 1) + '</b><span>' + t('sigma') + '</span></div>' +
      '<div class="tile"><b>' + f(m.F, 1) + '</b><span>' + t('overallF') + ' (p ' + (m.pF < 0.001 ? '< 0.001' : '= ' + pf(m.pF)) + ')</span></div></div>' +
      '<div class="scroll"><table><thead><tr><th>' + t('colFactor') + '</th><th class="n">' + t('colCoef') + '</th><th class="n">SE</th><th class="n">t</th><th class="n">' +
      t('colP') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    return card(t('multiTitle'), '', body);
  }

  /* ---------- сравнение групп ---------- */
  function groupsCard(A) {
    let body = '';
    const idx = pred => state.rows.filter(pred).map(r => r.index);
    if (A.groups) {
      const w = A.groups.welch, fr = A.groups.f;
      const a = idx(r => r.codes.work >= 2), b = idx(r => r.codes.work === 1);
      body += '<h3>' + t('welchTitle') + '</h3><div class="scroll"><table><thead><tr><th></th><th class="n">n</th><th class="n">' + t('mean') + '</th><th class="n">' + t('sd') + '</th></tr></thead><tbody>' +
        '<tr><td>' + t('worksGrp') + '</td><td class="n">' + w.n1 + '</td><td class="n">' + f(w.m1, 1) + '</td><td class="n">' + f(Stats.sd(a), 1) + '</td></tr>' +
        '<tr><td>' + t('noWorkGrp') + '</td><td class="n">' + w.n2 + '</td><td class="n">' + f(w.m2, 1) + '</td><td class="n">' + f(Stats.sd(b), 1) + '</td></tr></tbody></table></div>' +
        '<div class="res">' + t('diff') + ' = ' + f(w.diff, 1) + ' (95% CI ' + f(w.lo, 1) + ' … ' + f(w.hi, 1) + ') · t = ' + f(w.t) + ', df = ' + f(w.df, 1) + ', p = ' + pf(w.p) + ' → ' + decision(w.p) + '</div>' +
        '<h3>' + t('fTitle') + '</h3><div class="res">F = ' + f(fr.F) + ', df = (' + fr.d1 + ', ' + fr.d2 + '), p = ' + pf(fr.p) + ' → ' + decision(fr.p) + '</div>';
    }
    if (A.prop) {
      const q = A.prop;
      body += '<h3>' + t('propTitle') + '</h3><div class="res">' + t('shortSleep') + ': ' + q.x1 + '/' + q.n1 + ' = ' + f(q.p1 * 100, 1) + '% · ' +
        t('longSleep') + ': ' + q.x2 + '/' + q.n2 + ' = ' + f(q.p2 * 100, 1) + '%<br>Δ = ' + f(q.diff * 100, 1) + ' pp (95% CI ' + f(q.lo * 100, 1) + ' … ' + f(q.hi * 100, 1) +
        ') · z = ' + f(q.z) + ', p = ' + pf(q.p) + ' → ' + decision(q.p) + '</div>';
    }
    if (A.chi) {
      const c = A.chi;
      const head = c.cols.map(k => '<th class="n">' + t(k) + '</th>').join('');
      const hasBoth = c.table.length === 2;
      const labels = hasBoth ? [t('worksGrp'), t('noWorkGrp')] : [''];
      const trs = c.table.map((r, i) => '<tr><td>' + labels[i] + '</td>' + r.map((v, j) => '<td class="n">' + v + ' <span class="ns">(' + f(c.expected[i][j], 1) + ')</span></td>').join('') + '</tr>').join('');
      body += '<h3>' + t('chiTitle') + '</h3><div class="scroll"><table><thead><tr><th></th>' + head + '</tr></thead><tbody>' + trs + '</tbody></table></div>' +
        '<div class="res">χ² = ' + f(c.chi2) + ', df = ' + c.df + ', p = ' + pf(c.p) + ' → ' + decision(c.p) + (c.minE < 5 ? '<br><span class="ns">' + t('minExpWarn') + '</span>' : '') + '</div>';
    }
    if (!body) body = '<p>' + t('groupsNeed') + '</p>';
    return card(t('groupsTitle'), '', body);
  }

  function methodsCard() {
    const body = FORMULAS.map(([k, fm]) => '<div><b>' + t(k) + '</b></div><div class="formula">' + fm + '</div>').join('');
    return card(t('methodsTitle'), '', body);
  }

  /* ===================== графики (canvas) ===================== */
  function setup(c) {
    const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h); g.font = '12px system-ui,sans-serif';
    return { g, w, h };
  }

  function drawHist(marker) {
    const c = $('hist'), A = state.analysis;
    if (!c || !A || !A.overview) return;
    const { g, w, h } = setup(c);
    const m = { l: 34, r: 8, t: 10, b: 24 }, pw = w - m.l - m.r, ph = h - m.t - m.b;
    const bins = 10, H = Stats.histogram(state.rows.map(r => r.index), 0, 100, bins);
    const o = A.overview, curve = x => A.n * H.width * Stats.normPdf((x - o.mean) / o.sd) / o.sd;
    let ymax = Math.max(...H.counts);
    for (let x = 0; x <= 100; x += 2) ymax = Math.max(ymax, curve(x));
    ymax = Math.ceil(ymax * 1.1);
    const X = v => m.l + v / 100 * pw, Y = v => m.t + ph - v / ymax * ph;
    g.strokeStyle = css('--grid'); g.fillStyle = css('--muted'); g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const v = ymax * i / 4, y = Y(v);
      g.beginPath(); g.moveTo(m.l, y); g.lineTo(w - m.r, y); g.stroke();
      g.textAlign = 'right'; g.fillText(Math.round(v), m.l - 5, y + 4);
    }
    g.textAlign = 'center';
    for (let v = 0; v <= 100; v += 20) g.fillText(v, X(v), h - 6);
    H.counts.forEach((n, i) => {
      const mid = (i + 0.5) * H.width, lvl = Model.level(mid);
      g.globalAlpha = 0.55; g.fillStyle = css('--' + lvl);
      g.fillRect(X(i * H.width) + 1, Y(n), pw / bins - 2, ph - (Y(n) - m.t));
      g.globalAlpha = 1;
    });
    g.strokeStyle = css('--accent'); g.lineWidth = 2; g.beginPath();
    for (let x = 0; x <= 100; x += 1) { const y = Y(curve(x)); if (x === 0) g.moveTo(X(x), y); else g.lineTo(X(x), y); }
    g.stroke();
    if (marker != null) {
      g.strokeStyle = css('--fg'); g.lineWidth = 2; g.setLineDash([5, 4]);
      g.beginPath(); g.moveTo(X(marker), m.t); g.lineTo(X(marker), m.t + ph); g.stroke(); g.setLineDash([]);
      g.fillStyle = css('--fg'); g.textAlign = marker > 70 ? 'right' : 'left';
      g.fillText(t('yourScore'), X(marker) + (marker > 70 ? -6 : 6), m.t + 12);
    }
  }

  function drawScatter() {
    const c = $('scatter'), A = state.analysis;
    if (!c || !A || !A.simple) return;
    const p = P.find(q => q.key === state.sel), s = A.simple[p.key];
    const { g, w, h } = setup(c);
    const m = { l: 40, r: 10, t: 10, b: 36 }, pw = w - m.l - m.r, ph = h - m.t - m.b;
    const xs = state.rows.map(r => r.x[p.key]), xmin = Math.min(...p.vals), xmax = Math.max(...p.vals), pad = (xmax - xmin) * 0.08 || 1;
    const X = v => m.l + (v - (xmin - pad)) / (xmax - xmin + 2 * pad) * pw, Y = v => m.t + ph - v / 100 * ph;
    g.strokeStyle = css('--grid'); g.fillStyle = css('--muted'); g.lineWidth = 1; g.textAlign = 'right';
    for (let v = 0; v <= 100; v += 25) { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(w - m.r, Y(v)); g.stroke(); g.fillText(v, m.l - 5, Y(v) + 4); }
    g.textAlign = 'center';
    p.vals.forEach((v, i) => g.fillText(p.labels[i], X(v), h - 18));
    g.fillText(t('f_' + p.key), m.l + pw / 2, h - 4);
    // детерминированный «джиттер», чтобы точки на одной вертикали не сливались
    state.rows.forEach((r, i) => {
      const jit = (((i * 2654435761) % 1000) / 1000 - 0.5) * (pw / p.vals.length) * 0.5;
      g.globalAlpha = 0.5; g.fillStyle = css('--' + r.level);
      g.beginPath(); g.arc(X(xs[i]) + jit, Y(r.index), 3.2, 0, 7); g.fill();
    });
    g.globalAlpha = 1;
    if (s) {
      g.strokeStyle = css('--accent'); g.lineWidth = 2.5; g.beginPath();
      g.moveTo(X(xmin), Y(s.b0 + s.b1 * xmin)); g.lineTo(X(xmax), Y(s.b0 + s.b1 * xmax)); g.stroke();
    }
  }

  /* ===================== события ===================== */
  function bindMain() {
    document.querySelectorAll('select[data-k]').forEach(sel => sel.addEventListener('change', () => {
      state.calc[sel.dataset.k] = parseInt(sel.value, 10);
      updateCalc();
    }));
    document.querySelectorAll('tr[data-sel]').forEach(tr => tr.addEventListener('click', () => {
      state.sel = tr.dataset.sel;
      renderMain();
    }));
  }

  document.querySelectorAll('#lang button').forEach(b => b.addEventListener('click', () => {
    state.lang = b.dataset.l;
    try { localStorage.setItem('lang', state.lang); } catch (e) { /* ignore */ }
    renderChrome(); renderMain();
  }));

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { updateCalc(); drawScatter(); if (!$('calcOut')) drawHist(); }, 120); });

  /* ===================== старт ===================== */
  renderChrome();
  load();
  setInterval(load, Math.max(5, CFG.REFRESH_SECONDS || 15) * 1000);
})();
