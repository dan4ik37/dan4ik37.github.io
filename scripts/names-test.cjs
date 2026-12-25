// names-test.cjs — фильтр имён игроков (js/games/iokit.js hasBad, cleanName): что закрыто и что нельзя закрывать по ошибке.
// Та же таблица годится движку (d37-net names.rs). Запуск из корня сайта: node scripts/names-test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/games/iokit.js'), 'utf8'), a = src.indexOf('  const LAT = {'), b = src.indexOf('  // Ребёнку (D37Age)');
const { hasBad, cleanName } = vm.runInNewContext('(() => {' + src.slice(a, b) + 'return { hasBad, cleanName }; })()');
const BAD = ['пиzда', 'сууука', 'cyka', 'cукa', 'cuка', 'xyй', 'xuй', 'хуууй', 'х у й', 'п.и.з.д.а', 'пииизда', '6ля', 'бляяя', 'дро4ер', 'мудaaк', 'пидop', 'fuck', 'f u c k', 'fuuuck', 'shiiit', 'puuussy', 'niiigga', 'b1tch'];
const GOOD = ['Xue', 'Xueli', 'Суккуб', 'Сукно', 'Хутор', 'Ребёнок', 'Педикюр', 'Анна', 'Аллочка', 'Геннадий', 'Молоко', 'Барсук', 'Барсуки', 'Ипподром', 'Мандарин', 'Команда', 'Хлеб', 'Небо', 'Тёбя_нет', 'Рассудок', 'Essex', 'Cucumber', 'Mike', 'Kitty', 'Pizza', 'Zizi 64', 'Bobby 46', 'Assassin', 'Mississippi', 'Анархия', 'Херсон', 'Психея', 'Оскорбинка', 'Застрахуй', 'Лис 443', 'Денис', 'Скипидар', 'Сахалин'];
const CUT = [['Аня t.me/anya', 'Аня'], ['Боря +7 912 345-67-89', 'Боря'], ['Вера @vera_01', 'Вера'], ['Гена vk.com/gena', 'Гена'], ['Лис 443', 'Лис 443'], ['Лис 2010', 'Лис 2010'],
  ['Дима сайт.рф', 'Дима'], ['Дима vk: dima_01', 'Дима'], ['Дима тг dima', 'Дима'], ['Дима telegram', 'Дима'], ['Slavko', 'Slavko'], ['Инструктор', 'Инструктор'], ['Инстинкт', 'Инстинкт'], ['Outgun', 'Outgun']];
let bad = 0; const no = (m, x) => { bad++; console.log('  ✗ ' + m + ': ' + JSON.stringify(x)); };
for (const w of BAD) if (!hasBad(w)) no('пропущено', w);
for (const w of GOOD) if (hasBad(w)) no('закрыто зря', w);
for (const [x, y] of CUT) if (cleanName(x, 0) !== y) no('контакт', [x, cleanName(x, 0), y]);
console.log(`names-test: ${BAD.length + GOOD.length + CUT.length - bad} прошло, ${bad} упало`); process.exit(bad ? 1 : 0);
