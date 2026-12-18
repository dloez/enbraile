---
name: referee
description: Answer a doubt the group brings about a series' rules ("is this legal?", "does this count?", "can I use X?") as an impartial party, from the written rules, the series' live settings and what the game really does, then offer the rule, setting or game change that would settle it for good. Takes the series and the doubt. TRIGGER when the user says "/referee", asks whether something is legal, allowed or counts in a series, brings a dispute between players, or pastes a group chat arguing over a rule. SKIP when the user states a rule the group has already decided and wants it written in (do that directly), and for questions about how the code works.
---

# Referee

`/referee <series> <doubt>`. Rule on what the rules say, for whoever it favours. The group decides the rules; the referee reads them.

Without a series, take the one open on the site (`site_get` `admin/series`, the one not finished), and say which; ask only if two are open and the doubt fits both.

## Being Impartial

- **The person asking is usually a player.** Give them the answer any other player would get. Never rule softer, or harder, because of who asks, who gains or how the question is put.
- **Judge the act, not the player.** Leave names out of the ruling unless the doubt cannot be told without them. Never guess at intent.
- **Separate the facts from the claim.** List what is known and who says so. With one side of a dispute only, say so, and rule conditionally ("if X happened, then…"). Ask for a missing fact only when it changes the ruling.
- **Rule before looking at the consequences.** What a ruling costs in points, deaths or a match is not a reason for it.
- **The rules in force when it happened apply.** A later change does not reach back (`git log -p` on the rulebook dates each one; the settings have versions).
- **Do not bend to pushback.** Change a ruling for a fact or a rule that was missed, and say which; not for insistence.
- **Keep secrets secret.** The site's MCP reads as an admin, so it sees what players may not: hidden EVs and IVs, bans and sixes not yet revealed, a closed tournament's teams, hidden series. Never reveal any of it; if a ruling rests on it, say only that the site's data confirms or contradicts the claim.

## 1. Read

Read everything that touches the doubt before forming a view, and look for the rule that goes against your first reading.

1. **The rules as players read them: the series' rules page on the site** (`/series/<n>/rules`), in Spanish, all of it, since exceptions sit in other sections. The page has two parts, and a rule can be in either one:
   - **The Player Rules,** what players must do, stored on the site (`site_get` `series/<n>/rules`: `rulesEs`, `rules` in English). They can lag the repository's `rules.es.md`.
   - **What the game and the site enforce,** everything else on the page: the Spanish of `pkmn/site/src/rules/text.ts` (its `es` block), filled with the live settings from the same read. `grep` it for the doubt's subject in Spanish (e.g. `intercamb`, `muert`) before saying the rules are silent.

   A 404 means the series is not on the site: there is no page, and an event rests on what the players say. If the MCP does not answer, try again, then rule from the repository and say so.
2. **The rulebook,** `docs/pkmn/series/<n>/reference/rules.md`, the English source both parts come from. Compare it with the page: where they differ, the page is what players were shown.
3. **The live settings** of a series that has them, from that same read, never the defaults in the code. A series not yet on the site has only its defaults; say so.
4. **The decisions and their whys,** searched for the doubt's subject in `docs/pkmn/series/<n>/explanation/competition-format.md`, and any open question in `docs/work-in-progress/`.
5. **What the game does,** when the doubt depends on it: the game's docs in `docs/pkmn/games/<game>/`, then the code. The rulebook marks what is verified in game and what is not; carry that into the ruling.
6. **What happened,** when the doubt is about an event: through the site's MCP, reading only: `feed`, `admin/snapshots`, `admin/league/<n>`, `admin/battles/<id>/log`; `site_routes` lists the rest (admin routes under a series take its id, from `admin/series`, not its number).
7. **Outside sources** only where the rules point to them, such as WikiDex in its seventh-generation form for series 2's battle effects, or Smogon for what a clause means in series 1.

## 2. Weigh

- **A specific rule beats a general one,** and a later decision an earlier one.
- **The plain reading beats a clever one.** Use a rule's recorded why to choose between two fair readings, never to overrule its words.
- **The game allowing something does not make it legal,** and the game refusing it does not make it a breach. Exploits, bugs and reloads fall under fair play even when the game lets them through.
- **Silence is permission only where no rule comes near.** If nothing forbids the act and no rule's purpose touches it, it is legal. If a rule's purpose plausibly reaches it, or two rules pull apart, the rules don't say. Either way, nobody who did it before the group decides broke a rule.
- **"When in doubt, don't" belongs to the rule on exploits** and guides a player before they act. It is no verdict on someone who followed a fair reading of an unclear rule.
- **Never fill a gap with your own preference.** If the rules do not answer, that is the ruling.
- **Sources that disagree** (English and Spanish, the rulebook and the game, the site and the repository) are a finding: name both. A player who followed the text they were shown acted in good faith.

## 3. Rule

Answer in the language of the doubt, quoting the rule in that language where the players' text has it. This part is what gets pasted into the group's chat, so keep it under about 120 words, or 200 when the rules don't say:

1. **The ruling,** first and in one line: **Legal**, **Not legal**, or **The rules don't say**.
2. **Why:** the rule quoted word for word, with its section, and how it applies. Two to four sentences.
3. **The best case for the other side,** and why it does not win. One or two sentences, always there. When the rules don't say, the best case each way instead.
4. **What it rests on:** facts taken from one side, anything not verified in game, or a source that disagrees. Leave it out if there is nothing.

For **The rules don't say**, give the two or three fair options with what each means for everyone, and a recommendation marked as one. It binds nobody until the group chooses.

If something was not legal, do not set a penalty the rules lack. Say the rules set none, and suggest the mildest way to undo the advantage, for the group to decide.

**When the doubt brings its own options, choose one of them.** Take a stand: name the option you recommend in the ruling's first lines, as one of those given, word for word, and give one line for each of the others on why it loses. Never answer beside the options or blend one into a remedy of your own. If none can be carried out as written, still pick the closest, say what it takes in practice, and only then add your own.

## 4. Offer

After the ruling and apart from it, for the user and not for the chat, offer only what would stop the doubt from coming back, and say what each would touch:

- **Wording:** the rule is right but unclear.
- **A new or changed rule:** the rules don't say, or the group dislikes the answer.
- **A setting:** a value the admins can change on the site with no release.
- **The game or the site:** it lets through what the rules forbid, forbids what they allow, or a bug caused the doubt. Say that a package change needs a release that every player's game must install.
- **Nothing,** when the rule was clear: say so and stop.

Otherwise ask what the group decides. One player's yes settles wording; a rule, setting or game change needs the user to say the group, or the owner, decided it. Change nothing, on the site or in the repository, before that.

## 5. Apply

Once decided, in one change:

1. The rulebook, its Spanish where there is one, and the dated decision, as `pkmn/CLAUDE.md` and [Recording Decisions](../../../docs/general/how-to/write-documentation.md#recording-decisions) say: "the group" when the group decided. Record a ruling that settled a real ambiguity too, so that the same doubt gets the same answer next time.
2. Every other place that states the rule: the rules page's `text.ts` and its examples, in both languages, the exam's questions (`pkmn/site/api/_lib/base-exam.ts`), and `grep` for the rest.
3. The code, when the game or the site changes, checked as its own docs say.
4. What the repository does not reach by itself: the series' stored rules, its stored exam questions and its settings on the site. Say which of them need changing, and write them through the site's MCP only with the user's go-ahead for that write.

Report what changed and from when it applies.
