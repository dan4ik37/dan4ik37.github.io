// js/site/links.js — адреса канала и соцсетей в ОДНОМ месте (Node и браузер). Сменилось имя канала — правим здесь.
// Канал — только по постоянному id, никогда по имени @…: имя владелец может сменить (22.12.2026 так и вышло), id остаётся навсегда.
export const SITE = 'https://www.dan4ik37.com';
export const CHANNEL_ID = 'UCztYAfPrieiG6kI93yE-Hdg';
export const UPLOADS_ID = 'UU' + CHANNEL_ID.slice(2);
export const YT_HANDLE = '@dan4ik37';   // только показать
export const YT_URL = 'https://www.youtube.com/channel/' + CHANNEL_ID;
export const YT_SUB_URL = YT_URL + '?sub_confirmation=1';
export const YT_LIVE_URL = YT_URL + '/streams';
export const RSS_URL = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL_ID;
export const TWITCH = 'https://www.twitch.tv/dan4ik37';
export const DISCORD = 'https://discord.gg/Z2Thp46WvR';
export const TELEGRAM = 'https://t.me/+LE25p4pQojkyYjli';
export const VK = 'https://vk.com/dan4ik37';
export const VK_VIDEO = 'https://m.vkvideo.ru/@dan4ik37';
export const TIKTOK = 'https://www.tiktok.com/@.dan4ik37';
export const DONATE = 'https://www.donationalerts.com/r/dan4ik37';
// Соцсети по порядку: имя, адрес, значок (js/site/icons.js)
export const SOCIAL = [
  { name: 'YouTube', href: YT_URL, icon: 'youtube' },
  { name: 'Twitch', href: TWITCH, icon: 'twitch' },
  { name: 'Telegram', href: TELEGRAM, icon: 'telegram' },
  { name: 'Discord', href: DISCORD, icon: 'discord' },
  { name: 'ВКонтакте', href: VK, icon: 'vk' },
  { name: 'TikTok', href: TIKTOK, icon: 'tiktok' },
  { name: 'VK Видео', href: VK_VIDEO, icon: 'video' },
];
