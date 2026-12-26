import { type SQL, sql } from "drizzle-orm";
import Database from "better-sqlite3";
import { type AnySQLiteColumn, check, customType, foreignKey, index, integer, primaryKey, sqliteTable, text, unique, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { Foe } from "../../shared/feed.js";
import type { ExportReport, Snapshot } from "../../shared/snapshot.js";
import { DEFAULT_ABILITY_SETAS, DEFAULT_MINT_PRICE, type ReleaseManifest } from "../../shared/games.js";
import { TOURNAMENT_STATES, TOURNAMENT_TEAM_SIZE, FAINTED_PER_GAME, GAMES_TO_WIN, LEAGUE_COMBATS, LEAGUE_LEVEL, LEAGUE_MODES, MATCH_GAMES, PARTY_SIZE, type TryMember } from "../../shared/league.js";
import { DEFAULT_FREE_POOL, DEFAULT_POOL, type FreePool, type TeamPool } from "../../shared/pool.js";
import type { DroppedMember, TeamSlots } from "../../shared/team.js";
import type { GameDex } from "../../shared/game-dex.js";
import type { ReachGraph } from "./map-reach.js";
import type { GameItem, ItemIcons } from "../../shared/items.js";
import type { ItemMap, MapArt } from "../../shared/map-items.js";
import type { TmRolls, World } from "./export/export.js";
import { INGESTION_MODES, MID_SERIES_ENTRIES, MILESTONE_MARKS, SCENES, SERIES_STATES } from "../../shared/series.js";
import { DEFAULT_SHOWDOWN, type SeriesShowdown } from "../../shared/showdown.js";
import { QUIZ_PHASES, type QuizStep } from "../../shared/wrapped.js";
import type { GameLevels, SeriesSettings } from "../../shared/series-settings.js";
import type { ExamAnswer, Said } from "../../shared/exam.js";
import { EVENT_KINDS, REACTIONS } from "../../shared/feed.js";
import { type ActionGift, type ActionPokemon, GAME_ACTION_KINDS, GAME_ACTION_OUTCOMES, type SyncState, type ChargedChange } from "../../shared/sync.js";

const now = sql`(cast(unixepoch('subsec') * 1000 as integer))`;

const stamp = (name: string) => integer(name, { mode: "timestamp_ms" });

const flag = (name: string) => integer(name, { mode: "boolean" });

const json = <T>(name: string) => text(name, { mode: "json" }).$type<T>();

const decoder = new Database(":memory:").prepare<[Buffer], string>("select json(?)").pluck();

const jsonb = <T>(name: string) =>
  customType<{ data: T; driverData: Buffer }>({
    dataType: () => "blob",
    toDriver: (value) => sql`jsonb(${JSON.stringify(value)})` as never,
    fromDriver: (value) => JSON.parse(decoder.get(value) as string) as T,
  })(name);

const oneOf = (name: string, column: AnySQLiteColumn, values: readonly string[]) =>
  check(name, sql`${column} IN (${sql.raw(values.map((value) => `'${value}'`).join(", "))})`);

const n = (value: number): SQL => sql.raw(String(value));

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  image: text("image"),
  admin: flag("admin").notNull().default(false),
  allowed: flag("allowed").notNull().default(false),
  pkmnRequestedAt: stamp("pkmn_requested_at"),
  createdAt: stamp("created_at").notNull().default(now),
  updatedAt: stamp("updated_at")
    .notNull()
    .default(now)
    .$onUpdate(() => new Date()),
});

export const oauthCode = sqliteTable("oauth_code", {
  codeHash: text("code_hash").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  client: text("client").notNull(),
  redirect: text("redirect").notNull(),
  challenge: text("challenge").notNull(),
  expiresAt: stamp("expires_at").notNull(),
});

export const oauthToken = sqliteTable(
  "oauth_token",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: stamp("created_at").notNull().default(now),
    expiresAt: stamp("expires_at").notNull(),
  },
  (table) => [index("oauth_token_user_id_idx").on(table.userId)],
);

