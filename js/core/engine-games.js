// Сделано scripts/make-engine-games.mjs из списков, которые движок кладёт в свои сборки (games.json) — руками НЕ править.
// Игры движка, в которые играют вместе: id — имя на сайте, game — имя в сети, people — сколько людей пускает комната, page — её страница, menu — плитка в меню.
var D37_ENGINE_GAMES = [
  {"id":"kolesoboy","game":"arena","title":"Колесобой — пре-демо","icon":"🚗","about":"Мяч, машины, две команды","people":8,"age":0,"scene":"kolesoboy_s1_w1001","page":"e-kolesoboy","menu":true,"picks":[[1001,"Переправа","",""],[4242,"Вторая долина","",""],[777777,"Третья долина","",""]]},
  {"id":"board","game":"board","title":"Крестики-нолики","icon":"❌","about":"Три в ряд: с другом, с ботом или вдвоём на одном экране","people":8,"age":0,"scene":"board","page":"e-board","menu":true},
  {"id":"hole2","game":"hole2","title":"Чёрная дыра 2","icon":"🕳️","about":"Пространство гнётся: глотай, лови луны, кружись вдвоём","people":12,"age":0,"scene":"hole2","page":"e-hole2","menu":true},
  {"id":"klet2","game":"klet2","title":"Клеточки","icon":"🟢","about":"Живая капля: ешь, расти, глотай и выбирайся","people":16,"age":0,"scene":"klet2","page":"e-klet","menu":true,"picks":[[3,"Живая капля","",""],[1,"Первичный бульон","",""],[2,"Коралловый риф","",""],[0,"Классика","",""]]},
  {"id":"umode","game":"umode","title":"Арена игрока","icon":"🏟️","about":"Режим, собранный из блоков: правила лежат в файле","people":16,"age":0,"scene":"umode","page":"e-umode","menu":false},
  {"id":"worms","game":"worms","title":"Червячки 2","icon":"🪱","about":"Под землёй: копай, ныряй под хвосты, цепляйся в поезд","people":16,"age":0,"scene":"worms","page":"e-worms","menu":true}
];
