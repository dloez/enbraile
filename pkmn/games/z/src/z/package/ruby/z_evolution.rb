module ZEvolution
  EVIOLITES = { :EVIOLITE => 1, :SUPEREVIOLITE => 2 }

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
    official?(species, pokemon.form)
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

  def self.install_hooks
    Object.class_eval do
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
