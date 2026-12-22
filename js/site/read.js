// js/site/read.js — страницы для чтения (новости, статьи): «Поделиться» и полоска «сколько прочитано». Без него страница целая.
import { onAction, toast } from './kit.js';

const D = document, link = () => D.querySelector('link[rel="canonical"]')?.href || location.href;
onAction('share', async () => {
  const data = { title: D.querySelector('h1')?.textContent || D.title, url: link() };
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share(data); } catch (e) {} return; }   // телефон: своё окно; закрыл — не ошибка
  try { await navigator.clipboard.writeText(data.url); toast('Ссылка скопирована', { kind: 'ok' }); }
  catch (e) { toast('Скопируй адрес из строки браузера', { kind: 'bad' }); }
});
D.querySelectorAll('[data-action="share"]').forEach(b => { b.hidden = false; });

const bar = D.querySelector('#rdBar i'), text = D.querySelector('.rd-body');
if (bar && text) {
  let t = 0;
  const draw = () => { t = 0; const r = text.getBoundingClientRect(), way = r.height - innerHeight * .6; bar.style.transform = `scaleX(${Math.max(0, Math.min(1, way > 0 ? (innerHeight * .4 - r.top) / way : r.top < innerHeight * .4 ? 1 : 0))})`; };
  addEventListener('scroll', () => { t ||= requestAnimationFrame(draw); }, { passive: true });
  draw();
}
