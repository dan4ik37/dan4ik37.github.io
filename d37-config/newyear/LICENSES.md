# Музыка новогоднего двора: файлы, источники, права (31.12.2026)

Список, по которому играет страница: `music.json`. Где что звучит, видно там же по названию настроения.

**Песни хозяина сайта** (сгенерировал и прислал сам 31.12.2026, 27 файлов): bal, celebration, countdown, fireworks, gleaming, horovod, krug, kuranty, march, moscow,
slapshot, snowy, sparkle, sprint, volshebstvo; `_a` и `_b` — два исполнения одной песни.

| файл | где звучит | запись | откуда | права |
|---|---|---|---|---|
| `waltz_wish.m4a` | вальс | «We Wish You a Merry Christmas» (народная), Starlifter and Roots in Blue, 2020 | https://commons.wikimedia.org/wiki/File:We_Wish_You_a_Merry_Christmas_(2020)_-_Starlifter_and_Roots_in_Blue_-_United_States_Air_Force_Band_of_Mid-America.mp3 | public domain (работа правительства США) |
| `midnight_bell.m4a` | полночь | бой церковных часов, blaukreuz | https://freesound.org/people/blaukreuz/sounds/240586/ | CC0 1.0 |

Изменено: громкость выровнена (−16 LUFS); восемь песен для хоровода (krug, horovod, snowy, moscow, celebration) приведены к ровному темпу танца, 132 доли в минуту, без смены высоты звука.

## Как добавить свою вещь (игру собирать не нужно)
1. Положить файл (.m4a или .mp3) в эту папку.
2. Дописать строку в `music.json`, в `pieces` нужного места: `{ "file": "имя.m4a", "title": "Название", "len": секунды }`.
   `ny_carol` — двор, `ny_midnight` — полночь (по порядку, после боя часов), `ny_hockey` — хоккей, `ny_race` — гонка с горы, `ny_round` — хоровод, `ny_waltz` — вальс.
   Для танцев ещё `"bpm": 132, "first": секунда первой сильной доли` (длина — целое число тактов по 12 долей).
Открытые страницы перечитывают список сами раз в пять минут.
