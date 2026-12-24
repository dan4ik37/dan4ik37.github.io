// api/_lib/home-picks.js — что стоит на главной: игры и чтение. Выбирает человек, а не счётчик.
// Поменял — node scripts/make-home.mjs (карточки) и node scripts/make-i18n.mjs (названия статей на других языках).
export const HOME_MODES = [
  { href: '/hub/mode/e-play', title: 'Планета D37', art: '/img/hub/face/planet.webp', w: 960, h: 540, alt: 'Игрок на планете D37 смотрит на снежные горы за лесом',
    text: 'Круглый мир, который можно обойти пешком: копай, руби лес, мастерь и строй, спускайся под землю и выходи к морю. Один или вместе с друзьями.', meta: ['На нашем движке'] },
  { href: '/hub/mode/e-kolesoboy', title: 'Колесобой', art: '/img/hub/face/kolesoboy.webp', w: 960, h: 540, alt: 'Синяя машина «Кабан» рядом с огромным мячом, вдали красные ворота', tag: 'Пре-демо',
    text: 'Машины, мяч и ворота: с ботами или с друзьями в комнате.' },
  { href: '/hub/mode/e-pzh', title: 'Пж Зарегай 2', art: '/img/hub/face/pzh.webp', w: 960, h: 540, alt: 'Лесопилка: штабель брёвен, жёлтый кран и рука игрока с ножом', tag: 'Пре-демо',
    text: 'Раунды «заложи или обезвредь» с оружием. Пока один против ботов.' },
];
// Игры сайта: рисунок — img/hub/art/<id>.webp, color — его тон
export const HOME_GAMES = [
  { id: 'words', title: '5 букв', color: '#3fae5a', text: 'Одно слово на всех каждый день, шесть попыток.' },
  { id: 'chess', title: 'Шахматы', color: '#7a6fd6', text: 'С компьютером, вдвоём за одним экраном или с другом по ссылке.' },
  { id: 'kletochki', title: 'Клеточки', color: '#3fae5a', text: 'Ешь точки и тех, кто меньше. Не попадись тем, кто больше.' },
  { id: 'kubomir', title: 'Кубомир', color: '#4a9bd6', text: 'Свой мир из кубиков: руда, дом и первая ночь.' },
];
// Чтение: три карточки и список. Названия и день выхода на других языках — из переводов статей (scripts/make-updates.mjs → js/site/updates.js)
// третья статья видна на других языках вместо дневника разработки (он только по-русски)
export const HOME_CARDS = ['razrusheniya', 'derevo-ot-semechka', 'zhurnal-sobytiy'];
export const HOME_READS = ['svoy-dvizhok-na-rust', 'ot-unity-k-rust', 'kubomir-gaid', 'shahmaty-gaid', 'igry-dlya-strima', 'svoy-rezhim-v-studii'];
