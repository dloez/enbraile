module ZCaptures
  NO_BALLS = 215
  QUICK_BALL = 4
  FAMILY_DEPTH = 10
  START_MAP = 3
  START_EVENT = 28
  STARTED = "¡Tu desafío ha comenzado! Desde ahora, un Pokémon debilitado está muerto para siempre y en cada lugar solo cuenta el primer encuentro que tengas sin otro Entrenador a tu lado. ¡Buena suerte!"
  REFUSED = "¡La regla de una captura por mapa te impide atrapar un Pokémon en un lugar en el que ya tuviste un encuentro!"
  ENDED = "Ya has pasado los créditos y no puedes atrapar más Pokémon: en el torneo lucharán los que ya tienes. Aún puedes abrir huevos y evolucionar."
  ENDED_SUBMITTED = "Ya has enviado tu PC para el torneo y no puedes atrapar más Pokémon: en él lucharán los que ya tienes. Aún puedes abrir huevos y evolucionar."
  EARLY = "¡Tu desafío aún no ha comenzado! No puedes atrapar Pokémon hasta que Olivier te dé tus primeras Poké Balls."
  ACCOMPANIED = "¡No puedes atrapar Pokémon con otro Entrenador a tu lado! Este encuentro no gasta la captura del lugar."
  UNCATCHABLE = "¡No puedes atrapar a este Pokémon! Este combate no gasta la captura del lugar."
  EXTRAS = { 6 => [6], 41 => [23], 116 => [23], 156 => [45], 244 => [7], 360 => [50, 51, 52] }
  BARRED = { 116 => [29, 30] }
  COUNTS = "counts"
  SHINY = "shiny"
  DUPLICATE = "duplicate"
  LEGENDARY = "fixed legendary"
  EXTRA = "fixed encounter"

  @legendaries = {}
  @fixed = []
  @barred = []
  @places = nil

  def self.legendaries
    @legendaries
  end

  def self.install
    ZOfficialData::LEGENDARIES.each do |name|
      species = getConst(PBSpecies, name)
      @legendaries[species] = true if species
    end
    install_hooks
    ZPackage.log("captures ready: #{@legendaries.size} legendary species free as fixed encounters, " \
                 "#{EXTRAS.values.flatten.size} more places free and #{BARRED.values.flatten.size} never caught")
  end

  def self.on?
    ZPackage.applied?
  end

  def self.map_id
    $game_map ? $game_map.map_id : 0
  end

  def self.started?
    $PokemonGlobal.z_captures_started == true
  end

  def self.start_event?
    map_id == START_MAP && ZDraw.event_id == START_EVENT
  end

  def self.stored(item)
    item = ZNuzlocke.item_id(item)
    return unless on? && !started? && pbIsPokeBall?(item)
    unless start_event?
      ZPackage.log("#{getConstantName(PBItems, item)} stored before the challenge, on map #{map_id} event #{ZDraw.event_id}: nothing starts")
      return
    end
    $PokemonGlobal.z_captures_started = true
    $PokemonGlobal.z_challenge_due = true
    ZPackage.log("challenge started: deaths and captures count from Olivier's Poké Balls, #{getConstantName(PBItems, item)} on map #{START_MAP} event #{START_EVENT}")
  end

  def self.tell_start
    return unless on? && $PokemonGlobal.z_challenge_due && ZNuzlocke.map_idle? && !$game_temp.in_battle
    $PokemonGlobal.z_challenge_due = false
    ZPackage.log("challenge start told")
    Kernel.pbMessage(_INTL(STARTED))
  end

  def self.places
    @places ||= load_data("Data/MapInfos.rxdata").inject({}) do |found, (map, info)|
      found[map] = ZSync.text(info.name)
      found
    end
  end

  def self.used_places
    $PokemonGlobal.z_encounters ||= {}
  end

  def self.used_maps
    places.keys.select { |map| used?(map) }.sort
  end

  def self.used?(map = map_id)
    used_places.has_key?(places[map])
  end

  def self.species_name(species)
    getConstantName(PBSpecies, species)
  rescue Exception
    species.to_s
  end

  def self.generated(pokemon, species)
    return unless pokemon.is_a?(PokeBattle_Pokemon)
    original = ZDraw.species_id(species)
    return unless pbMapInterpreterRunning? && ZDraw.on?
    if event_in?(BARRED)
      pokemon.shinyflag = false
      @barred.push(pokemon)
    elsif @legendaries[original] == true
      @fixed.push([pokemon, LEGENDARY])
    elsif event_in?(EXTRAS)
      @fixed.push([pokemon, EXTRA])
    end
  end

  def self.event_in?(places)
    (places[map_id] || []).include?(ZDraw.event_id)
  end

  def self.fixed_kind(pokemon)
    made = @fixed.find { |one, _kind| one.equal?(pokemon) }
    made && made[1]
  end

  def self.barred?(pokemon)
    @barred.any? { |made| made.equal?(pokemon) }
  end

  def self.family(species)
    root = species
    FAMILY_DEPTH.times do
      previous = pbGetPreviousForm(root)
      break if previous == root || previous <= 0
      root = previous
    end
    found = [root]
    queue = [root]
    until queue.empty?
      pbGetEvolvedFormData(queue.shift).each do |evolution|
        target = evolution[2]
        next if target <= 0 || target > PBSpecies.maxValue || found.include?(target)
        found.push(target)
        queue.push(target)
      end
    end
    found
  end

  def self.family_owned?(species)
    family(species).any? { |member| $Trainer.owned[member] }
  end

  def self.kind(pokemon)
    return SHINY if pokemon.isShiny?
    fixed = fixed_kind(pokemon)
    return fixed if fixed
    return DUPLICATE if family_owned?(pokemon.species)
    COUNTS
  end

  def self.limited?(battle)
    on? && started? && !battle.opponent && !$game_switches[NO_BALLS]
  end

  def self.early?(battle)
    on? && !started? && !battle.opponent && !$game_switches[NO_BALLS]
  end

  def self.accompanied?(battle)
    on? && battle.z_captures_accompanied == true && !battle.opponent && !$game_switches[NO_BALLS]
  end

  def self.never_caught?(battle)
    on? && battle.z_captures_barred == true && !battle.opponent && !$game_switches[NO_BALLS]
  end

  def self.encounter(battle)
    return nil if !limited?(battle) || accompanied?(battle) || never_caught?(battle)
    battle.party2.compact.reject { |pokemon| pokemon.isEgg? }.map { |pokemon| [pokemon, pokemon.species, kind(pokemon)] }
  end

  def self.finish(encounter, map, decision, caught)
    @fixed.clear
    @barred.clear
    return unless encounter && !used?(map)
    seen = encounter.map { |_pokemon, species, kind| "#{species_name(species)} (#{kind})" }.join(", ")
    using = encounter.find { |_pokemon, _species, kind| kind == COUNTS }
    using ||= encounter.find { |pokemon, _species, kind| kind == DUPLICATE && pokemon.equal?(caught) }
    if using
      used_places[places[map]] = using[1]
      ZPackage.log("map #{map} used by #{seen}, decision #{decision}")
    else
      ZPackage.log("map #{map} left unused by #{seen}, decision #{decision}")
    end
  end

  def self.target(battler)
    target = battler.pbOppositeOpposing
    target = target.pbPartner if target.isFainted?
    target
  end

  def self.ended?(battle)
    on? && ZSync.run_over? && ZPackage.settings["noCapturesAfterCredits"] == true &&
      !battle.opponent && !$game_switches[NO_BALLS]
  end

  def self.refusal(battler)
    battle = battler.battle
    ended = ended?(battle)
    if !ended && early?(battle)
      ZPackage.log("ball refused before the challenge on map #{map_id}")
      return EARLY
    end
    if !ended && accompanied?(battle)
      ZPackage.log("ball refused beside a partner on map #{map_id}")
      return ACCOMPANIED
    end
    if !ended && never_caught?(battle)
      ZPackage.log("ball refused at a Pokémon never caught, map #{map_id} event #{ZDraw.event_id}")
      return UNCATCHABLE
    end
    return nil unless ended || (limited?(battle) && used?)
    pokemon = target(battler).pokemon
    return nil unless pokemon
    if ended
      ZPackage.log("ball refused after the run at #{species_name(pokemon.species)}")
      return ZSync.submitted? ? ENDED_SUBMITTED : ENDED
    end
    return nil if pokemon.isShiny? || fixed_kind(pokemon)
    ZPackage.log("ball refused on used map #{map_id} at #{species_name(pokemon.species)}")
    REFUSED
  end

  def self.caught(pokemon)
    return unless on? && ZSync.all_pokemon.any? { |held| held.equal?(pokemon) }
    ZSync.captured(pokemon)
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_encounters, :z_captures_started, :z_challenge_due)
    PokemonBag.class_eval do
      alias_method :z_captures_store_item, :pbStoreItem
      def pbStoreItem(item, qty = 1)
        stored = z_captures_store_item(item, qty)
        ZCaptures.stored(item)
        stored
      end
    end
    Object.class_eval do
      alias_method :z_captures_generate_wild, :pbGenerateWildPokemon
      def pbGenerateWildPokemon(species, level, isroamer = false)
        pokemon = z_captures_generate_wild(species, level, isroamer)
        ZCaptures.generated(pokemon, species)
        pokemon
      end
      private :pbGenerateWildPokemon, :z_captures_generate_wild
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_captures_start_battle, :pbStartBattle
      def pbStartBattle(canlose = false)
        map = ZCaptures.map_id
        self.z_captures_accompanied = !$PokemonGlobal.partner.nil?
        self.z_captures_barred = party2.any? { |pokemon| ZCaptures.barred?(pokemon) }
        encounter = ZCaptures.encounter(self)
        catchable = !ZCaptures.ended?(self)
        decision = z_captures_start_battle(canlose)
        ZShinies.missed(encounter, z_captures_caught) if catchable
        ZCaptures.finish(encounter, map, decision, z_captures_caught)
        decision
      end
    end
    PokeBattle_Battle.send(:attr_accessor, :z_captures_caught, :z_captures_accompanied, :z_captures_barred)
    class << BallHandlers
      alias_method :z_captures_on_catch, :onCatch
      def onCatch(ball, battle, pokemon)
        battle.z_captures_caught = pokemon if battle.is_a?(PokeBattle_Battle)
        z_captures_on_catch(ball, battle, pokemon)
      end
    end
    PokeBattle_BattleCommon.module_eval do
      alias_method :z_captures_store_pokemon, :pbStorePokemon
      def pbStorePokemon(pokemon)
        stored = z_captures_store_pokemon(pokemon)
        ZCaptures.caught(pokemon)
        stored
      end
    end
    PokeBattle_Scene.class_eval do
      alias_method :z_captures_command_menu, :pbCommandMenu
      def pbCommandMenu(index)
        loop do
          command = z_captures_command_menu(index)
          refusal = command == ZCaptures::QUICK_BALL ? ZCaptures.refusal(@battle.battlers[0]) : nil
          return command unless refusal
          @battle.pbDisplay(_INTL(refusal))
          @lastcmd[index] = 0
        end
      end
    end
    class << ItemHandlers
      alias_method :z_captures_battle_use_on_battler, :triggerBattleUseOnBattler
      def triggerBattleUseOnBattler(item, battler, scene)
        refusal = pbIsPokeBall?(item) ? ZCaptures.refusal(battler) : nil
        if refusal
          scene.pbDisplay(_INTL(refusal))
          return false
        end
        z_captures_battle_use_on_battler(item, battler, scene)
      end
    end
    Events.onMapUpdate += proc { |_sender, _e| ZCaptures.tell_start }
  end
end
