module ZBattleItems
  NOTHING = 0
  KEPT_IN_BAG = [0, 3, 4]

  def self.install
    install_hooks
    ZPackage.log("battle items ready: each player's item back, a wild one's own and once")
  end

  def self.wild?(battle)
    ZPackage.applied? && battle && battle.opponent.nil?
  end

  def self.held?(list, pokemon)
    list.any? { |member| member.equal?(pokemon) }
  end

  def self.begun(battle)
    [battle.party1, battle.party2].each do |party|
      party.compact.each do |pokemon|
        pokemon.z_start_item = pokemon.item
        pokemon.z_left_own = false
      end
    end
    battle.z_own_party = $Trainer.party.compact.select { |pokemon| held?(battle.party1.compact, pokemon) }
  end

  def self.foe?(battler)
    !battler.pokemon.nil? && wild?(battler.battle) && battler.battle.pbIsOpposing?(battler.index)
  end

  def self.moving(battler, item)
    return unless foe?(battler)
    pokemon = battler.pokemon
    own = pokemon.z_start_item.to_i
    return if own == NOTHING
    if item == own
      pokemon.z_left_own = false if pokemon.itemInitial != own
    elsif pokemon.item == own
      pokemon.z_left_own = true
    end
  end

  def self.taken?(pokemon)
    pokemon.itemInitial == NOTHING
  end

  def self.dropped(pokemon)
    own = pokemon.z_start_item.to_i
    return NOTHING if own == NOTHING || taken?(pokemon)
    return own if pokemon.itemInitial != own
    pokemon.item == own && !pokemon.z_left_own ? own : NOTHING
  end

  def self.caught_with(pokemon)
    taken?(pokemon) ? NOTHING : pokemon.z_start_item.to_i
  end

  def self.item_name(item)
    item == NOTHING ? "nothing" : getConstantName(PBItems, item)
  end

  def self.fainting(battler)
    return unless foe?(battler)
    pokemon = battler.pokemon
    item = dropped(pokemon)
    return if item == pokemon.item
    ZPackage.log("wild #{ZCaptures.species_name(pokemon.species)} drops #{item_name(item)}, not #{item_name(pokemon.item)}")
    pokemon.setItem(item)
  end

  def self.storing(battle, pokemon)
    return unless wild?(battle) && held?(battle.party2.compact, pokemon)
    pokemon.setItem(caught_with(pokemon))
  end

  def self.kept(pokemon, foes)
    own = pokemon.z_start_item.to_i
    return own unless own == NOTHING
    from = foes.index { |foe| taken?(foe) && foe.z_start_item.to_i > NOTHING && foe.z_start_item == pokemon.itemInitial }
    from ? foes.delete_at(from).z_start_item : NOTHING
  end

  def self.ending(battle)
    return unless wild?(battle) && battle.z_own_party
    here = $Trainer.party.compact
    foes = battle.party2.compact
    caught = foes.select { |foe| held?(here, foe) }.map { |foe| [foe, caught_with(foe)] }
    left = foes.dup
    battle.z_own_party.map { |pokemon| [pokemon, kept(pokemon, left)] }.each do |pokemon, item|
      pokemon.setItem(item) unless held?(here, pokemon)
      pokemon.itemInitial = item
    end
    caught.each { |foe, item| foe.itemInitial = item }
  end

  def self.spent_from_bag?(item)
    item > NOTHING && !KEPT_IN_BAG.include?($ItemData[item][ITEMBATTLEUSE])
  end

  def self.registering(battle, index, item)
    before = $PokemonBag.pbQuantity(item)
    registered = yield
    return registered if registered || !ZPackage.applied? || !battle.pbOwnedByPlayer?(index)
    return registered unless ItemHandlers.hasUseInBattle(item) && spent_from_bag?(item)
    return registered unless $PokemonBag.pbQuantity(item) == before && $PokemonBag.pbCanStore?(item)
    $PokemonBag.pbStoreItem(item)
    ZPackage.log("bag item back: #{item_name(item)} chosen for battler #{index} and not used")
    registered
  end

  def self.install_hooks
    PokeBattle_Pokemon.send(:attr_accessor, :z_start_item, :z_left_own)
    PokeBattle_Battle.send(:attr_accessor, :z_own_party)
    PokeBattle_Battle.class_eval do
      alias_method :z_battle_items_initialize, :initialize
      def initialize(*args)
        z_battle_items_initialize(*args)
        ZBattleItems.begun(self)
      end

      alias_method :z_battle_items_register_item, :pbRegisterItem
      def pbRegisterItem(index, item, target = nil)
        ZBattleItems.registering(self, index, item) { z_battle_items_register_item(index, item, target) }
      end

      alias_method :z_battle_items_end, :pbEndOfBattle
      def pbEndOfBattle(canlose = false)
        ZBattleItems.ending(self)
        z_battle_items_end(canlose)
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_battle_items_set_item, :item=
      def item=(value)
        ZBattleItems.moving(self, value)
        z_battle_items_set_item(value)
      end

      alias_method :z_battle_items_faint, :pbFaint
      def pbFaint(showMessage = true)
        ZBattleItems.fainting(self) if isFainted? && !@fainted
        z_battle_items_faint(showMessage)
      end
    end
    PokeBattle_BattleCommon.module_eval do
      alias_method :z_battle_items_store_pokemon, :pbStorePokemon
      def pbStorePokemon(pokemon)
        ZBattleItems.storing(self, pokemon)
        z_battle_items_store_pokemon(pokemon)
      end
    end
  end
end
