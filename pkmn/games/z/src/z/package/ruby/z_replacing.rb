module ZReplacing
  QUESTION = "¿Quieres añadir a {1} a tu equipo?"
  EMPTY_INCUBATOR = "No hay ningún huevo en esta incubadora\\n¿Quieres añadir uno?"
  CHOOSE = "Elige un Pokémon."
  NOT_AN_EGG = "El pokémon elegido no es un huevo"
  CANCELLED = :z_replacing_cancelled
  NOBODY = -1

  @storing = nil
  @declined = nil
  @incubator = nil

  def self.install
    install_hooks
    ZPackage.log("replacing ready")
  end

  def self.store(pokemon)
    return yield if !ZPackage.applied? || @storing
    begin
      @storing = pokemon
      finished = false
      catch(CANCELLED) do
        yield
        finished = true
      end
      return if finished
      ZPackage.log("#{ZCaptures.species_name(pokemon.species)} to the PC: nobody chosen to replace")
      @declined = pokemon
      yield
    ensure
      @storing = nil
      @declined = nil
    end
  end

  def self.chosen(index)
    throw(CANCELLED) if @storing && @declined.nil? && index == NOBODY
  end

  def self.declined?(message)
    return false unless @declined && message == _INTL(QUESTION, @declined.name)
    true
  end

  def self.incubating(incubator)
    @incubator = incubator
    yield
  ensure
    @incubator = nil
  end

  def self.empty_incubator?(message)
    !@incubator.nil? && ZPackage.applied? && message == EMPTY_INCUBATOR
  end

  def self.add_egg
    chosen = NOBODY
    pbFadeOutIn(99999) do
      screen = PokemonScreen.new(PokemonScreen_Scene.new, $Trainer.party)
      screen.pbStartScene(_INTL(CHOOSE), false)
      chosen = screen.pbChoosePokemon
      screen.pbEndScene
    end
    return if chosen == NOBODY
    pokemon = $Trainer.party[chosen]
    return Kernel.pbMessage(NOT_AN_EGG) unless pokemon && pokemon.isEgg?
    $PokemonGlobal.eggs[@incubator.instance_variable_get(:@index)] = pokemon
    $Trainer.party.delete_at(chosen)
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_replacing_store_pokemon, :pbStorePokemon
      def pbStorePokemon(pokemon)
        ZReplacing.store(pokemon) { z_replacing_store_pokemon(pokemon) }
      end

      alias_method :z_replacing_choose_pokemon, :pbChoosePokemon
      def pbChoosePokemon(variableNumber, nameVarNumber, ableProc = nil, allowIneligible = false)
        result = z_replacing_choose_pokemon(variableNumber, nameVarNumber, ableProc, allowIneligible)
        ZReplacing.chosen(pbGet(variableNumber))
        result
      end
      private :pbStorePokemon, :z_replacing_store_pokemon, :pbChoosePokemon, :z_replacing_choose_pokemon
    end
    Incubadora.class_eval do
      alias_method :z_replacing_update, :update
      def update
        ZReplacing.incubating(self) { z_replacing_update }
      end
    end
    class << Kernel
      alias_method :z_replacing_confirm, :pbConfirmMessage
      def pbConfirmMessage(message, &block)
        return false if ZReplacing.declined?(message)
        return z_replacing_confirm(message, &block) unless ZReplacing.empty_incubator?(message)
        ZReplacing.add_egg if z_replacing_confirm(message, &block)
        false
      end
    end
  end
end
