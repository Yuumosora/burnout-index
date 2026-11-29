/**
 * form_script.gs — создаёт трёхъязычную Google Форму (EN / RU / KZ), таблицу ответов
 * и открывает таблицу на чтение по ссылке, чтобы сайт мог тянуть данные в реальном времени.
 *
 * КАК ЗАПУСТИТЬ (2 минуты):
 *   1. Открой https://script.google.com → «Новый проект».
 *   2. Удали всё, вставь этот файл целиком, сохрани (Ctrl+S).
 *   3. Выбери функцию createBurnoutSurvey и нажми «Выполнить».
 *   4. Разреши доступ к Формам, Таблицам и Диску (аккаунт → «Дополнительно» → «Перейти в проект»).
 *   5. Открой «Журнал выполнения» — там ссылки и готовые значения для config.js.
 *
 * ВАЖНО: порядок и формат вопросов должен совпадать с model.js (колонки 1–13).
 * Не меняй порядок вопросов и не убирай номер «1) » в начале вариантов ответа —
 * сайт читает именно число в начале ответа.
 */

var SEP = ' / ';

// Три языка в одной строке: English / Русский / Қазақша
function tri(en, ru, kk) { return en + SEP + ru + SEP + kk; }

// Вариант ответа с номером: "3) 6–7 h / 6–7 ч / 6–7 сағат"
function opt(n, en, ru, kk) { return n + ') ' + tri(en, ru, kk); }

var QUESTIONS = [
  // ---------- факторы образа жизни (колонки 1–7) ----------
  { type: 'choice',
    title: tri('How many hours do you usually sleep per night?',
               'Сколько часов вы обычно спите за ночь?',
               'Сіз әдетте түнде неше сағат ұйықтайсыз?'),
    options: [
      opt(1, 'Less than 5 h', 'Менее 5 ч', '5 сағаттан аз'),
      opt(2, '5–6 h', '5–6 ч', '5–6 сағат'),
      opt(3, '6–7 h', '6–7 ч', '6–7 сағат'),
      opt(4, '7–8 h', '7–8 ч', '7–8 сағат'),
      opt(5, 'More than 8 h', 'Более 8 ч', '8 сағаттан көп')] },

  { type: 'choice',
    title: tri('How many hours per day do you spend on studying (classes + self-study)?',
               'Сколько часов в день вы тратите на учёбу (пары + самоподготовка)?',
               'Күніне оқуға (сабақ + өзіндік дайындық) неше сағат жұмсайсыз?'),
    options: [
      opt(1, 'Less than 2 h', 'Менее 2 ч', '2 сағаттан аз'),
      opt(2, '2–4 h', '2–4 ч', '2–4 сағат'),
      opt(3, '4–6 h', '4–6 ч', '4–6 сағат'),
      opt(4, '6–8 h', '6–8 ч', '6–8 сағат'),
      opt(5, 'More than 8 h', 'Более 8 ч', '8 сағаттан көп')] },

  { type: 'choice',
    title: tri('How many hours per day do you spend on screens for fun (phone, social media, games, video; not studying)?',
               'Сколько часов в день вы проводите за экраном для развлечения (телефон, соцсети, игры, видео; не учёба)?',
               'Күніне экранда көңіл көтеру үшін (телефон, әлеуметтік желі, ойын, бейне; оқуды қоспағанда) неше сағат өткізесіз?'),
    options: [
      opt(1, 'Less than 2 h', 'Менее 2 ч', '2 сағаттан аз'),
      opt(2, '2–4 h', '2–4 ч', '2–4 сағат'),
      opt(3, '4–6 h', '4–6 ч', '4–6 сағат'),
      opt(4, '6–8 h', '6–8 ч', '6–8 сағат'),
      opt(5, 'More than 8 h', 'Более 8 ч', '8 сағаттан көп')] },

  { type: 'choice',
    title: tri('How many days per week do you do physical activity (at least 30 minutes)?',
               'Сколько дней в неделю вы занимаетесь физической активностью (не менее 30 минут)?',
               'Аптасына неше күн дене шынықтырумен (кемінде 30 минут) айналысасыз?'),
    options: [
      opt(1, '0 days', '0 дней', '0 күн'),
      opt(2, '1–2 days', '1–2 дня', '1–2 күн'),
      opt(3, '3–4 days', '3–4 дня', '3–4 күн'),
      opt(4, '5–7 days', '5–7 дней', '5–7 күн')] },

  { type: 'choice',
    title: tri('How many cups of coffee, tea with caffeine or energy drinks do you have per day?',
               'Сколько чашек кофе, чая с кофеином или энергетиков вы выпиваете в день?',
               'Күніне неше кесе кофе, кофеині бар шай немесе энергетик ішесіз?'),
    options: [
      opt(1, 'None', 'Нисколько', 'Ішпеймін'),
      opt(2, '1 cup', '1 чашка', '1 кесе'),
      opt(3, '2 cups', '2 чашки', '2 кесе'),
      opt(4, '3 or more', '3 и более', '3 немесе одан көп')] },

  { type: 'choice',
    title: tri('How many hours per week do you work (job or part-time)?',
               'Сколько часов в неделю вы работаете (работа или подработка)?',
               'Аптасына неше сағат жұмыс істейсіз (жұмыс немесе жарым жұмыс)?'),
    options: [
      opt(1, 'I do not work', 'Не работаю', 'Жұмыс істемеймін'),
      opt(2, '1–10 h', '1–10 ч', '1–10 сағат'),
      opt(3, '11–20 h', '11–20 ч', '11–20 сағат'),
      opt(4, 'More than 20 h', 'Более 20 ч', '20 сағаттан көп')] },

  { type: 'scale', lo: 1, hi: 5,
    lowLabel: tri('Strongly disagree', 'Совсем не согласен(на)', 'Мүлде келіспеймін'),
    highLabel: tri('Strongly agree', 'Полностью согласен(на)', 'Толық келісемін'),
    title: tri('I have people I can rely on when studying gets hard.',
               'У меня есть люди, на которых я могу положиться, когда учиться тяжело.',
               'Оқу қиын болғанда сүйене алатын адамдарым бар.') },

  // ---------- шесть утверждений о выгорании (колонки 8–13), 1 = никогда ... 5 = всегда ----------
  { type: 'burnout',
    title: tri('I feel emotionally drained by my studies.',
               'Я чувствую эмоциональное истощение из-за учёбы.',
               'Оқудан эмоционалдық тұрғыда шаршағанымды сезінемін.') },
  { type: 'burnout',
    title: tri('I feel tired when I get up in the morning and have to face another day at university.',
               'Я чувствую усталость, когда утром нужно идти на учёбу.',
               'Таңертең тұрып, университетке баруым керек болғанда өзімді шаршаңқы сезінемін.') },
  { type: 'burnout',
    title: tri('I have become less interested in my studies.',
               'Моя заинтересованность в учёбе снизилась.',
               'Оқуға деген қызығушылығым төмендеді.') },
  { type: 'burnout',
    title: tri('I doubt the value of my studies.',
               'Я сомневаюсь в пользе своей учёбы.',
               'Оқуымның пайдасына күмәнданамын.') },
  { type: 'burnout',
    title: tri('I feel I cannot cope with my workload.',
               'Мне кажется, что я не справляюсь с нагрузкой.',
               'Жүктемеге төтеп бере алмайтындай сезінемін.') },
  { type: 'burnout',
    title: tri('I feel I achieve less than I could.',
               'Я чувствую, что достигаю меньше, чем мог(ла) бы.',
               'Қолымнан келгеннен азырақ нәтижеге жетіп жатқандай сезінемін.') }
];

