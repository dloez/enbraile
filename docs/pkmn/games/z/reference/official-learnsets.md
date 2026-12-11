# Changes to Official Learnsets

How Pokémon Z v2.19 changes the learnsets of the official Gen 1–7 species and forms it holds, against Ultra Sun and Ultra Moon: level-up moves, TM and tutor moves, and egg moves. Sources, form pairing and the rest of the comparison are in [Changes to Official Data](official-data.md); checked there, on the same date and session. A move in code type is one PokeAPI has no name for, one of Z's own.

## How They Are Compared

| Item | Rule |
|------|------|
| Level-up | Per move: moves only Z teaches by level, moves only the official learnset has, and moves both have at other levels. Officially, level 0 is a move learned on evolving; it is dropped where the move has another level too, and kept as 0 otherwise. Z has no such slot |
| TMs and tutors | Z keeps both in one table, `Data/tm.dat`: 114 moves, 110 of them on a TM or HM item and the rest taught only by tutors. It is compared with the union of Ultra Sun and Ultra Moon's TM and tutor learnsets, per species-form only for the 91 moves both teach one of these ways; the moves only one of them teaches so are listed once below |
| Egg moves | Z has one list per species (`Data/eggEmerald.dat`), so a form has its species' list; it is compared with the official default form's |

## Summary

| Item | Value |
|------|-------|
| Level-up | 815 of 896 species-forms differ: 1860 moves only in Z, 1572 only official, 3661 at other levels |
| TMs and tutors | 733 species-forms differ: 1174 compatibilities only in Z, 1599 only official |
| Egg moves | 234 species differ: 61 moves only in Z, 392 only official |

## Moves Taught by TM or Tutor in Only One

| Item | Moves |
|------|-------|
| Only in Z's `tm.dat` (23) | Air Cutter, Brine, Chilling Water, Cut, Dual Wingbeat, Flip Turn, Fury Cutter, Ice Spinner, Incinerate, Megahorn, Mist, Mystical Fire, Nasty Plot, Play Rough, Pounce, Power Gem, Psychic Fangs, Rock Smash, Scorching Sands, Strength, Toxic Spikes, Trailblaze, Triple Axel |
| Only Ultra Sun and Ultra Moon's TMs and tutors (87) | After You, Ally Switch, Aurora Veil, Bind, Blast Burn, Block, Bounce, Brutal Swing, Bug Bite, Confide, Covet, Defog, Double Team, Dragon Ascent, Dragon Tail, Drill Run, Dual Chop, Electroweb, Embargo, Endeavor, Explosion, Fire Pledge, Fling, Focus Punch, Foul Play, Frenzy Plant, Frost Breath, Frustration, Gastro Acid, Giga Impact, Grass Pledge, Gravity, Gunk Shot, Heal Bell, Helping Hand, Hydro Cannon, Hyper Beam, Infestation, Iron Defense, Knock Off, Laser Focus, Last Resort, Leech Life, Low Sweep, Magic Coat, Magic Room, Magnet Rise, Nature Power, Outrage, Overheat, Pain Split, Psych Up, Quash, Recycle, Relic Song, Roar, Rock Polish, Role Play, Round, Safeguard, Secret Sword, Skill Swap, Sky Attack, Sky Drop, Sleep Talk, Sludge Wave, Smack Down, Smart Strike, Snatch, Snore, Spite, Stomping Tantrum, Super Fang, Swagger, Synthesis, Tailwind, Telekinesis, Throat Chop, Torment, Toxic, Trick, Uproar, Volt Tackle, Water Pledge, Waterfall, Wonder Room, Worry Seed |

## Level-Up

Each move with its levels. Other levels: Z's, then the official ones.

