// api/pages.js — одна функция на несколько серверных страниц (rewrites в vercel.json → ?page=…).
// Зачем: тариф Vercel Hobby — не больше 12 серверных функций на проект; каждая страница отдельным
// файлом в api/ = отдельная функция, на 13-й выкладка падала. Сами страницы — api/_lib/routes/*.js
// (в _lib — не функции). Новая серверная страница → файл в routes + строка в ROUTES + rewrite.
import videos from './_lib/routes/videos.js';
import topic from './_lib/routes/topic.js';
import history from './_lib/routes/history.js';
import nick from './_lib/routes/nick.js';
import ids from './_lib/routes/ids.js';
import reklama from './_lib/routes/reklama.js';
import vip from './_lib/routes/vip.js';
import fonts from './_lib/routes/fonts.js';
import cps from './_lib/routes/cps.js';
import about from './_lib/routes/about.js';
import feed from './_lib/routes/feed.js';
import live from './_lib/routes/live.js';      // 🔴 эфиры для героя главной /api/live (YouTube идёт/запланирован, Twitch; кэш 3 мин)
import vstats from './_lib/routes/vstats.js';     // 👍 «Лайк на YouTube»: свежие цифры одного ролика /api/vstats?id= (кэш 10 мин)
import ytcomments from './_lib/routes/ytcomments.js';   // 💬 комментарии с YouTube /api/ytcomments?id=[&parent=] (ключ сайта, кэш 10 мин)
import top from './_lib/routes/top.js';
import quiz from './_lib/routes/quiz.js';
import wheel from './_lib/routes/wheel.js';
import random from './_lib/routes/random.js';
import typing from './_lib/routes/typing.js';
import ugc from './_lib/routes/ugc.js';
import shop from './_lib/routes/shop.js';
import legal from './_lib/routes/legal.js';
import invite from './_lib/routes/invite.js';
import adgo, { geo } from './_lib/routes/adgo.js';   // реклама за 💎: переход /go/<id> и страна /api/geo
import adsterms from './_lib/routes/adterms.js';     // реклама за 💎: правила для рекламодателей /ads-terms
import ref from './_lib/routes/ref.js';               // 👥 приглашение друга /r/<код>
import oauth from './_lib/routes/oauth.js';          // вход через VK ID, Яндекс ID, Telegram: /auth/<p>/start|callback, /api/oauth
import applogin from './_lib/routes/applogin.js';     // вход в лаунчер аккаунтом сайта
import raid from './_lib/routes/raid.js';            // набеги: POST /api/raid — сервер пересчитывает бой и засчитывает итог
import forum from './_lib/routes/forum.js';          // форум /forum, /forum/t/<метка>, /forum/<id>-<slug>, IndexNow /api/forum-ping и идеи /ideas, /ideas/<id>
import diag from './_lib/routes/diag.js';            // мониторинг: POST /api/diag — отчёты браузеров об ошибках сайта (ops.sql, docs/OPS.md)
import photo from './_lib/routes/photo.js';          // 🖼 «Фоторедактор онлайн» /tools/photo — для поиска; сам редактор — раздел /photo
import news from './_lib/routes/news.js';            // 📰 «Что нового» /news, /news/<slug>, /news/rss.xml — записи из api/_lib/news-posts.js
import articles from './_lib/routes/articles.js';   // 📚 статьи /articles, /<lang>/articles/<slug> — api/_lib/articles.js + i18n/<lang>/
import map from './_lib/routes/sitemap-page.js';     // /sitemap — карта сайта для людей (все разделы, открытые поиску)
import { turnCred, extCheck, rtTurn } from './_lib/routes/ds2.js';   // T-167: пароли TURN Cloudflare /api/turn-cred (выключено без ключей) и проверка картинок сообществ /api/ext-check; /api/turn — пароли TURN нашего посредника через свой адрес (CORS)

const ROUTES = { videos, topic, history, nick, ids, reklama, vip, fonts, cps, about, feed, live, vstats, ytcomments, top, quiz, wheel, random, typing, ugc,
  shop, terms: legal, refund: legal, contacts: legal, invite, go: adgo, geo, adsterms, raid, oauth, applogin, r: ref, forum, ideas: forum, forumping: forum, photo, map, news, articles, turncred: turnCred, extcheck: extCheck, diag, rtturn: rtTurn };   // raid — набеги

export default function handler(req, res) {
  const route = ROUTES[String(req.query.page || '')];
  if (!route) { res.status(404).send('Not found'); return; }
  return route(req, res);
}
