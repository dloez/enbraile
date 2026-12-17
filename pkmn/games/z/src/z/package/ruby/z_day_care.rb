module ZDayCare
  NO_EGG = 0
  PRICE = 100
  GIVEN_BACK = "{1} vuelve de la Guardería por ${2} y va al Rancho, a la caja \"{3}\"."

  def self.install
    install_hooks
    ZPackage.log("day care gives no eggs")
  end

  def self.on?
    ZPackage.applied?
  end

  def self.slots
    ($PokemonGlobal.daycare || []).select { |slot| slot.is_a?(Array) && slot[0] }
  end

  def self.pokemon
    slots.map { |slot| slot[0] }
  end

  def self.give_back_living
    living = slots.select { |slot| ZNuzlocke.living?(slot[0]) }
    living.each { |slot| give_back(slot) }
    living.size
  end

  def self.give_back(slot)
    pokemon, level = slot
    ZNuzlocke.make_room(pokemon) while $PokemonStorage.full?
    price = [(pokemon.level - level + 1) * PRICE, $Trainer.money].min
    $Trainer.money -= price
    slot[0] = nil
    slot[1] = 0
    box = $PokemonStorage.pbStoreCaught(pokemon)
    ZPackage.log("#{ZNuzlocke.species_name(pokemon)} back from the Day Care for #{price}, to box #{box}: no other living")
    Kernel.pbMessage(_INTL(GIVEN_BACK, pokemon.name, price, $PokemonStorage[box].name))
  end

  def self.install_hooks
    PokemonGlobalMetadata.class_eval do
      alias_method :z_day_care_egg, :daycareEgg
      def daycareEgg
        z_day_care_set_egg(ZDayCare::NO_EGG) if ZDayCare.on?
        z_day_care_egg
      end

      alias_method :z_day_care_set_egg, :daycareEgg=
      def daycareEgg=(value)
        z_day_care_set_egg(ZDayCare.on? ? ZDayCare::NO_EGG : value)
      end
    end
    Object.class_eval do
      alias_method :z_day_care_generate_egg, :pbDayCareGenerateEgg
      def pbDayCareGenerateEgg
        z_day_care_generate_egg unless ZDayCare.on?
      end
      private :pbDayCareGenerateEgg, :z_day_care_generate_egg
    end
  end
end