| Species-form | Only in Z | Only official | Other levels |
|--------------|-----------|---------------|--------------|
| Bulbasaur | Acid 13, Sludge 21 | Take Down 15, Sweet Scent 21 | Sleep Powder 15 → 13 |
| Ivysaur | Sludge 23, Mega Drain 25, Venoshock 31, Giga Drain 34, Sludge Bomb 36 | Sweet Scent 23, Double-Edge 31, Worry Seed 36 | none |
| Venusaur | Giga Drain 36, Sludge Bomb 39 | Worry Seed 39, Petal Blizzard 50 | Petal Dance 32 → 1 |
| Venusaur (mega) | Giga Drain 36, Sludge Bomb 39 | Worry Seed 39, Petal Blizzard 50 | Petal Dance 32 → 1 |
| Charmander | Metal Claw 13, Dragon Breath 16 | Dragon Rage 16 | none |
| Charmeleon | Metal Claw 13, Incinerate 17, Dragon Breath 24 | Dragon Rage 17 | none |
| Charizard | Metal Claw 13, Dragon Dance 56, Scale Shot 60 | Slash 41, Fire Spin 56 | Dragon Claw 1/41 → 1, Smokescreen 1/10 → 10, Wing Attack 36 → 1, Heat Wave 71 → 1/71, Flare Blitz 77 → 1/77 |
| Charizard (mega-x) | Metal Claw 13, Dragon Dance 56, Scale Shot 60 | Slash 41, Fire Spin 56 | Dragon Claw 1/41 → 1, Smokescreen 1/10 → 10, Wing Attack 36 → 1, Heat Wave 71 → 1/71, Flare Blitz 77 → 1/77 |
| Charizard (mega-y) | Metal Claw 13, Dragon Dance 56, Scale Shot 60 | Slash 41, Fire Spin 56 | Dragon Claw 1/41 → 1, Smokescreen 1/10 → 10, Wing Attack 36 → 1, Heat Wave 71 → 1/71, Flare Blitz 77 → 1/77 |
| Squirtle | none | none | Bubble 7 → 13, Water Gun 13 → 7 |
| Wartortle | Bubble Beam 22 | none | Bubble 1/7 → 13, Water Gun 13 → 1/7, Bite 16 → 17, Rapid Spin 20 → 21, Protect 24 → 25, Water Pulse 28 → 29, Aqua Tail 32 → 33, Skull Bash 36 → 37, Iron Defense 40 → 41, Rain Dance 44 → 45, Hydro Pump 48 → 49 |
| Blastoise | Snipe Shot 36, Aura Sphere 65 | none | Bubble 1/7 → 13, Water Gun 13 → 1/7, Bite 16 → 17, Rapid Spin 20 → 21, Protect 24 → 25, Water Pulse 28 → 29, Aqua Tail 32 → 33, Skull Bash 39 → 40, Iron Defense 46 → 47, Rain Dance 53 → 54 |
| Blastoise (mega) | Snipe Shot 36, Aura Sphere 65 | none | Bubble 1/7 → 13, Water Gun 13 → 1/7, Bite 16 → 17, Rapid Spin 20 → 21, Protect 24 → 25, Water Pulse 28 → 29, Aqua Tail 32 → 33, Skull Bash 39 → 40, Iron Defense 46 → 47, Rain Dance 53 → 54 |
| Caterpie | none | none | Tackle 1/6 → 1 |
| Metapod | Bug Bite 9, Focus Energy 15 | none | Harden 1/12 → 1 |
| Butterfree | Air Cutter 21, Hurricane 40, Psychic 50, Morning Sun 55 | Stun Spore 13, Supersonic 23, Safeguard 25, Whirlwind 29, Captivate 37 | Confusion 1/18 → 1/11, Gust 16 → 1, Poison Powder 24 → 13, Sleep Powder 24 → 13, Silver Wind 26 → 19, Psybeam 28 → 17, Tailwind 30 → 41, Rage Powder 34 → 35, Air Slash 36 → 43, Bug Buzz 42 → 31, Quiver Dance 46 → 47 |
| Weedle | Tackle 5 | none | none |
| Kakuna | Bug Bite 9, Focus Energy 15 | none | Harden 1/12 → 1 |
| Beedrill | Bug Bite 20, Infestation 33, Skitter Smack 34, Megahorn 40, Hyper Drill 45, Drill Run 50, Barb Barrage 55, Drill Peck 60 | Venoshock 23, Assurance 26, Endeavor 41, Fell Stinger 44 | Fury Attack 1/10 → 1/11, Focus Energy 13 → 20, Twineedle 16 → 1, Rage 19 → 14, Pursuit 22 → 17, Toxic Spikes 25 → 29, Pin Missile 28 → 32, Agility 31 → 38, Poison Jab 37 → 35 |
| Beedrill (mega) | Bug Bite 20, Infestation 33, Skitter Smack 34, Megahorn 40, Hyper Drill 45, Drill Run 50, Barb Barrage 55, Drill Peck 60 | Venoshock 23, Assurance 26, Endeavor 41, Fell Stinger 44 | Fury Attack 1/10 → 1/11, Focus Energy 13 → 20, Twineedle 16 → 1, Rage 19 → 14, Pursuit 22 → 17, Toxic Spikes 25 → 29, Pin Missile 28 → 32, Agility 31 → 38, Poison Jab 37 → 35 |
| Pidgey | Air Cutter 19 | none | Whirlwind 16 → 17 |
| Pidgeotto | Air Cutter 18, Razor Wind 32, Heat Wave 45, Hyper Voice 57 | Wing Attack 37 | Whirlwind 16 → 17, Agility 34 → 32, Air Slash 36 → 57 |
| Pidgeot | Hyper Voice 40 | Wing Attack 38 | Air Slash 38 → 62, Hurricane 62/68 → 1/68 |
| Pidgeot (mega) | Hyper Voice 40 | Wing Attack 38 | Air Slash 38 → 62, Hurricane 62/68 → 1/68 |
| Rattata | none | Assurance 19 | Sucker Punch 19/25 → 25 |
| Raticate | Fire Fang 1, Ice Fang 1, Thunder Fang 1, Take Down 32, Wicked Blow 50 | Assurance 19 | Sucker Punch 19/29 → 29, Scary Face 20 → 1 |
| Raticate (alola) | Wicked Blow 50 | none | Quick Attack 4 → 1/4, Focus Energy 7 → 1/7 |
| Spearow | none | Focus Energy 29 | Leer 5 → 4, Fury Attack 9 → 11, Pursuit 13 → 8, Aerial Ace 17 → 15, Mirror Move 21 → 18, Assurance 29 → 22, Roost 33 → 32, Drill Peck 37 → 36 |
| Fearow | Hyper Drill 38 | Focus Energy 32 | Fury Attack 1/9 → 11, Leer 1/5 → 1/4, Pursuit 13 → 1/8, Aerial Ace 17 → 15, Mirror Move 23 → 18, Agility 29 → 27, Assurance 35 → 23, Roost 41 → 36, Drill Peck 47 → 41, Drill Run 53 → 1/45 |
| Ekans | Poison Tail 15 | Belch 38 | none |
| Arbok | Poison Tail 15, Poison Fang 30, Poison Jab 39 | Mud Bomb 39, Belch 48 | Crunch 24 → 1 |
| Pikachu | Poison Sting 1, Double Kick 10, Poison Fang 12, Thunder Punch 26, `PUNZADATOXICA` 32, Iron Tail 34, Hyper Fang 35, Poison Jab 40, Volt Tackle 45, Rising Voltage 48 | Play Nice 7, Feint 21, Nuzzle 29, Slam 37, Wild Charge 50, Light Screen 53 | Growl 1 → 5, Tail Whip 5 → 1, Thunder Wave 8 → 18, Quick Attack 13 → 10, Spark 15 → 26, Electro Ball 18 → 13, Double Team 21 → 23, Discharge 29 → 34, Agility 37 → 45, Thunder 50 → 58 |
| Raichu | Psychic 1, `PUNZADATOXICA` 30, Hyper Fang 35, Poison Jab 40, Wild Charge 45, Rising Voltage 50, Volt Tackle 55, Double Shock 60, Dire Claw 65 | none | none |
| Raichu (alola) | `PUNZADATOXICA` 30, Hyper Fang 35, Poison Jab 40, Wild Charge 45, Rising Voltage 50, Volt Tackle 55, Double Shock 60, Dire Claw 65 | Speed Swap 1 | none |
| Sandshrew | Bulldoze 30 | Dig 30 | Swift 11 → 17, Fury Cutter 14 → 11, Magnitude 17 → 14 |
| Sandslash | Drill Run 30, Leech Life 34, Icicle Crash 36, Iron Head 40, Zing Zap 48, Icicle Spear 52, Smart Strike 58 | Dig 33, Gyro Ball 38 | Swift 11 → 17, Fury Cutter 14 → 11, Magnitude 17 → 14, Crush Claw 22 → 1, Slash 26 → 28, Sand Tomb 33 → 24, Swords Dance 38 → 43, Sandstorm 42 → 48, Earthquake 46 → 53 |
| Sandslash (alola) | Poison Sting 1/5, Sand Attack 1/3, Scratch 1, Rollout 7, Rapid Spin 9, Swift 11, Fury Cutter 14, Magnitude 17, Fury Swipes 20, Crush Claw 22, Drill Run 30, Sand Tomb 33, Leech Life 34, Swords Dance 38, Iron Head 40, Sandstorm 42, Earthquake 46, Zing Zap 48, Smart Strike 58 | Ice Ball 1, Metal Burst 1, Metal Claw 1 | Slash 26 → 1, Icicle Crash 36 → 1, Icicle Spear 52 → 1 |
| Nidoran♀ | none | none | Poison Sting 12 → 13 |
| Nidorina | Poison Tail 16 | none | Poison Sting 12 → 13, Poison Fang 32/58 → 58 |
| Nidoqueen | Poison Fang 1 | none | Superpower 58 → 1/58 |
| Nidoran♂ | none | none | Poison Sting 12 → 13 |
| Nidorino | Poison Tail 16, Poison Fang 32 | none | none |
| Nidoking | Poison Fang 1 | none | Megahorn 58 → 1/58 |
| Clefairy | Fairy Wind 13, Draining Kiss 19, Misty Explosion 32, Light Screen 46 | Disarming Voice 1, Spotlight 1, Defense Curl 13, Bestow 19, Moonblast 46 | Encore 4 → 1, Meteor Mash 52 → 50 |
| Clefable | Air Slash 1, Misty Terrain 30, Misty Explosion 35, Moonblast 40, Meteor Beam 50 | Disarming Voice 1, Spotlight 1 | none |
| Vulpix | none | Baby-Doll Eyes 9, Safeguard 34, Imprison 39 | Fire Spin 1/18 → 15, Ember 12 → 1, Confuse Ray 15 → 12, Feint Attack 20 → 23, Flame Burst 23 → 28, Will-O-Wisp 26 → 20, Hex 28 → 26, Payback 31 → 18, Flamethrower 34 → 36, Extrasensory 39 → 31 |
| Ninetales | Ember 1, Extrasensory 1, Ice Beam 1, Will-O-Wisp 1, Moonblast 40 | Flamethrower 1, Imprison 1 | none |
| Ninetales (alola) | Ember 1, Extrasensory 1, Quick Attack 1, Will-O-Wisp 1, Moonblast 40 | Dazzling Gleam 1, Ice Shard 1, Imprison 1 | none |
| Jigglypuff | Draining Kiss 25, Misty Explosion 35 | Play Nice 9, Double Slap 17, Spit Up 25, Stockpile 25, Swallow 25 | Defense Curl 5 → 3, Pound 9 → 5, Round 17 → 22, Rollout 21 → 20, Rest 29 → 30, Body Slam 33 → 32, Gyro Ball 37 → 35, Wake-Up Slap 41 → 27, Mimic 45 → 38, Hyper Voice 49 → 41, Double-Edge 53 → 45 |
| Wigglytuff | Misty Terrain 30, Misty Explosion 33, Hyper Voice 35, Psychic 38, Moonblast 40, Slam 45, Boomburst 50 | Disable 1, Double-Edge 1 | none |
| Zubat | Acrobatics 30 | Air Cutter 19, Swift 23, Venoshock 37, Quick Guard 43 | Supersonic 4 → 5, Astonish 8 → 7, Bite 12 → 11, Wing Attack 15 → 13, Poison Fang 18/37 → 25, Leech Life 23 → 31, Confuse Ray 26 → 17, Mean Look 34 → 29, Haze 41 → 35, Air Slash 45 → 41 |
| Golbat | Acrobatics 33 | Air Cutter 19, Swift 24, Venoshock 43, Quick Guard 51 | Astonish 1/8 → 1/7, Supersonic 1/4 → 1/5, Bite 12 → 1/11, Wing Attack 15 → 13, Poison Fang 19/42 → 27, Confuse Ray 24 → 17, Leech Life 28 → 35, Mean Look 38 → 32, Haze 47 → 40, Air Slash 52 → 48 |
| Oddish | Bullet Seed 29 | Growth 1, Toxic 35, Natural Gift 39, Moonblast 43, Grassy Terrain 47 | Stun Spore 15 → 14, Sleep Powder 17 → 15, Mega Drain 21 → 19, Lucky Chant 25 → 23, Moonlight 33 → 27, Giga Drain 37 → 31, Petal Dance 41 → 51 |
| Gloom | Bullet Seed 35 | Growth 1, Toxic 39, Natural Gift 44, Petal Blizzard 49 | Stun Spore 15 → 14, Sleep Powder 17 → 15, Mega Drain 23 → 19, Lucky Chant 29 → 24, Grassy Terrain 32 → 54, Moonlight 41 → 29, Giga Drain 47 → 34, Petal Dance 53 → 59 |
| Vileplume | Grassy Terrain 1, Apple Acid 35, Earth Power 42, Fleur Cannon 58, Chloroblast 70 | Petal Blizzard 49 | Petal Dance 53 → 59, Solar Beam 65 → 69 |
| Paras | Snap Trap 15, Magic Powder 22, Psybeam 25, Signal Beam 27, Extrasensory 35, Pain Split 43, Bug Buzz 45, Psychic 54 | Spore 22, Slash 27, Aromatherapy 43, X-Scissor 54 | none |
| Parasect | Leech Life 1, Sludge Bomb 1, Struggle Bug 11, Snap Trap 15, Magic Powder 22, Psybeam 25, Signal Beam 30, Extrasensory 35, Pain Split 40, Bug Buzz 44, Psychic 66 | Absorb 1/11, Cross Poison 1, Spore 22, Slash 29, Growth 37, X-Scissor 66 | Giga Drain 38 → 44 |
| Venonat | none | none | Leech Life 17 → 35, Psybeam 25 → 17, Signal Beam 35 → 25 |
| Venomoth | Air Slash 31, Toxic Thread 50, Sludge Bomb 63 | Gust 1, Poison Fang 47 | Leech Life 17 → 37, Psybeam 25 → 17, Signal Beam 37 → 25, Quiver Dance 47 → 1/63, Bug Buzz 59 → 1/59 |
| Diglett | none | Dig 31 | Mud-Slap 12 → 10, Magnitude 15 → 14, Sucker Punch 23 → 22, Mud Bomb 26 → 25, Earth Power 29 → 28, Slash 37 → 35, Earthquake 40 → 39, Fissure 45 → 43 |
| Dugtrio | none | Rototiller 1, Dig 35 | Mud-Slap 12 → 10, Magnitude 15 → 14, Sucker Punch 23 → 22, Sand Tomb 26 → 1, Mud Bomb 28 → 25, Earth Power 33 → 30, Slash 45 → 41, Earthquake 50 → 47, Fissure 57 → 53 |
| Dugtrio (alola) | Aqua Jet 1, Water Gun 1, Triple Dive 25, Accelerock 30, Liquidation 41 | Metal Claw 1, Rototiller 1, Mud Bomb 25, Earth Power 30, Iron Head 41 | Growl 4 → 1/4 |
| Meowth | none | none | Feint 54 → 50 |
| Persian | Parting Shot 35, Skitter Smack 40, Wicked Blow 61 | Assurance 49, Night Slash 61 | Swift 28 → 1, Play Rough 49 → 1, Feint 68 → 65 |
| Persian (alola) | none | none | Bite 6 → 1/6, Fake Out 9 → 1/9 |
| Psyduck | Psybeam 22 | Fury Swipes 13 | Water Gun 8 → 7, Disable 11 → 19, Confusion 15 → 10, Water Pulse 18 → 16, Screech 25 → 22, Zen Headbutt 29 → 25, Aqua Tail 32 → 28, Soak 36 → 31, Psych Up 39 → 34, Amnesia 43 → 37, Hydro Pump 46 → 40, Wonder Room 50 → 43 |
| Golduck | Psybeam 1, Psychic 38, Aqua Step 40, Triple Dive 52, Surging Strikes 60 | Me First 1, Soak 31, Wonder Room 51 | Water Gun 1/8 → 1/7, Disable 11 → 19, Confusion 15 → 10, Water Pulse 18 → 16, Fury Swipes 22 → 13, Screech 25 → 22, Zen Headbutt 29 → 25, Aqua Tail 32 → 28, Psych Up 43 → 36, Amnesia 49 → 41, Hydro Pump 54 → 46 |
| Mankey | Return 53 | Pursuit 12, Stomping Tantrum 43, Outrage 47, Final Gambit 50 | Fury Swipes 9 → 5, Karate Chop 13 → 8, Seismic Toss 17 → 15, Screech 21 → 40, Assurance 25 → 26, Swagger 33 → 19, Cross Chop 37 → 22, Thrash 41 → 33, Punishment 45 → 29, Close Combat 49 → 36 |
| Primeape | Knock Off 1, Power Trip 30, Return 63 | Final Gambit 1/57, Fling 1, Pursuit 12, Stomping Tantrum 48, Outrage 53 | Fury Swipes 9 → 5, Karate Chop 13 → 8, Seismic Toss 17 → 15, Screech 21 → 44, Assurance 25 → 26, Rage 28 → 1, Swagger 35 → 19, Cross Chop 41 → 22, Thrash 47 → 35, Punishment 53 → 30, Close Combat 59 → 39 |
| Arcanine | Flare Blitz 45, Rock Slide 50, Wild Charge 55, Head Smash 60, Raging Fury 65, Burn Up 70 | none | none |
| Poliwag | Tackle 1, Tail Whip 1 | Water Sport 1 | Bubble 7 → 11, Hypnosis 10 → 8, Water Gun 12 → 5 |
| Poliwhirl | Double Kick 18 | Rain Dance 18 | Bubble 1/5 → 11, Water Gun 11 → 1/5, Body Slam 22 → 21 |
| Poliwrath | Drain Punch 36, Aqua Cutter 43, Wave Crash 53, Belly Drum 58, Close Combat 63 | Circle Throw 1/53, Mind Reader 43 | Dynamic Punch 50 → 32 |
| Abra | Psywave 1, Meditate 5, Confusion 8, Hypnosis 12 | Teleport 1 | none |
| Kadabra | Psywave 1, Magic Coat 24, Psychic Terrain 40, Psyshock 42 | Teleport 1, Psycho Cut 28, Ally Switch 36, Role Play 41 | Miracle Eye 22 → 23, Psybeam 28 → 21, Reflect 30 → 26, Telekinesis 34 → 33, Recover 36 → 31, Psychic 46 → 38, Future Sight 48 → 43, Trick 52 → 46 |
| Alakazam | Psywave 1, Psychic Terrain 24, Psyshock 30, Signal Beam 40 | Teleport 1, Reflect 26, Psycho Cut 28, Ally Switch 36 | Miracle Eye 22 → 23, Psybeam 28 → 21, Telekinesis 34 → 33, Recover 36 → 31, Calm Mind 42 → 41, Psychic 46 → 38, Future Sight 48 → 43, Trick 52 → 46 |
| Alakazam (mega) | Psywave 1, Psychic Terrain 24, Psyshock 30, Signal Beam 40 | Teleport 1, Reflect 26, Psycho Cut 28, Ally Switch 36 | Miracle Eye 22 → 23, Psybeam 28 → 21, Telekinesis 34 → 33, Recover 36 → 31, Calm Mind 42 → 41, Psychic 46 → 38, Future Sight 48 → 43, Trick 52 → 46 |
| Machop | none | Knock Off 21, Dual Chop 31, Bulk Up 37 | Focus Energy 7 → 3, Karate Chop 10 → 7, Foresight 19 → 9, Seismic Toss 22 → 15, Revenge 25 → 19, Vital Throw 31 → 25, Submission 34 → 33, Wake-Up Slap 37 → 27, Cross Chop 43 → 39, Scary Face 46 → 43, Dynamic Punch 49 → 45 |
| Machoke | none | Knock Off 21, Dual Chop 33, Bulk Up 43 | Focus Energy 1/7 → 1/3, Karate Chop 1/10 → 1/7, Foresight 19 → 9, Seismic Toss 22 → 15, Revenge 25 → 19, Vital Throw 32 → 25, Submission 36 → 37, Wake-Up Slap 40 → 27, Cross Chop 44 → 47, Scary Face 51 → 53, Dynamic Punch 55 → 57 |
| Machamp | Bullet Punch 1 | Strength 1, Knock Off 21, Dual Chop 33, Bulk Up 43 | Focus Energy 1/7 → 1/3, Karate Chop 1/10 → 1/7, Foresight 19 → 9, Seismic Toss 22 → 15, Revenge 25 → 19, Vital Throw 32 → 25, Submission 36 → 37, Wake-Up Slap 40 → 27, Cross Chop 44 → 47, Scary Face 51 → 53, Dynamic Punch 55 → 57 |
| Bellsprout | none | Poison Jab 41 | Slam 41 → 47, Wring Out 47 → 50 |
| Weepinbell | none | Poison Jab 47 | Acid 23 → 24, Knock Off 27 → 29, Sweet Scent 29 → 32, Gastro Acid 35 → 39, Razor Leaf 39 → 44, Slam 41 → 54, Wring Out 47 → 58 |
| Victreebel | Poison Jab 1, `ATRAPAMOSCAS` 40, Sucker Punch 50, Strength Sap 54, Jaw Lock 60 | none | Leaf Tornado 27 → 1, Leaf Blade 35 → 44, Leaf Storm 47 → 32 |
| Tentacool | none | Brine 34 | Supersonic 5 → 4, Constrict 8 → 7, Acid 12 → 10, Toxic Spikes 15 → 13, Bubble Beam 19 → 25, Wrap 22 → 19, Acid Spray 26 → 22, Barrier 29 → 28, Water Pulse 33 → 16, Poison Jab 36 → 31, Screech 40 → 37, Hex 43 → 40, Hydro Pump 47 → 46, Sludge Wave 50 → 43, Wring Out 54 → 49 |
| Tentacruel | none | Reflect Type 1, Brine 36 | Constrict 1/8 → 1/7, Supersonic 1/5 → 1/4, Acid 12 → 1/10, Toxic Spikes 15 → 13, Bubble Beam 19 → 25, Wrap 22 → 19, Acid Spray 26 → 22, Barrier 29 → 28, Water Pulse 34 → 16, Poison Jab 38 → 32, Screech 43 → 40, Hex 47 → 44, Sludge Wave 56 → 48, Wring Out 61 → 1/56 |
| Geodude | none | none | Rock Polish 8 → 6, Rock Throw 11 → 16, Magnitude 15 → 12, Rollout 18 → 10, Rock Blast 22 → 30, Smack Down 25 → 18, Self-Destruct 29 → 24, Bulldoze 32 → 22, Stealth Rock 36 → 28, Earthquake 39 → 34, Explosion 43 → 36, Double-Edge 46 → 40, Stone Edge 50 → 42 |
| Graveler | none | none | Rock Polish 1/8 → 1/6, Rock Throw 11 → 16, Magnitude 15 → 12, Rollout 18 → 10, Rock Blast 22 → 34, Smack Down 27 → 18, Self-Destruct 31 → 24, Bulldoze 36 → 22, Stealth Rock 42 → 30, Earthquake 47 → 40, Explosion 53 → 44, Double-Edge 58 → 50, Stone Edge 64 → 54 |
| Golem | Wild Charge 50, Supercell Slam 58 | Double-Edge 50 | Rock Polish 1/8 → 1/6, Rock Throw 11 → 16, Magnitude 15 → 12, Steamroller 18 → 10, Rock Blast 22 → 34, Smack Down 27 → 18, Self-Destruct 31 → 24, Bulldoze 36 → 22, Stealth Rock 42 → 30, Earthquake 47 → 40, Explosion 53 → 44, Stone Edge 64 → 54, Heavy Slam 69 → 1/60 |
| Golem (alola) | Mud Sport 1/4, Magnitude 15, Bulldoze 36, Earthquake 47, Wild Charge 50, Supercell Slam 58 | Charge 1/4, Spark 12, Thunder Punch 22, Discharge 40, Double-Edge 50 | Rock Polish 1/8 → 1/6, Rock Throw 11 → 16, Steamroller 18 → 10, Rock Blast 22 → 34, Smack Down 27 → 18, Self-Destruct 31 → 24, Stealth Rock 42 → 30, Explosion 53 → 44, Stone Edge 64 → 54, Heavy Slam 69 → 1/60 |
| Rapidash | Psycho Cut 33, Blaze Kick 40, Smart Strike 40, Hyper Drill 43, Jump Kick 52, Play Rough 55, Raging Fury 60 | Fury Attack 1, Inferno 33 | none |
| Slowbro | Psychic Terrain 48, Psyshock 50 | none | Withdraw 37 → 1, Psychic 45 → 49, Heal Pulse 68 → 1/68 |
| Slowbro (mega) | none | Curse 1, Growl 1/5, Heal Pulse 1/68, Tackle 1, Withdraw 1, Yawn 1, Water Gun 9, Confusion 14, Disable 19, Headbutt 23, Water Pulse 28, Zen Headbutt 32, Slack Off 36, Amnesia 43, Psychic 49, Rain Dance 55, Psych Up 62 | none |
| Magnemite | Shock Wave 21 | Light Screen 13, Spark 19 | Supersonic 4 → 1, Thunder Shock 7 → 5, Sonic Boom 11 → 17, Thunder Wave 15 → 7, Magnet Bomb 18 → 11, Mirror Shot 25 → 23, Metal Sound 29 → 25, Electro Ball 32 → 29, Flash Cannon 35 → 31, Screech 39 → 35, Discharge 43 → 37, Lock-On 46 → 41, Magnet Rise 49 → 43, Gyro Ball 53 → 47, Zap Cannon 57 → 49 |
| Magneton | Shock Wave 21, Rising Voltage 48 | Light Screen 13, Spark 19 | Sonic Boom 1/11 → 17, Supersonic 1/4 → 1, Thunder Shock 1/7 → 1/5, Thunder Wave 15 → 1/7, Magnet Bomb 18 → 11, Mirror Shot 25 → 23, Metal Sound 29 → 25, Electric Terrain 30 → 1, Electro Ball 34 → 29, Flash Cannon 39 → 33, Screech 45 → 39, Discharge 51 → 43, Lock-On 56 → 49, Magnet Rise 62 → 53, Gyro Ball 67 → 59, Zap Cannon 73 → 1/63 |
| Farfetch’d | Brick Break 23, Psycho Cut 33, Aqua Cutter 40, Shadow Claw 49 | Night Slash 33, Air Slash 49 | Knock Off 9 → 13, Aerial Ace 13 → 9, Brave Bird 55 → 1/55 |
| Doduo | Mega Kick 50 | Pluck 19, Swords Dance 36, Jump Kick 40, Thrash 50 | Rage 10 → 8, Fury Attack 14 → 12, Pursuit 19 → 15, Uproar 23 → 29, Double Hit 25/32 → 22, Acupressure 28 → 33, Agility 37 → 26, Drill Peck 41 → 43, Endeavor 46 → 47 |
| Dodrio | `TRIPLEGOLPE` 34, Hyper Drill 38, Triple Kick 45, High Jump Kick 50, Mega Kick 54, Triple Arrows 65 | Tri Attack 1, Double Hit 22, Swords Dance 38, Jump Kick 43, Thrash 56 | Pluck 1 → 19, Rage 1/10 → 1/8, Fury Attack 14 → 12, Pursuit 19 → 15, Uproar 23 → 29, Acupressure 28 → 34, Agility 41 → 26, Endeavor 60 → 52 |
| Seel | Hyper Drill 40, Waterfall 57 | Dive 41 | none |
| Dewgong | Hyper Drill 42, Waterfall 58 | Dive 45 | Sheer Cold 34 → 1 |
| Grimer | Knock Off 29 | Fling 26, Belch 46 | Minimize 18 → 21, Mud Bomb 21 → 18, Sludge Bomb 26 → 29, Screech 32 → 37, Sludge Wave 37 → 32, Acid Armor 40 → 43, Gunk Shot 43 → 40 |
| Muk | Knock Off 29 | Fling 26, Belch 52 | Minimize 18 → 21, Mud Bomb 21 → 18, Sludge Bomb 26 → 29, Screech 32 → 37, Venom Drench 35 → 1, Sludge Wave 37 → 32, Acid Armor 43 → 46, Gunk Shot 49 → 40 |
| Muk (alola) | Mud-Slap 1/7, Sludge 15, Mud Bomb 21, Sludge Bomb 26, Sludge Wave 37 | Bite 1/7, Acid Spray 15, Poison Fang 18, Fling 26, Crunch 32, Belch 52 | Minimize 18 → 21, Screech 32 → 37, Venom Drench 35 → 1, Acid Armor 43 → 46, Gunk Shot 49 → 40 |
| Shellder | Bubble 4, Bubble Beam 16 | Water Gun 1, Withdraw 4, Protect 16 | Icicle Spear 12 → 13 |
| Cloyster | none | Hydro Pump 1, Supersonic 1 | Icicle Crash 52 → 50 |
| Gastly | Acid 5 | Spite 5, Sucker Punch 22 | Hex 22/43 → 43 |
| Haunter | none | Sucker Punch 22 | Hex 22/55 → 55, Shadow Punch 25 → 1 |
| Gengar | none | Sucker Punch 22 | Hex 22/55 → 55, Shadow Punch 25 → 1 |
| Gengar (mega) | none | Hypnosis 1, Lick 1, Shadow Punch 1, Spite 1/5, Mean Look 8, Curse 12, Night Shade 15, Confuse Ray 19, Sucker Punch 22, Payback 28, Shadow Ball 33, Dream Eater 39, Dark Pulse 44, Destiny Bond 50, Hex 55, Nightmare 61 | none |
| Onix | Bulldoze 24, Dragon Tail 28, Earthquake 43, Breaking Swipe 55 | Gyro Ball 20, Dragon Breath 25, Dig 43 | Rage 10 → 13, Rock Tomb 13 → 10, Slam 26 → 28 |
| Drowzee | Dream Eater 26 | Wake-Up Slap 29 | Headbutt 13/29 → 13, Psybeam 21 → 25, Meditate 24 → 21 |
| Hypno | Dream Eater 1 | Wake-Up Slap 29 | Headbutt 13/29 → 13, Nasty Plot 53 → 1/53, Future Sight 61 → 1/61 |
| Krabby | Tackle 1, Clamp 15, Razor Shell 25 | Mud Sport 1, Bubble Beam 15, Stomp 25, Slam 35 | Crabhammer 35/41 → 41 |
| Kingler | Clamp 15, Razor Shell 36, Ice Hammer 51 | Bubble Beam 15, Slam 44, Brine 51 | Crabhammer 40/56 → 56, Guillotine 44 → 37 |
| Voltorb | none | Eerie Impulse 6, Discharge 37 | Tackle 5 → 1, Sonic Boom 8 → 4, Spark 12 → 9, Rollout 15 → 11, Screech 19 → 13, Charge Beam 22 → 16, Light Screen 26 → 29, Electro Ball 29 → 22, Self-Destruct 33 → 26, Swift 36 → 20, Magnet Rise 40 → 34, Gyro Ball 43 → 46, Explosion 47 → 41, Mirror Coat 50 → 48 |
| Electrode | Electric Terrain 32, Energy Ball 40, Thunderbolt 51, Chloroblast 70 | Magnetic Flux 1, Swift 20, Gyro Ball 54 | Sonic Boom 1/8 → 1/4, Spark 1/12 → 9, Tackle 1/5 → 1, Rollout 15 → 11, Screech 19 → 13, Charge Beam 24 → 16, Light Screen 26 → 29, Electro Ball 29 → 22, Self-Destruct 35 → 26, Discharge 38 → 41, Eerie Impulse 42 → 1/6, Magnet Rise 46 → 36, Explosion 57 → 47, Mirror Coat 62 → 58 |
| Exeggcute | Grassy Glide 30 | Natural Gift 37 | Bullet Seed 17/37 → 17, Bestow 53 → 50 |
| Exeggutor | Grassy Glide 30, Dragon Hammer 42, Dragon Pulse 55, Fickle Beam 60 | none | Psyshock 17/45 → 17 |
| Exeggutor (alola) | Stomp 1, Grassy Glide 30, Dragon Pulse 55, Fickle Beam 60 | none | Psyshock 17/45 → 17, Dragon Hammer 42 → 1 |
| Cubone | Rock Throw 7, `CORTEPETREO` 17, Bulldoze 21, Knock Off 33 | Bone Club 7, Focus Energy 17, Bonemerang 21, Fling 33, Stomping Tantrum 37 | Bone Rush 37 → 51 |
| Marowak | Bulldoze 21, `CORTEPETREO` 23, `FERROMAZA` 28, Rock Slide 33, Knock Off 37, Earthquake 46, Head Smash 49, Shadow Bone 53, Flare Blitz 59 | Bonemerang 21, Rage 23, Thrash 33, Fling 37, Stomping Tantrum 43, Double-Edge 53, Retaliate 59, Bone Rush 65 | Endeavor 43 → 49 |
| Marowak (alola) | Headbutt 1/11, Focus Energy 17, Bulldoze 21, `CORTEPETREO` 23, False Swipe 27, `FERROMAZA` 28, Rock Slide 33, Knock Off 37, Earthquake 46, Head Smash 49 | Flame Wheel 1/11, Hex 17, Bonemerang 21, Will-O-Wisp 23, Thrash 33, Fling 37, Stomping Tantrum 43, Retaliate 59, Bone Rush 65 | Endeavor 43 → 49, Shadow Bone 53 → 27, Flare Blitz 59 → 53 |
| Hitmonlee | none | none | Meditate 5 → 1/5, Rolling Kick 9 → 1/9, Jump Kick 13 → 1/13, Mega Kick 53 → 1/53, Close Combat 57 → 1/57, Reversal 61 → 1/61 |
| Hitmonchan | Power-Up Punch 21, Drain Punch 41, Jet Punch 43 | Feint 21, Vacuum Wave 26, Quick Guard 31 | Agility 6 → 1/6, Pursuit 11 → 1/11, Mach Punch 16 → 1/16, Sky Uppercut 31 → 41, Detect 51 → 50, Focus Punch 56 → 1/56, Counter 61 → 1/61, Close Combat 66 → 1/66 |
| Lickitung | Body Press 45 | Refresh 45 | none |
| Koffing | none | Belch 42 | none |
| Weezing | Strange Steam 50, Dazzling Gleam 60 | Gyro Ball 29, Belch 51 | Double Hit 29 → 1, Memento 54 → 57 |
| Rhyhorn | Rock Throw 12, Magnitude 14, Hyper Drill 43 | Fury Attack 5, Smack Down 13 | Stomp 8 → 17, Scary Face 19 → 9, Rock Blast 23 → 29, Bulldoze 30 → 21, Chip Away 34 → 25, Take Down 41 → 37, Drill Run 45 → 33, Stone Edge 52 → 41, Earthquake 56 → 45, Horn Drill 63 → 53, Megahorn 67 → 49 |
| Rhydon | Body Press 34, Hyper Drill 45, Headlong Rush 52 | Smack Down 13, Chip Away 25 | Fury Attack 1/12 → 1/5, Stomp 1/9 → 17, Scary Face 19 → 1/9, Rock Blast 23 → 29, Bulldoze 30 → 21, Take Down 41 → 37, Hammer Arm 42 → 1, Drill Run 47 → 33, Stone Edge 56 → 41, Earthquake 62 → 48, Horn Drill 71 → 1/62, Megahorn 77 → 55 |
| Chansey | Knock Off 34 | Fling 35 | Heal Pulse 23 → 39, Minimize 38 → 23, Egg Bomb 42 → 44, Light Screen 46 → 50, Healing Wish 50 → 57, Double-Edge 54 → 1/65 |
| Tangela | Tackle 1, Snap Trap 17, Grassy Glide 32, Bullet Seed 33 | Constrict 1, Bind 17, Natural Gift 33 | Ingrain 3 → 1, Grassy Terrain 35 → 48, Ancient Power 40 → 38, Slam 43 → 41, Tickle 46 → 44, Wring Out 49 → 46, Power Whip 53 → 50 |
| Kangaskhan | Raging Bull 40 | none | Reversal 55 → 50 |
| Kangaskhan (mega) | Raging Bull 40 | none | Reversal 55 → 50 |
| Horsea | Waterfall 46 | none | Smokescreen 4 → 5, Leer 8 → 9, Water Gun 11 → 13, Focus Energy 14 → 26, Bubble Beam 18 → 21, Agility 23 → 36, Twister 26 → 17, Brine 30 → 31, Hydro Pump 35 → 52, Dragon Dance 38 → 46, Dragon Pulse 42 → 41 |
| Seadra | Snipe Shot 35, Scale Shot 45, Waterfall 62 | none | Leer 1/8 → 1/9, Smokescreen 1/4 → 1/5, Water Gun 1/11 → 1/13, Focus Energy 14 → 26, Bubble Beam 18 → 21, Agility 23 → 38, Twister 26 → 17, Brine 30 → 31, Hydro Pump 40 → 1/60, Dragon Dance 48 → 52, Dragon Pulse 57 → 45 |
| Goldeen | none | none | Supersonic 7 → 5, Horn Attack 11 → 8, Water Pulse 17 → 16, Flail 21 → 13, Aqua Ring 27 → 21, Fury Attack 31 → 24, Waterfall 37/62 → 32, Horn Drill 41 → 37, Agility 47 → 29, Soak 51 → 40, Megahorn 57 → 45 |
| Seaking | Aqua Cutter 31, Scale Shot 36, Hyper Drill 44, Drill Run 47, Fishious Rend 53 | Fury Attack 24 | Supersonic 1/7 → 1/5, Horn Attack 11 → 8, Water Pulse 17 → 16, Flail 21 → 13, Aqua Ring 27 → 21, Waterfall 40 → 32, Horn Drill 50 → 40, Agility 56 → 29, Soak 63 → 46, Megahorn 72 → 1/54 |
| Staryu | none | Psywave 13, Confuse Ray 40, Psychic 42 | Water Gun 6 → 4, Rapid Spin 10 → 7, Recover 12 → 10, Camouflage 15 → 22, Swift 18 → 16, Bubble Beam 22 → 18, Minimize 25 → 31, Gyro Ball 30 → 24, Light Screen 33 → 46, Brine 36 → 28, Reflect Type 40 → 35, Power Gem 43 → 37, Cosmic Power 48 → 49, Hydro Pump 52 → 53 |
| Starmie | Liquidation 1, Psycho Cut 1, Psybeam 30, Psyshock 40, Meteor Beam 50 | Hydro Pump 1, Spotlight 1 | Confuse Ray 22 → 40 |
| Mr. Mime | Fairy Wind 1, Disable 4, Psychic Terrain 22, Dazzling Gleam 34, Psyshock 50 | Pound 1, Copycat 4, Recycle 32, Safeguard 50 | Light Screen 20 → 22, Reflect 20 → 22, Misty Terrain 32 → 1 |
| Scyther | Skitter Smack 33 | Razor Wind 33 | Air Slash 53 → 50 |
| Jynx | Fairy Wind 1, Icy Wind 11, Psychic 39, Psychic Terrain 44, Psyshock 49 | Powder Snow 1/11, Ice Punch 18, Avalanche 39, Body Slam 44, Wring Out 49 | Draining Kiss 18 → 1, Perish Song 55 → 1/55 |
| Electabuzz | Rising Voltage 45 | none | none |
| Pinsir | Skitter Smack 26 | Double Hit 22, Submission 33 | Brick Break 18 → 26, Vital Throw 22 → 18, Storm Throw 33 → 36, Thrash 36 → 43, Superpower 43 → 47, Guillotine 47 → 50 |
| Pinsir (mega) | Skitter Smack 26 | Double Hit 22, Submission 33 | Brick Break 18 → 26, Vital Throw 22 → 18, Storm Throw 33 → 36, Thrash 36 → 43, Superpower 43 → 47, Guillotine 47 → 50 |
| Tauros | Raging Bull 41 | Take Down 35, Double-Edge 63 | Zen Headbutt 35 → 41, Giga Impact 63 → 71 |
| Gyarados | Bounce 25, Scale Shot 40, Breaking Swipe 50, Waterfall 56 | Twister 24, Scary Face 33, Hurricane 48 | Bite 20 → 1, Leer 23 → 21, Crunch 28 → 39, Dragon Rage 30 → 36, Ice Fang 32 → 27, Aqua Tail 35 → 30, Rain Dance 38 → 51, Hydro Pump 41 → 42, Dragon Dance 44 → 45, Hyper Beam 47 → 54 |
| Gyarados (mega) | Bounce 25, Scale Shot 40, Breaking Swipe 50, Waterfall 56 | Twister 24, Scary Face 33, Hurricane 48 | Bite 20 → 1, Leer 23 → 21, Crunch 28 → 39, Dragon Rage 30 → 36, Ice Fang 32 → 27, Aqua Tail 35 → 30, Rain Dance 38 → 51, Hydro Pump 41 → 42, Dragon Dance 44 → 45, Hyper Beam 47 → 54 |
| Lapras | none | none | Hydro Pump 49 → 47, Sheer Cold 55 → 50 |
| Eevee | Wish 1, Yawn 1, Return 41 | Baby-Doll Eyes 9, Swift 17, Refresh 20, Last Resort 41 | Growl 9 → 1, Covet 21 → 1 |
| Vaporeon | Ice Beam 41 | Baby-Doll Eyes 9, Last Resort 41 | Water Gun 9 → 1, Aurora Beam 21 → 20 |
| Jolteon | Rising Voltage 35, Signal Beam 41, Overdrive 50, Tachyon Cutter 55 | Baby-Doll Eyes 9, Last Resort 41 | Thunder Shock 9 → 1, Thunder Fang 21 → 20 |
| Flareon | Blaze Kick 33, Crunch 45, Raging Fury 50 | Baby-Doll Eyes 9, Smog 33, Last Resort 41 | Ember 9 → 1, Fire Fang 21 → 20, Flare Blitz 41 → 45 |
| Porygon | Shock Wave 25, `CARGAGRESION` 34, Thunder Wave 56 | Recycle 34, Magic Coat 56 | Tri Attack 51 → 50 |
| Omanyte | none | none | Shell Smash 52 → 50 |
| Omastar | Power Gem 52, Meteor Beam 56 | Rock Blast 56 | Spike Cannon 40 → 1, Hydro Pump 75 → 1/75 |
| Kabuto | Leech Life 36 | Mega Drain 36 | Wring Out 51 → 50 |
| Kabutops | Leech Life 36, Aqua Cutter 40, Liquidation 45 | Slash 1, Mega Drain 36, Metal Sound 45 | Night Slash 72 → 1/72 |
| Aerodactyl | Dual Wingbeat 49 | Sky Drop 49 | Iron Head 57 → 1/57 |
| Aerodactyl (mega) | Dual Wingbeat 49 | Sky Drop 49 | Iron Head 57 → 1/57 |
| Snorlax | Body Press 41 | Block 41 | Belly Drum 17 → 44, Chip Away 25 → 17, Body Slam 36 → 25, High Horsepower 40 → 57, Rollout 44 → 36, Heavy Slam 52 → 50, Giga Impact 57 → 35 |
| Articuno | none | Freeze-Dry 43 | Ice Beam 43 → 71, Roost 57 → 85, Blizzard 71 → 78, Sheer Cold 78 → 99, Hail 85 → 57 |
| Zapdos | none | Magnetic Flux 92 | Roost 57 → 85, Rain Dance 85 → 57, Zap Cannon 92 → 99 |
| Moltres | none | Burn Up 99 | Roost 57 → 85, Sunny Day 85 → 57 |
| Dragonite | Scale Shot 58 | none | Wing Attack 55 → 1, Hurricane 81 → 1/81 |
| Mewtwo | Light Screen 50 | Laser Focus 1, Psywave 1, Amnesia 79 | Barrier 1 → 64, Mist 36 → 86, Psycho Cut 43 → 36, Guard Swap 57 → 43, Power Swap 57 → 43, Psychic 64 → 57, Me First 71 → 93, Recover 79 → 50, Safeguard 86 → 1, Aura Sphere 93 → 70 |
| Chikorita | Disarming Voice 8, Grassy Terrain 23 | Natural Gift 23 | Poison Powder 10 → 9 |
| Bayleef | Fairy Wind 24, Grassy Terrain 26, Mega Drain 28, Draining Kiss 34, Dazzling Gleam 40 | Natural Gift 26, Body Slam 40 | none |
| Meganium | Grassy Terrain 26, Dazzling Gleam 40, Moonblast 54 | Petal Blizzard 1/70, Natural Gift 26, Body Slam 46, Safeguard 54 | Petal Dance 32 → 1, Light Screen 46 → 40 |
| Cyndaquil | Hyper Voice 31 | Burn Up 58 | Ember 9 → 10, Swift 16 → 31, Eruption 58 → 64 |
| Quilava | Incinerate 18, Flame Burst 28, Hyper Voice 31, Boomburst 64 | Double-Edge 64, Burn Up 68 | Swift 16 → 31, Eruption 68 → 75 |
| Typhlosion | Hyper Voice 45, Infernal Parade 52, Earth Power 56, Boomburst 69 | Double-Edge 1/69, Rollout 61 | Eruption 61 → 1/82, Burn Up 65 → 74, Inferno 74 → 56 |
| Croconaw | Aqua Jet 24, Dragon Claw 30, Aqua Cutter 33, Ice Punch 36, Breaking Swipe 48, Wave Crash 51 | Flail 24, Crunch 30, Chip Away 33, Slash 39, Thrash 48 | Aqua Tail 39 → 51 |
| Feraligatr | Aqua Jet 24, Dragon Claw 32, Aqua Cutter 35, Wave Crash 53, Breaking Swipe 58, Dragon Dance 68 | Flail 24, Chip Away 37, Slash 45, Thrash 58 | Agility 30 → 1, Aqua Tail 37 → 63, Crunch 45/63 → 32 |
| Furret | none | Agility 1 | Coil 40 → 1 |
| Hoothoot | none | Moonblast 40 | Hypnosis 5 → 4, Peck 9 → 7, Uproar 14 → 34, Reflect 17 → 28, Confusion 21 → 10, Echoed Voice 25 → 13, Take Down 29 → 25, Air Slash 33 → 31, Zen Headbutt 37 → 16, Synchronoise 41 → 43, Extrasensory 45 → 22, Psycho Shift 49 → 19, Roost 53 → 37, Dream Eater 57 → 46 |
| Noctowl | Nasty Plot 57 | Psycho Shift 19, Moonblast 47 | Hypnosis 1/5 → 1/4, Peck 9 → 7, Uproar 13 → 39, Reflect 17 → 31, Confusion 22 → 10, Echoed Voice 27 → 13, Take Down 32 → 27, Air Slash 37 → 35, Zen Headbutt 42 → 16, Synchronoise 47 → 51, Extrasensory 52 → 23, Roost 62 → 43, Dream Eater 67 → 1/55 |
| Ledyba | Air Cutter 22 | Baton Pass 26, Air Slash 36 | Supersonic 6 → 5, Comet Punch 9 → 22, Silver Wind 11/25 → 19, Light Screen 14 → 12, Reflect 14 → 12, Safeguard 14 → 12, Mach Punch 17 → 15, Agility 30 → 29, Swift 33 → 8, Double-Edge 38 → 40, Bug Buzz 41 → 33 |
| Ledian | Jet Punch 33, Bug Bite 41, Dual Wingbeat 48, Lunge 53 | Swift 1/8, Bug Buzz 38, Air Slash 42, Double-Edge 47 | Comet Punch 1/9 → 24, Supersonic 1/6 → 1/5, Light Screen 14 → 12, Reflect 14 → 12, Safeguard 14 → 12, Mach Punch 17 → 15, Baton Pass 24 → 29, Silver Wind 29 → 20, Agility 36 → 33 |
| Spinarak | Leech Life 12 | Absorb 5, Infestation 8, Toxic Thread 54 | Scary Face 5 → 12, Constrict 8 → 1, Sticky Web 38 → 50 |
| Ariados | Leech Life 12, Skitter Smack 23, Poison Fang 25, Megahorn 46 | Absorb 1/5, Fell Stinger 1, Focus Energy 1, Swords Dance 1, Fury Swipes 23, Psychic 46 | Constrict 1/8 → 1, Scary Face 1/5 → 12, Infestation 21 → 8, Sticky Web 35 → 58, Venom Drench 44 → 1, Toxic Thread 60 → 63 |
| Crobat | Acrobatics 33, Psychic Fangs 50 | Absorb 1, Venoshock 43, Quick Guard 51 | Astonish 1/8 → 1/7, Cross Poison 1/42 → 1, Leech Life 1 → 35, Supersonic 1/4 → 1/5, Bite 12 → 1/11, Wing Attack 15 → 13, Confuse Ray 19 → 17, Air Cutter 28 → 19, Poison Fang 30 → 27, Mean Look 38 → 32, Haze 47 → 40, Air Slash 52 → 48 |
| Chinchou | none | Ion Deluge 47 | Flail 9 → 31, Confuse Ray 12 → 17, Water Gun 17 → 12, Spark 20 → 23, Take Down 23 → 39, Electro Ball 28 → 9, Bubble Beam 31 → 20, Signal Beam 34 → 28, Discharge 39 → 34 |
| Lanturn | Parabolic Charge 42 | Spotlight 1, Ion Deluge 54 | Flail 9 → 33, Spark 20 → 23, Take Down 23 → 43, Spit Up 27 → 1, Stockpile 27 → 1, Swallow 27 → 1, Electro Ball 30 → 1/9, Bubble Beam 35 → 20, Eerie Impulse 37 → 1, Signal Beam 40 → 29, Discharge 47 → 37, Aqua Ring 52 → 47, Hydro Pump 57 → 51, Charge 64 → 58 |
| Pichu | none | none | Thunder Wave 10 → 18, Sweet Kiss 13 → 10, Nasty Plot 18 → 13 |
| Cleffa | Disable 13 | Copycat 13 | none |
| Igglybuff | Disable 17 | Copycat 11 | Defense Curl 5 → 3, Pound 9 → 5, Sweet Kiss 13 → 9 |
| Togepi | Return 49 | Last Resort 49 | none |
| Togetic | Return 49, Dazzling Gleam 53 | Fairy Wind 14, Last Resort 49, After You 53 | none |
| Natu | Psywave 9, Confusion 20 | Teleport 9, Me First 50 | Miracle Eye 17 → 36, Psycho Shift 33 → 39, Future Sight 36 → 44, Stored Power 39 → 17, Ominous Wind 44 → 20, Psychic 50 → 33 |
| Xatu | Psywave 9, Psybeam 25, Air Cutter 33, Esper Wing 45, Hurricane 54, Psyshock 57/66 | Teleport 1/9, Ominous Wind 20, Psycho Shift 43, Future Sight 49, Guard Swap 53, Power Swap 53 | Night Shade 6 → 1/6, Miracle Eye 17 → 39, Me First 20 → 57, Tailwind 27 → 1, Wish 30 → 29, Psychic 37/50 → 35, Air Slash 42 → 1, Stored Power 47 → 17 |
| Ampharos | Electric Terrain 32, Dazzling Gleam 55, Electro Shot 67 | Ion Deluge 1, Magnetic Flux 1, Tackle 1, Zap Cannon 1 | Dragon Pulse 1 → 1/65, Thunder Punch 30 → 1 |
| Ampharos (mega) | Electric Terrain 32, Dazzling Gleam 55, Electro Shot 67 | Ion Deluge 1, Magnetic Flux 1, Tackle 1, Zap Cannon 1 | Dragon Pulse 1 → 1/65, Thunder Punch 30 → 1 |
| Bellossom | Giga Drain 1, Grassy Terrain 30, Earth Power 45, Chloroblast 60 | Mega Drain 1, Petal Blizzard 49, Petal Dance 59 | Magical Leaf 23 → 1, Leaf Storm 53 → 1/69 |
| Marill | none | Play Rough 23 | Bubble 1 → 7, Water Gun 7 → 1, Double-Edge 23 → 37, Superpower 37 → 40, Hydro Pump 40 → 47 |
| Azumarill | Aqua Jet 28 | Rain Dance 35 | Bubble 1 → 7, Water Gun 7 → 1, Double-Edge 25 → 42, Play Rough 35 → 25, Superpower 42 → 46, Hydro Pump 46 → 55 |
| Sudowoodo | Disable 1, Stone Axe 44, Body Press 55, `PETROMAZAZO` 60 | Copycat 1, Double-Edge 43, Head Smash 54 | Wood Hammer 1/40 → 1, Slam 15 → 1, Tearful Look 20 → 22, Rock Tomb 22 → 26, Block 26 → 29, Rock Slide 29 → 33, Counter 33 → 36, Sucker Punch 36 → 40 |
| Politoed | Echoed Voice 30, Water Pulse 34, Hydro Pump 48, Boomburst 55 | none | Hyper Voice 40 → 48 |
| Hoppip | Gust 5, Vine Whip 10 | Absorb 1, Splash 1, Tail Whip 6 | Tackle 1 → 8, Fairy Wind 7 → 10 |
| Skiploom | Aerial Ace 18 | Absorb 1, Fairy Wind 10 | Tackle 1/10 → 8, Tail Whip 1/7 → 1/6 |
| Jumpluff | none | Absorb 1, Fairy Wind 10 | Tackle 1/10 → 8, Tail Whip 1/7 → 1/6 |
| Aipom | Fake Out 1, Knock Off 36, Return 43 | Fling 36, Last Resort 43 | none |
| Sunkern | Grassy Terrain 1, Bullet Seed 31 | Natural Gift 31 | none |
| Sunflora | Ember 19, Grassy Terrain 30, Flamethrower 31, Seed Flare 37, Fire Blast 48, Fleur Cannon 53, Chloroblast 70 | Flower Shield 1, Worry Seed 19, Natural Gift 31, Double-Edge 37, Petal Blizzard 50 | none |
| Quagsire | Recover 39, Aqua Tail 41 | Rain Dance 41 | none |
| Espeon | Psyshock 41/45 | Baby-Doll Eyes 9, Last Resort 41, Power Swap 45 | Confusion 9 → 1, Psybeam 21 → 20 |
| Umbreon | Payback 41 | Baby-Doll Eyes 9, Last Resort 41 | Pursuit 9 → 1, Feint Attack 21 → 20 |
| Murkrow | Comeuppance 48 | none | Sucker Punch 38/55 → 55, Tailwind 51 → 50 |
| Slowking | Psychic Terrain 41, Psyshock 49 | Swagger 41, Trump Card 49 | Heal Pulse 58 → 1/58 |
| Misdreavus | Dazzling Gleam 37 | Payback 37 | none |
| Unown (a) | Calm Mind 1, Future Sight 1, Psychic 1 | none | none |
| Girafarig | Twin Beam 39, Hyper Voice 55 | Nasty Plot 46 | Stomp 10 → 14, Agility 14 → 23, Baton Pass 23 → 41, Assurance 28 → 10, Double Hit 32 → 28, Psychic 37/50 → 50, Zen Headbutt 41 → 32, Crunch 46 → 37 |
| Pineco | Toxic Spikes 20, Bullet Seed 23 | Self-Destruct 6, Bide 20, Natural Gift 23 | Bug Bite 8 → 9 |
| Forretress | Bullet Seed 23 | Bide 20, Natural Gift 23 | Tackle 1/20 → 1, Mirror Shot 31 → 1, Autotomize 32 → 1, Payback 36 → 32, Explosion 42 → 36, Iron Defense 46 → 42, Gyro Ball 50 → 46, Double-Edge 56 → 50, Magnet Rise 60 → 1/56, Zap Cannon 64 → 1/60, Heavy Slam 70 → 1/64 |
| Dunsparce | Tackle 4, Bulldoze 31, Hyper Drill 34, Play Rough 40, Skitter Smack 42, Scale Shot 54 | Mud-Slap 13, Dig 33, Double-Edge 38, Air Slash 43, Dragon Rush 46, Endure 48 | Spite 7 → 6, Pursuit 10 → 8, Screech 13 → 11, Rollout 15 → 3, Ancient Power 19 → 18, Take Down 22 → 28, Roost 25 → 26, Glare 28 → 36, Body Slam 32 → 21, Coil 37 → 31, Drill Run 43 → 23, Endeavor 46 → 41, Flail 49 → 51 |
| Gligar | none | none | Slash 22 → 27, Acrobatics 27 → 22 |
| Steelix | Bulldoze 43, Body Press 45, Dual Wingbeat 49, Coil 55, Breaking Swipe 58 | Gyro Ball 20, Dig 43, Double-Edge 49 | Rage 10 → 13, Rock Tomb 13 → 10 |
| Steelix (mega) | Bulldoze 43, Body Press 45, Dual Wingbeat 49, Coil 55, Breaking Swipe 58 | Gyro Ball 20, Dig 43, Double-Edge 49 | Rage 10 → 13, Rock Tomb 13 → 10 |
| Snubbull | Draining Kiss 13, Take Down 37 | Lick 13, Play Rough 37 | none |
| Granbull | Brick Break 24, Spirit Break 40, Jaw Lock 45, Close Combat 47 | none | Outrage 67 → 1/67 |
| Qwilfish | Scale Shot 35, Bug Bite 41, Gunk Shot 55 | Fell Stinger 1/60, Bubble 13, Take Down 41 | Water Gun 13 → 1, Pin Missile 21 → 37, Toxic Spikes 37 → 21, Destiny Bond 53 → 1/53, Hydro Pump 57 → 1/57 |
| Scizor | none | none | Iron Head 53 → 50, Feint 61 → 1/61 |
| Scizor (mega) | none | none | Iron Head 53 → 50, Feint 61 → 1/61 |
| Shuckle | Tackle 1 | Bide 1 | Sticky Web 52 → 1/53 |
| Heracross | Rock Slide 34, Rock Blast 50, Stone Edge 55 | Arm Thrust 1, Bullet Seed 1, Chip Away 16, Reversal 46 | Fury Attack 7 → 25, Pin Missile 16 → 31, Brick Break 25 → 28, Take Down 28 → 34, Feint 37 → 7, Megahorn 46 → 37 |
| Heracross (mega) | Rock Slide 34, Rock Blast 50, Stone Edge 55 | Arm Thrust 1, Bullet Seed 1, Chip Away 16, Reversal 46 | Fury Attack 7 → 25, Pin Missile 16 → 31, Brick Break 25 → 28, Take Down 28 → 34, Feint 37 → 7, Megahorn 46 → 37 |
| Sneasel | Fake Out 1 | none | none |
| Teddiursa | Leer 1, Headbutt 10, Crunch 57 | Baby-Doll Eyes 1, Fling 1/57, Play Nice 25 | Covet 12 → 1 |
| Ursaring | none | Play Nice 25 | Hammer Arm 67 → 1/67 |
| Slugma | none | Incinerate 15, Clear Smog 20 | Ember 5 → 6, Rock Throw 10 → 8, Harden 14 → 13, Recover 19 → 43, Flame Burst 23 → 27, Ancient Power 28 → 22, Amnesia 32 → 36, Lava Plume 37 → 34, Rock Slide 41 → 29, Body Slam 46 → 41, Flamethrower 50 → 48, Earth Power 55 → 50 |
| Magcargo | Diamond Storm 62, Searing Shot 70 | Incinerate 15, Clear Smog 20, Body Slam 43 | Ember 1/5 → 1/6, Rock Throw 1/10 → 1/8, Harden 14 → 13, Recover 19 → 47, Flame Burst 23 → 27, Ancient Power 28 → 22, Amnesia 32 → 36, Lava Plume 37 → 34, Shell Smash 38 → 1, Rock Slide 44 → 29, Flamethrower 52/59 → 54, Earth Power 67 → 1/58 |
| Piloswine | Headlong Rush 50, Mountain Gale 54 | none | Fury Attack 33 → 1 |
| Corsola | Salt Cure 33, Aqua Tail 47, Haze 55 | Brine 27, Earth Power 47 | Harden 4 → 1, Bubble 8 → 4, Recover 10 → 8, Bubble Beam 17 → 10, Ancient Power 20 → 17, Spike Cannon 27 → 20, Flail 52 → 50 |
| Remoraid | Snipe Shot 36 | none | none |
| Octillery | Snipe Shot 32, Recover 37, Fickle Beam 70 | none | Octazooka 25 → 1 |
| Delibird | Powder Snow 5, Take Down 10, Icy Wind 15, Water Pulse 20, Air Cutter 25, Aurora Beam 30, Ice Beam 40, Agility 45, Hydro Pump 50, Bitter Malice 52, Hurricane 55, Aqua Tail 60, Freeze-Dry 65, Aurora Veil 70 | none | Drill Peck 35 → 25 |
| Mantine | Hurricane 42, Haze 55 | Roost 1 | none |
| Skarmory | Body Press 45 | Metal Claw 9, Slash 39 | Swift 9 → 23, Agility 12 → 31, Air Cutter 23 → 12, Metal Sound 31 → 42, Autotomize 39 → 50, Air Slash 42 → 45, Night Slash 50 → 53 |
| Houndour | Incinerate 18, Snarl 21, Comeuppance 47 | Odor Sleuth 20 | Fire Fang 24/28 → 28 |
| Houndoom | Dark Pulse 35, Comeuppance 47 | Feint Attack 35 | Nasty Plot 60 → 1/60, Inferno 65 → 1/65 |
| Houndoom (mega) | Dark Pulse 35, Comeuppance 47 | Feint Attack 35 | Nasty Plot 60 → 1/60, Inferno 65 → 1/65 |
| Kingdra | Scale Shot 1, Snipe Shot 35, Waterfall 62 | none | Leer 1/8 → 1/9, Smokescreen 1/4 → 1/5, Water Gun 1/11 → 1/13, Focus Energy 14 → 26, Bubble Beam 18 → 21, Agility 23 → 38, Twister 26 → 17, Brine 30 → 31, Hydro Pump 40 → 1/60, Dragon Dance 48 → 52, Dragon Pulse 57 → 45 |
| Phanpy | Magnitude 24, Earthquake 37 | Natural Gift 15, Last Resort 37 | Take Down 10 → 28, Rollout 15 → 10, Slam 19 → 24, Endure 28 → 19 |
| Donphan | Brick Break 35, Spin Out 40, Close Combat 42, Body Press 50, Headlong Rush 58 | none | Knock Off 10 → 19, Rollout 15 → 10, Magnitude 19 → 30, Fury Attack 25 → 1, Assurance 31 → 15, Scary Face 39 → 37, Earthquake 46 → 43, Giga Impact 54 → 50 |
| Porygon2 | Shock Wave 25, `CARGAGRESION` 34, Thunder Wave 56 | Magic Coat 1/56, Recycle 34 | Tri Attack 51 → 50, Zap Cannon 62 → 1/62 |
| Stantler | Trick Room 1, Psybeam 25, Raging Bull 40 | none | Captivate 53 → 50, Me First 55 → 1/55 |
| Hitmontop | none | none | Focus Energy 6 → 1/6, Pursuit 10 → 1/10, Quick Attack 15 → 1/15, Triple Kick 19 → 33, Rapid Spin 24 → 19, Feint 33 → 24, Detect 51 → 1/50, Close Combat 55 → 1/55, Endeavor 60 → 1/60 |
| Smoochum | Icy Wind 21, Draining Kiss 35, Future Sight 41, Ice Beam 54 | Powder Snow 11, Heart Stamp 21, Avalanche 35, Copycat 41 | none |
| Miltank | Raging Bull 35, Body Press 45, High Horsepower 50 | Bide 15, Captivate 35 | Tackle 1/15 → 1, Wake-Up Slap 55 → 50 |
| Blissey | Knock Off 34 | Fling 34 | Heal Pulse 38 → 39, Egg Bomb 42 → 44, Light Screen 46 → 50, Healing Wish 50 → 57, Double-Edge 54 → 1/65 |
| Raikou | none | none | Discharge 57 → 1/57, Extrasensory 64 → 1/64 |
| Entei | none | none | Sacred Fire 40 → 1, Lava Plume 57 → 1/57, Extrasensory 64 → 1/64, Eruption 85 → 1/85 |
| Suicune | none | Sheer Cold 1 | Bubble Beam 8 → 1/8, Rain Dance 15 → 1/15 |
| Lugia | Night Slash 1, Dark Pulse 50, Night Daze 85 | Punishment 50, Natural Gift 85 | none |
| Ho-Oh | Bullet Seed 85 | Natural Gift 85 | none |
| Celebi | Bullet Seed 46 | Natural Gift 46 | none |
| Treecko | none | Quick Guard 41, Endeavor 45 | Absorb 6 → 5, Quick Attack 11 → 9, Pursuit 16 → 17, Screech 21 → 49, Mega Drain 26 → 13, Agility 31 → 25, Slam 36 → 29, Detect 41 → 33, Giga Drain 46 → 21, Energy Ball 51 → 37 |
| Grovyle | Grassy Glide 40 | Mega Drain 13, X-Scissor 43, Quick Guard 53 | Absorb 1/6 → 1/5, Quick Attack 1/11 → 1/9, Fury Cutter 16 → 1, Pursuit 17 → 18, Screech 23 → 63, Leaf Blade 29 → 23, Agility 35 → 28, Slam 41 → 33, Detect 47 → 38, False Swipe 53 → 48, Leaf Storm 59 → 58 |
| Sceptile | Scale Shot 38, Grassy Glide 40, Dragon Claw 43, Breaking Swipe 45, Solar Blade 48, Dragon Rush 59 | Dual Chop 1, Fury Cutter 1, Mega Drain 13, Slam 33, False Swipe 51, Quick Guard 57 | Absorb 1/6 → 1/5, Quick Attack 1/11 → 1/9, X-Scissor 16 → 45, Pursuit 17 → 18, Screech 23 → 69, Leaf Blade 29 → 23, Agility 35 → 28, Detect 51 → 39, Leaf Storm 67 → 1/63 |
| Sceptile (mega) | Scale Shot 38, Grassy Glide 40, Dragon Claw 43, Breaking Swipe 45, Solar Blade 48, Dragon Rush 59 | Dual Chop 1, Fury Cutter 1, Mega Drain 13, Slam 33, False Swipe 51, Quick Guard 57 | Absorb 1/6 → 1/5, Quick Attack 1/11 → 1/9, X-Scissor 16 → 45, Pursuit 17 → 18, Screech 23 → 69, Leaf Blade 29 → 23, Agility 35 → 28, Detect 51 → 39, Leaf Storm 67 → 1/63 |
| Torchic | none | Flame Burst 28 | Focus Energy 7 → 32, Ember 10 → 5, Peck 16 → 14, Sand Attack 19 → 10, Fire Spin 25 → 19, Quick Attack 28 → 23, Slash 34 → 37, Mirror Move 37 → 41, Flamethrower 43 → 46 |
| Combusken | Fire Punch 24, Brick Break 32, Brave Bird 37 | Flame Charge 20, Quick Attack 25 | Ember 1/13 → 1/5, Focus Energy 1/7 → 36, Double Kick 16 → 1, Peck 17 → 14, Sand Attack 21 → 1/10, Bulk Up 28 → 31, Slash 39 → 42, Mirror Move 43 → 47, Sky Uppercut 50 → 53, Flare Blitz 54 → 58 |
| Blaziken | none | Flame Charge 20 | Ember 1/13 → 1/5, Focus Energy 1/7 → 37, Double Kick 16 → 1, Peck 17 → 14, Sand Attack 21 → 1/10, Bulk Up 28 → 31, Quick Attack 32 → 25, Blaze Kick 36/45 → 1, Slash 42 → 44, Brave Bird 49 → 50, Sky Uppercut 59 → 57, Flare Blitz 66 → 1/63 |
| Blaziken (mega) | none | Flame Charge 20 | Ember 1/13 → 1/5, Focus Energy 1/7 → 37, Double Kick 16 → 1, Peck 17 → 14, Sand Attack 21 → 1/10, Bulk Up 28 → 31, Quick Attack 32 → 25, Blaze Kick 36/45 → 1, Slash 42 → 44, Brave Bird 49 → 50, Sky Uppercut 59 → 57, Flare Blitz 66 → 1/63 |
| Mudkip | none | Bide 17, Rock Throw 25 | Tackle 1/15 → 1, Mud-Slap 6 → 9, Water Gun 10 → 4, Foresight 19 → 12, Mud Sport 24 → 20, Take Down 28 → 36, Protect 37 → 28, Hydro Pump 42 → 41, Endeavor 46 → 44 |
| Marshtomp | Water Pulse 22, Aqua Tail 34 | Bide 18, Rock Slide 28 | Mud-Slap 1/6 → 1/9, Tackle 1/15 → 1, Water Gun 1/10 → 1/4, Mud Shot 16 → 1, Foresight 20 → 12, Mud Bomb 25 → 22, Take Down 31 → 42, Muddy Water 37 → 38, Protect 42 → 32, Earthquake 46 → 48, Endeavor 53 → 52 |
| Swampert | Curse 46 | Bide 18, Rock Slide 28, Protect 32 | Mud-Slap 1/6 → 1/9, Tackle 1/15 → 1, Water Gun 1/10 → 1/4, Mud Shot 16 → 1, Foresight 20 → 12, Mud Bomb 25 → 22, Take Down 31 → 44, Earthquake 52 → 51, Endeavor 61 → 56, Hammer Arm 69 → 1/63 |
| Swampert (mega) | Curse 46 | Bide 18, Rock Slide 28, Protect 32 | Mud-Slap 1/6 → 1/9, Tackle 1/15 → 1, Water Gun 1/10 → 1/4, Mud Shot 16 → 1, Foresight 20 → 12, Mud Bomb 25 → 22, Take Down 31 → 44, Earthquake 52 → 51, Endeavor 61 → 56, Hammer Arm 69 → 1/63 |
| Poochyena | Poison Fang 14 | Yawn 37, Play Rough 46 | Howl 5 → 4, Odor Sleuth 17 → 13, Roar 21 → 16, Swagger 25 → 19, Assurance 29 → 22, Scary Face 33 → 25, Taunt 37 → 31, Embargo 41 → 28, Take Down 45 → 40, Sucker Punch 49 → 43, Crunch 53 → 34 |
| Mightyena | Night Slash 45, Comeuppance 52, Jaw Lock 57 | Snarl 1, Thief 1, Assurance 24, Yawn 44, Take Down 48, Play Rough 56 | Bite 1/13 → 1/10, Howl 1/5 → 1/4, Sand Attack 1/9 → 1/7, Odor Sleuth 17 → 13, Roar 22 → 16, Swagger 27 → 20, Crunch 32 → 1/40, Scary Face 37 → 28, Taunt 42 → 36, Embargo 47 → 32, Sucker Punch 62 → 52 |
| Zigzagoon | Bite 15/21, Crunch 37, Knock Off 49 | Baby-Doll Eyes 12, Mud Sport 17, Flail 29, Take Down 31, Fling 41 | Headbutt 9 → 11, Covet 11/29 → 23, Sand Attack 13 → 7, Odor Sleuth 17 → 13, Pin Missile 25 → 19, Bestow 33 → 25, Rest 41 → 35, Belly Drum 45 → 37 |
| Linoone | Bite 23, Sucker Punch 32, Crunch 41, Knock Off 65 | Play Rough 1, Rototiller 1, Mud Sport 17, Bestow 27, Double-Edge 35, Fling 48 | Headbutt 1/9 → 11, Sand Attack 13 → 1/7, Odor Sleuth 17 → 13, Fury Swipes 29 → 19, Covet 35 → 24, Slash 47 → 32, Rest 53 → 40, Belly Drum 59 → 43 |
| Silcoon | none | none | Harden 1/7 → 1 |
| Beautifly | Hurricane 50 | Air Cutter 20, Rage 37 | Absorb 1/10 → 12, Gust 13 → 1, Stun Spore 17 → 15, Morning Sun 20 → 17, Mega Drain 24 → 22, Whirlwind 27 → 30, Attract 31 → 27, Silver Wind 34 → 25, Giga Drain 38 → 32, Bug Buzz 41 → 35, Quiver Dance 45 → 40 |
| Cascoon | none | none | Harden 1/7 → 1 |
| Dustox | Toxic Thread 50 | Poison Powder 15, Venoshock 20 | Confusion 1/10 → 12, Gust 13 → 1, Protect 17 → 37, Moonlight 20 → 17, Psybeam 24 → 22, Whirlwind 27 → 30, Light Screen 31 → 27, Silver Wind 34 → 25, Toxic 38 → 32, Bug Buzz 41 → 35, Quiver Dance 45 → 40 |
| Lotad | Water Gun 11, Bullet Seed 15 | Bubble 9, Natural Gift 12, Mist 15, Giga Drain 30 | Absorb 5 → 6, Nature Power 7 → 24, Mega Drain 19 → 18, Bubble Beam 25 → 21, Zen Headbutt 31 → 33, Rain Dance 37 → 27, Energy Ball 45 → 36 |
| Lombre | Mega Drain 15, Grassy Glide 30 | Bubble 9, Water Sport 20, Knock Off 36 | Absorb 5 → 6, Nature Power 7 → 28, Fake Out 14 → 16, Fury Swipes 19 → 12, Bubble Beam 25 → 24, Zen Headbutt 31 → 40, Uproar 37 → 32, Hydro Pump 45 → 44 |
| Ludicolo | Fake Out 1, Grassy Glide 35, Aqua Step 40 | none | none |
| Seedot | Tackle 1, Vine Whip 7, Razor Leaf 10 | Bide 1, Harden 3, Nature Power 15 | Growth 3 → 9, Synthesis 13/21 → 21, Sunny Day 31 → 27, Explosion 43 → 33 |
| Nuzleaf | Pursuit 15, Grassy Glide 28, Leech Seed 31 | Torment 9, Nature Power 16, Leaf Blade 28 | Razor Leaf 1/18 → 1, Growth 7 → 6, Fake Out 14/25 → 12, Feint Attack 21 → 24, Razor Wind 37 → 20, Swagger 43 → 32, Extrasensory 49 → 36 |
| Shiftry | Leaf Blade 30, Parting Shot 33, Seed Bomb 36, Heat Wave 39, Swords Dance 42, Comeuppance 45, Night Slash 48, Kowtow Cleave 60 | Leaf Tornado 20, Hurricane 32 | Leaf Storm 55 → 44 |
| Taillow | none | Quick Guard 25, Brave Bird 41, Reversal 45 | Focus Energy 4 → 5, Quick Attack 8 → 9, Double Team 19 → 17, Endeavor 26 → 37, Aerial Ace 34 → 21, Agility 43 → 29, Air Slash 53 → 33 |
| Swellow | none | Brave Bird 1/51, Quick Guard 27, Reversal 57 | Focus Energy 1/4 → 1/5, Quick Attack 1/8 → 1/9, Double Team 19 → 17, Endeavor 28 → 45, Aerial Ace 38 → 21, Agility 49 → 33, Air Slash 61 → 1/39 |
| Wingull | none | none | Supersonic 6 → 5, Wing Attack 9 → 8, Mist 14 → 12, Water Pulse 17 → 15, Quick Attack 22 → 19, Roost 26 → 33, Pursuit 30 → 26, Air Cutter 33 → 22, Agility 38 → 36, Aerial Ace 42 → 29, Air Slash 46 → 40, Hurricane 49 → 43 |
| Pelipper | Knock Off 46 | Fling 28 | Wing Attack 1/9 → 1/8, Supersonic 6 → 5, Mist 14 → 12, Water Pulse 17 → 15, Payback 22 → 19, Protect 25 → 1, Roost 28 → 39, Brine 34 → 22, Spit Up 39 → 33, Stockpile 39 → 33, Swallow 39 → 33, Tailwind 52 → 1/44, Hydro Pump 58 → 1/50, Hurricane 63 → 1/55 |
| Ralts | Fairy Wind 12 | Teleport 9, Disarming Voice 11, Draining Kiss 22 | Confusion 6 → 4, Double Team 10 → 6, Lucky Chant 17 → 14, Magical Leaf 21 → 17, Heal Pulse 23 → 19, Calm Mind 28 → 24, Psychic 32 → 27, Imprison 34 → 29, Future Sight 39 → 32, Charm 43 → 34, Hypnosis 45 → 37, Dream Eater 50 → 39, Stored Power 54 → 42 |
| Kirlia | Psywave 1/12, Psybeam 27 | Teleport 1/9, Disarming Voice 11, Magical Leaf 17 | Confusion 1/6 → 1/4, Double Team 1/10 → 1/6, Lucky Chant 17 → 14, Draining Kiss 22 → 23, Heal Pulse 24 → 19, Calm Mind 31 → 26, Psychic 36 → 30, Imprison 39 → 33, Future Sight 45 → 37, Charm 50 → 40, Hypnosis 53 → 44, Dream Eater 59 → 47, Stored Power 64 → 51 |
| Gardevoir | Psywave 1/12, Misty Explosion 37, Psychic Terrain 48, Psyshock 55 | Teleport 1/9, Disarming Voice 11, Imprison 35 | Confusion 1/6 → 1/4, Double Team 1/10 → 1/6, Wish 17 → 14, Magical Leaf 22 → 17, Heal Pulse 25 → 19, Draining Kiss 28 → 23, Misty Terrain 31 → 1, Calm Mind 33 → 26, Psychic 40 → 31, Moonblast 45 → 1/62, Future Sight 53 → 40, Captivate 60 → 44, Hypnosis 65 → 49, Dream Eater 73 → 53, Stored Power 80 → 1/58 |
| Gardevoir (mega) | Psywave 1/12, Misty Explosion 37, Psychic Terrain 48, Psyshock 55 | Teleport 1/9, Disarming Voice 11, Imprison 35 | Confusion 1/6 → 1/4, Double Team 1/10 → 1/6, Wish 17 → 14, Magical Leaf 22 → 17, Heal Pulse 25 → 19, Draining Kiss 28 → 23, Misty Terrain 31 → 1, Calm Mind 33 → 26, Psychic 40 → 31, Moonblast 45 → 1/62, Future Sight 53 → 40, Captivate 60 → 44, Hypnosis 65 → 49, Dream Eater 73 → 53, Stored Power 80 → 1/58 |
| Surskit | none | Aqua Jet 30 | Quick Attack 7 → 6, Sweet Scent 13 → 9, Water Sport 19 → 14, Bubble Beam 25 → 17, Agility 31 → 22, Sticky Web 34 → 38, Haze 37 → 25, Mist 37 → 25, Baton Pass 43 → 35 |
| Masquerain | Struggle Bug 10, Water Gun 15, Chilling Water 30, Sticky Web 36, Hydro Pump 50 | Air Cutter 22 | Quick Attack 1/7 → 1/6, Sweet Scent 1/13 → 1/9, Water Sport 1/19 → 1/14, Gust 22 → 17, Scary Face 26 → 22, Stun Spore 33 → 26, Bug Buzz 40 → 1/42, Air Slash 47 → 38, Quiver Dance 54 → 1/52, Silver Wind 61 → 32, Whirlwind 68 → 1/48 |
| Shroomish | none | Toxic 33 | Tackle 5 → 1, Stun Spore 9 → 5, Leech Seed 13 → 8, Mega Drain 17 → 12, Headbutt 21 → 15, Poison Powder 25 → 19, Worry Seed 29 → 22, Growth 33 → 29, Giga Drain 37 → 26, Seed Bomb 41 → 36, Spore 45 → 40 |
| Breloom | Spore 1, Bullet Seed 35 | Feint 19 | Leech Seed 1/13 → 1/8, Stun Spore 1/9 → 1/5, Tackle 1/5 → 1, Mega Drain 17 → 12, Headbutt 21 → 15, Mach Punch 23 → 1, Counter 25 → 22, Force Palm 29 → 28, Sky Uppercut 33 → 39, Mind Reader 37 → 33, Seed Bomb 41 → 44, Dynamic Punch 45 → 50 |
| Slakoth | none | Play Rough 38 | Encore 7 → 6, Covet 10/31 → 22, Slack Off 13 → 9, Feint Attack 19 → 14, Amnesia 25 → 17, Chip Away 37 → 25, Counter 43 → 30, Flail 49 → 33 |
| Vigoroth | none | none | Encore 1/7 → 1/6, Uproar 1/13 → 1/9, Fury Swipes 19 → 14, Endure 25 → 17, Slash 31 → 23, Counter 37 → 33, Chip Away 43 → 27, Focus Punch 49 → 37, Reversal 55 → 1/43 |
| Slaking | Knock Off 55 | Fling 1/47 | Encore 1/7 → 1/6, Slack Off 1/13 → 1/9, Feint Attack 19 → 14, Amnesia 25 → 17, Covet 31 → 23, Swagger 36 → 1, Chip Away 37 → 27, Counter 43 → 33, Flail 49 → 39, Punishment 61 → 1/53, Hammer Arm 67 → 1/61 |
| Nincada | Leech Life 25, Bulldoze 45 | Bide 29, False Swipe 33, Dig 37 | Fury Swipes 14 → 13, Mind Reader 19 → 25, Mud-Slap 31 → 17, Metal Claw 38 → 21 |
| Ninjask | Leech Life 1/5, Dual Wingbeat 31, Acrobatics 38, Skitter Smack 42, Barb Barrage 57 | Absorb 1/5, Agility 17, Slash 23 | Fury Swipes 14 → 13, Mind Reader 19 → 29, Double Team 20 → 1, Fury Cutter 20 → 1, Screech 20 → 1, Swords Dance 25 → 41, Baton Pass 45 → 35, X-Scissor 52 → 47 |
| Shedinja | Leech Life 5 | Absorb 1/5, Phantom Force 45 | Sand Attack 9 → 1/9, Fury Swipes 14 → 13, Mind Reader 19 → 25, Spite 25 → 17, Confuse Ray 31 → 29, Shadow Sneak 38 → 21, Grudge 45 → 37, Heal Block 52 → 41, Shadow Ball 59 → 33 |
| Whismur | none | Echoed Voice 4 | Astonish 5 → 8, Uproar 11 → 25, Howl 15 → 11, Supersonic 21 → 18, Stomp 25 → 22, Screech 31 → 15, Roar 35 → 29, Synchronoise 41 → 43, Rest 45 → 32, Sleep Talk 45 → 36, Hyper Voice 51 → 39 |
| Loudred | none | Echoed Voice 1/4 | Astonish 1/11 → 1/9, Howl 1/15 → 1/11, Uproar 1/5 → 27, Bite 20 → 1, Supersonic 23 → 18, Stomp 29 → 23, Screech 37 → 15, Roar 43 → 32, Synchronoise 51 → 50, Rest 57 → 36, Sleep Talk 57 → 41, Hyper Voice 65 → 45 |
| Exploud | Endeavor 63 | Echoed Voice 1/4, Roar 32, Sleep Talk 42 | Astonish 1/11 → 1/9, Howl 1/15 → 1/11, Uproar 1/5 → 27, Bite 20 → 1, Supersonic 23 → 18, Stomp 29 → 23, Screech 37 → 15, Crunch 40 → 1, Hyper Voice 45 → 47, Rest 55 → 36, Synchronoise 55 → 53, Hyper Beam 71 → 64, Boomburst 79 → 1/58 |
| Makuhita | none | none | Vital Throw 10 → 22, Fake Out 13 → 10, Smelling Salts 22 → 28, Force Palm 28 → 13 |
| Hariyama | Thunder Punch 30, Wild Charge 45, Headlong Rush 55 | none | Vital Throw 10 → 22, Fake Out 13 → 10, Smelling Salts 22 → 30, Belly Drum 27 → 26, Force Palm 32 → 13, Seismic Toss 37 → 34, Wake-Up Slap 42 → 38, Endure 47 → 42, Close Combat 52 → 46, Reversal 57 → 50, Heavy Slam 62 → 54 |
| Azurill | none | none | Bubble 1 → 7, Water Gun 7 → 1 |
| Nosepass | none | none | Block 8 → 7, Rock Throw 11 → 10, Thunder Wave 15 → 13, Rock Blast 18 → 28, Rest 22 → 16, Spark 25 → 19, Rock Slide 29 → 22, Power Gem 32 → 25, Sandstorm 36 → 34, Discharge 39 → 31, Earth Power 43 → 37, Stone Edge 46 → 40, Lock-On 50 → 43, Zap Cannon 50 → 43 |
| Skitty | Disable 18 | Disarming Voice 13, Copycat 19, Play Rough 46 | Attract 8 → 10, Sing 11 → 7, Double Slap 15 → 16, Assist 22 → 31, Feint Attack 29 → 22, Wake-Up Slap 32 → 28, Covet 36 → 34, Heal Bell 39 → 37, Double-Edge 42 → 40, Captivate 46 → 43 |
| Sableye | Recover 41, Poltergeist 55, Kowtow Cleave 62, Make It Rain 65 | Quash 44 | Night Shade 8 → 6, Astonish 11 → 9, Fury Swipes 15 → 11, Fake Out 18 → 21, Detect 22 → 14, Shadow Sneak 25 → 16, Knock Off 29 → 26, Feint Attack 32 → 19, Punishment 36 → 24, Shadow Claw 39 → 29, Power Gem 43 → 36, Confuse Ray 46 → 31, Foul Play 50 → 41, Zen Headbutt 53 → 34, Shadow Ball 57 → 39, Mean Look 60 → 46 |
| Sableye (mega) | Recover 41, Poltergeist 55, Kowtow Cleave 62, Make It Rain 65 | Quash 44 | Night Shade 8 → 6, Astonish 11 → 9, Fury Swipes 15 → 11, Fake Out 18 → 21, Detect 22 → 14, Shadow Sneak 25 → 16, Knock Off 29 → 26, Feint Attack 32 → 19, Punishment 36 → 24, Shadow Claw 39 → 29, Power Gem 43 → 36, Confuse Ray 46 → 31, Foul Play 50 → 41, Zen Headbutt 53 → 34, Shadow Ball 57 → 39, Mean Look 60 → 46 |
| Mawile | Metal Claw 21, Spirit Break 43, Jaw Lock 60 | Growl 1, Taunt 1, Sweet Scent 13, Vise Grip 17, Baton Pass 25 | Fake Tears 6 → 5, Bite 11 → 9, Fairy Wind 16 → 1, Feint Attack 26 → 21, Play Rough 31 → 1/49, Iron Head 34/56 → 1/45, Crunch 36 → 29, Iron Defense 41 → 33, Sucker Punch 46 → 37, Spit Up 51 → 41, Stockpile 51 → 41, Swallow 51 → 41 |
| Aron | none | Rock Tomb 13, Rock Slide 25 | Headbutt 8 → 7, Metal Claw 11 → 10, Iron Defense 15 → 37, Roar 18 → 19, Take Down 22 → 28, Iron Head 25 → 22, Protect 29 → 16, Metal Sound 32 → 31, Iron Tail 36 → 34, Autotomize 39 → 43, Heavy Slam 43 → 46, Double-Edge 46 → 40, Metal Burst 50 → 49 |
| Lairon | Body Press 42 | Rock Tomb 13, Rock Slide 25 | Headbutt 1/8 → 1/7, Metal Claw 11 → 10, Iron Defense 15 → 39, Roar 18 → 19, Take Down 22 → 28, Iron Head 25 → 22, Protect 29 → 16, Metal Sound 34 → 31, Iron Tail 40 → 35, Autotomize 45 → 47, Double-Edge 56 → 43, Metal Burst 62 → 55 |
| Aggron | Raging Bull 38, Body Press 42 | Rock Tomb 13 | Headbutt 1/8 → 1/7, Metal Claw 11 → 10, Iron Defense 15 → 39, Roar 18 → 19, Take Down 22 → 28, Iron Head 25 → 22, Protect 29 → 16, Metal Sound 34 → 31, Iron Tail 40 → 35, Autotomize 48 → 51, Rock Slide 54 → 25, Double-Edge 65 → 45, Metal Burst 74 → 63 |
| Aggron (mega) | Raging Bull 38, Body Press 42 | Rock Tomb 13 | Headbutt 1/8 → 1/7, Metal Claw 11 → 10, Iron Defense 15 → 39, Roar 18 → 19, Take Down 22 → 28, Iron Head 25 → 22, Protect 29 → 16, Metal Sound 34 → 31, Iron Tail 40 → 35, Autotomize 48 → 51, Rock Slide 54 → 25, Double-Edge 65 → 45, Metal Burst 74 → 63 |
| Meditite | Tackle 1 | Bide 1, Endure 12, Counter 44 | Confusion 8 → 7, Detect 11 → 9, Hidden Power 15 → 20, Mind Reader 18 → 25, Feint 22 → 15, Calm Mind 25 → 23, Force Palm 29 → 17, High Jump Kick 32 → 28, Psych Up 36 → 31, Acupressure 39 → 33, Power Trick 43 → 36, Reversal 46 → 39, Recover 50 → 41 |
| Medicham | Tackle 1, Psycho Cut 42 | Bide 1, Endure 12, Psych Up 31, Power Trick 36, Counter 53 | Confusion 1/8 → 1/7, Detect 1/11 → 1/9, Hidden Power 15 → 20, Mind Reader 18 → 25, Feint 22 → 15, Calm Mind 25 → 23, Force Palm 29 → 17, High Jump Kick 32 → 28, Acupressure 36 → 33, Zen Headbutt 49 → 1, Reversal 55 → 42, Recover 62 → 47 |
| Medicham (mega) | Tackle 1, Psycho Cut 42 | Bide 1, Endure 12, Psych Up 31, Power Trick 36, Counter 53 | Confusion 1/8 → 1/7, Detect 1/11 → 1/9, Hidden Power 15 → 20, Mind Reader 18 → 25, Feint 22 → 15, Calm Mind 25 → 23, Force Palm 29 → 17, High Jump Kick 32 → 28, Acupressure 36 → 33, Zen Headbutt 49 → 1, Reversal 55 → 42, Recover 62 → 47 |
| Electrike | Thunder Shock 7, Shock Wave 20, Volt Switch 33 | Spark 13, Thunder Fang 19 | Thunder Wave 4 → 1, Leer 9 → 4, Howl 12 → 7, Quick Attack 17 → 10, Odor Sleuth 25 → 16, Bite 28 → 24, Roar 36 → 34, Discharge 41 → 29, Wild Charge 49 → 39, Thunder 52 → 49 |
| Manectric | Thunder Shock 7, Shock Wave 20, Volt Switch 33, Eerie Impulse 35, Rising Voltage 42, Thunderbolt 49, Thunderclap 61 | Spark 13, Thunder Fang 19, Roar 36, Wild Charge 42 | Howl 1/12 → 1/7, Leer 1/9 → 1/4, Thunder Wave 1/4 → 1, Quick Attack 17 → 10, Odor Sleuth 25 → 16, Electric Terrain 28 → 1/60, Bite 30 → 24, Discharge 37 → 30, Charge 54 → 48, Thunder 66 → 54 |
| Manectric (mega) | Thunder Shock 7, Shock Wave 20, Volt Switch 33, Eerie Impulse 35, Rising Voltage 42, Thunderbolt 49, Thunderclap 61 | Spark 13, Thunder Fang 19, Roar 36, Wild Charge 42 | Howl 1/12 → 1/7, Leer 1/9 → 1/4, Thunder Wave 1/4 → 1, Quick Attack 17 → 10, Odor Sleuth 25 → 16, Electric Terrain 28 → 1/60, Bite 30 → 24, Discharge 37 → 30, Charge 54 → 48, Thunder 66 → 54 |
| Plusle | Fake Tears 21/35, Disable 24, Thunderclap 40, Overdrive 51 | Nuzzle 1, Play Nice 1, Bestow 13, Copycat 22, Charm 25, Discharge 31, Last Resort 40 | Thunder Wave 3 → 1, Quick Attack 7 → 1, Helping Hand 10 → 4, Spark 15 → 7, Encore 17 → 10, Electro Ball 29 → 19, Swift 31 → 16, Charge 38 → 28, Thunder 42 → 43, Baton Pass 44 → 34, Agility 48 → 37, Nasty Plot 56 → 46, Entrainment 63 → 49 |
| Minun | Charm 21, Disable 24, Thunderclap 40, Overdrive 51 | Nuzzle 1, Play Nice 1, Switcheroo 13, Copycat 22, Discharge 31, Trump Card 40 | Thunder Wave 3 → 1, Quick Attack 7 → 1, Helping Hand 10 → 4, Spark 15 → 7, Encore 17 → 10, Electro Ball 29 → 19, Swift 31 → 16, Fake Tears 35 → 25, Charge 38 → 28, Thunder 42 → 43, Baton Pass 44 → 34, Agility 48 → 37, Nasty Plot 56 → 46, Entrainment 63 → 49 |
| Volbeat | Morning Sun 15, Thunder Shock 17, Shock Wave 21, Discharge 27, Thunderbolt 45 | Quick Attack 12, Moonlight 19, Helping Hand 36, Play Rough 43, Double-Edge 47, Infestation 50 | Confuse Ray 9 → 8, Struggle Bug 13 → 15, Signal Beam 25 → 26, Tail Glow 33 → 22, Zen Headbutt 37 → 33, Bug Buzz 41 → 40 |
| Illumise | Fairy Wind 17, Draining Kiss 25, Dazzling Gleam 29, Tail Glow 33, Moonblast 45 | Play Nice 1, Quick Attack 12, Encore 26, Flatter 29, Helping Hand 36, Play Rough 43, Covet 47, Infestation 50 | Moonlight 13 → 19, Wish 21 → 22, Zen Headbutt 37 → 33, Bug Buzz 41 → 40 |
| Roselia | Sludge 22, Sleep Powder 31 | Leech Seed 16, Grass Whistle 22, Giga Drain 25, Sweet Scent 31, Petal Blizzard 37 | Mega Drain 13/25 → 13, Magical Leaf 16 → 19, Synthesis 19/46 → 46, Petal Dance 37 → 50 |
| Gulpin | none | Belch 41 | Yawn 6 → 5, Poison Gas 9 → 8, Sludge 14 → 10, Amnesia 17 → 12, Encore 23 → 20, Toxic 28 → 25, Acid Spray 34 → 17, Spit Up 39 → 28, Stockpile 39 → 28, Swallow 39 → 28, Sludge Bomb 44 → 33, Gastro Acid 49 → 36, Wring Out 54 → 44, Gunk Shot 59 → 49 |
| Swalot | none | Belch 49 | Poison Gas 1/9 → 1/8, Sludge 1/14 → 1/10, Yawn 1/6 → 1/5, Amnesia 17 → 12, Encore 23 → 20, Body Slam 26 → 1, Toxic 30 → 25, Acid Spray 38 → 17, Venom Drench 40 → 1, Spit Up 45 → 30, Stockpile 45 → 30, Swallow 45 → 30, Sludge Bomb 52 → 37, Gastro Acid 59 → 42, Wring Out 66 → 1/54, Gunk Shot 73 → 1/61 |
| Carvanha | none | Poison Fang 32 | Rage 6 → 4, Scary Face 11 → 29, Ice Fang 16 → 25, Swagger 21 → 22, Assurance 26 → 15, Crunch 28 → 36, Aqua Jet 31 → 11, Agility 36 → 39, Take Down 38 → 43 |
| Sharpedo | Aqua Tail 40, Scale Shot 42, Liquidation 46, Wave Crash 50 | Poison Fang 34, Skull Bash 51, Taunt 56 | Rage 1/6 → 1/4, Scary Face 11 → 29, Ice Fang 16 → 25, Swagger 21 → 22, Assurance 26 → 15, Crunch 28 → 40, Slash 30 → 1, Aqua Jet 34 → 11, Night Slash 56 → 1/62 |
| Sharpedo (mega) | Aqua Tail 40, Scale Shot 42, Liquidation 46, Wave Crash 50 | Poison Fang 34, Skull Bash 51, Taunt 56 | Rage 1/6 → 1/4, Scary Face 11 → 29, Ice Fang 16 → 25, Swagger 21 → 22, Assurance 26 → 15, Crunch 28 → 40, Slash 30 → 1, Aqua Jet 34 → 11, Night Slash 56 → 1/62 |
| Wailmer | Aerial Ace 17, Aqua Tail 40, Body Slam 42, Acrobatics 44, Scald 47, Air Slash 50, Fire Blast 60 | Astonish 16, Dive 41, Bounce 45, Heavy Slam 53 | Rollout 11 → 10, Whirlpool 14 → 13, Water Pulse 21 → 19, Mist 24 → 22, Rest 27 → 29, Brine 31 → 25, Water Spout 34 → 33, Hydro Pump 55 → 49 |
| Wailord | Aerial Ace 17, Acrobatics 38, Aqua Tail 40, Body Slam 42, `TROMBAMARINA` 45, Air Slash 47, Scald 50, Aeroblast 60 | Soak 1, Astonish 16, Dive 44, Bounce 51 | Growl 4 → 1/4, Water Gun 7 → 1/7, Rollout 11 → 1/10, Whirlpool 14 → 13, Water Pulse 21 → 19, Mist 24 → 22, Rest 27 → 29, Brine 31 → 25, Water Spout 34 → 33, Noble Roar 52 → 1, Hydro Pump 55 → 58, Heavy Slam 65 → 1/65 |
| Numel | none | none | Magnitude 8 → 12, Focus Energy 12 → 8 |
| Camerupt | none | none | Ember 1/5 → 1/8, Magnitude 1/8 → 12, Focus Energy 12 → 1/8, Lava Plume 22/48 → 22, Earth Power 26/58 → 26, Rock Slide 33/60 → 1, Eruption 52 → 1/52, Fissure 65 → 1/59 |
| Camerupt (mega) | none | none | Magnitude 1/8 → 12, Focus Energy 12 → 1/8, Lava Plume 22/48 → 22, Earth Power 26/58 → 26, Rock Slide 33/60 → 1, Eruption 52 → 1/52, Fissure 65 → 1/59 |
| Torkoal | Strange Steam 42, Steam Eruption 52 | Flame Wheel 18, Flail 42 | Curse 12 → 22, Fire Spin 17 → 13, Smokescreen 20 → 15, Rapid Spin 23 → 10, Flamethrower 28 → 34, Body Slam 33 → 27, Protect 36 → 30, Lava Plume 39 → 25, Iron Defense 44 → 38, Amnesia 49 → 40, Heat Wave 55 → 45, Inferno 60 → 50, Shell Smash 65 → 47 |
| Spoink | Hypnosis 24 | none | Snore 29 → 33, Power Gem 33 → 29 |
| Grumpig | Hypnosis 24, Lumina Crash 42, Psycho Boost 60 | Belch 1, Teeter Dance 1, Psyshock 42, Bounce 60 | Rest 29 → 35, Snore 29 → 35, Power Gem 35 → 29 |
| Spinda | Disable 10, Boomburst 50 | Copycat 5, Flail 50 | Uproar 5 → 37, Feint Attack 14 → 10, Psybeam 19 → 14, Hypnosis 23 → 19, Dizzy Punch 28 → 23, Sucker Punch 32 → 28, Teeter Dance 37 → 32 |
| Trapinch | Magnitude 17 | Bide 1, Dig 19 | Sand Attack 4 → 1, Feint Attack 7 → 1, Sand Tomb 10 → 12, Mud-Slap 13 → 5, Bulldoze 21 → 8, Rock Slide 25 → 15, Crunch 34 → 22, Earth Power 39 → 26, Sandstorm 44 → 36, Hyper Beam 49 → 43, Earthquake 55 → 33, Feint 61 → 29, Superpower 67 → 40, Fissure 73 → 47 |
| Vibrava | Bug Bite 1/10, Tackle 17, Silver Wind 21, Signal Beam 39 | Bide 1, Bulldoze 8, Sand Tomb 12, Earth Power 26, Earthquake 33, Sandstorm 36, Uproar 40, Boomburst 47 | Feint Attack 1/7 → 1, Sand Attack 1/4 → 1, Mud-Slap 13 → 5, Rock Slide 25 → 15, Supersonic 29 → 19, Screech 34 → 22, Dragon Breath 35 → 1, Bug Buzz 44 → 29, Hyper Beam 49 → 43 |
| Flygon | Bug Bite 10, Tackle 17, Silver Wind 21, Signal Beam 44, Scale Shot 45, Bug Buzz 49, Hyper Voice 60, Leech Life 65 | Bide 1, Bulldoze 8, Dragon Tail 29, Earthquake 33, Sandstorm 36, Uproar 40 | Sand Tomb 1 → 12, Dragon Dance 4 → 1, Feint Attack 7 → 1, Mud-Slap 13 → 5, Rock Slide 25 → 15, Supersonic 29 → 19, Screech 34 → 22, Dragon Breath 35 → 1, Earth Power 39 → 26, Dragon Rush 55 → 47, Hyper Beam 70 → 43 |
| Cacnea | none | Energy Ball 42 | Absorb 5 → 4, Growth 9 → 7, Leech Seed 13 → 10, Sand Attack 17 → 13, Pin Missile 21 → 38, Ingrain 25 → 22, Feint Attack 29 → 19, Spikes 33 → 30, Sucker Punch 37 → 34, Payback 41 → 26, Needle Arm 45 → 16, Cotton Spore 49 → 46, Sandstorm 53 → 50, Destiny Bond 57 → 54 |
| Cacturne | Trop Kick 32, False Surrender 38, Comeuppance 44, Power Trip 49, Barb Barrage 55, Wicked Blow 62 | Energy Ball 44 | Absorb 1/5 → 1/4, Growth 1/9 → 1/7, Leech Seed 13 → 10, Sand Attack 17 → 13, Pin Missile 21 → 38, Ingrain 25 → 22, Feint Attack 29 → 19, Spiky Shield 30 → 1, Spikes 35 → 30, Sucker Punch 41 → 35, Payback 47 → 26, Needle Arm 53 → 16, Cotton Spore 59 → 49, Sandstorm 65 → 54, Destiny Bond 71 → 1/59 |
| Swablu | Pluck 10, Fairy Wind 13, Air Cutter 18, Bullet Seed 21, Air Slash 29 | Fury Attack 7, Safeguard 9, Disarming Voice 11, Round 17, Natural Gift 20, Refresh 26, Moonblast 46 | Astonish 4 → 3, Sing 8 → 5, Mist 15 → 14, Take Down 25 → 23, Mirror Move 34 → 30, Cotton Guard 39 → 34, Dragon Pulse 42 → 38, Perish Song 48 → 42 |
| Altaria | Bullet Seed 21, Air Slash 29, Hurricane 52, Hyper Voice 57 | Dragon Breath 1, Disarming Voice 11, Natural Gift 20, Refresh 26, Perish Song 46 | Astonish 1/4 → 1/3, Sing 1/8 → 1/5, Fury Attack 10 → 7, Safeguard 13 → 9, Mist 15 → 14, Round 18 → 17, Take Down 25 → 23, Dragon Dance 34 → 30, Moonblast 35 → 52, Cotton Guard 42 → 34, Dragon Pulse 48 → 40, Sky Attack 64 → 1/59 |
| Altaria (mega) | Bullet Seed 21, Air Slash 29, Hurricane 52, Hyper Voice 57 | Dragon Breath 1, Disarming Voice 11, Natural Gift 20, Refresh 26, Perish Song 46 | Astonish 1/4 → 1/3, Sing 1/8 → 1/5, Fury Attack 10 → 7, Safeguard 13 → 9, Mist 15 → 14, Round 18 → 17, Take Down 25 → 23, Dragon Dance 34 → 30, Moonblast 35 → 52, Cotton Guard 42 → 34, Dragon Pulse 48 → 40, Sky Attack 64 → 1/59 |
| Zangoose | Power Trip 50 | Hone Claws 15 | Slash 15 → 19, Embargo 19 → 33, Crush Claw 22 → 26, Revenge 26 → 22, Detect 33 → 36, X-Scissor 36 → 40, Taunt 40 → 43, Swords Dance 43 → 47, Close Combat 47 → 50 |
| Seviper | Dragon Dance 53 | Feint 11, Swords Dance 36, Belch 41, Wring Out 46 | Lick 1 → 6, Bite 5 → 4, Swagger 9 → 1, Poison Tail 12 → 9, Screech 16 → 14, Venoshock 20 → 16, Glare 23 → 19, Poison Fang 27 → 21, Night Slash 31 → 26, Gastro Acid 34 → 29, Venom Drench 36 → 24, Haze 38 → 34, Poison Jab 42 → 31, Crunch 45 → 39, Coil 49 → 44 |
| Lunatone | Psychic Terrain 35, Meteor Beam 55 | Moonblast 1, Power Gem 1, Psyshock 1 | Rock Throw 5 → 1, Hypnosis 9 → 5, Rock Polish 13 → 9, Psywave 17 → 13, Embargo 21 → 17, Rock Slide 25 → 21, Cosmic Power 29 → 25, Psychic 33 → 29, Heal Block 37 → 33, Stone Edge 41 → 37, Future Sight 45 → 41, Explosion 49 → 45, Magic Room 53 → 49 |
| Solrock | Psychic Terrain 35, Meteor Beam 55 | Flare Blitz 1 | Rock Throw 5 → 1, Fire Spin 9 → 5, Rock Polish 13 → 9, Psywave 17 → 13, Embargo 21 → 17, Rock Slide 25 → 21, Cosmic Power 29 → 25, Psychic 33 → 29, Heal Block 37 → 33, Stone Edge 41 → 37, Solar Beam 45 → 41, Explosion 49 → 45, Wonder Room 53 → 49 |
| Barboach | none | Muddy Water 35 | Water Gun 10 → 9, Mud Bomb 14 → 13, Amnesia 18 → 15, Water Pulse 22 → 17, Magnitude 26 → 20, Rest 31 → 25, Snore 31 → 25, Aqua Tail 35 → 28, Earthquake 39 → 32, Future Sight 43 → 39, Fissure 47 → 44 |
| Whiscash | Dragon Dance 36 | Belch 1, Thrash 1, Muddy Water 39 | Water Gun 10 → 1/9, Mud Bomb 14 → 13, Amnesia 18 → 15, Water Pulse 22 → 17, Magnitude 26 → 20, Rest 33 → 25, Snore 33 → 25, Aqua Tail 39 → 28, Earthquake 45 → 34, Future Sight 51 → 45, Fissure 57 → 52 |
| Corphish | none | Double Hit 20, Taunt 34 | Harden 7 → 5, Vise Grip 10 → 7, Leer 13 → 10, Bubble Beam 20 → 14, Protect 23 → 17, Knock Off 26 → 23, Razor Shell 32 → 31, Night Slash 35 → 26, Crabhammer 38 → 43, Swords Dance 44 → 37, Crunch 47 → 39, Guillotine 53 → 48 |
| Crawdaunt | False Surrender 37, Aqua Cutter 42 | Double Hit 20, Taunt 36 | Harden 1/7 → 1/5, Leer 1/13 → 1/10, Vise Grip 1/10 → 1/7, Bubble Beam 20 → 14, Protect 23 → 17, Knock Off 26 → 23, Swift 30 → 1, Razor Shell 34 → 32, Night Slash 39 → 26, Crabhammer 44 → 48, Swords Dance 52 → 40, Crunch 57 → 43, Guillotine 65 → 54 |
| Baltoy | none | Imprison 43 | Rock Tomb 10 → 13, Psybeam 13 → 16, Power Trick 17 → 25, Ancient Power 21 → 19, Self-Destruct 25 → 28, Extrasensory 28 → 31, Cosmic Power 31 → 22, Sandstorm 41 → 40, Heal Block 45 → 10, Explosion 49 → 46 |
| Claydol | Psywave 1, Scorching Sands 36, Twin Beam 38, Shore Up 42, Psychic Terrain 45, Psyshock 54 | Hyper Beam 1, Teleport 1, Heal Block 10, Imprison 52 | Rock Tomb 10 → 13, Psybeam 13 → 16, Power Trick 17 → 25, Ancient Power 21 → 19, Self-Destruct 25 → 28, Extrasensory 28 → 31, Cosmic Power 31 → 22, Sandstorm 47 → 46, Explosion 61 → 58 |
| Lileep | none | Brine 21, Giga Drain 26 | Acid 8 → 5, Ingrain 15 → 9, Confuse Ray 22 → 13, Amnesia 29 → 36, Gastro Acid 36 → 31, Ancient Power 43 → 17, Energy Ball 50 → 41, Spit Up 57 → 46, Stockpile 57 → 46, Swallow 57 → 46, Wring Out 64 → 52 |
| Cradily | Meteor Beam 60 | Brine 21, Giga Drain 26 | Acid 1/8 → 1/5, Ingrain 1/15 → 1/9, Confuse Ray 22 → 13, Amnesia 29 → 36, Ancient Power 36 → 17, Gastro Acid 46 → 31, Energy Ball 56 → 44, Spit Up 66 → 52, Stockpile 66 → 52, Swallow 66 → 52, Wring Out 76 → 1/61 |
| Anorith | Leech Life 43 | Smack Down 13, Bug Bite 25, Brine 29, Slash 34 | Mud Sport 7 → 4, Water Gun 13 → 7, Metal Claw 19 → 17, Protect 25 → 49, Ancient Power 31 → 21, Fury Cutter 37 → 10, Rock Blast 49 → 55, Crush Claw 55 → 39, X-Scissor 61 → 44 |
| Armaldo | Aqua Cutter 40, Leech Life 46 | Smack Down 13, Bug Bite 25, Brine 29, Slash 34 | Mud Sport 1/7 → 1/4, Water Gun 1/13 → 1/7, Metal Claw 19 → 17, Protect 25 → 53, Ancient Power 31 → 21, Fury Cutter 37 → 10, Rock Blast 55 → 61, Crush Claw 67 → 39, X-Scissor 73 → 46 |
| Feebas | Bubble 5, Aqua Ring 9, Water Pulse 13, Supersonic 23 | Splash 1 | Tackle 1 → 15, Flail 18 → 30 |
| Milotic | none | Disarming Voice 11, Dragon Tail 24, Coil 41 | Water Sport 5 → 1/4, Refresh 9 → 1/7, Water Pulse 13 → 1, Twister 17 → 14, Recover 21 → 27, Captivate 25 → 21, Aqua Tail 29 → 31, Rain Dance 33 → 47, Hydro Pump 37 → 44, Attract 41 → 34, Safeguard 45 → 37, Aqua Ring 49 → 17 |
| Castform | none | Hurricane 45 | Weather Ball 30 → 25, Blizzard 40 → 35, Fire Blast 40 → 35, Hydro Pump 40 → 35 |
| Castform (sunny) | none | Hurricane 45 | Weather Ball 30 → 25, Blizzard 40 → 35, Fire Blast 40 → 35, Hydro Pump 40 → 35 |
| Castform (rainy) | none | Hurricane 45 | Weather Ball 30 → 25, Blizzard 40 → 35, Fire Blast 40 → 35, Hydro Pump 40 → 35 |
| Castform (snowy) | none | Hurricane 45 | Weather Ball 30 → 25, Blizzard 40 → 35, Fire Blast 40 → 35, Hydro Pump 40 → 35 |
| Kecleon | Swords Dance 58 | Camouflage 30, Synchronoise 50 | Feint Attack 7 → 16, Fury Swipes 10 → 13, Feint 14 → 10, Shadow Sneak 22 → 7, Slash 27 → 25, Screech 32 → 38, Substitute 37 → 42, Sucker Punch 43 → 46, Shadow Claw 49 → 33, Ancient Power 55 → 21 |
| Shuppet | none | Phantom Force 54 | Will-O-Wisp 13 → 16, Shadow Sneak 16 → 13, Curse 19 → 26, Feint Attack 22 → 19, Hex 26 → 22, Sucker Punch 34 → 38, Embargo 38 → 34 |
| Banette | Shadow Claw 34, Poltergeist 46 | Phantom Force 1/64, Embargo 34, Snatch 46 | Curse 1/19 → 26, Spite 10 → 1/10, Will-O-Wisp 13 → 16, Shadow Sneak 16 → 13, Feint Attack 22 → 19, Hex 26 → 22 |
| Duskull | Pound 1 | Night Shade 1, Astonish 9, Foresight 14, Shadow Ball 41 | Shadow Sneak 8/22 → 17, Confuse Ray 15 → 30, Pursuit 25 → 22, Curse 30 → 33, Will-O-Wisp 33 → 25, Mean Look 41 → 46, Payback 46 → 49, Future Sight 49 → 54 |
| Dusclops | Feint Attack 22 | Shadow Sneak 17, Pursuit 22, Confuse Ray 30, Shadow Ball 45 | Fire Punch 1/26 → 1, Foresight 9 → 14, Astonish 14 → 1/9, Shadow Punch 18/37 → 1, Curse 30 → 33, Will-O-Wisp 33 → 25, Hex 42 → 40, Mean Look 49 → 52, Payback 58 → 57, Future Sight 61 → 1/64 |
| Tropius | Grav Apple 34, Trop Kick 37, Dragon Hammer 57, Hyper Voice 67 | Natural Gift 30, Body Slam 41, Bestow 46 | Growth 7 → 1, Razor Leaf 11 → 1, Stomp 17 → 10, Sweet Scent 21 → 6, Whirlwind 27 → 21, Magical Leaf 31 → 16, Synthesis 41 → 50, Leaf Tornado 47 → 26, Air Slash 51 → 36, Solar Beam 61 → 56, Leaf Storm 71 → 1/61 |
| Chimecho | Echoed Voice 22, Hyper Voice 33, Make It Rain 60, Psychic 65, Boomburst 75 | Take Down 19, Double-Edge 42 | Growl 6 → 1/4, Astonish 9 → 1/7, Confusion 14 → 1/10, Uproar 17 → 32, Yawn 25 → 13, Psywave 30 → 16, Heal Bell 38 → 27, Safeguard 41 → 37, Extrasensory 46 → 22, Heal Pulse 49 → 47, Synchronoise 54 → 1/52, Healing Wish 57 → 1/57 |
| Absol | Bitter Blade 38 | none | Leer 4 → 1/4, Quick Attack 9 → 1/7, Pursuit 12 → 10, Taunt 17 → 13, Bite 20 → 16, Double Team 25 → 19, Slash 28 → 22, Swords Dance 33 → 25, Future Sight 36 → 1/53, Night Slash 41 → 29, Detect 44 → 33, Psycho Cut 49 → 37, Sucker Punch 52 → 45, Razor Wind 57 → 49, Me First 60 → 41, Perish Song 65 → 1/57 |
| Absol (mega) | Bitter Blade 38 | none | Leer 4 → 1/4, Quick Attack 9 → 1/7, Pursuit 12 → 10, Taunt 17 → 13, Bite 20 → 16, Double Team 25 → 19, Slash 28 → 22, Swords Dance 33 → 25, Future Sight 36 → 1/53, Night Slash 41 → 29, Detect 44 → 33, Psycho Cut 49 → 37, Sucker Punch 52 → 45, Razor Wind 57 → 49, Me First 60 → 41, Perish Song 65 → 1/57 |
| Snorunt | none | Frost Breath 37 | Double Team 4 → 5, Bite 10 → 19, Icy Wind 13 → 14, Headbutt 19 → 28, Protect 22 → 32, Ice Fang 28 → 23, Crunch 31 → 41, Ice Shard 37 → 10, Hail 40 → 50 |
| Glalie | Ice Beam 37, `ROMPEHIELOS` 45, Mountain Gale 54 | Ice Shard 1/10, Frost Breath 37 | Bite 1/10 → 19, Double Team 1/4 → 1/5, Icy Wind 13 → 14, Headbutt 19 → 28, Protect 22 → 32, Ice Fang 28 → 23, Crunch 31 → 41, Hail 40 → 54, Blizzard 51 → 48, Freeze-Dry 56 → 1, Sheer Cold 59 → 1/61 |
| Glalie (mega) | Ice Beam 37, `ROMPEHIELOS` 45, Mountain Gale 54 | Ice Shard 1/10, Frost Breath 37 | Bite 1/10 → 19, Double Team 1/4 → 1/5, Icy Wind 13 → 14, Headbutt 19 → 28, Protect 22 → 32, Ice Fang 28 → 23, Crunch 31 → 41, Hail 40 → 54, Blizzard 51 → 48, Freeze-Dry 56 → 1, Sheer Cold 59 → 1/61 |
| Spheal | none | Rollout 5, Brine 17 | Encore 7 → 9, Body Slam 19 → 26, Aurora Beam 25 → 21, Hail 31 → 36, Rest 37 → 31, Snore 37 → 31, Blizzard 43 → 41, Sheer Cold 49 → 46 |
| Sealeo | none | Defense Curl 1, Rollout 5, Brine 17 | Encore 1/7 → 9, Body Slam 19 → 26, Aurora Beam 25 → 21, Hail 31 → 38, Swagger 32 → 1, Rest 39 → 31, Snore 39 → 31, Blizzard 47 → 45, Sheer Cold 55 → 52 |
| Walrein | Slack Off 50 | Defense Curl 1, Rollout 7, Brine 19 | Encore 1/7 → 7, Body Slam 19 → 25, Aurora Beam 25 → 19, Hail 31 → 38, Swagger 32 → 1, Rest 39 → 31, Snore 39 → 31, Ice Fang 44 → 1, Blizzard 52 → 49, Sheer Cold 65 → 60 |
| Clamperl | none | none | Shell Smash 51 → 50 |
| Huntail | none | Feint Attack 11, Sucker Punch 23, Coil 45 | Bite 6 → 1, Screech 10 → 5, Water Pulse 15 → 14, Scary Face 19 → 9, Ice Fang 24 → 16, Brine 28 → 19, Baton Pass 33 → 29, Dive 37 → 26, Crunch 42 → 34, Aqua Tail 46 → 39, Hydro Pump 51 → 50 |
| Gorebyss | none | Water Sport 5, Draining Kiss 11, Coil 45 | Confusion 6 → 1, Agility 10 → 9, Water Pulse 15 → 14, Amnesia 19 → 16, Aqua Ring 24 → 19, Captivate 28 → 23, Baton Pass 33 → 29, Dive 37 → 26, Psychic 42 → 34, Aqua Tail 46 → 39, Hydro Pump 51 → 50 |
| Relicanth | Scale Shot 45, Aqua Tail 57 | Flail 1, Dive 26 | Water Gun 8 → 1/10, Yawn 22 → 35, Take Down 29 → 31, Mud Sport 36 → 1/6, Ancient Power 43 → 21, Rest 64 → 41, Hydro Pump 71 → 46, Head Smash 78 → 1/56 |
| Luvdisc | Tearful Look 20, Moonblast 44 | Heart Stamp 22, Soak 42 | Charm 4 → 1, Water Gun 7 → 4, Agility 9 → 7, Take Down 14 → 34, Lucky Chant 17 → 13, Water Pulse 22 → 17, Attract 27 → 20, Flail 31 → 26, Draining Kiss 34 → 9, Sweet Kiss 37 → 31, Hydro Pump 40 → 46, Aqua Ring 46 → 40, Captivate 51 → 37, Safeguard 55 → 49 |
| Bagon | none | Flamethrower 44 | Bite 5 → 10, Leer 10 → 7, Headbutt 16 → 17, Focus Energy 20 → 21, Ember 25 → 4, Dragon Breath 31 → 13, Zen Headbutt 35 → 34, Scary Face 40 → 39, Crunch 46 → 25, Dragon Claw 50 → 29, Double-Edge 55 → 49 |
| Shelgon | none | Flamethrower 49 | Bite 1/5 → 1/10, Headbutt 1/16 → 17, Leer 1/10 → 1/7, Focus Energy 20 → 21, Ember 25 → 1/4, Protect 30 → 1, Dragon Breath 32 → 13, Zen Headbutt 37 → 35, Scary Face 43 → 42, Crunch 50 → 25, Dragon Claw 55 → 29, Double-Edge 61 → 56 |
| Salamence | Dragon Dance 67 | Flamethrower 49 | Bite 1/5 → 1/10, Headbutt 1/16 → 17, Leer 1/10 → 1/7, Focus Energy 20 → 21, Ember 25 → 1/4, Protect 30 → 1, Dragon Breath 32 → 13, Zen Headbutt 37 → 35, Scary Face 43 → 42, Fly 50 → 1, Crunch 53 → 25, Dragon Claw 61 → 29, Double-Edge 70 → 63, Dragon Tail 80 → 1 |
| Salamence (mega) | Dragon Dance 67 | Flamethrower 49 | Bite 1/5 → 1/10, Headbutt 1/16 → 17, Leer 1/10 → 1/7, Focus Energy 20 → 21, Ember 25 → 1/4, Protect 30 → 1, Dragon Breath 32 → 13, Zen Headbutt 37 → 35, Scary Face 43 → 42, Fly 50 → 1, Crunch 53 → 25, Dragon Claw 61 → 29, Double-Edge 70 → 63, Dragon Tail 80 → 1 |
| Beldum | Confusion 5, Magnet Rise 9, Magnet Bomb 12, Psybeam 16 | none | none |
| Metang | none | none | Confusion 1/20 → 1, Metal Claw 1/20 → 1, Miracle Eye 26 → 29, Zen Headbutt 29 → 32, Bullet Punch 32 → 26, Agility 38 → 41, Psychic 41 → 38 |
| Metagross | none | none | Confusion 1/20 → 1, Metal Claw 1/20 → 1, Miracle Eye 26 → 29, Zen Headbutt 29 → 32, Bullet Punch 32 → 26, Agility 38 → 41, Psychic 41 → 38, Hammer Arm 45 → 1, Iron Defense 53 → 52, Hyper Beam 62 → 60 |
| Metagross (mega) | none | none | Confusion 1/20 → 1, Metal Claw 1/20 → 1, Miracle Eye 26 → 29, Zen Headbutt 29 → 32, Bullet Punch 32 → 26, Agility 38 → 41, Psychic 41 → 38, Hammer Arm 45 → 1, Iron Defense 53 → 52, Hyper Beam 62 → 60 |
| Regirock | none | Bulldoze 1/19, Explosion 1 | Rock Throw 9 → 1/7, Curse 17 → 25, Superpower 25 → 61, Ancient Power 33 → 31, Iron Defense 41 → 37, Charge Beam 49 → 1/13, Lock-On 57 → 55, Zap Cannon 65 → 55, Stone Edge 73 → 43, Hammer Arm 81 → 49, Hyper Beam 89 → 67 |
| Regice | none | Bulldoze 1/19, Explosion 1 | Icy Wind 9 → 1/7, Curse 17 → 25, Superpower 25 → 61, Ancient Power 33 → 31, Amnesia 41 → 37, Charge Beam 49 → 1/13, Lock-On 57 → 55, Zap Cannon 65 → 55, Ice Beam 73 → 43, Hammer Arm 81 → 49, Hyper Beam 89 → 67 |
| Registeel | none | Bulldoze 1/19, Explosion 1 | Metal Claw 9 → 1/7, Curse 17 → 25, Superpower 25 → 61, Ancient Power 33 → 31, Amnesia 41 → 37, Iron Defense 41 → 37, Charge Beam 49 → 1/13, Lock-On 57 → 55, Zap Cannon 65 → 55, Flash Cannon 73 → 43, Iron Head 73 → 43, Hammer Arm 81 → 49, Hyper Beam 89 → 67 |
| Latias | none | Stored Power 10 | Wish 5 → 1, Helping Hand 10 → 1, Safeguard 15 → 1, Water Sport 25 → 4, Refresh 30 → 13, Mist Ball 35 → 24, Zen Headbutt 40 → 41, Recover 45 → 32, Psycho Shift 50 → 28, Charm 55 → 7, Psychic 60 → 51, Heal Pulse 65 → 16, Reflect Type 70 → 36, Guard Split 75 → 46, Dragon Pulse 80 → 56, Healing Wish 85 → 1/61 |
| Latios | none | Memento 1/61, Stored Power 10 | Heal Block 5 → 1, Helping Hand 10 → 1, Safeguard 15 → 1, Protect 25 → 4, Refresh 30 → 13, Luster Purge 35 → 24, Zen Headbutt 40 → 41, Recover 45 → 32, Psycho Shift 50 → 28, Dragon Dance 55 → 7, Psychic 60 → 51, Heal Pulse 65 → 16, Telekinesis 70 → 36, Power Split 75 → 46, Dragon Pulse 80 → 56 |
| Kyogre | none | Origin Pulse 45 | Body Slam 15 → 20, Muddy Water 20 → 60, Ancient Power 45 → 1, Water Spout 50 → 90, Calm Mind 60 → 50, Aqua Tail 65 → 15, Sheer Cold 75 → 65, Hydro Pump 90 → 75 |
| Kyogre (primal) | none | Origin Pulse 45 | Body Slam 15 → 20, Muddy Water 20 → 60, Ancient Power 45 → 1, Water Spout 50 → 90, Calm Mind 60 → 50, Aqua Tail 65 → 15, Sheer Cold 75 → 65, Hydro Pump 90 → 75 |
| Groudon | none | Precipice Blades 45 | Lava Plume 15 → 20, Hammer Arm 20 → 80, Ancient Power 45 → 1, Eruption 50 → 90, Bulk Up 60 → 50, Earth Power 65 → 15, Fissure 75 → 65, Solar Beam 80 → 60, Fire Blast 90 → 75 |
| Groudon (primal) | none | Precipice Blades 45 | Lava Plume 15 → 20, Hammer Arm 20 → 80, Ancient Power 45 → 1, Eruption 50 → 90, Bulk Up 60 → 50, Earth Power 65 → 15, Fissure 75 → 65, Solar Beam 80 → 60, Fire Blast 90 → 75 |
| Rayquaza | none | none | Crunch 15 → 20, Hyper Voice 20 → 75, Rest 30 → 35, Air Slash 35 → 30, Ancient Power 45 → 15, Outrage 50 → 80, Extreme Speed 75 → 45, Hyper Beam 80 → 90, Dragon Pulse 90 → 50 |
| Rayquaza (mega) | none | none | Crunch 15 → 20, Hyper Voice 20 → 75, Rest 30 → 35, Air Slash 35 → 30, Ancient Power 45 → 15, Outrage 50 → 80, Extreme Speed 75 → 45, Hyper Beam 80 → 90, Dragon Pulse 90 → 50 |
| Jirachi | none | Lucky Chant 30, Last Resort 65 | Rest 5/30 → 5, Psychic 20/65 → 20 |
| Deoxys (normal) | Psywave 17 | Teleport 13 | Night Shade 9 → 7, Knock Off 25 → 19, Pursuit 33 → 25, Psychic 41 → 31, Snatch 49 → 37, Psycho Shift 57 → 43, Zen Headbutt 65 → 49, Cosmic Power 73 → 55, Recover 81 → 61, Psycho Boost 89 → 67, Hyper Beam 97 → 73 |
| Deoxys (attack) | none | none | Night Shade 9 → 7, Teleport 17 → 13, Taunt 25 → 19, Pursuit 33 → 25, Psychic 41 → 31, Superpower 49 → 37, Psycho Shift 57 → 43, Zen Headbutt 65 → 49, Cosmic Power 73 → 55, Zap Cannon 81 → 61, Psycho Boost 89 → 67, Hyper Beam 97 → 73 |
| Deoxys (defense) | none | none | Night Shade 9 → 7, Teleport 17 → 13, Knock Off 25 → 19, Spikes 33 → 25, Psychic 41 → 31, Snatch 49 → 37, Psycho Shift 57 → 43, Zen Headbutt 65 → 49, Amnesia 73 → 55, Iron Defense 73 → 55, Recover 81 → 61, Psycho Boost 89 → 67, Counter 97 → 73, Mirror Coat 97 → 73 |
| Deoxys (speed) | none | none | Night Shade 9 → 7, Double Team 17 → 13, Knock Off 25 → 19, Pursuit 33 → 25, Psychic 41 → 31, Swift 49 → 37, Psycho Shift 57 → 43, Zen Headbutt 65 → 49, Agility 73 → 55, Recover 81 → 61, Psycho Boost 89 → 67, Extreme Speed 97 → 73 |
| Grotle | Bulldoze 24, Seed Bomb 30 | none | Absorb 9 → 1/9 |
| Torterra | Headlong Rush 55, Shell Smash 57 | Giga Drain 51, Leaf Storm 57 | Wood Hammer 1/51 → 1, Earthquake 32/48 → 1 |
| Monferno | Brick Break 23, Fire Punch 32 | none | Mach Punch 14 → 1 |
| Infernape | Raging Fury 63 | none | Mach Punch 14 → 1, Close Combat 36 → 1, Flare Blitz 68 → 1/68 |
| Piplup | Tackle 22 | Bide 22 | none |
| Prinplup | Icy Wind 23, Mirror Shot 24, Water Pulse 28, Flash Cannon 37 | Bide 24, Fury Attack 28, Whirlpool 37 | Bubble 8 → 1/8, Metal Claw 16 → 1, Hydro Pump 51 → 50 |
| Empoleon | Tachyon Cutter 52, Steel Beam 65 | Drill Peck 52 | Metal Claw 16 → 1, Aqua Jet 36 → 1 |
| Starly | Return 41 | Final Gambit 41 | none |
| Staravia | Return 48 | Final Gambit 48 | none |
| Staraptor | Return 57 | Final Gambit 57 | Close Combat 34 → 1 |
| Bidoof | Powder Snow 7, Ice Ball 13 | Rollout 9, Crunch 25, Swords Dance 37 | Growl 5 → 1, Defense Curl 9 → 5, Headbutt 17 → 13, Hyper Fang 21 → 17, Yawn 25 → 21, Amnesia 29 → 41, Take Down 33 → 29, Super Fang 37 → 33, Superpower 41 → 45, Curse 45 → 49 |
| Bibarel | Powder Snow 7, Ice Ball 13, Ice Shard 18, Ice Fang 20, `DESLIZAMIENTO` 25, Icicle Crash 35 | Aqua Jet 1, Rototiller 1, Rollout 9, Headbutt 13, Crunch 28, Swords Dance 43 | Growl 1/5 → 1, Defense Curl 9 → 5, Water Gun 15 → 1, Hyper Fang 23 → 18, Yawn 28 → 23, Amnesia 33 → 48, Take Down 38 → 33, Super Fang 43 → 38, Superpower 48 → 53, Curse 53 → 58 |
| Kricketot | Tackle 1, Rock Smash 10 | Bide 1 | Bug Bite 10 → 16 |
| Kricketune | Tackle 1, Brick Break 17, Skitter Smack 20, Infestation 24, Leech Life 26, Swords Dance 34, Sacred Sword 38, First Impression 40, Leaf Blade 50, `ESPADASEDOSA` 55 | Bide 1, Slash 26, Screech 34, Fell Stinger 36, Taunt 38, Bug Buzz 46 | Fury Cutter 10 → 1, Sticky Web 32 → 44, Perish Song 46 → 50 |
| Shinx | none | Baby-Doll Eyes 11 | none |
| Luxray | Fire Fang 1, Ice Fang 1, Supercell Slam 52 | none | Electric Terrain 32 → 1/67 |
| Budew | Tackle 1, Pin Missile 10 | Water Sport 7, Worry Seed 16 | Absorb 7 → 1, Stun Spore 13 → 10, Mega Drain 16 → 13 |
| Roserade | Giga Drain 37, Spikes 42, Sludge Bomb 46, Petal Dance 50, Fleur Cannon 55 | none | Grassy Terrain 30 → 1, Venom Drench 35 → 1 |
| Rampardos | none | none | Focus Energy 6 → 1/6, Pursuit 10 → 1/10, Endeavor 30 → 1 |
| Bastiodon | none | none | Block 30 → 1 |
| Wormadam (plant) | Infestation 1, Giga Drain 35, Toxic Thread 52 | Quiver Dance 1, Sucker Punch 1, Captivate 35, Flail 38 | Protect 10 → 1/10, Bug Bite 15 → 1/15, Bug Buzz 38 → 50 |
| Wormadam (sandy) | none | Quiver Dance 1, Sucker Punch 1, Bug Buzz 50 | Protect 10 → 1/10, Bug Bite 15 → 1/15 |
| Wormadam (trash) | none | Metal Burst 1, Quiver Dance 1, Sucker Punch 1, Bug Buzz 50 | Protect 10 → 1/10, Bug Bite 15 → 1/15 |
| Mothim (plant) | Hurricane 55 | Lunge 47 | Protect 10 → 1/10, Bug Bite 15 → 1/15, Bug Buzz 47 → 50, Quiver Dance 50 → 1 |
| Vespiquen | none | Fell Stinger 1/57 | Slash 21 → 1, Destiny Bond 53 → 1/53 |
| Pachirisu | Tackle 1, Return 45 | Bide 1, Nuzzle 19, Last Resort 45 | none |
| Buizel | Waterfall 50 | none | Pursuit 1 → 18, Swift 18 → 21, Sonic Boom 21 → 1 |
| Floatzel | Aqua Cutter 35, Jet Punch 41, Triple Dive 48, Wave Crash 54, Waterfall 60, Surging Strikes 65 | Whirlpool 35, Razor Wind 41 | none |
| Cherubi | Absorb 5, Mega Drain 13 | Helping Hand 13, Petal Blizzard 47 | none |
| Cherrim (overcast) | none | Petal Blizzard 50 | Leech Seed 10 → 1/10, Petal Dance 25 → 1 |
| Ambipom | Fake Out 1, Knock Off 36, Arm Thrust 39, Return 43 | Dual Chop 1, Fling 36, Nasty Plot 39, Last Resort 43 | none |
| Drifloon | Air Cutter 18 | Payback 16 | Ominous Wind 16 → 20, Hex 21/27 → 27 |
| Drifblim | Air Cutter 18, Strength Sap 43, Hurricane 55, Infernal Parade 65 | Phantom Force 1/65, Payback 16 | Ominous Wind 16 → 20, Hex 21/27 → 27 |
| Buneary | none | Baby-Doll Eyes 13 | Frustration 13 → 1, Entrainment 53 → 50 |
| Lopunny | Mega Kick 36, Body Slam 50, Drain Punch 53, Fire Punch 56, Bulk Up 60 | Healing Wish 1/63, Rototiller 1, Baby-Doll Eyes 13, Dizzy Punch 36, After You 43, Entrainment 53 | Return 13 → 1, High Jump Kick 43 → 66, Bounce 63 → 1/56 |
| Lopunny (mega) | Mega Kick 36, Body Slam 50, Drain Punch 53, Fire Punch 56, Bulk Up 60 | Healing Wish 1/63, Rototiller 1, Baby-Doll Eyes 13, Dizzy Punch 36, After You 43, Entrainment 53 | Return 13 → 1, High Jump Kick 43 → 66, Bounce 63 → 1/56 |
| Mismagius | Moonblast 50, Bitter Malice 55, Nasty Plot 60 | Phantom Force 1, Power Gem 1, Spite 1 | none |
| Honchkrow | False Surrender 30, Comeuppance 48 | none | Sucker Punch 1/40 → 1, Night Slash 55 → 1/55 |
| Glameow | none | Play Rough 50 | none |
| Purugly | none | none | Swagger 38 → 1 |
| Chingling | Echoed Voice 22 | Yawn 13, Last Resort 16 | Growl 6 → 4, Astonish 9 → 7, Confusion 14 → 10, Uproar 17 → 32, Entrainment 25 → 19 |
| Stunky | none | Bite 21, Venom Drench 37, Sucker Punch 39, Belch 43 | Poison Gas 4 → 3, Fury Swipes 10 → 9, Smokescreen 14 → 13, Feint 18 → 15, Slash 22 → 25, Acid Spray 32 → 19, Night Slash 37 → 31, Memento 43 → 33, Explosion 49 → 45 |
| Skuntank | Poison Jab 38, Gunk Shot 55, Barb Barrage 65 | Bite 21, Sucker Punch 39, Belch 43 | Poison Gas 1/4 → 1/3, Screech 7 → 1/7, Fury Swipes 10 → 9, Smokescreen 14 → 13, Feint 18 → 15, Slash 22 → 25, Acid Spray 32 → 19, Flamethrower 34 → 1, Night Slash 41 → 31, Venom Drench 45 → 37, Memento 51 → 33, Explosion 61 → 45 |
| Bronzong | Psychic Terrain 33, Body Press 40, Psyshock 52, Meteor Beam 60, Steel Beam 65 | Block 1, Heal Block 52 | none |
| Bonsly | Disable 1, Slam 15 | Copycat 1, Counter 36 | Tearful Look 10 → 22, Rock Tomb 22 → 26, Block 26 → 29, Rock Slide 29 → 33, Mimic 33 → 15, Sucker Punch 36 → 40, Double-Edge 40 → 43 |
| Mime Jr. | Disable 4 | Pound 1, Copycat 4 | none |
| Happiny | Disable 5 | Copycat 5 | none |
| Chatot | Parting Shot 35, Boomburst 57 | Synchronoise 49 | Chatter 21 → 1/21, Taunt 25 → 1/25, Hyper Voice 49 → 1/57, Feather Dance 53 → 50 |
| Spiritomb | Bitter Malice 52, Poltergeist 55, Infernal Parade 60 | none | none |
| Gible | Bulldoze 31 | Dig 31 | none |
| Gabite | Bulldoze 40 | Dig 40 | Dragon Rage 7 → 1/7, Dual Chop 24 → 1 |
| Garchomp | Bulldoze 40, Scale Shot 60, Nasty Plot 67 | Dig 40 | Dual Chop 24 → 1, Crunch 48 → 1 |
| Garchomp (mega) | Bulldoze 40, Scale Shot 60, Nasty Plot 67 | Dig 40 | Dual Chop 24 → 1, Crunch 48 → 1 |
| Munchlax | Knock Off 41, Bullet Seed 49, Return 57 | Last Resort 1/57, Fling 41, Belly Drum 44, Natural Gift 49 | Lick 12 → 1/12, Recycle 17 → 1, Chip Away 25 → 17, Body Slam 36 → 25, Rollout 44 → 36, Snatch 52 → 50 |
| Riolu | Meditate 6, Karate Chop 9, Disable 19, Return 55 | Copycat 19, Final Gambit 50 | Counter 17 → 6 |
| Lucario | Bullet Punch 1, Dark Pulse 1, Force Palm 15, Tachyon Cutter 70 | Laser Focus 1, Power-Up Punch 15, Work Up 42 | Me First 19 → 37, Swords Dance 37 → 19, Heal Pulse 42 → 51, Aura Sphere 51 → 1 |
| Lucario (mega) | Bullet Punch 1, Dark Pulse 1, Force Palm 15, Tachyon Cutter 70 | Laser Focus 1, Power-Up Punch 15, Work Up 42 | Me First 19 → 37, Swords Dance 37 → 19, Heal Pulse 42 → 51, Aura Sphere 51 → 1 |
| Hippopotas | Bulldoze 19 | Dig 19 | none |
| Hippowdon | Bulldoze 19, Slack Off 36 | Dig 19 | none |
| Skorupi | Poison Tail 18 | Fell Stinger 47 | none |
| Drapion | Poison Tail 18, Skitter Smack 40, Leech Life 43 | Scary Face 43, Fell Stinger 53 | none |
| Croagunk | Fake Out 1, Karate Chop 12 | Swagger 24, Belch 47 | Venoshock 19/36 → 36, Poison Jab 24/43 → 43 |
| Toxicroak | Fake Out 1, Bullet Punch 44, Dire Claw 60, Barb Barrage 67 | Belch 58 | none |
| Carnivine | Fire Fang 1, Ice Fang 1, Thunder Fang 1, Razor Leaf 31, `ATRAPAMOSCAS` 34, Leaf Blade 44, Sucker Punch 49, Jaw Lock 55 | Leaf Tornado 31 | Power Whip 51 → 50 |
| Lumineon | Hydro Pump 42, Quiver Dance 59 | Whirlpool 42, Silver Wind 59 | Gust 17 → 1/17, Soak 66 → 1/66 |
| Snover | Grassy Glide 38 | none | none |
| Abomasnow | Horn Leech 40, Ice Beam 42, Bitter Malice 50, Aurora Veil 63 | none | none |
| Abomasnow (mega) | Horn Leech 40, Ice Beam 42, Bitter Malice 50, Aurora Veil 63 | none | none |
| Weavile | Fake Out 1, Knock Off 28, Icicle Spear 44 | Fling 28, Punishment 44 | none |
| Magnezone | Eerie Impulse 32, Rising Voltage 42, Electro Shot 60, Fickle Beam 65, Steel Beam 67 | Magnetic Flux 1, Tri Attack 1, Light Screen 13, Gyro Ball 59 | Sonic Boom 1/11 → 17, Supersonic 1/4 → 1, Thunder Shock 1/7 → 1/5, Thunder Wave 15 → 1/7, Magnet Bomb 18 → 11, Spark 21 → 19, Mirror Shot 25 → 23, Metal Sound 29 → 25, Electric Terrain 30 → 1, Electro Ball 34 → 29, Flash Cannon 39 → 33, Screech 45 → 39, Discharge 51 → 43, Lock-On 56 → 49, Magnet Rise 62 → 53, Zap Cannon 73 → 1/63 |
| Lickilicky | Body Press 45 | Refresh 45 | Power Whip 53 → 1/53, Wring Out 57 → 1/57 |
| Rhyperior | Body Press 30, Hyper Drill 45, Headlong Rush 52 | Smack Down 13, Bulldoze 21, Chip Away 25 | Fury Attack 1/19 → 1/5, Stomp 1/9 → 17, Scary Face 19 → 1/9, Rock Blast 23 → 29, Take Down 41 → 37, Hammer Arm 42 → 1, Drill Run 47 → 33, Stone Edge 56 → 41, Earthquake 62 → 48, Horn Drill 71 → 1/62, Megahorn 77 → 55, Rock Wrecker 86 → 1/69 |
| Tangrowth | Snap Trap 17, Bullet Seed 33, Grassy Glide 35 | Bind 17, Natural Gift 33 | Grassy Terrain 35 → 50, Block 56 → 1/56 |
| Electivire | Rising Voltage 40, Supercell Slam 46, Wild Charge 50 | Electric Terrain 1/65, Ion Deluge 1 | Thunderbolt 48 → 49 |
| Magmortar | Aura Sphere 45, Dark Pulse 55 | Hyper Beam 62 | Fire Blast 62 → 55 |
| Togekiss | Dazzling Gleam 1 | After You 1 | none |
| Yanmega | none | Bug Bite 1, Tackle 1 | none |
| Leafeon | Return 41 | Baby-Doll Eyes 9, Last Resort 41 | Razor Leaf 9 → 1, Magical Leaf 21 → 20 |
| Glaceon | Ice Beam 41, Earth Power 50, Freeze-Dry 56, Aurora Veil 60 | Baby-Doll Eyes 9, Last Resort 41 | Icy Wind 9 → 1, Quick Attack 12 → 13, Ice Fang 21 → 20 |
| Gliscor | Dual Wingbeat 42 | none | Guillotine 55 → 1/55 |
| Mamoswine | Headlong Rush 50, Mountain Gale 55 | Fury Attack 1 | Scary Face 58 → 1/58 |
| Porygon-Z | Shock Wave 25, `CARGAGRESION` 34, Lava Plume 42, Thunder Wave 56, Electro Shot 72 | Magic Coat 1/56, Trick Room 1, Embargo 34 | Tri Attack 51 → 50, Zap Cannon 62 → 1/62 |
| Gallade | Aqua Cutter 1, Psywave 1/12, Sacred Sword 39, Solar Blade 53 | Teleport 1/9, Quick Guard 11, Aerial Ace 17, Wide Guard 23, Helping Hand 35, Protect 49 | Confusion 1/6 → 1/4, Double Team 1/10 → 1/6, Fury Cutter 17 → 14, Slash 22 → 1, Heal Pulse 25 → 19, Swords Dance 31 → 26, Psycho Cut 36 → 31, Feint 45 → 40, False Swipe 50 → 44, Close Combat 59 → 1/53, Stored Power 64 → 1/58 |
| Gallade (mega) | Aqua Cutter 1, Psywave 1/12, Sacred Sword 39, Solar Blade 53 | Teleport 1/9, Quick Guard 11, Aerial Ace 17, Wide Guard 23, Helping Hand 35, Protect 49 | Confusion 1/6 → 1/4, Double Team 1/10 → 1/6, Fury Cutter 17 → 14, Slash 22 → 1, Heal Pulse 25 → 19, Swords Dance 31 → 26, Psycho Cut 36 → 31, Feint 45 → 40, False Swipe 50 → 44, Close Combat 59 → 1/53, Stored Power 64 → 1/58 |
| Probopass | Body Press 34, Steel Beam 55, Make It Rain 60 | Magnetic Flux 1, Tri Attack 1, Wide Guard 1 | Block 1/8 → 1/7, Magnet Bomb 1/11 → 1/10, Thunder Wave 15 → 13, Rock Blast 18 → 28, Rest 22 → 16, Spark 25 → 19, Rock Slide 29 → 22, Power Gem 32 → 25, Sandstorm 36 → 34, Discharge 39 → 31, Earth Power 43 → 37, Stone Edge 46 → 40, Lock-On 50 → 43, Zap Cannon 50 → 43 |
| Dusknoir | Skitter Smack 40, Pain Split 42, Drain Punch 49, Poltergeist 58 | Hex 40, Shadow Ball 45, Mean Look 52, Payback 57 | Foresight 9 → 14, Astonish 14 → 1/9, Confuse Ray 17 → 30, Shadow Sneak 22 → 17, Pursuit 25 → 22, Curse 30 → 33, Will-O-Wisp 33 → 25, Shadow Punch 37 → 1, Future Sight 61 → 1/64 |
| Froslass | Ice Beam 37, Bitter Malice 45, Aurora Veil 48 | Draining Kiss 23, Will-O-Wisp 28, Captivate 41 | Astonish 1/10 → 19, Double Team 1/4 → 1/5, Icy Wind 13 → 14, Confuse Ray 19 → 32, Ominous Wind 22 → 1, Wake-Up Slap 28 → 37, Ice Shard 31 → 1/10, Shadow Ball 34 → 42, Hail 40 → 54, Blizzard 51 → 48, Destiny Bond 59 → 1/61 |
| Rotom | Night Slash 1, Rising Voltage 40, Bolt Beak 45, Sucker Punch 54, Supercell Slam 64 | none | Charge 57 → 1/57, Discharge 70 → 1/64 |
| Rotom (heat) | Night Slash 1, Rising Voltage 40, Bolt Beak 45, Sucker Punch 54, Supercell Slam 64 | none | Charge 57 → 1/57, Discharge 70 → 1/64 |
| Rotom (wash) | Night Slash 1, Rising Voltage 40, Bolt Beak 45, Sucker Punch 54, Supercell Slam 64 | none | Charge 57 → 1/57, Discharge 70 → 1/64 |
| Rotom (frost) | Night Slash 1, Rising Voltage 40, Bolt Beak 45, Sucker Punch 54, Supercell Slam 64 | none | Charge 57 → 1/57, Discharge 70 → 1/64 |
| Rotom (fan) | Night Slash 1, Rising Voltage 40, Bolt Beak 45, Sucker Punch 54, Supercell Slam 64 | none | Charge 57 → 1/57, Discharge 70 → 1/64 |
| Rotom (mow) | Night Slash 1, Rising Voltage 40, Bolt Beak 45, Sucker Punch 54, Supercell Slam 64 | none | Charge 57 → 1/57, Discharge 70 → 1/64 |
| Uxie | Psycho Boost 66 | Memento 1/76, Natural Gift 1/66 | Extrasensory 51 → 50, Flail 61 → 1/61 |
| Mesprit | Disable 61, Bullet Seed 66 | Copycat 1/61, Natural Gift 1/66 | Extrasensory 51 → 50, Healing Wish 76 → 1/76 |
| Azelf | Return 61, Psycho Boost 66 | Last Resort 1/61, Natural Gift 1/66, Explosion 76 | Extrasensory 51 → 50 |
| Palkia | none | Aqua Ring 24 | Aqua Tail 24/42 → 42 |
| Heatran | none | none | Fire Spin 57 → 1/57, Iron Head 65 → 1/65, Earth Power 73 → 1/73, Heat Wave 81 → 1/81, Magma Storm 96 → 1/96 |
| Regigigas | none | none | Crush Grip 75 → 1/75, Heavy Slam 90 → 1/90 |
| Cresselia | none | Moonblast 99 | Moonlight 57 → 1/57, Psycho Cut 66 → 1/66, Psycho Shift 75 → 1/75, Lunar Dance 84 → 1/84 |
| Phione | Splash 1 | Bubble 1, Water Sport 1, Charm 9, Supersonic 16, Bubble Beam 24, Acid Armor 31, Whirlpool 39, Water Pulse 46, Aqua Ring 54, Dive 61, Rain Dance 69 | none |
| Shaymin (land) | Bullet Seed 46 | Natural Gift 46 | none |
| Arceus (normal) | Bullet Seed 1 | Natural Gift 1 | none |
| Victini | Return 81 | Final Gambit 81 | none |
| Servine | Psybeam 26, Dragon Breath 28, Dragon Claw 34 | Slam 28 | none |
| Serperior | Psychic 50, Psycho Boost 62 | Wring Out 50, Gastro Acid 56 | Leaf Storm 56 → 62 |
| Pignite | Bite 17, Fire Punch 25, Brick Break 28, Crunch 47 | Arm Thrust 1, Take Down 28, Roar 47 | none |
| Emboar | Knock Off 17, Brick Break 38, Fire Punch 43, Sucker Punch 47, Slack Off 55 | Arm Thrust 1, Assurance 38, Flamethrower 43, Roar 55 | Hammer Arm 1/45 → 1 |
| Dewott | Brick Break 23 | none | Fury Cutter 20 → 21, Water Pulse 25 → 26, Revenge 28 → 29, Aqua Jet 33 → 34, Encore 36 → 37, Aqua Tail 41 → 42, Retaliate 44 → 45, Swords Dance 49 → 50, Hydro Pump 52 → 53 |
| Samurott | Sacred Sword 36, Aqua Cutter 38, Close Combat 50, Triple Dive 53, Secret Sword 65 | Slash 1, Retaliate 51 | Razor Shell 17 → 18, Fury Cutter 20 → 21, Revenge 28 → 29, Aqua Jet 33 → 34, Encore 40 → 39, Aqua Tail 45 → 46, Swords Dance 57 → 58, Hydro Pump 62 → 63 |
| Patrat | none | Bide 8, Focus Energy 26, Nasty Plot 33 | Tackle 1/8 → 1, Work Up 26 → 28, Hyper Fang 28 → 31, Mean Look 31 → 36, Baton Pass 33 → 38, Slam 36 → 41 |
| Watchog | none | Rototiller 1, Bide 8, Focus Energy 29, Nasty Plot 39 | Tackle 1/8 → 1, Confuse Ray 20 → 1, Psych Up 29 → 32, Hyper Fang 32 → 36, Mean Look 36 → 43, Baton Pass 39 → 46, Slam 43 → 50 |
| Lillipup | Covet 10 | Baby-Doll Eyes 10, Last Resort 36 | Play Rough 36 → 45 |
| Herdier | none | Last Resort 42 | Play Rough 42 → 52 |
| Stoutland | none | Last Resort 51 | Play Rough 51 → 63 |
| Purrloin | none | Play Rough 49 | none |
| Liepard | False Surrender 31, Skitter Smack 40, Comeuppance 45, Kowtow Cleave 58 | Assurance 31, Play Rough 58 | none |
| Pansage | Knock Off 28, Bullet Seed 40 | Play Nice 1, Fling 28, Natural Gift 40 | none |
| Pansear | Ember 10, Knock Off 28, Bullet Seed 40 | Play Nice 1, Incinerate 10, Fling 28, Natural Gift 40 | none |
| Panpour | Chilling Water 22, Knock Off 28, Bullet Seed 40 | Play Nice 1, Scald 22, Fling 28, Natural Gift 40 | none |
| Simipour | Chilling Water 1 | Scald 1 | none |
| Munna | Fairy Wind 13, Misty Explosion 39 | Imprison 13 | none |
| Musharna | Moonlight 1, Misty Explosion 35, Psychic 37, Strange Steam 40, Psyshock 45 | Lucky Chant 1 | Psychic Terrain 30 → 1 |
| Pidove | Swift 13 | none | none |
| Tranquill | Swift 13 | none | none |
| Unfezant | Hyper Voice 49, Brave Bird 66 | Swagger 49, Sky Attack 66 | none |
| Zebstrika | Smart Strike 31, Zing Zap 34, Blaze Kick 36, Headlong Rush 53, Volt Tackle 60 | Ion Deluge 1/58, Stomp 31, Discharge 36, Thrash 53 | none |
| Boldore | Body Press 25 | Power Gem 1 | none |
| Gigalith | Body Press 25 | Power Gem 1 | none |
| Swoobat | Esper Wing 45, Psyshock 50 | none | none |
| Drilbur | Bulldoze 19 | Dig 19 | none |
| Excadrill | Bulldoze 19, Hyper Drill 55 | Rototiller 1, Dig 19 | Horn Drill 31 → 1, Drill Run 45 → 55 |
| Audino | Boomburst 55 | Hyper Voice 1/53, Last Resort 1/57, Play Nice 1, Baby-Doll Eyes 5, Disarming Voice 13 | Refresh 5 → 9, Double Slap 10 → 17, Attract 15 → 21, Entrainment 20 → 29, Take Down 30 → 33, Heal Pulse 35 → 37, Misty Terrain 37 → 1, After You 40 → 41, Double-Edge 50 → 49 |
| Timburr | Rock Smash 8 | Bide 8 | none |
| Gurdurr | Tackle 1/8 | Bide 1/8 | none |
| Conkeldurr | Tackle 1/8, Mach Punch 41 | Bide 1/8, Scary Face 41 | none |
| Seismitoad | Jet Punch 39, Liquidation 49 | Flail 39, Echoed Voice 49 | Acid 36 → 1 |
| Throh | Tackle 5 | Bide 1, Mat Block 1 | Focus Energy 9 → 1, Seismic Toss 13 → 5, Vital Throw 17 → 9, Revenge 21 → 13, Storm Throw 25 → 17, Body Slam 29 → 21, Bulk Up 33 → 25, Circle Throw 37 → 29, Endure 41 → 33, Wide Guard 45 → 37, Superpower 49 → 41, Reversal 53 → 45 |
| Sawk | Tackle 5 | Bide 1 | Focus Energy 9 → 1, Double Kick 13 → 5, Low Sweep 17 → 9, Counter 21 → 13, Karate Chop 25 → 17, Brick Break 29 → 21, Bulk Up 33 → 25, Retaliate 37 → 29, Endure 41 → 33, Quick Guard 45 → 37, Close Combat 49 → 41, Reversal 53 → 45 |
| Sewaddle | none | none | Sticky Web 32 → 31 |
| Swadloon | Sticky Web 30 | none | Protect 20 → 1 |
| Leavanny | Skitter Smack 32, Sticky Web 34, Toxic Thread 55, Triple Axel 60 | Fell Stinger 29, Helping Hand 32 | Slash 29 → 1 |
| Venipede | none | Venom Drench 38 | Poison Tail 15 → 19, Protect 19 → 15 |
| Whirlipede | Infestation 1 | Iron Defense 1, Venom Drench 43 | Rollout 22 → 1 |
| Scolipede | Infestation 1, Skitter Smack 32, Spin Out 42, Mortal Spin 50 | Iron Defense 1, Rock Climb 50 | Megahorn 1 → 1/65, Baton Pass 30 → 1, Venom Drench 35 → 47 |
| Cottonee | none | Stun Spore 10 | Fairy Wind 10 → 1 |
| Whimsicott | Misty Terrain 1, Draining Kiss 20, Giga Drain 32, Grassy Terrain 36 | Hurricane 46 | Moonblast 40 → 50 |
| Lilligant | Fiery Dance 1/40, Pollen Puff 1, Swords Dance 1, Ember 20, Magical Leaf 28, Grassy Terrain 30, Flame Burst 32, Leaf Blade 36, Flower Trick 38, High Jump Kick 49, Close Combat 53 | Petal Blizzard 50 | Quiver Dance 56 → 28 |
| Basculin (red-striped) | Scale Shot 44, Return 51 | Tail Whip 1, Final Gambit 38, Head Smash 46 | Uproar 4 → 3, Headbutt 7 → 5, Bite 10 → 7, Aqua Jet 13 → 9, Chip Away 16 → 11, Take Down 20 → 14, Crunch 24 → 17, Soak 28 → 23, Aqua Tail 32 → 20, Double-Edge 36 → 26, Scary Face 41 → 30, Flail 46 → 34, Thrash 56 → 42 |
| Basculin (blue-striped) | Scale Shot 44, Return 51 | Tail Whip 1, Final Gambit 38, Head Smash 46 | Uproar 4 → 3, Headbutt 7 → 5, Bite 10 → 7, Aqua Jet 13 → 9, Chip Away 16 → 11, Take Down 20 → 14, Crunch 24 → 17, Soak 28 → 23, Aqua Tail 32 → 20, Double-Edge 36 → 26, Scary Face 41 → 30, Flail 46 → 34, Thrash 56 → 42 |
| Sandile | Covet 14, Bulldoze 31 | Dig 31 | Sand Tomb 12 → 13 |
| Krokorok | Bulldoze 32 | Dig 32 | none |
| Krookodile | Bulldoze 32, Scale Shot 45, Jaw Lock 65 | Dig 32 | Power Trip 50 → 1 |
| Darmanitan (standard) | Ice Punch 39, Raging Fury 60 | Taunt 39 | Hammer Arm 35 → 1 |
| Maractus | Grassy Terrain 31, Grassy Glide 35, Flower Trick 40 | Ingrain 33, Petal Blizzard 48 | Spiky Shield 33 → 1, Cotton Guard 55 → 1/55, After You 57 → 1/57 |
| Crustle | Skitter Smack 31, Body Press 40, Crabhammer 50 | Slash 31, Flail 50 | none |
| Scraggy | none | none | Low Kick 1 → 16, Headbutt 12 → 1, Swagger 16 → 12, Brick Break 20 → 23, Payback 23 → 20, Focus Punch 49 → 48, Head Smash 53 → 50 |
| Scrafty | none | none | Low Kick 1 → 16, Headbutt 12 → 1, Swagger 16 → 12, Brick Break 20 → 23, Payback 23 → 20 |
| Sigilyph | Esper Wing 55 | none | Sky Attack 51 → 50 |
| Yamask | Shadow Sneak 23 | none | none |
| Cofagrigus | Shadow Sneak 1, `FERROPRISION` 34, Shadow Claw 39, Iron Head 42, Spikes 45, Pain Split 62 | Scary Face 1, Shadow Ball 39, Grudge 45 | none |
| Tirtouga | Tackle 1 | Bide 1 | Hydro Pump 51 → 50 |
| Carracosta | Tackle 1 | Bide 1 | none |
| Archen | none | none | Thrash 51 → 50 |
| Trubbish | none | Belch 42 | none |
| Garbodor | Metal Claw 26, Poison Jab 29, Body Press 34, Meteor Mash 37, Venoshock 42, Dire Claw 64 | Sludge Bomb 29, Belch 49 | Clear Smog 32 → 34 |
| Zorua | Transform 37 | Agility 37 | none |
| Zoroark | Hyper Voice 44, Shadow Ball 49, Comeuppance 52, Bitter Malice 56 | Embargo 44, Punishment 49 | Night Slash 30 → 1, Imprison 59 → 1/59, Night Daze 64 → 1/64 |
| Minccino | Growl 3, Return 45 | Baby-Doll Eyes 3, Last Resort 45 | none |
| Gothita | none | Play Nice 8 | none |
| Gothorita | none | Play Nice 1 | Fake Tears 1/10 → 10 |
| Gothitelle | Ember 7, Flame Burst 24, Mean Look 28, Hex 34, Mystical Fire 41, `MALDIGNICION` 45, Flamethrower 54, Inferno 59, Nasty Plot 63, Infernal Parade 68 | Play Nice 1, Embargo 19, Feint Attack 24, Flatter 28, Heal Block 34, Telekinesis 45, Magic Room 59 | Fake Tears 1/10 → 10, Tickle 1 → 1/7, Charm 19 → 54 |
| Solosis | Sludge 14, Poison Gas 19, Acid Spray 28, Poison Jab 44 | Hidden Power 14, Charm 19, Endeavor 28 | none |
| Duosion | Acid Armor 3, Acid Spray 10, Psybeam 14, Poison Gas 19, Psychic Terrain 28, Sludge Bomb 34, Poison Jab 45 | Hidden Power 14, Charm 19, Endeavor 28, Pain Split 34 | Reflect 1 → 1/3, Snatch 1 → 1/10 |
| Reuniclus | Acid Spray 1, Acid Armor 3, Psybeam 10, Poison Gas 19, Psychic Terrain 28, Sludge Bomb 37, Psycho Cut 39, Poison Jab 43, Zen Headbutt 48, Noxious Torque 60, Toxic 65 | Dizzy Punch 1, Snatch 1/10, Charm 19, Endeavor 28 | Reflect 1 → 1/3, Psychic 41 → 39, Wonder Room 57 → 59 |
| Ducklett | Echoed Voice 22 | none | none |
| Swanna | Echoed Voice 22, Hyper Voice 37 | none | none |
| Vanillite | Reflect 31 | Acid Armor 31 | none |
| Vanillish | Draining Kiss 28, Reflect 31 | Acid Armor 31 | none |
| Vanilluxe | Reflect 31, Dazzling Gleam 40 | Acid Armor 31 | Freeze-Dry 55 → 1, Sheer Cold 67 → 1/67 |
| Sawsbuck (spring) | Head Charge 52 | none | Horn Leech 37 → 1, Double-Edge 40 → 52 |
| Emolga | Hyper Fang 32, Rising Voltage 34, Overdrive 50, Nasty Plot 55, Double Shock 60 | Nuzzle 15, Light Screen 34 | Discharge 40 → 50 |
| Escavalier | Infestation 1, Skitter Smack 32, Hyper Drill 42, Leech Life 56, Megahorn 60 | Double-Edge 1, Fell Stinger 1/60, Slash 32, Giga Impact 56 | none |
| Foongus | Tackle 14 | Bide 12 | none |
| Amoonguss | Tackle 1/12 | Bide 1/12 | none |
| Jellicent (male) | Shadow Ball 40, Strength Sap 58 | none | Wring Out 61 → 1/61, Water Spout 69 → 1/69 |
| Alomomola | none | Play Nice 1, Whirlpool 49 | Helping Hand 49 → 1/53, Wide Guard 53 → 1/61, Healing Wish 57 → 1/57, Hydro Pump 61 → 1/65 |
| Joltik | Sticky Web 26 | Slash 26 | Bug Bite 12 → 18, Fury Cutter 18 → 12 |
| Galvantula | Rising Voltage 38, Toxic Thread 50, Thunder 67 | Slash 26 | Sticky Web 26 → 1 |
| Ferroseed | Snap Trap 12 | none | none |
| Ferrothorn | Snap Trap 12, Leech Seed 50 | none | Power Whip 40 → 1 |
| Klink | none | none | Lock-On 51 → 50 |
| Klinklang | Electric Terrain 28 | Gear Up 1, Magnetic Flux 1 | none |
| Eelektrik | none | none | Crunch 39 → 1 |
| Eelektross | Wild Charge 40, Bolt Beak 50, Supercell Slam 60 | Gastro Acid 1, Ion Deluge 1, Thrash 1, Zap Cannon 1 | Discharge 1/30 → 1 |
| Beheeyem | Twin Beam 42, Expanding Force 48, Meteor Beam 60, Fickle Beam 63 | Synchronoise 1/63, Psych Up 36 | Psychic Terrain 36 → 1, Wonder Room 68 → 1/68 |
| Litwick | Pound 1 | Astonish 1, Minimize 3, Fire Spin 7 | Ember 7 → 1 |
| Lampent | Clear Smog 28 | Imprison 24, Memento 33 | Hex 24 → 28, Pain Split 33/61 → 61 |
| Chandelure | Inferno 38, Shadow Ball 43, Acid Armor 50, Flamethrower 55 | Confuse Ray 1, Flame Burst 1, Hex 1, Pain Split 1 | none |
| Axew | none | none | Guillotine 51 → 50 |
| Fraxure | Breaking Swipe 34 | none | none |
| Haxorus | Breaking Swipe 34, Scale Shot 45 | none | Outrage 66 → 1/66 |
| Cubchoo | Tackle 9, Ice Shard 23, Ice Punch 36 | Bide 9, Play Nice 15, Flail 36 | Powder Snow 1 → 5, Growl 5 → 1 |
| Beartic | Tackle 1/9, Ice Shard 25, Ice Punch 36, Mountain Gale 62 | Bide 1/9, Play Nice 15, Flail 36 | Growl 1/5 → 1, Powder Snow 1 → 1/5, Icicle Crash 37 → 1, Thrash 59 → 1/59, Sheer Cold 66 → 1/66 |
| Cryogonal | Bitter Malice 57, Aurora Veil 65 | Night Slash 1/53, Acid Armor 17, Ancient Power 21 | Ice Shard 5 → 1, Sharpen 9 → 1, Rapid Spin 13 → 1, Icy Wind 17 → 5, Haze 21 → 9, Mist 21 → 9, Aurora Beam 25 → 13, Reflect 29/37 → 33, Ice Beam 33 → 25, Light Screen 37 → 29, Slash 41 → 37, Freeze-Dry 44 → 49, Confuse Ray 47 → 41, Recover 49 → 45, Solar Beam 53 → 50, Sheer Cold 61 → 1/57 |
| Shelmet | Tackle 8, Return 56 | Bide 8, Final Gambit 56 | Guard Swap 52 → 50 |
| Accelgor | Nasty Plot 52, Return 56 | Final Gambit 1/56, Power Swap 1/52, Water Shuriken 1 | none |
| Stunfisk | Snap Trap 15, Electric Terrain 32, Thunderclap 48 | Water Gun 1, Bide 5 | Tackle 5 → 1, Flail 55 → 1/55, Fissure 61 → 1/61 |
| Mienfoo | Karate Chop 10 | none | Detect 7 → 9, High Jump Kick 53 → 50 |
| Mienshao | none | none | Reversal 63 → 1/63, Aura Sphere 70 → 1/70 |
| Druddigon | Sucker Punch 38, Dragon Rush 49, Dragon Hammer 52 | Rock Climb 49 | none |
| Golett | none | Stomping Tantrum 21 | Mega Punch 21 → 25, Magnitude 25 → 30, Dynamic Punch 30 → 35, Night Shade 35 → 40, Curse 40 → 45, Earthquake 45 → 50, Hammer Arm 50 → 55, Focus Punch 55 → 61 |
| Golurk | Jet Punch 38, Drain Punch 40, Poltergeist 55 | High Horsepower 1, Stomping Tantrum 21, Curse 47, Phantom Force 76 | Mega Punch 21 → 25, Magnitude 25 → 30, Dynamic Punch 30 → 35, Night Shade 35 → 40, Heavy Slam 43 → 1, Earthquake 50 → 54, Hammer Arm 60 → 61, Focus Punch 70 → 69 |
| Bisharp | none | none | Iron Head 57 → 1/57, Guillotine 71 → 1/71 |
| Bouffalant | Raging Bull 38, Head Smash 61 | Giga Impact 61 | Thrash 51 → 50 |
| Rufflet | none | Sky Drop 50 | Aerial Ace 23/50 → 23 |
| Braviary | Esper Wing 44, Dual Wingbeat 50 | Sky Drop 50 | Superpower 51 → 1, Whirlwind 57 → 1/57, Brave Bird 63 → 1/63, Thrash 70 → 1/70 |
| Mandibuzz | none | none | Bone Rush 51 → 1, Whirlwind 57 → 1/57, Brave Bird 63 → 1/63, Mirror Move 70 → 1/70 |
| Heatmor | Metal Claw 21, Metal Burst 26, Bullet Punch 41, Iron Tail 54, Shift Gear 65 | Hone Claws 1, Tackle 1, Fury Swipes 21, Snatch 26, Slash 41, Flare Blitz 61 | Amnesia 46 → 47, Flamethrower 51 → 50, Fire Lash 58 → 44, Inferno 61 → 66 |
| Durant | Skitter Smack 33, Bulldoze 41 | Dig 31 | Fury Cutter 6 → 1, Bite 11 → 1, Agility 16 → 6, Metal Claw 21 → 11, Bug Bite 26 → 16, Crunch 31 → 21, Iron Head 36 → 26, Entrainment 46 → 36, X-Scissor 51 → 41, Iron Defense 56 → 46, Guillotine 61 → 1/51, Metal Sound 66 → 1/56 |
| Deino | none | none | Scary Face 52 → 50 |
| Hydreigon | none | none | Hyper Voice 68 → 1/68, Outrage 79 → 1/79 |
| Larvesta | Leech Life 10, Light Screen 80 | Absorb 10, Amnesia 80 | none |
| Volcarona | Leech Life 1/10 | Absorb 1/10, Amnesia 1, Flame Wheel 1, Flare Blitz 1, Thrash 1 | Quiver Dance 59 → 1, Heat Wave 60 → 1/60, Bug Buzz 70 → 1/70, Rage Powder 80 → 1/80, Hurricane 90 → 1/90, Fiery Dance 100 → 1/100 |
| Cobalion | Tachyon Cutter 67 | Metal Burst 1/55 | Double Kick 7 → 1, Metal Claw 13 → 1, Take Down 19 → 7, Helping Hand 25 → 13, Retaliate 31 → 19, Iron Head 37 → 25, Sacred Sword 42 → 31, Swords Dance 49 → 37, Quick Guard 55 → 42, Work Up 61 → 49, Close Combat 73 → 1/61 |
| Terrakion | none | none | Double Kick 7 → 1, Smack Down 13 → 1, Take Down 19 → 7, Helping Hand 25 → 13, Retaliate 31 → 19, Rock Slide 37 → 25, Sacred Sword 42 → 31, Swords Dance 49 → 37, Quick Guard 55 → 42, Work Up 61 → 49, Stone Edge 67 → 55, Close Combat 73 → 1/61 |
| Virizion | none | none | Double Kick 7 → 1, Magical Leaf 13 → 1, Take Down 19 → 7, Helping Hand 25 → 13, Retaliate 31 → 19, Giga Drain 37 → 25, Sacred Sword 42 → 31, Swords Dance 49 → 37, Quick Guard 55 → 42, Work Up 61 → 49, Leaf Blade 67 → 1/55, Close Combat 73 → 1/61 |
| Tornadus (incarnate) | none | none | Swagger 7 → 1, Bite 13 → 7, Revenge 19 → 13, Air Cutter 25 → 19, Extrasensory 31 → 25, Agility 37 → 31, Air Slash 43 → 37, Crunch 49 → 43, Tailwind 55 → 49, Rain Dance 61 → 55, Hurricane 67 → 1/61, Dark Pulse 73 → 67, Hammer Arm 79 → 1/73, Thrash 85 → 1/79 |
| Tornadus (therian) | none | none | Swagger 7 → 1, Bite 13 → 7, Revenge 19 → 13, Air Cutter 25 → 19, Extrasensory 31 → 25, Agility 37 → 31, Air Slash 43 → 37, Crunch 49 → 43, Tailwind 55 → 49, Rain Dance 61 → 55, Hurricane 67 → 1/61, Dark Pulse 73 → 67, Hammer Arm 79 → 1/73, Thrash 85 → 1/79 |
| Thundurus (incarnate) | none | none | Swagger 7 → 1, Bite 13 → 7, Revenge 19 → 13, Shock Wave 25 → 19, Heal Block 31 → 25, Agility 37 → 31, Discharge 43 → 37, Crunch 49 → 43, Charge 55 → 49, Nasty Plot 61 → 1/55, Thunder 67 → 61, Dark Pulse 73 → 67, Hammer Arm 79 → 1/73, Thrash 85 → 1/79 |
| Thundurus (therian) | none | none | Swagger 7 → 1, Bite 13 → 7, Revenge 19 → 13, Shock Wave 25 → 19, Heal Block 31 → 25, Agility 37 → 31, Discharge 43 → 37, Crunch 49 → 43, Charge 55 → 49, Nasty Plot 61 → 1/55, Thunder 67 → 61, Dark Pulse 73 → 67, Hammer Arm 79 → 1/73, Thrash 85 → 1/79 |
| Reshiram | none | Noble Roar 64 | Imprison 8/64 → 8 |
| Zekrom | none | Noble Roar 64 | Imprison 8/64 → 8 |
| Landorus (incarnate) | none | none | Imprison 7 → 1, Punishment 13 → 7, Bulldoze 19 → 13, Rock Throw 25 → 19, Extrasensory 31 → 25, Swords Dance 37 → 31, Earth Power 43 → 37, Rock Slide 49 → 43, Earthquake 55 → 49, Sandstorm 61 → 55, Fissure 67 → 1/61, Stone Edge 73 → 67, Hammer Arm 79 → 1/73, Outrage 85 → 1/79 |
| Landorus (therian) | none | none | Imprison 7 → 1, Punishment 13 → 7, Bulldoze 19 → 13, Rock Throw 25 → 19, Extrasensory 31 → 25, Swords Dance 37 → 31, Earth Power 43 → 37, Rock Slide 49 → 43, Earthquake 55 → 49, Sandstorm 61 → 55, Fissure 67 → 1/61, Stone Edge 73 → 67, Hammer Arm 79 → 1/73, Outrage 85 → 1/79 |
| Kyurem | none | Noble Roar 64 | Imprison 8/64 → 8 |
| Kyurem (white) | none | Noble Roar 64 | Imprison 8/64 → 8 |
| Kyurem (black) | none | Noble Roar 64 | Imprison 8/64 → 8 |
| Keldeo (ordinary) | Secret Sword 55 | Quick Guard 55 | Double Kick 7 → 1/7, Bubble Beam 13 → 1/13 |
| Meloetta (aria) | none | none | Quick Attack 6 → 1/6, Confusion 11 → 1/11, Sing 16 → 1/16 |
| Meloetta (pirouette) | none | none | Quick Attack 6 → 1/6, Confusion 11 → 1/11, Sing 16 → 1/16 |
| Genesect | none | Fell Stinger 1, Self-Destruct 77 | none |
| Chespin | Tackle 1, Mud-Slap 5, Razor Leaf 14, Bulldoze 18/27 | Pin Missile 18, Take Down 27 | Vine Whip 5 → 1/5, Bite 10 → 11, Mud Shot 12/35 → 35, Leech Seed 16 → 15 |
| Quilladin | Tackle 1, Mud-Slap 10, Razor Leaf 14, Bulldoze 18, Dig 39, Focus Energy 44 | Mud Shot 39, Bulk Up 44 | Vine Whip 5 → 1/5, Bite 12 → 11, Leech Seed 16 → 15, Pin Missile 21 → 19, Seed Bomb 25 → 35, Take Down 30 → 29, Needle Arm 35 → 1, Wood Hammer 55 → 56 |
| Chesnaught | Brick Break 1, Focus Energy 1/43, Mud-Slap 10, Razor Leaf 14, Protect 36, Dig 38, Spikes 41, `DISPAROESPINA` 45, Super Fang 48, Drill Run 50, Synthesis 52, Leaf Storm 55, Thousand Arrows 60, Stealth Rock 70, Grassy Terrain 75, `GEORRAFAGA` 80, Agility 85 | Belly Drum 1, Hammer Arm 1/72, Spiky Shield 1, Mud Shot 41, Bulk Up 48, Body Slam 54, Pain Split 60, Wood Hammer 66, Giga Impact 78 | Vine Whip 5 → 1/5, Rollout 8 → 1/8, Bite 12 → 11, Leech Seed 16 → 15, Pin Missile 20 → 19, Seed Bomb 26 → 35, Take Down 30 → 29, Needle Arm 35 → 1 |
| Fennekin | Bite 5, Swift 11, Nuzzle 13, Shock Wave 18 | Psybeam 17 | Howl 8 → 11, Flame Charge 15 → 14 |
| Braixen | Bite 7, Swift 9, Nuzzle 13, Shock Wave 18, Incinerate 20, Thunder Fang 25, Fire Fang 27, Fire Punch 34, Thunder Punch 38, Wild Charge 48, Blaze Kick 53 | Flame Charge 14, Psybeam 18, Lucky Chant 28, Psyshock 36, Psychic 49, Magic Room 56 | Ember 5 → 1/5, Light Screen 30 → 31, Sunny Day 51 → 52, Fire Blast 55 → 59 |
| Delphox | Nuzzle 1, Quick Attack 1, Retaliate 1, Swords Dance 1, Shock Wave 18, Fire Fang 25, Thunder Fang 27, Slash 30, Fire Punch 34, Thunder Punch 36, Sacred Sword 42, `SABLEARDIENTE` 45, Fury Cutter 48, Zing Zap 51, Thunderclap 58, Knock Off 69, Flare Blitz 75, `LANZARELAMPAGO` 80, Wild Charge 85 | Future Sight 1/80, Mystical Fire 1, Role Play 1, Shadow Ball 1, Switcheroo 1, Psybeam 18, Lucky Chant 28, Light Screen 31, Psyshock 38, Flamethrower 45, Will-O-Wisp 51, Psychic 57, Magic Room 68 | Ember 5 → 1/5, Howl 11 → 1/11, Sunny Day 55 → 62, Fire Blast 61 → 74 |
| Froakie | Psywave 5, Confusion 10, Echoed Voice 12, Psybeam 18, Hypnosis 20, Snarl 25, Confuse Ray 29, Extrasensory 35, Trick Room 43 | Quick Attack 8, Smokescreen 18, Round 21, Fling 25, Smack Down 29, Substitute 35, Double Team 43 | Lick 8 → 10 |
| Frogadier | Psywave 8, Confusion 12, Psybeam 18, Hypnosis 20, Snarl 28, Confuse Ray 33, Extrasensory 36, Future Sight 38, Water Pledge 40, Trick Room 48 | Quick Attack 8, Smokescreen 19, Fling 28, Smack Down 33, Substitute 40, Double Team 50 | Bubble 5 → 1/5, Bounce 44 → 45, Hydro Pump 55 → 56 |
| Greninja | Trick 1, Water Gun 1, Psywave 8, Confusion 12, Psybeam 17, Psych Up 20, Hypnosis 23, Snarl 28, Confuse Ray 32, Future Sight 38/75, Water Pledge 40, Stored Power 43, `TRUCOHUEVO` 45, Psychic 48, Calm Mind 50, Rain Dance 52, Perish Song 65, Trick Room 70, `CONDENADEMAGO` 80, Expanding Force 85 | Mat Block 1, Night Slash 1/77, Quick Attack 1/8, Water Shuriken 1, Smokescreen 19, Shadow Sneak 23, Spikes 28, Feint Attack 33, Substitute 42, Double Team 56 | Bubble 5 → 1/5, Extrasensory 36 → 49, Haze 56 → 1/70, Hydro Pump 60 → 68 |
| Greninja (ash) | Trick 1, Water Gun 1, Psywave 8, Confusion 12, Psybeam 17, Psych Up 20, Hypnosis 23, Snarl 28, Confuse Ray 32, Future Sight 38/75, Water Pledge 40, Stored Power 43, `TRUCOHUEVO` 45, Psychic 48, Calm Mind 50, Rain Dance 52, Perish Song 65, Trick Room 70, `CONDENADEMAGO` 80, Expanding Force 85 | Mat Block 1, Night Slash 1/77, Quick Attack 1/8, Water Shuriken 1, Smokescreen 19, Shadow Sneak 23, Spikes 28, Feint Attack 33, Substitute 42, Double Team 56 | Bubble 5 → 1/5, Extrasensory 36 → 49, Haze 56 → 1/70, Hydro Pump 60 → 68 |
| Bunnelby | Bulldoze 33 | Double Slap 10, Dig 33 | Double Kick 10/20 → 20 |
| Diggersby | Return 1, Body Slam 26 | Rototiller 1, Double Slap 13, Odor Sleuth 27, Dig 37 | Bulldoze 1/37 → 1, Double Kick 20 → 21, Flail 31 → 32, Bounce 42 → 43, Facade 53 → 54 |
| Fletchling | Bullet Seed 29 | Natural Gift 29 | none |
| Fletchinder | Bullet Seed 31 | Natural Gift 31 | Quick Attack 6 → 1/6, Ember 17 → 1 |
| Talonflame | Bullet Seed 31 | Natural Gift 31 | Quick Attack 6 → 1/6, Peck 10 → 1/10, Ember 17 → 1 |
| Scatterbug (icy-snow) | none | none | Bug Bite 8 → 15 |
| Spewpa (icy-snow) | Struggle Bug 12 | none | Protect 9 → 1 |
| Vivillon (meadow) | Bug Bite 1, Silver Wind 21, Air Slash 28 | Powder 1/55, Supersonic 21 | Light Screen 1 → 12, Struggle Bug 12 → 1, Bug Buzz 35/55 → 35 |
| Litleo | Swift 20, Snarl 23 | Noble Roar 15, Take Down 20, Fire Fang 23 | Headbutt 12 → 11, Incinerate 15/46 → 46 |
| Pyroar (male) | Snarl 15, Swift 20, Boomburst 48, Fire Blast 51 | Headbutt 11, Take Down 20, Echoed Voice 33 | Ember 5 → 1/5, Work Up 8 → 1/8, Incinerate 11 → 51, Hyper Voice 33 → 48, Noble Roar 35 → 15, Crunch 42/57 → 42, Overheat 64 → 57 |
| Flabébé (red) | Return 24/37 | Grassy Terrain 24, Misty Terrain 37 | none |
| Floette (red) | Draining Kiss 25, Return 43 | none | Fairy Wind 6 → 1/6, Grassy Terrain 23 → 27, Magical Leaf 27 → 25, Misty Terrain 30 → 43 |
| Florges (red) | Camouflage 1, Return 1, Giga Drain 35, Hyper Voice 45, Fleur Cannon 50 | Flower Shield 1 | Moonblast 1/40 → 1, Misty Terrain 30 → 1 |
| Skiddo | Grassy Terrain 32 | none | Horn Leech 22/42 → 42, Take Down 24 → 22 |
| Gogoat | Grassy Terrain 32, Raging Bull 44 | none | Aerial Ace 1/65 → 1, Vine Whip 7 → 1/7, Tail Whip 9 → 1/9, Horn Leech 22/47 → 47, Take Down 24 → 22, Earthquake 60 → 1 |
| Pancham | Aerial Ace 45 | Parting Shot 45 | Arm Thrust 10 → 7, Work Up 11 → 10 |
| Pangoro | Power Trip 32, Aerial Ace 48, Wicked Blow 60 | Bullet Punch 1, Body Slam 35 | Hammer Arm 1/57 → 1/70, Arm Thrust 7 → 1/7, Work Up 10 → 1/10, Parting Shot 35 → 48, Low Sweep 70 → 1/57 |
| Furfrou (natural) | none | Baby-Doll Eyes 9 | Charm 9/38 → 38 |
| Espurr | Amnesia 13 | none | Light Screen 15 → 13 |
| Meowstic (male) | Amnesia 13, Psychic Terrain 35, Shadow Ball 38, `CHOQUEMENTAL` 45, Expanding Force 50, Psystrike 53, Psycho Boost 60 | Reflect 35, Imprison 45 | Quick Guard 1 → 1/53, Covet 5 → 1/5, Confusion 9 → 1/9, Light Screen 15 → 13, Misty Terrain 30 → 50 |
| Meowstic (female) | Helping Hand 1, Mean Look 1, Quick Guard 1, Amnesia 13, Charm 28, Misty Terrain 30, Miracle Eye 31, Psychic Terrain 35, `CHOQUEMENTAL` 45, Expanding Force 50, Psystrike 53, Psycho Boost 60 | Magical Leaf 1, Me First 1, Stored Power 1/53, Charge Beam 28, Extrasensory 35, Signal Beam 45, Future Sight 50 | Covet 5 → 1/5, Confusion 9 → 1/9, Light Screen 15 → 13, Shadow Ball 38 → 31 |
| Honedge | Scratch 1 | Swords Dance 1 | none |
| Doublade | none | none | Fury Cutter 5 → 1/5, Swords Dance 55 → 1 |
| Aegislash (shield) | Destiny Bond 30 | none | Shadow Sneak 8 → 1, Night Slash 15 → 1, Power Trick 20 → 1, Aerial Ace 25 → 1, Slash 28 → 1, Iron Defense 35 → 1, Sacred Sword 40 → 1, Iron Head 45 → 1, Swords Dance 50 → 1, Head Smash 55 → 1 |
| Aegislash (blade) | Destiny Bond 30 | none | Shadow Sneak 8 → 1, Night Slash 15 → 1, Power Trick 20 → 1, Aerial Ace 25 → 1, Slash 28 → 1, Iron Defense 35 → 1, Sacred Sword 40 → 1, Iron Head 45 → 1, Swords Dance 50 → 1, Head Smash 55 → 1 |
| Spritzee | Misty Explosion 42 | Misty Terrain 42 | none |
| Aromatisse | Protect 1, Wish 1, Misty Explosion 42 | Aromatic Mist 1 | Sweet Kiss 6 → 1/6, Odor Sleuth 8 → 1/8, Misty Terrain 33 → 42 |
| Swirlix | Growl 8, Misty Explosion 38, Amnesia 58 | Play Nice 8, Light Screen 58 | none |
| Slurpuff | Belly Drum 1/43, Growl 8, Sticky Web 34, Misty Explosion 38, Amnesia 58 | Play Nice 1/8, Light Screen 58 | Fairy Wind 5 → 1/5 |
| Inkay | Acid Armor 4, Destiny Bond 15, Amnesia 31 | Reflect 4, Topsy-Turvy 15, Light Screen 31 | none |
| Malamar | Acid Armor 4, Destiny Bond 15, Amnesia 31, Aqua Cutter 43, Kowtow Cleave 55 | Reflect 1/4, Topsy-Turvy 15, Light Screen 31, Slash 43 | Superpower 1/48 → 48 |
| Binacle | Salt Cure 30 | none | none |
| Barbaracle | Salt Cure 30, Aqua Cutter 35, Surging Strikes 65 | none | Skull Bash 1 → 1/65, Water Gun 4 → 1/4 |
| Skrelp | Scratch 5 | Feint Attack 5 | none |
| Dragalge | Scratch 5 | Feint Attack 1/5 | Twister 1/67 → 1 |
| Clauncher | Snipe Shot 36 | none | none |
| Clawitzer | Snipe Shot 36, Focus Blast 42 | Smack Down 42 | Aura Sphere 1/67 → 1, Dark Pulse 1/57 → 1, Dragon Pulse 1/63 → 1, Water Sport 7 → 1/7, Vise Grip 9 → 1/9, Aqua Jet 47 → 49, Muddy Water 53 → 57 |
| Helioptile | Rising Voltage 38 | Bulldoze 35, Electrify 45 | Razor Wind 22/35 → 22, Thunder Wave 31/45 → 31 |
| Heliolisk | Thunder Shock 1, Thunder Wave 1, Electric Terrain 30, Rising Voltage 38, Overdrive 45, Electro Shot 55 | Electrify 1 | Razor Wind 1/35 → 1, Thunder 1/40 → 1, Eerie Impulse 50 → 1 |
| Tyrunt | none | Bide 12 | Tackle 1/12 → 1 |
| Tyrantrum | none | Bide 12 | Tackle 1/12 → 1, Roar 6 → 1/6, Stomp 10 → 1/10, Rock Slide 68 → 1, Giga Impact 75 → 68 |
| Aurorus | Power Gem 43, Aurora Veil 50, Meteor Beam 63 | Nature Power 43, Light Screen 50, Hyper Beam 63 | Freeze-Dry 1/77 → 1, Thunder Wave 5 → 1/5, Rock Throw 10 → 1/10 |
| Sylveon | Return 29, Calm Mind 41, Mystical Fire 45, Misty Explosion 50 | Baby-Doll Eyes 9, Last Resort 41, Psych Up 45 | Fairy Wind 9 → 1, Misty Terrain 35 → 29 |
| Hawlucha | Knock Off 24, Baton Pass 28, Dual Wingbeat 55 | Fling 24, Sky Drop 55 | Flying Press 38 → 28 |
| Dedenne | Rising Voltage 37, Nasty Plot 39, Dazzling Gleam 42, Tri Attack 50 | Entrainment 39, Play Rough 42, Discharge 50 | none |
| Carbink | Misty Explosion 35, Meteor Beam 55, Diamond Storm 60, Make It Rain 65 | Flail 35, Safeguard 70 | Light Screen 70 → 60 |
| Goomy | none | Bide 13 | Tackle 1/13 → 1 |
| Sliggoo | none | Bide 13 | Tackle 1/13 → 1, Absorb 5 → 1/5 |
| Goodra | Tearful Look 1, Steel Beam 68 | Bide 13 | Outrage 1/63 → 1/55, Tackle 1/13 → 1, Absorb 5 → 1/5, Protect 9 → 1/9, Aqua Tail 50 → 1, Power Whip 55 → 50 |
| Klefki | Misty Terrain 1, Thunder Wave 1/23, Make It Rain 55 | Fairy Lock 1, Crafty Shield 23, Heal Block 50 | Spikes 15/50 → 15 |
| Phantump | Vine Whip 19, Shadow Claw 35 | Feint Attack 19 | Forest’s Curse 33 → 35 |
| Trevenant | Vine Whip 19, Skitter Smack 37, Grassy Glide 42, Poltergeist 60 | Feint Attack 19 | Horn Leech 1/62 → 1/54, Astonish 5 → 1/5, Growth 8 → 1/8, Forest’s Curse 33 → 35, Shadow Claw 35/55 → 1 |
| Pumpkaboo (average) | Will-O-Wisp 6 | none | Trick 1/23 → 1, Trick-or-Treat 32 → 6/23/40, Seed Bomb 40/48 → 48 |
| Pumpkaboo (small) | Will-O-Wisp 6 | none | Trick 1/23 → 1, Trick-or-Treat 32 → 6/23/40, Seed Bomb 40/48 → 48 |
| Pumpkaboo (large) | Will-O-Wisp 6 | none | Trick 1/23 → 1, Trick-or-Treat 32 → 6/23/40, Seed Bomb 40/48 → 48 |
| Pumpkaboo (super) | Will-O-Wisp 6 | none | Trick 1/23 → 1, Trick-or-Treat 32 → 6/23/40, Seed Bomb 40/48 → 48 |
| Gourgeist (average) | Grassy Glide 1, Will-O-Wisp 6, Poltergeist 45, Infernal Parade 52 | none | Explosion 1/75 → 1/70, Scary Face 4 → 1/4, Seed Bomb 23/40/48/63 → 48, Trick-or-Treat 32 → 6/23/40/63, Shadow Ball 36/70 → 36 |
| Gourgeist (small) | Grassy Glide 1, Will-O-Wisp 6, Poltergeist 45, Infernal Parade 52 | none | Explosion 1/75 → 1/70, Scary Face 4 → 1/4, Seed Bomb 23/40/48/63 → 48, Trick-or-Treat 32 → 6/23/40/63, Shadow Ball 36/70 → 36 |
| Gourgeist (large) | Grassy Glide 1, Will-O-Wisp 6, Poltergeist 45, Infernal Parade 52 | none | Explosion 1/75 → 1/70, Scary Face 4 → 1/4, Seed Bomb 23/40/48/63 → 48, Trick-or-Treat 32 → 6/23/40/63, Shadow Ball 36/70 → 36 |
| Gourgeist (super) | Grassy Glide 1, Will-O-Wisp 6, Poltergeist 45, Infernal Parade 52 | none | Explosion 1/75 → 1/70, Scary Face 4 → 1/4, Seed Bomb 23/40/48/63 → 48, Trick-or-Treat 32 → 6/23/40/63, Shadow Ball 36/70 → 36 |
| Avalugg | Body Press 40, Ice Hammer 46, Mountain Gale 54, Icicle Crash 56, `ROMPEHIELOS` 60, Aurora Veil 63 | Body Slam 1, Wide Guard 1, Blizzard 46, Double-Edge 56 | Skull Bash 1 → 1/60, Powder Snow 5 → 1/5 |
| Noibat | Leech Life 5 | Absorb 5 | none |
| Noivern | Leech Life 5, Overdrive 40 | Absorb 1/5, Whirlwind 40 | none |
| Xerneas (neutral) | Quiver Dance 26, Return 63 | Geomancy 26, Misty Terrain 63 | none |
| Zygarde (50) | Thousand Arrows 1, Earth Power 26, Dragon Dance 72, Extreme Speed 88, `NIHILLIGHT` 100 | Dig 10, Land’s Wrath 26 | Bulldoze 1/10 → 1, Coil 80 → 72, Outrage 93 → 80 |
| Zygarde (10) | Thousand Arrows 1, Earth Power 26, Dragon Dance 72, Extreme Speed 88, `NIHILLIGHT` 100 | Dig 10, Land’s Wrath 26 | Bulldoze 1/10 → 1, Coil 80 → 72, Outrage 93 → 80 |
| Diancie | none | Power Gem 40 | Rock Throw 5 → 1, Sharpen 8 → 5, Smack Down 12 → 8, Reflect 18 → 12, Stealth Rock 21 → 18, Guard Split 27 → 21, Ancient Power 31 → 27, Flail 35 → 31, Skill Swap 40 → 35 |
| Diancie (mega) | none | Power Gem 40 | Rock Throw 5 → 1, Sharpen 8 → 5, Smack Down 12 → 8, Reflect 18 → 12, Stealth Rock 21 → 18, Guard Split 27 → 21, Ancient Power 31 → 27, Flail 35 → 31, Skill Swap 40 → 35 |
| Hoopa (confined) | Psyshock 85 | Ally Switch 1, Hyperspace Hole 1/85 | Psychic 1/75 → 75 |
| Hoopa (unbound) | nil (a move Z lacks) 1/85 | Hyperspace Fury 1/85 | none |
| Volcanion | Fire Blast 1/76 | Steam Eruption 1/85, Explosion 76 | none |
| Rowlet | Vine Whip 1 | Leafage 1, Ominous Wind 16 | Razor Leaf 15 → 14 |
| Dartrix | Vine Whip 1 | Leafage 1, Ominous Wind 16, Fury Attack 33 | Razor Leaf 15 → 14, Leaf Blade 33/42 → 42 |
| Decidueye | Grassy Glide 1, Shadow Claw 1, Vine Whip 1, Skitter Smack 40, Poltergeist 52, Triple Arrows 65 | Leaf Storm 1, Leafage 1, Phantom Force 1, Shadow Sneak 1, Ominous Wind 16 | Razor Leaf 15 → 14, Spirit Shackle 36/45 → 1, Leaf Blade 42 → 44 |
| Litten | none | Double Kick 16 | Fire Fang 15 → 14 |
| Torracat | Crunch 33 | Double Kick 16, Fury Swipes 33 | Growl 4 → 1/4, Fire Fang 15 → 14 |
| Incineroar | Fake Out 1, Night Slash 1, Payback 1, Power Trip 40, Parting Shot 46 | Throat Chop 1, Double Kick 16 | Lick 8 → 1/8, Fire Fang 15 → 14, Darkest Lariat 36 → 1 |
| Popplio | Charm 11, Return 46 | Baby-Doll Eyes 11, Icy Wind 16, Misty Terrain 46 | Aqua Jet 15 → 14 |
| Brionne | Charm 11, Draining Kiss 22, Brine 33, Return 55 | Baby-Doll Eyes 11, Icy Wind 16, Double Slap 33, Misty Terrain 55 | Aqua Jet 15 → 14 |
| Primarina | Brine 1, Charm 11, Misty Explosion 42, Strange Steam 49, Return 60 | Sparkling Aria 1, Baby-Doll Eyes 11, Icy Wind 16, Captivate 49 | Aqua Jet 15 → 14, Misty Terrain 40 → 60 |
| Pikipek | none | Rock Smash 9 | none |
| Trumbeak | none | Rock Smash 1/9 | none |
| Toucannon | Brave Bird 1, Hyper Drill 38 | Beak Blast 1, Rock Smash 1/9 | none |
| Yungoos | none | Bide 16 | Tackle 1/16 → 1 |
| Gumshoos | none | Bide 16 | Tackle 1/16 → 1, Leer 3 → 1/3, Pursuit 7 → 1/7, Sand Attack 10 → 1/10 |
| Grubbin | Thunder Wave 28, Sticky Web 30 | Dig 28 | none |
| Charjabug | Sticky Web 34, Thunder Wave 37, Zap Cannon 49, Energy Ball 54 | Dig 37, Iron Defense 49 | String Shot 4 → 1/4, Mud-Slap 7 → 1/7, Bite 10 → 1/10 |
| Vikavolt | Sticky Web 35, Discharge 37, Rising Voltage 45, Eerie Impulse 53, Electro Shot 60 | Dig 37 | Bug Buzz 33 → 31 |
| Crabominable | Jet Punch 35, Hammer Arm 49, Surging Strikes 55 | Close Combat 49 | Ice Punch 1/37 → 1, Rock Smash 5 → 1/5, Leer 9 → 1/9, Pursuit 13 → 1/13, Ice Hammer 40 → 37 |
| Oricorio (baile) | Flamethrower 33, Fire Blast 46, Quiver Dance 55 | Captivate 33, Revelation Dance 40, Agility 46 | Teeter Dance 26/40 → 26 |
| Cutiefly | Sticky Web 33 | none | none |
| Ribombee | Sticky Web 32/62, Moonblast 56 | none | Fairy Wind 4 → 1/4, Stun Spore 7 → 1/7, Struggle Bug 10 → 1/10, Pollen Puff 25 → 1 |
| Lycanroc (midday) | Nasty Plot 1, Rock Smash 1, Dark Pulse 40, Power Gem 45, Earth Power 55 | Rock Climb 45 | Sand Attack 4 → 1/4, Bite 7 → 1/7, Accelerock 25 → 1 |
| Lycanroc (midnight) | Nasty Plot 1, Quick Attack 1, Quick Guard 1, Rock Smash 1, Accelerock 25, Dark Pulse 40, Power Gem 45, Earth Power 55 | Counter 1, Reversal 1, Taunt 1, Rock Climb 45 | Sand Attack 4 → 1/4, Bite 7 → 1/7 |
| Wishiwashi (solo) | Fake Tears 22 | Tearful Look 22 | none |
| Mareanie | Sludge Bomb 41, Aqua Tail 49 | Venom Drench 41, Liquidation 49 | none |
| Toxapex | Protect 1, Sludge Bomb 44, Haze 55, Aqua Tail 58 | Baneful Bunker 1 | Peck 5 → 1/5, Bite 9 → 1/9, Toxic Spikes 13 → 1/13, Liquidation 35 → 58, Venom Drench 40 → 44 |
| Mudbray | Return 8, Tackle 22 | Rototiller 8, Bide 22, High Horsepower 24 | Bulldoze 10/24 → 10 |
| Mudsdale | Return 8, Tackle 22, Body Press 40, Headlong Rush 52 | Rototiller 1/8, Bide 22 | Mud Sport 3 → 1/3, Bulldoze 10/24 → 1/10, High Horsepower 28 → 24, Earthquake 42 → 47, Counter 48 → 42 |
| Dewpider | Sticky Web 35, Aqua Tail 45 | Infestation 5, Lunge 37, Liquidation 45 | Bug Bite 5/13/37 → 13 |
| Araquanid | Aqua Cutter 33, Sticky Web 35 | none | Bug Bite 5/13/45 → 1/13, Spider Web 8 → 1/8, Infestation 28 → 1/5, Lunge 40 → 45, Liquidation 50 → 57, Leech Life 57 → 33 |
| Fomantis | Vine Whip 5, Leech Life 37 | Leafage 5, Sweet Scent 37 | none |
| Lurantis | Grassy Glide 1, Vine Whip 5, `ATRAPAMOSCAS` 32, Leech Life 40, Flower Trick 43 | Leafage 1/5, Night Slash 1, Slash 32, Sweet Scent 40 | Razor Leaf 10 → 1/10, Growth 14 → 1/14, Leaf Blade 23/47 → 23, Solar Blade 36 → 47 |
| Morelull | Fairy Wind 13, Draining Kiss 22, Bulk Up 32 | Ingrain 22, Strength Sap 32, Spotlight 46 | none |
| Shiinotic | Draining Kiss 22 | Ingrain 1/22, Spotlight 53 | Astonish 4 → 1/4, Flash 8 → 1/8 |
| Salandit | Poison Fang 16, Sludge Bomb 45 | Smog 16, Venom Drench 45 | Toxic 13 → 29, Dragon Rage 29 → 13 |
| Salazzle | Strange Steam 42, Torch Song 48, Sludge Bomb 51, Fire Lash 60 | none | Ember 5 → 1/5, Sweet Scent 8 → 1/8, Venom Drench 36 → 51 |
| Stufful | Charm 10, Brick Break 14 | Bide 5, Baby-Doll Eyes 10, Brutal Swing 14 | Tackle 1/5 → 1 |
| Bewear | Charm 10, Brick Break 14 | Bind 1, Bide 5, Baby-Doll Eyes 10, Brutal Swing 14 | Tackle 1/5 → 1 |
| Bounsweet | Growl 5, Protect 33 | Play Nice 5, Aromatic Mist 33 | none |
| Steenee | Growl 5, Protect 33 | Play Nice 1/5, Aromatic Mist 33 | Rapid Spin 9 → 1/9, Razor Leaf 13 → 1/13 |
| Tsareena | Leaf Blade 1, Mega Kick 43 | Punishment 1, Aromatic Mist 33, Power Whip 53 | Swagger 5 → 1/5, Rapid Spin 9 → 1/9, Razor Leaf 13 → 1/13, Trop Kick 35 → 1, Captivate 38 → 37 |
| Comfey | Fairy Wind 1, Leaf Storm 37, Return 46 | Flower Shield 1, Natural Gift 22, Floral Healing 37 | Grassy Terrain 22 → 46 |
| Oranguru | Hyper Voice 50 | Instruct 32 | After You 1 → 4, Trick Room 1 → 50, Psychic 32/43 → 43 |
| Passimian | Knock Off 39 | Fling 39 | none |
| Golisopod | Scratch 13, Protect 34, Leech Life 36, Skitter Smack 39, Drill Run 41, X-Scissor 48, Kowtow Cleave 55 | Struggle Bug 1, Spite 13, Iron Defense 36, Pin Missile 41 | Bug Bite 1/10 → 10, Slash 1/21 → 21, Fury Cutter 4 → 1/4, Rock Smash 7 → 1/7, First Impression 30 → 1, Liquidation 44 → 48 |
| Sandygast | Recover 50 | Shore Up 50 | none |
| Palossand | Recover 54 | none | Astonish 5 → 1/5, Sand Attack 9 → 1/9, Shore Up 39 → 54 |
| Pyukumuku | Tackle 1 | Bide 1, Purify 21 | Toxic 21/45 → 45 |
| Silvally (normal) | Return 1/85 | Multi-Attack 1, Parting Shot 85 | none |
| Turtonator | Fire Blast 45 | Shell Trap 45 | none |
| Togedemaru | Fake Out 1, Hyper Fang 39, Protect 49, Volt Tackle 53, Double Iron Bash 57 | Fell Stinger 53 | Electric Terrain 27 → 37, Wild Charge 33/41 → 41, Spiky Shield 35 → 49, Zing Zap 37 → 33 |
| Mimikyu (disguised) | Disable 1 | Astonish 1, Copycat 1, Baby-Doll Eyes 10 | Charm 10/28 → 28 |
| Bruxish | Zen Headbutt 41, Psyshield Bash 50, Wave Crash 55 | none | Psychic Fangs 30 → 41 |
| Drampa | Growl 1, Bullet Seed 25 | Play Nice 1, Natural Gift 25 | none |
| Dhelmise | Grassy Glide 1, Snap Trap 9, Iron Head 32, Poltergeist 45 | Wrap 9, Anchor Shot 32, Slam 45 | none |
| Jangmo-o | Close Combat 45 | Bide 9, Noble Roar 45 | Tackle 1/9 → 1 |
| Hakamo-o | Arm Thrust 1, Scale Shot 45 | Bide 1/9, Noble Roar 48 | Tackle 1/9 → 1, Leer 5 → 1/5, Protect 13 → 1/13, Close Combat 48 → 63 |
| Kommo-o | Dragon Rush 1, Scale Shot 45 | Bide 1/9, Clanging Scales 1 | Tackle 1/9 → 1, Leer 5 → 1/5, Protect 13 → 1/13, Noble Roar 48 → 51, Close Combat 51 → 75 |
| Tapu Koko | Moonblast 43 | Electric Terrain 1, Nature’s Madness 43 | Wild Charge 1/32 → 32 |
| Tapu Lele | Protect 1, Psychic 1 | Aromatic Mist 1, Psychic Terrain 1, Nature’s Madness 43 | Moonblast 43/58 → 58 |
| Tapu Bulu | Return 1/38, Vine Whip 1, Moonblast 43 | Grassy Terrain 1, Leafage 1, Rototiller 38, Nature’s Madness 43 | none |
| Tapu Fini | Return 1 | Misty Terrain 1, Nature’s Madness 43 | Moonblast 1/43 → 1 |
| Cosmog | Psychic 23 | Teleport 23 | none |
| Cosmoem | Psychic 1 | Teleport 1 | none |
| Solgaleo | Psychic 1, Fire Blast 59 | Sunsteel Strike 1, Teleport 1, Noble Roar 59 | Iron Head 1/7 → 7 |
| Lunala | Psychic 1 | Moongeist Beam 1, Teleport 1 | Shadow Ball 1/23 → 23 |
| Nihilego | none | Venom Drench 53 | Venoshock 23/53 → 23 |
| Buzzwole | Bug Bite 1, Megahorn 53 | Fell Stinger 1, Lunge 53 | none |
| Pheromosa | Bug Bite 47, Blaze Kick 73 | Agility 37, Triple Kick 43, Lunge 47, Speed Swap 73 | none |
| Xurkitree | Thunder 53, Volt Switch 67 | Eerie Impulse 29, Electric Terrain 53, Ion Deluge 67 | none |
| Kartana | Focus Energy 29, Iron Head 59 | Laser Focus 29, Air Slash 59 | none |
| Guzzlord | Earthquake 31 | Brutal Swing 13, Stomping Tantrum 31 | Crunch 13/37 → 37 |
| Necrozma | Psychic 45, Psyshock 60, Psycho Boost 65, Dragon Pulse 70 | Photon Geyser 50, Wring Out 67, Prismatic Laser 73 | Slash 1 → 7, Stored Power 5 → 13, Confusion 10 → 1, Rock Blast 15 → 19, Night Slash 20 → 23, Gravity 25 → 31, Psycho Cut 30 → 37, Power Gem 35 → 43, Autotomize 40 → 47, Stealth Rock 50 → 53, Iron Defense 55 → 59 |
| Magearna | Pound 1 | Crafty Shield 1, Gear Up 1 | Iron Defense 1/57 → 57 |
| Marshadow | Shadow Ball 1, Disable 20, Shadow Claw 45 | Laser Focus 1, Copycat 20, Spectral Thief 45 | none |
| Poipole | none | Venom Drench 23, Fell Stinger 47 | Dragon Pulse 1/47 → 1, Poison Jab 23/37 → 37 |
| Naganadel | Bug Bite 47 | Venom Drench 23, Fell Stinger 47 | Poison Jab 23/37 → 37 |
| Blacephalon | Will-O-Wisp 59 | Mind Blown 59 | none |
| Zeraora | Outrage 40, Bounce 45, Iron Tail 50, Superpower 55, Night Slash 60, Thunder 65, Acrobatics 70 | Quick Attack 8, Quick Guard 40, Plasma Fists 43 | Fury Swipes 1 → 12, Hone Claws 1 → 5, Snarl 1 → 19, Volt Switch 1 → 15, Fake Out 5 → 22, Charge 10 → 26, Thunder Punch 15 → 29, Slash 20 → 33, Wild Charge 25 → 36, Close Combat 30 → 47, Discharge 35 → 50 |
| Meltan | none | none | Thunder Shock 1 → 27, Tail Whip 8 → 9, Headbutt 16 → 1, Thunder Wave 24 → 18, Acid Armor 32 → 36, Flash Cannon 40 → 45 |
| Melmetal | Fire Punch 1, Ice Punch 1, Brick Break 32, Iron Head 40, Discharge 64, Dynamic Punch 72 | Acid Armor 36, Flash Cannon 45 | Tail Whip 1 → 1/9, Thunder Shock 1 → 27, Thunder Wave 24 → 1/18, Mega Punch 48 → 54, Protect 56 → 63, Superpower 80 → 81, Double Iron Bash 88 → 72, Hyper Beam 96 → 90 |

