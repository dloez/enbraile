module ZDayCare
  NO_EGG = 0

  def self.install
    install_hooks
    ZPackage.log("day care gives no eggs")
  end

  def self.on?
    ZPackage.applied?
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
