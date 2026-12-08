# Enbraile Documentation

The home for the apps and tools our group of friends builds, grouped by category. Each category holds its own projects, with all docs in this one tree under `docs/<category>/`.

## Documentation System

This documentation follows the [Diataxis](https://diataxis.fr/) framework. We use three of the four Diataxis types (no tutorials):

- **Explanation** (`explanation/`): Understanding-oriented. Why things work the way they do, design decisions, trade-offs.
- **How-to** (`how-to/`): Problem-oriented. Step-by-step recipes.
- **Reference** (`reference/`): Information-oriented. Quick-lookup facts, dictionaries, rules.

Decisions live, dated, in the `## Decisions` section of the owning explanation doc; undecided items live in [Work in Progress](work-in-progress/index.md). Each fact has one owning doc. Before writing or editing docs, read [How to Write Documentation](general/how-to/write-documentation.md).

## General

| Document | Type | Description |
|----------|------|-------------|
| [Repository Layout](general/explanation/repository-layout.md) | Explanation | Categories, projects, and where their code and docs live |
| [Hosting](general/explanation/hosting.md) | Explanation | What runs where (Vercel, `tom`, the front door `casper`), the protection layers, and the storage and backup decisions |
| [Write Documentation](general/how-to/write-documentation.md) | How-to | How to maintain this documentation system |
| [Deploy the Vercel Projects](general/how-to/deploy-vercel-projects.md) | How-to | How the dj panel, zombies site and Showdown client deploy from GitHub Actions, and how a new Vercel project is set up |
| [Cut Home and pkmn Over to tom](general/how-to/cut-home-and-pkmn-over-to-tom.md) | How-to | The window of 2026-12-08 that moved production's home and pkmn, data, APIs and frontends, from Vercel and Neon to `tom`: the plan, its preparation and rollback, and where the window differed |

## Categories

| Category | Description |
|----------|-------------|
| [pkmn](pkmn/index.md) | Pokémon: the group's Randomlocke and the tools around it |
| [dj](dj/index.md) | The group's Discord music bot and its web panel |
| [home](home/index.md) | What the apps share: the `enbraile.vip` Discord sign-in and the `Enbraile` bot that hosts each feature as a module, with hearing and speech for them |
| [zombies](zombies/index.md) | Coaching the group through Zombies easter eggs with prepared, graded hints |

## Work in Progress

Open questions, scoped ideas and their tasks. Non-authoritative — see [Work in Progress](work-in-progress/index.md).

- [Backlog](work-in-progress/backlog.md) — open questions, one-off tasks and unscoped ideas