export const game = sqliteTable("game", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  fileKey: text("file_key"),
  fileName: text("file_name"),
  fileSize: integer("file_size"),
  uploadedAt: stamp("uploaded_at"),
  baseBuild: text("base_build"),
  itemIcons: json<ItemIcons>("item_icons"),
  items: json<GameItem[]>("items"),
  itemMaps: json<ItemMap[]>("item_maps"),
  mapArt: json<MapArt>("map_art"),
  mapReach: json<ReachGraph>("map_reach"),
  dex: json<GameDex>("dex"),
  levels: json<GameLevels>("levels"),
  abilitySetas: integer("ability_setas").notNull().default(DEFAULT_ABILITY_SETAS),
  mintPrice: integer("mint_price").notNull().default(DEFAULT_MINT_PRICE),
  releaseManifest: json<ReleaseManifest>("release_manifest"),
  createdAt: stamp("created_at").notNull().default(now),
});

export const series = sqliteTable(
  "series",
  {
    id: text("id").primaryKey(),
    number: integer("number").notNull().unique(),
    name: text("name").notNull(),
    gameId: text("game_id").references(() => game.id, { onDelete: "restrict" }),
    scene: text("scene", { enum: SCENES }).notNull().default("night"),
    showdown: json<SeriesShowdown>("showdown").notNull().default(DEFAULT_SHOWDOWN),
    battleLevel: integer("battle_level").notNull().default(LEAGUE_LEVEL),
    ingestion: text("ingestion", { enum: INGESTION_MODES }).notNull().default("manual"),
    siteSpends: flag("site_spends").notNull().default(true),
    minPackageVersion: integer("min_package_version"),
    rules: text("rules").notNull().default(""),
    rulesEs: text("rules_es").notNull().default(""),
    state: text("state", { enum: SERIES_STATES }).notNull().default("draft"),
    hidden: flag("hidden").notNull().default(false),
    examGate: flag("exam_gate").notNull().default(false),
    saveGate: flag("save_gate").notNull().default(false),
    startedAt: stamp("started_at"),
    finishedAt: stamp("finished_at"),
    createdAt: stamp("created_at").notNull().default(now),
  },
  (table) => [
    oneOf("series_scene", table.scene, SCENES),
    oneOf("series_ingestion", table.ingestion, INGESTION_MODES),
    oneOf("series_state", table.state, SERIES_STATES),
  ],
);

export const seriesSettings = sqliteTable(
  "series_settings",
  {
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    settings: json<SeriesSettings>("settings").notNull(),
    changedBy: text("changed_by").references(() => user.id, { onDelete: "set null" }),
    changedAt: stamp("changed_at").notNull().default(now),
  },
  (table) => [primaryKey({ columns: [table.seriesId, table.version] }), check("series_settings_version", sql`${table.version} >= 1`)],
);

export const seriesPlayer = sqliteTable(
  "series_player",
  {
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    examPassedAt: stamp("exam_passed_at"),
    addedAt: stamp("added_at"),
    enteredWith: text("entered_with", { enum: MID_SERIES_ENTRIES }),
    enteredAt: stamp("entered_at"),
  },
  (table) => [primaryKey({ columns: [table.seriesId, table.userId] }), index("series_player_user_id_idx").on(table.userId)],
);

export const examQuestion = sqliteTable(
  "exam_question",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    question: json<Said>("question").notNull(),
    answers: json<ExamAnswer[]>("answers").notNull(),
    why: json<Said>("why").notNull(),
    section: json<Said>("section").notNull(),
    createdAt: stamp("created_at").notNull().default(now),
  },
  (table) => [index("exam_question_series_id_idx").on(table.seriesId)],
);

export const playerKey = sqliteTable(
  "player_key",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id").notNull(),
    userId: text("user_id").notNull(),
    secret: text("secret").notNull().unique(),
    createdAt: stamp("created_at").notNull().default(now),
    revokedAt: stamp("revoked_at"),
    revokedBy: text("revoked_by").references(() => user.id, { onDelete: "restrict" }),
  },
  (table) => [
    foreignKey({ columns: [table.seriesId, table.userId], foreignColumns: [seriesPlayer.seriesId, seriesPlayer.userId] }).onDelete("cascade"),
    uniqueIndex("player_key_held_idx").on(table.seriesId, table.userId).where(sql`${table.revokedAt} is null`),
    index("player_key_user_id_idx").on(table.userId),
  ],
);

