module ZEggs
  DEX_OPTION = "Pokedex"
  PLAIN_SPECIES = 1

  def self.install
    install_hooks
    ZPackage.log("eggs keep their species to themselves")
  end

  def self.on?
    ZPackage.applied?
  end

  def self.egg?(pokemon)
    on? && pokemon.is_a?(PokeBattle_Pokemon) && pokemon.isEgg?
  end

  def self.without_dex(commands)
    hidden = commands.index(_INTL(DEX_OPTION))
    return yield(commands) if hidden.nil?
    shown = commands.dup
    shown.delete_at(hidden)
    chosen = yield(shown)
    chosen >= hidden ? chosen + 1 : chosen
  end

  def self.pictured(species, egg)
    on? && egg ? PLAIN_SPECIES : species
  end

  def self.install_hooks
    PokemonScreen_Scene.class_eval do
      alias_method :z_eggs_show_commands, :pbShowCommands
      def pbShowCommands(helptext, commands, index = 0)
        return z_eggs_show_commands(helptext, commands, index) unless ZEggs.egg?(@party && @party[@activecmd])
        ZEggs.without_dex(commands) { |shown| z_eggs_show_commands(helptext, shown, index) }
      end
    end
    Object.class_eval do
      alias_method :z_eggs_load_pokemon_bitmap, :pbLoadPokemonBitmapSpecies
      def pbLoadPokemonBitmapSpecies(pokemon, species, back = false)
        z_eggs_load_pokemon_bitmap(pokemon, ZEggs.pictured(species, pokemon.isEgg?), back)
      end

      alias_method :z_eggs_load_species_bitmap, :pbLoadSpeciesBitmap
      def pbLoadSpeciesBitmap(species, female = false, form = 0, shiny = false, shadow = false, back = false, egg = false)
        z_eggs_load_species_bitmap(ZEggs.pictured(species, egg), female, form, shiny, shadow, back, egg)
      end

      alias_method :z_eggs_icon_files, :pbCheckPokemonIconFiles
      def pbCheckPokemonIconFiles(params, egg = false)
        shown = params.dup
        shown[0] = ZEggs.pictured(params[0], egg)
        z_eggs_icon_files(shown, egg)
      end
      private :pbLoadPokemonBitmapSpecies, :z_eggs_load_pokemon_bitmap, :pbLoadSpeciesBitmap, :z_eggs_load_species_bitmap,
              :pbCheckPokemonIconFiles, :z_eggs_icon_files
    end
  end
end
