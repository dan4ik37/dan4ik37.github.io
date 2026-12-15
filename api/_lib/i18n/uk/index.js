// Українська (4-та мова, перевірка «додати мову = одна тека + один рядок», docs/I18N.md): рядки інтерфейсу + перекладені статті.
// Решти статей українською поки немає — для них немає сторінки, hreflang і рядка в sitemap; посилання ведуть на російську версію.
import ui from './ui.js';
import a1 from './a-svoy-dvizhok-na-rust.js';
import a5 from './a-5-bukv-strategiya.js';
import a8 from './a-svoy-rezhim-v-studii.js';

export default { ui, articles: { 'svoy-dvizhok-na-rust': a1, '5-bukv-strategiya': a5, 'svoy-rezhim-v-studii': a8 } };
