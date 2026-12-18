// Oʻzbekcha (Uzbek, Latin) texts of /uz/about (api/_lib/routes/about.js foreignAbout). Numbers come from YouTube and the
// site's own lists: {title} {handle} {since} {count} {subs} {views} {today} {games} {quizzes} {tools} {top} {lead} {n}.
// faq: [question, answer, need] — need 'ch' = only with channel stats, 'top' = only with the list of channel games.
// The moderation and child-safety rules are the owner's text: shown in Russian below safetyNote, never translated here.
export default {
  home: 'Bosh sahifa',
  crumb: 'dan4ik37 kim',
  title: 'dan4ik37 (Denchik37) kim — yutuber va strimer | dan4ik37',
  h1: 'dan4ik37 (Denchik37) kim va saytda nimalar bor',
  lead: 'dan4ik37 («Denchik37» deb oʻqiladi) — rus tilida gapiradigan yutuber va strimer, {title} ({handle}) oʻyin YouTube kanalining muallifi.',
  leadStats: 'Kanal {since} dan beri ishlaydi: {count} ta video, {subs} obunachi va {views} koʻrish ({today} holatiga YouTube maʼlumotlari).',
  fYt: 'YouTube kanali',
  fSince: 'Kanal ochilgan sana',
  fVideos: 'Videolar',
  fSubs: 'Obunachilar',
  fViews: 'Koʻrishlar',
  fStreams: 'Strimlar',
  fSite: 'Sayt',
  fSiteT: 'chat, doʻstlar bilan oʻyinlar, barcha videolar',
  playsH: 'U nimalarni oʻynaydi',
  playsT: 'Kanaldagi barcha {n} ta video nomlaridan olingan mavzular (videolarning oʻzi rus tilida):',
  findH: 'dan4ik37 ni qayerdan topish mumkin',
  siteH: 'Sayt haqida',
  siteT: 'www.dan4ik37.com — kanal muallifi Denchik37 ning sayti. Bu yerda uning videolari va strimlari jamlangan, yana YouTubeda yoʻq narsalar ham bor: yolgʻiz, bot bilan yoki havola orqali doʻst bilan oʻynash mumkin boʻlgan {games} ta brauzer oʻyini, {quizzes} ta test, oʻyinchilar uchun {tools} ta vosita, maqola va qoʻllanmalar bilan forum, tomoshabinlar video mavzularini taklif qiladigan «Video gʻoyalari» va jonli chat. Hammasi bepul, aksariyat boʻlimlar roʻyxatdan oʻtmasdan ishlaydi.',
  // [href ({P} = language prefix), link text, rest of the line]; links without {P} lead to Russian sections
  siteList: [
    ['{P}/games', 'Doʻstlar bilan onlayn oʻyinlar', ' — kun soʻzi bilan «5 harf», Dengiz jangi, Shashka va boshqalar, havola orqali, roʻyxatdan oʻtmasdan.'],
    ['{P}/studio', 'Oʻyinlar Studiyasi', ' — shablon asosida yoki sunʼiy intellekt bilan oʻz oʻyiningni yarat, kodsiz.'],
    ['{P}/articles', 'Maqolalar', ' — Rustdagi oʻz oʻyin dvigatelimiz qanday ishlaydi, oʻyinlar boʻyicha qoʻllanmalar, oʻz rejimingni yaratish.'],
    ['{P}/chat', 'Jonli chat', ' — saytning umumiy chati va Twitch chati, faollik uchun daraja va XP.'],
    ['/quiz', 'Testlar', ' — sen Minecraftning qaysi mobisan, FNAF va Robloxning qaysi qahramonisan (rus tilida).'],
  ],
  howH: 'Oʻyinlar va vositalar qanday yaratilgan',
  how: [
    'Oʻyinlar, testlar va vositalar aynan shu sayt uchun yozilgan va toʻgʻridan-toʻgʻri brauzerda ochiladi — telefonda ham, kompyuterda ham, hech narsa oʻrnatish shart emas.',
    'Oʻyin qoidalari har qanday qurilmada bir xil: oʻyin doimiy qadam bilan hisoblanadi, shuning uchun kuchsiz telefon ham, kuchli kompyuter ham aynan bir xil qonunlar boʻyicha oʻynaydi — faqat tasvir sifati oʻzgaradi.',
    'Rekordlarni server tekshiradi: har bir oʻyinda bir raund uchun ochko chegarasi bor, shuning uchun yetakchilar jadvalida soxta natijalar yoʻq. Sotib olinadigan hech narsa reytinglarda, turnirlarda va testlarda ustunlik bermaydi.',
    'Grafika va fizika uchun erkin litsenziyali ochiq kutubxonalar ishlatiladi (masalan, three.js va Rapier).',
    'Saytning katta 3D oʻyinlari uchun Rust tilida yangi dvigatel yaratyapmiz: bitta kod ham kompyuter dasturi sifatida, ham WebAssembly orqali brauzerda ishlaydi. Birinchi yigʻma — ustida yurish va qazish mumkin boʻlgan sayyora.',
  ],
  safetyNote: 'Moderatsiya va bolalar xavfsizligi. Bu sayt egasining qoidalari; ular faqat rus tilida eʼlon qilingan:',
  contactH: 'Qanday bogʻlanish mumkin',
  contact: [
    'Reklama, hamkorlik, maʼlumotlar va xaridlar boʻyicha savollar — dan4ik37k@gmail.com pochtasi (rekvizitlar rus tilida /contacts sahifasida).',
    'Video mavzusini «Video gʻoyalari»da taklif qil, oʻyinlarni forumda muhokama qil, sayt chatida va Twitchdagi strimlarda suhbatlash.',
    'Saytda xato topdingmi? Pochtaga yoki chatga sahifa manzilini va nima boʻlganini yoz.',
  ],
  faqH: 'Koʻp beriladigan savollar',
  faq: [
    ['dan4ik37 kim?', '{lead}'],
    ['dan4ik37 nikneymi qanday oʻqiladi?', '«Denchik37»: 4 raqami rus tilidagi «ch» harfi oʻrnida, niklarda koʻp shunday qilinadi.'],
    ['dan4ik37 ning nechta obunachisi bor?', '{title} YouTube kanalida {subs} obunachi va {views} koʻrish bor ({today} holatiga).', 'ch'],
    ['dan4ik37 qanday oʻyinlarni oʻynaydi?', 'Kanaldagi videolarning aksariyati shu oʻyinlar haqida: {top}. Yana horror, indi oʻyinlar va strimlardagi lahzalar bilan Shorts videolar.', 'top'],
    ['dan4ik37 qayerda strim qiladi?', 'Jonli efirlar — Twitchda (twitch.tv/dan4ik37), videolar va Shorts — YouTubeda, kliplar — TikTokda. Eʼlonlar — Telegram va VKda.'],
    ['dan4ik37 kanalni qachon ochgan?', 'YouTube kanali {since} da yaratilgan.', 'ch'],
    ['dan4ik37 bilan qanday bogʻlanish mumkin?', 'Reklama va hamkorlik boʻyicha — dan4ik37k@gmail.com pochtasi. Suhbatlashish uchun — www.dan4ik37.com saytidagi chat va strimlar.'],
  ],
};
