# How to Run the Harness

Launch Pokémon Z under the bridge, read its state, drive it, check a new game against the package, save, and take and restore snapshots. How it works is in [Runtime Design](../explanation/runtime-design.md); facts verified on the game are in [Runtime Reference](../reference/runtime.md).

## Prerequisites

- The game installed with `--harness`, as in [How to Install the Game](install-the-game.md).
- A Windows desktop session: the game window opens on Windows.
- No other `z` game running from the same data root: each game has a working copy, a data root and a port of its own (`Z_GAME_DIR`, `Z_DATA`, `Z_BRIDGE_PORT`). To check several games at once, use `z rounds` ([step 8](#8-check-several-starts-at-once)), which sets the three for each. Añil's games may run alongside.

Several games may run at once, each from its own working copy, data root and port. To run a second game by hand beside the default one, give it all three, install the harness into its working copy, and copy in the saves and snapshots the work needs from the default data root:

```sh
export Z_GAME_DIR='C:\Users\<you>\Documents\Pokemon\Pokemon Z-enbraile-2'
export Z_DATA=~/.local/share/enbraile/z-2
export Z_BRIDGE_PORT=24742
uv run z install --harness
mkdir -p "$Z_DATA"
cp -r ~/.local/share/enbraile/z/saves ~/.local/share/enbraile/z/snapshots "$Z_DATA"/
```

Every command below then works on that game in that shell. Pick a port no other game uses: the default game's is 24741 and `z rounds`' copies take 24761 to 24768; `z run` refuses one inside the ephemeral range.

Every command below runs from `pkmn/games/z/`.

## Steps

### 1. Launch

```sh
uv run z run
```

The game starts held at its first tick, before the title, and the command returns once the bridge answers. It prints the session, the save folder, the clock, the seed, the volumes and the session's log folder. Options:

- `--save NAME` picks the save folder under `~/.local/share/enbraile/z/saves/` (`main` by default); in-game saves go there, never to `%USERPROFILE%\Saved Games\Pokemon Z`.
- `--snapshot NAME` boots into a snapshot instead of the title.
- `--clock real` uses the wall clock instead of 2026-01-01 12:00; `--clock 2026-03-01T20:00` pins another time.
- `--seed N` fixes the RNG seed.
- `--music N` and `--sound N` set the volumes in percent (20 and 50 by default).
- `--hidden` keeps the window hidden.

### 2. Read the game

```sh
uv run z state
```

prints the scene, the context the game waits in (with any open message or choice), the map and position, the trainer, the party and the bag. `--json` prints the same as JSON; `--switch N` and `--variable N` add game flags. The other readers:

- `uv run z eval 'RUBY'` runs Ruby 1.8.7 in the game and prints the result.
- `uv run z stack` prints the game's call stack.
- `uv run z shot` saves a screenshot in the session folder.
- `uv run z rng` counts the game's random draws since boot.

### 3. Drive it

```sh
uv run z advance 600
uv run z press C
uv run z advance 8 --hold C
uv run z advance 1 --text Zeta
uv run z advance 4 --key RETURN
```

`advance N` runs N ticks as the driver, holding `--hold` buttons or `--key` keys on every tick and typing `--text` on the first; `press` presses each button named for one tick and lets 30 ticks pass (`--settle`). Driven ticks run at max speed. Between commands the game runs on with no input. Some screens poll held buttons rather than presses (the intro's character picker), so hold for a few ticks there. To play by hand, `uv run z control take`, click the game window and play; `uv run z control release` gives it back.

From a fresh launch, a new game is about: `advance 600` (to the title), `press C` (load screen), `advance 8 --hold C` repeatedly through the intro's messages and choices, `--text` and `--key RETURN` at the name prompt, and `press DOWN` where a choice should be answered "Sí". It ends in the carriage, map 66. With the package the difficulty, nuzlocke and random menus never show: after the name is confirmed the game goes straight to map 168.

### 4. Check a game

Once a new game has been driven past the carriage (map 66), or with a later save loaded and the player idle on a map:

```sh
uv run z check
```

prints, for each check of the group `newgame` (`package`, `settings`, `modes`, `save-mark`, `official`, `draw`, `screens`, `evolutions`, `random-pools`, `random-items`, `advanced-dex`, `found-tms`, `texts`, `held-items`, `abilities`, `items`, `placed-stones`, `bosses`, `battle-calls`, `nuzlocke`, `captures`, `nicknames`, `replacing`, `trades`, `autosave`, `strong-party`, `level-caps`, `closed`, `gym-doors`, `escapes`, `scripted-fights`, `fossils`, `digs`, `challenges`, `postgame`, `wild-drops`, `battle-items`, `shops`, `competitive`, `megas`, `gym-rewards`, `league-rewards`, `shinies`, `fallen-eggs`, `prison`, `options`, `points-left`, `sprites`), what it read with `ok` or `FAIL`, and fails if any did. Name checks to run only those, e.g. `uv run z check modes`. The group runs at any point of the story, with any party, any badges and past the credits: each check puts aside what its cases cannot have and puts it back ([Package Design → How the Checks Run](../explanation/package-design.md#how-the-checks-run)). `nuzlocke`, `captures`, `nicknames`, `found-tms`, `wild-drops`, `battle-items`, `autosave`, `strong-party`, `level-caps`, `shops`, `gym-rewards`, `league-rewards`, `league-rewards-save`, `shinies` and `fallen-eggs` refuse to run while `z_player.json` is in the working copy; to check a save being played, follow [step 7](#7-check-a-save-being-played). `save-mark`, `draw`, `nuzlocke`, `captures` and `autosave` save the game, and `autosave` waits up to 10 s for each of its eight autosaves; `strong-party` sets the party for each of its cases and puts it back, saving nothing, and `level-caps` sets badges, settings, candies, the party and the PC for its cases, opens the pause menu with its loop stood in, and puts them back, saving nothing, and `closed` and `postgame` take the package's mark off in memory, `postgame` with its switches set too, and put it back, saving nothing, and `found-tms`, `held-items`, `wild-drops` and `battle-items` put the PC and the Bag aside and back, saving nothing, and `challenges` sets S758 and takes the package's mark off in memory and puts both back, saving nothing, and `shops` switches each ban off in memory, buys the League's stone and puts the settings, money and bag back, saving nothing, and `gym-rewards` sets the badges, the party and the rewards written for gyms 2 and 8, grants rewards through the menu stood in and hatches the egg, and puts them, the settings, the bag and the Pokédex flags back, saving nothing, and `league-rewards` wins and loses El Arma Definitiva's fights in memory, the battles and messages stood in, takes what they give and puts the party, PC, bag, settings and record back, saving nothing, and `shinies` empties the party for its cases, hatches eggs and gives the bonus egg with the messages stood in, puts the party, settings and counts back, then takes a shiny for real in a party of its own, waits up to 10 s for its autosave and puts the party and counts back and saves again, and `options` sets the badges, shiny counts and a setting for its cases, puts them back and opens and closes the options screen, saving nothing, and `strong-party`, `gym-rewards`, `nuzlocke`, `bosses`, `shinies`, `fallen-eggs` and `points-left` also wait up to 10 s each for the running game's own map update to call the hooks they check, stood in meanwhile, so the game must be running, not held at its first tick; `draw` also records what it drew in `~/.local/share/enbraile/z/draw-record.json`. To check that a reload draws the same, run `uv run z stop`, `uv run z run --save` with the same folder, Continuar on the load screen, and then `uv run z check draw-reload`. `league-rewards-save` and `league-rewards-reload` check the same way that a reload pays no fight of El Arma Definitiva twice nor loses one: on a throwaway save with at most one Pokémon in the party, `league-rewards-save` pays the first four fights, leaves the fifth owed, saves and records it in `league-record.json` under the data root; after `z stop`, `z run --save` with the same folder and Continuar, the game gives the fifth by itself, so press C through its messages and run `league-rewards-reload`, again after a second reload if wanted. `official` reads the official data in game and passes at the title too, with no new game, and so does `sprites`. `nests` runs on its own, on a game past the carriage with at least one Pokémon in the party; it fights seven stood-in nest fights in memory, with no battle shown, gives a badge for one of them and takes it back, and keeps and then removes event 0's row in the nests' file beside the save. `sync` runs on its own too, on a game past the carriage with at most four Pokémon in the party, against the local site running and seeded as [How to Verify the Site](../../../site/how-to/verify-the-site.md) leaves it (`Z_SYNC_SITE` and `Z_SYNC_DB` point it elsewhere); it writes `z_player.json` into the working copy and removes it after, making the seed's finished Series 3 a running series in the site's database meanwhile, beside Series 1, and putting it back after, and saves the game; the site's settings it fetches meanwhile are kept as `z_site_settings.json` in the save folder and deleted after, with the package's own settings put back in use. `site-settings` runs the same way, on the same site, with the same game; it also writes the site's next settings version into the site's database and deletes it after. `old-settings` does both too, and puts back the player's settings versions and flag it read on the site. `admin-revive` runs the same way, with a living Pokémon in the party besides the one it adds and lets fall; it writes its revives into the site's database, and deletes them and their revive event after, puts back the party, the death counter and the save's list of actions taken, and saves. `admin-gifts` runs the same way, with at most four Pokémon in the party; it writes its gifts into the site's database, deletes them and every event they raised after, takes what they gave out of the party, the PC and the Bag, and saves. `outdated-package` runs the same way, with the same game; it sets Series 3's minimum package version in the site's database above the running one and back, and deletes the event it lets through after; the autosave of that event saves the game. `series-finished` runs the same way, with the same game; it marks Series 3 finished in the site's database and back, and its two autosaves save the game. `sync-clock` runs the same way, with the same game; it sets the game's clock 12 hours back for a moment and puts it back, deletes its two events from the site, and its two autosaves save the game. `package-update` runs the same way, with the same game; it raises the version of Series 3's package release in the site's database and puts a file among Red's extras in the bucket, puts both back after, and puts back or removes every file it lets the update write into the working copy, saving nothing. `finale` runs the same way, with the same game; it fights Pokémon League fights and a loss in memory, runs the guard's transfer into the League and the door's and cancels them, and turns on the game-beaten switch 800, then puts back the switch and the drawn trainers, deletes the events it sent and the snapshots their milestones made, with their saves in the bucket, from the site and saves. `milestones` runs the same way, with the same game, and refuses to run while Red holds a snapshot in Series 3; it raises captures, two gyms (one while offline), two trainers beaten (Cintia's with the prison on and the party moved into V172 and back), two entries into El Arma Definitiva and the credits in memory, and deletes the events, the snapshots and their saves after; its autosaves save the game. `submit` runs the same way, with at most two Pokémon in the party, and also refuses to run while Red holds a snapshot in Series 3; it adds four Pokémon, turns on the game-beaten switch, submits the tournament's PC several times from the pause menu, opened from the map with its keys and the messages stood in, writes a started tournament, a minimum package version and a finished state into the site's database for a moment, and puts everything back after, its saves in the bucket included, then waits up to 10 s for the running game's own map update as `nuzlocke` does. `submit-unbeaten` runs as `submit` does, and also refuses to run while Red has submitted a tournament's PC in Series 3; it adds four Pokémon, enters El Arma Definitiva in memory, ends the run by its submit, moves the player to maps 486 and 488 and back, and puts everything back after. `gym-snapshot` runs as `submit` does, adds three Pokémon, sets the badges, and writes a round's milestone, then a round, a match and a locked team, into the site's database for a moment, and puts everything back after. `battle-mark` runs as `sync` does; it fights in memory, deletes the events it sends and saves the game once, and once more when the sync has no state of the save yet. `battle-mark-leave` or `battle-mark-lost`, and then `battle-mark-reload`, end the game in the middle of a battle or on the blackout's message after one, on a throwaway save: run `battle-mark-leave` or `battle-mark-lost`, then `z stop`, `z run --save` with the same folder, Continuar and `battle-mark-reload`, then stop, run and Continuar again and `battle-mark-reload` once more, which deletes the event from the site; the battle is recorded in `battle-mark-record.json` under the data root meanwhile. These checks kill nothing but a check's own Pokémon, so a party with no living Pokémon of its own turns `sync`'s death into a total wipe: add one first. To see a nest in game, stand before one (Bosque Ladera's is map 28 event 8, at (7, 39)) and answer Sí. What each check reads is in [Package Design → How the Checks Run](../explanation/package-design.md#how-the-checks-run).

### 5. Save

```sh
uv run z eval 'pbSave'
```

saves the game into the session's save folder, as the pause menu's save does. The next `z run` with the same `--save` offers Continuar on the load screen.

### 6. Take and restore snapshots

On an idle map:

```sh
uv run z snapshot save NAME
uv run z snapshot restore NAME
uv run z snapshot list
uv run z run --snapshot NAME
```

`save` refuses a name already taken and anything other than the idle map; `restore` and `--snapshot` refuse a snapshot whose file changed.

`sync` and `admin-revive` kill a Pokémon of their own and want a living one in the party besides the ones they add, or the death is a total wipe whose notice holds the map, and any check run after them in that session that needs an idle map, `old-settings` among them, finds none; the snapshot `living-carriage` holds one ([Package Design → How the Checks Run](../explanation/package-design.md#how-the-checks-run), `sync`):

```sh
uv run z run --snapshot living-carriage
```

### 7. Check a save being played

A check makes up deaths, captures, rewards and blackouts, which the game would send to the player's series, so check a copy of the save, with the player's key out of the working copy:

1. Stop the game with `uv run z stop`.
2. Move `z_player.json` out of the working copy (`Z_GAME_DIR`), to a folder of your own. The checks that make events fail and change nothing while it is there. The game reads the file when it starts, so moving it under a running game is not enough.
3. Copy the save, and only the save, into a save folder of its own. The other files beside it are what the sync has sent and still has to send. The save lists the events the site has not confirmed too, so a copy opened with the key would send them:

   ```sh
   mkdir ~/.local/share/enbraile/z/saves/main-check
   cp ~/.local/share/enbraile/z/saves/main/*.rxdata ~/.local/share/enbraile/z/saves/main-check/
   ```

4. Run the copy, choose Continuar, stand idle on a map and run the checks:

   ```sh
   uv run z run --save main-check
   uv run z check
   ```

5. Stop the game, delete the copy's folder, and put `z_player.json` back before launching the save being played.

The window has to be shown: `package` reads its title from Windows, which gives none for a window launched with `--hidden`.

### 8. Check several starts at once

```sh
uv run z rounds --start new --start save:NAME --start snapshot:NAME --start new+reload
```

brings each start up by itself on a working copy of its own, runs the group `newgame` on it, stops its game and prints one result per start, with the lines that failed; it fails if any start did. Each start is one of:

- `new`: a new game, driven from the title past the carriage;
- `save:NAME`: the save folder of that name, only its `.rxdata` copied, continued from the load screen;
- `snapshot:NAME`: that snapshot, booted, saved and continued, since `modes` reads the save a session began with;
- any of them with `+reload`: `draw` is run, the game is saved, stopped and continued, and `draw-reload` is run before the rest.

A save or snapshot of an older package version fails `modes` and `save-mark`, which want the running version's mark. The options:

- `--copies N` sets how many games run at once, up to 8, the default, taken from the copies no other `z rounds` holds and no game runs on. When fewer are free the command says so (`2 of 4 copies free: …`) and runs on those; when none is, it refuses (`no copy is free: …`), naming why each is taken. With at least twice as many copies as starts, each start's round is split between them, `abilities` by its requests. A round is split over at most four copies. On 2026-12-16 four starts took about 4 minutes on eight copies, and one start 2 minutes on four; the same round on one game takes about 6.
- `--seed N` fixes the RNG seed of every start; without it a random one is used, and printed.
- Named checks run only those, e.g. `uv run z rounds captures shops --start new`.

The copies are `Pokemon Z-enbraile-check-1` and up, beside the other working copies, 0.9 GB each, with data roots in `~/.local/share/enbraile/z/copies/` and ports from 24761. Each is made the first time it is used, which takes about 6 minutes for four at once, and is only brought up to date after that (6 s). Several `z rounds` share them, each on copies of its own. `Z_GAME_DIR` and `Z_BRIDGE_PORT` are not read; the starts' saves and snapshots are, from the data root, and are never written.

The checks that use the local site run one at a time, whatever the number of copies. The checks in steps of their own (`league-rewards-save`, `league-rewards-reload`, `battle-mark-leave`, `battle-mark-lost` and `battle-mark-reload`) are refused: run them by hand as in [step 4](#4-check-a-game).

Every line the checks read is in `~/.local/share/enbraile/z/rounds/<time>/`, one file per start (`<time>-2` and up when another run ended in the same second). Ctrl-C stops the games the command started and nothing else. A game's own logs are in its copy's data root, under `sessions/`, and its process's log is `worker.log` there.

### 9. Stop

```sh
uv run z stop
```

## Verification

- `z run` prints `held until a driver attaches`, and `z eval '[RUBY_VERSION, $KCODE]'` answers `["1.8.7", "UTF8"]` at tick 1.
- After a save, `~/.local/share/enbraile/z/saves/main/Game.rxdata` exists and `%USERPROFILE%\Saved Games\Pokemon Z\` is unchanged.
- The logs are in `~/.local/share/enbraile/z/sessions/<id>/`: `bridge.log`, `harness.log`, `record.jsonl`, `launch.json`.
