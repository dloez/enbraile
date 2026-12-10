# Pokémon Z Dictionary

| Term | Definition | Also Known As |
|------|-----------|---------------|
| Pokémon Z | The Spanish fan game by Eric Lostie that series 2 is played on, v2.19 | Z |
| Pokémon Essentials v16 | The RPG Maker XP framework Pokémon Z is built on, in a Spanish edition; its game logic is the 255 Ruby sections of `Data/Scripts.rxdata`, with no plugins | Essentials |
| mkxp-z | The open RGSS player `Game.exe` is, here a build of November 2020 with Ruby 1.8.7 and SDL 2.0.12 | Player |
| Working copy | The copy of the game on the Windows drive that the harness installs to and runs, `Pokemon Z-enbraile` by default | |
| Bridge | The Ruby the working copy preloads under the harness, which serves the game's state and takes input over a loopback socket | |
| Tick | One `Graphics.update` of the game, the unit the bridge counts and advances in | |
| Driver | The one client that advances the game tick by tick and owns its input | |
| Boot hold | The stop at a launch's first tick until a driver attaches or the owner takes control | |
| Snapshot | The game's fifteen save globals plus seed, clock and tick, kept in the data root and restored in place | |
| Data root | `~/.local/share/enbraile/z/`, where the harness keeps saves, snapshots and sessions | |
| Carruaje | The carriage, map 66, where a new game hands control to the player | Carriage |
| Regente | Pokémon Z's name for a gym leader; the game has 12 | Gym leader |
