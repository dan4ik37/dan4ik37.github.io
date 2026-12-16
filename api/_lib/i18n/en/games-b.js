// English texts of the /en/games/<id> pages (batch b). Same shape as the Russian source in api/_lib/games-seo.js; checked by scripts/i18n-test.mjs.
export default {
  "2048": {
    "name": "2048",
    "title": "Play 2048 Online Free - Race a Friend in 3 Minutes",
    "h1": "2048 Online",
    "description": "Play 2048 online for free: arrow keys, WASD or swipes on your phone. Competition mode: score the most points in 3 minutes against a friend via a link.",
    "lead": "The classic puzzle: slide the tiles, merge matching numbers and try to reach 2048. Works on PC and phone. Want some thrill? Invite a friend: you both get the same tiles, and in 3 minutes you will find out who plays better.",
    "features": [
      "Controls: arrow keys, WASD or swipes",
      "\"Competition\" with a friend via a link: identical new tiles for both of you, 3 minutes, the higher score wins",
      "Your best score is saved and goes to the site's leaderboard",
      "No sign-up and no ads while you play"
    ],
    "rules": [
      "The board is 4x4. Each move slides all tiles as far as they go in the chosen direction.",
      "When two equal tiles collide they merge into one: 2 + 2 = 4, 4 + 4 = 8, and so on.",
      "Every merge scores points equal to the value of the new tile.",
      "After each move a new tile, 2 or 4, appears in an empty cell.",
      "The goal is to build the 2048 tile. The game ends when there are no moves left."
    ],
    "tips": [
      "Pick a corner and keep your biggest tile in it. Do not move it out unless you really have to.",
      "Stick mostly to two or three directions and use the fourth only when you have no other choice.",
      "Fill the row along your corner in descending order: 1024, 512, 256... so the merges chain together."
    ],
    "faq": [
      [
        "How do I play 2048 on my phone?",
        "Swipe across the board in the direction you want and the tiles will slide. There is nothing to download."
      ],
      [
        "How do I compete with a friend in 2048?",
        "Press \"Competition\" and send your friend the link. You both get the same new tiles, and after 3 minutes the scores are compared."
      ],
      [
        "What do I do after reaching 2048?",
        "Keep going and build 4096 and beyond. Your score keeps growing."
      ]
    ],
    "controls": [
      "Arrow keys or WASD slide the tiles. Ctrl+Z undoes a move.",
      "Swipe across the board in the direction you want."
    ],
    "score": [
      "A win is counted as soon as the 2048 tile is built, and after that you can keep playing for a high score. A game where you undid more than two moves does not count for leaderboards or XP.",
      "The Games leaderboard: most points over the last 7 days and of all time. Sign in to the site to appear on it.",
      "Achievement \"2048!\": build the 2048 tile.",
      "Sometimes a daily quest: \"Score 2000+ points\"."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "domino": {
    "name": "Dominoes",
    "title": "Play Dominoes Online Free - Kozyol with Bots or Friends",
    "h1": "Dominoes Online (Kozyol)",
    "description": "Kozyol dominoes right in your browser: 2-4 players, vs bots or online with friends via a link. Boneyard, blocked games, play to 51 or 101. Free, no sign-up.",
    "lead": "Classic yard dominoes (known in Russia as Kozyol, or \"the Goat\"): match tiles by the number of pips, draw from the boneyard when you cannot play, and be the first to get rid of your tiles to score all the points left in your opponents' hands. The first to reach 51 (or 101) wins, and whoever has the fewest points is the \"goat\". Play against bots or invite friends: up to four players at one table.",
    "features": [
      "28 tiles, 2-4 players, 7 tiles each",
      "With or without the boneyard (\"block\" game), play to 51 or to 101 points",
      "Bots, both simple and tricky: you can start playing right away, no friends needed",
      "Online via a link for up to 4 people, empty seats are filled by bots, and a bot replaces anyone who leaves",
      "Fair deal: the table host validates the moves and tiles are passed around encrypted",
      "Two-tap moves: select a tile and see where it will go; changed your mind? \"Cancel\""
    ],
    "rules": [
      "Everyone is dealt 7 tiles, and the rest form the boneyard.",
      "The player holding the 1-1 double goes first (if nobody has it, then 2-2, 3-3 and so on).",
      "On your move, attach a tile with a matching number of pips to either end of the chain. Doubles are laid crosswise.",
      "If you cannot play, draw from the boneyard one tile at a time until you find one that fits. If the boneyard is empty, you pass.",
      "Play all your tiles and you win the round: you score the sum of the pips left in your opponents' hands.",
      "A \"fish\" (blocked game) is when nobody can move: the round goes to whoever has fewer pips in hand.",
      "The game goes to 51 or 101 points. Whoever has the fewest points at the end is the \"goat\"."
    ],
    "tips": [
      "Get rid of heavy tiles and doubles early: they cost a lot at the end of a round.",
      "Keep the numbers you hold the most of on the open ends, so you always have a tile to play.",
      "Watch which numbers your opponent drew on: they do not have them, so close the ends with those numbers."
    ],
    "faq": [
      [
        "Why is the game called Kozyol?",
        "In Russian dominoes, the player with the fewest points loses and becomes the \"kozyol\" (the goat). It is a joking name, and people have been playing it in courtyards for decades."
      ],
      [
        "Can I play with friends online?",
        "Yes. Press \"Online with friends\" and send the link: up to 4 people can sit at the table, and empty seats can go to bots."
      ],
      [
        "How is the game without the boneyard different?",
        "Without the boneyard, the extra tiles stay out of play: if you cannot move, you pass straight away. It is faster and blocked games happen more often."
      ],
      [
        "Do I need to sign up?",
        "No. Sign in only if you want XP for wins and a place on the leaderboard."
      ]
    ],
    "controls": [
      "Click a tile, then an end of the chain (if it fits both). Left and right arrows pick the end, Enter plays the move, Esc cancels.",
      "Tap a tile, then \"Play\" or tap it again. Tapping elsewhere cancels."
    ],
    "score": [
      "The round winner gets the sum of the points in the opponents' hands. The game goes to 51 or 101 points.",
      "The Games leaderboard: most points in games against bots, over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "chess": {
    "name": "Chess",
    "title": "Play Chess Online Free - vs Computer, 2 Players or a Friend",
    "h1": "Chess Online",
    "description": "Chess in your browser, no sign-up: vs the computer on three levels, two players on one screen, or a friend via a link. Full rules incl. castling and en passant.",
    "lead": "Classic chess with all the rules. Start with \"Beginner\" if you are just learning, or try to beat the \"Master\". You can undo a move, flip the board, play two players on one phone or invite a friend with a link.",
    "features": [
      "All the rules: castling, en passant, pawn promotion, check, checkmate and stalemate",
      "Draws by the 50-move rule, threefold repetition and insufficient material",
      "Computer on three levels: Beginner, Amateur and Master",
      "Two players on one screen, or online with a friend via a link",
      "Highlighted legal moves, last move and check; game record"
    ],
    "rules": [
      "White moves first. Tap a piece to highlight the squares it can go to, then tap a square.",
      "Castling is a king move of two squares towards a rook (if neither the king nor the rook has moved and the squares are not attacked).",
      "A pawn that reaches the last rank is promoted to a queen, rook, bishop or knight of your choice.",
      "Checkmate: the king is in check and cannot escape, so you win. Stalemate: no legal moves but no check, a draw."
    ],
    "tips": [
      "In the opening, take the center with pawns and develop your knights and bishops.",
      "Castle early: the king is safe in the corner.",
      "Before every move, check that you are not leaving a piece under attack."
    ],
    "faq": [
      [
        "How do I play chess with a friend online?",
        "Press \"Online with a friend\" and send the link. You play White, your friend plays Black, and moves are checked automatically."
      ],
      [
        "How strong is the computer?",
        "\"Beginner\" often blunders, \"Amateur\" is a solid mid-level player, and \"Master\" calculates lines 4 plies ahead."
      ],
      [
        "Can I undo a move?",
        "Yes, in games against the computer and in two-player games on one screen there is an \"Undo move\" button."
      ]
    ],
    "controls": [
      "Click a piece to highlight its moves, then click a square. Esc clears the selection.",
      "Tap a piece, then a square. Online, the move is first shown on the board: \"Play\" or \"Cancel\"."
    ],
    "score": [
      "Wins against the computer on \"Master\" level go to the leaderboard. Against the computer you can undo one move per game; if you undo more, the game becomes a practice game.",
      "The Games leaderboard: most wins against \"Master\", over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [
      "Develop your knights and bishops before the queen: an early queen becomes a target for minor pieces.",
      "When you are winning, trade pieces: the fewer pieces on the board, the easier it is to convert your advantage into checkmate."
    ],
    "faqMore": []
  },
  "arena": {
    "name": "Arena",
    "title": "Arena - 1v1 Online Shooter vs a Friend, Like Brawl Stars, Free",
    "h1": "Arena: 1v1 Shootout",
    "description": "Browser 1v1 real-time shootout: run, hide in bushes, charge your super and beat your rival. Vs a bot or a friend via a link, two-thumb phone controls.",
    "lead": "Short, fast one-on-one matches: you have a three-charge blaster, bushes that hide you, health packs and a super that charges as you land hits. The first to 5 wins takes the match, or whoever has more after two and a half minutes. You play as your own character from the site's wardrobe.",
    "features": [
      "Real-time 1v1 matches, first to 5 wins",
      "Two-thumb phone controls: move and aim, like in mobile shooters",
      "Bush cover, health packs and a fan-shaped super attack",
      "A bot on three levels, or online with a friend via a link (a direct connection between phones)",
      "Your own character from the wardrobe, blaster in hand"
    ],
    "rules": [
      "Left thumb moves (the joystick appears where you touch). On PC, use WASD or the arrow keys.",
      "Right thumb aims: drag and release to fire. A quick tap fires at the nearest opponent. On PC, use the mouse and click.",
      "You have 3 charges, and they refill on their own. Hits charge your super (the lightning button or Space).",
      "In bushes you cannot be seen until you fire or until the opponent gets right next to you. The heart is a health pack.",
      "The first to get 5 wins takes the match. If nobody gets there in 2.5 minutes, whoever has more wins."
    ],
    "tips": [
      "Do not fire all three charges at once: keep one to finish your opponent off.",
      "Lead your shots: aim where your opponent is running.",
      "If you are sitting in a bush, wait for your opponent to come close and hit them with a point-blank super."
    ],
    "faq": [
      [
        "Is this Brawl Stars?",
        "No, it is our own browser game in a similar genre: short shootouts in a small arena. There is nothing to download."
      ],
      [
        "How do I play with a friend?",
        "Press \"Online with a friend\" and send the link. The game connects the phones directly, so the lag is low."
      ],
      [
        "Can I play on my phone?",
        "Yes, the controls are made for two thumbs. On a small screen the arena rotates to portrait."
      ]
    ],
    "controls": [
      "WASD or arrow keys move, the mouse aims, click fires, Space or the right mouse button is the super.",
      "Left thumb moves (the joystick appears where you touch), right thumb aims: drag and release to fire, a quick tap fires at the nearest opponent. The lightning button is the super."
    ],
    "score": [
      "A match goes to 5 wins or 2.5 minutes. Wins against the hard bot go to the leaderboard; an online win against a friend also gives XP.",
      "The Games leaderboard: most wins against the hard bot, over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [
      "Grab the health pack when your opponent is far away, otherwise they will be waiting for you there.",
      "The super is a fan of five shots: it is easier to hit a running opponent with it than with a single shot."
    ],
    "faqMore": [],
    "ageWhy": "A shootout between two cartoon characters (no blood)."
  },
  "nardy": {
    "name": "Backgammon (Long Nardy)",
    "title": "Long Nardy Online - Play Free vs a Bot or a Friend",
    "h1": "Long Nardy Online (Long Backgammon)",
    "description": "Long nardy (Russian long backgammon) in your browser: vs a bot or online with a friend via a link. Head rule, blocks, mars. No sign-up, phone and PC.",
    "lead": "Classic long nardy (long backgammon): each player has 15 checkers on the head, the dice decide how far the checkers move, and there is no hitting, you can only block your opponent's path. Bring all your checkers around the board into your home and bear them off first. If your opponent has not borne off a single checker, that is a mars.",
    "features": [
      "All the long nardy rules: the head, doubles, no block of 6 checkers in a row, you must use the maximum dice",
      "A bot on two levels, from practice to a serious game",
      "Online with a friend via a link: the table host rolls the dice and the moves are checked",
      "Hints: which checker can move and where"
    ],
    "rules": [
      "Each player has 15 checkers on the \"head\". You both move around the board in the same direction, starting from opposite corners.",
      "Roll two dice: each one is a move of one checker by that many points. A double gives four moves.",
      "You cannot land on a point occupied by an opponent's checker. Only one checker may leave the head per turn (on the first move with 6-6, 4-4 and 3-3, two).",
      "You cannot build a block of 6 checkers in a row unless at least one opposing checker is ahead of it.",
      "You must use the dice as fully as possible; if you can only play one, you must play the larger.",
      "When all 15 checkers are home, you can bear them off. Bear off all of them first and you win; if your opponent has borne off none, it is a mars."
    ],
    "tips": [
      "Do not rush to take checkers off the head, but do not keep them there until the end either: you may run out of moves.",
      "Take points in your opponent's path: six in a row is not allowed, but five is, and it is a strong barrier.",
      "Doubles early on are a chance to get checkers off the head quickly."
    ],
    "faq": [
      [
        "How is long nardy different from short nardy?",
        "In long nardy checkers never hit each other, everyone starts from the \"head\", and both players move in the same direction."
      ],
      [
        "How do I play nardy with a friend online?",
        "Press \"Online with a friend\" and send the link. The table host rolls the dice, and moves are checked automatically."
      ],
      [
        "What is a mars?",
        "A win where your opponent has not borne off a single checker. It counts as a double win."
      ]
    ],
    "controls": [
      "Click a checker, then a point. Ctrl+Z undoes a step within a turn, Esc clears the selection.",
      "Tap a checker, then the point it will go to. The game will not let you make an illegal move and will say \"You cannot move like that\"."
    ],
    "score": [
      "To win, bear off all 15 checkers first; a \"mars\" is a double win. Wins against the hard bot go to the leaderboard.",
      "The Games leaderboard: most wins against the hard bot, over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "ludo": {
    "name": "Ludo",
    "title": "Play Ludo Online Free - with Friends and Bots",
    "h1": "Ludo Online",
    "description": "The Ludo board game (like Ludo King) in your browser: roll the die, capture rivals and bring all 4 tokens home first. With bots or online with up to 4 friends.",
    "lead": "The classic dice-and-tokens game the whole family plays. Roll a six to bring a token out, capture your rivals' tokens, hide on safe star squares and bring everyone home first. Play with bots or invite friends with a link.",
    "features": [
      "2-4 players: with bots or online with friends via a link",
      "Ludo King rules: a six to leave the yard, extra roll, capturing, safe squares",
      "The table host rolls the die, so it cannot be rigged",
      "Comfortable on a phone: the board fills the whole screen width"
    ],
    "rules": [
      "Each player has 4 tokens in the yard. You need to roll a 6 to bring a token onto the start square.",
      "A token moves around the board by the number rolled, then along its own colored lane to the finish.",
      "Land on a square with an opponent's token and it goes back to its yard. Star squares and start squares are safe.",
      "A six, a capture or a token reaching the finish gives you another roll. Three sixes in a row and the turn is lost.",
      "You need the exact number to finish. Whoever brings all 4 tokens home first wins."
    ],
    "tips": [
      "Do not keep all your tokens in the yard: on a six, bring out a new one so you have options.",
      "Step onto a star when an opponent is close behind you, because you cannot be captured there.",
      "If you can capture an opponent's token, almost always do it: you also get an extra roll."
    ],
    "faq": [
      [
        "How do I play Ludo with friends?",
        "Press \"Online with friends\" and send the link. Up to 4 players can sit at the table, and empty seats can go to bots."
      ],
      [
        "Is this Ludo King?",
        "No, it is our own browser version with the same rules. There is nothing to download."
      ],
      [
        "Can I play alone?",
        "Yes, with bots: from one to three opponents."
      ]
    ],
    "controls": [
      "Click the die to roll and click a token to move it. Esc clears the selection.",
      "Tap the die, then the token you want to move."
    ],
    "score": [
      "Wins go to the leaderboard. Online, the table host rolls the die, so it cannot be rigged.",
      "The Games leaderboard: most wins, over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [
      "When you are close to the finish, keep a spare token out on the track: the exact number you need does not always come up."
    ],
    "faqMore": []
  },
  "pool": {
    "name": "Pool",
    "title": "Play 8-Ball Pool Online Free - vs Bot, 2 Players or a Friend",
    "h1": "8-Ball Pool Online",
    "description": "American 8-ball pool in your browser: vs a bot, two players on one phone, or online with a friend via a link. Aim line, shot power, fouls, ball in hand.",
    "lead": "Pot all your balls, solids or stripes, and the black 8 last. The aim line shows where the cue ball and the target ball will go, and you set the power by pulling the bar back. Play against a bot, pass the phone to a friend or invite an opponent online.",
    "features": [
      "American 8-ball pool: 15 balls, break, groups, fouls and ball in hand",
      "A bot on three levels, from beginner to sniper",
      "Two players on one phone: pass it back and forth",
      "Online with a friend via a link: both of you see the same table",
      "Comfortable on a phone: the table rotates to portrait"
    ],
    "rules": [
      "Break: place the white cue ball in the left quarter of the table and break the rack.",
      "The first ball potted after the break decides your group: solids (1-7) or stripes (9-15).",
      "Pot one of your balls and you shoot again. Miss and the turn passes to your opponent.",
      "A foul is a potted cue ball, a miss, or hitting an opponent's ball first. After a foul your opponent places the cue ball anywhere.",
      "When your balls are gone, pot the black 8. Pot it early or with a foul and you lose."
    ],
    "tips": [
      "Aim so that the white circle at the end of the line touches the target ball on the side opposite the pocket.",
      "Do not always hit at full power: a soft shot is more accurate and leaves the cue ball in a good spot.",
      "With ball in hand, place the cue ball directly in line with the ball and the pocket."
    ],
    "faq": [
      [
        "Can two people play pool on one phone?",
        "Yes, choose \"Two players on one screen\": you take turns shooting on the same device."
      ],
      [
        "How do I play with a friend online?",
        "Press \"Online with a friend\" and send the link. Shots are sent over the network and each browser works out the result itself, so it cannot be faked."
      ],
      [
        "Do I need to download anything?",
        "No, pool runs right in your browser on phone and PC."
      ]
    ],
    "controls": [
      "Aim with the mouse: the line shows where the cue ball and target ball will go. Set the power by pulling the bar on the right down, then release to shoot.",
      "Aim with your finger on the table and set the power with the bar on the right. You can play two players on one phone."
    ],
    "score": [
      "Wins against the hard bot go to the leaderboard. Online, both browsers recalculate each shot the same way, so the outcome cannot be faked.",
      "The Games leaderboard: most wins against the hard bot, over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [
      "Before you shoot, think about where the cue ball will stop: a good position for the next ball matters more than a flashy hard shot."
    ],
    "faqMore": []
  },
  "durak": {
    "name": "Durak",
    "title": "Play Durak Online Free - Card Game with Friends and Bots",
    "h1": "Durak Online (Throw-in Durak)",
    "description": "Throw-in Durak with a 36-card deck in your browser: play bots or online with friends via a link, up to 4 players. No sign-up or download, phone and PC.",
    "lead": "Classic throw-in Durak, the Russian card game: trump, discard, \"Take\" and \"Beaten\". Play against bots when you want a quick game, or invite friends: up to four people at a table, and bots fill empty seats. Each player's cards are encrypted, so nobody can peek at another hand.",
    "features": [
      "Throw-in Durak with 36 cards, 2-4 players",
      "Bots: you can play right away, no friends or sign-up needed",
      "Online with friends via a link, and a bot replaces anyone who leaves",
      "Fair deal: the table host validates the moves and cards are passed around encrypted",
      "Win count and leaderboard"
    ],
    "rules": [
      "Everyone is dealt 6 cards. The face-up card under the deck sets the trump suit.",
      "The player with the lowest trump goes first. A move is playing any card.",
      "To beat a card, play a higher card of the same suit or any trump. A trump can only be beaten by a higher trump.",
      "The other players may throw in cards of the same rank as any already on the table, up to 6 per round.",
      "If you cannot beat, say \"Take\" and pick up all the cards on the table. If you beat everything, it is \"Beaten\" and you attack next.",
      "After each round everyone draws up to 6 cards from the deck. The last player left holding cards is the durak (the fool)."
    ],
    "tips": [
      "Do not spend your trumps early: they decide the endgame, when the deck runs out.",
      "Lead with low cards and pairs: it is harder for your opponents to beat them.",
      "Remember the cards that have been played, and by the end of the game you will know what your opponents hold."
    ],
    "faq": [
      [
        "Can I play Durak with friends online?",
        "Yes. Press \"Online with friends\" and send the link. Up to 4 players can sit at the table, and empty seats can go to bots."
      ],
      [
        "Is this the passing or the throw-in version?",
        "Throw-in: everyone except the defender can throw in cards."
      ],
      [
        "Do I need to sign up?",
        "No. Sign in only if you want XP for wins and a place on the leaderboard."
      ]
    ],
    "controls": [
      "Click a card, then the card you want to beat. The \"Take\" and \"Beaten\" buttons are below the table. Esc cancels your selection.",
      "Tap your card, then the card on the table. To throw in, tap a card of the same rank."
    ],
    "score": [
      "Wins go to the leaderboard: games where somebody else ended up as the durak. Winning online with friends gives more XP than playing bots.",
      "The Games leaderboard: most wins, over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [
      "The last card of the deck is the trump under the pile, and it goes to whoever draws last, so work out who will get it."
    ],
    "faqMore": []
  },
  "uno": {
    "name": "One!",
    "title": "One! - Uno-Style Card Game Online with Friends, Free",
    "h1": "One! - Cards with Uno Rules",
    "description": "A card game with Uno rules in your browser: play bots or online with up to 4 friends via a link. Skip, reverse, +2, wilds and the \"One!\" call. No download.",
    "lead": "Know Uno? Then you already know how to play (the game is called Odna!, Russian for \"One!\"). Play a card of the same color or value, hit your rivals with +2 and +4, reverse the order and skip turns. When you are down to one card, call \"One!\" in time, or you will be caught and handed two more.",
    "features": [
      "108 cards: numbers 0-9, skip, reverse, +2, wild and wild +4",
      "With bots (1-3 opponents): you can play right away, no sign-up",
      "Online with friends via a link: 2-4 players, bots fill empty seats",
      "Each player's cards are encrypted, so nobody can peek at another hand",
      "\"One!\" and \"Caught!\" buttons, points for a win and a leaderboard"
    ],
    "rules": [
      "Everyone is dealt 7 cards. Play a card of the same color or the same value as the top card.",
      "A wild card (star) fits anything, and you pick the color after it. Wild +4: the next player also draws 4 cards.",
      "The skip symbol: the next player misses a turn. The reverse symbol: play goes the other way. +2: the next player draws two and is skipped.",
      "If you cannot play, draw a card from the deck. If it fits, you can play it straight away.",
      "When you have one card left, press \"One!\". If you are too slow, an opponent presses \"Caught!\" and you draw 2.",
      "The first to play all their cards wins and scores points for the cards left in opponents' hands."
    ],
    "tips": [
      "Hold on to your wild cards until late: you can use them to change the color at the right moment.",
      "If the next player is low on cards, hit them with +2, +4 and skips.",
      "Press \"One!\" in advance when you have two cards left and it is your turn, so you do not forget."
    ],
    "faq": [
      [
        "Is this the official Uno game?",
        "No, it is our own browser game, \"One!\", with the same rules. It is free to play and needs no download."
      ],
      [
        "How do I play with friends?",
        "Press \"Online with friends\" and send the link. Up to 4 people can sit at the table, and empty seats can go to bots."
      ],
      [
        "Can I peek at other players' cards?",
        "No. Each player's cards are passed around encrypted, and only that player can decrypt them."
      ]
    ],
    "controls": [
      "Click a matching card to play it, click the deck to draw. Esc cancels your selection.",
      "Tap a card to play it; after a wild card, pick a color. The \"One!\" button appears when it is time."
    ],
    "score": [
      "The winner scores points for the cards left in opponents' hands, and these points go to the leaderboard.",
      "The Games leaderboard: most points for a win, over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "td": {
    "name": "Towers",
    "title": "Towers - Free Online Tower Defense, Play with a Friend",
    "h1": "Towers: Castle Defense (Tower Defense)",
    "description": "Browser tower defense: build towers along the road, upgrade them and stop monsters reaching your castle. 20 waves, bosses, 5 tower types. Versus or co-op.",
    "lead": "Monsters march down the road to your castle, so build towers in their way. Archers fire fast, cannons hit crowds, frost slows enemies, and only Lightning and Sniper can crack the armor of turtles and dragons. Survive 20 waves, beat two bosses, or set up a battle against a friend.",
    "features": [
      "5 towers with three levels each: Archer, Cannon, Frost, Lightning, Sniper",
      "7 monster types: rats, zombies, bats, armored turtles, ghosts, ogres and dragon bosses",
      "3 maps: Meadow, Zigzag and Spiral",
      "⚔️ Battle: each player has their own map, and you can spend gold to send monsters at your opponent",
      "🤝 Together: one map for two players, each with their own gold",
      "Speed-up x2 and x3, coins for waves, which you spend on your own character and upgrades on the site"
    ],
    "rules": [
      "Pick a map and press \"Play\". Tap an empty tile and choose a tower.",
      "Tap a tower to upgrade it (up to level 3) or sell it.",
      "A monster that reaches the castle takes a life (ogres take 2, bosses take 5 and 10). You have 20 lives.",
      "Survive all 20 waves. The \"Wave\" button starts the next one early, and you get gold for it."
    ],
    "tips": [
      "Build towers at the bends in the road, where monsters stay in range longer.",
      "Frost next to a cannon is a strong combo: a slowed crowd takes all the area damage.",
      "By wave 10, have at least one Lightning or Sniper tower: the boss has armor.",
      "In Battle mode do not spend everything on sending monsters: build a solid defense first, then attack."
    ],
    "faq": [
      [
        "Can I play with a friend?",
        "Yes. In \"Battle\" each player has their own map and the same waves, and you spend gold to send monsters at your opponent. \"Together\" is one map for two."
      ],
      [
        "Does it work on a phone?",
        "Yes, the field adapts to the screen and you place towers by tapping."
      ],
      [
        "Do I need to download anything?",
        "No, the game runs right in your browser. Sign in if you want XP for wins and a place on the leaderboard."
      ]
    ],
    "controls": [
      "Click a tile next to the road to choose a tower, click a tower to upgrade or sell it. \"Wave\" starts the next wave early.",
      "The same with taps: the field adapts to the screen."
    ],
    "score": [
      "To win, survive all 20 waves. Your score for the game goes to the leaderboard.",
      "In \"Battle\" mode the winner is the player whose castle holds out longer; in \"Together\" you defend one map.",
      "The Games leaderboard: most points in a game, over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [],
    "faqMore": [],
    "ageWhy": "You defend against cartoon monsters."
  },
  "raid": {
    "name": "Raids",
    "title": "Raids - Free Browser Game Like Clash of Clans, Build and Attack",
    "h1": "Raids: Build a Base and Attack, Like Clash of Clans",
    "description": "Browser strategy like Clash of Clans: build a war base in a 3D world with friends, train 6 troop types, then raid other bases for bricks and trophies. Free.",
    "lead": "In the Battle Zone of Denchik's World there are plots for war bases. Found your own and become its chief, or join a friend's base via a link: the chief and officers build and train the army, and fighters help with bricks. Find an opponent and land your troops at the edge of their base. In 3 minutes, destroy the headquarters and as many buildings as you can: stars, bricks for your treasury and trophies. While you are away, cannons, archers and traps defend your base, and after each raid you get a replay and a \"Revenge\" button.",
    "features": [
      "A war base in a 3D world on a 32 x 32 grid: headquarters, quarries and a brick factory, storage, walls, a garage, a helipad, a hangar, a pier and a bunker",
      "Base roster: chief, officers and fighters. Invite friends with an invitation link",
      "Defenses: an archer tower, a cannon, a mortar, bombs and air mines, each with 3-5 levels",
      "6 troop types: Fighter, Archer, Brute, Bomber, Flyer and Healer, plus your own hero character with a \"Strike\"",
      "Battles against real players' bases: stars, trophies, 7 leagues, a weekly top of bases and a weekly chest",
      "A base defense log with a replay of every raid and a \"Revenge\" button",
      "A campaign through 12 bandit camps and a training raid for beginners"
    ],
    "rules": [
      "Found a war base in the Battle Zone of Denchik's World (12+) or join a friend's base via a link. Build a barracks and train troops: they train over time even when nobody is online.",
      "Press \"To battle!\" and the server will find a base matched by headquarters level and trophies. You get 30 seconds of scouting, then 3 minutes of battle. The chief and officers lead the army (the chief can allow everyone).",
      "Pick a troop type at the bottom and tap the green strip at the edge of the base to land troops. Drag your finger to land a whole line.",
      "Stars: one for half of the buildings, one for the headquarters, one for everything. A win brings bricks to the treasury and trophies to the base, and a loss costs trophies.",
      "After a heavy raid a shield is placed on the base. Attacking another base removes your shield."
    ],
    "tips": [
      "The Brute heads straight for the defenses, so send him in first, with fighters and archers following.",
      "The Bomber blows up walls: land him next to the wall that protects the headquarters.",
      "Archers shoot from behind walls, so place them behind the Brute.",
      "Collect bricks from the quarries and the factory on time: a raid steals part of whatever is stored there.",
      "Place cannons and towers so they cover each other, and put the headquarters in the middle behind a wall."
    ],
    "faq": [
      [
        "Is it free?",
        "Yes. 💎 Crystals can only be spent on time (base shield, finishing army training, finishing construction) and looks (base and army skins). Trophies, stars and army strength are not for sale. A second barracks is built with bricks from headquarters level 3."
      ],
      [
        "Can my coins be stolen?",
        "No. A raid only takes bricks from the base treasury, and not all of them, since the headquarters and storage protect part. Coins in your wallet are never touched."
      ],
      [
        "What age is it for?",
        "War bases and raids are 12+: the fights are cartoonish and bloodless. The residential plot area with a house and furniture is for everyone."
      ],
      [
        "Can I cheat?",
        "No: the server recalculates the battle from the same input you gave and only counts its result."
      ],
      [
        "Does it work on a phone?",
        "Yes: you land troops by tapping and zoom with two fingers. On PC, use the mouse and wheel, and a gamepad works too."
      ]
    ],
    "controls": [
      "Click the green strip at the edge of the base to land the selected troop, and use the mouse wheel to zoom in. Keys 1-7 pick a troop type, Space is the hero's \"Strike\".",
      "Pick a troop type at the bottom and tap the green strip to land it. Drag your finger along the strip to land a line. Zoom with two fingers."
    ],
    "score": [
      "A raid scores from 0 to 3 stars. The server recalculates the battle under the same rules, so the result cannot be faked.",
      "A win gives the base trophies and bricks for the treasury, and a loss costs trophies."
    ],
    "tipsMore": [],
    "faqMore": [],
    "ageWhy": "Cartoon battles: armies of little figures storm other players' war bases (no blood)."
  },
  "horde": {
    "name": "Horde",
    "title": "Horde - Free Online Game Like Vampire Survivors, No Download",
    "h1": "Horde: Survive the Monster Horde",
    "description": "Browser game like Vampire Survivors: survive 10 minutes against a monster horde. Weapons fire on their own, you pick upgrades and heroes. Friend modes.",
    "lead": "Monsters come from every direction and all you do is run: your weapons attack on their own. Every monster drops XP, and each level-up lets you choose a new weapon, a boost or a passive. Level a weapon up to 5, add the right passive, and you get an evolution. A Dragon arrives at minute 5 and a Reaper at minute 9. Can you last 10 minutes?",
    "features": [
      "11 weapons and 11 passives: wand, knives, sword, aura, books, lightning, axes and more",
      "Weapon evolutions, bosses, chests, bat swarms and zombie rings",
      "6 heroes, each with their own weapon, plus your own character from the site's wardrobe",
      "Coins for runs, spent on new heroes and permanent upgrades",
      "🤝 Co-op: two players against the horde on one field, via a link, on phone and PC",
      "⚔️ \"Who lasts longer\": both players get the same horde, and whoever scores more points wins",
      "Finger-as-joystick controls, comfortable on a phone"
    ],
    "rules": [
      "Pick a hero and press \"Play\". Move with the arrow keys / WASD, or hold your finger anywhere on the field and drag.",
      "Weapons fire on their own. Collect XP crystals, and on each level-up choose one of three upgrades.",
      "A level 5 weapon plus its matching passive gives an evolution ⭐ (the hint is on the upgrade card).",
      "Survive for 10 minutes. If you die, you can revive once."
    ],
    "tips": [
      "Do not stand still: move in circles and collect XP at the edge of the crowd.",
      "Early on, take 3-4 weapons, then level them to 5 for the evolutions.",
      "The chicken 🍗 heals, the magnet 🧲 pulls in all XP, and the bomb 💣 clears the screen.",
      "A chest from a demon almost always gives an evolution, so do not miss it."
    ],
    "faq": [
      [
        "Is this Vampire Survivors?",
        "No, it is our own browser game in the same genre (\"bullet heaven\" / survive the horde). It is free to play right on the site, with no download."
      ],
      [
        "Can I play on a phone?",
        "Yes. Hold your finger anywhere on the field and a joystick appears. The fullscreen button expands the game to the whole screen."
      ],
      [
        "Can two people play?",
        "Yes. \"Together\" is co-op on one field: send your friend the link, the level is shared, and you can revive a fallen partner. In \"Who lasts longer\" both of you face the same horde and the scores are compared."
      ],
      [
        "What are the coins for?",
        "Coins unlock new heroes, permanent upgrades (power, health, armor...) and parts of your own character in the wardrobe."
      ]
    ],
    "controls": [
      "Arrow keys or WASD to move. Weapons fire on their own, and you pick upgrades with the mouse.",
      "Hold your finger anywhere on the field and drag to bring up a joystick. The fullscreen button expands the game."
    ],
    "score": [
      "A run lasts 10 minutes. To count as a win on your account, surviving the first 5 minutes is enough.",
      "Your run score goes to the leaderboard; there are battle and together modes with a friend.",
      "The Games leaderboard: most points in a run, over the last 7 days and of all time. Sign in to the site to appear on it."
    ],
    "tipsMore": [],
    "faqMore": [],
    "ageWhy": "Fights with cartoon monsters, with Dragon and Reaper bosses."
  },
  "words": {
    "name": "5 Letters",
    "title": "5 Letters - Free Daily Word Game (Russian Wordle)",
    "h1": "5 Letters - Guess the Word",
    "description": "5 Letters online for free: guess the five-letter Russian word in 6 tries. A new word every day, unlimited free play and a duel with a friend. Wordle in Russian.",
    "lead": "The Russian version of the famous Wordle (all words are Russian). A five-letter word is hidden and you have six tries. After each guess the letters light up: green is in the right place, yellow is in the word but in a different place, gray is not in the word at all. There is a new word every day, the same for everyone, and in free play you can guess as much as you like.",
    "features": [
      "Word of the day: the same for everyone, it changes at midnight Moscow time",
      "Free play: unlimited new words",
      "\"Competition\" with a friend: one word for both of you, whoever guesses faster wins",
      "Stats: win rate, daily streak, distribution of tries",
      "Share your result as colored squares 🟩🟨⬜ without giving away the word",
      "Works with Russian and English keyboard layouts and on a phone"
    ],
    "rules": [
      "The hidden word is a five-letter Russian noun in the nominative singular.",
      "Type any five-letter word that is in the dictionary and press \"Enter\".",
      "A green tile: the letter is in the word and in this spot.",
      "A yellow tile: the letter is in the word, but in a different spot.",
      "A gray tile: the letter is not in the word.",
      "You get six tries. The Russian letters E and Yo count as one letter."
    ],
    "tips": [
      "Start with a word with common letters and different vowels, for example OKEAN (ocean) or PIROG (pie).",
      "Do not reuse gray letters: they will definitely not help.",
      "Move a yellow letter to a different spot to find its place faster.",
      "Remember that letters can repeat in a word."
    ],
    "faq": [
      [
        "When does the new word of the day appear?",
        "Every day at midnight Moscow time. The word is the same for all players."
      ],
      [
        "Can I play the words from previous days?",
        "Yes: the \"Archive\" button has all the past words of the day, marked with the ones you have already guessed. The archive does not affect your word-of-the-day streak or stats."
      ],
      [
        "How is 5 Letters different from Wordle?",
        "The rules are the same, but the words are Russian, and there is unlimited free play and a competition with a friend via a link."
      ],
      [
        "What if the game says \"not in the dictionary\"?",
        "Check your spelling. The game accepts words from the Russian dictionary in their base form: \"koshka\" (cat), not \"koshki\" (cats)."
      ],
      [
        "Can I keep playing after guessing the word of the day?",
        "Yes, press \"Free play\" for as many new words as you want."
      ]
    ],
    "controls": [
      "Type letters on your keyboard; the English layout works too. Enter checks the word, Backspace deletes a letter.",
      "The on-screen keyboard under the grid colors the letters based on the hints, so you can see what you have already checked."
    ],
    "score": [
      "The fewer tries, the better the result. The word of the day is the same for everyone and changes at midnight Moscow time; the leaderboard shows the best attempt on the word of the day.",
      "The Games leaderboard: best attempt on the word of the day, over the last 7 days and of all time. Sign in to the site to appear on it.",
      "Sometimes a daily quest: \"Guess the word of the day\"."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "cities": {
    "name": "Cities",
    "title": "Cities Word Game Online - vs a Bot or a Friend via a Link",
    "h1": "Cities Word Game Online",
    "description": "Play the Cities word game online free, no sign-up: a bot on three levels or a friend via a link. 2,700+ cities of Russia and the world (Russian names), hints.",
    "lead": "The classic game from childhood and long car rides: name a city that starts with the last letter of the previous one, until somebody gives up. Here you can play against a bot or a friend online: send them a link and the game starts right away, no sign-up. Note: the game uses Russian city names and Russian spelling, typed in Russian letters.",
    "features": [
      "A bot on three levels: \"Easy\" mostly knows big cities, \"Medium\" knows them all, \"Hard\" never gives up and hunts for cities on awkward letters",
      "A dictionary of 2,700+ cities: Russia only or the whole world, your choice",
      "Time per move: 30 seconds, 60 seconds or no timer",
      "3 hints per game if you cannot think of a city",
      "Online with a friend via a link, with no apps and no accounts"
    ],
    "rules": [
      "The first player names any city.",
      "The next player names a city that starts with the last letter of the previous one: Moskva → Arkhangelsk → Kaluga → Anapa...",
      "If a city name ends in the soft sign, the hard sign, the letter that sounds like a short \"i\" or the letter \"yery\", you take the second-to-last letter: Tver → Ryazan → Novosibirsk.",
      "Cities cannot be repeated: each city can be named only once per game.",
      "The Russian letters E and Yo count as one letter, and hyphens and spaces can be skipped: \"rostov na donu\" will be accepted (in Russian letters).",
      "Whoever cannot name a city in the allotted time, or gives up, loses."
    ],
    "tips": [
      "Keep cities for awkward letters in mind: for A (Abakan, Azov, Achinsk), K (Kostroma, Kaliningrad) and R (Rybinsk, Rzhev).",
      "Try to answer with a city that ends in a rare letter: the bot on \"Hard\" does the same to you.",
      "If you are playing the whole world, think of capitals: you can find a capital for almost any letter."
    ],
    "faq": [
      [
        "Can I play Cities with a friend online?",
        "Yes. Press \"Play with a friend online\", copy the link and send it in any messenger. Your friend opens the link and you are in the same game. No sign-up needed."
      ],
      [
        "What if a city ends in the soft sign?",
        "Take the second-to-last letter. The same rule applies to the hard sign, the \"yery\" letter and the short \"i\" letter. Almost no Russian cities start with the short \"i\", so it is skipped."
      ],
      [
        "Which cities does the game know?",
        "More than 2,700: all the cities of Russia and the major cities of the world. In settings you can limit it to Russian cities only."
      ],
      [
        "Can I beat the bot on \"Hard\"?",
        "You can, but it is tough: it never gives up and deliberately names cities on awkward letters. Your best chain on \"Hard\" goes to the site's leaderboard."
      ]
    ],
    "controls": [
      "Type a city into the field and press Enter. You do not need to type hyphens or spaces.",
      "Type the city on your phone keyboard and tap \"Send\"."
    ],
    "score": [
      "You win when the bot or your friend cannot name a city. The leaderboard shows the longest chain on \"Hard\".",
      "The Games leaderboard: the longest chain of cities on \"Hard\", over the last 7 days and of all time. Sign in to the site to appear on it.",
      "Achievement \"City Expert\": beat the bot at Cities on \"Hard\".",
      "Sometimes a daily quest: \"Beat the bot at Cities (any difficulty)\"."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "checkers": {
    "name": "Checkers (Russian checkers)",
    "title": "Russian Checkers Online - vs Bot, 2 Players or a Friend",
    "h1": "Russian Checkers Online",
    "description": "Russian checkers online free: vs a bot on three levels, two players on one screen or a friend via a link. Mandatory captures, kings, Turkish strike rule.",
    "lead": "Classic Russian checkers (draughts) in your browser. Three modes: play a bot (from easy to hard), two players on one phone or PC, or online with a friend via a link, with no sign-up or download.",
    "features": [
      "A bot on three levels: \"Easy\", \"Medium\" and \"Hard\"",
      "\"Two players\" mode: on one screen, taking turns",
      "Online with a friend via a link: create a room and send the link",
      "All the rules of Russian checkers: mandatory capture, multi-jumps, a king that captures at any distance",
      "Works on phone and PC"
    ],
    "rules": [
      "You play on the dark squares of an 8x8 board, with 12 checkers each. White moves first.",
      "A regular checker moves one square diagonally forward.",
      "Capturing is mandatory. A regular checker captures both forward and backward by jumping over an opponent's checker to the empty square behind it.",
      "If you can keep capturing after a jump, you must continue to the end of the sequence.",
      "A checker that reaches the last row becomes a king. If this happens in the middle of a sequence, it keeps capturing as a king.",
      "A king moves and captures diagonally at any distance.",
      "The \"Turkish strike\" rule: captured checkers are removed only after the move is finished, and you cannot jump the same checker twice in one sequence.",
      "You lose when you have no checkers or no legal moves left."
    ],
    "tips": [
      "Do not rush to move your edge checkers: a checker on the edge is protected on one side, but it does little for you.",
      "Hold the center of the board: it is easier to attack from there and harder to get caught in a trade.",
      "Remember that capturing is mandatory: you can use it to lure your opponent into a sequence that favors you."
    ],
    "faq": [
      [
        "How do I play checkers with a friend online?",
        "Press \"Play with a friend online\", copy the link and send it to your friend. When they open it, the game starts. No sign-up needed."
      ],
      [
        "Is capturing mandatory in Russian checkers?",
        "Yes. If you can capture an opponent's checker, you must, and you have to finish the whole sequence."
      ],
      [
        "How are Russian checkers different from international draughts?",
        "The board is 8x8 instead of 10x10 and each side has 12 checkers instead of 20. The rules for captures and kings are similar: regular checkers capture backward, and the king is \"long-range\"."
      ],
      [
        "Can two people play on one phone?",
        "Yes, in \"Two players\" mode you take turns on one screen."
      ]
    ],
    "controls": [
      "Click a checker, then a square. If a capture is available you must capture, and the game will not accept any other move.",
      "Tap a checker, then a square. Two players can play on one phone."
    ],
    "score": [
      "The leaderboard shows how many of your checkers you kept when you beat the bot on \"Hard\".",
      "The Games leaderboard: most of your own checkers kept in a win on \"Hard\", over the last 7 days and of all time. Sign in to the site to appear on it.",
      "Achievement \"Grandmaster\": beat the bot at checkers on \"Hard\".",
      "Sometimes a daily quest: \"Win a game of checkers\"."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "sea": {
    "name": "Battleship",
    "title": "Battleship Online - Play vs a Bot or a Friend via a Link",
    "h1": "Battleship Online",
    "description": "Play Battleship online for free: vs a bot on three levels or a friend via a link. Classic 10x10 rules, no sign-up and no download.",
    "lead": "The classic pen-and-paper game, minus the paper. Your fleet is placed in a second and firing takes one tap. Take on a bot or send a friend a link: each of you sees only your own fleet, so it is fair.",
    "features": [
      "A bot on three levels: \"Easy\" fires at random, \"Medium\" finishes off wounded ships, \"Hard\" works out where ships are most likely to be",
      "Online with a friend via a link, with no sign-up and no apps",
      "Place your fleet with one tap, plus a \"Shuffle\" button",
      "Cells around a sunk ship are marked automatically",
      "Works on phone and PC"
    ],
    "rules": [
      "The board is 10x10, with columns labeled by letters and rows by numbers from 1 to 10.",
      "Each fleet has 10 ships: one with four decks, two with three, three with two and four with one.",
      "Ships cannot touch each other, either along the sides or at the corners.",
      "Players take turns, picking a cell on the opponent's board.",
      "A hit lets you fire again. A miss passes the turn to your opponent.",
      "When every cell of a ship is hit, it is sunk, and the cells around it are marked as empty.",
      "The first to sink the opponent's whole fleet wins."
    ],
    "tips": [
      "Start by firing at every other cell, like a chessboard: that finds the big ships faster.",
      "Once you hit a ship, fire at the neighboring cells, and when you know the direction, follow the line.",
      "Single-deck ships are usually left for last, so save your shots at empty corners for them."
    ],
    "faq": [
      [
        "How do I play Battleship with a friend online?",
        "Press \"Play with a friend online\", copy the link and send it to your friend. Each of you places your own fleet, and as soon as both are ready the battle starts."
      ],
      [
        "Can my friend peek at my ships?",
        "No: your layout is stored only on your side, and your opponent only receives \"miss\", \"hit\" or \"sunk\" replies."
      ],
      [
        "How many ships are there in Battleship?",
        "Ten: 1 four-deck, 2 three-deck, 3 two-deck and 4 single-deck, which makes 20 cells in all."
      ],
      [
        "Can I fire again after a hit?",
        "Yes, under the classic rules a hit lets you fire again."
      ]
    ],
    "controls": [
      "Place your fleet by clicking or with the \"Random\" button (\"Remove last\" and \"Clear\" help you rearrange), then click cells on your opponent's board.",
      "Everything is by tapping: first your fleet, then your shots at the opponent's board."
    ],
    "score": [
      "The leaderboard shows how many decks of your fleet survived in a win over the bot on \"Hard\".",
      "The Games leaderboard: most surviving decks in a win on \"Hard\", over the last 7 days and of all time. Sign in to the site to appear on it.",
      "Achievement \"Admiral\": beat the bot on \"Hard\".",
      "Sometimes a daily quest: \"Win at Battleship (Medium, Hard or online)\"."
    ],
    "tipsMore": [],
    "faqMore": []
  },
  "snake": {
    "name": "Snake",
    "title": "Snake Online - Classic Game, Race a Friend Free",
    "h1": "Snake Online",
    "description": "Classic Snake in your browser for free: eat apples, grow and do not crash. Arrow keys, WASD or swipes on a phone, plus a race against a friend via a link.",
    "lead": "The very same Snake from old phones. Eat apples, grow longer and do not crash into the walls or your own tail. Every apple makes the snake crawl a little faster.",
    "features": [
      "Controls: arrow keys, WASD, swipes or on-screen buttons",
      "Speed grows with every apple",
      "\"Competition\" with a friend via a link: whoever eats more wins",
      "Your best score goes to the site's leaderboard"
    ],
    "rules": [
      "The snake always moves forward, and you only turn it.",
      "Eat an apple and the snake grows by one cell, and a new apple appears on the board.",
      "Crash into a wall or your own tail and the game is over.",
      "Your score is the number of apples eaten. 25 or more counts as a win."
    ],
    "tips": [
      "Move along the edges of the board and weave through the rows, so your tail does not trap you in a corner.",
      "Do not chase an apple head-on if it means turning around next to your tail.",
      "Press turns ahead of time: the game remembers up to three presses in a row."
    ],
    "faq": [
      [
        "How do I play Snake on my phone?",
        "Swipe across the board or press the arrow buttons below it."
      ],
      [
        "How do I compete with a friend?",
        "Press \"Compete with a friend\" and send the link. Apples will appear by the same rule for both of you, and whoever eats more wins."
      ]
    ],
    "controls": [
      "Arrow keys or WASD.",
      "Swipes on the board or the arrow buttons below it."
    ],
    "score": [
      "An apple is a point, and the snake speeds up a little. 25 apples or more is a win, on a 17x17 board.",
      "The Games leaderboard: most apples, over the last 7 days and of all time. Sign in to the site to appear on it.",
      "Achievement \"Snake Charmer\": 30+ apples.",
      "Sometimes a daily quest: \"Eat 20+ apples\"."
    ],
    "tipsMore": [
      "The longer the snake, the more important it is not to trap yourself: always leave a free path to the middle of the board."
    ],
    "faqMore": [
      [
        "Why does the snake speed up?",
        "Every apple makes the snake a little faster, so a long game gets harder. In competition the speed-up is the same for both players."
      ]
    ]
  },
  "memory": {
    "name": "Find the Pair",
    "title": "Find the Pair - Free Online Memory Game",
    "h1": "Find the Pair - Memory Game",
    "description": "Find the Pair (memory match) online: flip cards and find the matches. 10 pairs, points for speed and accuracy, and a competition with a friend via a link.",
    "lead": "A simple and useful game for attention and memory: flip two cards at a time and remember what is where. The fewer moves and the faster you are, the more points you get.",
    "features": [
      "20 cards: 10 pairs of bright pictures",
      "Score for accuracy and speed: 1000 points at most",
      "\"Competition\" with a friend: the same layout for both of you",
      "Fun for adults and kids alike"
    ],
    "rules": [
      "All cards lie face down.",
      "On your turn you flip two cards. If the pictures match, the pair stays face up.",
      "If they differ, the cards flip back and you need to remember what was where.",
      "The game ends when all 10 pairs are found. Score: 1000 minus 25 for every move beyond ten and minus 2 for every second."
    ],
    "tips": [
      "Flip cards in order, row by row, so it is easier to remember their positions.",
      "Say it to yourself: \"pizza, second row on the left\". Memory works better that way.",
      "Finishing in 20 moves already counts as a win."
    ],
    "faq": [
      [
        "How many points can I get?",
        "1000 at most, if you find all the pairs in 10 moves, which means never making a mistake."
      ],
      [
        "Can I play with a friend?",
        "Yes, in \"Competition\" mode: you both get the same layout, and whoever scores more wins."
      ]
    ],
    "controls": [
      "Click the cards with the mouse.",
      "Tap the cards with your finger: the 20-card board fits on the screen."
    ],
    "score": [
      "Score = 1000 - 25 for every move beyond ten - 2 for every second, but never less than 50. Finding all the pairs in 20 moves or fewer is a win.",
      "The Games leaderboard: most points, over the last 7 days and of all time. Sign in to the site to appear on it.",
      "Achievement \"Phenomenal Memory\": 900+ points.",
      "Sometimes a daily quest: \"Find all the pairs in 20 moves or fewer\"."
    ],
    "tipsMore": [
      "If you flip a card whose match you have already seen, flip its match straight away: do not waste the move on a new card."
    ],
    "faqMore": [
      [
        "Why do my points drop over time?",
        "Every second costs 2 points: both memory and speed matter. So do not spend too long thinking about each move."
      ]
    ]
  },
  "ttt": {
    "name": "Tic-tac-toe",
    "title": "Tic-tac-toe Online - vs Bot, 2 Players or a Friend",
    "h1": "Tic-tac-toe Online",
    "description": "Play tic-tac-toe online for free: vs a bot (with an unbeatable level), two players on one screen or a friend via a link. No sign-up.",
    "lead": "A simple game where the first move decides everything. Play a bot (on the last level it never loses), two players on one device, or online with a friend via a link.",
    "features": [
      "A bot on three levels: \"Easy\", \"Medium\" and \"Unbeatable\", which calculates every line",
      "\"Two players\" mode on one screen",
      "Online with a friend via a link, no sign-up",
      "Whoever moves first plays X"
    ],
    "rules": [
      "The board is 3x3. Players take turns placing their mark, X or O, in an empty cell.",
      "X goes first.",
      "The first to line up three of their marks in a row wins: horizontally, vertically or diagonally.",
      "If all the cells are filled and there is no line, it is a draw."
    ],
    "tips": [
      "If you play X, start in the center or a corner: that gives you more chances to set up a fork.",
      "A fork is a move that creates two winning threats at once. Your opponent cannot block both.",
      "You cannot beat \"Unbeatable\": with correct play tic-tac-toe always ends in a draw. A draw against it already counts as a success."
    ],
    "faq": [
      [
        "Can I beat the bot on \"Unbeatable\"?",
        "No, it searches through every possible move. The best result against it is a draw, and that is counted as a win."
      ],
      [
        "How do I play tic-tac-toe with a friend online?",
        "Press \"Play with a friend online\", send the link, and the game begins when your friend opens it."
      ],
      [
        "Who goes first?",
        "X. In an online game the first move alternates from game to game."
      ]
    ],
    "controls": [
      "Click an empty cell.",
      "Tap a cell. Two players on one screen take turns on the same phone."
    ],
    "score": [
      "Every win gives XP: the stronger the bot, the more you get. Against \"Unbeatable\", a draw also counts as a success.",
      "The Games leaderboard: most draws and wins against \"Unbeatable\", over the last 7 days and of all time. Sign in to the site to appear on it.",
      "Achievement \"Impenetrable\": do not lose to the \"Unbeatable\" bot.",
      "Sometimes a daily quest: \"Win at tic-tac-toe (Medium, Unbeatable or online)\"."
    ],
    "tipsMore": [],
    "faqMore": []
  }
};
