import { sql } from "drizzle-orm";
import { type AnyPgColumn, bigint, boolean, check, index, integer, jsonb, pgEnum, pgSequence, pgTable, primaryKey, text, timestamp, unique, uniqueIndex } from "drizzle-orm/pg-core";
import type { ExportReport, Snapshot } from "../../shared/snapshot.js";
import { DEFAULT_ABILITY_SETAS, DEFAULT_MINT_PRICE } from "../../shared/games.js";
import { CUP_STATES, CUP_TEAM_SIZE, FAINTED_PER_GAME, GAMES_TO_WIN, LEAGUE_COMBATS, LEAGUE_MODES, MATCH_GAMES, PARTY_SIZE, type TryMember } from "../../shared/league.js";
import { DEFAULT_FREE_POOL, DEFAULT_POOL, type FreePool, type TeamPool } from "../../shared/pool.js";
import type { TeamSlots } from "../../shared/team.js";
import type { ItemIcons } from "../../shared/items.js";
import type { TmRolls, World } from "./export/export.js";
import { INGESTION_MODES, MILESTONE_MARKS, SCENES, SERIES_STATES } from "../../shared/series.js";
import { QUIZ_PHASES, type QuizStep } from "../../shared/wrapped.js";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  username: text("username").unique(),
  displayUsername: text("display_username"),
  admin: boolean("admin").notNull().default(false),
  allowed: boolean("allowed").notNull().default(false),
  pkmnRequestedAt: timestamp("pkmn_requested_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const game = pgTable("game", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  fileKey: text("file_key"),
  fileName: text("file_name"),
  fileSize: bigint("file_size", { mode: "number" }),
  uploadedAt: timestamp("uploaded_at"),
  itemIcons: jsonb("item_icons").$type<ItemIcons>(),
  abilitySetas: integer("ability_setas").notNull().default(DEFAULT_ABILITY_SETAS),
  mintPrice: integer("mint_price").notNull().default(DEFAULT_MINT_PRICE),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sceneEnum = pgEnum("scene", SCENES);

export const ingestionEnum = pgEnum("ingestion", INGESTION_MODES);

export const seriesStateEnum = pgEnum("series_state", SERIES_STATES);

export const milestoneMarkEnum = pgEnum("milestone_mark", MILESTONE_MARKS);

export const leagueModeEnum = pgEnum("league_mode", LEAGUE_MODES);

export const cupStateEnum = pgEnum("cup_state", CUP_STATES);

export const series = pgTable(
  "series",
  {
    id: text("id").primaryKey(),
    number: integer("number").notNull().unique(),
    name: text("name").notNull(),
    gameId: text("game_id").references(() => game.id, { onDelete: "restrict" }),
    scene: sceneEnum("scene").notNull().default("night"),
    ingestion: ingestionEnum("ingestion").notNull().default("manual"),
    siteSpends: boolean("site_spends").notNull().default(true),
    rules: text("rules").notNull().default(""),
    rulesEs: text("rules_es").notNull().default(""),
    pool: jsonb("pool").$type<TeamPool>().notNull().default(DEFAULT_POOL),
    state: seriesStateEnum("state").notNull().default("draft"),
    startedAt: timestamp("started_at"),
    finishedAt: timestamp("finished_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("series_one_running_idx").on(table.state).where(sql`${table.state} = 'running'`)],
);

export const seriesPlayer = pgTable(
  "series_player",
  {
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    needsSave: boolean("needs_save").notNull().default(false),
  },
  (table) => [primaryKey({ columns: [table.seriesId, table.userId] }), index("series_player_user_id_idx").on(table.userId)],
);

export const milestone = pgTable(
  "milestone",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    mark: milestoneMarkEnum("mark").notNull().default("none"),
  },
  (table) => [unique("milestone_series_position_unique").on(table.seriesId, table.position), unique("milestone_series_name_unique").on(table.seriesId, table.name)],
);

export const save = pgTable(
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
    progressSetAt: timestamp("progress_set_at"),
    hatchedSet: integer("hatched_set"),
    hatchedSetBy: text("hatched_set_by").references(() => user.id, { onDelete: "restrict" }),
    hatchedSetAt: timestamp("hatched_set_at"),
    hatchedImported: boolean("hatched_imported").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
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

export const snapshot = pgTable(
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
    fileSize: bigint("file_size", { mode: "number" }).notNull(),
    slot: text("slot"),
    data: jsonb("data").$type<Snapshot>().notNull(),
    world: jsonb("world").$type<World>(),
    missing: jsonb("missing").$type<ExportReport>(),
    tmRolls: jsonb("tm_rolls").$type<TmRolls>(),
    rolledKey: text("rolled_key"),
    pokemon: integer("pokemon").notNull(),
    fainted: integer("fainted").notNull(),
    faintedSet: integer("fainted_set"),
    faintedSetBy: text("fainted_set_by").references(() => user.id, { onDelete: "restrict" }),
    faintedSetAt: timestamp("fainted_set_at"),
    livesSet: integer("lives_set"),
    livesSetBy: text("lives_set_by").references(() => user.id, { onDelete: "restrict" }),
    livesSetAt: timestamp("lives_set_at"),
    movedBy: text("moved_by").references(() => user.id, { onDelete: "restrict" }),
    movedAt: timestamp("moved_at"),
    uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
    takenAt: timestamp("taken_at").notNull().defaultNow(),
  },
  (table) => [
    unique("snapshot_save_milestone_unique").on(table.saveId, table.milestoneId),
    index("snapshot_milestone_id_idx").on(table.milestoneId),
    check("snapshot_fainted_source", sql`${table.faintedSet} IS NULL OR (${table.faintedSetBy} IS NOT NULL AND ${table.faintedSetAt} IS NOT NULL)`),
    check("snapshot_lives_source", sql`${table.livesSet} IS NULL OR (${table.livesSetBy} IS NOT NULL AND ${table.livesSetAt} IS NOT NULL)`),
    check("snapshot_moved_source", sql`(${table.movedBy} IS NULL) = (${table.movedAt} IS NULL)`),
  ],
);

export const team = pgTable(
  "team",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    size: integer("size").notNull().default(6),
    anyPokemon: boolean("any_pokemon").notNull().default(false),
    private: boolean("private").notNull().default(true),
    slots: jsonb("slots").$type<TeamSlots>().notNull(),
    pool: jsonb("pool").$type<TeamPool>().notNull().default(DEFAULT_POOL),
    freePool: jsonb("free_pool").$type<FreePool>().notNull().default(DEFAULT_FREE_POOL),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    matchId: text("match_id").references((): AnyPgColumn => leagueMatch.id, { onDelete: "cascade" }),
    cupId: text("cup_id").references((): AnyPgColumn => cup.id, { onDelete: "cascade" }),
    lockedAt: timestamp("locked_at"),
    lockedBy: text("locked_by").references(() => user.id, { onDelete: "set null" }),
    fixedBy: text("fixed_by").references(() => user.id, { onDelete: "set null" }),
    fixedAt: timestamp("fixed_at"),
  },
  (table) => [
    index("team_owner_id_idx").on(table.ownerId),
    unique("team_match_owner_unique").on(table.matchId, table.ownerId),
    unique("team_cup_owner_unique").on(table.cupId, table.ownerId),
    check("team_one_league", sql`${table.matchId} IS NULL OR ${table.cupId} IS NULL`),
    check("team_size", sql`${table.size} BETWEEN 6 AND 8`),
    check("team_slots_size", sql`jsonb_array_length(${table.slots}) = ${table.size}`),
    check("team_locked_by", sql`${table.lockedBy} IS NULL OR ${table.lockedAt} IS NOT NULL`),
  ],
);

export const pokemonSet = pgTable(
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
    moves: jsonb("moves").$type<(string | null)[]>().notNull(),
    tags: jsonb("tags").$type<string[]>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("pokemon_set_owner_series_species_idx").on(table.ownerId, table.seriesId, table.species), check("pokemon_set_moves", sql`jsonb_array_length(${table.moves}) = 4`)],
);

