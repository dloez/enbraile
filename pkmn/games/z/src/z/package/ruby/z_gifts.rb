module ZGifts
  ITEM = "giftItem"
  POKEMON = "giftPokemon"
  EGG = "giftEgg"
  ITEM_NOTICE = "Un admin te ha dado: %s."
  POKEMON_NOTICE = "Un admin te ha dado un %s."
  EGG_NOTICE = "Un admin te ha dado un huevo."
  EGG_TEXT = "Huevo de un admin."
  STORED = "%s te espera en el Rancho, en la caja \"%s\"."
  NO_ITEM = "the game has no such item"
  NO_POKEMON = "the game has no such Pokémon"
  NO_FORM = "the game does not keep that form"
  NO_MOVE = "the game has no such move"
  NO_ABILITY = "the game has no such ability"
  NO_NATURE = "the game has no such nature"
  HAS_MOVE = "a TM of theirs already teaches that move"
  NO_MACHINE = "the player has every TM"
  NO_BAG_ROOM = "no room in the Bag"
  NO_ROOM = "no room in the party or the PC"
  NO_PC_ROOM = "no room in the PC, where one above the line goes"
  NO_EGG = "no species left for an egg"
  GIVEN_SLOT = 9
  MOST_MOVES = 4

  def self.install
    install_hooks
    ZPackage.log("admin gifts ready")
  end

  def self.gift?(action)
    case action["kind"]
    when ITEM
      action["item"].is_a?(String) && action["count"].is_a?(Integer) && action["count"] > 0 &&
        (action["move"].nil? || action["move"].is_a?(String))
    when POKEMON
      action["species"].is_a?(String) && action["form"].is_a?(Integer) && action["level"].is_a?(Integer) &&
        action["level"].between?(1, PBExperience::MAXLEVEL) && action["moves"].is_a?(Array) &&
        action["moves"].size <= MOST_MOVES
    when EGG then true
    else false
    end
  end

  def self.held?(action)
    [POKEMON, EGG].include?(action["kind"]) && (ZNuzlocke.in_prison? || ZRewards.party_lent?)
  end

  def self.constant(mod, name)
    value = getConst(mod, name)
    value.is_a?(Integer) && value > 0 ? value : nil
  end

  def self.give(action)
    case action["kind"]
    when ITEM then give_item(action)
    when EGG then give_egg(action)
    else give_pokemon(action)
    end
  end

  def self.give_item(action)
    item = constant(PBItems, action["item"])
    return NO_ITEM unless item
    return give_machine(action, item) if ZMachines.machine?(item)
    count = action["count"]
    return NO_BAG_ROOM unless $PokemonBag.pbCanStore?(item, count)
    name = PBItems.getName(item)
    ZActions.announce(sprintf(ITEM_NOTICE, count > 1 ? "#{name} ×#{count}" : name))
    ZActions.taken(action) do
      $PokemonBag.pbStoreItem(item, count)
      ZSync.gifted_item(action["id"], item, count)
    end
    ZPackage.log("admin action #{action['id']}: #{action['item']} x#{count} given, #{$PokemonBag.pbQuantity(item)} in the Bag")
    nil
  end

  def self.give_machine(action, wanted)
    move = action["move"] ? constant(PBMoves, action["move"]) : ZRewards.listed_move(wanted)
    return NO_MOVE unless move
    return HAS_MOVE if check_tm_move_in_bag(move)
    item = ZMachines.free(wanted)
    return NO_MACHINE unless item
    ZMachines.teach_move(item, move)
    ZActions.announce(sprintf(ITEM_NOTICE, "#{PBItems.getName(item)} (#{PBMoves.getName(move)})"))
    ZActions.taken(action) do
      $PokemonBag.pbStoreItem(item, 1)
      ZSync.gifted_item(action["id"], item, 1)
    end
    ZPackage.log("admin action #{action['id']}: #{action['item']} given as #{getConstantName(PBItems, item)} with " \
                 "#{getConstantName(PBMoves, move) rescue move}")
    nil
  end

  def self.built(action)
    species = constant(PBSpecies, action["species"])
    return NO_POKEMON unless species
    nature = nil
    if action["nature"]
      nature = getConst(PBNatures, action["nature"])
      return NO_NATURE unless nature.is_a?(Integer)
    end
    moves = action["moves"].map { |name| constant(PBMoves, name) }
    return NO_MOVE unless moves.all?
    ability = nil
    if action["ability"]
      ability = constant(PBAbilities, action["ability"])
      return NO_ABILITY unless ability
    end
    pokemon = ZDraw.forcing([species, action["form"]]) { PokeBattle_Pokemon.new(species, action["level"], $Trainer) }
    return NO_POKEMON unless pokemon.species == species
    (0...MOST_MOVES).each { |index| pokemon.moves[index] = PBMove.new(moves[index] || 0) } unless moves.empty?
    return NO_FORM unless given_form?(pokemon, action["form"])
    pokemon.shinyflag = action["shiny"] if action["shiny"] == true || action["shiny"] == false
    pokemon.setNature(nature) if nature
    grant_ability(pokemon, ability) if ability
    pokemon.calcStats
    pokemon.heal
    pokemon
  end

  def self.given_form?(pokemon, form)
    pokemon.formTime = pbGetTimeNow.to_i if form > 0
    ZDraw.set_form(pokemon, form)
    pokemon.form == form || form_by_item?(pokemon, form) || form_by_move?(pokemon, form)
  end

  def self.form_by_item?(pokemon, form)
    (1..PBItems.maxValue).each do |item|
      pokemon.setItem(item)
      return true if pokemon.form == form
    end
    pokemon.setItem(0)
    false
  end

  def self.form_by_move?(pokemon, form)
    slot = (0...MOST_MOVES).find { |index| pokemon.moves[index].id == 0 } || MOST_MOVES - 1
    held = pokemon.moves[slot]
    (1..PBMoves.maxValue).each do |move|
      pokemon.moves[slot] = PBMove.new(move)
      return true if pokemon.form == form
    end
    pokemon.moves[slot] = held
    false
  end

  def self.grant_ability(pokemon, ability)
    own = pokemon.getAbilityList.find { |entry| entry[0] == ability }
    pokemon.z_ability = ability unless own
    pokemon.setAbility(own ? own[1] : GIVEN_SLOT)
  end

  def self.with_given(pokemon, list)
    given = pokemon.z_ability
    return list if given.nil? || (pokemon.isMega? rescue false) || (pokemon.isPrimal? rescue false)
    list.dup.push([given, GIVEN_SLOT])
  end

  def self.give_pokemon(action)
    return NO_ROOM unless ZRewards.room_for_egg?
    pokemon = built(action)
    return pokemon if pokemon.is_a?(String)
    return NO_PC_ROOM if ZStrong.banned?(pokemon) && $PokemonStorage.full?
    ZActions.announce(sprintf(POKEMON_NOTICE, PBSpecies.getName(pokemon.species)))
    send(:pbNickname, pokemon)
    notice = nil
    sent = false
    ZActions.taken(action) do
      $Trainer.seen[pokemon.species] = true
      $Trainer.owned[pokemon.species] = true
      pbSeenForm(pokemon)
      pokemon.pbRecordFirstMoves
      notice = store(pokemon)
      sent = !$Trainer.party.any? { |member| member.equal?(pokemon) }
      ZSync.gifted_pokemon(action["id"], pokemon, sent)
    end
    ZPackage.log("admin action #{action['id']}: #{ZSync.species_name(pokemon)} level #{pokemon.level} given, " \
                 "to the #{sent ? 'PC' : 'party'}")
    ZActions.announce(notice) if notice
    nil
  end

  def self.eggs_given
    $PokemonGlobal.z_admin_eggs_given || 0
  end

  def self.give_egg(action)
    return NO_ROOM unless ZRewards.room_for_egg?
    pick = ZFallen.draw(ZDraw.badges, [ZDraw::ADMIN_EGG, eggs_given])
    return NO_EGG unless pick
    egg = ZRewards.make_egg(*pick)
    ZActions.announce(EGG_NOTICE)
    ZActions.taken(action) do
      ZRewards.generate_egg(egg, EGG_TEXT)
      $PokemonGlobal.z_admin_eggs_given = eggs_given + 1
      ZSync.gifted_egg(action["id"])
    end
    ZPackage.log("admin action #{action['id']}: egg #{eggs_given} given, #{ZShinies.species_name(egg)} form #{egg.form}")
    nil
  end

  def self.store(pokemon)
    notice = nil
    if ZStrong.kept_out?(pokemon) && !$PokemonStorage.full?
      ZStrong.send_to_pc(pokemon, "admin gift") { |message| notice = message }
    elsif $Trainer.party.length < ZRewards::PARTY_SIZE
      $Trainer.party.push(pokemon)
    else
      box = $PokemonStorage.pbStoreCaught(pokemon)
      notice = sprintf(STORED, pokemon.name, $PokemonStorage[box].name)
    end
    notice
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_admin_eggs_given)
    PokeBattle_Pokemon.class_eval do
      attr_accessor :z_ability

      alias_method :z_gifts_ability_list, :getAbilityList
      def getAbilityList
        ZGifts.with_given(self, z_gifts_ability_list)
      end
    end
  end
end
