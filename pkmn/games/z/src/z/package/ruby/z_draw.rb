module ZDraw
  MASK = 0xFFFFFFFF
  SEED_LIMIT = 0x40000000
  TRAINER = 1
  WILD = 2
  GIFT = 3
  MEGA = 4
  STARTER = 5
  NEST = 6
  STONE = 7
  REWARD = 8
  SHINY_EGG = 9
  GIFT_EGG = 10
  LEAGUE_REWARD = 11
  FALLEN_EGG = 12
  PRISON = 13
  TRADE = 14
  FOSSIL = 15
  GIFT_STONE = 16
  ADMIN_EGG = 17
  STARTERS = 3
  REDRAWS = 100
  FIGHT_HANDLERS = 482

  @draws = []
  @megas = []
  @stones = []
  @pools = {}
  @creating = nil
  @forced = nil
  @offered = nil
  @context = nil
  @gift_counts = {}
  @gift_owner = nil
  @nest = nil
  @nest_pokemon = nil
  @adding = false
  @added = nil

  def self.draws
    @draws
  end

  def self.megas
    @megas
  end

  def self.install
    load_rows
    install_hooks
    ZPackage.log("draw ready: #{@draws.size} species-forms, #{@megas.size} Mega species, " \
                 "#{windows.size} windows")
  end

  def self.load_rows
    ZOfficialData::DRAWS.each do |name, form, total, last|
      @draws.push([ZOfficial.constant(PBSpecies, name), form, total, last])
    end
    @draws.sort!
    stones = RandomizedChallenge::POKEMON_MEGA_STONES
    stones.values.each do |value|
      [value].flatten.each { |item| @stones.push(item) if item.is_a?(Integer) && item > 0 && !@stones.include?(item) }
    end
    ZOfficialData::MEGA_STONES.each do |name, _species, _form|
      item = ZOfficial.constant(PBItems, name)
      @stones.push(item) unless @stones.include?(item)
    end
    ZOfficialData::MEGAS.each do |name, _form|
      species = ZOfficial.constant(PBSpecies, name)
      next if @megas.any? { |entry| entry[0] == species }
      kept = [stones[species]].flatten.select { |item| item.is_a?(Integer) && item > 0 }
      @megas.push([species, kept]) unless kept.empty?
    end
    @megas.sort!
  end

  def self.mega_stone?(item)
    item.is_a?(Integer) && item > 0 && (@stones.include?(item) || pbIsMegaStone?(item))
  end

  def self.new_seed
    rand(SEED_LIMIT)
  end

  def self.seed
    $PokemonGlobal && $PokemonGlobal.z_draw_seed
  end

  def self.seeded?
    ZPackage.applied? && seed.is_a?(Integer)
  end

  def self.on?
    seeded? && random_enabled?
  end

  def self.fmix(value)
    h = value & MASK
    h ^= h >> 16
    h = (h * 0x85EBCA6B) & MASK
    h ^= h >> 13
    h = (h * 0xC2B2AE35) & MASK
    h ^ (h >> 16)
  end

  def self.number(parts, count, with_seed = seed)
    h = fmix(with_seed)
    parts.each do |part|
      if part.is_a?(Integer)
        value = part
        begin
          h = fmix(((h * 0x01000193) & MASK) ^ (value & MASK))
          value >>= 32
        end while value > 0
      else
        part.to_s.each_byte { |byte| h = fmix(((h * 0x01000193) & MASK) ^ byte) }
        h = fmix(h ^ 0xFF)
      end
    end
    h % count
  end

  def self.extend_parts(parts, *more)
    copy = parts.dup
    more.each { |part| copy.push(part) }
    copy
  end

  def self.windows
    rows = ZPackage.settings["windows"]
    rows.sort { |a, b| a["badges"] <=> b["badges"] }
  end

  def self.window(badges)
    rows = windows
    row = rows.select { |entry| entry["badges"] <= badges }.last || rows.first
    [row["min"], row["max"]]
  end

  def self.catch_max
    ZPackage.settings["catchMax"]
  end

  def self.forms_in(low, high, cap, excluded = nil)
    forms = {}
    @draws.each do |species, form, total, last|
      next unless total >= low && total <= high
      next if cap && (total > cap || last > cap)
      next if excluded && excluded.call(species)
      (forms[species] ||= []).push(form)
    end
    forms
  end

  def self.egg_range(badges)
    [0, window(badges)[1]]
  end

  def self.egg_forms(badges, had, fallen)
    low, high = egg_range(badges)
    forms_in(low, high, catch_max, proc { |species| had[species] && !fallen[species] })
  end

  def self.egg_gift
    @egg_gift = true
    yield
  ensure
    @egg_gift = false
  end

  def self.pool(badges, catchable, fixed = nil)
    low, high = fixed || window(badges)
    cap = catchable ? catch_max : nil
    key = [low, high, cap]
    return @pools[key] if @pools[key]
    forms = forms_in(low, high, cap)
    @pools[key] = [forms.keys.sort, forms]
  end

  def self.pick_from(species_list, forms, parts, with_seed = seed)
    species = species_list[number(extend_parts(parts, 0), species_list.size, with_seed)]
    choices = forms[species]
    [species, choices[number(extend_parts(parts, 1), choices.size, with_seed)]]
  end

  def self.pick(parts, badges, catchable, with_seed = seed, fixed = nil)
    species_list, forms = pool(badges, catchable, fixed)
    raise ArgumentError, "no species in the window for #{badges} badges" if species_list.empty?
    pick_from(species_list, forms, parts, with_seed)
  end

  def self.fresh(parts, window = nil)
    all, forms = pool(badges, true, window)
    had = ZFallen.had
    first = pick_from(all, forms, parts)
    return first unless had[first[0]]
    REDRAWS.times do |count|
      drawn = pick_from(all, forms, extend_parts(parts, count))
      return drawn unless had[drawn[0]]
    end
    left = all.reject { |species| had[species] }
    left.empty? ? first : pick_from(left, forms, parts)
  end

  def self.badges
    $Trainer ? $Trainer.numbadges : 0
  end

  def self.species_id(species)
    species = getID(PBSpecies, species) if species.is_a?(String) || species.is_a?(Symbol)
    species.is_a?(Integer) ? species : 0
  end

  def self.loading_trainer?
    !@context.nil?
  end

  def self.creating_pick
    @creating
  end

  def self.creating(pick)
    @creating = pick
    yield
  ensure
    @creating = nil
  end

  def self.forcing(pick)
    @forced = pick
    yield
  ensure
    @forced = nil
  end

  def self.offer(pick)
    @offered = pick
  end

  def self.pick_for_new(pokemon, species)
    return nil unless on? && !wild_paused? && !random_species_paused?
    if @forced
      pick = @forced
      @forced = nil
      return pick
    end
    original = species_id(species)
    if @context
      parts = extend_parts(@context["parts"], @context["count"])
      @context["count"] += 1
      pick = pick(parts, @context["badges"], false, seed, @context["window"])
      @context["forms"][pokemon.object_id] = pick[1]
      return pick
    end
    return @offered if @offered && @offered[0] == original
    gift_pick(pokemon, original)
  end

  def self.event_id
    return 0 unless pbMapInterpreterRunning?
    pbMapInterpreter.instance_variable_get(:@event_id) || 0
  end

  def self.gift_pick(pokemon, original)
    unless @gift_owner.equal?($PokemonGlobal)
      @gift_counts = {}
      @gift_owner = $PokemonGlobal
    end
    map = $game_map ? $game_map.map_id : 0
    key = [map, event_id, original]
    count = @gift_counts[key] || 0
    @gift_counts[key] = count + 1
    if @egg_gift
      species, form, following = ZFallen.draw(badges, [GIFT_EGG, map, key[1], original, count])
      pokemon.z_next_eggs = following
      return [species, form] if species
      ZPackage.log("gift egg on map #{map}: no species left from 0 to the window's highest, drawn from the window")
    end
    parts = [GIFT, map, key[1], original, count]
    fresh(parts)
  end

  def self.set_form(pokemon, form)
    pokemon.formNoCall = form unless pokemon.form == form
  end

  def self.adding
    held = [@adding, @added]
    @adding = true
    @added = nil
    given = yield
    if @added && ZPackage.applied?
      gave = ZSync.starter(@added) || ZTrades.added(@added) || ZPrison.giving_now?
      given_by_game(@added) unless gave
    end
    given
  ensure
    @adding, @added = held
  end

  def self.given_by_game(pokemon)
    fossil = ZFossils.reviving?
    ZSync.received(pokemon, fossil)
    ZAutosave.event(ZAutosave::GIFT) unless fossil
  end

  def self.added(pokemon)
    @added = pokemon if @adding
  end

  def self.kept_form(pokemon, value)
    return value unless @added.equal?(pokemon) && ZPackage.applied?
    return value unless isConst?(pokemon.species, PBSpecies, :MINIOR)
    form = pokemon.form
    form >= 1 && form <= ZAbilities::CORE_FORMS ? form : 1 + pokemon.personalID % ZAbilities::CORE_FORMS
  end

  def self.encounter_species
    found = []
    tables = $PokemonEncounters && $PokemonEncounters.instance_variable_get(:@enctypes)
    (tables || []).each do |encounters|
      next unless encounters.is_a?(Array)
      encounters.each do |encounter|
        next unless encounter.is_a?(Array) && encounter[0].is_a?(Integer) && encounter[0] > 0
        found.push(encounter[0]) unless found.include?(encounter[0])
      end
    end
    found.sort
  end

  def self.wild_entry(map, original, count = badges)
    species, form = pick([WILD, map, count, original], count, true)
    [species, form, count]
  end

  def self.rows_file(kind)
    "#{ZSync.base}.z_#{kind}_#{seed}.json"
  end

  def self.kept_rows(kind)
    path = rows_file(kind)
    return [] unless File.exist?(path)
    rows = ZPackageJSON.decode(File.open(path, "rb") { |io| io.read })
    return [] unless rows.is_a?(Array)
    rows.select { |row| row.is_a?(Array) && row.size == 3 && row.all? { |value| value.is_a?(Integer) } }
  rescue StandardError => error
    ZPackage.log_exception("#{kind} draws read", error)
    []
  end

  def self.write_rows(kind, rows)
    ZSync.write(rows_file(kind), ZPackageJSON.encode(rows))
  end

  def self.keep_wild(map, entries)
    return if entries.empty?
    originals = entries.map { |original, _count| original }
    rows = kept_rows("wild").reject { |row| row[0] == map && originals.include?(row[1]) }
    entries.each { |original, count| rows.push([map, original, count]) }
    write_rows("wild", rows)
  rescue StandardError => error
    ZPackage.log_exception("wild draw keep", error)
  end

  def self.wild_entries(map, originals)
    kept = {}
    kept_rows("wild").each { |row| kept[row[1]] = row[2] if row[0] == map }
    table = {}
    drawn = []
    originals.each do |original|
      if kept[original]
        table[original] = wild_entry(map, original, kept[original])
      else
        table[original] = wild_entry(map, original)
        drawn.push([original, table[original][2]])
      end
    end
    keep_wild(map, drawn)
    recalled = originals.size - drawn.size
    ZPackage.log("wild draw on map #{map}: #{recalled} species drawn in a battle never saved: kept") if recalled > 0
    table
  end

  def self.wild_table(map)
    $PokemonGlobal.z_draw_wild ||= {}
    table = $PokemonGlobal.z_draw_wild[map]
    return table if table
    table = wild_entries(map, encounter_species)
    $PokemonGlobal.z_draw_wild[map] = table
    counts = table.values.map { |entry| entry[2] }.uniq.sort
    ZPackage.log("wild table drawn for map #{map}: #{table.size} species at #{counts.empty? ? badges : counts.join(', ')} badges")
    table
  end

  def self.wild_pick(species)
    map = $game_map ? $game_map.map_id : 0
    original = species_id(species)
    table = wild_table(map)
    table[original] ||= wild_entries(map, [original])[original]
    [table[original][0], table[original][1]]
  end

  def self.generate_wild(species)
    return yield unless on?
    pick = @nest || wild_pick(species)
    pokemon = @nest ? without_fight_handlers { forcing(pick) { yield } } : forcing(pick) { yield }
    set_form(pokemon, pick[1]) if pokemon.is_a?(PokeBattle_Pokemon) && pokemon.species == pick[0]
    @nest_pokemon = pokemon if @nest
    pokemon
  end

  def self.without_fight_handlers
    switch = $game_switches[FIGHT_HANDLERS]
    $game_switches[FIGHT_HANDLERS] = false
    yield
  ensure
    $game_switches[FIGHT_HANDLERS] = switch
  end

  def self.nest_entry(map, event, count = badges, with_seed = seed)
    species, form = pick([NEST, map, event, count], count, true, with_seed)
    [species, form, count]
  end

  def self.nest_pick(map, event)
    $PokemonGlobal.z_draw_nests ||= {}
    $PokemonGlobal.z_draw_nests[[map, event]] ||= nest_entry(map, event)
  end

  def self.nesting(pick)
    @nest = pick
    @nest_pokemon = nil
    yield
  ensure
    @nest = nil
    @nest_pokemon = nil
  end

  def self.nest_form(pokemon)
    return nil unless @nest && @nest_pokemon.equal?(pokemon)
    @nest_pokemon = nil
    @nest[1]
  end

  def self.trainer_id(trainerid)
    return getID(PBTrainers, trainerid) if trainerid.is_a?(String) || trainerid.is_a?(Symbol)
    trainerid
  end

  def self.load_trainer(trainerid, name, partyid)
    return yield unless on?
    count = badges
    parts = [TRAINER, trainer_id(trainerid), name.to_s, partyid, count]
    @context = { "parts" => parts, "count" => 0, "badges" => count, "forms" => {}, "window" => trainer_window(parts, count) }
    trainer = yield
    finish_trainer(trainer, parts) if trainer.is_a?(Array) && trainer[2].is_a?(Array)
    trainer
  ensure
    @context = nil
  end

  def self.trainer_window(parts, count)
    $PokemonGlobal.z_draw_trainers ||= {}
    $PokemonGlobal.z_draw_trainers[parts] ||= window(count)
  end

  def self.finish_trainer(trainer, parts)
    party = trainer[2]
    party.each_with_index do |pokemon, index|
      if mega_stone?(pokemon.item)
        party[index] = mega_pokemon(parts, index, pokemon.level, trainer[0])
      else
        form = @context["forms"][pokemon.object_id]
        set_form(pokemon, form) unless form.nil?
      end
    end
  end

  def self.mega_pick(parts, index, with_seed = seed)
    mega_parts = extend_parts(parts, MEGA, index)
    species, stones = @megas[number(mega_parts, @megas.size, with_seed)]
    [species, stones[number(extend_parts(mega_parts, 1), stones.size, with_seed)]]
  end

  def self.mega_pokemon(parts, index, level, owner)
    species, stone = mega_pick(parts, index)
    paused = $PokemonGlobal.pause_random_species
    $PokemonGlobal.pause_random_species = true
    begin
      pokemon = PokeBattle_Pokemon.new(species, level, owner)
    ensure
      $PokemonGlobal.pause_random_species = paused
    end
    pokemon.formNoCall = 0
    pokemon.setItem(stone)
    pokemon.calcStats
    pokemon
  end

  def self.starters(with_seed = seed)
    species_list, forms = pool(0, true)
    candidates = RandomizedChallenge::RANDOM_STARTER_LIST.select do |species|
      species_list.include?(species) && forms[species].include?(0)
    end
    candidates = candidates.uniq.sort
    chosen = []
    STARTERS.times do |index|
      left = candidates.select { |species| !chosen.include?(species) }
      chosen.push(left[number([STARTER, index], left.size, with_seed)])
    end
    chosen
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_draw_seed, :z_draw_wild, :z_draw_nests, :z_draw_trainers)
    PokeBattle_Pokemon.class_eval do
      alias_method :z_draw_initialize, :initialize
      def initialize(species, level, player = nil, withMoves = true)
        pick = ZDraw.pick_for_new(self, species)
        return z_draw_initialize(species, level, player, withMoves) unless pick
        ZDraw.creating(pick) { z_draw_initialize(species, level, player, withMoves) }
        ZDraw.set_form(self, pick[1]) if self.species == pick[0]
      end

      alias_method :z_draw_set_form, :form=
      def form=(value)
        z_draw_set_form(ZDraw.kept_form(self, value))
      end

      alias_method :z_draw_random_form, :random_form
      def random_form
        ZDraw.creating_pick || ZPackage.applied? ? 0 : z_draw_random_form
      end
    end
    Object.class_eval do
      alias_method :z_draw_random_species, :random_species
      def random_species(evo = false, evo_bst_range = [], badges = nil)
        pick = ZDraw.creating_pick
        pick ? pick[0] : z_draw_random_species(evo, evo_bst_range, badges)
      end

      alias_method :z_draw_generate_egg, :pbGenerateEgg
      def pbGenerateEgg(pokemon, text = "")
        return z_draw_generate_egg(pokemon, text) if pokemon.is_a?(PokeBattle_Pokemon)
        ZDraw.egg_gift { z_draw_generate_egg(pokemon, text) }
      end
      private :pbGenerateEgg

      alias_method :z_draw_max_bst_cap, :max_bst_cap
      def max_bst_cap(badges = nil)
        ZDraw.window(badges || ZDraw.badges)[1]
      end

      alias_method :z_draw_min_bst_cap, :min_bst_cap
      def min_bst_cap(badges = nil)
        ZDraw.window(badges || ZDraw.badges)[0]
      end

      alias_method :z_draw_generate_random_starters, :generate_random_starters
      def generate_random_starters
        return z_draw_generate_random_starters unless ZDraw.seeded?
        ZDraw.starters.each_with_index do |species, index|
          $game_variables[RandomizedChallenge::STATERS_VARIABLES[index]] = species
        end
      end

      alias_method :z_draw_load_trainer, :pbLoadTrainer
      def pbLoadTrainer(trainerid, trainername, partyid = 0)
        ZDraw.load_trainer(trainerid, trainername, partyid) do
          z_draw_load_trainer(trainerid, trainername, partyid)
        end
      end

      alias_method :z_draw_add_pokemon, :pbAddPokemon
      def pbAddPokemon(pokemon, level = nil, seeform = true)
        ZDraw.adding { z_draw_add_pokemon(pokemon, level, seeform) }
      end

      alias_method :z_draw_nickname_and_store, :pbNicknameAndStore
      def pbNicknameAndStore(pokemon)
        ZDraw.added(pokemon)
        z_draw_nickname_and_store(pokemon)
      end

      alias_method :z_draw_generate_wild, :pbGenerateWildPokemon
      def pbGenerateWildPokemon(species, level, isroamer = false)
        ZDraw.generate_wild(species) { z_draw_generate_wild(species, level, isroamer) }
      end

      private :random_species, :z_draw_random_species, :max_bst_cap, :z_draw_max_bst_cap,
              :min_bst_cap, :z_draw_min_bst_cap, :generate_random_starters,
              :z_draw_generate_random_starters, :pbLoadTrainer, :z_draw_load_trainer,
              :pbGenerateWildPokemon, :z_draw_generate_wild, :pbAddPokemon, :z_draw_add_pokemon,
              :pbNicknameAndStore, :z_draw_nickname_and_store
    end
  end
end