export const playerState = sqliteTable(
  "player_state",
  {
    seriesId: text("series_id").notNull(),
    userId: text("user_id").notNull(),
    state: json<SyncState>("state").notNull(),
    stateAt: stamp("state_at").notNull(),
    lastEvent: text("last_event"),
    syncedAt: stamp("synced_at").notNull(),
    packageVersion: integer("package_version"),
    settingsVersion: integer("settings_version"),
    answeredVersion: integer("answered_version"),
    oldSettingsAt: stamp("old_settings_at"),
  },
  (table) => [
    primaryKey({ columns: [table.seriesId, table.userId] }),
    foreignKey({ columns: [table.seriesId, table.userId], foreignColumns: [seriesPlayer.seriesId, seriesPlayer.userId] }).onDelete("cascade"),
    index("player_state_user_id_idx").on(table.userId),
  ],
);

export const gameAction = sqliteTable(
  "game_action",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id").notNull(),
    userId: text("user_id").notNull(),
    kind: text("kind", { enum: GAME_ACTION_KINDS }).notNull(),
    personalId: integer("personal_id"),
    pokemon: json<ActionPokemon>("pokemon"),
    gift: json<ActionGift>("gift"),
    change: json<ChargedChange>("change"),
    teamId: text("team_id").references((): AnySQLiteColumn => team.id, { onDelete: "set null" }),
    queuedBy: text("queued_by").references(() => user.id, { onDelete: "restrict" }),
    queuedAt: stamp("queued_at").notNull().default(now),
    outcome: text("outcome", { enum: GAME_ACTION_OUTCOMES }),
    closedAt: stamp("closed_at"),
    eventId: text("event_id"),
    reason: text("reason"),
    failure: text("failure"),
  },
  (table) => [
    foreignKey({ columns: [table.seriesId, table.userId], foreignColumns: [seriesPlayer.seriesId, seriesPlayer.userId] }).onDelete("cascade"),
    index("game_action_player_idx").on(table.seriesId, table.userId),
    index("game_action_user_id_idx").on(table.userId),
    index("game_action_team_id_idx").on(table.teamId),
    check("game_action_source", sql`(${table.queuedBy} IS NULL) = (${table.change} IS NOT NULL)`),
    oneOf("game_action_kind", table.kind, GAME_ACTION_KINDS),
    oneOf("game_action_outcome", table.outcome, GAME_ACTION_OUTCOMES),
  ],
);

export const milestone = sqliteTable(
  "milestone",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    mark: text("mark", { enum: MILESTONE_MARKS }).notNull().default("none"),
  },
  (table) => [
    unique("milestone_series_position_unique").on(table.seriesId, table.position),
    unique("milestone_series_name_unique").on(table.seriesId, table.name),
    oneOf("milestone_mark", table.mark, MILESTONE_MARKS),
  ],
);

export const save = sqliteTable(
  "save",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    progressId: text("progress_id").references(() => milestone.id, { onDelete: "set null" }),
    progressSetBy: text("progress_set_by").references(() => user.id, { onDelete: "restrict" }),
    progressSetAt: stamp("progress_set_at"),
    hatchedSet: integer("hatched_set"),
    hatchedSetBy: text("hatched_set_by").references(() => user.id, { onDelete: "restrict" }),
    hatchedSetAt: stamp("hatched_set_at"),
    hatchedImported: flag("hatched_imported").notNull().default(false),
    createdAt: stamp("created_at").notNull().default(now),
  },
  (table) => [
    unique("save_series_user_unique").on(table.seriesId, table.userId),
    index("save_user_id_idx").on(table.userId),
    check("save_progress_source", sql`${table.progressId} IS NULL OR (${table.progressSetBy} IS NOT NULL AND ${table.progressSetAt} IS NOT NULL)`),
    check(
      "save_hatched_source",
      sql`(${table.hatchedSet} IS NULL AND NOT ${table.hatchedImported}) OR (${table.hatchedSet} IS NOT NULL AND ${table.hatchedSetAt} IS NOT NULL AND (${table.hatchedSetBy} IS NULL) = ${table.hatchedImported})`,
    ),
  ],
);

