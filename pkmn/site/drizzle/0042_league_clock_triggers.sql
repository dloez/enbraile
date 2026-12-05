CREATE FUNCTION "league_clock_tick"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM nextval('league_clock');
  RETURN NULL;
END
$$;
--> statement-breakpoint
CREATE FUNCTION "league_clock_team_tick"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (TG_OP <> 'INSERT' AND (OLD.match_id IS NOT NULL OR OLD.cup_id IS NOT NULL)) OR (TG_OP <> 'DELETE' AND (NEW.match_id IS NOT NULL OR NEW.cup_id IS NOT NULL)) THEN
    PERFORM nextval('league_clock');
  END IF;
  RETURN NULL;
END
$$;
--> statement-breakpoint
CREATE TRIGGER "series_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "series" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "series_player_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "series_player" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "milestone_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "milestone" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "save_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "save" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "snapshot_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "snapshot" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "team_source_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "team_source" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "league_round_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "league_round" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "league_cup_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "league_cup" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "league_cup_entrant_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "league_cup_entrant" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "league_match_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "league_match" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "league_game_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "league_game" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "league_game_side_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "league_game_side" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "league_try_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "league_try" FOR EACH STATEMENT EXECUTE FUNCTION "league_clock_tick"();
--> statement-breakpoint
CREATE TRIGGER "team_league_clock" AFTER INSERT OR UPDATE OR DELETE ON "team" FOR EACH ROW EXECUTE FUNCTION "league_clock_team_tick"();
