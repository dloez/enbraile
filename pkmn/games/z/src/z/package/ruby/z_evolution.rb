module ZEvolution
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
  end
end
