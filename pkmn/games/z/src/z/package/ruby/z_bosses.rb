module ZBosses
  RANDOM_HELD = 747
  BOSS = 855
  FIGHT_SWITCHES = [215, 482, 661, 824, 825, 855]

  @fighting = false
  @boss = nil

  def self.install
    install_hooks
    ZPackage.log("story bosses ready: the randomizer off for the boss alone")
  end

  def self.story_fight?
    ZDraw.seeded? && $game_switches[RANDOM_HELD] == true && !random_enabled?
  end

  def self.fight
    @fighting = true
    yield
  ensure
    @fighting = false
    @boss = nil
    randomizer_on
  end

  def self.randomizer_on
    resume_random
    $game_switches[RANDOM_HELD] = false
  end

  def self.started(battle)
    return unless @fighting
    @boss = battle.party2.compact.first
    randomizer_on
    ZPackage.log("story boss #{getConstantName(PBSpecies, @boss.species)} fought with the randomizer on for the rest")
  end

  def self.as_written(pokemon)
    return yield unless @boss && @boss.equal?(pokemon) && random_enabled?
    pause_random
    begin
      yield
    ensure
      resume_random
    end
  end

  def self.leftover?
    ZDraw.seeded? && ($game_switches[RANDOM_HELD] == true || $game_switches[BOSS] == true)
  end

  def self.clean_up
    return unless leftover? && ZNuzlocke.map_quiet?
    left = [RANDOM_HELD, *FIGHT_SWITCHES].select { |id| $game_switches[id] }
    if $game_switches[RANDOM_HELD]
      randomizer_on
      teach_machines
    end
    if $game_switches[BOSS]
      FIGHT_SWITCHES.each { |id| $game_switches[id] = false }
      pbDeregisterPartner
    end
    $game_map.need_refresh = true
    ZPackage.log("boss fight left without a win: switches #{left.join(', ')} put back, randomizer #{random_enabled? ? 'on' : 'off'}")
  end

  def self.teach_machines
    ($PokemonGlobal.tm_moves || {}).each_pair { |item, move| $ItemData[item][ITEMMACHINE] = move }
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_bosses_boss_fight, :pbBossFight
      def pbBossFight(*args)
        return z_bosses_boss_fight(*args) unless ZBosses.story_fight?
        ZBosses.fight { z_bosses_boss_fight(*args) }
      end
      private :pbBossFight, :z_bosses_boss_fight
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_bosses_start_battle, :pbStartBattle
      def pbStartBattle(canlose = false)
        ZBosses.started(self)
        z_bosses_start_battle(canlose)
      end
    end
    PokeBattle_Pokemon.class_eval do
      alias_method :z_bosses_ability_list, :getAbilityList
      def getAbilityList
        ZBosses.as_written(self) { z_bosses_ability_list }
      end

      alias_method :z_bosses_move_list, :getMoveList
      def getMoveList
        ZBosses.as_written(self) { z_bosses_move_list }
      end
    end
    Events.onMapUpdate += proc { |_sender, _e| ZBosses.clean_up }
  end
end
