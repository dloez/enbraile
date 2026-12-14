module ZNuzlocke
  REVIVES = ["REVIVE", "MAXREVIVE", "REVIVALHERB", "SACREDASH", "Cenizas"]
  BAG_REVIVES = ["SACREDASH"]
  PRISON_START_MAP = 221
  PRISON_END_MAP = 254
  STORAGE_ORGANISE = 2
  NOT_USED = 0
  NO_EFFECT = "No tendrá ningún efecto."
  WIPED = "Todos los Pokémon de tu equipo están debilitados. Saca del PC un Pokémon que siga en pie para continuar."

  @revives = {}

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
    if in_prison?
      ZPackage.log("faint in the prison not counted: #{species_name(pokemon)}")
      return
    end
    pokemon.z_dead = true
    $PokemonGlobal.z_deaths = deaths + 1
    ZPackage.log("death #{deaths}: #{species_name(pokemon)} on map #{$game_map ? $game_map.map_id : 0}")
    ZSync.died(pokemon)
    ZAutosave.event(ZAutosave::DEATH)
  end

  def self.dead?(pokemon)
    on? && pokemon.z_dead == true
  end

  def self.refused?(item, pokemon)
    revive?(item) && dead?(pokemon)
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
      $PokemonGlobal.z_prison = false
      ZPackage.log("prison left: faints counted again")
    end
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
    party = $Trainer.party.reject { |member| member.isEgg? }
    !party.empty? && party.all? { |member| member.hp <= 0 }
  end

  def self.living_in_storage
    count = 0
    $PokemonStorage.maxBoxes.times do |box|
      $PokemonStorage.maxPokemon(box).times do |index|
        pokemon = $PokemonStorage[box, index]
        count += 1 if pokemon && !pokemon.isEgg? && pokemon.hp > 0
      end
    end
    count
  end

  def self.map_idle?
    !$game_temp.message_window_showing && !$game_temp.player_transferring && !$game_temp.transition_processing &&
      !$game_temp.in_menu && !$game_system.map_interpreter.running? && !$game_player.moving?
  end

  def self.after_wipe
    return unless on? && $Trainer && !in_prison? && map_idle? && wiped?
    living = living_in_storage
    return if living == 0
    ZPackage.log("party wiped with #{living} living in the PC: storage opened")
    loop do
      Kernel.pbMessage(_INTL(WIPED))
      pbFadeOutIn(99999) do
        PokemonStorageScreen.new(PokemonStorageScene.new, $PokemonStorage).pbStartScreen(STORAGE_ORGANISE)
      end
      break unless wiped?
    end
    ZPackage.log("party has a living Pokémon again")
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_deaths)
    PokemonGlobalMetadata.send(:attr_accessor, :z_prison)
    PokeBattle_Pokemon.class_eval do
      attr_accessor :z_dead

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
        z_nuzlocke_calc_stats
        @hp = 0 if ZNuzlocke.dead?(self)
      end
    end
    class << ItemHandlers
      alias_method :z_nuzlocke_use_on_pokemon, :triggerUseOnPokemon
      def triggerUseOnPokemon(item, pokemon, scene)
        if ZNuzlocke.refused?(item, pokemon)
          scene.pbDisplay(_INTL(ZNuzlocke::NO_EFFECT))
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
      private :pbPokemonMart, :z_nuzlocke_pokemon_mart, :pbPartyChanger, :z_nuzlocke_party_changer
    end
    ItemCraft_Screen.class_eval do
      alias_method :z_nuzlocke_initialize, :initialize
      def initialize(scene, stock)
        z_nuzlocke_initialize(scene, ZNuzlocke.on? ? stock.reject { |entry| ZNuzlocke.revive?(entry[0]) } : stock)
      end
    end
    Events.onMapUpdate += proc { |_sender, _e| ZNuzlocke.after_wipe }
  end
end
