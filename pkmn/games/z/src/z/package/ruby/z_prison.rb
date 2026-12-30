module ZPrison
  MAPS = [225, 226, 227, 249, 250, 252, 253]
  LEVEL = 5
  PLAIN = 0
  CHOICES = [
    { "species" => ["ARON", "AGGRON"], "name" => "Aron", "stone" => "AGGRONITA", "graphics" => ["304", "306"] },
    { "species" => ["NUMEL", "CAMERUPT"], "name" => "Numel", "stone" => "CAMERUPTITA", "graphics" => ["322", "323"] },
    { "species" => ["BUNEARY", "LOPUNNY"], "name" => "Buneary", "stone" => "LOPUNNYTE", "graphics" => ["427", "428"] }
  ]
  MEGA_GRAPHIC = "_1"
  SHOW_TEXT = 101
  MOVE_ROUTE = 209
  SCRIPTS = [355, 655]
  ROUTE_GRAPHIC = 41
  EVOLVED = "Tu Pokémon ha evolucionado a su fase fi-final, ¡sin librar ni un solo combate!"
  GROWN = "Tu Pokémon ha desarrollado to-todo su potencial, ¡sin librar ni un solo combate!"
  STONE_GIVEN = "¡{1} lleva ahora la megapiedra {2}!"

  @building = false
  @giving = false

  def self.install
    install_hooks
    ZPackage.log("prison ready: #{candidates([]).size} species that can Mega Evolve")
  end

  def self.on?
    ZDraw.on?
  end

  def self.candidates(without)
    cap = ZDraw.catch_max
    plain = {}
    ZDraw.draws.each { |species, form, total, last| plain[species] = true if form == PLAIN && total <= cap && last <= cap }
    found = {}
    ZStones.stones.each do |stone, species, form|
      (found[species] ||= []).push([stone, form]) if plain[species] && !without.include?(stone)
    end
    found
  end

  def self.draw(with_seed = ZDraw.seed, without = $PokemonGlobal.z_stones_obtained || [])
    found = candidates(without)
    found = candidates([]) if found.size < CHOICES.size
    return nil if found.size < CHOICES.size
    left = found.keys.sort
    (0...CHOICES.size).map do |index|
      species = left.delete_at(ZDraw.number([ZDraw::PRISON, index], left.size, with_seed))
      stones = found[species].sort
      [species] + stones[ZDraw.number([ZDraw::PRISON, index, 1], stones.size, with_seed)]
    end
  end

  def self.picks
    return $PokemonGlobal.z_prison_picks if $PokemonGlobal.z_prison_picks
    drawn = draw
    if drawn
      $PokemonGlobal.z_prison_picks = drawn
      ZPackage.log("prison drawn: #{drawn.map { |species, stone, _form| "#{name(PBSpecies, species)} with #{name(PBItems, stone)}" }.join(', ')}")
    else
      ZPackage.log("prison left as Z has it: fewer than #{CHOICES.size} species that can Mega Evolve")
    end
    drawn
  end

  def self.name(mod, id)
    getConstantName(mod, id)
  end

  def self.graphic(file, drawn)
    CHOICES.each_with_index do |choice, index|
      species, _stone, form = drawn[index]
      plain = sprintf("%03d", species)
      return plain if choice["graphics"].include?(file)
      next unless file == choice["graphics"][1] + MEGA_GRAPHIC
      mega = "#{plain}_#{form}"
      return pbResolveBitmap("Graphics/Characters/#{mega}") ? mega : plain
    end
    file
  end

  def self.species_index(word)
    (0...CHOICES.size).find { |index| CHOICES[index]["species"].include?(word) }
  end

  def self.script(line, drawn)
    line = line.gsub(/pbAddPokemon\(:(\w+),#{LEVEL}\)/) do |call|
      index = species_index($1)
      index ? "ZPrison.give(#{index})" : call
    end
    line = line.gsub(/pokemon\.setItem\(:(\w+)\)/) do |call|
      stone = $1
      index = (0...CHOICES.size).find { |number| CHOICES[number]["stone"] == stone }
      index ? "ZPrison.give_stone(pokemon,#{index})" : call
    end
    line.gsub(/PBSpecies::(\w+)/) do |constant|
      index = species_index($1)
      index ? "PBSpecies::#{name(PBSpecies, drawn[index][0])}" : constant
    end
  end

  def self.speech(line, drawn)
    return GROWN if line == EVOLVED
    CHOICES.each_with_index { |choice, index| line = line.gsub(choice["name"]) { PBSpecies.getName(drawn[index][0]) } }
    line
  end

  def self.rewrite(event, drawn)
    event = Marshal.load(Marshal.dump(event))
    event.pages.each do |page|
      page.graphic.character_name = graphic(page.graphic.character_name, drawn)
      page.list.each do |command|
        values = command.parameters
        if SCRIPTS.include?(command.code)
          values[0] = script(values[0], drawn)
        elsif command.code == SHOW_TEXT
          values[0] = speech(values[0], drawn)
        elsif command.code == MOVE_ROUTE
          values[1].list.each do |step|
            step.parameters[0] = graphic(step.parameters[0], drawn) if step.code == ROUTE_GRAPHIC
          end
        end
      end
    end
    event
  end

  def self.building
    @building = true
    yield
  ensure
    @building = false
  end

  def self.event(map, event)
    return event unless @building && MAPS.include?(map) && on?
    drawn = picks
    drawn ? rewrite(event, drawn) : event
  rescue Exception => error
    ZPackage.log_exception("prison event", error)
    event
  end

  def self.giving_now?
    @giving == true
  end

  def self.giving
    @giving = true
    yield
  ensure
    @giving = false
  end

  def self.kept_out?
    on? && ZNuzlocke.in_prison? && !$PokemonGlobal.z_prison_picks.nil? && !@giving && !$PokemonStorage.full?
  end

  def self.give(index)
    species = picks[index][0]
    before = $Trainer.party.dup
    added = giving { ZDraw.forcing([species, PLAIN]) { send(:pbAddPokemon, species, LEVEL) } }
    pokemon = $Trainer.party.find { |member| !before.any? { |held| held.equal?(member) } }
    return added unless pokemon
    ZPackage.log("prison's #{name(PBSpecies, pokemon.species)} given")
    ZSync.captured(pokemon)
    ZSync.chose(ZSync::PRISON, picks.map { |pick| pick[0] }, index, pokemon)
    ZAutosave.event(ZAutosave::CAPTURE)
    added
  end

  def self.give_stone(pokemon, index)
    stone = picks[index][1]
    $PokemonBag.pbStoreItem(pokemon.item, 1) if pokemon.item > 0
    pokemon.setItem(stone)
    ZPackage.log("prison's #{name(PBSpecies, pokemon.species)} holds #{name(PBItems, stone)}")
    ZStones.stored(stone)
    Kernel.pbMessage(_INTL(STONE_GIVEN, pokemon.name, PBItems.getName(stone)))
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_prison_picks)
    Object.class_eval do
      alias_method :z_prison_store_pokemon, :pbStorePokemon
      def pbStorePokemon(pokemon)
        return z_prison_store_pokemon(pokemon) unless ZPrison.kept_out?
        pokemon.pbRecordFirstMoves
        ZNuzlocke.send_to_pc(pokemon)
      end
      private :pbStorePokemon, :z_prison_store_pokemon
    end
    Game_Map.class_eval do
      alias_method :z_prison_setup, :setup
      def setup(map_id)
        ZPrison.building { z_prison_setup(map_id) }
      end
    end
    Game_Event.class_eval do
      alias_method :z_prison_initialize, :initialize
      def initialize(map_id, event, map = nil)
        z_prison_initialize(map_id, ZPrison.event(map_id, event), map)
      end
    end
  end
end
