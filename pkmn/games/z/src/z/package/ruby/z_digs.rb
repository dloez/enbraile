module ZDigs
  LIMIT = 2
  ASKS = ["Esta es la última excavación de tu partida. Cuenta aunque la dejes a medias. ¿Empezar a cavar?",
          "Te quedan {1} excavaciones en toda la partida, y cada una cuenta aunque la dejes a medias. ¿Empezar a cavar?"]
  NONE = "Pero ya no queda nada que excavar: has hecho las {1} excavaciones de tu partida."
  UNSAVED = "No se ha podido guardar la partida, así que la excavación no empieza ni cuenta. Inténtalo de nuevo."

  def self.install
    install_hooks
    ZPackage.log("digs ready: #{LIMIT} in the whole game")
  end

  def self.made
    $PokemonGlobal.z_digs || 0
  end

  def self.left
    [LIMIT - made, 0].max
  end

  def self.agreed?
    Kernel.pbConfirmMessage(_INTL(left == 1 ? ASKS[0] : ASKS[1], left))
  end

  def self.counted
    $PokemonGlobal.z_digs = made + 1
    ZAutosave.event(ZAutosave::DIG)
    return true if ZAutosave.save(true)
    $PokemonGlobal.z_digs = made - 1
    false
  end

  def self.dig
    return yield unless ZPackage.applied?
    return Kernel.pbMessage(_INTL(NONE, LIMIT)) if left == 0
    return unless agreed?
    return Kernel.pbMessage(_INTL(UNSAVED)) unless counted
    ZPackage.log("dig #{made} of #{LIMIT} started")
    yield
    ZAutosave.event(ZAutosave::DIG)
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_digs)
    Object.class_eval do
      alias_method :z_digs_mining_game, :pbMiningGame
      def pbMiningGame
        ZDigs.dig { z_digs_mining_game }
      end
      private :pbMiningGame, :z_digs_mining_game
    end
  end
end