## TMs and Tutors

| Species-form | Only in Z | Only official |
|--------------|-----------|---------------|
| Ivysaur | Earth Power | none |
| Venusaur | Earth Power | none |
| Venusaur (mega) | Earth Power | none |
| Squirtle | Echoed Voice | none |
| Wartortle | Echoed Voice | none |
| Blastoise | Echoed Voice | none |
| Blastoise (mega) | Echoed Voice | none |
| Butterfree | Fly, Work Up | Venoshock |
| Beedrill | Fly, Work Up | none |
| Beedrill (mega) | Fly, Work Up | none |
| Pidgeotto | Hyper Voice | none |
| Pidgeot | Hyper Voice | none |
| Pidgeot (mega) | Hyper Voice | none |
| Rattata | Bulldoze, Snarl | Icy Wind |
| Raticate | Bulldoze, Snarl | Icy Wind |
| Ekans | Work Up | none |
| Arbok | Work Up | none |
| Pikachu | Work Up | none |
| Raichu | Work Up | none |
| Raichu (alola) | Work Up | Calm Mind, Psychic, Psyshock, Reflect |
| Sandshrew | Work Up | none |
| Sandslash | Work Up | none |
| Sandslash (alola) | Earth Power, Rock Tomb, Sandstorm, Stone Edge | Aqua Tail, Blizzard, Hail, Ice Punch, Icy Wind, Iron Head |
| Nidoran♀ | Work Up | none |
| Nidorina | Bulldoze, Work Up | none |
| Nidoqueen | Work Up | none |
| Nidoran♂ | Work Up | none |
| Nidorino | Bulldoze, Work Up | none |
| Nidoking | Work Up | none |
| Vulpix | Bulldoze, Work Up | none |
| Ninetales | Blizzard, Bulldoze, Dazzling Gleam, Ice Beam, Work Up | none |
| Ninetales (alola) | Bulldoze, Energy Ball, Fire Blast, Flame Charge, Flamethrower, Heat Wave, Solar Beam, Sunny Day, Will-O-Wisp, Work Up | Aqua Tail, Hail, Icy Wind, Rain Dance |
| Zubat | Work Up | none |
| Golbat | Work Up | none |
| Oddish | Work Up | none |
| Gloom | Work Up | none |
| Vileplume | Work Up | none |
| Paras | Work Up | none |
| Parasect | Work Up | none |
| Venonat | Work Up | none |
| Venomoth | Dark Pulse, Fly, Shadow Ball, Shadow Claw, Work Up | none |
| Diglett | Work Up | none |
| Dugtrio | Work Up | none |
| Meowth | Flame Charge, Snarl | Icy Wind |
| Persian | Flame Charge, Snarl | Icy Wind |
| Psyduck | Bulldoze, Work Up | none |
| Golduck | Bulldoze, Work Up | none |
| Mankey | Drain Punch | none |
| Primeape | Drain Punch | none |
| Growlithe | Work Up | none |
| Arcanine | Work Up | none |
| Poliwag | Aqua Tail, Bulldoze, Work Up | none |
| Poliwhirl | Aqua Tail, Liquidation, Work Up | none |
| Poliwrath | Aqua Tail, Liquidation | none |
| Abra | Work Up | none |
| Kadabra | Rock Slide, Work Up | none |
| Alakazam | Rock Slide, Work Up | none |
| Alakazam (mega) | Rock Slide, Work Up | none |
| Bellsprout | Work Up | Poison Jab |
| Weepinbell | Work Up | Poison Jab |
| Victreebel | Work Up | Poison Jab |
| Tentacool | Aqua Tail, Work Up | none |
| Tentacruel | Aqua Tail, Work Up | none |
| Geodude | Work Up | none |
| Graveler | Work Up | none |
| Golem | Work Up | none |
| Golem (alola) | Work Up | Charge Beam, Echoed Voice, Shock Wave, Thunder, Thunderbolt, Volt Switch, Wild Charge |
| Ponyta | Work Up | none |
| Rapidash | Work Up | none |
| Slowpoke | Work Up | none |
| Slowbro | Liquidation, Work Up | none |
| Slowbro (mega) | Liquidation, Work Up | none |
| Magnemite | Work Up | none |
| Magneton | Work Up | none |
| Doduo | none | Swords Dance |
| Dodrio | none | Swords Dance |
| Seel | Work Up | none |
| Dewgong | Work Up | none |
| Grimer | Snarl, Work Up | none |
| Muk | Snarl, Work Up | none |
| Muk (alola) | Thunder, Thunderbolt, Work Up | Stone Edge |
| Shellder | Work Up | Liquidation |
| Cloyster | Work Up | none |
| Gastly | Work Up | Icy Wind |
| Haunter | Work Up | Icy Wind |
| Gengar | Work Up | Icy Wind |
| Gengar (mega) | none | Attract, Brick Break, Dark Pulse, Dazzling Gleam, Drain Punch, Dream Eater, Energy Ball, Facade, Fire Punch, Focus Blast, Giga Drain, Hidden Power, Ice Punch, Icy Wind, Payback, Poison Jab, Protect, Psychic, Rain Dance, Rest, Return, Shadow Ball, Shadow Claw, Sludge Bomb, Substitute, Sunny Day, Taunt, Thief, Thunder, Thunder Punch, Thunderbolt, Trick Room, Venoshock, Will-O-Wisp |
| Onix | Work Up | none |
| Drowzee | Work Up | none |
| Hypno | Work Up | none |
| Krabby | Work Up | Icy Wind, Liquidation |
| Kingler | Work Up | Icy Wind |
| Voltorb | Work Up | none |
| Electrode | Work Up | none |
| Exeggcute | Venoshock, Work Up | none |
| Exeggutor | Venoshock, Work Up | none |
| Exeggutor (alola) | Venoshock, Work Up | Brick Break, Bulldoze, Draco Meteor, Dragon Pulse, Earthquake, Flamethrower, Iron Head, Iron Tail, Superpower |
| Cubone | Work Up | Icy Wind |
| Marowak | Work Up | Icy Wind |
| Marowak (alola) | Work Up | Dark Pulse, Dream Eater, Flame Charge, Heat Wave, Icy Wind, Rain Dance, Shadow Ball, Thunder, Thunderbolt, Will-O-Wisp |
| Lickitung | none | Icy Wind |
| Koffing | Dazzling Gleam, Work Up | none |
| Weezing | Dazzling Gleam, Work Up | none |
| Rhyhorn | Work Up | Icy Wind |
| Rhydon | Work Up | Icy Wind |
| Chansey | none | Icy Wind |
| Tangela | Venoshock, Work Up | none |
| Kangaskhan | none | Icy Wind |
| Kangaskhan (mega) | none | Icy Wind |
| Horsea | Aqua Tail, Work Up | none |
| Seadra | Aqua Tail, Work Up | none |
| Goldeen | Work Up | none |
| Seaking | Liquidation, Work Up | none |
| Staryu | Aqua Tail, Work Up | none |
| Starmie | Aqua Tail, Work Up | none |
| Mr. Mime | Work Up | none |
| Scyther | Fly, Work Up | none |
| Jynx | Work Up | none |
| Electabuzz | Work Up | none |
| Magmar | Work Up | none |
| Pinsir | Work Up | none |
| Pinsir (mega) | Work Up | none |
| Tauros | none | Icy Wind |
| Gyarados | Work Up | Icy Wind |
| Gyarados (mega) | Work Up | Icy Wind |
| Lapras | Liquidation, Work Up | none |
| Vaporeon | Liquidation | none |
| Porygon | Work Up | Icy Wind |
| Omanyte | Aqua Tail, Work Up | none |
| Omastar | Aqua Tail, Work Up | none |
| Kabuto | Aqua Tail, Work Up | none |
| Kabutops | Work Up | none |
| Aerodactyl | Work Up | none |
| Aerodactyl (mega) | Work Up | none |
| Snorlax | none | Icy Wind |
| Articuno | Work Up | none |
| Zapdos | Work Up | none |
| Moltres | Work Up | none |
| Dratini | Work Up | none |
| Dragonair | Work Up | none |
| Dragonite | Work Up | none |
| Mewtwo | Work Up | Icy Wind |
| Mew | none | Icy Wind, Snarl |
| Meganium | Dazzling Gleam | none |
| Typhlosion | Shadow Ball | none |
| Hoothoot | Rock Slide | none |
| Noctowl | Rock Slide | none |
| Ledyba | Fly, Work Up | none |
| Ledian | Fly, Work Up | none |
| Spinarak | Payback, Work Up | none |
| Ariados | Payback, Work Up | Swords Dance |
| Crobat | Work Up | none |
| Chinchou | Aqua Tail, Work Up | none |
| Lanturn | Work Up | none |
| Pichu | Work Up | none |
| Cleffa | none | Icy Wind |
| Igglybuff | none | Icy Wind |
| Togepi | Dark Pulse | none |
| Togetic | Dark Pulse | none |
| Natu | Work Up | none |
| Xatu | Work Up | none |
| Mareep | Work Up | none |
| Flaaffy | Work Up | none |
| Ampharos | Work Up | none |
| Ampharos (mega) | Work Up | none |
| Bellossom | Work Up | none |
| Marill | Bulldoze | none |
| Sudowoodo | Work Up | none |
| Politoed | Aqua Tail, Liquidation, Work Up | none |
| Hoppip | Fly, Work Up | none |
| Skiploom | Fly, Work Up | none |
| Jumpluff | Fly, Work Up | none |
| Sunkern | Venoshock, Work Up | none |
| Sunflora | Venoshock, Work Up | none |
| Yanma | Fly, Work Up | none |
| Wooper | Poison Jab, Venoshock, Work Up | none |
| Quagsire | Liquidation, Poison Jab, Venoshock, Work Up | none |
| Murkrow | Work Up | Icy Wind |
| Slowking | Liquidation, Work Up | Icy Wind |
| Misdreavus | Work Up | Icy Wind |
| Unown (a) | none | Hidden Power |
| Pineco | Work Up | Venoshock |
| Forretress | Work Up | Venoshock |
| Dunsparce | Work Up | none |
| Gligar | Work Up | none |
| Steelix | Work Up | none |
| Steelix (mega) | Work Up | none |
| Qwilfish | Work Up | none |
| Scizor | Fly, Work Up | Venoshock |
| Scizor (mega) | Fly, Work Up | Venoshock |
| Shuckle | Work Up | none |
| Heracross | none | Venoshock |
| Heracross (mega) | none | Venoshock |
| Sneasel | Work Up | none |
| Slugma | Work Up | none |
| Magcargo | Flash Cannon, Work Up | none |
| Swinub | Work Up | none |
| Piloswine | Work Up | none |
| Corsola | Work Up | none |
| Remoraid | Aqua Tail, Work Up | none |
| Octillery | Aqua Tail, Liquidation, Venoshock, Work Up | none |
| Delibird | Dark Pulse, Payback, Poison Jab, Surf, Taunt, Work Up | none |
| Mantine | Work Up | Roost |
| Skarmory | Work Up | Icy Wind |
| Houndour | Work Up | none |
| Houndoom | Work Up | none |
| Houndoom (mega) | Work Up | none |
| Kingdra | Aqua Tail, Liquidation, Work Up | none |
| Phanpy | Work Up | none |
| Donphan | Work Up | none |
| Porygon2 | Work Up | Icy Wind |
| Smoochum | Work Up | none |
| Elekid | Work Up | none |
| Magby | Work Up | none |
| Miltank | none | Icy Wind |
| Blissey | none | Icy Wind |
| Raikou | Work Up | Snarl |
| Entei | Work Up | Snarl |
| Suicune | Aqua Tail, Liquidation, Work Up | Snarl |
| Larvitar | Work Up | Snarl |
| Pupitar | Work Up | Snarl |
| Tyranitar | Work Up | none |
| Tyranitar (mega) | Work Up | none |
| Lugia | Work Up | Icy Wind |
| Ho-Oh | Work Up | none |
| Celebi | Bulldoze, Earthquake, Rock Tomb, Work Up | none |
| Swampert | Liquidation | none |
| Swampert (mega) | Liquidation | none |
| Poochyena | Work Up | none |
| Mightyena | Work Up | none |
| Zigzagoon | Snarl | Icy Wind |
| Linoone | Snarl | Icy Wind |
| Beautifly | Fly, Work Up | Venoshock |
| Dustox | Fly, Work Up | none |
| Lotad | Work Up | none |
| Lombre | Aqua Tail, Work Up | none |
| Ludicolo | Aqua Tail, Work Up | none |
| Seedot | Work Up | none |
| Nuzleaf | Work Up | none |
| Shiftry | Work Up | Icy Wind |
| Wingull | Work Up | Liquidation |
| Pelipper | Work Up | none |
| Ralts | Work Up | none |
| Kirlia | Work Up | none |
| Gardevoir | Work Up | none |
| Gardevoir (mega) | Work Up | none |
| Surskit | Work Up | Icy Wind, Liquidation |
| Masquerain | Fly, Surf, Work Up | Icy Wind, Liquidation |
| Shroomish | Work Up | none |
| Slakoth | none | Icy Wind |
| Vigoroth | none | Icy Wind |
| Slaking | none | Icy Wind |
| Nincada | Work Up | none |
| Ninjask | Fly, Work Up | none |
| Shedinja | Work Up | none |
| Makuhita | Calm Mind, Light Screen, Psyshock, Reflect, Shadow Ball, Zen Headbutt | none |
| Hariyama | Calm Mind, Light Screen, Psyshock, Reflect, Shadow Ball, Zen Headbutt | none |
| Azurill | Aqua Tail | Icy Wind |
| Nosepass | Work Up | none |
| Skitty | none | Icy Wind |
| Delcatty | none | Icy Wind |
| Sableye | Bulldoze, Earthquake, Work Up | none |
| Sableye (mega) | Bulldoze, Earthquake, Work Up | none |
| Mawile | Venoshock, Work Up | Icy Wind |
| Aron | Work Up | none |
| Lairon | Work Up | none |
| Aggron | Work Up | Icy Wind |
| Aggron (mega) | Work Up | Icy Wind |
| Electrike | Work Up | none |
| Manectric | Work Up | none |
| Manectric (mega) | Work Up | none |
| Plusle | Work Up | none |
| Minun | Work Up | none |
| Volbeat | Work Up | none |
| Illumise | Work Up | none |
| Roselia | Work Up | none |
| Gulpin | Work Up | none |
| Swalot | Work Up | none |
| Carvanha | Aqua Tail, Work Up | none |
| Sharpedo | Aqua Tail, Work Up | none |
| Sharpedo (mega) | Aqua Tail, Work Up | none |
| Wailmer | Aqua Tail, Work Up | none |
| Wailord | Aqua Tail, Work Up | none |
| Numel | Liquidation, Surf, Work Up | none |
| Camerupt | Liquidation, Surf, Work Up | none |
| Camerupt (mega) | Liquidation, Surf, Work Up | none |
| Torkoal | Work Up | none |
| Spoink | Snarl, Work Up | Icy Wind |
| Grumpig | Snarl, Work Up | Icy Wind |
| Spinda | none | Icy Wind |
| Trapinch | Work Up | none |
| Vibrava | Work Up | none |
| Flygon | Work Up | none |
| Cacnea | Work Up | Venoshock |
| Cacturne | Work Up | Venoshock |
| Swablu | Charge Beam, Shock Wave, Thunderbolt, Work Up | none |
| Altaria | Charge Beam, Shock Wave, Thunderbolt, Work Up | none |
| Altaria (mega) | Charge Beam, Shock Wave, Thunderbolt, Work Up | none |
| Zangoose | none | Icy Wind |
| Seviper | Snarl, Work Up | Swords Dance |
| Lunatone | Fly, Work Up | Icy Wind |
| Solrock | Fly, Work Up | none |
| Barboach | Work Up | none |
| Whiscash | Liquidation, Work Up | none |
| Corphish | Aqua Tail, Work Up | none |
| Crawdaunt | Aqua Tail, Work Up | Snarl |
| Baltoy | Work Up | none |
| Claydol | Fly, Work Up | none |
| Lileep | Venoshock, Work Up | none |
| Cradily | Venoshock, Work Up | none |
| Anorith | Work Up | none |
| Armaldo | Work Up | none |
| Feebas | Aqua Tail, Work Up | none |
| Milotic | Work Up | none |
| Castform | none | Icy Wind |
| Castform (sunny) | none | Icy Wind |
| Castform (rainy) | none | Icy Wind |
| Castform (snowy) | none | Icy Wind |
| Kecleon | none | Icy Wind |
| Shuppet | Work Up | Icy Wind |
| Banette | Work Up | Icy Wind |
| Duskull | Work Up | Icy Wind |
| Dusclops | Work Up | Icy Wind |
| Tropius | Work Up | none |
| Chimecho | Work Up | Icy Wind |
| Absol | Work Up | none |
| Absol (mega) | Work Up | none |
| Snorunt | Work Up | none |
| Glalie | Fly, Work Up | none |
| Glalie (mega) | Fly, Work Up | none |
| Spheal | Work Up | none |
| Sealeo | Work Up | none |
| Walrein | Liquidation, Work Up | none |
| Clamperl | Aqua Tail, Work Up | none |
| Huntail | Work Up | none |
| Gorebyss | Work Up | none |
| Relicanth | Liquidation, Work Up | none |
| Luvdisc | Aqua Tail, Work Up | Liquidation |
| Bagon | Work Up | none |
| Shelgon | Work Up | none |
| Salamence | Work Up | none |
| Salamence (mega) | Work Up | none |
| Metang | Venoshock, Work Up | Icy Wind |
| Metagross | Work Up | Icy Wind |
| Metagross (mega) | Work Up | Icy Wind |
| Regirock | Work Up | none |
| Regice | Work Up | Icy Wind |
| Registeel | Work Up | none |
| Latias | Aqua Tail, Work Up | Icy Wind |
| Latios | Aqua Tail, Work Up | Icy Wind |
| Kyogre | Work Up | Icy Wind, Liquidation |
| Kyogre (primal) | Work Up | Icy Wind, Liquidation |
| Groudon | Work Up | none |
| Groudon (primal) | Work Up | none |
| Rayquaza | Work Up | Icy Wind |
| Rayquaza (mega) | Work Up | Icy Wind |
| Jirachi | Work Up | Icy Wind |
| Deoxys (normal) | Work Up | Icy Wind |
| Deoxys (attack) | Fire Punch, Ice Punch, Thunder Punch, Work Up | Superpower |
| Deoxys (defense) | Fire Punch, Ice Punch, Thunder Punch, Work Up | none |
| Deoxys (speed) | Work Up | none |
| Piplup | Aqua Tail | none |
| Prinplup | Aqua Tail | none |
| Empoleon | Aqua Tail | none |
| Bidoof | none | Icy Wind, Swords Dance |
| Bibarel | Ice Punch | Icy Wind, Swords Dance |
| Kricketune | Fly, Work Up | none |
| Shinx | Work Up | none |
| Luxio | Work Up | none |
| Luxray | Work Up | none |
| Budew | Work Up | none |
| Roserade | Work Up | none |
| Cranidos | Work Up | none |
| Rampardos | Work Up | none |
| Shieldon | Work Up | none |
| Bastiodon | Work Up | none |
| Wormadam (plant) | Work Up | Venoshock |
| Mothim (plant) | Work Up | Venoshock |
| Vespiquen | Fly, Work Up | none |
| Pachirisu | Work Up | none |
| Buizel | Work Up | none |
| Floatzel | Snarl, Work Up | none |
| Cherubi | Work Up | none |
| Cherrim (overcast) | Work Up | none |
| Shellos (west) | Work Up | none |
| Gastrodon (west) | Aqua Tail, Venoshock, Work Up | none |
| Drifloon | Work Up | none |
| Drifblim | Work Up | none |
| Mismagius | Work Up | Icy Wind |
| Honchkrow | Work Up | Icy Wind |
| Chingling | Work Up | Icy Wind |
| Stunky | Work Up | none |
| Skuntank | Work Up | none |
| Bronzor | Work Up | none |
| Bronzong | Work Up | none |
| Bonsly | Work Up | none |
| Mime Jr. | Work Up | Icy Wind |
| Happiny | none | Icy Wind |
| Spiritomb | Work Up | none |
| Gible | Work Up | none |
| Gabite | Work Up | none |
| Garchomp | Work Up | none |
| Garchomp (mega) | Work Up | none |
| Munchlax | none | Icy Wind |
| Hippopotas | Work Up | none |
| Hippowdon | Work Up | none |
| Skorupi | Work Up | none |
| Drapion | Work Up | none |
| Carnivine | Venoshock, Work Up | none |
| Finneon | Work Up | none |
| Lumineon | Work Up | none |
| Mantyke | Aqua Tail, Work Up | none |
| Snover | Surf, Work Up | none |
| Abomasnow | Surf, Work Up | none |
| Abomasnow (mega) | Surf, Work Up | none |
| Weavile | Work Up | none |
| Magnezone | Work Up | none |
| Lickilicky | none | Icy Wind |
| Rhyperior | Work Up | Icy Wind |
| Tangrowth | Venoshock, Work Up | none |
| Electivire | Work Up | none |
| Magmortar | Work Up | none |
| Togekiss | Dark Pulse | none |
| Yanmega | Fly, Work Up | none |
| Gliscor | Work Up | none |
| Mamoswine | Work Up | none |
| Porygon-Z | Work Up | Icy Wind |
| Probopass | Work Up | none |
| Dusknoir | Work Up | none |
| Froslass | Work Up | Will-O-Wisp |
| Rotom | Work Up | none |
| Rotom (heat) | Work Up | none |
| Rotom (wash) | Work Up | none |
| Rotom (frost) | Work Up | none |
| Rotom (fan) | Work Up | none |
| Rotom (mow) | Work Up | none |
| Uxie | Work Up | none |
| Mesprit | Work Up | none |
| Azelf | Work Up | none |
| Dialga | Work Up | none |
| Palkia | Work Up | Liquidation |
| Heatran | Work Up | none |
| Regigigas | Work Up | Hidden Power, Icy Wind |
| Giratina (altered) | Work Up | Icy Wind |
| Giratina (origin) | Work Up | Icy Wind |
| Cresselia | Work Up | Icy Wind |
| Phione | Aqua Tail, Work Up | Icy Wind, Liquidation |
| Manaphy | Aqua Tail, Work Up | Icy Wind, Liquidation |
| Darkrai | Venoshock, Work Up | Icy Wind, Snarl |
| Shaymin (land) | Work Up | none |
| Shaymin (sky) | Earth Power, Work Up | none |
| Arceus (normal) | Venoshock | Icy Wind, Liquidation, Snarl |
| Snivy | Dragon Pulse, Poison Jab, Psychic, Sludge Bomb | none |
| Servine | Dragon Pulse, Poison Jab, Psychic, Sludge Bomb | none |
| Serperior | Poison Jab, Psychic, Sludge Bomb | none |
| Samurott | Snarl | none |
| Lillipup | Bulldoze | none |
| Herdier | Bulldoze | none |
| Purrloin | Work Up | none |
| Liepard | Work Up | none |
| Pansage | Bulldoze | none |
| Simisage | Bulldoze | none |
| Pansear | Bulldoze | none |
| Simisear | Bulldoze | none |
| Panpour | Bulldoze | none |
| Simipour | Bulldoze | none |
| Munna | Work Up | none |
| Musharna | Work Up | none |
| Blitzle | Work Up | Low Kick |
| Zebstrika | Work Up | Low Kick |
| Roggenrola | Work Up | none |
| Boldore | Work Up | none |
| Gigalith | Work Up | none |
| Woobat | Work Up | none |
| Swoobat | Work Up | none |
| Drilbur | Work Up | none |
| Excadrill | Work Up | none |
| Timburr | Bulldoze | none |
| Gurdurr | Bulldoze | none |
| Tympole | Venoshock, Work Up | none |
| Palpitoad | Venoshock, Work Up | none |
| Seismitoad | Liquidation, Work Up | none |
| Sewaddle | Work Up | none |
| Swadloon | Work Up | none |
| Leavanny | Work Up | none |
| Venipede | Work Up | none |
| Whirlipede | Work Up | none |
| Scolipede | Work Up | none |
| Cottonee | Work Up | none |
| Whimsicott | Work Up | none |
| Petilil | Work Up | none |
| Lilligant | Brick Break, Dazzling Gleam, Drain Punch, Shadow Ball, Work Up | none |
| Basculin (red-striped) | Work Up | Icy Wind |
| Basculin (blue-striped) | Work Up | Icy Wind |
| Sandile | Work Up | none |
| Krokorok | Work Up | none |
| Krookodile | Work Up | none |
| Maractus | Work Up | none |
| Dwebble | Work Up | none |
| Crustle | Work Up | none |
| Sigilyph | Work Up | Icy Wind |
| Yamask | Work Up | none |
| Cofagrigus | Work Up | none |
| Tirtouga | Work Up | Liquidation |
| Carracosta | Work Up | none |
| Archen | Work Up | none |
| Archeops | Work Up | none |
| Trubbish | Work Up | none |
| Garbodor | Work Up | none |
| Zorua | Work Up | none |
| Zoroark | Work Up | none |
| Gothita | Work Up | none |
| Gothorita | Work Up | none |
| Gothitelle | Fire Blast, Flamethrower, Will-O-Wisp, Work Up | none |
| Solosis | Work Up | none |
| Duosion | Work Up | none |
| Reuniclus | Work Up | none |
| Ducklett | Work Up | Liquidation |
| Swanna | Work Up | Liquidation |
| Vanillite | Work Up | none |
| Vanillish | Work Up | none |
| Vanilluxe | Work Up | none |
| Emolga | Work Up | none |
| Karrablast | Work Up | none |
| Escavalier | Work Up | none |
| Foongus | Work Up | none |
| Amoonguss | Work Up | none |
| Frillish (male) | Aqua Tail, Work Up | none |
| Jellicent (male) | Aqua Tail, Work Up | none |
| Alomomola | Aqua Tail, Work Up | Liquidation |
| Joltik | Work Up | none |
| Galvantula | Work Up | none |
| Ferroseed | Work Up | none |
| Ferrothorn | Work Up | none |
| Klink | Work Up | none |
| Klang | Work Up | none |
| Klinklang | Work Up | none |
| Eelektrik | Work Up | none |
| Eelektross | Work Up | none |
| Elgyem | Work Up | none |
| Beheeyem | Work Up | none |
| Litwick | Work Up | none |
| Lampent | Work Up | none |
| Chandelure | Work Up | none |
| Axew | Work Up | none |
| Fraxure | Work Up | none |
| Haxorus | Work Up | none |
| Cubchoo | Work Up | none |
| Beartic | Liquidation, Work Up | none |
| Cryogonal | Work Up | none |
| Shelmet | Work Up | none |
| Accelgor | Work Up | none |
| Stunfisk | Venoshock, Work Up | none |
| Druddigon | Venoshock, Work Up | none |
| Golett | Work Up | Icy Wind |
| Golurk | Work Up | Icy Wind |
| Pawniard | Work Up | none |
| Bisharp | Work Up | none |
| Vullaby | Work Up | none |
| Mandibuzz | Work Up | none |
| Heatmor | Work Up | none |
| Durant | Work Up | none |
| Deino | Snarl | none |
| Zweilous | Snarl | none |
| Hydreigon | Snarl | none |
| Larvesta | Work Up | none |
| Volcarona | Work Up | none |
| Tornadus (incarnate) | Venoshock, Work Up | Icy Wind |
| Tornadus (therian) | Venoshock, Work Up | Icy Wind |
| Thundurus (incarnate) | Venoshock, Work Up | none |
| Thundurus (therian) | Venoshock, Work Up | none |
| Reshiram | Work Up | none |
| Zekrom | Work Up | none |
| Landorus (incarnate) | Venoshock, Work Up | none |
| Landorus (therian) | Venoshock, Work Up | none |
| Kyurem | Work Up | Icy Wind |
| Kyurem (white) | Work Up | Icy Wind |
| Kyurem (black) | Work Up | Icy Wind |
| Keldeo (ordinary) | none | Icy Wind, Liquidation, Low Kick |
| Genesect | Work Up | none |
| Chespin | none | Swords Dance |
| Quilladin | none | Swords Dance |
| Chesnaught | none | Swords Dance |
| Fennekin | Aerial Ace, Shadow Claw, Swords Dance | none |
| Braixen | Aerial Ace, Brick Break, Shadow Claw, Swords Dance | none |
| Delphox | Aerial Ace, Brick Break, Energy Ball, Shadow Claw, Swords Dance, Thunderbolt | none |
| Froakie | Aqua Tail | none |
| Frogadier | Aqua Tail | none |
| Greninja | Aqua Tail | none |
| Greninja (ash) | Aqua Tail | none |
| Spewpa (icy-snow) | Hidden Power | none |
| Vivillon (meadow) | Fly, Work Up | none |
| Flabébé (red) | Work Up | none |
| Floette (red) | Work Up | none |
| Florges (red) | Work Up | none |
| Honedge | Work Up | none |
| Doublade | Work Up | none |
| Aegislash (shield) | Work Up | none |
| Aegislash (blade) | Work Up | none |
| Spritzee | Work Up | none |
| Aromatisse | Work Up | none |
| Swirlix | Work Up | none |
| Slurpuff | Work Up | none |
| Inkay | Icy Wind, Work Up | none |
| Malamar | Icy Wind, Liquidation, Work Up | none |
| Binacle | Work Up | Liquidation |
| Barbaracle | Work Up | none |
| Skrelp | Work Up | none |
| Dragalge | Work Up | none |
| Clauncher | Work Up | none |
| Clawitzer | Work Up | none |
| Helioptile | Work Up | none |
| Heliolisk | Work Up | none |
| Tyrunt | Work Up | none |
| Tyrantrum | Work Up | none |
| Amaura | Work Up | none |
| Aurorus | Work Up | none |
| Dedenne | Work Up | none |
| Carbink | Work Up | none |
| Goomy | Venoshock, Work Up | none |
| Sliggoo | Venoshock, Work Up | none |
| Goodra | Venoshock, Work Up | none |
| Klefki | Work Up | none |
| Phantump | Work Up | none |
| Trevenant | Work Up | none |
| Pumpkaboo (average) | Work Up | none |
| Pumpkaboo (small) | Work Up | none |
| Pumpkaboo (large) | Work Up | none |
| Pumpkaboo (super) | Work Up | none |
| Gourgeist (average) | Work Up | none |
| Gourgeist (small) | Work Up | none |
| Gourgeist (large) | Work Up | none |
| Gourgeist (super) | Work Up | none |
| Bergmite | Work Up | none |
| Avalugg | Work Up | none |
| Noibat | Work Up | none |
| Noivern | Work Up | none |
| Xerneas (neutral) | Work Up | none |
| Yveltal | Work Up | Snarl |
| Zygarde (50) | Work Up | none |
| Zygarde (10) | Work Up | none |
| Diancie | Work Up | none |
| Diancie (mega) | Work Up | none |
| Hoopa (confined) | Work Up | none |
| Hoopa (unbound) | Work Up | none |
| Volcanion | Venoshock, Work Up | none |
| Rowlet | Acrobatics, Aerial Ace, Calm Mind, Payback, Shadow Ball, Taunt, Thief, U-turn, X-Scissor | Attract, Echoed Voice, False Swipe, Giga Drain, Grass Knot, Light Screen, Seed Bomb, Solar Beam, Sunny Day |
| Dartrix | Acrobatics, Aerial Ace, Calm Mind, Payback, Shadow Ball, Taunt, Thief, U-turn, X-Scissor | Attract, Echoed Voice, False Swipe, Giga Drain, Grass Knot, Light Screen, Seed Bomb, Solar Beam, Sunny Day |
| Decidueye | Aerial Ace, Calm Mind, Payback, Taunt, Thief, X-Scissor | Attract, Echoed Voice, False Swipe, Giga Drain, Grass Knot, Light Screen, Seed Bomb, Solar Beam, Sunny Day |
| Litten | Brick Break, Bulldoze, Dark Pulse, Earthquake, Payback, Poison Jab, Rock Slide, Thief | Acrobatics, Attract, Heat Wave, Sunny Day, U-turn |
| Torracat | Brick Break, Bulldoze, Dark Pulse, Earthquake, Payback, Poison Jab, Rock Slide, Thief | Acrobatics, Attract, Heat Wave, U-turn |
| Incineroar | Payback, Poison Jab, Rock Slide, Thief | Acrobatics, Attract, Drain Punch, Fire Punch, Focus Blast, Heat Wave, Iron Head, Low Kick, Superpower, Thunder Punch, U-turn |
| Popplio | Calm Mind, Dazzling Gleam, Energy Ball | Acrobatics, Attract, Echoed Voice, Hyper Voice, Iron Tail, Substitute, Water Pulse |
| Brionne | Calm Mind, Dazzling Gleam, Energy Ball | Acrobatics, Attract, Echoed Voice, Hyper Voice, Iron Tail, Substitute, Water Pulse |
| Primarina | Calm Mind | Acrobatics, Attract, Echoed Voice, Hyper Voice, Iron Tail, Light Screen, Psychic, Reflect, Shadow Ball, Substitute, Water Pulse |
| Pikipek | Facade, Shadow Claw | Attract, Brick Break, Echoed Voice, Flame Charge, Heat Wave, Hyper Voice, Substitute, Swords Dance |
| Trumbeak | Facade, Shadow Claw | Attract, Brick Break, Echoed Voice, Flame Charge, Heat Wave, Hyper Voice, Substitute, Swords Dance |
| Toucannon | Facade, Shadow Claw | Attract, Brick Break, Echoed Voice, Flame Charge, Flash Cannon, Heat Wave, Hyper Voice, Seed Bomb, Substitute, Swords Dance |
| Yungoos | Brick Break, Poison Jab, Shadow Claw, Sunny Day | Attract, Earthquake, Echoed Voice, Facade, Iron Tail, Payback, Rock Tomb, Sandstorm, Shock Wave, Substitute, Taunt, Thief, U-turn |
| Gumshoos | Brick Break, Poison Jab, Shadow Claw, Sunny Day | Attract, Bulldoze, Earthquake, Echoed Voice, Facade, Fire Punch, Ice Punch, Iron Head, Iron Tail, Payback, Rock Tomb, Sandstorm, Shock Wave, Substitute, Taunt, Thief, Thunder Punch, U-turn, Zen Headbutt |
| Grubbin | Aerial Ace, Bulldoze, Work Up | Acrobatics, Attract, Facade, Light Screen, Poison Jab, Rain Dance, Rest, Shock Wave, Substitute, Wild Charge |
| Charjabug | Aerial Ace, Bulldoze, Signal Beam, Work Up | Acrobatics, Attract, Facade, Light Screen, Poison Jab, Rain Dance, Rest, Substitute, Wild Charge |
| Vikavolt | Aerial Ace, Bulldoze, Focus Blast, Work Up | Acrobatics, Attract, Facade, Flash Cannon, Light Screen, Poison Jab, Rain Dance, Rest, Roost, Solar Beam, Substitute, Thunder, Wild Charge |
| Crabrawler | Aqua Tail, Fire Punch, Hail, Poison Jab, Surf | Attract, Facade, Focus Blast, Iron Head, Rain Dance, Rest, Rock Slide, Substitute, Sunny Day, Superpower, Thief, Zen Headbutt |
| Crabominable | Aqua Tail, Fire Punch, Poison Jab, Surf | Attract, Blizzard, Facade, Focus Blast, Ice Beam, Icy Wind, Iron Head, Rain Dance, Rest, Rock Slide, Substitute, Sunny Day, Superpower, Thief, Zen Headbutt |
| Oricorio (baile) | Fire Blast, Flamethrower, Shadow Ball, Solar Beam, Sunny Day | Acrobatics, Attract, Calm Mind, Facade, Icy Wind, Rest, Roost, Sandstorm, Steel Wing, Substitute, Swords Dance, Taunt, U-turn |
| Cutiefly | Psyshock, Rain Dance, Thunder Wave, Work Up | Acrobatics, Aerial Ace, Attract, Calm Mind, Facade, Light Screen, Psychic, Reflect, Rest, Roost, Substitute, Thief, U-turn |
| Ribombee | Fly, Psyshock, Rain Dance, Thunder Wave, Work Up | Acrobatics, Aerial Ace, Attract, Calm Mind, Facade, Light Screen, Psychic, Reflect, Rest, Roost, Solar Beam, Substitute, Thief, U-turn |
| Rockruff | Aerial Ace, Bulldoze, Earthquake, Sandstorm, Shadow Claw, Thief, Work Up | Attract, Earth Power, Echoed Voice, Facade, Hyper Voice, Iron Head, Iron Tail, Stealth Rock, Substitute, Taunt, Zen Headbutt |
| Lycanroc (midday) | Aerial Ace, Bulldoze, Earthquake, Sandstorm, Shadow Claw, Thief, Work Up | Attract, Brick Break, Bulk Up, Earth Power, Echoed Voice, Facade, Hyper Voice, Iron Head, Iron Tail, Stealth Rock, Substitute, Swords Dance, Taunt, Zen Headbutt |
| Lycanroc (midnight) | Aerial Ace, Bulldoze, Earthquake, Sandstorm, Shadow Claw, Thief, Work Up | Attract, Brick Break, Bulk Up, Earth Power, Echoed Voice, Facade, Fire Punch, Hyper Voice, Iron Head, Iron Tail, Stealth Rock, Substitute, Swords Dance, Taunt, Thunder Punch, Zen Headbutt |
| Wishiwashi (solo) | Liquidation, Sludge Bomb, Venoshock, Work Up | Attract, Bulldoze, Earthquake, Facade, Hail, Iron Tail, Substitute, U-turn, Water Pulse |
| Mareanie | Aqua Tail, Work Up | Attract, Blizzard, Facade, Hail, Liquidation, Payback, Poison Jab, Substitute, Water Pulse |
| Toxapex | Aqua Tail, Work Up | Attract, Blizzard, Facade, Hail, Light Screen, Payback, Poison Jab, Substitute, Water Pulse |
| Mudbray | Bulk Up, Stone Edge, Work Up | Attract, Earth Power, Facade, Iron Head, Low Kick, Stealth Rock, Substitute, Superpower |
| Mudsdale | Bulk Up, Stone Edge, Work Up | Attract, Earth Power, Facade, Focus Blast, Iron Head, Low Kick, Stealth Rock, Substitute, Superpower |
| Dewpider | Aqua Tail, Thief, U-turn, Work Up | Attract, Blizzard, Facade, Giga Drain, Icy Wind, Liquidation, Substitute, Water Pulse |
| Araquanid | Aqua Tail, Thief, U-turn, Work Up | Attract, Blizzard, Facade, Giga Drain, Icy Wind, Reflect, Substitute, Water Pulse |
| Fomantis | Acrobatics, Aerial Ace, Shadow Claw, Thief, Work Up | Attract, Facade, False Swipe, Giga Drain, Grass Knot, Payback, Seed Bomb, Signal Beam, Substitute |
| Lurantis | Acrobatics, Shadow Claw, Thief, Work Up | Attract, Brick Break, Facade, False Swipe, Giga Drain, Grass Knot, Payback, Seed Bomb, Substitute, Superpower |
| Morelull | Poison Jab, Shadow Ball, Taunt, Venoshock, Work Up | Attract, Dream Eater, Giga Drain, Grass Knot, Light Screen, Seed Bomb, Signal Beam, Substitute, Thunder Wave |
| Shiinotic | Poison Jab, Shadow Ball, Taunt, Venoshock, Work Up | Attract, Charge Beam, Dream Eater, Giga Drain, Grass Knot, Light Screen, Seed Bomb, Substitute, Thunder Wave |
| Salandit | Sunny Day, Work Up | Attract, Dragon Claw, Dragon Pulse, Facade, Flame Charge, Heat Wave, Iron Tail, Payback, Poison Jab, Shadow Claw, Substitute, Taunt, Will-O-Wisp |
| Salazzle | Sunny Day, Work Up | Acrobatics, Attract, Dragon Claw, Dragon Pulse, Facade, Flame Charge, Heat Wave, Iron Tail, Payback, Poison Jab, Shadow Claw, Substitute, Taunt, Will-O-Wisp |
| Stufful | Stone Edge | Aerial Ace, Attract, Facade, Focus Blast, Ice Punch, Iron Head, Rock Slide, Substitute, Superpower, Swords Dance, Taunt, Thunder Punch, Zen Headbutt |
| Bewear | Stone Edge | Aerial Ace, Attract, Dragon Claw, Drain Punch, Facade, Focus Blast, Ice Punch, Iron Head, Low Kick, Rock Slide, Shadow Claw, Substitute, Superpower, Swords Dance, Taunt, Thunder Punch, Zen Headbutt |
| Bounsweet | Acrobatics, Aerial Ace, Brick Break, Work Up | Attract, Facade, Giga Drain, Light Screen, Reflect, Seed Bomb, Substitute, Zen Headbutt |
| Steenee | Acrobatics, Aerial Ace, Brick Break, Work Up | Attract, Facade, Giga Drain, Light Screen, Payback, Reflect, Seed Bomb, Substitute, Zen Headbutt |
| Tsareena | Aerial Ace, Brick Break, Work Up | Attract, Facade, Giga Drain, Light Screen, Low Kick, Payback, Reflect, Seed Bomb, Substitute, U-turn, Zen Headbutt |
| Comfey | Aerial Ace, Brick Break, Bulldoze, Earthquake, Focus Blast, Payback, Poison Jab, Psyshock, Rain Dance, Rock Slide, Shadow Ball, Stone Edge, Work Up | Attract, Calm Mind, Echoed Voice, Energy Ball, Facade, Giga Drain, Grass Knot, Light Screen, Seed Bomb, Solar Beam, Substitute, Trick Room |
| Oranguru | Acrobatics, Aerial Ace, Dazzling Gleam, Poison Jab, Stone Edge, Thief, U-turn | Calm Mind, Charge Beam, Dream Eater, Energy Ball, Facade, Light Screen, Psychic, Reflect, Substitute, Thunder, Thunderbolt, Trick Room, Zen Headbutt |
| Passimian | Dazzling Gleam, Poison Jab, Psyshock, Stone Edge | Attract, Bulk Up, Drain Punch, Energy Ball, Facade, Grass Knot, Gyro Ball, Iron Head, Iron Tail, Rock Tomb, Seed Bomb, Shock Wave, Substitute, Superpower |
| Wimpod | Aqua Tail, Brick Break, Bulk Up, Earthquake, Rock Slide, Rock Tomb, Shadow Claw, Stone Edge, Swords Dance, U-turn, Work Up, X-Scissor | Attract, Facade, Hail, Scald, Substitute, Taunt |
| Golisopod | Aqua Tail, Earthquake, Stone Edge, U-turn, Work Up | Aerial Ace, Attract, Blizzard, Dark Pulse, Facade, False Swipe, Focus Blast, Hail, Ice Beam, Icy Wind, Iron Head, Payback, Poison Jab, Scald, Sludge Bomb, Snarl, Substitute, Taunt, Venoshock, Water Pulse |
| Sandygast | Will-O-Wisp | Attract, Earth Power, Facade, Giga Drain, Psychic, Return, Rock Slide, Stealth Rock, Stone Edge, Substitute |
| Palossand | Will-O-Wisp | Attract, Earth Power, Facade, Giga Drain, Psychic, Return, Rock Slide, Sludge Bomb, Stealth Rock, Stone Edge, Substitute |
| Pyukumuku | Aerial Ace, Brick Break, Dark Pulse, Dragon Claw, Earthquake, Flamethrower, Flash Cannon, Hidden Power, Ice Beam, Poison Jab, Return, Shadow Claw, Sludge Bomb, Thief, Thunderbolt, Venoshock, Work Up, X-Scissor | Attract, Hail, Light Screen, Rain Dance, Reflect, Substitute, Taunt |
| Type: Null | Brick Break, Dark Pulse, Earthquake, Flamethrower, Flash Cannon, Ice Beam, Poison Jab, Sludge Bomb, Thief, Thunderbolt, Venoshock | Facade, Flame Charge, Hail, Icy Wind, Iron Head, Payback, Rain Dance, Rock Slide, Sandstorm, Signal Beam, Substitute, Sunny Day, Swords Dance, Thunder Wave, U-turn |
| Silvally (normal) | Brick Break, Dark Pulse, Earthquake, Poison Jab, Sludge Bomb, Thief, Venoshock | Draco Meteor, Facade, Flame Charge, Hail, Heat Wave, Hyper Voice, Icy Wind, Iron Head, Payback, Rain Dance, Rock Slide, Sandstorm, Shadow Ball, Signal Beam, Snarl, Steel Wing, Substitute, Sunny Day, Surf, Swords Dance, Thunder Wave, U-turn, Zen Headbutt |
| Minior (red-meteor) | Brick Break, Dragon Claw, Energy Ball, Fire Blast, Flamethrower, Flash Cannon, Psyshock, Sunny Day, Thunderbolt, Work Up | Acrobatics, Attract, Bulldoze, Calm Mind, Charge Beam, Dazzling Gleam, Facade, Gyro Ball, Iron Head, Light Screen, Psychic, Reflect, Rock Slide, Rock Tomb, Sandstorm, Stealth Rock, Stone Edge, Substitute, U-turn, Zen Headbutt |
| Komala | Dragon Claw, Energy Ball, Fire Blast, Flamethrower, Flash Cannon, Psyshock, Rest, Solar Beam, Thunderbolt | Acrobatics, Attract, Bulk Up, Bulldoze, Calm Mind, Facade, Iron Head, Payback, Rock Slide, Shadow Claw, Substitute, Superpower, Swords Dance, U-turn, Zen Headbutt |
| Turtonator | Brick Break, Energy Ball, Psyshock, Thunderbolt | Attract, Bulk Up, Bulldoze, Charge Beam, Draco Meteor, Facade, Flame Charge, Focus Blast, Heat Wave, Hyper Voice, Iron Head, Iron Tail, Payback, Rock Tomb, Shock Wave, Stone Edge, Substitute, Taunt, Venoshock, Will-O-Wisp |
| Togedemaru | Dazzling Gleam, Focus Blast, Psyshock, Shadow Ball, Shadow Claw, Will-O-Wisp | Attract, Charge Beam, Facade, Grass Knot, Gyro Ball, Iron Head, Iron Tail, Payback, Reflect, Substitute, Thief, Thunder, Thunder Wave, U-turn, Zen Headbutt |
| Mimikyu (disguised) | Focus Blast, Poison Jab, Psyshock, Volt Switch, Wild Charge | Attract, Bulk Up, Charge Beam, Dark Pulse, Drain Punch, Dream Eater, Facade, Giga Drain, Light Screen, Payback, Psychic, Substitute, Taunt, Thief, Thunder, Thunder Wave, Trick Room, X-Scissor |
| Bruxish | Dazzling Gleam, Dragon Claw, Poison Jab, Psyshock, Shadow Claw, Thunderbolt, Work Up | Aerial Ace, Aqua Tail, Attract, Blizzard, Bulk Up, Calm Mind, Dream Eater, Facade, Iron Tail, Light Screen, Liquidation, Payback, Psychic, Reflect, Scald, Substitute, Surf, Swords Dance, Taunt, Trick Room, Venoshock, Water Pulse |
| Drampa | Aqua Tail, Dazzling Gleam, Poison Jab, Psyshock | Attract, Blizzard, Bulldoze, Draco Meteor, Dragon Pulse, Earthquake, Echoed Voice, Facade, Fire Blast, Fly, Focus Blast, Grass Knot, Heat Wave, Hyper Voice, Icy Wind, Light Screen, Rock Slide, Roost, Shadow Ball, Shock Wave, Signal Beam, Solar Beam, Steel Wing, Substitute, Sunny Day, Superpower, Thunder, Thunder Wave, Water Pulse |
| Dhelmise | Aqua Tail, Ice Beam, Liquidation, Poison Jab, Psyshock, Thunderbolt, Work Up | Aerial Ace, Attract, Brick Break, Bulldoze, Earthquake, Facade, Flash Cannon, Giga Drain, Grass Knot, Gyro Ball, Iron Head, Payback, Rock Slide, Shadow Ball, Solar Beam, Substitute, Sunny Day, Swords Dance, Thief |
| Jangmo-o | Poison Jab, Shadow Ball, Stone Edge, Thief | Aerial Ace, Aqua Tail, Attract, Brick Break, Draco Meteor, Dragon Pulse, Echoed Voice, Facade, False Swipe, Focus Blast, Iron Head, Iron Tail, Low Kick, Payback, Sandstorm, Substitute, Taunt |
| Hakamo-o | Poison Jab, Shadow Ball, Stone Edge, Thief | Aerial Ace, Aqua Tail, Attract, Brick Break, Draco Meteor, Dragon Pulse, Drain Punch, Echoed Voice, Facade, False Swipe, Focus Blast, Iron Head, Iron Tail, Low Kick, Payback, Sandstorm, Substitute, Taunt |
| Kommo-o | Shadow Ball, Stone Edge, Thief | Aerial Ace, Aqua Tail, Attract, Brick Break, Draco Meteor, Dragon Pulse, Drain Punch, Echoed Voice, Facade, False Swipe, Fire Punch, Flamethrower, Flash Cannon, Focus Blast, Hyper Voice, Ice Punch, Iron Head, Iron Tail, Low Kick, Payback, Sandstorm, Shock Wave, Stealth Rock, Substitute, Superpower, Taunt, Thunder Punch, Water Pulse |
| Tapu Koko | none | Acrobatics, Aerial Ace, Calm Mind, Dazzling Gleam, Echoed Voice, Facade, False Swipe, Fly, Grass Knot, Hidden Power, Hyper Voice, Iron Head, Light Screen, Protect, Rain Dance, Reflect, Return, Roost, Shock Wave, Steel Wing, Substitute, Taunt, Thief, Thunder, Thunder Punch, Thunder Wave, Thunderbolt, U-turn, Volt Switch, Wild Charge, Work Up |
| Tapu Lele | none | Calm Mind, Charge Beam, Dazzling Gleam, Echoed Voice, Energy Ball, Facade, Focus Blast, Grass Knot, Hidden Power, Light Screen, Protect, Psychic, Psyshock, Reflect, Return, Shadow Ball, Substitute, Sunny Day, Taunt, Thief, Thunder, Thunderbolt |
| Tapu Bulu | none | Brick Break, Bulk Up, Calm Mind, Dazzling Gleam, Echoed Voice, Energy Ball, Facade, False Swipe, Focus Blast, Giga Drain, Grass Knot, Hidden Power, Light Screen, Payback, Protect, Reflect, Return, Rock Slide, Rock Tomb, Seed Bomb, Snarl, Solar Beam, Stone Edge, Substitute, Sunny Day, Superpower, Swords Dance, Taunt, Work Up, Zen Headbutt |
| Tapu Fini | none | Blizzard, Calm Mind, Dazzling Gleam, Echoed Voice, Facade, Grass Knot, Hidden Power, Ice Beam, Ice Punch, Icy Wind, Light Screen, Protect, Rain Dance, Reflect, Return, Scald, Shadow Ball, Substitute, Surf, Taunt, Water Pulse |
| Solgaleo | none | Bulldoze, Calm Mind, Earthquake, Facade, Fire Blast, Flame Charge, Flamethrower, Flash Cannon, Focus Blast, Gyro Ball, Hidden Power, Hyper Voice, Iron Head, Iron Tail, Light Screen, Protect, Psychic, Psyshock, Reflect, Rest, Return, Rock Slide, Rock Tomb, Shock Wave, Snarl, Solar Beam, Stone Edge, Substitute, Sunny Day, Superpower, Thunder, Thunder Wave, Thunderbolt, Trick Room, Wild Charge, Work Up, Zen Headbutt |
| Lunala | none | Acrobatics, Aerial Ace, Blizzard, Calm Mind, Charge Beam, Dazzling Gleam, Dream Eater, Facade, Fly, Focus Blast, Heat Wave, Hidden Power, Ice Beam, Icy Wind, Light Screen, Protect, Psychic, Psyshock, Reflect, Rest, Return, Roost, Shadow Ball, Shadow Claw, Shock Wave, Signal Beam, Solar Beam, Substitute, Sunny Day, Thunder, Thunder Wave, Thunderbolt, Trick Room, Will-O-Wisp, Work Up |
| Nihilego | none | Charge Beam, Dazzling Gleam, Echoed Voice, Facade, Grass Knot, Hidden Power, Iron Head, Light Screen, Poison Jab, Protect, Psychic, Psyshock, Reflect, Rest, Return, Sandstorm, Sludge Bomb, Stealth Rock, Substitute, Thunder, Thunder Wave, Thunderbolt, Trick Room, Venoshock, Zen Headbutt |
| Buzzwole | none | Brick Break, Bulk Up, Bulldoze, Drain Punch, Earthquake, Facade, False Swipe, Gyro Ball, Hidden Power, Ice Punch, Iron Head, Payback, Poison Jab, Protect, Rest, Return, Rock Slide, Rock Tomb, Roost, Stone Edge, Substitute, Superpower, Taunt, Thunder Punch, Work Up |
| Pheromosa | none | Blizzard, Brick Break, Echoed Voice, Facade, False Swipe, Focus Blast, Hidden Power, Ice Beam, Icy Wind, Low Kick, Poison Jab, Protect, Rest, Return, Roost, Shock Wave, Signal Beam, Substitute, Taunt, U-turn |
| Xurkitree | none | Calm Mind, Charge Beam, Dazzling Gleam, Energy Ball, Facade, Grass Knot, Hidden Power, Light Screen, Protect, Rain Dance, Reflect, Rest, Return, Shock Wave, Solar Beam, Substitute, Sunny Day, Thunder, Thunder Punch, Thunder Wave, Thunderbolt, Volt Switch, Wild Charge |
| Celesteela | none | Acrobatics, Bulldoze, Earthquake, Energy Ball, Facade, Fire Blast, Flame Charge, Flamethrower, Flash Cannon, Fly, Giga Drain, Grass Knot, Gyro Ball, Hidden Power, Iron Head, Protect, Rest, Return, Rock Slide, Seed Bomb, Shock Wave, Solar Beam, Stone Edge, Substitute, Superpower, Zen Headbutt |
| Kartana | none | Aerial Ace, Brick Break, Calm Mind, False Swipe, Giga Drain, Hidden Power, Protect, Rest, Return, Substitute, Swords Dance, X-Scissor |
| Guzzlord | none | Brick Break, Bulldoze, Dark Pulse, Draco Meteor, Dragon Claw, Dragon Pulse, Drain Punch, Earthquake, Facade, Fire Blast, Flamethrower, Gyro Ball, Heat Wave, Hidden Power, Iron Head, Iron Tail, Payback, Poison Jab, Protect, Rest, Return, Rock Slide, Rock Tomb, Shadow Claw, Shock Wave, Sludge Bomb, Snarl, Stone Edge, Substitute, Thief |
| Necrozma | none | Aerial Ace, Brick Break, Bulldoze, Calm Mind, Charge Beam, Dark Pulse, Dragon Pulse, Earth Power, Earthquake, Facade, Flash Cannon, Gyro Ball, Heat Wave, Hidden Power, Hyper Voice, Iron Head, Light Screen, Protect, Psychic, Psyshock, Reflect, Rest, Return, Rock Slide, Rock Tomb, Shadow Claw, Shock Wave, Signal Beam, Solar Beam, Stealth Rock, Stone Edge, Substitute, Swords Dance, Thief, Thunder Wave, Trick Room, X-Scissor |
| Magearna | none | Brick Break, Calm Mind, Charge Beam, Dazzling Gleam, Echoed Voice, Energy Ball, False Swipe, Flash Cannon, Focus Blast, Grass Knot, Gyro Ball, Hidden Power, Ice Beam, Iron Head, Light Screen, Protect, Reflect, Return, Shadow Ball, Shock Wave, Signal Beam, Solar Beam, Substitute, Thunder Wave, Thunderbolt, Trick Room, Volt Switch, Zen Headbutt |
| Marshadow | none | Acrobatics, Brick Break, Bulk Up, Calm Mind, Drain Punch, Echoed Voice, Facade, False Swipe, Fire Punch, Focus Blast, Grass Knot, Hidden Power, Ice Punch, Iron Head, Low Kick, Payback, Poison Jab, Protect, Rest, Return, Rock Slide, Rock Tomb, Shadow Ball, Shadow Claw, Stone Edge, Substitute, Superpower, Thief, Thunder Punch, Will-O-Wisp, Work Up, Zen Headbutt |
| Poipole | none | Dragon Pulse, Echoed Voice, Facade, Hidden Power, Iron Tail, Poison Jab, Protect, Rest, Return, Signal Beam, Sludge Bomb, Substitute, Venoshock |
| Naganadel | none | Acrobatics, Aerial Ace, Dark Pulse, Draco Meteor, Dragon Claw, Dragon Pulse, Echoed Voice, Facade, Fire Blast, Flamethrower, Fly, Heat Wave, Hidden Power, Iron Tail, Poison Jab, Protect, Rest, Return, Shadow Claw, Shock Wave, Sludge Bomb, Snarl, Substitute, Thief, Thunderbolt, U-turn, Venoshock, X-Scissor |
| Stakataka | none | Bulldoze, Earthquake, Facade, Flash Cannon, Gyro Ball, Hidden Power, Iron Head, Light Screen, Protect, Reflect, Rest, Return, Rock Slide, Rock Tomb, Sandstorm, Stealth Rock, Stone Edge, Substitute, Superpower, Trick Room, Zen Headbutt |
| Blacephalon | none | Calm Mind, Dark Pulse, Facade, Fire Blast, Flame Charge, Flamethrower, Heat Wave, Hidden Power, Light Screen, Payback, Protect, Psychic, Psyshock, Rest, Return, Shadow Ball, Shadow Claw, Substitute, Sunny Day, Taunt, Thief, Will-O-Wisp |
| Zeraora | Charge Beam, Poison Jab, Rain Dance, Shadow Claw, Sunny Day, Swords Dance, U-turn, X-Scissor | Bulk Up, Echoed Voice, Facade, False Swipe, Fire Punch, Grass Knot, Iron Tail, Low Kick, Rest, Shock Wave, Snarl, Substitute, Superpower, Thunder, Thunder Punch |
| Meltan | Return | Flash Cannon, Protect, Rest, Substitute, Thunder Wave, Thunderbolt |
| Melmetal | Return | Brick Break, Earthquake, Facade, Flash Cannon, Ice Beam, Ice Punch, Protect, Rest, Rock Slide, Solar Beam, Substitute, Superpower, Thunder, Thunder Punch, Thunder Wave, Thunderbolt |