export const snapshot = sqliteTable(
  "snapshot",
  {
    id: text("id").primaryKey(),
    saveId: text("save_id")
      .notNull()
      .references(() => save.id, { onDelete: "cascade" }),
    milestoneId: text("milestone_id")
      .notNull()
      .references(() => milestone.id, { onDelete: "cascade" }),
    fileKey: text("file_key").notNull(),
    fileName: text("file_name").notNull(),
    fileSize: integer("file_size").notNull(),
    slot: text("slot"),
    data: jsonb<Snapshot>("data").notNull(),
    world: jsonb<World>("world"),
    missing: jsonb<ExportReport>("missing"),
    tmRolls: jsonb<TmRolls>("tm_rolls"),
    rolledKey: text("rolled_key"),
    pokemon: integer("pokemon").notNull(),
    fainted: integer("fainted").notNull(),
    faintedSet: integer("fainted_set"),
    faintedSetBy: text("fainted_set_by").references(() => user.id, { onDelete: "restrict" }),
    faintedSetAt: stamp("fainted_set_at"),
    livesSet: integer("lives_set"),
    livesSetBy: text("lives_set_by").references(() => user.id, { onDelete: "restrict" }),
    livesSetAt: stamp("lives_set_at"),
    movedBy: text("moved_by").references(() => user.id, { onDelete: "restrict" }),
    movedAt: stamp("moved_at"),
    uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
    takenAt: stamp("taken_at").notNull().default(now),
  },
  (table) => [
    unique("snapshot_save_milestone_unique").on(table.saveId, table.milestoneId),
    index("snapshot_milestone_id_idx").on(table.milestoneId),
    check("snapshot_fainted_source", sql`${table.faintedSet} IS NULL OR (${table.faintedSetBy} IS NOT NULL AND ${table.faintedSetAt} IS NOT NULL)`),
    check("snapshot_lives_source", sql`${table.livesSet} IS NULL OR (${table.livesSetBy} IS NOT NULL AND ${table.livesSetAt} IS NOT NULL)`),
    check("snapshot_moved_source", sql`(${table.movedBy} IS NULL) = (${table.movedAt} IS NULL)`),
  ],
);

export const team = sqliteTable(
  "team",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    size: integer("size").notNull().default(6),
    anyPokemon: flag("any_pokemon").notNull().default(false),
    private: flag("private").notNull().default(true),
    slots: json<TeamSlots>("slots").notNull(),
    pool: json<TeamPool>("pool").notNull().default(DEFAULT_POOL),
    freePool: json<FreePool>("free_pool").notNull().default(DEFAULT_FREE_POOL),
    createdAt: stamp("created_at").notNull().default(now),
    updatedAt: stamp("updated_at")
      .notNull()
      .default(now)
      .$onUpdate(() => new Date()),
    matchId: text("match_id").references((): AnySQLiteColumn => leagueMatch.id, { onDelete: "cascade" }),
    tournamentId: text("tournament_id").references((): AnySQLiteColumn => tournament.id, { onDelete: "cascade" }),
    lockedAt: stamp("locked_at"),
    lockedBy: text("locked_by").references(() => user.id, { onDelete: "set null" }),
    fixedBy: text("fixed_by").references(() => user.id, { onDelete: "set null" }),
    fixedAt: stamp("fixed_at"),
    dropped: json<DroppedMember[]>("dropped").notNull().default([]),
  },
  (table) => [
    index("team_owner_id_idx").on(table.ownerId),
    unique("team_match_owner_unique").on(table.matchId, table.ownerId),
    unique("team_tournament_owner_unique").on(table.tournamentId, table.ownerId),
    check("team_one_league", sql`${table.matchId} IS NULL OR ${table.tournamentId} IS NULL`),
    check("team_size", sql`${table.size} BETWEEN 6 AND 8`),
    check("team_slots_size", sql`json_array_length(${table.slots}) = ${table.size}`),
    check("team_locked_by", sql`${table.lockedBy} IS NULL OR ${table.lockedAt} IS NOT NULL`),
  ],
);

export const pokemonSet = sqliteTable(
  "pokemon_set",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    species: text("species").notNull(),
    name: text("name").notNull(),
    notes: text("notes").notNull().default(""),
    item: text("item"),
    ability: text("ability"),
    nature: text("nature"),
    moves: json<(string | null)[]>("moves").notNull(),
    tags: json<string[]>("tags"),
    createdAt: stamp("created_at").notNull().default(now),
    updatedAt: stamp("updated_at")
      .notNull()
      .default(now)
      .$onUpdate(() => new Date()),
  },
  (table) => [index("pokemon_set_owner_series_species_idx").on(table.ownerId, table.seriesId, table.species), check("pokemon_set_moves", sql`json_array_length(${table.moves}) = 4`)],
);

export const playerTag = sqliteTable(
  "player_tag",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: stamp("created_at").notNull().default(now),
  },
  (table) => [index("player_tag_owner_id_idx").on(table.ownerId)],
);

