module ZGrey
  COLOUR = Tone.new(0, 0, 0, 0)
  GREY = Tone.new(0, 0, 0, 255)

  def self.install
    install_hooks
    ZPackage.log("fallen Pokémon drawn grey")
  end

  def self.paint(sprite, pokemon)
    return if sprite.disposed?
    wanted = pokemon && ZNuzlocke.dead?(pokemon) ? GREY : COLOUR
    sprite.tone = wanted unless sprite.tone.gray == wanted.gray
  end

  def self.install_hooks
    PokemonIconSprite.class_eval do
      alias_method :z_grey_set_pokemon, :pokemon=
      def pokemon=(value)
        z_grey_set_pokemon(value)
        ZGrey.paint(self, value)
      end

      alias_method :z_grey_update, :update
      def update
        z_grey_update
        ZGrey.paint(self, @pokemon)
      end
    end
    PokemonBoxIcon.class_eval do
      alias_method :z_grey_initialize, :initialize
      def initialize(pokemon, viewport = nil)
        z_grey_initialize(pokemon, viewport)
        ZGrey.paint(self, pokemon)
      end

      alias_method :z_grey_update, :update
      def update
        z_grey_update
        ZGrey.paint(self, @pokemon)
      end
    end
    PokemonSprite.class_eval do
      alias_method :z_grey_set_bitmap, :setPokemonBitmap
      def setPokemonBitmap(pokemon, back = false)
        z_grey_set_bitmap(pokemon, back)
        ZGrey.paint(self, pokemon)
      end
    end
  end
end
