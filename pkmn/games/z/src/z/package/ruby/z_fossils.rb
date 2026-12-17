module ZFossils
  REVIVERS = [[290, 63], [307, 8]]
  TEXT = 101
  SCRIPT = 355
  GIVES = /\ApbAddPokemon\(:(\w+),(\d+)\)\z/
  WORDS = [
    [/brotará un Pokémon/, "Esto es un líquido especial. Si sumerges un fósil en él, ¡brotará un Pokémon, y nadie sabe cuál!"],
    [/bautizado como/, "¿Me lo das a cambio de uno de mis Pokémon? Ni yo sé cuál te tocará."]
  ]

  def self.install
    install_hooks
    ZPackage.log("fossils ready: #{REVIVERS.size} revivers, each revival drawn by its number in the game")
  end

  def self.revived
    $PokemonGlobal.z_fossils || 0
  end

  def self.pick
    ZDraw.pick([ZDraw::FOSSIL, revived], ZDraw.badges, true)
  end

  def self.revive(species, level)
    drawn = pick
    given = ZDraw.forcing(drawn) { send(:pbAddPokemon, species, level) }
    return given unless given
    $PokemonGlobal.z_fossils = revived + 1
    ZPackage.log("revival #{revived}: #{ZCaptures.species_name(drawn[0])} form #{drawn[1]}")
    ZAutosave.event(ZAutosave::REVIVAL)
    given
  end

  def self.said(text)
    words = WORDS.find { |pattern, _| text =~ pattern }
    words && words[1]
  end

  def self.command(entry)
    first = entry.parameters[0].to_s
    if entry.code == SCRIPT && first =~ GIVES
      RPG::EventCommand.new(SCRIPT, entry.indent, ["ZFossils.revive(:#{$1},#{$2})"])
    elsif entry.code == TEXT && said(first)
      RPG::EventCommand.new(TEXT, entry.indent, [said(first)])
    else
      entry
    end
  end

  def self.event_list(list, event_id, map_id)
    return list unless ZDraw.on? && list.is_a?(Array)
    return list unless REVIVERS.include?([map_id || ($game_map && $game_map.map_id), event_id])
    list.map { |entry| command(entry) }
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_fossils)
    Interpreter.class_eval do
      alias_method :z_fossils_setup, :setup
      def setup(list, event_id, map_id = nil)
        z_fossils_setup(ZFossils.event_list(list, event_id, map_id), event_id, map_id)
      end
    end
  end
end