export const pokemonTag = sqliteTable(
  "pokemon_tag",
  {
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    tags: json<string[]>("tags").notNull(),
    updatedAt: stamp("updated_at")
      .notNull()
      .default(now)
      .$onUpdate(() => new Date()),
  },
  (table) => [primaryKey({ columns: [table.ownerId, table.key] })],
);

export const teamSource = sqliteTable(
  "team_source",
  {
    teamId: text("team_id")
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
    snapshotId: text("snapshot_id")
      .notNull()
      .references(() => snapshot.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
  },
  (table) => [primaryKey({ columns: [table.teamId, table.snapshotId] }), index("team_source_snapshot_id_idx").on(table.snapshotId)],
);

export const teamLiveSource = sqliteTable(
  "team_live_source",
  {
    teamId: text("team_id")
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
    seriesId: text("series_id").notNull(),
    userId: text("user_id").notNull(),
    position: integer("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.teamId, table.seriesId, table.userId] }),
    foreignKey({ columns: [table.seriesId, table.userId], foreignColumns: [playerState.seriesId, playerState.userId] }).onDelete("cascade"),
    index("team_live_source_series_user_idx").on(table.seriesId, table.userId),
  ],
);

export const leagueRound = sqliteTable(
  "league_round",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    milestoneId: text("milestone_id")
      .notNull()
      .references(() => milestone.id, { onDelete: "restrict" }),
    mode: text("mode", { enum: LEAGUE_MODES }).notNull(),
    byeId: text("bye_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: stamp("created_at").notNull().default(now),
  },
  (table) => [unique("league_round_milestone_unique").on(table.milestoneId), index("league_round_series_id_idx").on(table.seriesId), oneOf("league_round_mode", table.mode, LEAGUE_MODES)],
);

export const tournament = sqliteTable(
  "league_tournament",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .unique("league_tournament_series_unique")
      .references(() => series.id, { onDelete: "cascade" }),
    mode: text("mode", { enum: LEAGUE_MODES }).notNull(),
    state: text("state", { enum: TOURNAMENT_STATES }).notNull(),
    openedBy: text("opened_by").references(() => user.id, { onDelete: "set null" }),
    openedAt: stamp("opened_at").notNull().default(now),
    startedBy: text("started_by").references(() => user.id, { onDelete: "set null" }),
    startedAt: stamp("started_at"),
  },
  (table) => [oneOf("league_tournament_mode", table.mode, LEAGUE_MODES), oneOf("league_tournament_state", table.state, TOURNAMENT_STATES)],
);

export const tournamentEntrant = sqliteTable(
  "league_tournament_entrant",
  {
    tournamentId: text("tournament_id")
      .notNull()
      .references(() => tournament.id, { onDelete: "cascade" }),
    playerId: text("player_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    seed: integer("seed").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tournamentId, table.playerId] }),
    unique("league_tournament_entrant_seed_unique").on(table.tournamentId, table.seed),
    index("league_tournament_entrant_player_id_idx").on(table.playerId),
    check("league_tournament_entrant_seed", sql`${table.seed} >= 1`),
  ],
);

export const leagueMatch = sqliteTable(
  "league_match",
  {
    id: text("id").primaryKey(),
    roundId: text("round_id").references(() => leagueRound.id, { onDelete: "cascade" }),
    tournamentId: text("tournament_id").references(() => tournament.id, { onDelete: "cascade" }),
    slot: text("slot"),
    position: integer("position").notNull(),
    playerA: text("player_a")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    playerB: text("player_b")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    gamesA: integer("games_a"),
    gamesB: integer("games_b"),
    faintedA: integer("fainted_a"),
    faintedB: integer("fainted_b"),
    createdAt: stamp("created_at").notNull().default(now),
  },
  (table) => [
    unique("league_match_round_position_unique").on(table.roundId, table.position),
    unique("league_match_tournament_slot_unique").on(table.tournamentId, table.slot),
    check("league_match_home", sql`(${table.roundId} IS NULL) <> (${table.tournamentId} IS NULL) AND (${table.tournamentId} IS NULL) = (${table.slot} IS NULL)`),
    index("league_match_player_a_idx").on(table.playerA),
    index("league_match_player_b_idx").on(table.playerB),
    check("league_match_two_players", sql`${table.playerA} <> ${table.playerB}`),
    check(
      "league_match_score",
      sql`(${table.gamesA} IS NULL) = (${table.gamesB} IS NULL) AND (${table.gamesA} IS NULL OR (${table.gamesA} BETWEEN 0 AND ${n(GAMES_TO_WIN)} AND ${table.gamesB} BETWEEN 0 AND ${n(GAMES_TO_WIN)} AND ${table.gamesA} <> ${table.gamesB} AND max(${table.gamesA}, ${table.gamesB}) = ${n(GAMES_TO_WIN)}))`,
    ),
    check("league_match_fainted", sql`(${table.faintedA} IS NULL OR ${table.faintedA} >= 0) AND (${table.faintedB} IS NULL OR ${table.faintedB} >= 0)`),
  ],
);

export const leagueGame = sqliteTable(
  "league_game",
  {
    id: text("id").primaryKey(),
    matchId: text("match_id")
      .notNull()
      .references(() => leagueMatch.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    winnerId: text("winner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    faintedA: integer("fainted_a").notNull(),
    faintedB: integer("fainted_b").notNull(),
    replay: text("replay"),
    recordedBy: text("recorded_by").references(() => user.id, { onDelete: "set null" }),
    recordedAt: stamp("recorded_at").notNull().default(now),
  },
  (table) => [
    unique("league_game_match_number_unique").on(table.matchId, table.number),
    check("league_game_number", sql`${table.number} BETWEEN 1 AND ${n(MATCH_GAMES)}`),
    check("league_game_fainted", sql`${table.faintedA} BETWEEN 0 AND ${n(FAINTED_PER_GAME)} AND ${table.faintedB} BETWEEN 0 AND ${n(FAINTED_PER_GAME)}`),
  ],
);

export const gameSide = sqliteTable(
  "league_game_side",
  {
    matchId: text("match_id")
      .notNull()
      .references(() => leagueMatch.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    playerId: text("player_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ban: integer("ban"),
    bannedAt: stamp("banned_at"),
    picks: json<number[]>("picks"),
    pickedAt: stamp("picked_at"),
  },
  (table) => [
    primaryKey({ columns: [table.matchId, table.number, table.playerId] }),
    index("league_game_side_player_id_idx").on(table.playerId),
    check("league_game_side_number", sql`${table.number} BETWEEN 1 AND ${n(MATCH_GAMES)}`),
    check("league_game_side_ban", sql`(${table.ban} IS NULL) = (${table.bannedAt} IS NULL) AND (${table.ban} IS NULL OR ${table.ban} BETWEEN 0 AND ${n(TOURNAMENT_TEAM_SIZE - 1)})`),
    check("league_game_side_picks", sql`(${table.picks} IS NULL) = (${table.pickedAt} IS NULL)`),
  ],
);

export const SHOWDOWN_OUTCOMES = ["pending", "recorded", "tie", "notNext", "refused"] as const;

export const showdownBattle = sqliteTable(
  "showdown_battle",
  {
    id: text("id").primaryKey(),
    matchId: text("match_id").references(() => leagueMatch.id, { onDelete: "cascade" }),
    eventId: text("event_id").references(() => seriesEvent.id, { onDelete: "cascade" }),
    number: integer("number"),
    winnerId: text("winner_id").references(() => user.id, { onDelete: "set null" }),
    leftA: integer("left_a"),
    leftB: integer("left_b"),
    logKey: text("log_key").notNull(),
    outcome: text("outcome", { enum: SHOWDOWN_OUTCOMES }),
    players: json<string[]>("players"),
    format: text("format"),
    foes: json<Foe[]>("foes"),
    endedAt: stamp("ended_at").notNull().default(now),
  },
  (table) => [
    index("showdown_battle_match_id_idx").on(table.matchId),
    uniqueIndex("showdown_battle_event_id_idx").on(table.eventId),
    check("showdown_battle_number", sql`${table.number} BETWEEN 1 AND ${n(MATCH_GAMES)}`),
    check("showdown_battle_left", sql`${table.leftA} >= 0 AND ${table.leftB} >= 0`),
    oneOf("showdown_battle_outcome", table.outcome, SHOWDOWN_OUTCOMES),
    check(
      "showdown_battle_kind",
      sql`CASE WHEN ${table.matchId} IS NULL THEN ${table.number} IS NULL AND ${table.winnerId} IS NULL AND ${table.leftA} IS NULL AND ${table.leftB} IS NULL AND ${table.outcome} IS NULL AND ${table.players} IS NOT NULL AND ${table.format} IS NOT NULL ELSE ${table.number} IS NOT NULL AND ${table.leftA} IS NOT NULL AND ${table.leftB} IS NOT NULL AND ${table.outcome} IS NOT NULL AND ${table.players} IS NULL AND ${table.format} IS NULL END`,
    ),
  ],
);

export const leagueTry = sqliteTable(
  "league_try",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    playerId: text("player_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    teamId: text("team_id").references(() => team.id, { onDelete: "set null" }),
    combatsWon: integer("combats_won").notNull(),
    members: json<TryMember[]>("members").notNull(),
    loggedBy: text("logged_by").references(() => user.id, { onDelete: "set null" }),
    loggedAt: stamp("logged_at").notNull().default(now),
    editedBy: text("edited_by").references(() => user.id, { onDelete: "set null" }),
    editedAt: stamp("edited_at"),
  },
  (table) => [
    index("league_try_series_id_idx").on(table.seriesId),
    index("league_try_player_id_idx").on(table.playerId),
    index("league_try_team_id_idx").on(table.teamId),
    check("league_try_combats", sql`${table.combatsWon} BETWEEN 0 AND ${n(LEAGUE_COMBATS)}`),
    check("league_try_members", sql`json_array_length(${table.members}) BETWEEN 1 AND ${n(PARTY_SIZE)}`),
  ],
);

export const leagueClock = sqliteTable(
  "league_clock",
  {
    id: integer("id").primaryKey(),
    value: integer("value").notNull(),
  },
  (table) => [check("league_clock_one_row", sql`${table.id} = 1`)],
);

export const quizSession = sqliteTable(
  "quiz_session",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    hostId: text("host_id").references(() => user.id, { onDelete: "set null" }),
    phase: text("phase", { enum: QUIZ_PHASES }).notNull().default("lobby"),
    step: integer("step").notNull().default(-1),
    closed: flag("closed").notNull().default(false),
    version: integer("version").notNull().default(0),
    openedAt: stamp("opened_at"),
    script: json<QuizStep[]>("script").notNull(),
    createdAt: stamp("created_at").notNull().default(now),
    finishedAt: stamp("finished_at"),
  },
  (table) => [
    index("quiz_session_series_id_idx").on(table.seriesId),
    uniqueIndex("quiz_session_one_open").on(table.seriesId).where(sql`${table.phase} <> 'final'`),
    oneOf("quiz_session_phase", table.phase, QUIZ_PHASES),
  ],
);

export const quizPlayer = sqliteTable(
  "quiz_player",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => quizSession.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    joinedAt: stamp("joined_at").notNull().default(now),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.userId] })],
);

export const quizAnswer = sqliteTable(
  "quiz_answer",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => quizSession.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    step: integer("step").notNull(),
    choice: integer("choice").notNull(),
    points: integer("points").notNull(),
    answeredAt: stamp("answered_at").notNull().default(now),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.userId, table.step] })],
);

