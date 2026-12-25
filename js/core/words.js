// ═══ D37Words — плохие слова: ОДИН список на весь сайт (правило «всё общее», 25.12) ═══
// До этого своя копия была у телефона, миров, «Крокодила», Кубомира, карты и io-игр, и каждая ловила своё.
//   D37Words.mask(text)       чат и любой текст: слово с матом закрыто звёздочками, остальное как было
//   D37Words.hasBad(name)     имя (игрок, комната, точка на карте): список строже, и слово, разбитое пробелами, — тоже
//   D37Words.noContacts(s)    имя без ссылок, телефонов, @ников и мессенджеров
// Движок держит тот же список и те же шаги: d37-net bad_words.txt и names.rs — менять вместе. Проверка: scripts/names-test.cjs
(function(root){
  'use strict';
  // Без «просмотра назад» ((?<!…)) — его не понимает Safari до 16.4, и весь файл не загрузился бы
  const TEXT = [   // мат — закрыт везде
    /(?:^|[^\p{L}])(?:на|по|о|от|за|вы|до|из|раз|рас|недо|пере|при|ни|одно|полу)?ху[йеёяюи]/u, /п[иеё]зд/u, /(?:^|[^\p{L}])бля(?!х)/u,
    /(?:^|[^\p{L}])(?:за|на|вы|у|от|по|до|про|раз|рас|съ|подъ|из|изъ|при|пере|недо)?[её]б(?:а|ал|ан|ат|ут|ну|ло|ли|л|ы|ош|уч|ен|ис|ыв|ыр|ет|ёт)/u,
    /(?:^|[^\p{L}])[её]б(?!\p{L})/u, /(?:^|[^\p{L}])сук(?:а+|и|е|у|ой|ин|ам)(?!\p{L})/u, /муда[кч]|мудил/u, /(?:^|[^и])пид[ао]р|педик(?!юр)/u, /г[ао]нд[ао]н/u, /шлюх/u, /залуп/u, /дроч/u,
    /(?:^|[^\p{L}])д[ао]лб[ао][её]б/u,
  ];
  const NAME = [   // в разговоре можно, в имени — нет
    /(?:^|[^\p{L}])х[еэ]р(?:[ауоыи]|ня)?(?!\p{L})/u, /сперм/u, /порн/u, /секс/u, /(?:^|[^\p{L}])жоп/u,
  ];
  const LATIN = [   // тоже только в именах; по буквам, как написано
    /f+u+c+k/, /sh[i1]t/, /n[i1]gg/, /b[i1]tch/, /p[o0]rn/, /(?:^|[^a-z])sex/, /d[i1]ck/, /puss/, /wh[o0]re/, /(?:^|[^a-z])cum(?![a-z])/,
  ];
  const one = l => new RegExp(l.map(r => '(?:' + r.source + ')').join('|'), 'u');
  const RE_TEXT = one(TEXT), RE_NAME = one(TEXT.concat(NAME)), RE_LATIN = one(LATIN);
  // похожие знаки. Второй ряд — только рядом с русскими буквами: Xue — имя, а «Кe6» и «E6» — ход в шахматах
  const LOOK = { a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', x: 'х', y: 'у', k: 'к', m: 'м', t: 'т', h: 'н', b: 'в', '3': 'з', '0': 'о', '@': 'а', 'ё': 'е' };
  const NEAR = { z: 'з', i: 'и', u: 'у' }, DIGIT = { '6': 'б', '4': 'ч' };   // буквы: в этом слове есть русские; цифры: сразу за ней русская
  const RU = /[а-яё]/;
  const INVIS = /[\u0000-\u0008\u000e-\u001f\u007f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;
  function russian(word){
    const c = [...word], ru = RU.test(word);
    return c.map((ch, i) => LOOK[ch] || (ru && NEAR[ch]) || (DIGIT[ch] && RU.test(c[i + 1] || '') ? DIGIT[ch] : ch)).join('');
  }
  // как есть; повторы от трёх — в одну букву (puuussy); все повторы — в одну (сууука)
  const found = (re, t) => re.test(t) || re.test(t.replace(/(.)\1{2,}/gu, '$1')) || re.test(t.replace(/(.)\1+/gu, '$1'));
  const low = t => String(t == null ? '' : t).replace(INVIS, '').toLowerCase();

  function hasBad(name){
    const raw = low(name), ru = raw.split(/(\s+)/).map(russian).join('');
    const both = (re, t) => found(re, t) || found(re, t.replace(/[\s._\-*]+/g, ''));
    return both(RE_LATIN, raw) || both(RE_NAME, ru);
  }
  function mask(text){
    return String(text == null ? '' : text).replace(/\S+/gu, w => {
      const t = russian(low(w));
      // «п.и.з.д.а»: знаки между буквами убираем, только если между ними по одной букве («тип-издание» — два слова)
      const bad = found(RE_TEXT, t) || (/^(?:\p{L}[._\-*]+){2,}\p{L}[^\p{L}]*$/u.test(t) && found(RE_TEXT, t.replace(/[._\-*]+/g, '')));
      return bad ? '*'.repeat(Math.min(6, w.length)) : w;
    });
  }
  // Название мессенджера — только отдельным словом и вместе с тем, что за ним («vk anya»): «Slavko» и «Инструктор» — имена
  function noContacts(s){
    return String(s == null ? '' : s).replace(/(?:https?:\/\/|www\.)\S*/giu, ' ')
      .replace(/\S+\.(?:ru|com|net|org|io|me|gg|tk|su|рф|kz|xyz|app|tv|by|ua|info|site|online|link)(?![\p{L}\p{N}])\S*/giu, ' ')
      .replace(/(?:^|\s)[@#]\S+/gu, ' ').replace(/\d[\d\s\-()+.]{4,}\d/gu, ' ')
      .replace(/(^|[^\p{L}\p{N}])(?:t\.me|tg|telegram|discord|vk|insta|instagram|whatsapp|тг|вк|телеграм+|телега|вотсап|дискорд|инста|инстаграм+)(?![\p{L}\p{N}])[\s:._\-/]*\S*/giu, '$1 ');
  }
  root.D37Words = { hasBad, mask, noContacts };
})(typeof window !== 'undefined' ? window : globalThis);
