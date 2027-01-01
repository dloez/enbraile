# Package Checks

What each `z check` of series 2's package looks at and what it needs to run. The exact cases and expected values are in `pkmn/games/z/src/z/harness/check.py`, never here; running the checks is [How to Run the Harness](../how-to/run-the-harness.md), and what the package does is [Package Design](../explanation/package-design.md).

`z check NAME...` attaches to the running session and prints each line it reads with `ok` or `FAIL`; with no name it runs the group `newgame`, listed in `check.py`. It does not launch or drive the game; `z rounds` does both, for several games at once ([Runtime Design → Rounds Side by Side](../explanation/runtime-design.md#rounds-side-by-side)).

## Shared Rules

- **State is put back:** each check sets up the start its cases need, in memory, and puts the save's own back. `newgame` runs at any point of the story, but `modes` refuses before the end of the carriage's event (S60).
- **A player's key stops the checks that make events** (`SENDING_CHECKS` in `check.py`): they fail before they start while `z_player.json` is in the working copy or the game has read one, since their deaths, captures and rewards would count in the series being played.
- **The challenge counts as started:** the runner sets `z_captures_started` before each check and puts it back.
- **The map's hooks are checked as registered:** checks that call a map hook by hand end with `check_map_update_reached`, which wants the running game to call it too. A game held at its first tick fails them, and `autosave`.
- **Evals return JSON as hex,** so Ruby 1.8's `String#inspect` escapes never reach the parser.

## In `newgame`

| Check | Looks at |
|-------|----------|
| `package` | Version, title and window title, the install's log line, F12's reset off |
| `settings` | `z_settings.json` equals the repository's file, and the game reads the same values |
| `modes` | Difficulty, battle style, nuzlocke flag, randomizer modes, switches and variables, starters |
| `save-mark` | The package's mark and options in the save read back from disk |
| `official` | Every species-form and move of `data/official.json` as the game reads it |
| `draw` | The seed, each window's pools, starters and the drawn Pokémon |
| `screens` | What each screen draws ([What the Screens Show](../explanation/official-gen7-data.md#what-the-screens-show)) |
| `evolutions` | Every evolution against the official data and the windows, and the nine by a known move at their levels |
| `random-pools` | Random abilities, level-up moves and TM moves are all official |
| `random-items` | The items random draws must leave out, the mints they keep, and that the site's random gifts draw from the game's own pools (`shared/z-draws.ts`) |
| `advanced-dex` | The Advanced Pokédex shows the run's abilities and allowed evolutions |
| `found-tms` | A found TM is one the player lacks, with a move of its own, with one of Z's lacking, with none and with every added one had too |
| `texts` | The package's texts are the ones shown, and fit their boxes |
| `held-items` | The held items in the state sent to the site |
| `abilities` | Abilities and move effects in battles built in memory ([Z's Own Effects](../explanation/official-gen7-data.md#zs-own-effects)) |
| `items` | Held and used items' Gen 7 effects |
| `placed-stones` | The placed Mega Stones and their roll |
| `bosses` | The story's boss fights, with the randomizer off for the boss alone |
| `battle-calls` | Calls the battle could not answer, such as Illusion's on a switch, a Choice item's holder sent in by a move, free to choose, and Caduco, never had |
| `nuzlocke` | Permadeath, revive items, total wipes and the prison's party |
| `captures` | One capture per map, legendaries, refused balls and the odds after a missed shiny |
| `nicknames` | The forced name screen |
| `replacing` | Cancelling or making a replacement with a full party |
| `trades` | The trade expert and the characters who trade, none giving a family already had, nor a plain gift; a gift, a fossil, the prison's Pokémon and the starter each told to the site once |
| `menus` | The move assistants' menus close with the cancel key |
| `autosave` | Each event that makes an autosave due |
| `strong-party` | The strong Pokémon limit |
| `level-caps` | Caps per gym, the menu's line and the Rare Candy |
| `closed` | The events closed for the whole game |
| `cafes` | One crêpe sold by each of Ciudad Luminalia's three cafés |
| `lottery` | The coupon draw of Ciudad Luminalia - Oeste: one prize, always given |
| `last-chances` | The fights about to be lost for good, told at the seven moments of the story that shut them off |
| `gym-doors` | Gym 6's doors without fights once its badge is held, and Z's own before |
| `escapes` | A cave's escape point |
| `scripted-fights` | The `trainer` events of the game's scripted fights |
| `fossils`, `digs` | Revivals and the two digs |
| `challenges` | The Battle Tower and the rematches shut |
| `postgame` | What S800 opens stays shut |
| `wild-drops` | What wild Pokémon hold |
| `battle-items` | Items used in battle come back, and none is duplicated |
| `shops`, `competitive` | The bans in marts, crafting, prizes and gifts; one of each competitive item |
| `trainers` | Trainers' moves and choices on both sides of `trainersFrom`: the pools by level, the same moves on a reload, each switch off, and a good attack used again on a target it froze |
| `megas` | Mega Evolution follows its setting |
| `gym-rewards`, `league-rewards` | Each reward's offers, draws and payment |
| `replays` | The Showdown logs of a leader's fight with a Mega Evolution, weather and a Substitute, a double battle and a wild loss |
| `fights` | The turns, KOs and faints of fights played against leaders and a wild Pokémon, the line each writes beside the save, the gym or blackout each is told with, the replay its deaths share, and how many events an upload takes |
| `shinies` | Odds, drought, the cap and the hatch's egg |
| `fallen-eggs` | No family repeated but a lost one, the eggs that follow it, and the `hatch` event |
| `prison` | The prison's three Pokémon and their stones |
| `options` | The "En Braile" section |
| `points-left` | The points left told on entering a gym |
| `sprites` | The package's sprites are the ones picked; also passes at the title |

## On Their Own

| Check | Looks at | Needs |
|-------|----------|-------|
| `nests` | The Alpha nests and story events | A party, the randomizer on |
| `draw-reload` | The draw is the same after a reload | A game closed and loaded again after `draw` |
| `league-rewards-save`, then `league-rewards-reload` | Rewards still owed survive a reload | A throwaway save, restarted between the two |
| `battle-mark-leave` or `battle-mark-lost`, then `battle-mark-reload` | A battle the game was closed in, or before saving | A throwaway save, restarted between the two |
| `checkup` | The PC check | The title or any save; sends nothing |

## Against the Local Site

These run one at a time as the seed's Red in Series 3 (key id `seed-key-red-id`, secret `seed-key-red`), on the stack [How to Verify the Site](../../../site/how-to/verify-the-site.md) leaves (`http://localhost:5173` and `pkmn/site/data/pkmn.db`, or `Z_SYNC_SITE` and `Z_SYNC_DB`). Each writes its own `z_player.json`, makes Series 3 a running series meanwhile and puts both back.

**They need** a game the package set up, idle on a map, with at most four Pokémon in the party and a living one besides those the check adds: otherwise the check's death is a total wipe, whose notice waits for a key and leaves the map busy for every later check. The snapshot `living-carriage` is such a game. Each waits up to 15 s for the map and for the site's request limit to refill.

| Check | Looks at | Needs besides |
|-------|----------|---------------|
| `sync` | Signing, one upload, the backlog after being offline, the WinHTTP fallback, the stored state | Z's random TM compatibility on |
| `sync-clock` | Times never go back when the PC's clock does | No Pokémon |
| `site-settings` | A newer settings version fetched, kept and applied | |
| `old-settings` | The site's flag for uploads on older settings | |
| `admin-revive`, `admin-gifts` | An admin's actions applied once, with a notice | |
| `team-changes` | The ability and nature changes a locked team spends | |
| `outdated-package` | An upload refused below the minimum version | |
| `series-finished` | Nothing more sent once the series is finished | |
| `package-update` | A release fetched, checked and installed, or refused whole | |
| `finale` | The finale's and the League's events | A game past the carriage |
| `milestones` | The state and save kept at each milestone | |
| `gym-snapshot` | The gym's state is from before its reward | No snapshot of Red's in Series 3 |
| `submit`, `submit-unbeaten` | The tournament's PC, after the credits or ending the run | At most two Pokémon in the party; no snapshot, or no tournament PC, of Red's in Series 3 |
| `battle-mark` | The mark a battle leaves until it is saved | |
