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
  AMULETS = ["AMULETOBICHO", "AMULETOSINIESTRO", "AMULETODRAGON", "AMULETOELECTRICO", "AMULETOHADA", "AMULETOLUCHA",
             "AMULETOFUEGO", "AMULETOVOLADOR", "AMULETOFANTASMA", "AMULETOPLANTA", "AMULETOTIERRA", "AMULETOHIELO",
             "AMULETONORMAL", "AMULETOVENENO", "AMULETOPSIQUICO", "AMULETOROCA", "AMULETOACERO", "AMULETOAGUA"]
  FLEE_ITEMS = ["FLUFFYTAIL"]
  REGULAR_SLOTS = 2
  ONE_HIT_KO_MOVES = ["FISSURE", "SHEERCOLD", "GUILLOTINE", "HORNDRILL"]
  TRAINERS_LOSE = ["CARGAGRESION"]
  ONE_HIT_KO_FORM = ["ROTOM", 6]

  @abilities = {}
  @ability_pool = []
  @own_species = {}
  @mega_forms = {}
  @banned_items = {}
  @amulets = {}
  @metronome = []
  @one_hit_ko = {}
  @trainers_lose = {}
  @loading_trainer = false

  def self.abilities
    @abilities
  end

  def self.ability_pool
    @ability_pool
  end

  def self.banned_items
    @banned_items
  end

  def self.metronome
    @metronome
  end

  def self.install
    left_out = {}
    ZOfficialData::SPECIES_BOUND_ABILITIES.each { |name| left_out[name] = true }
    ZOfficialData::OWN_SPECIES_ABILITIES.each { |name| left_out[name] = true }
    ZOfficialData::ABILITIES.each do |name|
      next if left_out[name]
      ability = ZOfficial.constant(PBAbilities, name)
      @abilities[ability] = true
      @ability_pool.push(ability)
    end
    ZOfficialData::OWN_SPECIES_HOLDERS.each do |name, form|
      @own_species[[ZOfficial.constant(PBSpecies, name), form]] = true
    end
    ZOfficialData::MEGA_STONES.each do |_stone, name, form|
      @mega_forms[[ZOfficial.constant(PBSpecies, name), form]] = true
    end
    KEPT_OUT.each do |names|
      names.each { |name| @banned_items[ZOfficial.constant(PBItems, name)] = true }
    end
    AMULETS.each { |name| @amulets[ZOfficial.constant(PBItems, name)] = true }
    @banned_items.update(@amulets)
    FLEE_ITEMS.each { |name| @banned_items[ZOfficial.constant(PBItems, name)] = true }
    ONE_HIT_KO_MOVES.each { |name| @one_hit_ko[ZOfficial.constant(PBMoves, name)] = true }
    @trainers_lose.update(@one_hit_ko)
    TRAINERS_LOSE.each { |name| @trainers_lose[ZOfficial.constant(PBMoves, name)] = true }
    @one_hit_ko_form = [ZOfficial.constant(PBSpecies, ONE_HIT_KO_FORM[0]), ONE_HIT_KO_FORM[1]]
    ZOfficialData::METRONOME_MOVES.each do |name|
      move = ZOfficial.constant(PBMoves, name)
      @metronome.push(move) if ZOfficial.moves.key?(move)
    end
    install_hooks
    ZPackage.log("random pools held to the rules: #{@ability_pool.size} abilities, " \
                 "#{ZOfficial.moves.size} moves less #{@one_hit_ko.size} one-hit KO moves, #{@banned_items.size} items kept out, " \
                 "#{@metronome.size} moves for Metronome")
  end

  def self.on?
    ZPackage.applied?
  end

  def self.drawable_ability?(ability)
    @abilities[ability] == true
  end

  def self.own_species?(species, form)
    @own_species[[species, form]] == true
  end

  def self.mega_form?(species, form)
    @mega_forms[[species, form]] == true
  end

  def self.draw_ability(taken)
    pool = @ability_pool.reject { |ability| taken.include?(ability) }
    pool[rand(pool.size)]
  end

  def self.ability_list(stored, own, species, form)
    return own.map { |ability, slot| [ability, slot] } if own_species?(species, form)
    return redraw(stored) if stored
    taken = []
    (0...own.length).map do |slot|
      ability = draw_ability(taken)
      taken.push(ability)
      own[slot][0] = ability
      [ability, slot]
    end
  end

  def self.redraw(list)
    list.each do |entry|
      next if drawable_ability?(entry[0])
      entry[0] = draw_ability(list.map { |ability, _| ability })
    end
    list
  end

  def self.drawable_move?(move)
    id = move.is_a?(PBMove) ? move.id : move
    !on? || (ZOfficial.moves.key?(id) && !@one_hit_ko[id])
  end

  def self.one_hit_ko_form?(pokemon, form)
    on? && [pokemon.species, form] == @one_hit_ko_form
  end

  def self.stand_in_move(pokemon)
    learnt = pokemon.getMoveList.select { |level, _| level <= pokemon.level }.map { |_, id| id }
    PBMove.new(learnt.reverse.find { |id| drawable_move?(id) && !pokemon.hasMove?(id) } || 0)
  end

  def self.replace_taken(pokemon)
    return unless pokemon.moves.any? { |move| move && @trainers_lose[move.id] }
    pokemon.moves = pokemon.moves.dup
    pokemon.moves.each_with_index do |move, index|
      pokemon.moves[index] = stand_in_move(pokemon) if move && @trainers_lose[move.id]
    end
    held, empty = pokemon.moves.partition { |move| move && move.id > 0 }
    pokemon.moves = held.concat(empty)
  end

  def self.loading_trainer
    was = @loading_trainer
    @loading_trainer = true
    begin
      yield
    ensure
      @loading_trainer = was
    end
  end

  def self.loading_trainer?
    on? && @loading_trainer
  end

  def self.trainer_loaded(trainer)
    return unless on? && trainer.is_a?(Array) && trainer[2].is_a?(Array)
    trainer[2].each { |pokemon| replace_taken(pokemon) }
  end

  def self.metronome_move(battle)
    @metronome[battle.pbRandom(@metronome.size)]
  end

  def self.banned_item?(item)
    on? && @banned_items[item] == true
  end

  def self.amulet?(item)
    @amulets[item.is_a?(Integer) ? item : getID(PBItems, item)] == true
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

  def self.dex_evolutions(species, evolutions)
    form = seen_form(species)
    evolutions.select { |evolution| ZEvolution.official?(evolution[2], form) }
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_random_invalid_move?, :invalid_move?
      def invalid_move?(progressive, move, *args)
        return true unless ZRandom.drawable_move?(move)
        z_random_invalid_move?(progressive, move, *args)
      end

      alias_method :z_random_load_trainer, :pbLoadTrainer
      def pbLoadTrainer(trainerid, trainername, partyid = 0)
        trainer = ZRandom.loading_trainer { z_random_load_trainer(trainerid, trainername, partyid) }
        ZRandom.trainer_loaded(trainer)
        trainer
      end
      private :invalid_move?, :z_random_invalid_move?, :pbLoadTrainer, :z_random_load_trainer
    end
    PokeBattle_Pokemon.class_eval do
      alias_method :z_random_set_form, :form=
      def form=(value)
        if ZRandom.one_hit_ko_form?(self, value)
          MultipleForms.call("onSetForm", self, 0)
        elsif !ZRandom.loading_trainer?
          return z_random_set_form(value)
        end
        self.formNoCall = value
        pbSeenForm(self)
      end

      alias_method :z_random_generate_random_ability, :generate_random_ability
      def generate_random_ability(current_abs = [])
        return z_random_generate_random_ability(current_abs) unless ZRandom.on?
        ZRandom.draw_ability(current_abs)
      end

      alias_method :z_random_ability_full_random, :ability_full_random
      def ability_full_random(ret)
        return z_random_ability_full_random(ret) unless ZRandom.on?
        $PokemonGlobal.random_abs_pokemon ||= {}
        forms = ($PokemonGlobal.random_abs_pokemon[@species] ||= {})
        by_form = ZRandom.mega_form?(@species, form) ||
                  (MultipleForms.hasFunction?(self, "getAbilityList") &&
                   RandomizedChallenge::DIFFERENT_FORMS_HAVE_DIFFERENT_ABILITIES)
        index = by_form ? form : 0
        forms[index] = ZRandom.ability_list(forms[index], ret, @species, form)
      end
    end
    class << MultipleForms
      alias_method :z_random_call, :call
      def call(func, pokemon, *args)
        return nil if func == "ability" && ZRandom.on?
        z_random_call(func, pokemon, *args)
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

      def pbGetEvolvedFormData(species)
        evolutions = super
        ZRandom.on? ? ZRandom.dex_evolutions(species, evolutions) : evolutions
      end

      alias_method :z_random_get_level_moves, :getLevelMoves
      def getLevelMoves
        ZRandom.on? ? [] : z_random_get_level_moves
      end

      alias_method :z_random_get_egg_moves, :getEggMoves
      def getEggMoves
        ZRandom.on? ? [] : z_random_get_egg_moves
      end
    end
  end
end
