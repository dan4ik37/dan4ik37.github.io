// api/_lib/i18n/next.js — joins the string parts of the new site (next-<piece>.js) with the old dictionaries ui.js and spa.js.
import ru from './ru/index.js';
import { HOME_CARDS, HOME_READS } from '../home-picks.js';
export function mergeParts(ui, spa, parts) {
  const join = k => Object.assign({}, ...parts.map(p => p[k] || {}));
  return { ui: { ...ui, ...join('ui') }, spa: { texts: { ...spa.texts, ...join('spa') }, patterns: [...parts.flatMap(p => p.patterns || []), ...(spa.patterns || [])], skip: [...(spa.skip || []), ...parts.flatMap(p => p.skip || [])] } };
}

// The home page (index.html) prints the Russian titles of picked articles (scripts/make-home.mjs); in another language the app
// swaps them for the titles of the translated articles, so nobody types them twice.
export function homeReads(articles) {
  const spa = {};
  for (const slug of [...HOME_CARDS, ...HOME_READS]) {
    const a = ru.articles[slug], b = articles[slug]; if (!a || !b) continue;
    spa[a.title] = b.title;
    if (!HOME_CARDS.includes(slug)) continue;   // текст под заголовком печатают только карточки
    const x = a.lead || a.description, y = b.lead || b.description; if (x && y) spa[x] = y;
  }
  return { spa };
}