function createBurnoutSurvey() {
  var form = FormApp.create(tri('Student Burnout Survey', 'Опрос: выгорание студентов', 'Студенттердің күйіп қалуы туралы сауалнама'));

  form.setDescription(
    'Anonymous survey, about 3 minutes. Educational project, not a medical test. Please answer honestly.\n' +
    'Анонимный опрос, около 3 минут. Учебный проект, не медицинский тест. Пожалуйста, отвечайте честно.\n' +
    'Анонимді сауалнама, шамамен 3 минут. Оқу жобасы, медициналық тест емес. Шынайы жауап беріңіз.');
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);   // анонимно, без входа в аккаунт
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  form.setConfirmationMessage(tri('Thank you! Your answer is now part of the live statistics.',
                                  'Спасибо! Ваш ответ уже учтён в живой статистике.',
                                  'Рахмет! Жауабыңыз тірі статистикаға қосылды.'));

  var burnoutHeaderAdded = false;
  QUESTIONS.forEach(function (q) {
    if (q.type === 'choice') {
      var item = form.addMultipleChoiceItem();
      item.setTitle(q.title).setChoiceValues(q.options).setRequired(true);
    } else if (q.type === 'scale') {
      var s = form.addScaleItem();
      s.setTitle(q.title).setBounds(q.lo, q.hi).setLabels(q.lowLabel, q.highLabel).setRequired(true);
    } else if (q.type === 'burnout') {
      if (!burnoutHeaderAdded) {
        form.addSectionHeaderItem().setTitle(
          tri('How often do you feel this way?  1 = never ... 5 = always',
              'Как часто вы так себя чувствуете?  1 = никогда ... 5 = всегда',
              'Қаншалықты жиі осылай сезінесіз?  1 = ешқашан ... 5 = әрқашан'));
        burnoutHeaderAdded = true;
      }
      var b = form.addScaleItem();
      b.setTitle(q.title).setBounds(1, 5)
        .setLabels(tri('Never', 'Никогда', 'Ешқашан'), tri('Always', 'Всегда', 'Әрқашан'))
        .setRequired(true);
    }
  });

  // Таблица ответов
  var ss = SpreadsheetApp.create('Burnout Survey: responses');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  SpreadsheetApp.flush();

  // Открываем таблицу на чтение по ссылке (сайт читает её через gviz CSV)
  DriveApp.getFileById(ss.getId()).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  // Находим точное имя листа с ответами (оно зависит от языка аккаунта)
  var sheetName = '';
  ss.getSheets().forEach(function (sh) {
    if (sh.getFormUrl && sh.getFormUrl()) sheetName = sh.getName();
  });

  Logger.log('==================== ГОТОВО ====================');
  Logger.log('Ссылка для респондентов (раздай её):  ' + form.getPublishedUrl());
  Logger.log('Редактирование формы:                 ' + form.getEditUrl());
  Logger.log('Таблица с ответами:                   ' + ss.getUrl());
  Logger.log('--- вставь в config.js ---');
  Logger.log('SHEET_ID:   "' + ss.getId() + '"');
  Logger.log('SHEET_NAME: "' + sheetName + '"');
}