## Egg Moves

| Species | Only in Z | Only official |
|---------|-----------|---------------|
| Bulbasaur | none | Grassy Terrain |
| Charmander | none | Air Cutter |
| Squirtle | none | Aura Sphere, Dragon Pulse |
| Rattata | Return | Final Gambit, Last Resort |
| Sandshrew | none | Hone Claws, Rototiller |
| Nidoran♀ | none | Venom Drench |
| Nidoran♂ | none | Venom Drench |
| Vulpix | none | Captivate |
| Zubat | none | Venom Drench |
| Oddish | none | Strength Sap |
| Paras | Bullet Seed | Fell Stinger, Grassy Terrain, Natural Gift, Rototiller, Wide Guard |
| Psyduck | none | Clear Smog, Simple Beam |
| Mankey | none | Night Slash, Power Trip |
| Growlithe | none | Burn Up |
| Abra | none | Ally Switch, Psychic Terrain, Psycho Shift |
| Machop | none | Quick Guard |
| Bellsprout | none | Acid Spray, Belch, Natural Gift, Strength Sap |
| Geodude | none | Wide Guard |
| Ponyta | none | Ally Switch, High Horsepower |
| Slowpoke | none | Belch |
| Farfetch’d | none | Final Gambit, First Impression, Simple Beam |
| Doduo | Bullet Seed | Natural Gift |
| Seel | none | Belch, Entrainment |
| Grimer | none | Power-Up Punch |
| Gastly | none | Reflect Type |
| Onix | none | Rototiller, Wide Guard |
| Drowzee | none | Power Split, Psychic Terrain |
| Krabby | Tackle | Ally Switch, Bide |
| Exeggcute | Bullet Seed | Grassy Terrain, Natural Gift |
| Cubone | none | Curse |
| Lickitung | none | Belch, Thrash |
| Koffing | none | Toxic Spikes, Venom Drench |
| Rhyhorn | none | Guard Split, Metal Burst, Rototiller |
| Chansey | Bullet Seed | Natural Gift, Seismic Toss |
| Tangela | Bullet Seed | Natural Gift, Wake-Up Slap |
| Mr. Mime | none | Psychic Terrain |
| Scyther | none | Quick Guard |
| Lapras | none | Freeze-Dry |
| Eevee | Bullet Seed | Captivate, Natural Gift |
| Omanyte | Tackle | Bide, Reflect Type |
| Kabuto | none | Take Down |
| Aerodactyl | none | Wide Guard |
| Snorlax | Bullet Seed, Self-Destruct, Zen Headbutt | Belch, Natural Gift, Power-Up Punch |
| Chikorita | none | Grassy Terrain |
| Totodile | none | Flatter |
| Sentret | Bullet Seed, Return | Baby-Doll Eyes, Captivate, Last Resort, Natural Gift |
| Hoothoot | none | Hurricane, Mean Look |
| Ledyba | Tackle | Bide, Counter, Endure, Tailwind |
| Spinarak | none | Lunge, Megahorn |
| Chinchou | none | Soak |
| Pichu | Tackle | Bide, Disarming Voice, Electric Terrain |
| Cleffa | none | Heal Pulse, Misty Terrain |
| Igglybuff | Return | Heal Pulse, Last Resort, Misty Terrain |
| Natu | none | Ally Switch, Simple Beam |
| Mareep | none | Eerie Impulse, Electric Terrain |
| Marill | none | Camouflage |
| Hoppip | none | Grassy Terrain, Strength Sap |
| Aipom | none | Quick Guard, Tail Slap |
| Sunkern | Bullet Seed, Tackle | Bide, Grassy Terrain, Natural Gift |
| Wooper | none | Eerie Impulse, Guard Swap, Power-Up Punch |
| Murkrow | none | Flatter, Punishment |
| Misdreavus | none | Me First |
| Girafarig | none | Psychic Fangs, Psychic Terrain |
| Dunsparce | Tackle | Bide |
| Snubbull | none | Fake Tears |
| Shuckle | Return | Final Gambit |
| Heracross | Tackle | Bide |
| Sneasel | none | Throat Chop |
| Teddiursa | none | Play Rough |
| Slugma | none | Guard Swap |
| Swinub | none | Freeze-Dry |
| Corsola | Tackle | Bide, Camouflage, Liquidation |
| Remoraid | none | Entrainment |
| Delibird | Pluck | Bestow, Counter, Destiny Bond, Freeze-Dry, Spikes |
| Houndour | none | Destiny Bond |
| Phanpy | none | High Horsepower, Play Rough |
| Magby | none | Belch, Power Swap |
| Miltank | Bullet Seed | Belch, Natural Gift |
| Treecko | none | Grassy Terrain, Natural Gift |
| Torchic | Return | Last Resort |
| Mudkip | none | Barrier |
| Poochyena | none | Play Rough |
| Zigzagoon | none | Extreme Speed |
| Seedot | none | Grassy Terrain |
| Taillow | none | Boomburst, Hurricane |
| Wingull | none | Soak, Wide Guard |
| Ralts | none | Ally Switch, Misty Terrain |
| Surskit | none | Fell Stinger, Lunge, Power Split |
| Shroomish | none | Natural Gift |
| Nincada | Return | Final Gambit |
| Whismur | none | Disarming Voice, Whirlwind |
| Azurill | none | Camouflage, Copycat |
| Nosepass | none | Wide Guard |
| Skitty | Return | Cosmic Power, Last Resort |
| Sableye | none | Imprison |
| Mawile | none | Misty Terrain, Power-Up Punch, Seismic Toss |
| Aron | none | Reversal |
| Meditite | none | Quick Guard |
| Electrike | none | Eerie Impulse |
| Plusle | none | Charm, Fake Tears, Tearful Look |
| Minun | none | Charm, Fake Tears, Tearful Look |
| Volbeat | none | Lunge |
| Illumise | none | Aromatherapy |
| Roselia | none | Natural Gift, Power Whip |
| Gulpin | none | Venom Drench |
| Carvanha | none | Destiny Bond, Psychic Fangs |
| Wailmer | none | Clear Smog |
| Numel | none | Growth, Heavy Slam |
| Torkoal | none | Superpower |
| Spoink | none | Simple Beam |
| Spinda | none | Guard Split, Psycho Shift, Spotlight |
| Cacnea | none | Belch, Fell Stinger, Power-Up Punch, Rototiller |
| Swablu | none | Play Rough |
| Zangoose | Return | Belly Drum, Final Gambit, Quick Guard |
| Seviper | Return | Final Gambit |
| Corphish | none | Aqua Jet, Switcheroo |
| Anorith | none | Aqua Jet |
| Castform | none | Cosmic Power, Guard Swap, Reflect Type |
| Kecleon | none | Camouflage, Power-Up Punch |
| Shuppet | none | Phantom Force |
| Duskull | none | Haze |
| Tropius | none | Dragon Hammer, Natural Gift |
| Chimecho | none | Cosmic Power, Crafty Shield, Perish Song, Recover |
| Absol | none | Play Rough |
| Snorunt | Tackle | Bide, Switcheroo |
| Spheal | none | Belly Drum |
| Luvdisc | none | Entrainment |
| Turtwig | none | Grassy Terrain, Heavy Slam |
| Chimchar | none | Power-Up Punch |
| Piplup | Tackle | Bide, Power Trip |
| Starly | none | Mirror Move |
| Bidoof | none | Mud Sport |
| Shinx | none | Eerie Impulse, Fake Tears |
| Budew | Bullet Seed | Natural Gift |
| Shieldon | none | Guard Split |
| Pachirisu | none | Baby-Doll Eyes, Ion Deluge |
| Buizel | none | Helping Hand, Soak |
| Cherubi | Bullet Seed | Flower Shield, Grassy Terrain, Natural Gift |
| Shellos (west) | none | Acid Armor |
| Drifloon | none | Tailwind |
| Buneary | none | Copycat, Cosmic Power, Mud Sport, Power-Up Punch, Teeter Dance |
| Glameow | Return | Last Resort |
| Chingling | none | Cosmic Power |
| Stunky | none | Play Rough |
| Mime Jr. | none | Psychic Terrain |
| Happiny | Bullet Seed, Return | Last Resort, Natural Gift |
| Chatot | none | Boomburst |
| Spiritomb | none | Disable, Foul Play |
| Munchlax | Bullet Seed, Fissure | Belch, Natural Gift |
| Riolu | none | Meteor Mash |
| Croagunk | none | Quick Guard |
| Carnivine | none | Acid Spray |
| Finneon | none | Confuse Ray |
| Mantyke | none | Tailwind |
| Snover | none | Natural Gift |
| Snivy | Bullet Seed | Grassy Terrain, Natural Gift |
| Tepig | none | Burn Up, Sucker Punch |
| Oshawott | Disable | Copycat, Sacred Sword |
| Patrat | none | Bullet Seed, Tearful Look |
| Lillipup | none | After You, Psychic Fangs |
| Purrloin | none | Copycat |
| Pansage | none | Disarming Voice, Spiky Shield |
| Pansear | none | Belch, Disarming Voice, Flare Blitz |
| Panpour | none | Disarming Voice |
| Munna | none | Healing Wish |
| Pidove | none | Night Slash |
| Blitzle | none | Feint, Snatch |
| Roggenrola | none | Wide Guard |
| Woobat | none | Captivate, Psycho Shift, Venom Drench |
| Audino | none | Draining Kiss |
| Timburr | none | Power-Up Punch |
| Tympole | none | After You, Venom Drench |
| Sewaddle | none | Grassy Terrain |
| Cottonee | Bullet Seed | Captivate, Misty Terrain, Natural Gift |
| Petilil | Bullet Seed, Tackle | Bide, Encore, Natural Gift |
| Basculin (red-striped) | none | Head Smash |
| Sandile | none | Me First, Power Trip |
| Darumaka | none | Extrasensory, Snatch |
| Maractus | none | Grassy Terrain |
| Dwebble | none | Rototiller, Wide Guard |
| Scraggy | none | Acid Spray, Power-Up Punch, Quick Guard |
| Sigilyph | none | Future Sight |
| Yamask | none | Ally Switch, Crafty Shield, Toxic Spikes |
| Tirtouga | Tackle | Bide, Guard Swap, Liquidation |
| Archen | none | Ally Switch, Switcheroo |
| Trubbish | none | Autotomize |
| Zorua | none | Copycat |
| Gothita | none | Heal Pulse |
| Solosis | none | Helping Hand |
| Ducklett | none | Aqua Jet, Mud Sport |
| Vanillite | Bullet Seed | Natural Gift |
| Deerling (spring) | Bullet Seed | Headbutt, Natural Gift |
| Emolga | none | Ion Deluge, Speed Swap |
| Karrablast | none | Drill Run |
| Joltik | none | Camouflage, Lunge |
| Ferroseed | none | Acid Spray |
| Elgyem | Psywave | Ally Switch, Cosmic Power, Teleport |
| Litwick | none | Power Split |
| Cubchoo | none | Play Rough |
| Shelmet | none | Toxic Spikes |
| Stunfisk | none | Eerie Impulse, Me First, Reflect Type |
| Mienfoo | none | Ally Switch |
| Pawniard | none | Quick Guard |
| Bouffalant | none | Belch, Cotton Guard |
| Vullaby | none | Foul Play |
| Heatmor | none | Belch |
| Deino | none | Belch |
| Chespin | none | Power-Up Punch |
| Fennekin | none | Psychic Terrain |
| Froakie | none | Power-Up Punch |
| Litleo | none | Flare Blitz |
| Flabébé (red) | Disable | Copycat, Tearful Look |
| Skiddo | none | Grassy Terrain |
| Pancham | none | Power Trip |
| Spritzee | none | Nasty Plot |
| Swirlix | Disable | Copycat, Sticky Web |
| Inkay | none | Guard Swap |
| Skrelp | Sludge Bomb | Venom Drench |
| Helioptile | Wild Charge | Electric Terrain |
| Hawlucha | none | Feint |
| Dedenne | Bullet Seed, Thunder Shock | Eerie Impulse, Natural Gift, Tearful Look |
| Goomy | none | Counter |
| Phantump | Sludge Bomb | Power-Up Punch, Venom Drench |
| Pumpkaboo (small) | none | Curse |
| Litten | none | Power Trip |
| Popplio | Protect | Aromatic Mist |
| Yungoos | Return | Fire Fang, Ice Fang, Last Resort, Thunder Fang |
| Cutiefly | Calm Mind | Powder, Speed Swap, Sticky Web |
| Wishiwashi (solo) | none | Whirlpool |
| Dewpider | none | Sticky Web |
| Stufful | Close Combat | Stomping Tantrum |
| Oranguru | Psychic | Psychic Terrain |
| Sandygast | none | Curse |
| Pyukumuku | Sludge Bomb | Spite, Venom Drench |
