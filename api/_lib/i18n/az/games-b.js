// az texts of the /az/games/<id> pages (batch b). Same shape as api/_lib/games-seo.js; checked by scripts/i18n-test.mjs.
export default {
  "2048": {
    "name": "2048",
    "title": "2048 onlayn — pulsuz oyna, dostla yarışmaq da olar",
    "h1": "2048 onlayn",
    "description": "2048 oyununu onlayn pulsuz oyna: oxlar, WASD və ya telefonda sürüşdürmə. Yarış rejimi — link ilə dostla 3 dəqiqəyə kim daha çox xal yığacaq.",
    "lead": "Hamının tanıdığı başsındıran: plitələri sürüşdür, eyni rəqəmləri birləşdir və 2048-ə çatmağa çalış. Həm kompüterdə, həm telefonda oynanılır. Həyəcan istəyirsənsə, dostunu çağır: ikinizdə eyni plitələr olacaq və 3 dəqiqədə kimin daha yaxşı oynadığı bəlli olacaq.",
    "features": [
      "İdarəetmə: oxlar, WASD və ya sürüşdürmə",
      "Link ilə dostla «Yarış»: ikinizdə eyni yeni plitələr, 3 dəqiqə, çox xal yığan qalib gəlir",
      "Ən yaxşı nəticən yadda qalır və saytın rekord cədvəlinə düşür",
      "Qeydiyyatsız, oyun zamanı reklam yoxdur"
    ],
    "rules": [
      "Sahə 4×4-dür. Hər gedişdə bütün plitələr seçdiyin tərəfə sona qədər sürüşür.",
      "İki eyni plitə toqquşanda birləşib birinə çevrilir: 2 + 2 = 4, 4 + 4 = 8 və s.",
      "Hər birləşmə üçün yeni plitədəki rəqəm qədər xal verilir.",
      "Hər gedişdən sonra boş xanada yeni plitə — 2 və ya 4 — çıxır.",
      "Məqsəd 2048 plitəsini yığmaqdır. Gediş qalmayanda oyun bitir."
    ],
    "tips": [
      "Bir künc seç və ən böyük plitəni orada saxla — çarəsiz qalmasan, onu oradan tərpətmə.",
      "Əsasən iki-üç istiqamətdən istifadə et, dördüncüsünü isə yalnız başqa yol qalmayanda.",
      "«Öz» küncünün yanındakı sıranı azalan qaydada doldur: 1024, 512, 256… — belə birləşmələr zəncirvari gedir."
    ],
    "faq": [
      [
        "2048-i telefonda necə oynamaq olar?",
        "Barmağını sahədə istədiyin tərəfə sürüşdür — plitələr hərəkət edəcək. Heç nə yükləmək lazım deyil."
      ],
      [
        "2048-də dostla necə yarışmaq olar?",
        "«Yarış» düyməsini bas və dostuna link göndər. İkinizdə eyni yeni plitələr çıxacaq, 3 dəqiqədən sonra xallar müqayisə olunacaq."
      ],
      [
        "2048-dən sonra nə etməli?",
        "Davam edib 4096 və daha böyük plitələr yığa bilərsən — xallar artmağa davam edir."
      ]
    ],
    "controls": [
      "Oxlar və ya WASD — plitələri sürüşdürmək. Ctrl+Z — gedişi geri qaytarmaq.",
      "Sahədə istədiyin tərəfə sürüşdür."
    ],
    "score": [
      "2048 plitəsi yığılan kimi qələbə sayılır — sonra rekord üçün oynamağa davam edə bilərsən. Gedişi ikidən çox geri qaytardığın oyun rekordlara və təcrübəyə yazılmır.",
      "«Oyunlar» rekord cədvəli: ən çox xal — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol.",
      "«2048!» nailiyyəti — 2048 plitəsini yığmaq.",
      "Günün tapşırığı ola bilər: «2000+ xal yığ»."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "domino": {
    "name": "Domino",
    "title": "Domino onlayn — botlarla və dostlarla «Keçi», pulsuz",
    "h1": "Domino onlayn («Keçi»)",
    "description": "«Keçi» dominosu birbaşa brauzerdə: 2–4 oyunçu, botlarla və ya link ilə dostlarla onlayn. Bazar, «balıq», 51 və ya 101 xala qədər oyun. Pulsuz, qeydiyyatsız, telefonda və kompüterdə.",
    "lead": "Klassik həyət dominosu: daşları xalların sayına görə birləşdir, gediş olmayanda bazardan götür və öz daşlarını hamıdan əvvəl qurtar — onda rəqiblərin əlindəki bütün xallar sənindir. 51 (və ya 101) xalı birinci yığan qalib gəlir, ən az yığan isə «keçi» olur. Botlarla oyna və ya dostlarını çağır: bir masada dörd nəfərə qədər.",
    "features": [
      "28 daş, 2–4 oyunçu, hərəyə 7 daş",
      "Bazarla və ya bazarsız («blok»), 51 və ya 101 xala qədər oyun",
      "Botlar: sadə və hiyləgər — dostsuz da dərhal oynaya bilərsən",
      "Link ilə 4 nəfərə qədər onlayn, boş yerlər — botlar; çıxan oyunçunu bot əvəz edir",
      "Ədalətli paylama: gedişləri masanın sahibi yoxlayır, daşlar şifrələnmiş şəkildə ötürülür",
      "İki toxunuşla gediş: daşı seçdin — haraya qoyulacağı görünür; fikrini dəyişdin — «Ləğv et»"
    ],
    "rules": [
      "Hər kəsə 7 daş paylanır, qalanları «bazar»dır.",
      "İlk gedişi 1–1 cütü olan edir (heç kimdə yoxdursa — 2–2, 3–3 və s.).",
      "Gediş — zəncirin istənilən ucuna eyni sayda xalı olan daşı qoymaqdır. Cütlər eninə qoyulur.",
      "Gediş yoxdursa, uyğun daş tapana qədər bazardan bir-bir götür. Bazar boşdursa, gedişi ötür.",
      "Bütün daşlarını qoydun — raund sənindir: rəqiblərin əlindəki xalların cəmini alırsan.",
      "«Balıq» — heç kim gediş edə bilmir: raundu əlində ən az xal olan udur.",
      "Oyun 51 və ya 101 xala qədər gedir. Sonda ən az xalı olan «keçi» olur."
    ],
    "tips": [
      "Ağır daşları və cütləri tez qurtar — raundun sonunda onlar baha başa gəlir.",
      "Uclarda səndə çox olan rəqəmləri saxla — onda həmişə gediş edə biləcəksən.",
      "Rəqibin hansı rəqəmlərdə bazardan götürdüyünə fikir ver: onda o rəqəmlər yoxdur — ucları onlarla bağla."
    ],
    "faq": [
      [
        "Oyun niyə «Keçi» adlanır?",
        "Dominoda ən az xal yığana belə deyirlər: o, uduzur və «keçi» olur. Bu zarafatyana addır — həyətlərdə onilliklərdir belə oynayırlar."
      ],
      [
        "Dostlarla onlayn oynamaq olar?",
        "Bəli. «Dostlarla onlayn» düyməsini bas və link göndər: masada 4 nəfərə qədər, boş yerləri botlara vermək olar."
      ],
      [
        "Bazarsız oyunun fərqi nədir?",
        "Bazarsız oyunda artıq daşlar iştirak etmir: gediş yoxdursa, dərhal növbəni ötürürsən. Belə daha sürətli olur və «balıq» daha tez-tez çıxır."
      ],
      [
        "Qeydiyyat lazımdır?",
        "Yox. Hesabına yalnız qələbələr üçün XP və rekord cədvəlində yer istəyirsənsə daxil ol."
      ]
    ],
    "controls": [
      "Daşa, sonra zəncirin ucuna klik et (daş hər iki uca uyğundursa). ← → oxları ucu seçir, Enter — gediş, Esc — ləğv.",
      "Daşa toxun, sonra «Get» düyməsinə bas və ya daşa bir də toxun. Kənara toxunmaq — ləğv."
    ],
    "score": [
      "Raundu udan rəqiblərin əlindəki xalların cəmini alır. Oyun 51 və ya 101 xala qədər gedir.",
      "«Oyunlar» rekord cədvəli: botlarla oyunda ən çox xal — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "chess": {
    "name": "Şahmat",
    "title": "Şahmat onlayn pulsuz — kompüterlə, ikilikdə və link ilə dostla",
    "h1": "Şahmat onlayn",
    "description": "Şahmat birbaşa brauzerdə, qeydiyyatsız: üç səviyyəli kompüterlə, bir ekranda ikilikdə və ya link ilə dostla onlayn oyna. Bütün qaydalar: qala, keçidə vurma, piyadanın çevrilməsi, mat, pat və heç-heçə.",
    "lead": "Bütün qaydaları ilə klassik şahmat. Yeni öyrənirsənsə «Yeni başlayan»dan başla, ya da «Ustad»ı udmağa çalış. Gedişi geri qaytarmaq, taxtanı çevirmək, bir telefonda ikilikdə oynamaq və ya link ilə dostunu çağırmaq olar.",
    "features": [
      "Bütün qaydalar: qala, keçidə vurma, piyadanın çevrilməsi, şah, mat və pat",
      "50 gediş qaydası, üçqat təkrar və fiqur çatışmazlığı ilə heç-heçə",
      "Üç səviyyəli kompüter: Yeni başlayan, Həvəskar və Ustad",
      "Bir ekranda ikilikdə və link ilə dostla onlayn",
      "Mümkün gedişlərin, son gedişin və şahın işıqlandırılması; oyunun qeydi"
    ],
    "rules": [
      "İlk gedişi ağlar edir. Fiqura toxun — gedə biləcəyi xanalar işıqlanacaq, sonra xanaya toxun.",
      "Qala — şahın topa tərəf iki xana getməsidir (şah və top hələ tərpənməyibsə və xanalar vurulmursa).",
      "Son üfüqi xəttə çatan piyada seçiminə görə vəzirə, topa, filə və ya ata çevrilir.",
      "Mat — şaha şah elan olunub və qurtulmaq mümkün deyil: qələbə. Pat — gediş yoxdur, amma şah da yoxdur: heç-heçə."
    ],
    "tips": [
      "Oyunun əvvəlində mərkəzi piyadalarla tut, atları və filləri çıxar.",
      "Qalanı tez et — küncdəki şah təhlükəsizdir.",
      "Hər gedişdən əvvəl yoxla: fiquru vurulan yerdə qoymursan ki?"
    ],
    "faq": [
      [
        "Dostla onlayn şahmat necə oynamaq olar?",
        "«Dostla onlayn» düyməsini bas və link göndər. Sən ağlarla oynayırsan, dostun qaralarla; gedişlər avtomatik yoxlanılır."
      ],
      [
        "Kompüter nə qədər güclüdür?",
        "«Yeni başlayan» tez-tez səhv edir, «Həvəskar» möhkəm orta səviyyədir, «Ustad» variantları 4 yarımgediş irəli hesablayır."
      ],
      [
        "Gedişi geri qaytarmaq olar?",
        "Bəli, kompüterlə və bir ekranda ikilikdə oyunda «Gedişi geri qaytar» düyməsi var."
      ]
    ],
    "controls": [
      "Fiqura klik et — gedişləri işıqlanacaq, sonra xanaya. Esc — seçimi ləğv et.",
      "Fiqura, sonra xanaya toxun. Onlayn oyunda gediş əvvəlcə taxtada göstərilir: «✅ Get» və ya «↩ Ləğv»."
    ],
    "score": [
      "Rekord cədvəlinə «Ustad» səviyyəli kompüter üzərində qələbələr düşür. Kompüterə qarşı bir oyunda bir gedişi geri qaytarmaq olar; daha çox qaytarsan, oyun məşq oyununa çevrilir.",
      "«Oyunlar» rekord cədvəli: «Ustad» üzərində ən çox qələbə — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [
      "Əvvəlcə at və fili çıxar, vəziri sonra: tez çıxan vəzir yüngül fiqurlar üçün hədəfə çevrilir.",
      "Mövqe udulmuşdursa, fiqurları dəyiş: taxtada fiqur nə qədər az olsa, üstünlüyü mata çatdırmaq bir o qədər asandır."
    ],
    "faqMore": []
  },
  "arena": {
    "name": "Arena",
    "title": "Arena — dostla onlayn 1-ə 1 atışma, Brawl Stars kimi, pulsuz",
    "h1": "Arena: 1-ə 1 atışma",
    "description": "Real vaxtda 1-ə 1 brauzer atışması: qaç, kollarda gizlən, «super» yığ və rəqibini məğlub et. Üç səviyyəli bota qarşı və ya link ilə dostla onlayn — telefonda iki barmaqla.",
    "lead": "Qısa və dinamik təkbətək matçlar: əlində üç atışlıq blaster, içində görünmədiyin kollar, dərman qutuları və isabətlərlə yığılan «super» var. 5 qələbəni birinci yığan, ya da iki yarım dəqiqədə daha çox qələbəsi olan qalib gəlir. Saytın qarderobundakı öz personajınla oynayırsan.",
    "features": [
      "Real vaxtda 5 qələbəyə qədər 1-ə 1 matçlar",
      "Telefonda iki barmaqla idarəetmə: mobil atıcılardakı kimi qaçış və nişan",
      "Sığınacaq kollar, dərman qutuları, yelpik kimi «super» hücum",
      "Üç səviyyəli bot və link ilə dostla onlayn (telefonlar arasında birbaşa əlaqə)",
      "Qarderobdakı öz personajın — əlində blaster"
    ],
    "rules": [
      "Sol barmaq — qaçış (coystik toxunduğun yerdə çıxır). Kompüterdə — WASD və ya oxlar.",
      "Sağ barmaq — nişan: dart və burax — atəş. Qısa toxunuş — ən yaxın rəqibə atəş. Kompüterdə — siçan və klik.",
      "Sənin 3 atışın var, özləri bərpa olunur. İsabətlər «super»i doldurur (⚡ düyməsi və ya boşluq).",
      "Kolda atəş açmayana və ya rəqib lap yaxına gəlməyənə qədər səni görmürlər. ❤️ — dərman qutusu.",
      "5 qələbəni birinci yığan udur. 2,5 dəqiqədə heç kim yığmasa, daha çox qələbəsi olan qalib gəlir."
    ],
    "tips": [
      "Üç atışın hamısını birdən atma — birini işi bitirmək üçün saxla.",
      "Qabaqcadan nişan al: rəqibin qaçdığı yerə at.",
      "Kolda oturursansa, rəqibin yaxınlaşmasını gözlə və yaxından «super»lə vur."
    ],
    "faq": [
      [
        "Bu Brawl Stars-dır?",
        "Yox, bu oxşar janrda öz brauzer oyunumuzdur: kiçik arenada qısa atışmalar. Heç nə yükləmək lazım deyil."
      ],
      [
        "Dostla necə oynamaq olar?",
        "«Dostla onlayn» düyməsini bas və link göndər. Oyun telefonları birbaşa birləşdirir, ona görə gecikmə azdır."
      ],
      [
        "Telefonda oynamaq olar?",
        "Bəli, idarəetmə iki barmaq üçün hazırlanıb. Kiçik ekranda arena şaquli dönür."
      ]
    ],
    "controls": [
      "WASD və ya oxlar — qaçış, siçan — nişan, klik — atəş, boşluq və ya siçanın sağ düyməsi — «super».",
      "Sol barmaq — qaçış (coystik toxunduğun yerdə), sağ — nişan: dart və burax — atəş, qısa toxunuş — ən yaxına atəş. ⚡ — «super»."
    ],
    "score": [
      "Matç 5 qələbəyə və ya 2,5 dəqiqəyə qədər gedir. Rekordlara çətin bot üzərində qələbələr düşür; dost üzərində onlayn qələbə də təcrübə verir.",
      "«Oyunlar» rekord cədvəli: çətin bot üzərində ən çox qələbə — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [
      "❤️ dərman qutusunu rəqib uzaqda olanda götür — yoxsa o səni orada qarşılayacaq.",
      "«Super» beş atışlıq yelpikdir: qaçan rəqibə onunla tək atışdan daha asan dəymək olar."
    ],
    "faqMore": [],
    "ageWhy": "İki personajın atışması (cizgi film üslubunda, qansız)."
  },
  "nardy": {
    "name": "Nərd",
    "title": "Uzun nərd onlayn — botla və dostla pulsuz oyna",
    "h1": "Uzun nərd onlayn",
    "description": "Uzun nərd birbaşa brauzerdə: iki səviyyəli bota qarşı və ya link ilə dostla onlayn. Baş, hasar, mars — uzun nərdin bütün qaydaları. Qeydiyyatsız, telefonda və kompüterdə.",
    "lead": "Klassik uzun nərd: hər kəsin başda 15 daşı var, zərlər daşların nə qədər irəli gedəcəyini həll edir, vurmaq isə olmaz — yalnız rəqibin yolunu bağlamaq olar. Bütün daşları dövrə vurdurub öz evinə gətir və hamısını birinci yığ. Rəqib bir daş belə yığa bilməyibsə, bu, marsdır.",
    "features": [
      "Uzun nərdin bütün qaydaları: baş, cütlər, 6 daşlıq «hasar» qadağası, zərlərin tam istifadəsi məcburiyyəti",
      "İki səviyyəli bot — məşqdən ciddi oyuna qədər",
      "Link ilə dostla onlayn: zərləri masanın sahibi atır, gedişlər yoxlanılır",
      "İpucları: hansı daşla və haraya getmək olar"
    ],
    "rules": [
      "Hər kəsin «başda» 15 daşı var. Daşlar əks künclərdən başlayaraq bir istiqamətdə dövrə vurur.",
      "İki zər atırsan: hər zər bir daşla o qədər xana gedişdir. Cüt düşsə — dörd gediş.",
      "Rəqibin daşı olan xanaya daş qoymaq olmaz. Başdan bir gedişdə bir daş götürülür (ilk gedişdə 6-6, 4-4 və 3-3 düşsə — iki).",
      "Qarşısında rəqibin heç bir daşı yoxdursa, ardıcıl 6 daşdan hasar qurmaq olmaz.",
      "Zərlərdən tam istifadə etmək lazımdır; yalnız birini oynamaq mümkündürsə, böyüyünü oynayırsan.",
      "Bütün 15 daş evdə olanda onları yığmaq olar. Hamısını birinci yığdın — qələbə; rəqib bir daş belə yığmayıb — mars."
    ],
    "tips": [
      "Daşları başdan çıxarmağa tələsmə, amma sona qədər orada da saxlama: sonra gediş çatmaya bilər.",
      "Rəqibin yolundakı xanaları tut: altısını ardıcıl qurmaq olmaz, beşini isə olar — bu, güclü maneədir.",
      "Əvvəldə düşən cütlər daşları başdan tez çıxarmaq şansıdır."
    ],
    "faq": [
      [
        "Uzun nərdin qısa nərddən fərqi nədir?",
        "Uzun nərddə daşlar bir-birini vurmur, hamısı «başdan» başlayır, hər iki oyunçu isə eyni istiqamətdə gedir."
      ],
      [
        "Dostla onlayn nərd necə oynamaq olar?",
        "«Dostla onlayn» düyməsini bas və link göndər. Zərləri masanın sahibi atır, gedişlər isə avtomatik yoxlanılır."
      ],
      [
        "Mars nədir?",
        "Rəqibin bir daş belə yığa bilmədiyi qələbədir — iki qələbə sayılır."
      ]
    ],
    "controls": [
      "Daşa, sonra xanaya klik et. Ctrl+Z — gediş daxilində addımı geri qaytar, Esc — seçimi ləğv et.",
      "Daşa, sonra onun gedəcəyi xanaya toxun. Oyun səhv gedişə icazə verməyəcək və «Belə getmək olmaz» deyəcək."
    ],
    "score": [
      "Qələbə — bütün 15 daşı birinci yığmaqdır, «mars» — ikiqat qələbə. Rekord cədvəlinə çətin bot üzərində qələbələr düşür.",
      "«Oyunlar» rekord cədvəli: çətin bot üzərində ən çox qələbə — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "ludo": {
    "name": "Ludo",
    "title": "Ludo onlayn — dostlarla və botlarla pulsuz Ludo oyna",
    "h1": "Ludo onlayn",
    "description": "Ludo stolüstü oyunu (Ludo King kimi) birbaşa brauzerdə: zər, fişkalar, rəqibləri vur və 4 fişkanın hamısını evə birinci gətir. Botlarla və ya 4 nəfərə qədər dostlarla onlayn.",
    "lead": "Bütün ailənin oynadığı zərli və fişkalı klassik oyun. Fişkanı çıxarmaq üçün altı at, rəqiblərin fişkalarını vur, ulduzlu təhlükəsiz xanalarda gizlən — və hamısını evə birinci gətir. Botlarla oynamaq da, link ilə dostları çağırmaq da olar.",
    "features": [
      "2–4 oyunçu: botlarla və ya link ilə dostlarla onlayn",
      "Ludo King-dəki kimi qaydalar: 6 ilə çıxış, təkrar atış, fişkaları vurmaq, təhlükəsiz xanalar",
      "Zəri masanın sahibi atır — onu hiylə ilə dəyişmək olmaz",
      "Telefonda rahatdır: sahə ekranın bütün eni boyunca"
    ],
    "rules": [
      "Hər kəsin evində 4 fişkası var. Fişkanı başlanğıca çıxarmaq üçün 6 atmaq lazımdır.",
      "Fişka dövrə boyunca zərdə düşən qədər xana gedir, sonra öz rəngli yolu ilə finişə doğru.",
      "Rəqibin fişkası olan xanaya düşdün — o, evinə qayıdır. ★ xanalarında və başlanğıc xanalarında vurmaq olmaz.",
      "Altı, vurulan fişka və ya finişə çatan fişka — yenidən atış. Ardıcıl üç altı — növbə yanır.",
      "Finişə çatmaq üçün dəqiq rəqəm atmaq lazımdır. 4 fişkanın hamısını birinci gətirən qalib gəlir."
    ],
    "tips": [
      "Bütün fişkaları evdə saxlama: altı düşəndə yenisini çıxar ki, seçim olsun.",
      "Rəqib arxanda yaxındadırsa, ulduzlara dayan — orada səni vurmazlar.",
      "Rəqibin fişkasını vura bilirsənsə, demək olar həmişə vur: bu, həm də əlavə atışdır."
    ],
    "faq": [
      [
        "Dostlarla Ludo necə oynamaq olar?",
        "«Dostlarla onlayn» düyməsini bas və link göndər. Bir masada 4 oyunçuya qədər, boş yerləri botlara vermək olar."
      ],
      [
        "Bu Ludo King-dir?",
        "Yox, bu eyni qaydalarla öz brauzer versiyamızdır. Heç nə yükləmək lazım deyil."
      ],
      [
        "Tək oynamaq olar?",
        "Bəli, botlarla — birdən üçə qədər rəqib."
      ]
    ],
    "controls": [
      "Zərə klik — atış, fişkaya klik — gediş. Esc — seçimi ləğv et.",
      "Zərə, sonra gedəcəyin fişkaya toxun."
    ],
    "score": [
      "Rekord cədvəlinə qələbələr düşür. Onlayn oyunda zəri masanın sahibi atır — onu hiylə ilə dəyişmək olmaz.",
      "«Oyunlar» rekord cədvəli: ən çox qələbə — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [
      "Finişə az xana qalanda dövrədə ehtiyat fişka saxla: zərdə dəqiq rəqəm həmişə düşmür."
    ],
    "faqMore": []
  },
  "pool": {
    "name": "Bilyard",
    "title": "Bilyard onlayn — «səkkizlik» pul pulsuz: botla, ikilikdə və dostla",
    "h1": "«Səkkizlik» bilyard onlayn",
    "description": "Amerika pulu «səkkizlik» birbaşa brauzerdə: üç səviyyəli bota qarşı, bir telefonda ikilikdə və ya link ilə dostla onlayn oyna. Nişan xətti, zərbə gücü, faullar və «əldə şar».",
    "lead": "Bütün şarlarını — bütöv və ya zolaqlı — sal, qara 8-i isə ən sonda. Nişan xətti ağ şarın və hədəf şarın hara diyirlənəcəyini göstərəcək, zərbə gücünü isə zolağı dartaraq yığ. Bota qarşı oyna, telefonu dostuna ötür və ya rəqibi onlayn çağır.",
    "features": [
      "Amerika pulu «səkkizlik»: 15 şar, açılış, qruplar, faullar və «əldə şar»",
      "Üç səviyyəli bot: yeni başlayandan snayperə qədər",
      "Bir telefonda ikilikdə — bir-birinizə ötürün",
      "Link ilə dostla onlayn: ikiniz də eyni masanı görürsünüz",
      "Telefonda rahatdır: masa şaquli dönür"
    ],
    "rules": [
      "Açılış: ağ şarı masanın sol dörddəbirinə qoy və piramidanı dağıt.",
      "Açılışdan sonra salınan ilk şar qrupunu təyin edir: bütövlər (1–7) və ya zolaqlılar (9–15).",
      "Öz şarını saldın — yenə vurursan. Salmadın — növbə rəqibə keçir.",
      "Faul — ağ şar luzada, boş zərbə və ya əvvəlcə rəqibin şarına dəymək. Fauldan sonra rəqib ağ şarı istədiyi yerə qoyur.",
      "Öz şarların qurtaranda qara 8-i sal. Onu vaxtından əvvəl və ya faulla salsan — məğlubiyyət."
    ],
    "tips": [
      "Elə nişan al ki, xəttin ucundakı ağ dairə hədəf şara luzanın əks tərəfindən toxunsun.",
      "Həmişə tam güclə vurma: yumşaq zərbə daha dəqiqdir və ağ şarı rahat yerdə saxlayır.",
      "Şar əlindədirsə, ağ şarı şarla luzanın düz qarşısına qoy."
    ],
    "faq": [
      [
        "Bir telefonda ikilikdə bilyard oynamaq olar?",
        "Bəli, «Bir ekranda ikilikdə» rejimini seç — oyunçular bir cihazdan növbə ilə vurur."
      ],
      [
        "Dostla onlayn necə oynamaq olar?",
        "«Dostla onlayn» düyməsini bas və link göndər. Zərbələr şəbəkə ilə ötürülür, nəticəni isə hər brauzer özü hesablayır, ona görə onu saxtalaşdırmaq olmaz."
      ],
      [
        "Nəsə yükləmək lazımdır?",
        "Yox, bilyard birbaşa telefonda və kompüterdə brauzerdə işləyir."
      ]
    ],
    "controls": [
      "Siçanla nişan al — xətt ağ şarın və hədəf şarın hara gedəcəyini göstərir. Gücü sağdakı zolağı aşağı dartaraq yığ, burax — zərbə.",
      "Barmaqla masada nişan al, gücü sağdakı zolaqla seç. Bir telefonda ikilikdə oynamaq olar."
    ],
    "score": [
      "Rekord cədvəlinə çətin bot üzərində qələbələr düşür. Onlayn oyunda zərbəni hər iki brauzer eyni cür hesablayır — nəticəni saxtalaşdırmaq olmaz.",
      "«Oyunlar» rekord cədvəli: çətin bot üzərində ən çox qələbə — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [
      "Zərbədən əvvəl ağ şarın harada dayanacağını düşün: növbəti şar üçün rahat mövqe gözəl güclü zərbədən daha vacibdir."
    ],
    "faqMore": []
  },
  "durak": {
    "name": "Durak",
    "title": "Durak onlayn — dostlarla və botlarla pulsuz «əlavəli» durak oyna",
    "h1": "Durak onlayn (əlavəli)",
    "description": "36 kartlıq «əlavəli» durak birbaşa brauzerdə: botlarla və ya link ilə dostlarla onlayn oyna — 4 oyunçuya qədər. Qeydiyyatsız və yükləmədən, telefonda və kompüterdə.",
    "lead": "Klassik «əlavəli» durak: koz, müdafiə, «Götürürəm» və «Bitdi». Tez oynamaq istəyəndə botlara qarşı oyna, ya da dostlarını çağır — bir masada dörd nəfərə qədər, boş yerləri botlar tutacaq. Hər oyunçunun kartları şifrələnir, ona görə başqasının əlinə baxmaq olmaz.",
    "features": [
      "36 kartlıq «əlavəli» durak, 2–4 oyunçu",
      "Botlar: dostsuz və qeydiyyatsız dərhal oynamaq olar",
      "Link ilə dostlarla onlayn, çıxan oyunçunu bot əvəz edir",
      "Ədalətli paylama: gedişləri masanın sahibi yoxlayır, kartlar şifrələnmiş şəkildə ötürülür",
      "Qələbə hesabı və rekord cədvəli"
    ],
    "rules": [
      "Hər kəsə 6 kart paylanır. Dəstənin altındakı açıq kart kozu təyin edir.",
      "İlk gedişi ən kiçik kozu olan edir. Gediş — istənilən kartı qoymaqdır.",
      "Müdafiə — eyni xalın böyük kartını və ya istənilən kozu qoymaqdır. Koza yalnız daha böyük kozla cavab verilir.",
      "Qalanları masada artıq olan dəyərdə kart əlavə edə bilər — bir raundda 6-dan çox olmaz.",
      "Müdafiə edə bilmirsən — «Götürürəm»: masadakı bütün kartları götürürsən. Müdafiə etdin — «Bitdi», növbəti gediş sənindir.",
      "Raunddan sonra hamı dəstədən 6-ya qədər götürür. Kartları ilə sonuncu qalan «durak» olur."
    ],
    "tips": [
      "Kozları əvvəldə xərcləmə — dəstə qurtaranda oyunun sonunu onlar həll edir.",
      "Kiçik kartlarla və cütlərlə get: rəqiblərə müdafiə etmək çətin olur.",
      "Çıxan kartları yadda saxla — oyunun sonuna rəqiblərdə nə olduğu aydın olacaq."
    ],
    "faq": [
      [
        "Dostlarla onlayn durak oynamaq olar?",
        "Bəli. «Dostlarla onlayn» düyməsini bas və link göndər. Bir masada 4 oyunçuya qədər, boş yerləri botlara vermək olar."
      ],
      [
        "Bu «ötürməli» durakdır, yoxsa «əlavəli»?",
        "«Əlavəli»: müdafiə edəndən başqa hamı kart əlavə edə bilər."
      ],
      [
        "Qeydiyyat lazımdır?",
        "Yox. Hesabına yalnız qələbələr üçün XP və rekord cədvəlində yer istəyirsənsə daxil ol."
      ]
    ],
    "controls": [
      "Karta, sonra vurduğun karta klik et. «Götürürəm» və «Bitdi» düymələri masanın altındadır. Esc — seçimi ləğv et.",
      "Öz kartına, sonra masadakı karta toxun. Kart əlavə etmək üçün eyni dəyərdə karta toxun."
    ],
    "score": [
      "Rekord cədvəlinə qələbələr düşür — «durak»ın başqası olduğu oyunlar. Dostlarla onlayn qələbə botlarla oyundan daha çox təcrübə verir.",
      "«Oyunlar» rekord cədvəli: ən çox qələbə — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [
      "Dəstənin son kartını — altdakı kozu — sonuncu götürən alır: onun kimə düşəcəyini hesabla."
    ],
    "faqMore": []
  },
  "uno": {
    "name": "Bir!",
    "title": "Bir! — Uno kimi kart oyunu, dostlarla onlayn pulsuz",
    "h1": "Bir! — Uno qaydaları ilə kartlar",
    "description": "Uno qaydaları ilə kart oyunu birbaşa brauzerdə: botlarla və ya link ilə 4 nəfərə qədər dostlarla onlayn oyna. Növbəni ötürmə, istiqaməti dəyişmə, +2, vəhşi kartlar və «Bir!» qışqırığı. Telefonda və kompüterdə, yükləmədən.",
    "lead": "Uno-nu bilirsən? Deməli, artıq oynamağı bacarırsan. Eyni rəngli və ya eyni dəyərli kartla get, rəqiblərə «+2» və «+4» vur, dövrəni çevir və növbələri ötürt. Bir kartın qaldı — «Bir!» deməyə tələs, yoxsa səni tutub daha iki kart verəcəklər.",
    "features": [
      "108 kart: 0–9 rəqəmləri, növbəni ötürmə, istiqaməti dəyişmə, +2, vəhşi və vəhşi +4",
      "Botlarla (1–3 rəqib) — qeydiyyatsız dərhal oynamaq olar",
      "Link ilə dostlarla onlayn: 2–4 oyunçu, boş yerləri botlar tutur",
      "Hər oyunçunun kartları şifrələnir — başqasının əlinə baxmaq olmaz",
      "«Bir!» və «Tutdum!» düymələri, qələbə xalları və rekord cədvəli"
    ],
    "rules": [
      "Hər kəsə 7 kart paylanır. Üstdəki kartla eyni rəngli və ya eyni dəyərli kartla get.",
      "★ vəhşi kartı hər şeyə uyğundur — ondan sonra rəng seçirsən. Vəhşi +4 — növbəti oyunçu həm də 4 kart götürür.",
      "⊘ — növbəti oyunçu növbəni ötürür, ⇄ — dövrə əks istiqamətə gedir, +2 — növbəti iki kart götürür və növbəni ötürür.",
      "Gediş yoxdursa, dəstədən kart götür. Uyğun gəlsə, dərhal oynamaq olar.",
      "Bir kartın qaldı — «Bir!» düyməsini bas. Çatdırmadın — rəqib «Tutdum!» basacaq və sən 2 kart götürəcəksən.",
      "Bütün kartlarını birinci qurtaran qalib gəlir və rəqiblərin kartlarına görə xal alır."
    ],
    "tips": [
      "Vəhşi kartları sona saxla — onlarla lazımi anda rəngi dəyişmək olar.",
      "Növbəti oyunçunun kartı azdırsa, ona «+2», «+4» və «növbəni ötürmə» ilə vur.",
      "«Bir!»i əvvəlcədən bas — iki kartın qalanda və növbə səndə olanda: belə unutmazsan."
    ],
    "faq": [
      [
        "Bu rəsmi Uno oyunudur?",
        "Yox, bu eyni qaydalarla öz brauzer oyunumuz «Bir!»dir. Pulsuz və yükləmədən oynamaq olar."
      ],
      [
        "Dostlarla necə oynamaq olar?",
        "«Dostlarla onlayn» düyməsini bas və link göndər. Bir masada 4 nəfərə qədər, boş yerləri botlara vermək olar."
      ],
      [
        "Başqasının kartlarına baxmaq olar?",
        "Yox. Hər oyunçunun kartları şifrələnmiş şəkildə ötürülür — onları yalnız oyunçunun özü aça bilər."
      ]
    ],
    "controls": [
      "Uyğun karta klik — gediş, dəstəyə klik — kart götürmək. Esc — seçimi ləğv et.",
      "Getmək üçün karta toxun; vəhşi kartdan sonra rəng seç. «Bir!» düyməsi vaxtı çatanda çıxır."
    ],
    "score": [
      "Qalib rəqiblərdə qalan kartlara görə xal alır — rekord cədvəlinə də onlar düşür.",
      "«Oyunlar» rekord cədvəli: bir qələbədə ən çox xal — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "td": {
    "name": "Qüllələr",
    "title": "Qüllələr — Tower Defense onlayn pulsuz: qalanı qoru, dostla oyna",
    "h1": "Qüllələr: qalanın müdafiəsi (Tower Defense)",
    "description": "Brauzerdə Tower Defense: yolun kənarına qüllələr qoy, onları gücləndir və canavarları qalaya buraxma. 20 dalğa, bosslar, 5 növ qüllə. Dostla canavar göndərməli döyüş və ya bir xəritədə birgə oyun — telefonda və kompüterdə.",
    "lead": "Canavarlar yol boyu sənin qalana gəlir — onların yolunda qüllələr tik. Oxatanlar sürətli atır, toplar izdihamı vurur, şaxta yavaşladır, tısbağaların və əjdahaların zirehini isə yalnız İldırım və Snayper deşir. 20 dalğanı keç, iki bossu məğlub et — ya da dostla döyüş qur.",
    "features": [
      "Üç səviyyəli 5 qüllə: Oxatan, Top, Şaxta, İldırım, Snayper",
      "7 növ canavar: siçovullar, zombilər, yarasalar, zirehli tısbağalar, kabuslar, oqrlar və boss-əjdahalar",
      "3 xəritə: Çəmənlik, Ziqzaq və Spiral",
      "⚔️ Döyüş: hərənin öz xəritəsi var, qızılla rəqibə canavar göndərmək olar",
      "🤝 Birlikdə: ikiyə bir xəritə, hərənin öz qızılı",
      "×2 və ×3 sürətləndirmə, dalğalar üçün sikkələr — onlarla saytda öz personajın və təkmilləşdirmələr"
    ],
    "rules": [
      "Xəritə seç və «Oyna» düyməsini bas. Boş xanaya toxun — qüllə seç.",
      "Qülləni gücləndirmək (3-cü səviyyəyə qədər) və ya satmaq üçün ona toxun.",
      "Qalaya çatan canavar can aparır (oqrlar — 2, bosslar — 5 və 10). Can 20-dir.",
      "Bütün 20 dalğanı keç. «▶ Dalğa» düyməsi növbətini vaxtından əvvəl başladır — bunun üçün qızıl verilir."
    ],
    "tips": [
      "Qüllələri yolun döngələrinə qoy — orada canavarlar daha uzun müddət əhatə dairəsində qalır.",
      "Topun yanında Şaxta güclü birləşmədir: yavaşlamış izdiham bütün sahə zərərini alır.",
      "10-cu dalğaya qədər ən azı bir ⚡ İldırım və ya 🎯 Snayper saxla: bossun zirehi var.",
      "Döyüşdə hər şeyi canavar göndərməyə xərcləmə: əvvəlcə möhkəm müdafiə, sonra hücum."
    ],
    "faq": [
      [
        "Dostla oynamaq olar?",
        "Bəli. «⚔️ Döyüş» — hərənin öz xəritəsi və eyni dalğalar, qızılla rəqibə canavar göndərirsən. «🤝 Birlikdə» — ikiyə bir xəritə."
      ],
      [
        "Telefonda işləyir?",
        "Bəli, sahə ekrana uyğunlaşır, qüllələr toxunuşla qoyulur."
      ],
      [
        "Nəsə yükləmək lazımdır?",
        "Yox, oyun birbaşa brauzerdə gedir. Qələbələr üçün XP və rekord cədvəlində yer istəyirsənsə, hesabına daxil ol."
      ]
    ],
    "controls": [
      "Yolun yanındakı xanaya klik — qüllə seç, qülləyə klik — gücləndir və ya sat. «▶ Dalğa» — növbətini vaxtından əvvəl başlat.",
      "Hamısı toxunuşla: sahə ekrana uyğunlaşır."
    ],
    "score": [
      "Qələbə — bütün 20 dalğanı keçməkdir. Oyun xalları rekord cədvəlinə düşür.",
      "«⚔️ Döyüş» rejimində qalası daha uzun dayanan qalib gəlir; «🤝 Birlikdə» rejimində bir xəritəni birlikdə qoruyursunuz.",
      "«Oyunlar» rekord cədvəli: bir oyunda ən çox xal — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [],
    "faqMore": [],
    "ageWhy": "Qüllələr cizgi film canavarlarından müdafiə olunur."
  },
  "raid": {
    "name": "Basqınlar",
    "title": "Basqınlar — Clash of Clans kimi brauzer oyunu, onlayn pulsuz: baza qur və hücum et",
    "h1": "Basqınlar: Clash of Clans kimi baza qur və hücum et",
    "description": "Clash of Clans kimi brauzer strategiyası: dostlarla birlikdə 3D dünyada hərbi baza — qərargah, toplar, oxatan qüllələri, minaatanlar, tələlər, divarlar, 6 dəstəlik ordusu olan kazarma, qaraj və vertolyot meydançası. Başqa oyunçuların bazalarına hücum edin, kərpic və kuboklar götürün, liqalarda yüksəlin — pulsuz, yükləmədən, telefonda və kompüterdə.",
    "lead": "«Denchikin dünyası»nın Döyüş zonasında hərbi baza sahələri var. Öz bazanı qur və başçı ol, ya da link ilə dostunun bazasına qoşul: başçı və zabitlər tikir və ordunu məşq etdirir, döyüşçülər kərpiclə kömək edir. Rəqib tapın və dəstələri onun bazasının kənarına endirin. 3 dəqiqədə qərargahı və mümkün qədər çox tikilini dağıdın — ulduzlar, xəzinəyə kərpic və kuboklar. Siz olmayanda isə bazanı toplar, oxatanlar və tələlər qoruyur — basqından sonra təkrar baxış və «İntiqam» düyməsi olacaq.",
    "features": [
      "3D dünyada 32 × 32 xanalıq hərbi baza: qərargah, karxanalar və kərpic zavodu, anbarlar, divarlar, qaraj, vertolyot meydançası, anqar, körpü və bunker",
      "Bazanın heyəti: başçı, zabitlər və döyüşçülər — dostlarını dəvət linki ilə çağır",
      "Müdafiə: oxatan qülləsi, top, minaatan, bombalar və hava minaları — hərəsi 3–5 səviyyə",
      "6 dəstə: Döyüşçü, Oxatan, Pəhləvan, Partladan, Uçan və Həkim — və «Zərbə»si olan qəhrəman personajın",
      "Canlı oyunçuların bazaları ilə döyüşlər: ulduzlar, kuboklar, 7 liqa, həftənin top bazaları və həftənin sandığı",
      "Hər basqının təkrar baxışı və «İntiqam» düyməsi olan baza müdafiə jurnalı",
      "12 quldur düşərgəsi üzrə yürüş və yeni başlayanlar üçün təlim basqını"
    ],
    "rules": [
      "«Denchikin dünyası»nın Döyüş zonasında (12+) hərbi baza qur və ya link ilə dostunun bazasına qoşul. Kazarma tikin və dəstələri məşq etdirin — heç kim olmasa belə, onlar vaxtla öyrənir.",
      "«⚔️ Döyüşə!» düyməsini bas — server qərargaha və kuboklara görə baza seçəcək. 30 saniyə kəşfiyyat, sonra 3 dəqiqə döyüş. Ordunu başçı və zabitlər idarə edir (başçı hamıya icazə verə bilər).",
      "Aşağıda dəstə seç və bazanın kənarındakı yaşıl zolağa toxun — dəstə enəcək. Barmağı sürüşdürə bilərsən — sıra enəcək.",
      "Ulduzlar: biri — tikililərin yarısı üçün, biri — qərargah üçün, biri — hamısı üçün. Qələbə xəzinəyə kərpic və bazaya kubok gətirir, məğlubiyyət kubokları aparır.",
      "Güclü basqından sonra bazaya qalxan qoyulur. Başqa bazaya hücum sizin qalxanı götürür."
    ],
    "tips": [
      "Pəhləvan düz müdafiəyə gedir — onu birinci burax, döyüşçüləri və oxatanları ardınca.",
      "Partladan divarları uçurur: onu arxasında qərargah olan divarın yanına endir.",
      "Oxatanlar divarın arxasından atır — onları Pəhləvanın arxasına qoy.",
      "Karxanalardan və zavoddan kərpicləri vaxtında yığın: basqında onlarda yığılanın bir hissəsini aparırlar.",
      "Topları və qüllələri elə qoyun ki, bir-birini qorusunlar, qərargahı isə ortaya, divarın arxasına."
    ],
    "faq": [
      [
        "Bu pulsuzdur?",
        "Bəli. 💎 kristalları yalnız vaxta (baza qalxanı, ordunun məşqini və tikintini bitirmək) və gözəlliyə (bazanın və ordunun görünüşü) xərcləmək olar — kuboklar, ulduzlar və ordunun gücü satılmır. İkinci kazarma 3-cü səviyyəli qərargahdan sonra kərpiclə tikilir."
      ],
      [
        "Sikkələrimi oğurlaya bilərlər?",
        "Yox. Basqında yalnız baza xəzinəsindəki kərpicləri aparırlar, o da hamısını yox: bir hissəsini qərargah və anbarlar qoruyur. Pul kisəsindəki sikkələrə heç vaxt toxunmurlar."
      ],
      [
        "Neçə yaşdan?",
        "Hərbi bazalar və basqınlar — 12 yaşdan: döyüşlər cizgi film üslubunda, qansızdır. Ev və mebel olan sahələr rayonu — hamı üçün."
      ],
      [
        "Hiylə etmək olar?",
        "Yox: döyüşü server səndə olan eyni girişə görə yenidən hesablayır və yalnız onun nəticəsini sayır."
      ],
      [
        "Telefonda işləyir?",
        "Bəli: endirmə — toxunuşla, miqyas — iki barmaqla. Kompüterdə — siçan və təkərlə, geympad da var."
      ]
    ],
    "controls": [
      "Bazanın kənarındakı yaşıl zolağa klik — seçilmiş dəstəni endir, siçan təkəri — yaxınlaşdır. 1–7 düymələri dəstəni seçir, boşluq — qəhrəmanın «Zərbə»si.",
      "Aşağıda dəstə seç və yaşıl zolağa toxun — dəstə enəcək. Barmağını zolaq boyu sürüşdür — sıra düzüləcək. Miqyas — iki barmaqla."
    ],
    "score": [
      "Basqının nəticəsi — 0-dan 3-ə qədər ulduz. Döyüşü server eyni qaydalarla yenidən hesablayır, ona görə nəticəni saxtalaşdırmaq olmaz.",
      "Qələbə üçün baza kubok və xəzinəyə kərpic alır, məğlubiyyətdə kuboklar itirilir."
    ],
    "tipsMore": [],
    "faqMore": [],
    "ageWhy": "Cizgi film üslubunda döyüşlər: balaca adamlardan ibarət ordular başqa oyunçuların hərbi bazalarına hücum edir (qansız)."
  },
  "horde": {
    "name": "Orda",
    "title": "Orda — Vampire Survivors kimi oyun, onlayn pulsuz, yükləmədən",
    "h1": "Orda: canavar ordasına qarşı sağ qal",
    "description": "Vampire Survivors ruhunda brauzer oyunu: canavar ordasına qarşı 10 dəqiqə dayan. Silah özü vurur, sən isə təkmilləşdirmələri, təkamülləri və qəhrəmanları seçirsən. Telefonda və kompüterdə oyna, dostla yarış.",
    "lead": "Canavarlar hər tərəfdən gəlir, sən isə yalnız qaçırsan — silah özü hücum edir. Hər canavardan təcrübə düşür, yeni səviyyə seçim verir: yeni silah, gücləndirmə və ya passiv bacarıq. Silahı 5-ci səviyyəyə qədər inkişaf etdir, lazımi passivi əlavə et — və təkamül al. 5-ci dəqiqədə Əjdaha, 9-cuda Biçinçi gələcək. 10 dəqiqə dayana biləcəksən?",
    "features": [
      "11 növ silah və 11 passiv: çubuq, bıçaqlar, qılınc, aura, kitablar, ildırımlar, baltalar və başqaları",
      "Silah təkamülləri, bosslar, sandıqlar, yarasa sürüləri və zombi halqaları",
      "6 qəhrəman, hərəsinin öz silahı — və saytın qarderobundakı öz personajın",
      "Qaçışlar üçün sikkələr: onlarla yeni qəhrəmanlar və daimi təkmilləşdirmələr",
      "🤝 Kooperativ: bir sahədə ikilikdə ordaya qarşı — link ilə, telefonda və kompüterdə",
      "⚔️ «Kim daha uzun»: ikinizdə eyni orda, çox xal yığan qalib gəlir",
      "Barmaqla coystik kimi idarəetmə — telefonda rahatdır"
    ],
    "rules": [
      "Qəhrəman seç və «Oyna» düyməsini bas. Oxlar / WASD ilə hərəkət et və ya barmağını sahənin istənilən yerində sıxıb sürüşdür.",
      "Silah özü atır. Təcrübə kristallarını yığ — yeni səviyyədə üç təkmilləşdirmədən birini seç.",
      "5-ci səviyyəli silah + «öz» passivi = təkamül ⭐ (ipucu təkmilləşdirmə kartındadır).",
      "10 dəqiqə dayan. Ölsən, bir dəfə dirilmək olar."
    ],
    "tips": [
      "Yerində dayanma: dairəvi hərəkət et və təcrübəni izdihamın kənarından yığ.",
      "Əvvəldə 3–4 silah götür, sonra təkamül üçün onları 5-ci səviyyəyə qədər inkişaf etdir.",
      "Toyuq budu 🍗 sağaldır, maqnit 🧲 bütün təcrübəni çəkir, bomba 💣 ekranı təmizləyir.",
      "Şeytandan düşən sandıq demək olar həmişə təkamül verir — onu buraxma."
    ],
    "faq": [
      [
        "Bu Vampire Survivors-dır?",
        "Yox, bu eyni janrda («bullet heaven» / ordaya qarşı sağ qalma) öz brauzer oyunumuzdur. Birbaşa saytda pulsuz, yükləmədən oynamaq olar."
      ],
      [
        "Telefonda oynamaq olar?",
        "Bəli. Barmağını sahənin istənilən yerində sıx — coystik çıxacaq. ⛶ düyməsi oyunu tam ekrana açır."
      ],
      [
        "İkilikdə oynamaq olar?",
        "Bəli. «🤝 Birlikdə» — bir sahədə kooperativ: dostuna link göndər, səviyyə ortaqdır, yıxılan yoldaşı qaldırmaq olar. «⚔️ Kim daha uzun» — ikinizdə eyni orda, xallar müqayisə olunur."
      ],
      [
        "Sikkələr nəyə lazımdır?",
        "Sikkələrlə yeni qəhrəmanlar, daimi təkmilləşdirmələr (güc, sağlamlıq, zireh…) və qarderobda öz personajının hissələri açılır."
      ]
    ],
    "controls": [
      "Oxlar və ya WASD — hərəkət. Silah özü atır, təkmilləşdirmələri siçanla seçirsən.",
      "Barmağını sahənin istənilən yerində sıxıb sürüşdür — coystik çıxacaq. ⛶ düyməsi — tam ekran."
    ],
    "score": [
      "Qaçış 10 dəqiqə davam edir. Hesabına qələbə yazılması üçün ilk 5 dəqiqə dayanmaq kifayətdir.",
      "Qaçış xalları rekord cədvəlinə düşür; dostla «döyüş» və «birlikdə» rejimləri var.",
      "«Oyunlar» rekord cədvəli: bir qaçışda ən çox xal — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol."
    ],
    "tipsMore": [],
    "faqMore": [],
    "ageWhy": "Cizgi film canavarları ilə döyüşlər, «Əjdaha» və «Biçinçi» bossları."
  },
  "words": {
    "name": "5 hərf",
    "title": "5 hərf — sözü tap onlayn (rus dilində Wordle), hər gün yeni söz",
    "h1": "5 hərf — sözü tap",
    "description": "«5 hərf» oyunu onlayn pulsuz: beş hərfli sözü 6 cəhddə tap. Günün yeni sözü, məhdudiyyətsiz sərbəst oyun və dostla yarış. Rus dilində Wordle.",
    "lead": "Məşhur Wordle-ın rus dilindəki versiyası. Beş hərfli söz tapılmalıdır — altı cəhdin var. Hər cəhddən sonra hərflər rənglənir: yaşıl öz yerindədir, sarı sözdə var, amma başqa yerdədir, boz isə sözdə ümumiyyətlə yoxdur. Hər gün yeni söz olur, hamı üçün bir, sərbəst oyunda isə istədiyin qədər tapa bilərsən.",
    "features": [
      "Günün sözü — hamı üçün bir, Moskva vaxtı ilə gecə yarısı dəyişir",
      "Sərbəst oyun — məhdudiyyətsiz yeni sözlər",
      "Dostla «Yarış»: ikiyə bir söz, kim tez tapacaq",
      "Statistika: qələbə faizi, ardıcıl günlər seriyası, cəhdlərin bölgüsü",
      "Nəticəni 🟩🟨⬜ kvadratları ilə paylaş — sözün özünü açmadan",
      "Rus və ingilis klaviatura düzülüşü ilə, telefonda da işləyir"
    ],
    "rules": [
      "Adlıq halda, tək halda olan beş hərfli rus isim tapılmalıdır.",
      "Lüğətdə olan istənilən beş hərfli söz yaz və «Daxil et» düyməsini bas.",
      "Yaşıl xana — hərf sözdə var və elə bu yerdədir.",
      "Sarı xana — hərf sözdə var, amma başqa yerdədir.",
      "Boz xana — sözdə belə hərf yoxdur.",
      "Cəmi altı cəhd. «Е» və «Ё» hərfləri bir hərf sayılır."
    ],
    "tips": [
      "Tez-tez rast gələn hərfləri və müxtəlif saitləri olan sözlə başla: məsələn, «ОКЕАН» və ya «ПИРОГ».",
      "Boz hərfləri təkrarlama — onlar mütləq kömək etməyəcək.",
      "Sarı hərfi başqa yerə keçir: belə onun yerini daha tez taparsan.",
      "Unutma ki, sözdə hərflər təkrarlana bilər."
    ],
    "faq": [
      [
        "Günün yeni sözü nə vaxt çıxır?",
        "Hər gün Moskva vaxtı ilə gecə yarısı. Söz bütün oyunçularda eynidir."
      ],
      [
        "Keçmiş günlərin sözlərini oynamaq olar?",
        "Bəli: «📚 Arxiv» düyməsi — orada keçmiş günlərin bütün sözləri tapılanların qeydi ilə var. Arxiv günün sözünün seriyasına və statistikasına təsir etmir."
      ],
      [
        "«5 hərf»in Wordle-dan fərqi nədir?",
        "Qaydalar eynidir, amma sözlər rusca, məhdudiyyətsiz sərbəst oyun və link ilə dostla yarış var."
      ],
      [
        "Oyun «lüğətdə yoxdur» yazırsa, nə etməli?",
        "Yazılışı yoxla. Rus dili lüğətindən ilkin formada olan sözlər qəbul olunur: «кошки» yox, «кошка»."
      ],
      [
        "Günün sözünü tapandan sonra oynamaq olar?",
        "Bəli — «Sərbəst oyun» düyməsini bas: orada istədiyin qədər yeni söz var."
      ]
    ],
    "controls": [
      "Hərfləri klaviaturadan yaz — ingilis düzülüşü də işləyir. Enter — sözü yoxla, Backspace — hərfi sil.",
      "Ekran klaviaturası sahənin altındadır: hərflər ipuclarına görə rənglənir, belə nəyin artıq yoxlandığı görünür."
    ],
    "score": [
      "Cəhd nə qədər az olsa, nəticə o qədər yaxşıdır. Günün sözü hamı üçün birdir və Moskva vaxtı ilə gecə yarısı dəyişir; rekord cədvəlində günün sözündə ən yaxşı cəhd göstərilir.",
      "«Oyunlar» rekord cədvəli: günün sözündə ən yaxşı cəhd — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol.",
      "Günün tapşırığı ola bilər: «Günün sözünü tap»."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "cities": {
    "name": "Şəhərlər",
    "title": "Şəhərlər oyunu onlayn — botla və ya link ilə dostla",
    "h1": "Şəhərlər oyunu onlayn",
    "description": "Şəhərlər oyununu onlayn pulsuz və qeydiyyatsız oyna: üç çətinlik səviyyəli bot və ya link ilə dost. Rusiya və dünyanın 2 700+ şəhəri, taymer, ipucları. Oyun rus dilindədir.",
    "lead": "Uşaqlıqdan və uzun yollardan tanış oyun: əvvəlki şəhərin son hərfi ilə başlayan şəhəri deyirsən — və kimsə təslim olana qədər belə davam edir. Oyun rus dilindədir. Burada bota qarşı və ya dostla onlayn oynamaq olar: ona link göndərirsən, o daxil olur və oyun dərhal, qeydiyyatsız başlayır.",
    "features": [
      "Üç səviyyəli bot: «Asan» əsasən böyük şəhərləri bilir, «Orta» hamısını, «Çətin» təslim olmur və narahat hərflərə bitən şəhərlər axtarır",
      "2 700+ şəhərlik lüğət: seçiminə görə yalnız Rusiya və ya bütün dünya",
      "Gediş vaxtı: 30 saniyə, 60 saniyə və ya taymersiz",
      "Şəhər yadına düşmürsə, oyun başına 3 ipucu",
      "Link ilə dostla onlayn — heç bir tətbiq və hesab lazım deyil"
    ],
    "rules": [
      "Birinci oyunçu istənilən şəhəri deyir.",
      "Növbəti oyunçu əvvəlkinin son hərfi ilə başlayan şəhəri deyir: «Москва» → «Архангельск» → «Калуга» → «Анапа»…",
      "Şəhər «Ь», «Ъ», «Ы» və ya «Й» ilə bitirsə, sondan əvvəlki hərf götürülür: «Тверь» → «Рязань» → «Новосибирск».",
      "Şəhərləri təkrarlamaq olmaz — hər şəhər bir oyunda bir dəfə deyilir.",
      "«Е» və «Ё» hərfləri bir hərf sayılır, defis və boşluqları yazmamaq olar: «ростов на дону» qəbul olunacaq.",
      "Ayrılmış vaxtda şəhər deyə bilməyən və ya təslim olan uduzur."
    ],
    "tips": [
      "«Narahat» hərflərə şəhərləri yadda saxla: «А» («Абакан», «Азов», «Ачинск»), «К» («Кострома», «Калининград») və «Р» («Рыбинск», «Ржев»).",
      "Nadir hərflə bitən şəhərlə cavab verməyə çalış — «Çətin» səviyyəli bot da səninlə eynisini edir.",
      "Bütün dünya üzrə oynayırsansa, paytaxtları xatırla: demək olar hər hərfə bir paytaxt tapılır."
    ],
    "faq": [
      [
        "Dostla onlayn şəhərlər oynamaq olar?",
        "Bəli. «Dostla onlayn oyna» düyməsini bas, linki kopyala və istənilən messencerə göndər. Dostun linki açacaq — və siz bir oyundasınız. Qeydiyyat lazım deyil."
      ],
      [
        "Şəhər yumşaqlıq işarəsi ilə bitirsə, nə etməli?",
        "Sondan əvvəlki hərfi götür. Eyni qayda «Ъ», «Ы» və «Й» üçün də keçərlidir: Rusiyada «Й» ilə başlayan şəhər demək olar yoxdur, ona görə onu ötürürlər."
      ],
      [
        "Oyun hansı şəhərləri bilir?",
        "2 700-dən çox: Rusiyanın bütün şəhərləri və dünyanın böyük şəhərləri. Ayarlarda yalnız Rusiya şəhərlərini saxlamaq olar."
      ],
      [
        "«Çətin» səviyyədə botu udmaq olar?",
        "Olar, amma çətindir: o təslim olmur və qəsdən narahat hərflərə bitən şəhərlər deyir. «Çətin» səviyyədə ən uzun zəncir saytın rekord cədvəlinə düşür."
      ]
    ],
    "controls": [
      "Şəhəri xanaya yaz və Enter bas. Defis və boşluqları yazmamaq olar.",
      "Şəhəri telefon klaviaturasında yaz və «Göndər» düyməsini bas."
    ],
    "score": [
      "Qələbə — bot və ya dost şəhər deyə bilməyəndə. Rekord cədvəlində «Çətin» səviyyədə ən uzun zəncir göstərilir.",
      "«Oyunlar» rekord cədvəli: «Çətin» səviyyədə ən uzun şəhər zənciri — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol.",
      "«Şəhər bilicisi» nailiyyəti — «Şəhərlər»də «Çətin» səviyyəli botu udmaq.",
      "Günün tapşırığı ola bilər: «Şəhərlər oyununda botu məğlub et (istənilən çətinlik)»."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "checkers": {
    "name": "Dama",
    "title": "Rus daması onlayn — botla, ikilikdə və ya link ilə dostla",
    "h1": "Rus daması onlayn",
    "description": "Rus daması onlayn pulsuz: üç səviyyəli bota qarşı, bir ekranda ikilikdə və ya link ilə dostla. Məcburi vurma, damalar, «türk zərbəsi».",
    "lead": "Klassik rus daması birbaşa brauzerdə. Üç rejim: botla (asandan çətinə qədər), bir telefonda və ya kompüterdə ikilikdə, ya da link ilə dostla onlayn — qeydiyyatsız və yükləmədən.",
    "features": [
      "Üç səviyyəli bot: «Asan», «Orta» və «Çətin»",
      "«İkilikdə» rejimi — bir ekranda, növbə ilə",
      "Link ilə dostla onlayn: otaq yarat və link göndər",
      "Rus damasının bütün qaydaları: məcburi vurma, vurma seriyası, dama istənilən məsafədən vurur",
      "Telefonda və kompüterdə işləyir"
    ],
    "rules": [
      "8×8 taxtanın tünd xanalarında oynayırlar, hərənin 12 daşı var. İlk gedişi ağlar edir.",
      "Sadə daş diaqonal üzrə bir xana irəli gedir.",
      "Vurmaq məcburidir. Sadə daş rəqibin daşının üstündən arxasındakı boş xanaya tullanaraq həm irəli, həm geri vurur.",
      "Vurduqdan sonra yenə vurmaq olursa, seriyanın sonuna qədər vururlar.",
      "Son sıraya çatan daş damaya çevrilir. Bu, seriyanın ortasında olsa, artıq dama kimi vurmağa davam edir.",
      "Dama diaqonal üzrə istənilən məsafəyə gedir və vurur.",
      "«Türk zərbəsi»: vurulan daşlar yalnız gedişdən sonra götürülür və bir seriyada bir daşı iki dəfə vurmaq olmaz.",
      "Daşı və ya gedişi qalmayan uduzur."
    ],
    "tips": [
      "Kənar daşları çıxarmağa tələsmə: kənardakı daş bir tərəfdən qorunur, amma özü də az şeyə təsir edir.",
      "Taxtanın mərkəzini tut — oradan hücum etmək asan, dəyişməyə düşmək isə çətindir.",
      "Məcburi vurmanı unutma: onunla rəqibi sənin üçün sərfəli seriyaya cəlb etmək olar."
    ],
    "faq": [
      [
        "Dostla onlayn dama necə oynamaq olar?",
        "«Dostla onlayn oyna» düyməsini bas, linki kopyala və dostuna göndər. O, linki açanda oyun başlayacaq. Qeydiyyat lazım deyil."
      ],
      [
        "Rus damasında vurmaq məcburidir?",
        "Bəli. Rəqibin daşını vurmaq imkanı varsa, vurmaq məcburidir, seriyanı da sona çatdırmaq lazımdır."
      ],
      [
        "Rus damasının beynəlxalq damadan fərqi nədir?",
        "10×10 əvəzinə 8×8 taxta və 20 əvəzinə hərəyə 12 daş. Vurma və dama qaydaları oxşardır: sadə daş geri vurur, dama «uzaqvuran»dır."
      ],
      [
        "Bir telefonda ikilikdə oynamaq olar?",
        "Bəli, «İkilikdə» rejimi — bir ekranda növbə ilə gedirsiniz."
      ]
    ],
    "controls": [
      "Daşa, sonra xanaya klik et. Vurma varsa, vurmaq məcburidir — oyun başqa gedişi qəbul etməyəcək.",
      "Daşa, sonra xanaya toxun. Bir telefonda ikilikdə oynamaq olar."
    ],
    "score": [
      "Rekord cədvəlində «Çətin» səviyyəli botu udanda neçə daşını saxladığın göstərilir.",
      "«Oyunlar» rekord cədvəli: «Çətin» səviyyədə qələbədə saxlanan ən çox daş — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol.",
      "«Qrossmeyster» nailiyyəti — damada «Çətin» səviyyəli botu udmaq.",
      "Günün tapşırığı ola bilər: «Damada bir oyun qazan»."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "sea": {
    "name": "Dəniz döyüşü",
    "title": "Dəniz döyüşü onlayn — botla və ya link ilə dostla",
    "h1": "Dəniz döyüşü onlayn",
    "description": "Dəniz döyüşünü onlayn pulsuz oyna: üç səviyyəli bota qarşı və ya link ilə dostla. 10×10 klassik qaydalar, qeydiyyatsız və yükləmədən.",
    "lead": "Dama-dama vərəqdə oynanan həmin oyun, sadəcə vərəqsiz. Donanma bir saniyəyə düzülür, atəş — bir toxunuşla. Botla döyüş və ya dostuna link göndər: hər kəs yalnız öz donanmasını görür, hər şey ədalətlidir.",
    "features": [
      "Üç səviyyəli bot: «Asan» təsadüfi atır, «Orta» yaralı gəmiləri batırır, «Çətin» gəmilərin harada olma ehtimalının ən çox olduğunu hesablayır",
      "Link ilə dostla onlayn — qeydiyyatsız və tətbiqsiz",
      "Donanmanı bir toxunuşla düzmək, «Qarışdır» düyməsi",
      "Batmış gəminin ətrafındakı xanalar avtomatik işarələnir",
      "Telefonda və kompüterdə işləyir"
    ],
    "rules": [
      "Sahə 10×10-dur, sütunlar «А»-dan «К»-ya qədər rus hərfləri ilə, sətirlər 1-dən 10-a qədər rəqəmlərlə işarələnib.",
      "Hər kəsin 10 gəmilik donanması var: bir dördgöyərtəli, iki üçgöyərtəli, üç ikigöyərtəli və dörd birgöyərtəli.",
      "Gəmilər bir-birinə toxunmur — nə yanlarla, nə küncləri ilə.",
      "Oyunçular növbə ilə rəqibin sahəsində xana seçərək atəş açır.",
      "Dəydi — yenə atırsan. Boşa çıxdı — növbə rəqibə keçir.",
      "Gəminin bütün xanaları vurulanda o batır, ətrafındakı xanalar isə boş kimi işarələnir.",
      "Rəqibin bütün donanmasını birinci batıran qalib gəlir."
    ],
    "tips": [
      "Əvvəlcə şahmat taxtasında olduğu kimi «bir xana ara ilə» at — belə böyük gəmiləri daha tez taparsan.",
      "Gəmini yaraladın — qonşu xanalara vur, istiqaməti başa düşəndə isə xətt boyu get.",
      "Birgöyərtəli gəmilər adətən sona qalır: boş künclərə atəşləri onlar üçün saxla."
    ],
    "faq": [
      [
        "Dostla onlayn dəniz döyüşü necə oynamaq olar?",
        "«Dostla onlayn oyna» düyməsini bas, linki kopyala və dostuna göndər. Hər kəs öz donanmasını düzür və hər ikiniz hazır olan kimi döyüş başlayır."
      ],
      [
        "Dostum gəmilərimə baxa bilər?",
        "Yox: düzülüş yalnız səndə saxlanır, rəqibə yalnız «boşa», «yaraladı» və ya «batırdı» cavabları gedir."
      ],
      [
        "Dəniz döyüşündə neçə gəmi var?",
        "On: 1 dördgöyərtəli, 2 üçgöyərtəli, 3 ikigöyərtəli və 4 birgöyərtəli — cəmi 20 xana."
      ],
      [
        "Dəyəndən sonra yenə atəş açmaq olar?",
        "Bəli, klassik qaydalara görə dəydin — yenə atırsan."
      ]
    ],
    "controls": [
      "Donanmanı kliklərlə və ya «🔀 Təsadüfi» düyməsi ilə düz («↩ Sonuncunu sil» və «🗑 Təmizlə» yerini dəyişməyə kömək edir), sonra rəqibin sahəsindəki xanalara klik et.",
      "Hamısı toxunuşla: əvvəlcə öz donanman, sonra rəqibin sahəsinə atəşlər."
    ],
    "score": [
      "Rekord cədvəlində «Çətin» səviyyəli bot üzərində qələbədə donanmanın neçə göyərtəsinin salamat qaldığı göstərilir.",
      "«Oyunlar» rekord cədvəli: «Çətin» səviyyədə qələbədə ən çox salamat göyərtə — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol.",
      "«Admiral» nailiyyəti — «Çətin» səviyyəli botu udmaq.",
      "Günün tapşırığı ola bilər: «Dəniz döyüşü oyununda qalib gəl (Orta, Çətin və ya onlayn)»."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "snake": {
    "name": "İlan",
    "title": "İlan onlayn — klassik oyun, dostla yarışmaq da olar",
    "h1": "İlan onlayn",
    "description": "Brauzerdə pulsuz klassik ilan oyunu: alma ye, böyü və heç yerə çırpılma. Oxlar, WASD və ya telefonda sürüşdürmə, link ilə dostla yarış.",
    "lead": "Köhnə telefonlardakı həmin ilan. Alma ye, uzan və nə divarlara, nə də öz quyruğuna çırpıl. Hər almadan sonra ilan bir az daha sürətli sürünür.",
    "features": [
      "İdarəetmə: oxlar, WASD, sürüşdürmə və ya ekrandakı düymələr",
      "Hər alma ilə sürət artır",
      "Link ilə dostla «Yarış»: kim daha çox yeyəcək",
      "Ən yaxşı nəticən saytın rekord cədvəlinə düşür"
    ],
    "rules": [
      "İlan daim irəli sürünür — sən onu yalnız döndərirsən.",
      "Alma yedin — ilan bir xana uzanır, sahədə isə yeni alma çıxır.",
      "Divara və ya öz quyruğuna çırpıldın — oyun bitdi.",
      "Hesab — yeyilən almaların sayıdır. 25 və daha çox qələbə sayılır."
    ],
    "tips": [
      "Sahənin kənarları ilə və sıralar üzrə «ilan kimi» hərəkət et — belə quyruq səni küncə sıxışdırmaz.",
      "Quyruğun yanında dönmək lazım gələcəksə, almanın arxasınca birbaşa qaçma.",
      "Dönmələri əvvəlcədən bas: oyun ardıcıl üç basışı yadda saxlayır."
    ],
    "faq": [
      [
        "Telefonda ilan necə oynamaq olar?",
        "Barmağını sahədə sürüşdür və ya altındakı ox düymələrinə bas."
      ],
      [
        "Dostla necə yarışmaq olar?",
        "«Dostla yarış» düyməsini bas və link göndər — almalar ikinizdə eyni qayda ilə çıxacaq, çox yeyən qalib gələcək."
      ]
    ],
    "controls": [
      "Oxlar və ya WASD.",
      "Sahədə sürüşdürmə və ya altındakı ▲ ◀ ▼ ▶ düymələri."
    ],
    "score": [
      "Alma — bir xal, ilan isə bir az sürətlənir. 25 və daha çox alma — qələbə, sahə 17×17-dir.",
      "«Oyunlar» rekord cədvəli: ən çox alma — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol.",
      "«İlan ovsunçusu» nailiyyəti — 30+ alma.",
      "Günün tapşırığı ola bilər: «20+ alma ye»."
    ],
    "tipsMore": [
      "İlan nə qədər uzun olsa, onu dalana salmamaq bir o qədər vacibdir: sahənin ortasına həmişə boş keçid saxla."
    ],
    "faqMore": [
      [
        "İlan niyə sürətlənir?",
        "Hər alma ilanı bir az sürətləndirir — belə uzun oyun çətinləşir. Yarışda sürətlənmə ikinizdə eynidir."
      ]
    ]
  },
  "memory": {
    "name": "Cütünü tap",
    "title": "Cütünü tap — yaddaş oyunu onlayn pulsuz",
    "h1": "Cütünü tap — yaddaş oyunu",
    "description": "«Cütünü tap» (memori) oyunu onlayn: kartları aç və eynilərini tap. 10 cüt, sürət və dəqiqlik üçün xallar, link ilə dostla yarış.",
    "lead": "Diqqət və yaddaş üçün sadə və faydalı oyun: kartları ikişər-ikişər çevir və nəyin harada olduğunu yadda saxla. Gediş nə qədər az və sürətli olsa, xal bir o qədər çox olar.",
    "features": [
      "20 kart — 10 cüt parlaq şəkil",
      "Dəqiqlik və sürət üçün xal: maksimum 1000",
      "Dostla «Yarış»: ikinizdə eyni düzülüş",
      "Həm böyüklərə, həm uşaqlara uyğundur"
    ],
    "rules": [
      "Bütün kartlar üzüaşağı qoyulub.",
      "Hər gedişdə iki kart açırsan. Şəkillər eynidirsə, cüt açıq qalır.",
      "Fərqlidirsə, kartlar bağlanır və nəyin harada olduğunu yadda saxlamaq lazımdır.",
      "Bütün 10 cüt tapılanda oyun bitir. Xal: 1000 çıx ondan artıq hər gediş üçün 25 və hər saniyə üçün 2."
    ],
    "tips": [
      "Kartları ardıcıl, sıra-sıra aç — belə yerlərini yadda saxlamaq asandır.",
      "Ürəyində de: «pizza — ikinci sıra, soldan». Belə yaddaş daha yaxşı işləyir.",
      "20 gedişə sığmaq artıq qələbədir."
    ],
    "faq": [
      [
        "Neçə xal yığmaq olar?",
        "Maksimum 1000 — bütün cütləri 10 gedişdə, yəni bir dəfə də səhv etmədən tapsan."
      ],
      [
        "Dostla oynamaq olar?",
        "Bəli, «Yarış» rejimində: ikinizdə eyni düzülüş olur, çox xal yığan qalib gəlir."
      ]
    ],
    "controls": [
      "Kartlara siçanla klik et.",
      "Kartlara barmaqla toxun — 20 kartlıq sahə ekrana sığır."
    ],
    "score": [
      "Xal = 1000 − ondan artıq hər gediş üçün 25 − hər saniyə üçün 2, amma 50-dən az olmur. Bütün cütləri 20 və daha az gedişdə tapmaq — qələbə.",
      "«Oyunlar» rekord cədvəli: ən çox xal — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol.",
      "«Fenomenal yaddaş» nailiyyəti — 900+ xal.",
      "Günün tapşırığı ola bilər: «Bütün cütləri 20 və ya daha az gedişdə tap»."
    ],
    "tipsMore": [
      "Cütünü artıq gördüyün kartı açdınsa, dərhal ikincisini aç — gedişi yeni karta xərcləmə."
    ],
    "faqMore": [
      [
        "Xallar niyə zamanla azalır?",
        "Hər saniyə 2 xal aparır: həm yaddaş, həm sürət vacibdir. Ona görə hər gediş üzərində uzun düşünməyə dəyməz."
      ]
    ]
  },
  "ttt": {
    "name": "X və O",
    "title": "X və O onlayn — botla, ikilikdə və ya link ilə dostla",
    "h1": "X və O onlayn",
    "description": "X və O onlayn pulsuz: bota qarşı (məğlubedilməz səviyyə də var), bir ekranda ikilikdə və ya link ilə dostla. Qeydiyyatsız.",
    "lead": "Hər şeyi ilk gedişin həll etdiyi sadə oyun. Bota qarşı oyna — son səviyyədə o, ümumiyyətlə uduzmur, — bir cihazda ikilikdə və ya link ilə dostla onlayn.",
    "features": [
      "Üç səviyyəli bot: «Asan», «Orta» və «Məğlubedilməz» — o, bütün variantları hesablayır",
      "Bir ekranda «İkilikdə» rejimi",
      "Link ilə dostla onlayn, qeydiyyatsız",
      "Birinci gedən X ilə oynayır"
    ],
    "rules": [
      "Sahə 3×3-dür. Oyunçular növbə ilə öz işarəsini — X və ya O — boş xanaya qoyur.",
      "İlk gedişi X edir.",
      "Öz üç işarəsini birinci düzən qalib gəlir: üfüqi, şaquli və ya diaqonal üzrə.",
      "Bütün xanalar dolub, amma sıra yoxdursa — heç-heçə."
    ],
    "tips": [
      "X ilə oynayırsansa, mərkəzdən və ya küncdən başla: belə «çəngəl» qurmaq şansı çoxdur.",
      "«Çəngəl» — elə gedişdir ki, ondan sonra səndə qalib gəlmək üçün dərhal iki təhlükə yaranır. Rəqib ikisini də bağlamağa çatdırmayacaq.",
      "«Məğlubedilməz»ə qarşı qalib gəlmək olmaz: düzgün oyunda X və O həmişə heç-heçə bitir. Onunla heç-heçə artıq uğur sayılır."
    ],
    "faq": [
      [
        "«Məğlubedilməz» səviyyədə botu udmaq olar?",
        "Yox — o, bütün mümkün gedişləri yoxlayır. Ona qarşı ən yaxşı nəticə heç-heçədir və o, qələbə kimi sayılır."
      ],
      [
        "Dostla onlayn X və O necə oynamaq olar?",
        "«Dostla onlayn oyna» düyməsini bas, link göndər, dostun onu açanda oyun başlayacaq."
      ],
      [
        "İlk gedişi kim edir?",
        "X. Onlayn oyunda ilk gediş oyundan oyuna növbə ilə keçir."
      ]
    ],
    "controls": [
      "Boş xanaya klik et.",
      "Xanaya toxun. Bir ekranda ikilikdə bir telefondan növbə ilə gedin."
    ],
    "score": [
      "Hər qələbə təcrübə verir: bot nə qədər güclü olsa, bir o qədər çox. «Məğlubedilməz» ilə heç-heçə də uğur sayılır.",
      "«Oyunlar» rekord cədvəli: «Məğlubedilməz» ilə ən çox heç-heçə və qələbə — son 7 gündə və bütün zamanlarda. Ora düşmək üçün sayta daxil ol.",
      "«Sarsılmaz» nailiyyəti — «Məğlubedilməz» bota uduzmamaq.",
      "Günün tapşırığı ola bilər: «X və O-da qalib gəl (Orta, Məğlubedilməz və ya onlayn)»."
    ],
    "tipsMore": [],
    "faqMore": []
  }
};
