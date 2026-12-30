module ZFossils
  REVIVERS = [[290, 63], [307, 8]]
  TEXT = 101
  SCRIPT = 355
  GIVES = /\ApbAddPokemon\(:(\w+),(\d+)\)\z/
  TAKES = /\A\$PokemonBag\.pbDeleteItem\(:\w+(,\d+)?\)\z/
  CONDITION = 111
  SCRIPT_CONDITION = 12
  BRANCH_END = 412
  STOP = 0
  WORDS = [
    [/brotará un Pokémon/, "Esto es un líquido especial. Si sumerges un fósil en él, ¡brotará un Pokémon, y nadie sabe cuál!"],
    [/bautizado como/, "¿Me lo das a cambio de uno de mis Pokémon? Ni yo sé cuál te tocará."]
  ]

  @reviving = false

  def self.install
    install_hooks
    ZPackage.log("fossils ready: #{REVIVERS.size} revivers, each revival drawn by its number in the game")
  end

  def self.revived
    $PokemonGlobal.z_fossils || 0
  end

  def self.pick
    ZDraw.fresh([ZDraw::FOSSIL, revived])
  end

  def self.reviving?
    @reviving
  end

  def self.reviving
    @reviving = true
    yield
  ensure
    @reviving = false
  end

  def self.revive(species, level)
    drawn = pick
    given = reviving { ZDraw.forcing(drawn) { send(:pbAddPokemon, species, level) } }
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

  def self.script?(entry, pattern)
    entry.code == SCRIPT && entry.parameters[0].to_s =~ pattern
  end

  def self.said_instead(entry)
    first = entry.parameters[0].to_s
    entry.code == TEXT && said(first) ? RPG::EventCommand.new(TEXT, entry.indent, [said(first)]) : entry
  end

  def self.taken_after(list)
    out = list.dup
    (0...out.size - 1).each do |at|
      out[at], out[at + 1] = out[at + 1], out[at] if script?(out[at], TAKES) && script?(out[at + 1], GIVES)
    end
    out
  end

  def self.revivals(list)
    out = []
    index = 0
    while index < list.size
      entry = list[index]
      index += 1
      unless script?(entry, GIVES)
        out.push(said_instead(entry))
        next
      end
      indent = entry.indent
      species, level = entry.parameters[0].to_s.match(GIVES).captures
      out.push(RPG::EventCommand.new(CONDITION, indent, [SCRIPT_CONDITION, "ZFossils.revive(:#{species},#{level})"]))
      while index < list.size && list[index].indent >= indent && !(list[index].indent == indent && list[index].code == STOP)
        inner = said_instead(list[index])
        out.push(RPG::EventCommand.new(inner.code, inner.indent + 1, inner.parameters))
        index += 1
      end
      out.push(RPG::EventCommand.new(STOP, indent + 1, []))
      out.push(RPG::EventCommand.new(BRANCH_END, indent, []))
    end
    out
  end

  def self.event_list(list, event_id, map_id)
    return list unless ZDraw.on? && list.is_a?(Array)
    return list unless REVIVERS.include?([map_id || ($game_map && $game_map.map_id), event_id])
    revivals(taken_after(list))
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
