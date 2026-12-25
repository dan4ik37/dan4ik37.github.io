// names-test.cjs — плохие слова и контакты: js/core/words.js (один список на весь сайт) и имена игроков (js/games/iokit.js cleanName).
// Что закрыто и что нельзя закрывать по ошибке. Таблица годится и движку (d37-net names.rs). Запуск: node scripts/names-test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = rd('js/games/iokit.js'), a = src.indexOf('  const fc = '), b = src.indexOf('  // Ребёнку (D37Age)');
const root = {}; root.window = root; vm.runInNewContext(rd('js/core/words.js'), root);
const { hasBad, mask } = root.D37Words, cleanName = vm.runInNewContext('(() => {' + src.slice(a, b) + 'return cleanName; })()', { root });
const BAD = ['пиzда', 'сууука', 'cyka', 'cукa', 'cuка', 'xyй', 'xuй', 'хуууй', 'х у й', 'п.и.з.д.а', 'пииизда', '6ля', 'бляяя', 'дро4ер', 'мудaaк', 'пидop', 'fuck', 'f u c k', 'fuuuck', 'shiiit', 'puuussy', 'niiigga', 'b1tch', 'нихуя', 'долбоёб', 'секси'];
const GOOD = ['Xue', 'Xueli', 'Суккуб', 'Сукно', 'Хутор', 'Ребёнок', 'Педикюр', 'Анна', 'Аллочка', 'Геннадий', 'Молоко', 'Барсук', 'Барсуки', 'Ипподром', 'Мандарин', 'Команда', 'Хлеб', 'Небо', 'Тёбя_нет', 'Рассудок', 'Essex', 'Cucumber', 'Mike', 'Kitty', 'Pizza', 'Zizi 64', 'Bobby 46', 'Assassin', 'Mississippi', 'Анархия', 'Херсон', 'Психея', 'Оскорбинка', 'Застрахуй', 'Лис 443', 'Денис', 'Скипидар', 'Сахалин', 'E6', 'Дима е6', 'Психуй'];
const CUT = [['Аня t.me/anya', 'Аня'], ['Боря +7 912 345-67-89', 'Боря'], ['Вера @vera_01', 'Вера'], ['Гена vk.com/gena', 'Гена'], ['Лис 443', 'Лис 443'], ['Лис 2010', 'Лис 2010'],
  ['Дима сайт.рф', 'Дима'], ['Дима vk: dima_01', 'Дима'], ['Дима тг dima', 'Дима'], ['Дима telegram', 'Дима'], ['Slavko', 'Slavko'], ['Инструктор', 'Инструктор'], ['Инстинкт', 'Инстинкт'], ['Outgun', 'Outgun']];
// чат: слово закрыто целиком, соседние целы; ходы в шахматах, «секс» и английские слова в разговоре не трогаем
const CHAT = [['ну ты и сууука, Аня', 'ну ты и ****** Аня'], ['пиzда рулю', '***** рулю'], ['п.и.з.д.а!', '******'], ['6ля, е6 или Кe6? e4 е6-е5', '**** е6 или Кe6? e4 е6-е5'],
  ['тип-издание, скипидар и страхуй меня', 'тип-издание, скипидар и страхуй меня'], ['🔥 хуй 🔥', '🔥 *** 🔥'], ['Moby Dick  и\nсекс', 'Moby Dick  и\nсекс'], ['охуеть', '******']];
let bad = 0; const no = (m, x) => { bad++; console.log('  ✗ ' + m + ': ' + JSON.stringify(x)); };
for (const w of BAD) if (!hasBad(w)) no('пропущено', w);
for (const w of GOOD) if (hasBad(w)) no('закрыто зря', w);
for (const [x, y] of CUT) if (cleanName(x, 0) !== y) no('контакт', [x, cleanName(x, 0), y]);
for (const [x, y] of CHAT) if (mask(x) !== y) no('чат', [x, mask(x), y]);
console.log(`names-test: ${BAD.length + GOOD.length + CUT.length + CHAT.length - bad} прошло, ${bad} упало`); process.exit(bad ? 1 : 0);
