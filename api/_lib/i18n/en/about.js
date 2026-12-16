// English texts of /en/about (api/_lib/routes/about.js foreignAbout). Numbers come from YouTube and the site's own lists:
// {title} {handle} {since} {count} {subs} {views} {today} {games} {quizzes} {tools} {top} {lead} {n}.
// faq: [question, answer, need] — need 'ch' = only with channel stats, 'top' = only with the list of channel games.
// The moderation and child-safety rules are the owner's text: shown in Russian below safetyNote, never translated here.
export default {
  home: 'Home',
  crumb: 'Who is dan4ik37',
  title: 'Who is dan4ik37 (Denchik37) — YouTuber and streamer | dan4ik37',
  h1: 'Who is dan4ik37 (Denchik37) and what is on the site',
  lead: 'dan4ik37 (read “Denchik37”) is a Russian-speaking YouTuber and streamer, the author of the gaming YouTube channel {title} ({handle}).',
  leadStats: 'The channel has been running since {since}: {count} videos, {subs} subscribers and {views} views (YouTube data as of {today}).',
  fYt: 'YouTube channel',
  fSince: 'On YouTube since',
  fVideos: 'Videos',
  fSubs: 'Subscribers',
  fViews: 'Views',
  fStreams: 'Streams',
  fSite: 'Website',
  fSiteT: 'chat, games with friends, all the videos',
  playsH: 'What he plays',
  playsT: 'Topics found in the titles of all {n} videos on the channel (the videos themselves are in Russian):',
  findH: 'Where to find dan4ik37',
  siteH: 'About the site',
  siteT: 'www.dan4ik37.com is the site of Denchik37, the channel’s author. It collects his videos and streams, plus things YouTube does not have: {games} browser games you can play alone, against a bot or with a friend by link, {quizzes} quizzes, {tools} tools for gamers, a forum with articles and guides, “Video ideas” where viewers suggest video topics, and a live chat. Everything is free, and most sections work without an account.',
  // [href ({P} = language prefix), link text, rest of the line]; links without {P} lead to Russian sections
  siteList: [
    ['{P}/games', 'Online games with friends', ' — 5 Letters with a word of the day, Battleship, Checkers and more, by link without sign-up.'],
    ['{P}/studio', 'Game Studio', ' — make your own game from a template or with AI, no code needed.'],
    ['{P}/articles', 'Articles', ' — how our own Rust game engine works, game guides, making a mode.'],
    ['{P}/chat', 'Live chat', ' — the site’s chat and the Twitch chat, levels and XP for activity.'],
    ['/quiz', 'Quizzes', ' — which Minecraft mob are you, which FNAF or Roblox character are you (in Russian).'],
  ],
  howH: 'How the games and tools are made',
  how: [
    'The games, quizzes and tools are written for this site and open right in the browser — on a phone and on a computer, nothing to install.',
    'The rules are the same on any device: the game advances with a fixed step, so a weak phone and a powerful computer play by exactly the same laws — only the picture quality changes.',
    'Scores are checked by the server: every game has a points limit per round, so the leaderboards have no inflated results. Nothing you can buy gives an edge in rankings, tournaments or quizzes.',
    'Graphics and physics use open libraries with permissive licenses (for example three.js and Rapier).',
    'For the site’s big 3D games we are building a new engine in Rust: the same code runs as a desktop program and in the browser through WebAssembly. The first build is a planet you can walk on and dig.',
  ],
  safetyNote: 'Moderation and child safety. These are the site owner’s rules; they are published in Russian only:',
  contactH: 'How to get in touch',
  contact: [
    'Advertising, collaboration, questions about data and purchases — email dan4ik37k@gmail.com (contact details page in Russian: /contacts).',
    'Suggest a video topic in “Video ideas”, discuss games on the forum, chat in the site chat and on the Twitch streams.',
    'Found a bug on the site? Write to the email or the chat with the page address and what happened.',
  ],
  faqH: 'FAQ',
  faq: [
    ['Who is dan4ik37?', '{lead}'],
    ['How do you read the nickname dan4ik37?', '“Denchik37”: the digit 4 stands for the Russian letter “ch”, as is common in nicknames.'],
    ['How many subscribers does dan4ik37 have?', 'The YouTube channel {title} has {subs} subscribers and {views} views (as of {today}).', 'ch'],
    ['What games does dan4ik37 play?', 'Most videos on the channel are about: {top}. Also horror, indie games and Shorts with moments from the streams.', 'top'],
    ['Where does dan4ik37 stream?', 'Live streams are on Twitch (twitch.tv/dan4ik37), videos and Shorts on YouTube, clips on TikTok. Announcements go to Telegram and VK.'],
    ['When did dan4ik37 start the channel?', 'The YouTube channel was created on {since}.', 'ch'],
    ['How can I contact dan4ik37?', 'For advertising and collaboration — email dan4ik37k@gmail.com. To chat — the chat on www.dan4ik37.com and the streams.'],
  ],
};
