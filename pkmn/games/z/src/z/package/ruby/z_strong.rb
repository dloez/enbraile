module ZStrong
  WITHDRAW = 0
  ORGANISE = 2
  LEAVE = "¿Salir de la Caja?"
  MORE_CHANGES = "¿Hacer más cambios?"
  SENT = "{1} fue enviado al Rancho, a la caja \"{2}\": tu equipo no puede llevar más de {3} Pokémon " \
         "con un total de estadísticas base de {4} a {5}."
  EXIT_REFUSED = "Tu equipo no puede llevar más de {1} Pokémon con un total de estadísticas base de {2} a {3}. " \
                 "Deja alguno en el Rancho antes de salir."
  WITHDRAW_REFUSED = "Tu equipo ya lleva {1} Pokémon con un total de estadísticas base de {2} a {3}: " \
                     "no puedes sacar otro."
  OVER = "Tu equipo lleva más de {1} Pokémon con un total de estadísticas base de {2} a {3}. " \
         "Deja alguno en el Rancho para continuar."

  @pending = []

  def self.pending
    @pending
  end

  def self.install
    from, max, limit = line
    raise ArgumentError, "strongFrom, catchMax and strongPerTeam must be numbers" unless
      [from, max, limit].all? { |value| value.is_a?(Integer) }
    install_hooks
    ZPackage.log("strong party ready: #{from} to #{max}, at most #{limit} in the party")
  end

  def self.line
    settings = ZPackage.settings
    [settings["strongFrom"], settings["catchMax"], settings["strongPerTeam"]]
  end

  def self.on?
    ZPackage.applied? && !ZNuzlocke.in_prison?
  end

  def self.total(pokemon)
    if (pokemon.isMega? rescue false)
      form = MultipleForms.call("getUnmegaForm", pokemon) || 0
      entry = ZOfficial.species[[pokemon.species, form]] || ZOfficial.species[[pokemon.species, 0]]
      return entry["getBaseStats"].inject(0) { |sum, stat| sum + stat } if entry
    end
    pokemon.baseStats.inject(0) { |sum, stat| sum + stat }
  end

  def self.strong?(pokemon)
    return false if pokemon.nil? || pokemon.isEgg?
    from, max, _limit = line
    total(pokemon).between?(from, max)
  end

  def self.limit
    line[2]
  end

  def self.count(except = nil)
    $Trainer.party.count { |member| !member.equal?(except) && strong?(member) }
  end

  def self.third?(pokemon)
    on? && strong?(pokemon) && count(pokemon) >= limit
  end

  def self.over?
    on? && count > limit
  end

  def self.text(message, *values)
    from, max, limit = line
    args = values.dup
    args.push(limit, from, max)
    _INTL(message, *args)
  end

  def self.species_name(pokemon)
    ZCaptures.species_name(pokemon.species)
  end

  def self.send_to_pc(pokemon, how)
    $Trainer.party.delete_if { |member| member.equal?(pokemon) }
    box = $PokemonStorage.pbStoreCaught(pokemon)
    ZPackage.log("#{species_name(pokemon)} sent to box #{box} as the party's strong one over the limit (#{how})")
    yield text(SENT, pokemon.name, $PokemonStorage[box].name)
  end

  def self.joined(pokemon)
    @pending.push(pokemon) if on?
  end

  def self.send_pending
    pending = @pending.dup
    @pending.clear
    return unless on? && $Trainer
    pending = pending.select { |pokemon| $Trainer.party.any? { |member| member.equal?(pokemon) } }
    kept = $Trainer.party.count { |member| strong?(member) && !pending.any? { |made| made.equal?(member) } }
    pending.each do |pokemon|
      next unless strong?(pokemon)
      if kept < limit
        kept += 1
      elsif $PokemonStorage.full?
        ZPackage.log("#{species_name(pokemon)} kept in the party over the strong limit: the PC is full")
      else
        send_to_pc(pokemon, "evolution or hatch") { |message| Kernel.pbMessage(message) }
      end
    end
  end

  def self.after_map
    return unless on? && $Trainer && ZNuzlocke.map_idle?
    send_pending
    return unless over?
    ZPackage.log("party over the strong limit with #{count}: storage opened")
    loop do
      Kernel.pbMessage(text(OVER))
      pbFadeOutIn(99999) do
        PokemonStorageScreen.new(PokemonStorageScene.new, $PokemonStorage).pbStartScreen(ORGANISE)
      end
      break unless over?
    end
    ZPackage.log("party back within the strong limit")
  end

  def self.leaving?(command, message)
    command == ORGANISE && over? && (message == _INTL(LEAVE) || message == _INTL(MORE_CHANGES))
  end

  def self.refused_exit(message)
    ZPackage.log("storage exit refused with #{count} strong in the party")
    message == _INTL(MORE_CHANGES)
  end

  def self.withdrawal_refused?(command, pokemon)
    refused = command == WITHDRAW && !pokemon.nil? && third?(pokemon)
    ZPackage.log("withdrawal of #{species_name(pokemon)} refused") if refused
    refused
  end

  def self.install_hooks
    PokeBattle_BattleCommon.module_eval do
      alias_method :z_strong_store_caught, :pbStorePokemon
      def pbStorePokemon(pokemon)
        return z_strong_store_caught(pokemon) unless ZStrong.third?(pokemon) && !$PokemonStorage.full?
        pokemon.heal
        ZStrong.send_to_pc(pokemon, "catch") { |message| pbDisplayPaused(message) }
        ZCaptures.caught(pokemon)
      end
    end
    Object.class_eval do
      alias_method :z_strong_store_gift, :pbStorePokemon
      def pbStorePokemon(pokemon)
        return z_strong_store_gift(pokemon) unless ZStrong.third?(pokemon) && !$PokemonStorage.full?
        pokemon.pbRecordFirstMoves
        ZStrong.send_to_pc(pokemon, "gift") { |message| Kernel.pbMessage(message) }
      end

      alias_method :z_strong_hatch, :pbHatch
      def pbHatch(pokemon)
        z_strong_hatch(pokemon)
        ZStrong.joined(pokemon)
      end

      alias_method :z_strong_evolution_check, :pbEvolutionCheck
      def pbEvolutionCheck(currentlevels)
        z_strong_evolution_check(currentlevels)
        ZStrong.send_pending
      end
      private :pbStorePokemon, :z_strong_store_gift, :pbHatch, :z_strong_hatch,
              :pbEvolutionCheck, :z_strong_evolution_check
    end
    PokemonEvolutionScene.class_eval do
      alias_method :z_strong_evolution, :pbEvolution
      def pbEvolution(cancancel = true)
        species = @pokemon.species
        z_strong_evolution(cancancel)
        ZStrong.joined(@pokemon) if @pokemon.species != species
      end
    end
    PokemonStorageScreen.class_eval do
      alias_method :z_strong_start_screen, :pbStartScreen
      def pbStartScreen(command)
        @z_strong_command = command
        z_strong_start_screen(command)
      ensure
        @z_strong_command = nil
      end

      alias_method :z_strong_confirm, :pbConfirm
      def pbConfirm(str)
        return z_strong_confirm(str) unless ZStrong.leaving?(@z_strong_command, str)
        pbDisplay(ZStrong.text(ZStrong::EXIT_REFUSED))
        ZStrong.refused_exit(str)
      end

      alias_method :z_strong_withdraw, :pbWithdraw
      def pbWithdraw(selected, heldpoke)
        pokemon = heldpoke || @storage[selected[0], selected[1]]
        if ZStrong.withdrawal_refused?(@z_strong_command, pokemon)
          pbDisplay(ZStrong.text(ZStrong::WITHDRAW_REFUSED))
          return false
        end
        z_strong_withdraw(selected, heldpoke)
      end
    end
    Events.onMapUpdate += proc { |_sender, _e| ZStrong.after_map }
  end
end
