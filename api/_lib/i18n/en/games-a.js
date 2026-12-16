// English texts of the /en/games/<id> pages (batch a). Same shape as the Russian source in api/_lib/games-seo.js; checked by scripts/i18n-test.mjs.
export default {
 "podzem": {
  "name": "Underground",
  "title": "Underground: Free Terraria-Like Game Online – Dig, Build, Fight",
  "h1": "Underground: a side-view sandbox with an endless world",
  "description": "Free browser sandbox in the spirit of Terraria: endless seeded world, dig deep, build a house, smelt ore, craft gear and beat two bosses. Mods in JS and Lua.",
  "lead": "You start on the surface of an endless world (Podzemye in Russian): forests, deserts, snow and jungle stretch left and right forever, while below you wait caves, underground lakes, deep layers with rare ore and a lava layer. Chop trees, make a workbench and build a house before night, because zombies come out when it gets dark. Dig down, smelt ore in a furnace, forge better pickaxes and swords at the anvil and find life crystals. Ready? Summon the Jelly Giant or the Night Owl. You play as your own site character.",
  "features": [
   "Endless seeded world: left, right and down with no edge; one seed gives everyone the same world",
   "Biomes: forest, desert, snow, jungle; caves, underground lakes, deep layers and a lava layer",
   "Dig and build: blocks, walls, platforms, doors, torches, ladders, ropes, half-blocks and slopes",
   "Crafting and smelting: workbench, furnace, anvil; copper, iron, silver, gold, deepite and ember ore",
   "Living light: colored light from torches, lava and crystals travels through caves and lights up the faces of stone without shining through walls; flames flicker, sparks and smoke drift, lava bubbles; everything turns blue underwater; moonlit nights and sunrises",
   "Ledge grab: mid-jump, your hero grabs a ledge and pulls up",
   "Water and lava flow; when they meet, you get obsidian. Sand falls",
   "Mobs: slimes by day, zombies and bats at night, beetles and fire imps deep down; two bosses",
   "A guide with tips, achievements, saves in the browser and to a file",
   "Mods: your own blocks, items, ores and scripts in JavaScript and Lua (in a safe sandbox)",
   "Terraria-style controls: smart cursor (Ctrl), auto tool swap (Shift), grappling hook; gamepad support; on a phone, a joystick, auto-attack on the nearest enemy and a \"builder mode\" with a precise crosshair"
  ],
  "rulesTitle": "How to play",
  "rules": [
   "Create a character and a world (you can leave the seed empty). Move with A/D, jump with Space, dig and place with the left mouse button at the cursor.",
   "Chop wood with the axe and craft a workbench in the 🎒 \"Items\" menu. Next to it you can make platforms, doors, walls and chests.",
   "Build a house before night: back walls, a door and a torch (wood plus slime gel). Zombies come out at night.",
   "Dig down: smelt ore into bars in a furnace (stone, wood, torches) and forge better pickaxes and swords at the anvil.",
   "Life crystals ❤ in caves increase your health. The Jelly Lure and the Owl Call summon the bosses."
  ],
  "tipsTitle": "Tips",
  "tips": [
   "Only a golden pickaxe can mine deepite, and only a deep pickaxe can mine ember ore by the lava. Upgrade your pickaxe first.",
   "The Recall Amulet takes you home. Without it, climbing out from the depths takes a long time.",
   "The hammer turns a block into a half-block or a slope, which are easy to walk on, and it also removes walls.",
   "On a phone: hold your finger on a tile to dig or place there, and tap briefly to open a door or chest. For precise building, use the 🎯 \"builder mode\".",
   "Ctrl is the smart cursor: the pickaxe picks the nearest block to the cursor, and a block is placed where it will hold. Hold Shift and the game hands you the right tool.",
   "The grappling hook (anvil: 3 iron bars and 10 ropes) works with the E key: hook onto cave ceilings and walls.",
   "You can send a world seed to a friend: enter it in \"New world\" and you get the same world."
  ],
  "faq": [
   [
    "Is this Terraria?",
    "No, it is our own browser game in the same genre: a side-view sandbox with crafting, caves and bosses. All the graphics, sounds and code are original. You can play for free right on the site, with no download."
   ],
   [
    "Is the world really endless?",
    "Yes: the world is generated from the seed in 64x64-tile chunks as you walk, left, right and down with no edge. Only the places you changed are saved, so the world stays light."
   ],
   [
    "Where are my saves stored?",
    "In this browser (IndexedDB): several worlds and characters, with autosave. You can export a world and a character to a file and open them on another device."
   ],
   [
    "What are mods?",
    "Mods add their own blocks, items, recipes, ores and behavior through scripts in JavaScript or Lua. Scripts run in a closed sandbox with no network access. Mods are enabled per world. To make one, see docs/MODS.md in the site's GitHub repo."
   ],
   [
    "Can I play on a phone or with a gamepad?",
    "Yes. On a phone you get a joystick on the left, buttons on the right and tapping on the world; it is more comfortable in landscape and fullscreen. Gamepad: left stick to move, right stick to aim, RT to dig and attack."
   ]
  ],
  "controls": [
   "A and D to move, Space to jump, left mouse button to dig or place a block at the cursor. Ctrl is the smart cursor, Shift makes the game hand you the right tool, E is the grappling hook.",
   "Joystick on the left, buttons on the right. Hold your finger on a tile to dig or place, tap briefly to open a door or chest. For precise building there is the 🎯 \"builder mode\". A gamepad works too."
  ],
  "score": [
   "The leaderboard counts depth: how many meters down you have gone.",
   "Beating the first and second boss counts as a win and earns account XP.",
   "The site's \"Games\" leaderboard: most meters of depth, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": [],
  "ageWhy": "Fights against cartoon monsters (zombies, slimes, bats) and bosses; no blood. A defeated hero is simply \"out of strength\" and gets up at home."
 },
 "kletochki": {
  "name": "Cells",
  "title": "Cells: Free agar.io-Like Game Online – Eat, Grow and Split",
  "h1": "Cells: eat everyone and become the biggest cell",
  "description": "Free agar.io-style browser game: eat dots and smaller cells, split to catch prey, hide behind spikes. 5-minute rounds, play online with friends by link.",
  "lead": "An \"eat and grow\" game like agar.io, but our own (Kletochki in Russian). You are a small cell on a big arena: collect colored dots, eat cells that are at least a quarter smaller than you and run from bigger ones. Split in half to dash after prey, eject mass to go faster or to feed a spike. Spikes are dangerous to big cells, who burst into pieces, but small cells can hide behind them. After 5 minutes the round ends and whoever has the most mass wins.",
  "features": [
   "Online with up to 10 people in one room: \"Play\" joins the shared arena, \"Invite a friend\" makes your own room with a link",
   "Bots fill the arena up to 12 players and play without internet; newcomers are left alone for the first 20 seconds",
   "Split (Space or the ✂️ button), eject mass (W or the 💧 button), spikes that burst big cells",
   "5-minute rounds, a top-10 leaderboard and a podium at the end of each round",
   "Cell skins are free: 8 patterns, any colors and your character's colors",
   "No chat, only emoji; names are filtered for profanity and links; bots are marked 🤖",
   "The same on phone and computer: mouse, keyboard, touch or gamepad",
   "\"🧬 Cell Path\" is online cell evolution: your own lineage, parts bought with DNA (flagellum, eyes, teeth, spikes, photophore, stickiness), Puddle, Reef, Dark Depths, colonies of cells and the move onto land"
  ],
  "rulesTitle": "How to play",
  "rules": [
   "Swim toward the mouse (on a phone, drag your finger anywhere). The bigger the cell, the slower it moves.",
   "Eat colored dots and cells that are at least a quarter smaller than you: cover them almost completely.",
   "Space or ✂️ splits you: one half shoots forward and can catch prey. After 10 to 35 seconds the pieces merge again.",
   "W or 💧 ejects a bit of mass: you can feed a friend or a spike (after 7 ejections the spike \"shoots\" a new one).",
   "Spikes are dangerous to big cells (mass 133 and up): touch one and you burst into pieces. Small cells slip under them.",
   "If you get eaten, press \"Play again\". A round lasts 5 minutes: whoever has the most mass at the end wins.",
   "\"🧬 Cell Path\": eat sugar and cells to earn DNA 🧬. In \"Evolution\" buy parts and place them on your membrane; with \"Stickiness\" cells stay together after splitting (a colony). Milestones unlock the Reef and the Depths, and in the end \"🌱 Onto land\"."
  ],
  "tipsTitle": "Tips",
  "tips": [
   "Don't rush at the start: eat dots and stay away from big cells.",
   "Splitting pays off when prey is close and less than half the size of your half. Otherwise you get torn apart yourself.",
   "For a small cell a spike is a shelter: big cells won't chase you behind it.",
   "A big cell slowly shrinks, so don't stand still; keep looking for new food.",
   "Check the leaderboard: it is best to steer clear of the biggest cell."
  ],
  "faq": [
   [
    "Is this agar.io?",
    "No, it is our own game in the same genre: \"eat and grow\" with cells. The graphics, rules and code are original. You can play for free right on the site, with no download and no sign-up."
   ],
   [
    "Can I play with friends?",
    "Yes: press \"Invite a friend\" and send the link. A room holds up to 10 people and bots fill empty spots. \"Play\" puts you straight into the shared arena with other players."
   ],
   [
    "Can I play without internet?",
    "Yes, \"🤖 With bots\" mode works offline: the same rules, with 11 bots of different personalities."
   ],
   [
    "Is there a chat?",
    "No. The game is for all ages, so there are 8 emoji instead of a chat. Names are checked: profanity, links and phone numbers are rejected."
   ],
   [
    "Does it work on a phone?",
    "Yes: drag your finger anywhere, it works as a joystick, with \"split\" and \"eject\" buttons on the right. You can rotate the phone and play fullscreen."
   ],
   [
    "What is \"Cell Path\"?",
    "An evolution mode where you have your own lineage of cells. With DNA (earned from sugar, eaten cells and minerals) you buy parts such as a flagellum, eyes, a predator mouth, spikes, a photophore, a shell or stickiness, and place them on the membrane. The Puddle, the Reef and the dark Depths unlock step by step, cells form a colony, and in the end your lineage moves onto land. The server counts DNA and stages; nothing is sold for money."
   ]
  ],
  "controls": [
   "The cell swims toward the mouse. Space splits, W ejects a bit of mass.",
   "Drag your finger anywhere on the screen: it works as a joystick. The ✂️ button splits and 💧 ejects mass."
  ],
  "score": [
   "A win means first place by mass at the end of the 5-minute round, if there are at least three players in the room and you survived at least a minute in the round.",
   "The record counts your biggest mass in a single life, not at the end of the round.",
   "The site's \"Games\" leaderboard: biggest mass, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": [],
  "ageWhy": "Online with other players (no chat, only emoji); cells \"eat\" each other in a cartoon way, with no blood."
 },
 "chervyachki": {
  "name": "Worms",
  "title": "Worms: Free slither.io-Like Game Online – Grow and Cut Off Rivals",
  "h1": "Worms: crawl, eat glowing orbs and become the longest",
  "description": "Free slither.io-style browser game: steer a worm, eat glowing orbs and grow. Crash into a rival and you scatter. 5-minute rounds, play with friends.",
  "lead": "A worm game like slither.io (also called the snake game online), but our own (Chervyachki in Russian). You are a little worm on a round arena: collect glowing orbs and grow longer and thicker. Hold the button to run twice as fast, but you will lose length. The main rule: if you crash your head into another worm, you scatter into orbs and others eat them. And if you cut off a rival so that they crash into you, all their orbs go to you.",
  "features": [
   "Online with up to 10 people in one room: \"Play\" joins the shared arena, \"Invite a friend\" makes your own room with a link",
   "Bots fill the arena up to 14 players and play without internet; they don't cut off newcomers",
   "Boost (hold the button, Space or ⚡) for double speed at the cost of length",
   "You scatter into orbs instead of \"dying\": everything you collected goes to others",
   "Skins are free: stripes, polka dots, rainbow, neon and any colors, including your character's colors",
   "5-minute rounds, a top-10 leaderboard and a podium",
   "No chat, only emoji; names are filtered for profanity and links; bots are marked 🤖"
  ],
  "rulesTitle": "How to play",
  "rules": [
   "Your worm crawls toward the mouse (on a phone, drag your finger anywhere, it works as a joystick).",
   "Eat glowing orbs to grow in length and thickness. A long worm turns more slowly.",
   "Hold the mouse button, Space or ⚡ to boost: twice as fast, but you spend length and orbs drop behind you.",
   "Crash your head into another worm and you scatter into orbs. You can't crash into yourself, so your own tail is harmless.",
   "In a head-on collision, the shorter worm loses. The arena edge doesn't kill you: the worm slides along it.",
   "For the first 2 seconds after spawning you are a \"ghost\" and pass through everyone. A round lasts 5 minutes and the longest worm wins."
  ],
  "tipsTitle": "Tips",
  "tips": [
   "Don't dive into a crowd of big worms at the start; collect orbs around the edges.",
   "Cut them off: dash in front of a rival's head so they crash into you and scatter.",
   "Boost in short bursts: to escape or to reach the orbs from another worm.",
   "A big worm can circle a small one in a ring, so don't swim inside.",
   "After a worm scatters there is plenty of food nearby, but plenty of others who want it too."
  ],
  "faq": [
   [
    "Is this slither.io?",
    "No, it is our own game in the same genre: worms that grow and cut each other off. The graphics, rules and code are original. You can play for free right on the site, with no download and no sign-up."
   ],
   [
    "How is it different from Snake?",
    "Snake is the grid-based classic: eat apples and don't hit yourself. Worms is smooth, on a big arena with other players and bots; you can cross your own body and only other worms are dangerous."
   ],
   [
    "Can I play with friends?",
    "Yes: \"Invite a friend\" makes your own room with a link for up to 10 people, with bots filling the other spots. \"Play\" joins the shared arena."
   ],
   [
    "Is this a violent game?",
    "No: worms don't die, they \"scatter into orbs\". The screen dims and you can press \"Play again\" right away. There is no chat, only emoji."
   ],
   [
    "Does it work on a phone?",
    "Yes: drag your finger anywhere and the worm crawls that way, with a ⚡ boost button on the right. It is more comfortable fullscreen."
   ]
  ],
  "controls": [
   "The worm crawls toward the mouse. Hold the mouse button or Space to boost.",
   "A finger anywhere on the screen works as a joystick, and the ⚡ button boosts."
  ],
  "score": [
   "A win means the longest worm at the end of the round, if there are at least three players and you lasted at least a minute in the round.",
   "The record counts your greatest length in a single life.",
   "The site's \"Games\" leaderboard: greatest length, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": [],
  "ageWhy": "Online with other players (no chat, only emoji); worms \"scatter into orbs\" in a cartoon way, with no blood."
 },
 "studio3d": {
  "name": "3D Studio",
  "title": "3D Studio: Free Online 3D World Builder, Like Roblox Studio",
  "h1": "3D Studio: build your own 3D world",
  "description": "Free 3D world builder in your browser, like Roblox Studio: parts, terrain, water, lighting, your own 3D models (.glb, .obj) and scripts. Share by link.",
  "lead": "Build your own 3D world right in the browser, with nothing to install: place blocks, spheres, wedges and ready-made objects, paint them and pick a material, brush on hills, grass and snow, and switch to sunset or night. Bring the world to life with scripts (doors, coins, lava, moving platforms) and walk through it with your own character. You can share the finished world with a link.",
  "features": [
   "Roblox-style parts: block, sphere, cylinder, wedge; 21 materials including brick, wood, metal, glass, neon and grass",
   "Move / resize / rotate arrows with grid snapping, undo, copy and groups",
   "Terrain: raise, lower, smooth and paint with grass, sand, rock and snow; water",
   "Lighting and time of day: dawn, day, sunset, night with stars, and a day-night cycle",
   "Effects: fire, smoke, sparks, confetti, snow, rain, magic and bubbles",
   "Your own 3D models from Blender and Sketchfab: .glb, .gltf, .obj, with accurate collisions",
   "Scripts inside objects like in Roblox: Touched, TweenService, Players, a scoreboard",
   "\"▶ Play\" walks through your world with your character, \"📤 Publish\" shares it by link or in the catalog"
  ],
  "rulesTitle": "How to build your own world",
  "rules": [
   "Open \"3D Studio\" and pick a template: a flat baseplate, an obby, an island, a campfire camp or a winter forest.",
   "\"➕ Part\" adds a block; drag the colored arrows to move, resize and rotate it.",
   "On the right pick a color and material, paint hills in the \"⛰ Terrain\" tab and set the time of day in \"☀ Light\".",
   "\"📜 Script\" → \"📚 Examples\": coin, lava, door, platform. Paste one in and press \"▶ Play\"."
  ],
  "tipsTitle": "Hints",
  "tips": [
   "Hold the right mouse button and move the mouse to look around; WASD to fly, scroll wheel to zoom in and out.",
   "Ctrl+D copies the selection, Ctrl+Z undoes, Ctrl+G groups parts into a model.",
   "A grid of 1 and a 15° angle help you place parts evenly; \"Grid: off\" is for fine-tuning.",
   "Drag your own model right into the studio window: a .glb file from Blender or Sketchfab."
  ],
  "faq": [
   [
    "Is it free?",
    "Yes, \"3D Studio\" is free and runs in the browser, so there is nothing to install. Your world is saved in the browser, and you can publish it after signing in to your account."
   ],
   [
    "How is it similar to Roblox Studio?",
    "Parts, materials, terrain, lighting, your own models, scripts inside objects and a Play button, just like in Roblox Studio. Scripts use familiar names: script.Parent, Touched, TweenService, Players."
   ],
   [
    "Can I upload my own 3D model?",
    "Yes: .glb, .gltf (with .bin and textures) and .obj (with .mtl), up to 100,000 triangles. Only you can see the model until you publish the world and a moderator approves it."
   ],
   [
    "Does it work on a phone?",
    "Yes, but building is easier on a computer with a mouse. On a phone the panels open with the 🌲 and ⚙ buttons and you rotate the camera with a finger."
   ]
  ],
  "controls": [
   "Right mouse button and move to look around, WASD to fly, scroll wheel to zoom. Ctrl+D copies, Ctrl+Z undoes, Ctrl+G groups into a model.",
   "Panels open with the 🌲 and ⚙ buttons and you rotate the camera with a finger. You can build, but a mouse is easier."
  ],
  "score": [
   "There are no scores or records in the studio: it is an editor. You can save a finished world and send friends a link."
  ],
  "tipsMore": [],
  "faqMore": [],
  "ageWhy": "A 3D world builder; worlds made by other players carry their own label."
 },
 "world": {
  "name": "Denchik's World",
  "title": "Denchik's World: Free Roblox-Like 3D Online World with Cars",
  "h1": "Denchik's World: an online 3D world with friends",
  "description": "Free Roblox-like online world in your browser: a kids' town, a Big City with jobs, a 12+ Combat Zone, cars, boats and helicopters. No install.",
  "lead": "Jump in with your own character and explore with friends: from the lobby, teleports lead to the kids' town, the Big City and the Combat Zone. You can walk into every building in the city and ride an elevator to a skyscraper's roof. Hop behind the wheel of a taxi, onto a boat or into a helicopter, and off you go! (The site is Dan4ik37's, and the world is Mir Denchika in Russian.)",
  "features": [
   "A lobby with a fountain and teleports, a world map (M), also in your character's phone",
   "Sunny Town (0+): school, bakery, fire station, vet clinic, ice cream, go-karts",
   "Big City: skyscrapers, a mall, a TV tower, a hotel with a rooftop pool, a canal with bridges; jobs as police officer, doctor, cook, shop assistant and judge",
   "Every building can be entered: lobbies, offices, apartments, shops, an elevator to the roof",
   "Vehicles: taxi, police car, jeeps, boats, helicopters and a plane; drive or ride as a passenger",
   "Combat Zone 12+: cartoon weapons (foam, paint, water), teams and capture points, mercenaries, a port and an airfield",
   "12 military base plots: soon you will be able to found your own base and become its boss",
   "A cafe and a game club: sit at a table for a game of chess, Durak (a Russian card game) or pool with whoever sits across from you",
   "Your own wardrobe character, emotes, chat, friends and a phone"
  ],
  "rulesTitle": "How to play",
  "rules": [
   "WASD to walk, Shift to run, Space to jump, mouse for the camera; on a phone, a joystick and buttons.",
   "E is the action key: sit down, open a door, call an elevator, get into a car. M opens the world map and teleports.",
   "In a car: W/S to accelerate and reverse, A/D to steer, Space to brake, Shift to boost, H to honk, E to get out.",
   "In a helicopter: Space to go up, C to go down, W/S to go forward and back. In a plane: W for throttle, and at speed Space takes off.",
   "In the cities, pick a job at the city hall: tasks pay in-game money and a few 🪙 coins."
  ],
  "tipsTitle": "Tips",
  "tips": [
   "The city helicopter sits on the roof of the \"City-1\" skyscraper. Take the elevator up there.",
   "On a boat you can sail under the bridges along the Big City canal.",
   "The Big City is 16+ and the Combat Zone is 12+: your age is asked once and only you can see it.",
   "Invite a friend to the world and get into the same car: the driver and passengers can see each other."
  ],
  "faq": [
   [
    "Is it free?",
    "Yes. The world runs in the browser, so there is nothing to install. Sign in and your coins, friends and character are saved to your account."
   ],
   [
    "Is this Roblox?",
    "No, it is the Dan4ik37 site's own online world in the same genre: a city, jobs, vehicles and mini-games. The graphics and code are original."
   ],
   [
    "Can I play with friends?",
    "Yes: everyone in the world can see each other. You can invite a friend with a link, sit at a table with them or ride in the same car."
   ],
   [
    "Does it work on a phone?",
    "Yes: a joystick on the left, buttons on the right, and fullscreen in landscape. You can drive a car or fly a helicopter with your finger too."
   ],
   [
    "Why won't the Combat Zone let me in?",
    "The Combat Zone is 12+ and the Big City is 16+. You enter your age once, and nobody but you can see it."
   ]
  ],
  "controls": [
   "WASD to walk, Shift to run, Space to jump, mouse for the camera, E for action, M for the map and teleports. In a car, W/S to accelerate and reverse, A/D to steer, Space to brake.",
   "Joystick on the left, buttons on the right; in landscape you can go fullscreen. Cars and helicopters are controlled by touch too."
  ],
  "score": [
   "There are no records: this is an open world. The city hall job pays in-game money and a few of the site's 🪙 coins."
  ],
  "tipsMore": [],
  "faqMore": [],
  "ageWhy": "Online world: chatting with strangers in the chat."
 },
 "kubomir": {
  "name": "Kubomir",
  "title": "Kubomir: Free Minecraft-Like Game Online, No Download",
  "h1": "Kubomir: an endless world of cubes",
  "description": "Free Minecraft-like block sandbox in your browser: endless world, mine ore, craft tools, build a house and survive the night. Survival, creative, mods.",
  "lead": "Every Kubomir world (a Minecraft-like voxel world) is endless and unique: plains and forests, deserts, snowy mountains, swamps and oceans, caves and ravines with ore and lava. By day, chop trees and mine stone, make a pickaxe, axe and sword at the workbench and smelt iron in a furnace. At night zombies and slimes come out of the dark, so hurry to build a house and place torches. And in Creative mode you get every block at once and can fly.",
  "features": [
   "Endless seeded world: 8 biomes, caves, ravines, lakes, ores (coal, iron, gold, diamonds)",
   "Survival: health and hunger, a day-night cycle, peaceful animals by day and monsters at night",
   "Workbench and recipes, furnace, chests, doors, ladders, torches; water flows, sand falls",
   "Tools of wood, stone, iron, gold and diamond: the better the pickaxe, the more you can mine",
   "Creative: every block and flight; your own site character in first or third person view",
   "Several worlds, saves in the browser, a world file to move to another computer",
   "Mods: your own blocks, items, recipes, ores and scripts in JavaScript and Lua",
   "Achievements: 🪙 coins and XP on the site"
  ],
  "rules": [
   "Press \"➕ New world\", choose \"Survival\" or \"Creative\" and a difficulty. The seed: the same word gives everyone the same world.",
   "On a computer: WASD to walk, mouse to look, left button to break, right button to place or open, Tab for items, 1-9 to pick.",
   "On a phone: joystick on the left, finger on the right to look, ⛏ to break, 🧱 to place, 🎒 for items.",
   "First log → planks → workbench → sticks → wooden pickaxe. Stone → stone pickaxe and furnace. Coal → torches.",
   "Nights are dangerous: build a shelter and light it with torches. Eat when hungry, or your health won't regenerate."
  ],
  "tips": [
   "Mine iron with a stone pickaxe, gold and diamonds with an iron one, and obsidian only with a diamond one.",
   "Diamonds lie deep, below level 16, often near lava. Where water meets lava you get obsidian or cobblestone.",
   "Put a torch on a cave wall and monsters won't spawn there, and you will find your way back.",
   "Sand and gravel fall, so don't dig them out right above your head.",
   "Chests and furnaces open with the right button; Shift plus click moves the whole stack."
  ],
  "faq": [
   [
    "Is this Minecraft?",
    "No. Kubomir is our own game in the same genre (a block sandbox) with its own engine, textures and sounds. You can play for free right in the browser, with no download and no account."
   ],
   [
    "Where is my world stored?",
    "In the browser on this device (it saves itself, even if you close the tab). To move a world, press \"📤\" to get a world file, which you can open on another computer."
   ],
   [
    "Does it work on a phone?",
    "Yes: an on-screen joystick and buttons, and the render distance adjusts itself. On a computer, use mouse and keyboard or a gamepad."
   ],
   [
    "What are mods?",
    "Add-ons for the game: new blocks, items, recipes, ores and behavior. The game includes examples (a new ore with a pickaxe, a trampoline, crystals), and you can build your own mod following the guide from mod.json, images and scripts in JavaScript or Lua."
   ]
  ],
  "controls": [
   "WASD to walk, mouse to look, left button to break, right button to place or open, Tab for items, 1-9 to pick what is in your hand. A gamepad works too.",
   "Joystick on the left, finger on the right to look, ⛏ to break, 🧱 to place, 🎒 for items."
  ],
  "score": [
   "Survival has achievements, and the leaderboard counts how many you have earned. Creative has no record.",
   "The site's \"Games\" leaderboard: most achievements in Survival, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": [],
  "ageWhy": "Cartoon monsters at night (zombies, slimes) and fall damage, with no blood."
 },
 "planet": {
  "name": "Planet",
  "title": "Planet: Free 3D Flight Sim from Orbit to the Ground, in Browser",
  "h1": "Planet: from orbit to grass with no loading screens",
  "description": "Free 3D planet simulator in your browser: fly into space, circle a whole round planet and land anywhere. Day and night, seasons, Moon, eclipses, weather.",
  "lead": "In front of you is a whole round planet, not a flat map. Rise to orbit and look at it from space, then descend with no loading screens all the way down to the grass, land and walk around with your own character. The sun rises and sets as the planet rotates, it is cold near the poles and hot at the equator. A Moon with phases crosses the sky, and there are solar eclipses where the Moon's shadow races across the ground. The time in the game is the same for everyone: your friend sees the same hour and the same Moon phase right now.",
  "features": [
   "A whole round planet: fly from orbit to the ground with no loading screens, terrain streams in by itself",
   "Land anywhere and walk around with your site character",
   "Day and night from the planet's rotation, seasons, local time by longitude",
   "A Moon with phases, neighboring planets and a system map: orbits, phases, upcoming eclipses",
   "Solar eclipses: the Moon's shadow races across the ground and the day gets dark",
   "Weather by latitude's climate: rain, snow and fog, sandstorms in deserts, snowfields near the poles",
   "Time is shared by all players; you can speed up your own, x30 and x300",
   "Works on a phone: joystick and buttons; simpler graphics on weak devices"
  ],
  "rules": [
   "You start in flight over the planet. On a computer: W/S to go forward and back, A/D to strafe, Space and C to go up and down, Shift for speed, drag the mouse to look.",
   "On a phone: joystick on the left to fly, finger on the right to look, ⬆ and ⬇ for up and down, 🚀 for speed.",
   "\"🛰 Orbit\" lifts you into space and \"⬇ Down\" descends to the ground by itself. To land, drop below 100 m and press \"🛬 Land\" (key L).",
   "On the ground you walk; \"✈ Take off\" (L) puts you back in flight.",
   "\"⏩\" (T) speeds up your time x30 or x300 so you can watch the day go by. \"🪐 System\" (M) is a map of orbits, Moon phases and eclipses."
  ],
  "tips": [
   "Want to see a sunset? Press \"⏩\" and watch the sun go down behind the horizon.",
   "\"🪐 System\" shows when the next eclipse is: get into the shadow's path in time.",
   "Deserts lie in the hot belt and snow near the poles: fly north or south and the climate changes.",
   "If your phone gets hot, set graphics to \"Low\" in ⚙️: the terrain gets simpler and the flight smoother."
  ],
  "faq": [
   [
    "Is the planet really round?",
    "Yes. You can fly all the way around it and return to the same point, and from orbit you can see the horizon and the whole planet."
   ],
   [
    "Why does my friend have the same time of day?",
    "Game time is shared and comes from the site's server. You can only speed up your own (\"⏩\"); it doesn't change for other players."
   ],
   [
    "Does it work on a phone?",
    "Yes: an on-screen joystick and buttons. The view distance and terrain detail adjust to your device."
   ],
   [
    "Do I need to download anything?",
    "No. The game runs right in the browser, for free and with no sign-up."
   ]
  ],
  "controls": [
   "W/S to go forward and back, A/D to strafe, Space and C to go up and down, Shift for speed, mouse to look. L to land or take off, T to speed up time, M for the system map.",
   "Joystick on the left to fly, finger on the right to look, ⬆ and ⬇ for altitude, 🚀 for speed; \"🛬 Land\" and \"✈ Take off\" are buttons."
  ],
  "score": [
   "There are no scores: this is a flight and walking simulator on a whole planet. Its time is shared by all players."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "terra": {
  "name": "New Earth",
  "title": "New Earth: Huge 3D World with Caves – Dig, Pile Up, Fly. Free",
  "h1": "New Earth: dig anywhere you like",
  "description": "Free 3D sandbox in your browser: a huge world of mountains, caves, rivers and sea. Dig tunnels, pile up hills, level ground and fly. Earth-like climate.",
  "lead": "A huge living landscape: mountains, gorges, rivers, lakes, caves underground and a sea. You can reshape it any way you like: dig pits and tunnels, pile up hills and level flat plots for building. The climate is logical, just like on Earth: it is hot in the south with deserts, savannas and jungles, colder to the north with taiga, tundra and snow, and snow in the mountains. There is no winter in the hot regions: near a desert it is cooler only on the hills. Weather depends on the place: sandstorms in the desert, dust storms on the steppe, blizzards in winter and hail in the mountains. Day follows night.",
  "features": [
   "A huge world: mountains, gorges, rivers, lakes, a sea and caves underground",
   "Dig and pile up anywhere; \"▭ Level\" makes a flat plot for a house",
   "Climate zones from desert, savanna and jungle to taiga, tundra and snow: the ground changes color",
   "Weather by place: rain and snow, fog, sand and dust storms, hail; day and night",
   "Walk with your own character: it grabs ledges and climbs up; in a cave you can't walk through the ceiling",
   "Flight (F): fly in any direction, the world never ends",
   "The same on phone and computer; on a phone, a joystick and buttons"
  ],
  "rules": [
   "On a computer: WASD to walk, Space to jump, Shift to run, drag the mouse to look. F for flight.",
   "Click the ground to dig, right-click to pile up. Q changes the tool: dig, pile up or \"▭ Level\" a plot.",
   "On a phone: joystick on the left to walk, finger on the right to look, tap the ground to dig. Hold the ⛏ button to choose pile up, level or flight.",
   "Want a cave? Dig down or find an entrance in a mountainside."
  ],
  "tips": [
   "Turn on flight (F) and fly in one direction: the world builds itself as you go, with mountains, rivers and deserts appearing as you get closer.",
   "The farther north, the colder: forest gives way to taiga, then tundra and snow.",
   "Level a plot before building: \"▭ Level\" cuts down a slope and fills in a pit.",
   "A pit on land below sea level stays dry: the sea doesn't flood what you dug."
  ],
  "faq": [
   [
    "Is this Minecraft?",
    "No. Here the terrain isn't made of cubes but smooth like real ground: when you dig, you get a pit with even slopes."
   ],
   [
    "Is the world the same for everyone?",
    "Yes, the world is built from the same seed, so your friend has the same mountains and rivers. You only see your own pits and hills."
   ],
   [
    "Are my changes saved?",
    "Not yet: if you reopen the world, it is untouched again. Saving builds is planned."
   ],
   [
    "Are there trees and plants?",
    "Not yet: climate zones show in the ground color and the weather. Forests and plants are planned."
   ],
   [
    "Does it work on a phone?",
    "Yes: an on-screen joystick and buttons; the view distance adjusts to your device."
   ]
  ],
  "controls": [
   "WASD to walk, Space to jump, Shift to run, mouse to look, F for flight. Click to dig, right-click to pile up, Q to change tool.",
   "Joystick on the left, finger on the right to look, tap the ground to dig. Hold the ⛏ button to choose \"pile up\", \"level\" or flight."
  ],
  "score": [
   "There are no scores: this is a sandbox. Terrain edits stay for the session and you can reshape the world as much as you like."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "unity": {
  "name": "Unity Games",
  "title": "Unity Games Online: Publish Your Unity Game, Play with Friends",
  "h1": "Unity Games: play and publish your own",
  "description": "Play games made in Unity right in your browser. Made one? Export to WebGL with the free Denchik SDK, add the link and get rooms, records and coins.",
  "lead": "This is where games made in Unity by players themselves live. Play right in the browser with nothing to install, and invite friends to a room by link: whoever joins first is the host, and when the host leaves, the next player becomes host. Making games in Unity? Add the Denchik SDK, build your game for WebGL and add a link to it. The site itself provides players with nicknames, records, coins and online rooms of up to 8 people.",
  "features": [
   "Unity games right in the browser, on computer and phone, with nothing to install",
   "Rooms for friends by link: up to 8 players; the first to join is host, and when the host leaves it passes to the next",
   "Fast direct connection between players (WebRTC), going through the site's server when a direct link isn't possible",
   "The Denchik SDK for Unity: player nickname and character, scores, round results, 🪙 coins, pop-up messages",
   "Records for every game and shared site coins, XP for wins",
   "The build stays with its author (GitHub Pages, itch.io); the site only shows and checks it",
   "Games in the catalog are checked by a moderator; with a link you can invite friends right away"
  ],
  "rulesTitle": "How to publish your Unity game",
  "rules": [
   "Open \"Unity Games\" → \"📘 How to make a game\" and press \"📦 Download SDK (zip)\" for the archive with the Unity SDK.",
   "Add the SDK to your Unity project and in the \"Denchik SDK\" menu choose \"Configure build for the site\": the template and compression are set up automatically.",
   "Build the game for WebGL and upload the build folder to GitHub Pages or itch.io.",
   "\"➕ Add your Unity game\" → paste the link to the build's index.html, press \"▶ Check\" and save, either by link or into the catalog."
  ],
  "tipsTitle": "Hints",
  "tips": [
   "Call D37.Init first: the game learns the player's nickname and whether they are signed in.",
   "D37.AddCoins gives coins for a round, and D37.Over(score, win) at the end of the round makes the site's server count the record and coins.",
   "For playing with friends, call D37.Room.Create(): the site shows the room link itself.",
   "In the Unity editor the game works without the site: D37.Simulate adds fake players for testing."
  ],
  "faq": [
   [
    "Is it free?",
    "Yes. Playing, publishing games and using the Denchik SDK are all free."
   ],
   [
    "Where is my game stored?",
    "The build stays with you, on GitHub Pages, itch.io or your own site. The site stores only the link, the title and the description, and shows the game in a protected frame."
   ],
   [
    "Can I play with friends?",
    "Yes: in a game with the Denchik SDK a room is created and the site gives you a link. Up to 8 players; the first to join is host, and if they leave, the next player becomes host."
   ],
   [
    "Why isn't my game in the catalog?",
    "Games reach the catalog after a moderator checks them. But you can play by link right away: send it to your friends."
   ],
   [
    "Which Unity version do I need?",
    "Unity 2021.3 or newer with a WebGL build works. Turn off multithreading in the build; the Denchik SDK does it for you."
   ]
  ],
  "controls": [
   "The catalog uses the mouse. Controls in each game are its own, set by the author in Unity.",
   "The catalog works on a phone. The games themselves are WebGL builds, and they run on a phone if the author made touch controls."
  ],
  "score": [
   "Records and coins are counted by the site's server when a game calls D37.Over(score, win) at the end of a round."
  ],
  "tipsMore": [],
  "faqMore": [],
  "ageWhy": "Games by players hosted on other sites: a moderator checks them, but the author can update the game."
 },
 "krokodil": {
  "name": "Crocodile",
  "title": "Crocodile Online: Draw and Guess Words with Friends, Free",
  "h1": "Crocodile online: draw and guess",
  "description": "Draw-and-guess game in your browser: one draws a secret word, others guess in chat. Up to 10 friends by link or vs a bot. Free, no sign-up. Russian words.",
  "lead": "The classic party game Crocodile (charades), but with drawings instead of gestures. The artist picks one of three words and draws it, and everyone else types guesses in the chat: the earlier you guess, the more points you get, and the artist earns points for every player who guesses. Invite friends by link (up to 10 in one room), play against a bot that draws by itself, or just doodle. The word lists are in Russian.",
  "features": [
   "Online with 2 to 10 people, by link, with no sign-up",
   "Over 450 words on three levels: easy, medium and hard (hard words are worth 1.5 times the points)",
   "Custom words: use your friends' nicknames, memes and in-jokes from the stream",
   "Brush, 16 colors, 4 thicknesses, fill, eraser, undo a stroke",
   "Letter hints, a \"close!\" message only you can see, a timer and rounds",
   "\"Guess the bot's drawing\": 10 drawings for speed, a solo warm-up without friends",
   "Profanity and links are blocked in chat, and you can report a bad drawing"
  ],
  "rulesTitle": "How to play",
  "rules": [
   "Create a room and send the link to your friends. When everyone has joined, the host presses \"Start game\".",
   "The artist picks one of three words and draws it. Writing letters and numbers in the drawing is not allowed; only drawing!",
   "Everyone else types guesses in the chat. If you guess right you get points: the earlier, the more, with a bonus for the first.",
   "Letter hints open up over time. A turn ends when everyone has guessed or time runs out.",
   "Everyone draws in turn. After the last round come the results and the podium."
  ],
  "tipsTitle": "Tips",
  "tips": [
   "For the artist: draw the main thing big first, and the details after. The fill 🪣 saves time.",
   "For guessers: type whatever comes to mind, since wrong guesses don't lose points.",
   "\"🔥 Close!\" means you almost have it: try another ending or a similar word.",
   "For streams: turn on \"Custom words\" and use things your viewers know."
  ],
  "faq": [
   [
    "How many people can play?",
    "From 2 to 10 in one room, and it is most fun with three or more. If the host leaves, the next player carries on the game."
   ],
   [
    "Do I need to sign up?",
    "No: open the link and play. Sign in to your account if you want XP for wins and a spot on the leaderboard."
   ],
   [
    "Can I play alone?",
    "Yes: in \"Guess the bot's drawing\" the bot draws pictures and you guess for speed. Or just doodle and save your picture."
   ],
   [
    "Is it safe for kids?",
    "Profanity and links are blocked in chat, any player's messages can be hidden, and you can report a bad drawing: if half the players report it, the turn is skipped."
   ],
   [
    "Does it work on a phone?",
    "Yes: draw with your finger and type guesses in the chat under the drawing. On a computer there are hotkeys: B for brush, F for fill, E for eraser, Ctrl+Z to undo."
   ]
  ],
  "controls": [
   "Draw with the mouse. B is the brush, F is fill, E is the eraser, Ctrl+Z undoes a stroke. Type guesses in the chat under the drawing and press Enter to send.",
   "Draw with your finger and type guesses in the chat under the drawing. The brush ✏️, fill 🪣 and eraser are buttons next to the canvas."
  ],
  "score": [
   "Whoever guesses earlier gets more points, with a bonus for the first. After the last round come the results and the podium.",
   "You can play solo in \"🤖 Guess the bot's drawing\", whose scores go on the leaderboard, or \"Just doodle\".",
   "The site's \"Games\" leaderboard: most points in \"Guess the bot's drawing\", over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": [],
  "ageWhy": "Online party game: chat and other players' drawings (profanity and links are blocked, and drawings can be reported)."
 },
 "balda": {
  "name": "Balda",
  "title": "Balda Online: 5x5 Word Game vs Computer or a Friend, Free",
  "h1": "Balda online: a word game",
  "description": "Classic Balda word game on a 5x5 grid: add a letter and build words through adjacent cells. Vs computer, on one screen or online. Russian words only.",
  "lead": "The classic pen-and-paper word game Balda: a five-letter word sits in the middle of the grid, and players take turns adding one letter and forming a new word through adjacent cells. You score one point per letter, so longer words are better. Play against the computer, two players on one phone, or invite a friend by link. Note that the words are Russian, so this game is for Russian speakers.",
  "features": [
   "A 5x5 grid and classic rules: place a letter in an adjacent cell and trace the word through adjacent cells with no diagonals",
   "Computer at three levels: Easy, Medium and Hard; it only plays common words",
   "Two players on one screen and online with a friend by link (2 minutes per move)",
   "A dictionary of over 40,000 nouns, so \"no such word\" happens rarely",
   "A move in three steps: cell → letter → word (you can drag a finger across), with \"✕ Cancel\" and \"⌫\" to fix mistakes",
   "Against the computer: \"↶ Undo move\" and 3 hints per game"
  ],
  "rules": [
   "A 5-letter word sits in the middle of the 5x5 grid. Players move in turn.",
   "On your move, place one letter in an empty cell next to existing letters (sharing a side, not a corner).",
   "Form a word by tracing through adjacent cells: up, down, left, right. Each cell once, and the word must pass through the new letter.",
   "Words are nouns in the base form (for example kot, \"cat\", or nozhnitsy, \"scissors\"), and each word can be used once per game.",
   "A word scores as many points as it has letters. If you can't find a word, skip your move.",
   "When the grid is full or after 4 skips in a row, whoever has more points wins."
  ],
  "tips": [
   "Place letters so that you can build a long word yourself and leave your opponent few options.",
   "Look for words that snake around: a path can turn as many times as you like.",
   "Short words of 2-3 letters, such as yozh (hedgehog), uzh (grass snake), osa (wasp), kit (whale), help when you can't see long ones.",
   "Endings like -ka, -ok, -ik help stretch a word: kot becomes kotik."
  ],
  "faq": [
   [
    "Which words are allowed?",
    "Nouns in the base form: nominative case, singular (kot, \"cat\"; mashina, \"car\"). Words that exist only in the plural are allowed too: bryuki (trousers), nozhnitsy (scissors), sani (sleigh). All words are Russian."
   ],
   [
    "Can I move diagonally?",
    "No: both the letter and the word go only through adjacent cells, above, below, left or right."
   ],
   [
    "How do I play online with a friend?",
    "Press \"Online with a friend\" and send the link. The game starts once your friend opens it. You get 2 minutes per move, and if you run out of time your move is skipped."
   ],
   [
    "Do I need to sign up?",
    "No. Sign in only if you want XP for wins and a spot on the leaderboard."
   ]
  ],
  "controls": [
   "Click a cell, then type a letter on your keyboard (an English keyboard layout works too), then trace the word through the cells. Enter is \"Done\", Backspace removes a letter, Esc cancels the move.",
   "Tap a cell, pick a letter, then drag a finger across the letters of the word or tap them one by one and press \"✓ Done\"."
  ],
  "score": [
   "One point per letter of the word. Whoever has more points when the grid is full or after 4 skips in a row wins.",
   "The site's \"Games\" leaderboard: most points in a game on \"Hard\", over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "fillword": {
  "name": "Fillword",
  "title": "Fillword Online: Find the Hidden Words, Daily Puzzle, Free",
  "h1": "Fillword online: find all the words",
  "description": "Free Fillword online, no sign-up: find every hidden word by tracing letters in a snake path. 4x4 to 9x9 grids, a daily puzzle and races. Russian words.",
  "lead": "The whole grid is made of hidden words: each one snakes through adjacent letters (up, down, left or right), and every letter belongs to exactly one word. Find them all! Start with small 4x4 grids and work up to 9x9, and solve the Daily Fillword every day: one grid for all players, with a leaderboard for the day. Note that the words are Russian, so this game is for Russian speakers.",
  "features": [
   "Levels from 4x4 to 9x9: the further you go, the bigger the grid and the longer the words",
   "The Daily Fillword is a new grid every day at 00:00 Moscow time, the same for everyone, with a daily leaderboard",
   "Only familiar words: everyday nouns such as animals, food, objects and professions",
   "Each word can be read on the grid by exactly one path, so there is no guessing",
   "Drag a finger or the mouse across the letters, or tap them one by one; 3 hints per grid",
   "Races with a friend: the same grid for both, 5 minutes"
  ],
  "rules": [
   "Every letter in the grid belongs to a hidden word, and there are no free cells.",
   "A word is formed from adjacent letters: up, down, left or right (not diagonally). The path can turn as many times as you like.",
   "Every letter belongs to exactly one word, so found words \"switch off\" their cells.",
   "Trace the letters of a word (or tap them in order); if it is one of the hidden words, it gets filled in.",
   "Below the grid you can see how many words are left and how many letters each one has. Find them all and the level is complete.",
   "The 💡 hint shows the first letter of one word but lowers your score. Score depends on grid size and speed."
  ],
  "tips": [
   "Start with the corners: a corner letter has only two neighbors, so a word through it is easy to guess.",
   "Look at the list of lengths: if one 3-letter word is left, look for a small island of three cells.",
   "The soft sign, the hard sign and the letter yery never start a word, so a word through them starts somewhere nearby.",
   "Each found word narrows the grid, and the remaining letters often fall into place on their own."
  ],
  "faq": [
   [
    "What is a fillword?",
    "A word-search puzzle where the grid of letters is entirely filled with hidden words that snake through adjacent cells. Unlike a regular word search, the words turn and there are no spare letters."
   ],
   [
    "How is the Daily Fillword different from the levels?",
    "It is the same for all players and changes once a day at midnight Moscow time. You can solve it once, and the daily leaderboard compares scores: faster and without hints is higher."
   ],
   [
    "Can I move diagonally?",
    "No: words go only through adjacent cells, above, below, left or right."
   ],
   [
    "Do I need to sign up?",
    "No. Sign in only if you want XP for solved grids and a spot on the leaderboard."
   ]
  ],
  "controls": [
   "Drag the mouse across the letters with the button held down, or click them one by one. Enter checks, Backspace removes the last letter, Esc resets the word.",
   "Drag your finger across the letters of a word and let go: the word is checked automatically. You can also tap letters one by one."
  ],
  "score": [
   "Score = grid cells x 10 x speed bonus (up to x3), minus 40 for each hint.",
   "The Daily Fillword counts from your first attempt, and it has its own daily leaderboard.",
   "The site's \"Games\" leaderboard: most points in the Daily Fillword, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "sudoku": {
  "name": "Sudoku",
  "title": "Sudoku Online Free: 4 Difficulty Levels and a Daily Sudoku",
  "h1": "Sudoku online",
  "description": "Free Sudoku online, no sign-up: easy to expert levels plus a Daily Sudoku with a daily leaderboard. Pencil notes, hints and undo, on phone and PC.",
  "lead": "Classic 9x9 Sudoku: place the digits 1 to 9 so that none repeats in any row, column or 3x3 box. Every puzzle has exactly one solution. Each day brings a new Daily Sudoku, the same for all players: solve it faster than everyone else and make the day's leaderboard.",
  "features": [
   "4 levels: Easy, Medium, Hard and Expert, and every puzzle has one solution",
   "The Daily Sudoku is new every day at 00:00 Moscow time, with a daily leaderboard",
   "Pencil notes, hints, undo and highlighting of matching digits",
   "A counter of remaining digits and highlighting of the row, column and box",
   "Your game is saved: you can close the tab and continue",
   "Races with a friend: the same sudoku for both, 10 minutes"
  ],
  "rules": [
   "The 9x9 grid is divided into nine 3x3 boxes. Some digits are already filled in.",
   "Each row, each column and each 3x3 box must contain the digits 1 to 9 exactly once.",
   "Select a cell and press a digit. A wrong digit counts as a mistake, and after three mistakes the game is over.",
   "Not sure? Turn on \"Notes\" ✏️ and write the candidates in small digits."
  ],
  "tips": [
   "Look for rows, columns and boxes that are missing only one or two digits.",
   "For each digit, check which cells of a box it can go in: if only one, place it.",
   "Write candidates as notes: when a cell is down to one candidate, that is its answer.",
   "On hard levels look for pairs: two cells with the same two candidates remove those digits from their neighbors."
  ],
  "faq": [
   [
    "How is the Daily Sudoku different from a regular one?",
    "It is the same for all players and changes once a day. You can solve it once, and the daily leaderboard compares time and mistakes."
   ],
   [
    "How many solutions does a Sudoku have?",
    "Exactly one: every puzzle is verified when it is generated. You never need to guess, because everything can be worked out by logic."
   ],
   [
    "Can I play on a phone?",
    "Yes: tap a cell and then a digit on the pad below. On a computer, the 1-9 keys, arrows and Backspace work."
   ]
  ],
  "controls": [
   "Arrow keys select a cell, digits 1-9 fill it in, Backspace, Delete or 0 erase, N toggles notes mode, Ctrl+Z undoes a move.",
   "Tap a cell, then a digit on the pad under the grid. ✏️ is pencil notes."
  ],
  "score": [
   "Score = level base x speed bonus (up to x3) - 50 for each mistake.",
   "The Daily Sudoku is the same for everyone and counts from your first attempt; you may make at most three mistakes.",
   "The site's \"Games\" leaderboard: most points in the Daily Sudoku, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "mahjong": {
  "name": "Mahjong Connect",
  "title": "Mahjong Connect: Match Pairs Online, Free",
  "h1": "Mahjong Connect: match the pairs",
  "description": "Free Mahjong Connect online, no sign-up: link matching tiles with a line of at most two turns. Falling-tile levels, hints, shuffles and friend races.",
  "lead": "Find two identical pictures and connect them: if you can draw a line between them with no more than two turns, the pair disappears. The line may go around the outside of the grid. Clear all the pairs before time runs out and move on to the next level, where tiles start falling down, up, left and right.",
  "features": [
   "Endless levels: the grid grows, there are more pictures and less time",
   "From level 2, tiles \"fall\" in different directions after every pair",
   "Hints 💡 and shuffle 🔀, and if no moves are left the grid shuffles itself",
   "Combos for quick pairs in a row and a bonus for time left",
   "Your game is saved: you can close the tab and continue the level",
   "Races with a friend: the same grid for both, 3 minutes"
  ],
  "rules": [
   "Tap a picture, then an identical one. If they can be connected by a line with at most two turns, the pair disappears.",
   "The line runs only through empty cells and may go outside the edge of the grid.",
   "Clear all the pairs before time ends and the level is complete.",
   "Each level gives you 3 hints and 2 shuffles. When time runs out, you can add a minute once."
  ],
  "tips": [
   "Start from the edges of the grid: tiles there connect most easily.",
   "Look for pairs that sit next to each other or on the same line, which are quick points and combos.",
   "On falling levels, check where the tiles will shift before removing a pair.",
   "Don't spend hints early in a level; they are more valuable when few tiles remain."
  ],
  "faq": [
   [
    "What does \"no more than two turns\" mean?",
    "The line between pictures can go straight, with one bend or with two bends, like a U or an L shape. Three bends are not allowed."
   ],
   [
    "What if there are no moves left?",
    "The grid shuffles itself. You can also press 🔀 to shuffle or 💡 for a hint that shows a pair."
   ],
   [
    "How do I play with a friend?",
    "Press \"Race a friend\" and send the link. You both get the same grid, and whoever scores more in 3 minutes wins."
   ]
  ],
  "controls": [
   "Click a picture, then an identical one. Each level has 3 hints and 2 shuffles, on buttons next to the grid.",
   "Tap the pairs with your finger. The game is saved, so you can close it and continue later."
  ],
  "score": [
   "A pair is 10 points. Pairs made within 4 seconds of each other in a row give a combo of +5 for each one in the streak.",
   "For a cleared level: 10 points for every second left plus 100 x the level number.",
   "The site's \"Games\" leaderboard: most points, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "miner": {
  "name": "Minesweeper",
  "title": "Minesweeper Online Free: Like Windows – 9x9, 16x16, 30x16",
  "h1": "Minesweeper online",
  "description": "Classic Windows Minesweeper in your browser: 9x9, 16x16 and 30x16 grids. First click always safe, long-press flags on phones, records and friend races.",
  "lead": "The classic Minesweeper: open cells, and the numbers tell you how many mines are around. Flag every mine and open everything else as fast as you can. Your first move never hits a mine, and on a phone you place a flag with a long press or the 🚩 button.",
  "features": [
   "Three levels like Windows: Beginner, Intermediate, Expert",
   "The first move is always safe and opens an area right away",
   "\"Chording\": click a number with flags around it to open the neighboring cells",
   "Comfortable on a phone: long press or flag mode 🚩",
   "Races with a friend: the same grid for both"
  ],
  "rules": [
   "A number in an open cell is how many mines are in the eight cells around it.",
   "Click a cell to open it. If it has a mine, the game is over.",
   "Right-click (on a phone, long press) places a flag where you are sure there is a mine.",
   "You win when all cells without mines are open. The faster, the more points."
  ],
  "tips": [
   "Start from the corners of the open area, where the numbers give the most information.",
   "A 1 next to a single closed cell means the mine is exactly there.",
   "If a number already has all its flags around it, the other neighbors are safe: open them by chording.",
   "Sometimes you can't avoid guessing: pick the cell where a mine is least likely."
  ],
  "faq": [
   [
    "How do the levels differ?",
    "Beginner is a 9x9 grid with 10 mines, Intermediate is 16x16 with 40 mines, and Expert is 30x16 with 99 mines. On a phone the Expert grid rotates to vertical."
   ],
   [
    "How do I place a flag on a phone?",
    "Hold your finger on a cell for half a second, or turn on the 🚩 button so every tap places or removes a flag."
   ],
   [
    "How do I play against a friend?",
    "Press \"Race a friend\" and send the link. You both get the same grid, and whoever opens more cells or clears it faster wins."
   ]
  ],
  "controls": [
   "Left click opens a cell, right click places a flag. Clicking a number that already has all its flags around it opens its neighbors. F2 or the smiley starts a new game.",
   "Tap to open, long press for a flag. The \"🚩\" button turns on flag mode so you can place flags with a normal tap."
  ],
  "score": [
   "Points for a win = level base (100, 400 or 1000) x speed bonus up to x3. The leaderboard uses the Intermediate level.",
   "The site's \"Games\" leaderboard: most points (Intermediate), over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "freecell": {
  "name": "FreeCell",
  "title": "FreeCell Solitaire Online Free: Windows-Style Deals #1-32000",
  "h1": "FreeCell Solitaire",
  "description": "Free FreeCell solitaire online, no sign-up: deals 1-32000 like Windows, unlimited undo, hints and auto-collect. On phone and PC, races with a friend.",
  "lead": "A solitaire game where everything depends only on you: all 52 cards are face up from the very start. Four free cells help you shuffle cards around, and the goal is to build all four suits in the foundations from ace to king. Deal numbers match Windows, so you can play the very same deal #1 or the famous unwinnable #11982.",
  "features": [
   "Deals 1-32000 with the same numbers as in Windows, or a random one",
   "Unlimited undo and hints",
   "Cards no longer needed in the columns go to the foundations by themselves",
   "Tap a card and it goes to the foundation, to a fitting column or into a free cell",
   "Races with a friend: the same deal for both, 5 minutes"
  ],
  "rules": [
   "All cards are dealt face up into 8 columns. The goal is to build the 4 suits in the foundations from ace to king.",
   "In the columns, cards go down in descending order with alternating colors: a red seven on a black eight.",
   "Each of the 4 free cells holds one card of any kind. An empty column can take any card.",
   "You can move several cards at once if you have enough free cells and empty columns: (cells + 1) x 2 for each empty column."
  ],
  "tips": [
   "Don't fill all the cells at once; without them you can't even move two cards.",
   "An empty column is worth more than a free cell: it doubles the number of cards you can move.",
   "Free the aces and twos first, since they go to the foundations by themselves.",
   "Almost every deal is winnable. If you get stuck, undo some moves and try another path."
  ],
  "faq": [
   [
    "Can every deal be solved?",
    "Almost all. Out of 32,000 Windows deals only #11982 can't be solved, and you can try that one too."
   ],
   [
    "Do the numbers match Windows?",
    "Yes, deals are generated the same way as in Windows FreeCell, so deal #1 is identical here and there."
   ],
   [
    "How is the score counted?",
    "10 points for every card in the foundations plus a speed bonus if you finish the solitaire."
   ]
  ],
  "controls": [
   "Drag cards with the mouse or click them and the card goes to its best spot. Ctrl+Z undoes a move.",
   "Drag cards with your finger or just tap them. Cards no longer needed in the columns go to the foundations by themselves."
  ],
  "score": [
   "+10 points for each card in the foundations plus a time bonus. Deals are numbered like in Windows: #1-32000.",
   "The site's \"Games\" leaderboard: most points, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "kosynka": {
  "name": "Klondike Solitaire",
  "title": "Klondike Solitaire Online Free: Draw 1 or Draw 3",
  "h1": "Klondike Solitaire",
  "description": "Free Klondike solitaire online, no sign-up: draw 1 or draw 3, unlimited undo, hints and auto-collect. Windows scoring, saved games, friend races.",
  "lead": "The classic Windows solitaire (called Kosynka in Russian) right in your browser, on phone and computer. Build all the cards into four foundation piles, each suit from ace to king. You can drag cards or just tap them: the card goes to a fitting spot by itself.",
  "features": [
   "Draw 1 (easier) and draw 3 (harder) modes",
   "Unlimited undo and hints 💡",
   "Tap a card and it goes to the foundation or a fitting column by itself",
   "Auto-collect: when all cards are face up, the solitaire finishes itself",
   "The game is saved, so you can close the tab and continue",
   "Races with a friend: the same deal for both, 5 minutes"
  ],
  "rules": [
   "The goal is to place all 52 cards onto the four foundation piles, each suit in order from ace to king.",
   "In the columns, cards go down in descending order with alternating colors: a red nine on a black ten.",
   "Only a king (or a sequence that starts with one) can go into an empty column.",
   "If you have no moves, draw from the stock (one or three cards). When the stock runs out, flip it over and go through it again."
  ],
  "tips": [
   "First, turn over the face-down cards in the long columns.",
   "Don't rush cards to the foundation: sometimes you need them in the columns to move cards of the other color.",
   "Empty a column only when you have a king to put there.",
   "If you get tangled up, undo a few moves and try a different way."
  ],
  "faq": [
   [
    "How is \"draw 1\" different from \"draw 3\"?",
    "With draw 1, the stock turns over one card at a time, so the solitaire comes out more often. With draw 3, three cards are turned over at once and you can play only the top one, which is harder."
   ],
   [
    "How is the score counted?",
    "Like in Windows: stock to column +5, any card to the foundation +10, turning over a face-down card +5, foundation back to column -15, a new pass through the stock -100 (draw 3: -20). Finishing the solitaire earns a speed bonus."
   ],
   [
    "Can every deal be solved?",
    "No. As in classic Klondike, some deals can't be finished. Undo and a new deal help."
   ]
  ],
  "controls": [
   "Drag cards with the mouse or just click: the card goes to its best spot, the foundation first. Ctrl+Z undoes a move.",
   "Drag cards with your finger or tap them. The game is saved, so you can come back later."
  ],
  "score": [
   "Points as in Windows: stock to column +5, to the foundation +10, turning a card over +5, foundation back -15, a new pass through the stock -100 (draw 3: -20).",
   "A finished solitaire earns a bonus: the faster, the bigger.",
   "The site's \"Games\" leaderboard: most points, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "pauk": {
  "name": "Spider Solitaire",
  "title": "Spider Solitaire Online Free: 1, 2 and 4 Suits",
  "h1": "Spider Solitaire",
  "description": "Free Spider solitaire online with no sign-up: one, two or four suits, unlimited undo and hints. Build 8 stacks from king to ace. On phone and PC, game is saved.",
  "lead": "Classic Windows Spider Solitaire: 104 cards, 10 columns and 5 deals from the stock. Build single-suit sequences in the columns from king to ace; a finished sequence leaves the table. Start with one suit, and once you get the hang of it, try two and four.",
  "features": [
   "Three levels: 1 suit (easy), 2 suits and 4 suits (hard)",
   "Unlimited undo and hints",
   "Drag with your finger or tap: the card goes to the best spot by itself",
   "A finished suit from king to ace is removed automatically",
   "The game is saved: you can close the tab and continue"
  ],
  "rules": [
   "You can place a card on a card one rank higher of any suit: an eight on a nine.",
   "You can move several cards at once only if they are the same suit and run in descending order.",
   "A single-suit sequence from king to ace leaves the table. Complete 8 of them and the solitaire is won.",
   "If you have no moves, deal from the stock: one card on each column (every column must have at least one card)."
  ],
  "tips": [
   "Turn over the face-down cards first.",
   "Place cards on cards of the same suit, since those sequences can be moved as a whole later.",
   "An empty column is the most valuable thing: use it to take apart long mixed-suit sequences.",
   "Before dealing from the stock, tidy up, because the new cards will cover every column."
  ],
  "faq": [
   [
    "How many suits should I pick?",
    "If it is your first time, one: that way the solitaire works out most often. Two suits is medium and four is for experienced players."
   ],
   [
    "How is the score counted?",
    "You start with 500 points. Each move costs 1 point and each completed suit gives +100."
   ],
   [
    "Why can't I deal the cards?",
    "By the rules, you can deal from the stock only when all ten columns have at least one card."
   ]
  ],
  "controls": [
   "Drag cards with the mouse or click: the card finds a fitting spot by itself. Ctrl+Z undoes a move.",
   "Drag with your finger or tap a card. Tapping the stock deals one card to each column."
  ],
  "score": [
   "Score = 500 - number of moves + 100 for each completed suit. The leaderboard uses the 1-suit variant.",
   "The site's \"Games\" leaderboard: most points (1 suit), over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": []
 },
 "blocks": {
  "name": "Blocks",
  "title": "Blocks: Free Block Blast-Like Puzzle Game Online",
  "h1": "Blocks: clear lines with shapes",
  "description": "Free browser puzzle with Block Blast and 1010! rules: place shapes on an 8x8 grid, clear full rows and columns, chain combos. No sign-up, race a friend by link.",
  "lead": "A calm but addictive puzzle. Three shapes wait at the bottom: drag them onto the grid. Fill a whole row or column and the line disappears and scores points. Clear several lines at once and in a row to get combos. The game ends when no shape fits, and your progress is saved, so you can close the tab and continue later.",
  "features": [
   "An 8x8 grid and three shapes at a time, like in Block Blast",
   "Combos for lines in a row, a bonus for several lines at once and for a clear board",
   "The game is saved: close the tab and you continue from the same spot",
   "Race a friend by link: the same shapes for both, 3 minutes",
   "Touch controls on a phone and mouse on a computer"
  ],
  "rules": [
   "Drag a shape from the bottom row onto the grid. You can also tap a shape, then a cell. Shapes can't be rotated.",
   "Fill a whole row or column and the line disappears. Each cell of a shape gives 1 point, a line gives 80, two at once give 240, three give 480.",
   "Clear lines at least once every three moves in a row to build up the combo and the score multiplier (up to x5). Clear the whole grid for another +300.",
   "Place all three shapes and new ones appear. If none fit, the game is over; once per game you can take new shapes."
  ],
  "tips": [
   "Keep free space for big shapes: the 3x3 square and the 5-cell bar.",
   "Place shapes tight against the edges and each other, because single holes are hard to fill later.",
   "Before placing the first shape, look at all three and find a spot for each.",
   "Try to clear two or three lines at once and don't break the combo."
  ],
  "faq": [
   [
    "Is this Block Blast?",
    "No, it is our own game with similar rules: shapes go onto an 8x8 grid and full lines disappear. You can play right in the browser, with nothing to install."
   ],
   [
    "How do I compete with a friend?",
    "Press \"Race a friend\" and send the link. You both get the same shapes, the game lasts 3 minutes, and whoever scores more wins."
   ],
   [
    "Is the game saved?",
    "Yes, on this device: you can close the page and come back later, and the game continues from the same spot."
   ]
  ],
  "controls": [
   "Drag shapes with the mouse, or click a shape and then a cell on the grid.",
   "Drag shapes with your finger, or tap a shape and then a cell."
  ],
  "score": [
   "A win for your account is 2000 points or more. The game is saved, so you can continue it later.",
   "The site's \"Games\" leaderboard: most points, over 7 days and all time. Sign in on the site to appear on it."
  ],
  "tipsMore": [],
  "faqMore": []
 }
};
