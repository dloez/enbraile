module ZNuzlocke
  REVIVES = ["REVIVE", "MAXREVIVE", "REVIVALHERB", "SACREDASH", "Cenizas"]
  BAG_REVIVES = ["SACREDASH"]
  PRISON_START_MAP = 221
  PRISON_END_MAP = 254
  LAST_FIGHT_SWITCH = 822
  STORAGE_ORGANISE = 2
  STORAGE_PARTY = -1
  NOT_USED = 0
  NO_EFFECT = "No tendrá ningún efecto."
  WIPED = "Todos los Pokémon de tu equipo están debilitados. Saca del PC un Pokémon que siga en pie para continuar."
  LAST_ONE = "¡Ése es tu último Pokémon!"
  PRISON_SENT = "{1} fue enviado al Rancho, a la caja \"{2}\"."
  PC_FULL = "{1} no cabe en el Rancho, que está lleno. Libera un hueco en una caja para continuar."
  WIPED_OUT = "Todos tus Pokémon han caído. Un admin revisará tu caso."
  FALLEN = "{1} ha caído: solo puedes moverlo o quitarle su objeto."
  ITEM_MOVE = "¿A qué Pokémon quieres darle {1}?"
  PARTY_COMMANDS = "¿Qué hacer con {1}?"
  PARTY_MOVES = [:MILKDRINK, :SOFTBOILED]
  HELD_BATTLES = [
    [:pbWildBattle, :z_nuzlocke_wild_battle, false],
    [:pbDoubleWildBattle, :z_nuzlocke_double_wild_battle, false],
    [:pbTrainerBattle, :z_nuzlocke_trainer_battle, false],
    [:pbDoubleTrainerBattle, :z_nuzlocke_double_trainer_battle, false],
    [:pbBossFight, :z_nuzlocke_boss_fight, false],
    [:customTrainerBattle, :z_nuzlocke_custom_trainer_battle, 2],
    [:start_battle_with_trainer, :z_nuzlocke_tower_battle, false],
    [:pbOrganizedBattleEx, :z_nuzlocke_organized_battle, false]
  ]
  HELD_CALL = /\b(?:#{HELD_BATTLES.map { |name, _inner, _refused| name }.join("|")})\(/
  TEXT = 101
  SCRIPT = 355
  MORE_SCRIPT = 655
  BRANCH = 111
  BRANCH_SCRIPT = 12
  SET_SWITCH = 121
  SET_VARIABLE = 122
  SET_SELF_SWITCH = 123
  STATE_SETS = [SET_SWITCH, SET_VARIABLE, SET_SELF_SWITCH]
  STOP = 0
  MOVE_ROUTE = 209
  MOVE_WAIT = 210
  PLAYER = -1
  STEP_BACK = 13
  PLAYER_STARTED = [0, 1, 2]
  PLAYER_TOUCH = 1
  AUTORUN = 3
  BOSS_STATS = 300

  @revives = {}
  @told = nil
  @scene = nil
  @choosing_living = false

  def self.revives
    @revives
  end

  def self.install
    REVIVES.each { |name| @revives[ZOfficial.constant(PBItems, name)] = true }
    @revives.each_key { |item| ZRandom.banned_items[item] = true }
    MiningGameScene::ITEMS.reject! { |entry| revive?(entry[0]) }
    install_hooks
    ZPackage.log("nuzlocke ready: #{@revives.size} revive items kept out")
  end

  def self.on?
    ZPackage.applied?
  end

  def self.item_id(item)
    item.is_a?(String) || item.is_a?(Symbol) ? getID(PBItems, item) : item
  end

  def self.revive?(item)
    @revives[item_id(item)] == true
  end

  def self.deaths
    $PokemonGlobal.z_deaths || 0
  end

  def self.in_prison?
    $PokemonGlobal.z_prison == true
  end

  def self.uncounted(battle = ZSync.battle)
    return "before the challenge starts" unless ZCaptures.started?
    return "in the prison" if in_prison?
    ZSync.outside_locke?(battle) ? "in a fight outside the locke" : nil
  end

  def self.heal_uncounted(battle)
    return unless on? && ZSync.outside_locke?(battle)
    $Trainer.party.each { |member| member.heal unless member.isEgg? }
    ZPackage.log("party healed after a fight outside the locke")
  end

  def self.own?(pokemon)
    $Trainer && $Trainer.party.any? { |member| member.equal?(pokemon) }
  end

  def self.species_name(pokemon)
    getConstantName(PBSpecies, pokemon.species)
  rescue Exception
    pokemon.species.to_s
  end

  def self.fainted(pokemon)
    return unless on? && !pokemon.isEgg? && !pokemon.z_dead && own?(pokemon)
    free = uncounted
    return ZPackage.log("faint #{free} not counted: #{species_name(pokemon)}") if free
    pokemon.z_dead = true
    pokemon.z_fight = ZSync.fight_on
    $PokemonGlobal.z_deaths = deaths + 1
    ZPackage.log("death #{deaths}: #{species_name(pokemon)} on map #{$game_map ? $game_map.map_id : 0}")
    ZSync.died(pokemon)
    ZAutosave.event(ZAutosave::DEATH)
  end

  def self.dead?(pokemon)
    on? && pokemon.z_dead == true
  end

  def self.revive(pokemon)
    pokemon.z_dead = false
    pokemon.z_fight = nil
    pokemon.heal
  end

  def self.refused?(item, pokemon)
    revive?(item) && dead?(pokemon)
  end

  def self.fallen(pokemon, what)
    ZPackage.log("#{what} refused on a fallen Pokémon: #{species_name(pokemon)}")
    _INTL(FALLEN, pokemon.name)
  end

  def self.item_name(item)
    getConstantName(PBItems, item_id(item))
  rescue Exception
    item.to_s
  end

  def self.item_refused?(item, pokemon, handled)
    dead?(pokemon) && !revive?(item) && handled
  end

  def self.field_move?(move)
    return false if move.nil? || move <= 0
    PARTY_MOVES.any? { |name| isConst?(move, PBMoves, name) } || HiddenMoveHandlers.hasHandler(move)
  end

  def self.field_move_refusal(pokemon, help, commands, choice)
    return nil unless pokemon && dead?(pokemon) && choice >= 0 && help == _INTL(PARTY_COMMANDS, pokemon.name)
    move = pokemon.moves.find { |known| field_move?(known.id) && PBMoves.getName(known.id) == commands[choice] }
    move ? fallen(pokemon, "#{getConstantName(PBMoves, move.id)} from the party menu") : nil
  end

  def self.living_knower(move, found)
    return found unless found && dead?(found)
    id = getID(PBMoves, move)
    living = $Trainer.party.find { |pokemon| !pokemon.isEgg? && !dead?(pokemon) && pokemon.moves.any? { |known| known.id == id } }
    Kernel.pbMessage(fallen(found, "#{getConstantName(PBMoves, id)} from the field")) unless living
    living
  end

  def self.living_only
    @choosing_living = on?
    yield
  ensure
    @choosing_living = false
  end

  def self.choosing_living?
    @choosing_living
  end

  def self.choice_refusal(party, help, from, to, switching)
    chosen = to >= 0 ? party[to] : nil
    return fallen(chosen, "a Pokémon chosen") if choosing_living? && chosen && dead?(chosen)
    switching ? item_move_refusal(party, help, from, to) : nil
  end

  def self.item_move_refusal(party, help, from, to)
    return nil unless on? && from && to >= 0 && to != from
    giver = party[from]
    taker = party[to]
    return nil if giver.nil? || taker.nil? || giver.item == 0 || help != _INTL(ITEM_MOVE, PBItems.getName(giver.item))
    return fallen(taker, "an item given") if dead?(taker)
    return fallen(giver, "an item swapped") if dead?(giver) && taker.item != 0
    nil
  end

  def self.lone_fighter?(battle)
    return false unless on? && battle.doublebattle && battle.opponent.nil? && !battle.player.is_a?(Array)
    first = battle.pbFindNextUnfainted(battle.party1, 0)
    first >= 0 && battle.pbFindNextUnfainted(battle.party1, first + 1) < 0
  end

  def self.revivable_in_party?
    $Trainer.party.any? { |member| !member.isEgg? && member.hp <= 0 && !dead?(member) }
  end

  def self.party_changed
    return unless on? && $game_map
    if $game_map.map_id == PRISON_START_MAP && !in_prison?
      $PokemonGlobal.z_prison = true
      ZPackage.log("prison entered: faints not counted")
    elsif $game_map.map_id == PRISON_END_MAP && in_prison?
      store_prison_party if ZRewards.party_lent?
      $PokemonGlobal.z_prison = false
      ZPackage.log("prison left: faints counted again")
    elsif !in_prison? && ZRewards.party_lent?
      keep_joined($game_variables[ZSync::PARTY_VARIABLE])
    end
  end

  def self.keep_joined(held)
    $Trainer.party.compact.each do |pokemon|
      next if held.any? { |member| member.equal?(pokemon) }
      if held.compact.size < ZRewards::PARTY_SIZE
        held.push(pokemon)
        ZPackage.log("#{species_name(pokemon)} kept in the party given back after the last fight")
        next
      end
      make_room(pokemon) while $PokemonStorage.full?
      send_to_pc(pokemon, "the party given back after the last fight being full")
    end
  end

  def self.stored?(pokemon)
    $PokemonStorage.maxBoxes.times do |box|
      $PokemonStorage.maxPokemon(box).times do |index|
        return true if $PokemonStorage[box, index].equal?(pokemon)
      end
    end
    false
  end

  def self.open_storage
    pbFadeOutIn(99999) do
      PokemonStorageScreen.new(PokemonStorageScene.new, $PokemonStorage).pbStartScreen(STORAGE_ORGANISE)
    end
  end

  def self.make_room(pokemon)
    ZPackage.log("#{species_name(pokemon)} has no room in the PC, which is full: storage opened")
    Kernel.pbMessage(_INTL(PC_FULL, pokemon.name))
    open_storage
  end

  def self.store_prison_party
    send(:pbHealAll)
    $Trainer.party.delete_if { |member| stored?(member) }
    until $Trainer.party.empty?
      pokemon = $Trainer.party[0]
      if $PokemonStorage.full?
        make_room(pokemon)
        next
      end
      send_to_pc(pokemon)
      $Trainer.party.shift
    end
  end

  def self.send_to_pc(pokemon, reason = "kept out of the prison's party")
    box = $PokemonStorage.pbStoreCaught(pokemon)
    ZPackage.log("#{species_name(pokemon)} sent to box #{box}, #{reason}")
    Kernel.pbMessage(_INTL(PRISON_SENT, pokemon.name, $PokemonStorage[box].name))
  end

  def self.mart_stock(stock)
    on? ? stock.reject { |item| revive?(item) } : stock
  end

  def self.received_item(item)
    return item unless on? && revive?(item)
    given = RandomizedChallenge.determine_random_item(item_id(item))
    ZPackage.log("received #{getConstantName(PBItems, item_id(item))} given as #{getConstantName(PBItems, item_id(given))}")
    given
  end

  def self.wiped?
    return any_stored? if $Trainer.party.empty?
    $Trainer.party.all? { |member| member.isEgg? || member.hp <= 0 || ZStrong.unfit?(member) }
  end

  def self.any_stored?
    $PokemonStorage.boxes.any? { |box| box.nitems > 0 }
  end

  def self.last_in_party?(selected)
    return false unless on? && selected[0] == STORAGE_PARTY
    pokemon = $Trainer.party[selected[1]]
    return false if pokemon.nil? || !ZStrong.alone?(pokemon)
    !pokemon.isEgg? || $Trainer.party.size == 1
  end

  def self.keeps_last?(selected, held)
    return false unless last_in_party?(selected) && (held.nil? || held.isEgg?)
    ZPackage.log("#{species_name($Trainer.party[selected[1]])} kept in the party: no other there but eggs")
    true
  end

  def self.living?(pokemon)
    !pokemon.isEgg? && pokemon.hp > 0 && !ZStrong.banned?(pokemon)
  end

  def self.living_in_storage
    count = 0
    $PokemonStorage.maxBoxes.times do |box|
      $PokemonStorage.maxPokemon(box).times do |index|
        pokemon = $PokemonStorage[box, index]
        count += 1 if pokemon && living?(pokemon)
      end
    end
    count
  end

  def self.wiped_out?
    on? && $PokemonGlobal && $PokemonGlobal.z_wiped_out == true
  end

  def self.battles_held?
    wiped_out? && $Trainer && wiped?
  end

  def self.held_battle(name)
    ZPackage.log("battle held back, every Pokémon fallen: #{name}")
    scene = scene_fight?
    scene_put_back if scene
    fight_set_up_undone if pbMapInterpreterRunning?
    leave_scene if scene
  end

  def self.state_targets(list, event_id, map_id)
    targets = []
    list.each do |command|
      break if branch_fight?(command)
      params = command.parameters
      case command.code
      when SET_SWITCH then (params[0]..params[1]).each { |id| targets.push([:switch, id]) }
      when SET_VARIABLE then (params[0]..params[1]).each { |id| targets.push([:variable, id]) }
      when SET_SELF_SWITCH then targets.push([:self_switch, [map_id, event_id, params[0]]])
      end
    end
    targets.uniq
  end

  def self.state_of(target)
    kind, id = target
    case kind
    when :switch then $game_switches[id]
    when :variable then $game_variables[id]
    else $game_self_switches[id]
    end
  end

  def self.state_set(target, value)
    kind, id = target
    case kind
    when :switch then $game_switches[id] = value
    when :variable then $game_variables[id] = value
    else $game_self_switches[id] = value
    end
  end

  def self.state_name(target)
    kind, id = target
    case kind
    when :switch then "S#{id}"
    when :variable then "V#{id}"
    else "self switch #{id.join('/')}"
    end
  end

  def self.scene_started(list, event_id, map_id)
    @scene = nil
    return unless on? && list.is_a?(Array) && page_trigger(list, event_id) == AUTORUN && state_set_first?(list)
    targets = state_targets(list, event_id, map_id || $game_map.map_id)
    @scene = [list, targets.map { |target| [target, state_of(target)] }, $Trainer.party, $game_variables[PARTYVAR], $Trainer.outfit]
  end

  def self.scene_put_back
    return unless @scene && @scene[0].equal?(pbMapInterpreter.instance_variable_get(:@list))
    _list, values, party, held, outfit = @scene
    @scene = nil
    put_back = []
    values.each do |target, value|
      next if state_of(target) == value
      state_set(target, value)
      put_back.push(state_name(target))
    end
    unless $Trainer.party.equal?(party)
      $Trainer.party = party
      $game_variables[PARTYVAR] = held
      put_back.push("party")
    end
    unless $Trainer.outfit == outfit
      $Trainer.outfit = outfit
      put_back.push("outfit")
    end
    $game_map.need_refresh = true
    ZPackage.log("held scene's state put back: #{put_back.join(', ')}") unless put_back.empty?
  end

  def self.partner_and_stats_dropped
    left = []
    if $PokemonGlobal.partner
      left.push("partner #{$PokemonGlobal.partner[1]}")
      pbDeregisterPartner
    end
    left.push("V#{BOSS_STATS}") if $game_variables[BOSS_STATS].is_a?(Array)
    $game_variables[BOSS_STATS] = nil
    left
  end

  def self.set_up_outlived
    return unless on? && $PokemonGlobal && map_quiet?
    return unless $PokemonGlobal.partner || $game_variables[BOSS_STATS].is_a?(Array)
    ZPackage.log("fight set-up left on a quiet map put back: #{partner_and_stats_dropped.join(', ')}")
  end

  def self.fight_set_up_undone
    left = partner_and_stats_dropped
    [CRIT_OVERRIDE_SWITCH, FIXED_DMG_OVERRIDE_SWITCH].each do |id|
      left.push("S#{id}") if $game_switches[id]
      $game_switches[id] = false
    end
    $PokemonGlobal.nextBattleBGM = nil
    $PokemonGlobal.nextBattleME = nil
    $PokemonGlobal.nextBattleBack = nil
    ZPackage.log("held fight's set-up put back: #{left.join(', ')}") unless left.empty?
  end

  def self.scene_fight?
    return false unless $game_map && pbMapInterpreterRunning?
    event = pbMapInterpreter.get_character(0)
    event.is_a?(Game_Event) && event.trigger == AUTORUN
  end

  def self.leave_scene
    ZPackage.log("autorun event #{$game_map.map_id}/#{pbMapInterpreter.get_character(0).id} held back: sent to the respawn point")
    Kernel.pbMessage(wiped_out_text)
    $game_system.bgm_unpause
    $game_system.bgs_unpause
    Kernel.pbStartOver
  end

  def self.wipe_out
    unless wiped_out?
      $PokemonGlobal.z_wiped_out = true
      ZPackage.log("party and PC wiped: battles held back")
      ZSync.wiped
      ZAutosave.event(ZAutosave::WIPE)
    end
    return if @told.equal?($PokemonGlobal)
    @told = $PokemonGlobal
    Kernel.pbMessage(wiped_out_text)
  end

  def self.wiped_out_text
    _INTL(WIPED_OUT)
  end

  def self.fights_unasked?(list)
    list.any? do |command|
      (command.code == SCRIPT || command.code == MORE_SCRIPT) && command.parameters[0].is_a?(String) &&
        command.parameters[0] =~ HELD_CALL
    end
  end

  def self.branch_fight?(command)
    command.code == BRANCH && command.parameters[0] == BRANCH_SCRIPT && command.parameters[1].is_a?(String) &&
      command.parameters[1] =~ HELD_CALL
  end

  def self.state_set_first?(list)
    set = false
    list.each do |command|
      return set if branch_fight?(command)
      set ||= STATE_SETS.include?(command.code)
    end
    false
  end

  def self.page_trigger(list, event_id)
    event = $game_map && $game_map.events[event_id]
    event && event.list.equal?(list) ? event.trigger : nil
  end

  def self.held_reason(list, trigger)
    return "it fights whatever the result" if fights_unasked?(list)
    return nil unless state_set_first?(list) && PLAYER_STARTED.include?(trigger)
    "it sets the story's state before its fight"
  end

  def self.step_back
    route = RPG::MoveRoute.new
    route.repeat = false
    route.skippable = true
    route.list = [RPG::MoveCommand.new(STEP_BACK), RPG::MoveCommand.new]
    [RPG::EventCommand.new(MOVE_ROUTE, 0, [PLAYER, route]), RPG::EventCommand.new(MOVE_WAIT, 0, [])]
  end

  def self.event_list(list, event_id, map_id)
    return list unless list.is_a?(Array) && battles_held?
    trigger = page_trigger(list, event_id)
    reason = held_reason(list, trigger)
    return list unless reason
    ZPackage.log("event #{map_id || ($game_map && $game_map.map_id)}/#{event_id} held back, every Pokémon fallen: #{reason}")
    held = [RPG::EventCommand.new(TEXT, 0, [wiped_out_text])]
    held.concat(step_back) if trigger == PLAYER_TOUCH
    held.push(RPG::EventCommand.new(STOP, 0, []))
  end

  def self.living_again
    $PokemonGlobal.z_wiped_out = false
    @told = nil
    ZPackage.log("a Pokémon lives again: battles allowed")
  end

  def self.map_quiet?
    !$game_temp.message_window_showing && !$game_temp.player_transferring && !$game_temp.transition_processing &&
      !$game_temp.in_menu && !$game_system.map_interpreter.running?
  end

  def self.map_idle?
    map_quiet? && !$game_player.moving?
  end

  def self.give_back_party
    return unless on? && $Trainer && $game_switches[LAST_FIGHT_SWITCH] && !in_prison? && ZRewards.party_lent? && map_quiet?
    send(:pbPartyChanger)
    $game_switches[LAST_FIGHT_SWITCH] = false
    ZPackage.log("party of #{$Trainer.party.size} given back after the last fight of El Arma Definitiva lost")
  end

  def self.after_wipe
    return unless on? && $Trainer && ZCaptures.started? && !in_prison? && map_idle?
    restore_party
  end

  def self.before_fight
    return unless on? && $Trainer && ZCaptures.started? && !in_prison? && !wiped_out?
    return if $Trainer.party.empty? || $Trainer.party.any? { |member| !member.isEgg? && member.hp > 0 }
    ZPackage.log("fight about to start with nothing in the party able to fight")
    restore_party
  end

  def self.restore_party
    unless wiped?
      living_again if wiped_out?
      return
    end
    living = living_in_storage
    return wipe_out if living == 0
    living_again if wiped_out?
    ZPackage.log("party wiped with #{living} living in the PC: storage opened")
    loop do
      Kernel.pbMessage(ZStrong.alone_text || _INTL(WIPED))
      open_storage
      break unless wiped?
    end
    ZPackage.log("party has a living Pokémon again")
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_deaths)
    PokemonGlobalMetadata.send(:attr_accessor, :z_prison)
    PokemonGlobalMetadata.send(:attr_accessor, :z_wiped_out)
    PokeBattle_Pokemon.class_eval do
      attr_accessor :z_dead, :z_fight

      alias_method :z_nuzlocke_set_hp, :hp=
      def hp=(value)
        value = 0 if ZNuzlocke.dead?(self)
        z_nuzlocke_set_hp(value)
        ZNuzlocke.fainted(self) if @hp == 0
      end

      alias_method :z_nuzlocke_heal_hp, :healHP
      def healHP
        return if ZNuzlocke.dead?(self)
        z_nuzlocke_heal_hp
      end

      alias_method :z_nuzlocke_calc_stats, :calcStats
      def calcStats
        before = @hp
        z_nuzlocke_calc_stats
        if ZNuzlocke.dead?(self)
          @hp = 0
        elsif ZNuzlocke.on? && before && before > 0 && @hp == 0
          @hp = 1
        end
      end
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_nuzlocke_start_battle, :pbStartBattle
      def pbStartBattle(canlose = false)
        if ZNuzlocke.lone_fighter?(self)
          self.doublebattle = false
          ZPackage.log("wild double fight made single: one Pokémon able to fight in the party")
        end
        decision = z_nuzlocke_start_battle(canlose)
        ZNuzlocke.heal_uncounted(self)
        decision
      end
    end
    PokemonStorageScreen.class_eval do
      alias_method :z_nuzlocke_item, :pbItem
      def pbItem(selected, heldpoke)
        pokemon = heldpoke || @storage[selected[0], selected[1]]
        if pokemon && ZNuzlocke.dead?(pokemon) && pokemon.item == 0
          pbDisplay(ZNuzlocke.fallen(pokemon, "an item given"))
          return
        end
        z_nuzlocke_item(selected, heldpoke)
      end

      alias_method :z_nuzlocke_release_fallen, :pbRelease
      def pbRelease(selected, heldpoke)
        pokemon = heldpoke || @storage[selected[0], selected[1]]
        if pokemon && ZNuzlocke.dead?(pokemon)
          pbDisplay(ZNuzlocke.fallen(pokemon, "a release"))
          return false
        end
        z_nuzlocke_release_fallen(selected, heldpoke)
      end

      [:pbStore, :pbRelease, :pbHold, :pbSwap].each do |name|
        inner = "z_nuzlocke_#{name}"
        alias_method inner, name
        define_method(name) do |selected, *rest|
          if rest[0].nil? && ZNuzlocke.keeps_last?(selected, pbHeldPokemon)
            pbDisplay(_INTL(ZNuzlocke::LAST_ONE))
            next false
          end
          send(inner, selected, *rest)
        end
      end
    end
    class << ItemHandlers
      alias_method :z_nuzlocke_use_on_pokemon, :triggerUseOnPokemon
      def triggerUseOnPokemon(item, pokemon, scene)
        if ZNuzlocke.refused?(item, pokemon)
          scene.pbDisplay(_INTL(ZNuzlocke::NO_EFFECT))
          return false
        end
        if ZNuzlocke.item_refused?(item, pokemon, hasUseOnPokemon(item))
          scene.pbDisplay(ZNuzlocke.fallen(pokemon, "#{ZNuzlocke.item_name(item)} used"))
          return false
        end
        z_nuzlocke_use_on_pokemon(item, pokemon, scene)
      end

      alias_method :z_nuzlocke_battle_use_on_pokemon, :triggerBattleUseOnPokemon
      def triggerBattleUseOnPokemon(item, pokemon, battler, scene)
        if ZNuzlocke.refused?(item, pokemon)
          scene.pbDisplay(_INTL(ZNuzlocke::NO_EFFECT))
          return false
        end
        if ZNuzlocke.item_refused?(item, pokemon, hasBattleUseOnPokemon(item))
          scene.pbDisplay(ZNuzlocke.fallen(pokemon, "#{ZNuzlocke.item_name(item)} used in battle"))
          return false
        end
        z_nuzlocke_battle_use_on_pokemon(item, pokemon, battler, scene)
      end

      alias_method :z_nuzlocke_use_from_bag, :triggerUseFromBag
      def triggerUseFromBag(item)
        if ZNuzlocke.on? && ZNuzlocke::BAG_REVIVES.any? { |name| item == getConst(PBItems, name) } &&
           !ZNuzlocke.revivable_in_party?
          Kernel.pbMessage(_INTL(ZNuzlocke::NO_EFFECT))
          return ZNuzlocke::NOT_USED
        end
        z_nuzlocke_use_from_bag(item)
      end
    end
    class << Kernel
      alias_method :z_nuzlocke_receive_item, :pbReceiveItem
      def pbReceiveItem(item, quantity = 1)
        z_nuzlocke_receive_item(ZNuzlocke.received_item(item), quantity)
      end

      alias_method :z_nuzlocke_pickup, :pbPickup
      def pbPickup(pokemon)
        z_nuzlocke_pickup(pokemon)
        pokemon.setItem(0) if ZNuzlocke.on? && ZNuzlocke.revive?(pokemon.item)
      end
    end
    Object.class_eval do
      alias_method :z_nuzlocke_pokemon_mart, :pbPokemonMart
      def pbPokemonMart(stock, *rest)
        z_nuzlocke_pokemon_mart(ZNuzlocke.mart_stock(stock), *rest)
      end

      alias_method :z_nuzlocke_party_changer, :pbPartyChanger
      def pbPartyChanger
        ZNuzlocke.party_changed
        z_nuzlocke_party_changer
      end

      alias_method :z_nuzlocke_use_item_on_pokemon, :pbUseItemOnPokemon
      def pbUseItemOnPokemon(item, pokemon, scene)
        if ZNuzlocke.dead?(pokemon) && pbIsMachine?(item)
          scene.pbDisplay(ZNuzlocke.fallen(pokemon, "a machine"))
          return false
        end
        z_nuzlocke_use_item_on_pokemon(item, pokemon, scene)
      end

      alias_method :z_nuzlocke_learn_move, :pbLearnMove
      def pbLearnMove(pokemon, move, ignoreifknown = false, bymachine = false, &block)
        if pokemon && ZNuzlocke.dead?(pokemon)
          Kernel.pbMessage(ZNuzlocke.fallen(pokemon, "a move taught"), &block)
          return false
        end
        z_nuzlocke_learn_move(pokemon, move, ignoreifknown, bymachine, &block)
      end

      alias_method :z_nuzlocke_relearn_move_screen, :pbRelearnMoveScreen
      def pbRelearnMoveScreen(pokemon, starting_index = 0)
        if pokemon && ZNuzlocke.dead?(pokemon)
          Kernel.pbMessage(ZNuzlocke.fallen(pokemon, "the move relearner"))
          return false
        end
        z_nuzlocke_relearn_move_screen(pokemon, starting_index)
      end

      alias_method :z_nuzlocke_change_ability, :pbChangeAbility
      def pbChangeAbility
        ZNuzlocke.living_only { z_nuzlocke_change_ability }
      end
      private :pbPokemonMart, :z_nuzlocke_pokemon_mart, :pbPartyChanger, :z_nuzlocke_party_changer,
              :pbUseItemOnPokemon, :z_nuzlocke_use_item_on_pokemon, :pbLearnMove, :z_nuzlocke_learn_move,
              :pbRelearnMoveScreen, :z_nuzlocke_relearn_move_screen, :pbChangeAbility, :z_nuzlocke_change_ability
    end
    PokemonScreen.class_eval do
      alias_method :z_nuzlocke_give_mail, :pbGiveMail
      def pbGiveMail(item, pkmn, pkmnid = 0)
        if ZNuzlocke.dead?(pkmn)
          pbDisplay(ZNuzlocke.fallen(pkmn, "an item given"))
          return false
        end
        z_nuzlocke_give_mail(item, pkmn, pkmnid)
      end

      alias_method :z_nuzlocke_choose_able, :pbChooseAblePokemon
      def pbChooseAblePokemon(able, allowIneligible = false)
        return z_nuzlocke_choose_able(able, allowIneligible) unless ZNuzlocke.choosing_living?
        z_nuzlocke_choose_able(proc { |pokemon| able.call(pokemon) && !ZNuzlocke.dead?(pokemon) }, allowIneligible)
      end

      alias_method :z_nuzlocke_give_mail_screen, :pbPokemonGiveMailScreen
      def pbPokemonGiveMailScreen(mailIndex)
        ZNuzlocke.living_only { z_nuzlocke_give_mail_screen(mailIndex) }
      end
    end
    PokemonScreen_Scene.class_eval do
      alias_method :z_nuzlocke_set_help_text, :pbSetHelpText
      def pbSetHelpText(helptext)
        @z_help = helptext
        z_nuzlocke_set_help_text(helptext)
      end

      alias_method :z_nuzlocke_pre_select, :pbPreSelect
      def pbPreSelect(pkmn)
        @z_preselected = pkmn
        z_nuzlocke_pre_select(pkmn)
      end

      alias_method :z_nuzlocke_choose_pokemon, :pbChoosePokemon
      def pbChoosePokemon(switching = false, initialsel = -1)
        loop do
          chosen = z_nuzlocke_choose_pokemon(switching, initialsel)
          refusal = ZNuzlocke.choice_refusal(@party, @z_help, @z_preselected, chosen, switching)
          return chosen unless refusal
          pbDisplay(refusal)
          z_nuzlocke_set_help_text(@z_help)
          z_nuzlocke_pre_select(@z_preselected)
          initialsel = chosen
        end
      end

      alias_method :z_nuzlocke_show_commands, :pbShowCommands
      def pbShowCommands(helptext, commands, index = 0)
        loop do
          choice = z_nuzlocke_show_commands(helptext, commands, index)
          pokemon = @party && @activecmd ? @party[@activecmd] : nil
          refusal = ZNuzlocke.field_move_refusal(pokemon, helptext, commands, choice)
          return choice unless refusal
          pbDisplay(refusal)
          index = choice
        end
      end
    end
    Object.class_eval do
      alias_method :z_nuzlocke_check_move, :pbCheckMove
      def pbCheckMove(move)
        ZNuzlocke.living_knower(move, z_nuzlocke_check_move(move))
      end
    end
    HELD_BATTLES.each do |name, inner, refused|
      Object.class_eval do
        alias_method inner, name
        define_method(name) do |*args|
          ZNuzlocke.before_fight
          if ZNuzlocke.battles_held?
            ZNuzlocke.held_battle(name)
            next refused
          end
          send(inner, *args)
        end
        private name, inner
      end
    end
    Interpreter.class_eval do
      alias_method :z_nuzlocke_setup, :setup
      def setup(list, event_id, map_id = nil)
        z_nuzlocke_setup(ZNuzlocke.event_list(list, event_id, map_id), event_id, map_id)
        ZNuzlocke.scene_started(list, event_id, map_id) if equal?($game_system.map_interpreter)
      end
    end
    ItemCraft_Screen.class_eval do
      alias_method :z_nuzlocke_initialize, :initialize
      def initialize(scene, stock)
        z_nuzlocke_initialize(scene, ZNuzlocke.on? ? stock.reject { |entry| ZNuzlocke.revive?(entry[0]) } : stock)
      end
    end
    Events.onMapUpdate += proc do |_sender, _e|
      ZNuzlocke.set_up_outlived
      ZNuzlocke.give_back_party
      ZNuzlocke.after_wipe
    end
  end
end
