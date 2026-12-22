// Azerbaijani texts of /az/about (api/_lib/routes/about.js foreignAbout). Numbers come from YouTube and the site's own lists:
// {title} {handle} {since} {count} {subs} {views} {today} {games} {quizzes} {tools} {top} {lead} {n}.
// faq: [question, answer, need] — need 'ch' = only with channel stats, 'top' = only with the list of channel games.
// The moderation and child-safety rules are the owner's text: shown in Russian below safetyNote, never translated here.
export default {
  home: 'Ana səhifə',
  crumb: 'dan4ik37 kimdir',
  title: 'dan4ik37 (Denchik37) kimdir — YouTuber və strimçi | dan4ik37',
  h1: 'dan4ik37 (Denchik37) kimdir və saytda nə var',
  lead: 'dan4ik37 («Denchik37» oxunur) rusdilli YouTuber və strimçidir, {title} ({handle}) oyun YouTube kanalının müəllifidir.',
  leadStats: 'Kanal {since} tarixindən fəaliyyət göstərir: {count} video, {subs} abunəçi və {views} baxış ({today} tarixinə YouTube məlumatları).',
  fYt: 'YouTube kanalı',
  fSince: 'YouTube-da',
  fVideos: 'Videolar',
  fSubs: 'Abunəçilər',
  fViews: 'Baxışlar',
  fStreams: 'Yayımlar',
  fSite: 'Sayt',
  fSiteT: 'çat, dostlarla oyunlar, bütün videolar',
  playsH: 'Nə oynayır',
  playsT: 'Kanaldakı bütün {n} videonun adlarında rast gəlinən mövzular (videoların özü rus dilindədir):',
  findH: 'dan4ik37-ni harada tapmaq olar',
  siteH: 'Sayt haqqında',
  siteT: 'www.dan4ik37.com kanalın müəllifi Denchik37-nin saytıdır. Burada onun videoları və yayımları, həm də YouTube-da olmayan şeylər var: tək, bota qarşı və ya dostla link ilə oynanan {games} brauzer oyunu, {quizzes} test, oyunçular üçün {tools} alət, məqalə və bələdçilərlə forum, tamaşaçıların video mövzusu təklif etdiyi «Video ideyaları» və canlı çat. Hər şey pulsuzdur, bölmələrin çoxu hesabsız işləyir.',
  // [href ({P} = language prefix), link text, rest of the line]; links without {P} lead to Russian sections
  siteList: [
    ['{P}/games', 'Dostlarla onlayn oyunlar', ' — günün sözü ilə «5 hərf», Dəniz döyüşü, Dama və başqaları, qeydiyyatsız, link ilə.'],
    ['{P}/studio', 'Oyun Studiyası', ' — şablonla və ya süni intellektlə öz oyununu yarat, kod lazım deyil.'],
    ['{P}/articles', 'Məqalələr', ' — Rust dilində öz oyun mühərrikimiz necə işləyir, oyun bələdçiləri, öz rejimini yaratmaq.'],
    ['{P}/chat', 'Canlı çat', ' — saytın çatı və Twitch çatı, aktivlik üçün səviyyə və XP.'],
    ['/quiz', 'Testlər', ' — sən hansı Minecraft mobusan, FNAF və Roblox-dan kimsən (rus dilində).'],
  ],
  howH: 'Oyunlar və alətlər necə hazırlanıb',
  how: [
    'Oyunlar, testlər və alətlər bu sayt üçün yazılıb və birbaşa brauzerdə açılır — telefonda da, kompüterdə də, heç nə quraşdırmaq lazım deyil.',
    'Qaydalar hər cihazda eynidir: oyun sabit addımla irəliləyir, ona görə zəif telefon da, güclü kompüter də tam eyni qanunlarla oynayır — yalnız şəklin keyfiyyəti dəyişir.',
    'Xalları server yoxlayır: hər oyunda bir raund üçün xal həddi var, ona görə rekord cədvəllərində şişirdilmiş nəticə olmur. Pulla alınan heç nə reytinqdə, turnirlərdə və testlərdə üstünlük vermir.',
    'Qrafika və fizika açıq lisenziyalı açıq kitabxanalarla işləyir (məsələn, three.js və Rapier).',
    'Saytın böyük 3D oyunları üçün Rust dilində yeni mühərrik qururuq: eyni kod həm kompüter proqramı kimi, həm də WebAssembly ilə brauzerdə işləyir. İlk versiya — üstündə gəzib qaza bildiyin planetdir.',
  ],
  safetyNote: 'Moderasiya və uşaqların təhlükəsizliyi. Bunlar sayt sahibinin qaydalarıdır; yalnız rus dilində dərc olunub:',
  contactH: 'Necə əlaqə saxlamaq olar',
  contact: [
    'Reklam, əməkdaşlıq, məlumat və alışlarla bağlı suallar — dan4ik37k@gmail.com ünvanına yaz (əlaqə səhifəsi rus dilindədir: /contacts).',
    'Video mövzusunu «Video ideyaları»nda təklif et, oyunları forumda müzakirə et, saytın çatında və Twitch yayımlarında söhbət et.',
    'Saytda xəta tapdın? Səhifənin ünvanını və nə baş verdiyini e-poçta və ya çata yaz.',
  ],
  faqH: 'Suallar və cavablar',
  faq: [
    ['dan4ik37 kimdir?', '{lead}'],
    ['dan4ik37 nikini necə oxumaq lazımdır?', '«Denchik37»: nikdəki 4 rəqəmi rus «ч» hərfini əvəz edir, niklərdə bu, adi haldır.'],
    ['dan4ik37-nin neçə abunəçisi var?', '{title} YouTube kanalının {subs} abunəçisi və {views} baxışı var ({today} tarixinə).', 'ch'],
    ['dan4ik37 hansı oyunları oynayır?', 'Kanaldakı videoların çoxu bunlar haqqındadır: {top}. Həmçinin qorxu oyunları, indi oyunlar və yayımlardan anlar olan Shorts.', 'top'],
    ['dan4ik37 harada yayım edir?', 'Canlı yayımlar Twitch-dədir (twitch.tv/dan4ik37), videolar və Shorts — YouTube-da, kliplər — TikTok-da. Elanlar Telegram və VK-da olur.'],
    ['dan4ik37 kanalı nə vaxt açıb?', 'YouTube kanalı {since} tarixində yaradılıb.', 'ch'],
    ['dan4ik37 ilə necə əlaqə saxlamaq olar?', 'Reklam və əməkdaşlıq üçün — dan4ik37k@gmail.com. Söhbət üçün — www.dan4ik37.com saytındakı çat və yayımlar.'],
  ],
};