export const quizBet = sqliteTable(
  "quiz_bet",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => quizSession.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    gamesA: integer("games_a").notNull(),
    gamesB: integer("games_b").notNull(),
    placedAt: stamp("placed_at").notNull().default(now),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.userId] })],
);

export const quizVote = sqliteTable(
  "quiz_vote",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => quizSession.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    poll: text("poll").notNull(),
    choice: integer("choice").notNull(),
    votedAt: stamp("voted_at").notNull().default(now),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.userId, table.poll] })],
);

export const seriesEvent = sqliteTable(
  "series_event",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: EVENT_KINDS }).notNull(),
    at: stamp("at").notNull(),
    data: json<unknown>("data").notNull(),
    createdAt: stamp("created_at").notNull().default(now),
    uncountedBy: text("uncounted_by").references(() => user.id, { onDelete: "restrict" }),
    uncountedAt: stamp("uncounted_at"),
  },
  (table) => [index("series_event_series_id_idx").on(table.seriesId, table.at), index("series_event_user_id_idx").on(table.userId), oneOf("series_event_kind", table.kind, EVENT_KINDS)],
);

export const feedReaction = sqliteTable(
  "feed_reaction",
  {
    eventId: text("event_id")
      .notNull()
      .references(() => seriesEvent.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    glyph: text("glyph", { enum: REACTIONS }).notNull(),
    reactedAt: stamp("reacted_at").notNull().default(now),
  },
  (table) => [primaryKey({ columns: [table.eventId, table.userId] }), oneOf("feed_reaction_glyph", table.glyph, REACTIONS)],
);