export const playerTag = pgTable(
  "player_tag",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("player_tag_owner_id_idx").on(table.ownerId)],
);

export const pokemonTag = pgTable(
  "pokemon_tag",
  {
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    tags: jsonb("tags").$type<string[]>().notNull(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [primaryKey({ columns: [table.ownerId, table.key] })],
);

export const teamSource = pgTable(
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

export const leagueRound = pgTable(
  "league_round",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    milestoneId: text("milestone_id")
      .notNull()
      .references(() => milestone.id, { onDelete: "restrict" }),
    mode: leagueModeEnum("mode").notNull(),
    byeId: text("bye_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [unique("league_round_milestone_unique").on(table.milestoneId), index("league_round_series_id_idx").on(table.seriesId)],
);

export const cup = pgTable("league_cup", {
  id: text("id").primaryKey(),
  seriesId: text("series_id")
    .notNull()
    .unique("league_cup_series_unique")
    .references(() => series.id, { onDelete: "cascade" }),
  mode: leagueModeEnum("mode").notNull(),
  state: cupStateEnum("state").notNull(),
  openedBy: text("opened_by").references(() => user.id, { onDelete: "set null" }),
  openedAt: timestamp("opened_at").notNull().defaultNow(),
  startedBy: text("started_by").references(() => user.id, { onDelete: "set null" }),
  startedAt: timestamp("started_at"),
});

export const cupEntrant = pgTable(
  "league_cup_entrant",
  {
    cupId: text("cup_id")
      .notNull()
      .references(() => cup.id, { onDelete: "cascade" }),
    playerId: text("player_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    seed: integer("seed").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.cupId, table.playerId] }),
    unique("league_cup_entrant_seed_unique").on(table.cupId, table.seed),
    index("league_cup_entrant_player_id_idx").on(table.playerId),
    check("league_cup_entrant_seed", sql`${table.seed} >= 1`),
  ],
);

export const leagueMatch = pgTable(
  "league_match",
  {
    id: text("id").primaryKey(),
    roundId: text("round_id").references(() => leagueRound.id, { onDelete: "cascade" }),
    cupId: text("cup_id").references(() => cup.id, { onDelete: "cascade" }),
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
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    unique("league_match_round_position_unique").on(table.roundId, table.position),
    unique("league_match_cup_slot_unique").on(table.cupId, table.slot),
    check("league_match_home", sql`(${table.roundId} IS NULL) <> (${table.cupId} IS NULL) AND (${table.cupId} IS NULL) = (${table.slot} IS NULL)`),
    index("league_match_player_a_idx").on(table.playerA),
    index("league_match_player_b_idx").on(table.playerB),
    check("league_match_two_players", sql`${table.playerA} <> ${table.playerB}`),
    check(
      "league_match_score",
      sql`(${table.gamesA} IS NULL) = (${table.gamesB} IS NULL) AND (${table.gamesA} IS NULL OR (${table.gamesA} BETWEEN 0 AND ${sql.raw(String(GAMES_TO_WIN))} AND ${table.gamesB} BETWEEN 0 AND ${sql.raw(String(GAMES_TO_WIN))} AND ${table.gamesA} <> ${table.gamesB} AND GREATEST(${table.gamesA}, ${table.gamesB}) = ${sql.raw(String(GAMES_TO_WIN))}))`,
    ),
    check("league_match_fainted", sql`(${table.faintedA} IS NULL OR ${table.faintedA} >= 0) AND (${table.faintedB} IS NULL OR ${table.faintedB} >= 0)`),
  ],
);

export const leagueGame = pgTable(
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
    recordedAt: timestamp("recorded_at").notNull().defaultNow(),
  },
  (table) => [
    unique("league_game_match_number_unique").on(table.matchId, table.number),
    check("league_game_number", sql`${table.number} BETWEEN 1 AND ${sql.raw(String(MATCH_GAMES))}`),
    check(
      "league_game_fainted",
      sql`${table.faintedA} BETWEEN 0 AND ${sql.raw(String(FAINTED_PER_GAME))} AND ${table.faintedB} BETWEEN 0 AND ${sql.raw(String(FAINTED_PER_GAME))}`,
    ),
  ],
);

export const gameSide = pgTable(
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
    bannedAt: timestamp("banned_at"),
    picks: jsonb("picks").$type<number[]>(),
    pickedAt: timestamp("picked_at"),
  },
  (table) => [
    primaryKey({ columns: [table.matchId, table.number, table.playerId] }),
    index("league_game_side_player_id_idx").on(table.playerId),
    check("league_game_side_number", sql`${table.number} BETWEEN 1 AND ${sql.raw(String(MATCH_GAMES))}`),
    check("league_game_side_ban", sql`(${table.ban} IS NULL) = (${table.bannedAt} IS NULL) AND (${table.ban} IS NULL OR ${table.ban} BETWEEN 0 AND ${sql.raw(String(CUP_TEAM_SIZE - 1))})`),
    check("league_game_side_picks", sql`(${table.picks} IS NULL) = (${table.pickedAt} IS NULL)`),
  ],
);

export const SHOWDOWN_OUTCOMES = ["pending", "recorded", "tie", "notNext", "refused"] as const;

export const showdownOutcome = pgEnum("showdown_outcome", SHOWDOWN_OUTCOMES);

export const showdownBattle = pgTable(
  "showdown_battle",
  {
    id: text("id").primaryKey(),
    matchId: text("match_id").references(() => leagueMatch.id, { onDelete: "cascade" }),
    number: integer("number"),
    winnerId: text("winner_id").references(() => user.id, { onDelete: "set null" }),
    leftA: integer("left_a"),
    leftB: integer("left_b"),
    logKey: text("log_key").notNull(),
    outcome: showdownOutcome("outcome"),
    players: jsonb("players").$type<string[]>(),
    format: text("format"),
    endedAt: timestamp("ended_at").notNull().defaultNow(),
  },
  (table) => [
    index("showdown_battle_match_id_idx").on(table.matchId),
    check("showdown_battle_number", sql`${table.number} BETWEEN 1 AND ${sql.raw(String(MATCH_GAMES))}`),
    check("showdown_battle_left", sql`${table.leftA} >= 0 AND ${table.leftB} >= 0`),
    check(
      "showdown_battle_kind",
      sql`CASE WHEN ${table.matchId} IS NULL THEN ${table.number} IS NULL AND ${table.winnerId} IS NULL AND ${table.leftA} IS NULL AND ${table.leftB} IS NULL AND ${table.outcome} IS NULL AND ${table.players} IS NOT NULL AND ${table.format} IS NOT NULL ELSE ${table.number} IS NOT NULL AND ${table.leftA} IS NOT NULL AND ${table.leftB} IS NOT NULL AND ${table.outcome} IS NOT NULL AND ${table.players} IS NULL AND ${table.format} IS NULL END`,
    ),
  ],
);

export const leagueTry = pgTable(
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
    members: jsonb("members").$type<TryMember[]>().notNull(),
    loggedBy: text("logged_by").references(() => user.id, { onDelete: "set null" }),
    loggedAt: timestamp("logged_at").notNull().defaultNow(),
    editedBy: text("edited_by").references(() => user.id, { onDelete: "set null" }),
    editedAt: timestamp("edited_at"),
  },
  (table) => [
    index("league_try_series_id_idx").on(table.seriesId),
    index("league_try_player_id_idx").on(table.playerId),
    index("league_try_team_id_idx").on(table.teamId),
    check("league_try_combats", sql`${table.combatsWon} BETWEEN 0 AND ${sql.raw(String(LEAGUE_COMBATS))}`),
    check("league_try_members", sql`jsonb_array_length(${table.members}) BETWEEN 1 AND ${sql.raw(String(PARTY_SIZE))}`),
  ],
);

export const leagueClock = pgSequence("league_clock");

export const quizPhaseEnum = pgEnum("quiz_phase", QUIZ_PHASES);

export const quizSession = pgTable(
  "quiz_session",
  {
    id: text("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    hostId: text("host_id").references(() => user.id, { onDelete: "set null" }),
    phase: quizPhaseEnum("phase").notNull().default("lobby"),
    step: integer("step").notNull().default(-1),
    closed: boolean("closed").notNull().default(false),
    version: integer("version").notNull().default(0),
    openedAt: timestamp("opened_at"),
    script: jsonb("script").$type<QuizStep[]>().notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    finishedAt: timestamp("finished_at"),
  },
  (table) => [
    index("quiz_session_series_id_idx").on(table.seriesId),
    uniqueIndex("quiz_session_one_open").on(table.seriesId).where(sql`${table.phase} <> 'final'`),
  ],
);

export const quizPlayer = pgTable(
  "quiz_player",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => quizSession.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.userId] })],
);

export const quizAnswer = pgTable(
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
    answeredAt: timestamp("answered_at").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.userId, table.step] })],
);

export const quizBet = pgTable(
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
    placedAt: timestamp("placed_at").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.userId] })],
);

export const quizVote = pgTable(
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
    votedAt: timestamp("voted_at").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.userId, table.poll] })],
);
