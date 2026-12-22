module ZFights
  LEADER = /\ALIDER(\d+)\z/
  LATE_GYMS = [11, 12]
  GYM_12_ARC_DONE = 732
  FIELD = [0, 2]

  class Tally
    def initialize(battle)
      @battle = battle
      @turns = 0
      @members = {}
      battle.party1.each_with_index do |pokemon, slot|
        next if pokemon.nil? || pokemon.isEgg? || pokemon.hp <= 0 || !battle.pbIsOwner?(0, slot)
        @members[slot] = { "species" => ZSync.species_name(pokemon), "nickname" => ZSync.text(pokemon.name),
                           "personalId" => pokemon.personalID, "turns" => 0, "kos" => 0, "fainted" => false }
      end
    end

    def on_field
      FIELD.map { |index| @battle.battlers[index] }.select do |battler|
        battler && battler.pokemon && @battle.pbOwnedByPlayer?(battler.index) && @members[battler.pokemonIndex]
      end
    end

    def turn
      @turns += 1
      on_field.each { |battler| @members[battler.pokemonIndex]["turns"] += 1 unless battler.isFainted? }
    end

    def fell(battler)
      unless @battle.pbIsOpposing?(battler.index)
        member = @battle.pbOwnedByPlayer?(battler.index) ? @members[battler.pokemonIndex] : nil
        member["fainted"] = true if member
        return
      end
      standing = on_field.reject { |own| own.isFainted? }
      standing = on_field if standing.empty?
      standing.each { |own| @members[own.pokemonIndex]["kos"] += 1 }
    end

    def data
      { "turns" => @turns, "team" => @members.keys.sort.map { |slot| @members[slot] } }
    end
  end

  def self.install
    install_hooks
    ZPackage.log("fights ready: every fight recorded, leaders beaten and blackouts told")
  end

  def self.waiting
    $PokemonGlobal.z_gym_fights ||= {}
  end

  def self.file
    "#{ZSync.base}.z_fights_#{$PokemonGlobal.z_draw_seed}.jsonl"
  end

  def self.leader(battle)
    opponents = battle.opponent.is_a?(Array) ? battle.opponent : [battle.opponent]
    opponents.compact.each do |trainer|
      type = trainer.z_sync_trainer ? trainer.z_sync_trainer[0].to_s : ""
      return $1.to_i if type =~ LEADER
    end
    nil
  end

  def self.fought(battle)
    started(battle)
    decision = yield
    ended(battle, decision)
    decision
  end

  def self.started(battle)
    return unless ZSync.on?
    battle.z_fight_tally = Tally.new(battle)
    ZReplays.started(battle)
  rescue StandardError => error
    ZPackage.log_exception("fight start", error)
  end

  def self.ended(battle, decision)
    return unless battle.z_fight_tally
    gym = leader(battle)
    waiting[gym] = shared(battle, decision) if gym && decision == ZAutosave::WON
    record(battle, gym, decision, stats(battle, decision))
  rescue StandardError => error
    ZPackage.log_exception("fight end", error)
  end

  def self.stats(battle, decision)
    battle.z_fight_stats ||= begin
      told = { "fight" => battle.z_fight_tally.data }
      replay = ZReplays.text(battle, decision)
      told["replay"] = replay if replay
      show_deaths(battle, replay) if replay
      told
    end
  end

  def self.died(battle, entry)
    return unless battle && battle.z_fight_tally && entry.is_a?(Hash)
    (battle.z_fight_deaths ||= []).push(entry)
  end

  def self.show_deaths(battle, replay)
    first, *others = battle.z_fight_deaths
    return unless first
    first["data"]["replay"] = replay
    others.each { |entry| entry["data"]["replayOf"] = first["id"] }
    ZPackage.log("fight's replay given to death #{first['id']}, shared by #{others.size} more")
  end

  def self.shared(battle, decision)
    told = stats(battle, decision)
    return told.dup unless told["replay"] && battle.z_fight_deaths
    { "fight" => told["fight"], "replayOf" => battle.z_fight_deaths[0]["id"] }
  end

  def self.record(battle, gym, decision, told)
    line = { "at" => ZSync.now, "map" => ZSync.map_name, "battle" => battle.opponent ? ZBattleMark::TRAINER : ZBattleMark::WILD,
             "foes" => ZBattleMark.foes(battle), "ended" => ZBattleMark::ENDINGS[decision] || ZBattleMark::ABORTED }
    line["leader"] = gym if gym
    File.open(file, "ab") { |io| io.write("#{ZPackageJSON.encode(line.merge(told))}\n") }
    ZPackage.log("fight recorded, its replay #{told['replay'].to_s.size} bytes: #{ZPackageJSON.encode(line.merge('fight' => told['fight']))}")
  end

  def self.told(battle, what)
    yield battle.z_fight_tally if battle.z_fight_tally
  rescue StandardError => error
    battle.z_fight_tally = nil
    ZPackage.log_exception("fight #{what}", error)
  end

  def self.lost(battle, decision)
    return {} unless battle.z_fight_tally
    told = shared(battle, decision)
    gym = leader(battle)
    told["gym"] = badge_of(gym) if gym
    told
  rescue StandardError => error
    ZPackage.log_exception("fight lost", error)
    {}
  end

  def self.badge_of(gym)
    return gym unless LATE_GYMS.include?(gym)
    $Trainer.numbadges < LATE_GYMS.first ? LATE_GYMS.first : LATE_GYMS.last
  end

  def self.leader_of(badge)
    return badge unless LATE_GYMS.include?(badge)
    return LATE_GYMS.find { |gym| waiting.has_key?(gym) } if badge == LATE_GYMS.last
    $game_switches[GYM_12_ARC_DONE] ? LATE_GYMS.last : badge
  end

  def self.take(badge)
    waiting.delete(leader_of(badge)) || {}
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_gym_fights)
    PokeBattle_Battle.class_eval do
      attr_accessor :z_fight_tally, :z_fight_deaths, :z_fight_stats

      alias_method :z_fights_start_battle, :pbStartBattle
      def pbStartBattle(canlose = false)
        ZFights.fought(self) { z_fights_start_battle(canlose) }
      end

      alias_method :z_fights_attack_phase, :pbAttackPhase
      def pbAttackPhase
        ZFights.told(self, "turn") { |tally| tally.turn }
        z_fights_attack_phase
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_fights_faint, :pbFaint
      def pbFaint(showMessage = true)
        falls = isFainted? && !@fainted
        ZFights.told(@battle, "faint") { |tally| tally.fell(self) } if falls
        z_fights_faint(showMessage)
      end
    end
  end
end
