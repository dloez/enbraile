# pkmn

The group's Pokémon projects: the series we play, the games they are played on, and the tools built around them. Code lives in `pkmn/`; its docs live here.

## Series

One playthrough of a game by the group, numbered, each with its own rulebook (`series/<n>/`). A game may be replayed in a later series ([Repository Layout → Games and Series](../general/explanation/repository-layout.md#games-and-series)).

| Series | Game | Docs |
|--------|------|------|
| 1 | Añil | [Rules](series/1/reference/rules.md), [dictionary](series/1/reference/dictionary.md), [competition format](series/1/explanation/competition-format.md) |
| 2 | Pokémon Z | [Rules](series/2/reference/rules.md) ([the Player Rules in Spanish](series/2/reference/rules.es.md)), [dictionary](series/2/reference/dictionary.md), [competition format](series/2/explanation/competition-format.md) |

## Games

What belongs to one game: its code in `pkmn/games/<game>/`, its docs in `games/<game>/`.

### Añil (series 1)

The `anil` command installs the game with the Randomlocke mod, builds the zip the site takes, and launches, reads and drives the game through a bridge.

- **Explanation:** [runtime](games/anil/explanation/runtime-design.md), [Randomlocke mod](games/anil/explanation/randomlocke-design.md), [navigation](games/anil/explanation/navigation-design.md), [dialog](games/anil/explanation/dialog-design.md), [menus](games/anil/explanation/menu-design.md), [battle layer](games/anil/explanation/battle-layer-design.md), [damage calc](games/anil/explanation/damage-calc-design.md), [knowledge view](games/anil/explanation/knowledge-view-design.md), [game database](games/anil/explanation/game-database-design.md), [rules engine](games/anil/explanation/rules-engine-design.md), [game setup](games/anil/explanation/game-setup.md)
- **How-to:** [install the game](games/anil/how-to/install-the-game.md), [run the harness](games/anil/how-to/run-the-harness.md), [check the mod](games/anil/how-to/check-the-mod.md)
- **Reference:** [runtime](games/anil/reference/runtime.md), [dictionary](games/anil/reference/dictionary.md), [battle mechanics](games/anil/reference/battle-mechanics.md), [game data](games/anil/reference/game-data.md), [IVs and EVs](games/anil/reference/ivs-evs.md), [League, Pokévial and candy cups](games/anil/reference/league.md), [level caps](games/anil/reference/level-caps.md), [menus](games/anil/reference/menus.md), [Nuzlocke](games/anil/reference/nuzlocke.md), [progression](games/anil/reference/progression.md), [randomizer](games/anil/reference/randomizer.md), [shinies](games/anil/reference/shinies.md), [state](games/anil/reference/state.md), [world](games/anil/reference/world.md)

### Pokémon Z (series 2)

The `z` command installs the game with series 2's package, which enforces the series' rules in game and syncs with the site, builds the zip the site takes, and launches, reads, drives and checks the game through a bridge.

- **Explanation:** [runtime](games/z/explanation/runtime-design.md), [package](games/z/explanation/package-design.md), [official Gen 7 data](games/z/explanation/official-gen7-data.md)
- **How-to:** [install the game](games/z/how-to/install-the-game.md), [run the harness](games/z/how-to/run-the-harness.md)
- **Reference:** [runtime](games/z/reference/runtime.md), [package checks](games/z/reference/checks.md), [dictionary](games/z/reference/dictionary.md), [story and fights](games/z/reference/story.md), [level caps](games/z/reference/level-caps.md), [shinies](games/z/reference/shinies.md), [species and forms](games/z/reference/species.md), [changes to official data](games/z/reference/official-data.md), [changes to official learnsets](games/z/reference/official-learnsets.md), [Mega Evolution](games/z/reference/mega-evolution.md), [items and shops](games/z/reference/items.md), [challenge modes](games/z/reference/modes.md), [randomizer](games/z/reference/randomizer.md), [save format](games/z/reference/saves.md)

## Projects

Each project's code is in `pkmn/<project>/`, its docs in `<project>/`.

### Site

The web app at `pkmn.enbraile.vip`: the feed, series, leagues, PCs and teams, in English and Spanish, with its admin pages and API.

- **Explanation:** [the site](site/explanation/site.md) (stack, accounts, look, snapshots, storage), [games and the sync](site/explanation/games.md), [series](site/explanation/series.md), [league](site/explanation/league.md), [feed](site/explanation/feed.md), [Team Builder](site/explanation/team-builder.md), [save export](site/explanation/save-export.md), [MCP server](site/explanation/mcp.md)
- **How-to:** [add a page](site/how-to/add-a-page-to-the-site.md), [run and deploy it](site/how-to/run-and-deploy-the-site.md), [run its API on tom](site/how-to/run-the-api-on-tom.md), [verify it](site/how-to/verify-the-site.md) (with a page per area), [use the MCP server](site/how-to/use-the-mcp.md)
- **Reference:** [design system](site/reference/design-system.md), [snapshot format](site/reference/snapshot.md)

### Showdown

The group's private Pokémon Showdown at `showdown.enbraile.vip`, signed in with the site account, where league and tournament games are played and recorded.

- **Explanation:** [the private Showdown](showdown/explanation/showdown.md)
- **How-to:** [run it locally](showdown/how-to/run-showdown-locally.md), [deploy it](showdown/how-to/deploy-showdown.md), [mirror its sprites and sounds](showdown/how-to/mirror-showdown-assets.md)

### Wonder

An AI agent that plays its own run of Añil's Randomlocke. Not migrated: it lives outside Enbraile for now.
