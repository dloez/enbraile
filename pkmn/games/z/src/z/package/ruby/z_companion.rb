module ZCompanion
  NAME = "Sully"
  WALK = "z_sully"
  STAND = "z_sully_stand"
  FOLDER = "Graphics/Characters/"
  FOLLOWER = "Dependent"
  HIDDEN = "nil"
  STILL_FRAMES = 2
  VERTICAL = [2, 8]
  OPTION = "Acompañante"
  POKEMON = "Pokémon"
  TEXT = "Quién te sigue por el mapa: Sully o el primer Pokémon de tu equipo."

  def self.install
    @here = [WALK, STAND].all? { |name| File.exist?("#{FOLDER}#{name}.png") }
    install_hooks if @here
    ZPackage.log(@here ? "companion ready" : "companion off, no sheets")
  end

  def self.here?
    @here == true
  end

  def self.on?
    here? && ZPackage.applied? && !$PokemonGlobal.z_companion_off
  end

  def self.shown?
    on? && !$game_switches[NO_UPDATE_SWITCH]
  end

  def self.option
    ZOptions::Choice.new(OPTION, [NAME, POKEMON], TEXT, proc { on? ? 0 : 1 }, proc { |value| choose(value == 0) })
  end

  def self.choose(sully)
    return if sully == on?
    $PokemonGlobal.z_companion_off = !sully
    $PokemonTemp.dependentEvents.refresh_sprite(false) unless $Trainer.party.empty?
  end

  def self.dress(followers)
    return unless shown?
    $PokemonGlobal.dependentEvents.each_with_index do |data, i|
      event = followers.realEvents[i]
      walk(event) if event && data && data[8] == FOLLOWER && data[6] != HIDDEN
    end
  rescue Exception => error
    @here = false
    ZPackage.log_exception("companion", error)
  end

  def self.walk(event)
    @still = event.moving? || $game_player.moving? ? 0 : (@still || 0) + 1
    standing = @still >= STILL_FRAMES
    name = standing ? STAND : WALK
    event.character_name = name unless event.character_name == name
    tile = [event.x, event.y]
    unless tile == @tile
      @tile = tile
      @foot = @foot == 2 ? 0 : 2
    end
    event.z_companion_step(@foot) if !standing && VERTICAL.include?(event.direction)
  end

  def self.install_hooks
    PokemonGlobalMetadata.class_eval { attr_accessor :z_companion_off }

    Game_Character.class_eval do
      def z_companion_step(foot)
        left = (@x * 128 - @real_x).abs + (@y * 128 - @real_y).abs
        @pattern = foot + (left > 64 ? 0 : 1)
      end
    end

    DependentEvents.class_eval do
      alias_method :z_companion_update, :updateDependentEvents
      def updateDependentEvents
        z_companion_update
        ZCompanion.dress(self)
      end
    end
  end
end
