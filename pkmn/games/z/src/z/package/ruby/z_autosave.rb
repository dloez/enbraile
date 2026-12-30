module ZAutosave
  DEATH = "death"
  CAPTURE = "capture"
  SHINY = "shiny"
  WILD_BATTLE = "wild battle"
  TRAINER_BEATEN = "trainer beaten"
  BLACKOUT = "blackout"
  GYM = "gym"
  REWARD = "reward"
  HATCH = "hatch"
  EGG = "egg"
  MEGA = "mega stone"
  WIPE = "wipe"
  ADMIN = "admin action"
  LEAGUE_ENTERED = "league entered"
  CREDITS = "credits"
  SUBMIT = "submit"
  UNSENT = "unsent events"
  REVIVAL = "fossil revived"
  DIG = "dig"
  STARTER = "starter"
  EVOLUTION = "evolution"
  TRADE = "trade"
  GIFT = "gift"
  REMOVED = "items removed"
  PROGRESS = "progress"
  PROGRESS_COMMANDS = [121, 122, 123]
  WON = 1
  LOST = 2
  CAUGHT = 4
  DRAWN = 5

  @due = []
  @saves = 0
  @failing = false
  @badge_trainer = nil
  @badges = 0

  def self.install
    install_hooks
    ZPackage.log("autosave ready: the player's slot saved after each event")
  end

  def self.on?
    ZPackage.applied?
  end

  def self.due
    @due
  end

  def self.saves
    @saves
  end

  def self.event(kind)
    return unless on?
    @due.push(kind) unless @due.include?(kind)
    ZPackage.log("autosave due: #{kind}")
  end

  def self.progressed
    return unless on? && !@due.include?(PROGRESS) && $game_system && $game_system.map_interpreter.running?
    event(PROGRESS)
  end

  def self.battle_events(battle, decision)
    if battle.opponent
      event(TRAINER_BEATEN) if decision == WON
    else
      event(WILD_BATTLE)
      event(SHINY) if battle.party2.compact.any? { |pokemon| pokemon.isShiny? }
      event(CAPTURE) if decision == CAUGHT
    end
    event(BLACKOUT) if lost?(decision)
  end

  def self.lost?(decision)
    decision == LOST || decision == DRAWN
  end

  def self.badges_changed
    return unless $Trainer
    count = $Trainer.numbadges
    if @badge_trainer.equal?($Trainer)
      event(GYM) if count > @badges
    else
      @badge_trainer = $Trainer
    end
    @badges = count
  end

  def self.saves_refused?
    defined?(ZBridge) && ZBridge.respond_to?(:saves_refused?) && ZBridge.saves_refused?
  end

  def self.save_file
    slot = $game_variables[99]
    RTP.getSaveFileName(slot > 1 ? "Game_#{slot}.rxdata" : "Game.rxdata")
  end

  def self.map_update
    return unless on?
    ZBattleMark.update
    ZSync.update
    ZSettings.update
    ZActions.update
    ZRemoved.update
    badges_changed
    ZShinies.party_update
    return if @due.empty? || !ZNuzlocke.map_idle? || $game_temp.in_battle
    save
  end

  def self.save(ends_event = false)
    kinds = @due.join(", ")
    if saves_refused?
      @due = []
      ZSync.drop_pending
      ZPackage.log("autosave skipped, saves refused: #{kinds}")
      return false
    end
    ZSync.saving
    saved = send(:pbSave, ends_event)
    ZSync.save_failed unless saved
    if saved
      @due = []
      @saves += 1
      @failing = false
      ZPackage.log("autosave #{@saves} into #{save_file} after #{kinds}")
      ZBattleMark.clear
      ZSync.saved
    elsif !@failing
      @failing = true
      ZPackage.log("autosave failed into #{save_file} after #{kinds}")
    end
    saved
  end

  def self.saved_whole
    return yield if ZSync.copy
    path = save_file
    part = "#{path}.tmp"
    ZSync.copy = part
    begin
      saved = yield
    ensure
      ZSync.copy = nil
    end
    saved ? ZSync.replace(part, path) : drop_part(part)
    ZSync.slot_saved if saved
    saved
  rescue SystemCallError => error
    ZPackage.log_exception("save", error) unless @failing
    drop_part(part)
    false
  end

  def self.drop_part(part)
    File.delete(part) if File.exist?(part)
  rescue SystemCallError => error
    ZPackage.log_exception("save part", error)
  end

  def self.last_played
    yield
  rescue SystemCallError => error
    ZPackage.log_exception("last played", error) unless @failing
  end

  def self.install_hooks
    PokeBattle_Battle.class_eval do
      alias_method :z_autosave_start_battle, :pbStartBattle
      def pbStartBattle(canlose = false)
        decision = z_autosave_start_battle(canlose)
        ZAutosave.battle_events(self, decision)
        decision
      end
    end
    Interpreter.class_eval do
      ZAutosave::PROGRESS_COMMANDS.each do |code|
        alias_method :"z_autosave_command_#{code}", :"command_#{code}"
        define_method(:"command_#{code}") do
          done = send(:"z_autosave_command_#{code}")
          ZAutosave.progressed
          done
        end
      end
    end
    Object.class_eval do
      alias_method :z_autosave_hatch, :pbHatch
      def pbHatch(pokemon)
        z_autosave_hatch(pokemon)
        ZAutosave.event(ZAutosave::HATCH)
      end
      private :pbHatch, :z_autosave_hatch

      alias_method :z_autosave_save, :pbSave
      def pbSave(safesave = false)
        ZAutosave.saved_whole { z_autosave_save(safesave) }
      end
      private :pbSave, :z_autosave_save

      alias_method :z_autosave_last_played, :pbStoredLastPlayed
      def pbStoredLastPlayed(savenum, auto)
        ZAutosave.last_played { z_autosave_last_played(savenum, auto) }
      end
      private :pbStoredLastPlayed, :z_autosave_last_played
    end
    Events.onMapUpdate += proc { |_sender, _e| ZAutosave.map_update }
  end
end
