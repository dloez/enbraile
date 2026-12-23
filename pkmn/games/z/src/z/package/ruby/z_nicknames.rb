module ZNicknames
  REQUIRED = "Cada Pokémon necesita un mote: no puede quedarse en blanco ni llamarse como su especie."
  HELP = "Apodo de {1}"
  HATCH_QUESTION = "¿Quieres ponerle un mote al recién nacido {1}?"
  YES = "Sí"
  NO = "No"

  @hatching = nil

  def self.install
    install_hooks
    ZPackage.log("nicknames forced")
  end

  def self.forced?(pokemon)
    ZPackage.applied? && pokemon.is_a?(PokeBattle_Pokemon) && !pokemon.isEgg?
  end

  def self.species_name(pokemon)
    PBSpecies.getName(pokemon.species)
  end

  def self.valid?(name, pokemon)
    codes = ZPackageJSON.trimmed(name)
    !codes.empty? && codes.pack("U*").downcase != species_name(pokemon).downcase
  end

  def self.help(pokemon)
    _INTL(HELP, species_name(pokemon))
  end

  def self.named(pokemon, name)
    ZPackage.log("nickname #{name} given to #{ZCaptures.species_name(pokemon.species)}")
    name
  end

  def self.name(pokemon)
    return unless forced?(pokemon)
    pokemon.name = pbEnterPokemonName(help(pokemon), 0, 10, "", pokemon)
  end

  def self.hatching(pokemon)
    @hatching = ZPackage.applied? && pokemon.is_a?(PokeBattle_Pokemon) ? pokemon : nil
    yield
  ensure
    @hatching = nil
  end

  def self.hatch_question?(message)
    !@hatching.nil? && message == _INTL(HATCH_QUESTION, @hatching.name)
  end

  def self.hatch_answer?(commands)
    return false unless @hatching && commands == [_INTL(YES), _INTL(NO)]
    @hatching = nil
    true
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_nicknames_enter_pokemon_name, :pbEnterPokemonName
      def pbEnterPokemonName(helptext, minlength, maxlength, initialText = "", pokemon = nil, nofadeout = false)
        if pokemon.is_a?(PokeBattle_Pokemon) && ZNuzlocke.dead?(pokemon)
          Kernel.pbMessage(ZNuzlocke.fallen(pokemon, "a rename"))
          return pokemon.name
        end
        loop do
          name = z_nicknames_enter_pokemon_name(helptext, minlength, maxlength, initialText, pokemon, nofadeout)
          return name unless ZNicknames.forced?(pokemon)
          return ZNicknames.named(pokemon, name) if ZNicknames.valid?(name, pokemon)
          Kernel.pbMessage(_INTL(ZNicknames::REQUIRED))
        end
      end

      alias_method :z_nicknames_nickname, :pbNickname
      def pbNickname(pokemon)
        return z_nicknames_nickname(pokemon) unless ZNicknames.forced?(pokemon)
        pokemon.name = pbEnterPokemonName(ZNicknames.help(pokemon), 0, 10, "", pokemon)
      end

      alias_method :z_nicknames_suggest_trainer_name, :pbSuggestTrainerName
      def pbSuggestTrainerName(gender)
        ZPackageJSON.utf8(z_nicknames_suggest_trainer_name(gender))
      end

      alias_method :z_nicknames_free_text, :pb_free_text_with_on_input
      def pb_free_text_with_on_input(*args)
        z_nicknames_free_text(*args)
      ensure
        Input.text_input = true
      end
      private :pbEnterPokemonName, :z_nicknames_enter_pokemon_name, :pbNickname, :z_nicknames_nickname,
              :pbSuggestTrainerName, :z_nicknames_suggest_trainer_name, :pb_free_text_with_on_input,
              :z_nicknames_free_text
    end
    PokeBattle_BattleCommon.module_eval do
      alias_method :z_nicknames_store_pokemon, :pbStorePokemon
      def pbStorePokemon(pokemon)
        if ZNicknames.forced?(pokemon) && !(pokemon.isShadow? rescue false)
          pokemon.name = @scene.pbNameEntry(ZNicknames.help(pokemon), pokemon)
          @z_nickname_given = true
        end
        z_nicknames_store_pokemon(pokemon)
      ensure
        @z_nickname_given = false
      end
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_nicknames_display_confirm, :pbDisplayConfirm
      def pbDisplayConfirm(msg)
        if @z_nickname_given
          @z_nickname_given = false
          return false
        end
        z_nicknames_display_confirm(msg)
      end
    end
    PokemonEggHatchScene.class_eval do
      alias_method :z_nicknames_main, :pbMain
      def pbMain
        ZNicknames.hatching(@pokemon) { z_nicknames_main }
      end
    end
    class << Kernel
      alias_method :z_nicknames_message_display, :pbMessageDisplay
      def pbMessageDisplay(*args, &block)
        return if ZNicknames.hatch_question?(args[1])
        z_nicknames_message_display(*args, &block)
      end

      alias_method :z_nicknames_show_commands, :pbShowCommands
      def pbShowCommands(msgwindow, commands = nil, cmdIfCancel = 0, defaultCmd = 0, &block)
        return 0 if ZNicknames.hatch_answer?(commands)
        z_nicknames_show_commands(msgwindow, commands, cmdIfCancel, defaultCmd, &block)
      end
    end
  end
end
