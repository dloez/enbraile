module ZRandom
  SHINY_POTION = ["SHINYZADOR"]
  VITAMINS = ["HPUP", "PROTEIN", "IRON", "CALCIUM", "ZINC", "CARBOS",
              "SUPERHPUP", "SUPERPROTEIN", "SUPERIRON", "SUPERCALCIUM", "SUPERZINC", "SUPERCARBOS"]
  IV_EV_ITEMS = ["HEALTHWING", "MUSCLEWING", "RESISTWING", "GENIUSWING", "CLEVERWING", "SWIFTWING",
                 "POKESENCIA", "POKESENCIAREFINADA",
                 "POMEGBERRY", "KELPSYBERRY", "QUALOTBERRY", "HONDEWBERRY", "GREPABERRY", "TAMATOBERRY",
                 "MACHOBRACE", "POWERWEIGHT", "POWERBRACER", "POWERBELT", "POWERLENS", "POWERBAND", "POWERANKLET",
                 "SCapsula", "ACapsula", "DCapsula", "AECapsula", "DECapsula", "VCapsula", "CHAPADORADA",
                 "FIRESTONEIMBUIDA", "WATERSTONEIMBUIDA", "LEAFSTONEIMBUIDA", "THUNDERSTONEIMBUIDA", "MOONSTONEIMBUIDA",
                 "SUNSTONEIMBUIDA", "DAWNSTONEIMBUIDA", "SHINYSTONEIMBUIDA", "DUSKSTONEIMBUIDA"]
  KEPT_OUT = [SHINY_POTION, VITAMINS, IV_EV_ITEMS]
  REGULAR_SLOTS = 2

  @abilities = {}
  @banned_items = {}
  @metronome = []

  def self.abilities
    @abilities
  end

  def self.banned_items
    @banned_items
  end

  def self.metronome
    @metronome
  end

  def self.install
    ZOfficialData::ABILITIES.each { |name| @abilities[ZOfficial.constant(PBAbilities, name)] = true }
    KEPT_OUT.each do |names|
      names.each { |name| @banned_items[ZOfficial.constant(PBItems, name)] = true }
    end
    ZOfficialData::METRONOME_MOVES.each do |name|
      move = ZOfficial.constant(PBMoves, name)
      @metronome.push(move) if ZOfficial.moves.key?(move)
    end
    install_hooks
    ZPackage.log("random pools held to the rules: #{@abilities.size} abilities, " \
                 "#{ZOfficial.moves.size} moves, #{@banned_items.size} items kept out, " \
                 "#{@metronome.size} moves for Metronome")
  end

  def self.on?
    ZPackage.applied?
  end

  def self.official_ability?(ability)
    !on? || @abilities[ability] == true
  end

  def self.official_move?(move)
    id = move.is_a?(PBMove) ? move.id : move
    !on? || ZOfficial.moves.key?(id)
  end

  def self.metronome_move(battle)
    @metronome[battle.pbRandom(@metronome.size)]
  end

  def self.banned_item?(item)
    on? && @banned_items[item] == true
  end

  def self.banned_original?(item)
    item_id = item.is_a?(String) || item.is_a?(Symbol) ? getID(PBItems, item) : item
    banned_item?(item_id)
  end

  def self.seen_form(species)
    seen = $Trainer && $Trainer.formlastseen && $Trainer.formlastseen[species]
    seen.is_a?(Array) && seen[1].is_a?(Integer) ? seen[1] : 0
  end

  def self.stand_in(species)
    form = seen_form(species)
    pokemon = PokeBattle_Pokemon.allocate
    pokemon.instance_variable_set(:@species, species)
    pokemon.instance_variable_set(:@form, form)
    pokemon.forceForm(form)
    pokemon.instance_variable_set(:@personalID, 0)
    pokemon
  end

  def self.dex_abilities(species)
    list = stand_in(species).getAbilityList
    regular = list.select { |ability, index| index < REGULAR_SLOTS && ability.to_i > 0 }.map { |ability, _| ability }
    hidden = list.select { |ability, index| index >= REGULAR_SLOTS && ability.to_i > 0 }.map { |ability, _| ability }
    [regular, hidden]
  end

  def self.dex_level_moves(species)
    stand_in(species).getMoveList.map do |level, move|
      _ISPRINTF("{1:02d} {2:s}", level, PBMoves.getName(move))
    end
  end

  def self.ability_names(abilities)
    abilities.map { |ability| PBAbilities.getName(ability) }.join(", ")
  end

  def self.dex_info(species, ret)
    regular, hidden = dex_abilities(species)
    ret[2][3] = _INTL("HABILIDADES: {1}", ability_names(regular))
    ret[2][4] = hidden.empty? ? nil : _INTL("HABILIDAD OCULTA: {1}", ability_names(hidden))
    ret[2][5] = nil
    ret
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_random_invalid_move?, :invalid_move?
      def invalid_move?(progressive, move, *args)
        return true unless ZRandom.official_move?(move)
        z_random_invalid_move?(progressive, move, *args)
      end
      private :invalid_move?, :z_random_invalid_move?
    end
    PokeBattle_Pokemon.class_eval do
      alias_method :z_random_generate_random_ability, :generate_random_ability
      def generate_random_ability(current_abs = [])
        loop do
          ability = z_random_generate_random_ability(current_abs)
          return ability if ZRandom.official_ability?(ability)
        end
      end
    end
    class << RandomizedChallenge
      alias_method :z_random_excluded_item?, :excluded_item?
      def excluded_item?(item, is_held_item = false)
        return true if z_random_excluded_item?(item, is_held_item)
        item_id = item.is_a?(String) || item.is_a?(Symbol) ? getID(PBItems, item) : item
        ZRandom.banned_item?(item_id)
      end

      alias_method :z_random_unrandomizable_item?, :unrandomizable_item?
      def unrandomizable_item?(item)
        return false if ZRandom.banned_original?(item)
        z_random_unrandomizable_item?(item)
      end
    end
    PokeBattle_Move_0B6.class_eval do
      alias_method :z_random_metronome_effect, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        return z_random_metronome_effect(attacker, opponent, hitnum, alltargets, showanimation) unless ZRandom.on?
        pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
        attacker.pbUseMoveSimple(ZRandom.metronome_move(@battle))
        0
      end
    end
    AdvancedPokedexScene.class_eval do
      alias_method :z_random_get_info, :getInfo
      def getInfo
        ret = z_random_get_info
        ZRandom.on? ? ZRandom.dex_info(@species, ret) : ret
      end

      alias_method :z_random_get_level_moves, :getLevelMoves
      def getLevelMoves
        ZRandom.on? ? ZRandom.dex_level_moves(@species) : z_random_get_level_moves
      end
    end
  end
end
