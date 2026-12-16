module ZTeamChanges
  ABILITY = "changeAbility"
  NATURE = "changeNature"
  EVENT = "teamChange"
  EXPERT_MAP = 90
  DENDRO_MAP = 25
  DENDRO_SWITCH = 257
  ABILITY_NOTICE = "Equipo bloqueado en el sitio: %s tiene ahora la habilidad %s. Has gastado: %s."
  NATURE_NOTICE = "Equipo bloqueado en el sitio: %s tiene ahora la naturaleza %s. Has gastado: %s."
  NOT_FOUND = "not in the party, the PC or the Day Care"
  NO_ABILITY = "not an ability of that Pokémon"
  NO_NATURE = "the game has no mint of that nature"
  NO_SETAS = "not enough Mini Setas in the Bag"
  NO_MINT = "no mint of that nature in the Bag"

  def self.change?(action)
    return false unless action["personalId"].is_a?(Integer)
    case action["kind"]
    when ABILITY then action["ability"].is_a?(String) && action["setas"].is_a?(Integer) && action["setas"] >= 0
    when NATURE then action["nature"].is_a?(String)
    else false
    end
  end

  def self.kind?(action)
    [ABILITY, NATURE].include?(action["kind"])
  end

  def self.held?(action)
    kind?(action) && (ZNuzlocke.in_prison? || ZRewards.party_lent?)
  end

  def self.ability_change_open?
    visited = $PokemonGlobal.visitedMaps
    visited[EXPERT_MAP] || (visited[DENDRO_MAP] && $game_switches[DENDRO_SWITCH]) ? true : false
  end

  def self.target(personal_id)
    ZActions.target(personal_id) || $PokemonGlobal.daycare.map { |entry| entry[0] }.find do |pokemon|
      pokemon && pokemon.personalID == personal_id
    end
  end

  def self.slot_in(list, ability)
    entry = list.find { |one, _slot| ZSync.ability_id(one) == ability }
    entry && entry[1]
  end

  def self.slot_of(pokemon, ability)
    list = pokemon.getAbilityList
    slot = slot_in(list, ability)
    species = pokemon.species
    until slot
      previous = pbGetPreviousForm(species)
      return nil if previous == species || previous <= 0
      species = previous
      slot = slot_in(ZRandom.stand_in(species).getAbilityList, ability)
    end
    list.any? { |_one, at| at == slot } ? slot : nil
  end

  def self.apply(action)
    pokemon = target(action["personalId"])
    return NOT_FOUND unless pokemon
    action["kind"] == ABILITY ? change_ability(action, pokemon) : change_nature(action, pokemon)
  end

  def self.change_ability(action, pokemon)
    slot = slot_of(pokemon, action["ability"])
    return NO_ABILITY unless slot
    return unchanged(action, pokemon) if pokemon.abilityIndex == slot || ZSync.ability_id(pokemon.ability) == action["ability"]
    seta = getConst(PBItems, :TINYMUSHROOM)
    return NO_SETAS if $PokemonBag.pbQuantity(seta) < action["setas"]
    spend(action, pokemon, seta, action["setas"]) { pokemon.setAbility(slot) }
    ZActions.announce(sprintf(ABILITY_NOTICE, pokemon.name, PBAbilities.getName(pokemon.ability), spent_text(seta, action["setas"])))
    nil
  end

  def self.change_nature(action, pokemon)
    nature = getConst(PBNatures, action["nature"])
    mint = getConst(PBItems, "#{action['nature']}MINT")
    return NO_NATURE unless nature.is_a?(Integer) && mint.is_a?(Integer)
    return unchanged(action, pokemon) if pokemon.nature == nature
    return NO_MINT if $PokemonBag.pbQuantity(mint) < 1
    spend(action, pokemon, mint, 1) { pokemon.setNature(nature) }
    ZActions.announce(sprintf(NATURE_NOTICE, pokemon.name, PBNatures.getName(nature), spent_text(mint, 1)))
    nil
  end

  def self.spent_text(item, count)
    name = PBItems.getName(item)
    count == 1 ? name : "#{name} ×#{count}"
  end

  def self.spend(action, pokemon, item, count)
    ZActions.taken(action) do
      $PokemonBag.pbDeleteItem(item, count) if count > 0
      yield
      ZSync.event(EVENT, "action" => action["id"])
    end
    ZPackage.log("admin action #{action['id']}: #{ZSync.species_name(pokemon)} #{action['ability'] || action['nature']}, " \
                 "#{ZSync.constant(PBItems, item)} x#{count} spent, #{$PokemonBag.pbQuantity(item)} in the Bag")
  end

  def self.unchanged(action, pokemon)
    ZActions.taken(action) { ZSync.event(EVENT, "action" => action["id"]) }
    ZPackage.log("admin action #{action['id']}: #{ZSync.species_name(pokemon)} already #{action['ability'] || action['nature']}, nothing spent")
    nil
  end
end
