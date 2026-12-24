module ZEvolution
  EVIOLITES = { :EVIOLITE => 1, :SUPEREVIOLITE => 2 }
  WONDER_GUARD = :WONDERGUARD
  MOVE_LEVELS = {
    :LICKITUNG => 33,
    :TANGELA => 38,
    :YANMA => 33,
    :PILOSWINE => 40,
    :AIPOM => 32,
    :BONSLY => 15,
    :MIMEJR => 15,
    :STEENEE => 29,
    :POIPOLE => 50
  }

  def self.install
    install_hooks
    ZPackage.log("evolutions held to the official data")
  end

  def self.official?(species, form)
    return true if ZOfficial.species[[species, form]]
    return false unless ZOfficial.species[[species, 0]]
    ZOfficial::FORM_FIELDS.all? { |func| !MultipleForms.hasFunction?(species, func) }
  end

  def self.allowed?(pokemon, species)
    return true unless ZPackage.applied?
    !ZNuzlocke.dead?(pokemon) && official?(species, pokemon.form)
  end

  def self.move_level(species)
    @move_levels ||= MOVE_LEVELS.inject({}) do |levels, (name, level)|
      levels[getConst(PBSpecies, name)] = level
      levels
    end
    @move_levels[species]
  end

  def self.by_level(species, evolutions)
    level = ZPackage.applied? && move_level(species)
    return evolutions unless level
    evolutions.map do |method, parameter, target|
      method == PBEvolution::HasMove ? [PBEvolution::Level, level, target] : [method, parameter, target]
    end
  end

  def self.evolves?(species, form, stages)
    return true if stages == 0
    pbGetEvolvedFormData(species).any? do |evolution|
      official?(evolution[2], form) && evolves?(evolution[2], form, stages - 1)
    end
  end

  def self.eviolite?(battler, item)
    stages = EVIOLITES[item]
    return true if stages.nil? || !ZPackage.applied?
    evolves?(battler.species, battler.form, stages)
  end

  def self.unused_personal_id
    taken = {}
    ZSync.all_pokemon.each { |pokemon| taken[pokemon.personalID] = true }
    loop do
      id = rand(256) | (rand(256) << 8) | (rand(256) << 16) | (rand(256) << 24)
      return id unless taken[id]
    end
  end

  def self.made_own(pokemon)
    from = pokemon.personalID
    pokemon.natureflag = pokemon.nature
    pokemon.genderflag = pokemon.gender
    pokemon.abilityflag = pokemon.abilityIndex
    pokemon.shinyflag = pokemon.isShiny? ? true : false
    pokemon.personalID = unused_personal_id
    pokemon.moves = pokemon.moves.map { |move| move ? move.clone : move }
    pokemon.firstmoves = (pokemon.firstmoves || []).map { |move| move }
    own_ability(pokemon)
    own_shiny(pokemon)
    ZPackage.log("#{ZSync.species_name(pokemon)} made from #{from} as its own Pokémon #{pokemon.personalID}")
    ZNicknames.name(pokemon)
    ZSync.captured(pokemon)
    ZAutosave.event(ZAutosave::CAPTURE)
    ZShinies.got(pokemon)
  end

  def self.own_ability(pokemon)
    pokemon.z_ability = nil
    slot = pokemon.getAbilityList.find { |entry| entry[0] == getConst(PBAbilities, WONDER_GUARD) }
    return unless slot
    pokemon.abilityflag = slot[1]
    ZPackage.log("#{ZSync.species_name(pokemon)} given #{WONDER_GUARD} in slot #{slot[1]}")
  end

  def self.own_shiny(pokemon)
    pokemon.z_shiny_counted = nil
    return unless pokemon.isShiny? && ZShinies.on? && ZShinies.capped?
    pokemon.shinyflag = false
    ZPackage.log("#{ZSync.species_name(pokemon)} made plain: #{ZShinies.count} shinies held, the cap")
  end

  def self.created(before)
    return unless ZPackage.applied?
    $Trainer.party.each do |pokemon|
      next if pokemon.nil? || before.any? { |held| held.equal?(pokemon) }
      made_own(pokemon)
    end
  end

  def self.evolved(pokemon, from)
    return unless ZPackage.applied?
    ZSync.evolved(pokemon, from)
    ZAutosave.event(ZAutosave::EVOLUTION)
  end

  def self.install_hooks
    PokemonEvolutionScene.class_eval do
      alias_method :z_evolution_evolution, :pbEvolution
      def pbEvolution(cancancel = true)
        from = ZSync.species_name(@pokemon)
        species = @pokemon.species
        z_evolution_evolution(cancancel)
        ZEvolution.evolved(@pokemon, from) if @pokemon.species != species
      end

      alias_method :z_evolution_create_evolved, :createEvolved
      def createEvolved
        before = $Trainer.party.compact
        z_evolution_create_evolved
        ZEvolution.created(before)
      end
    end
    Object.class_eval do
      alias_method :z_evolution_get_evolved_form_data, :pbGetEvolvedFormData
      def pbGetEvolvedFormData(species)
        ZEvolution.by_level(species, z_evolution_get_evolved_form_data(species))
      end
      private :pbGetEvolvedFormData, :z_evolution_get_evolved_form_data

      alias_method :z_evolution_check_evolution_ex, :pbCheckEvolutionEx
      def pbCheckEvolutionEx(pokemon, &block)
        z_evolution_check_evolution_ex(pokemon) do |mon, method, parameter, species|
          ZEvolution.allowed?(mon, species) ? block.call(mon, method, parameter, species) : -1
        end
      end
      private :pbCheckEvolutionEx, :z_evolution_check_evolution_ex
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_evolution_has_working_item, :hasWorkingItem
      def hasWorkingItem(item, ignorefainted = false)
        z_evolution_has_working_item(item, ignorefainted) && ZEvolution.eviolite?(self, item)
      end
    end
  end
end
