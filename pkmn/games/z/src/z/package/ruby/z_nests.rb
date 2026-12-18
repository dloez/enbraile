module ZNests
  NO_EXPERIENCE = 661

  @prize = nil

  def self.install
    install_hooks
    ZPackage.log("nests fought under the draw")
  end

  def self.on?
    ZDraw.on? && !semi_random_mode?
  end

  def self.place
    [$game_map ? $game_map.map_id : 0, ZDraw.event_id]
  end

  def self.running_list
    pbMapInterpreterRunning? ? pbMapInterpreter.instance_variable_get(:@list) : nil
  end

  def self.fight(level)
    map, event = place
    @prize = nil
    known = recall(map, event)
    species, form, count = ZDraw.nest_pick(map, event)
    keep(map, event, count) unless known
    ZPackage.log("nest fight on map #{map} event #{event}: #{getConstantName(PBSpecies, species)} form #{form} " \
                 "at level #{level}, drawn at #{count} badges")
    won = without_experience { ZDraw.nesting([species, form]) { yield species, form } }
    @prize = [map, event, running_list] if won
    ZPackage.log("nest fight on map #{map} event #{event} #{won ? 'won' : 'lost'}")
    won
  end

  def self.file
    "#{ZSync.base}.z_nests_#{ZDraw.seed}.json"
  end

  def self.kept_rows
    path = file
    return [] unless File.exist?(path)
    rows = ZPackageJSON.decode(File.open(path, "rb") { |io| io.read })
    return [] unless rows.is_a?(Array)
    rows.select { |row| row.is_a?(Array) && row.size == 3 && row.all? { |value| value.is_a?(Integer) } }
  rescue StandardError => error
    ZPackage.log_exception("nest draws read", error)
    []
  end

  def self.write_rows(rows)
    ZSync.write(file, ZPackageJSON.encode(rows))
  end

  def self.recall(map, event)
    nests = ($PokemonGlobal.z_draw_nests ||= {})
    return true if nests[[map, event]]
    row = kept_rows.find { |kept| kept[0] == map && kept[1] == event }
    return false unless row
    nests[[map, event]] = ZDraw.nest_entry(map, event, row[2])
    ZPackage.log("nest on map #{map} event #{event} drawn at #{row[2]} badges in a fight never saved: kept")
    true
  end

  def self.keep(map, event, count)
    write_rows(kept_rows.reject { |kept| kept[0] == map && kept[1] == event }.push([map, event, count]))
  rescue StandardError => error
    ZPackage.log_exception("nest draw keep", error)
  end

  def self.without_experience
    held = $game_switches[NO_EXPERIENCE]
    $game_switches[NO_EXPERIENCE] = true
    begin
      yield
    ensure
      $game_switches[NO_EXPERIENCE] = held
    end
  end

  def self.prize?
    return false unless @prize && on? && random_items_enabled? && pbMapInterpreterRunning?
    map, event, list = @prize
    place == [map, event] && !list.nil? && running_list.equal?(list)
  end

  def self.prize_item(original)
    item = RandomizedChallenge.determine_random_item(original)
    item = getID(PBItems, item) if item.is_a?(String) || item.is_a?(Symbol)
    original = getID(PBItems, original) if original.is_a?(String) || original.is_a?(Symbol)
    ZPackage.log("nest prize #{getConstantName(PBItems, original)} drawn as #{getConstantName(PBItems, item)}")
    item
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_nests_boss_fight, :pbBossFight
      def pbBossFight(species1, level1, forma = 0, variable = nil, canescape = false, canlose = false)
        return z_nests_boss_fight(species1, level1, forma, variable, canescape, canlose) unless ZNests.on?
        ZNests.fight(level1) do |species, form|
          pbBossFightRandom(species, level1, form, variable, canescape, canlose)
        end
      end
      private :pbBossFight, :z_nests_boss_fight
    end
    PokeBattle_Pokemon.class_eval do
      alias_method :z_nests_set_form, :form=
      def form=(value)
        form = ZDraw.nest_form(self)
        return z_nests_set_form(value) if form.nil?
        self.formNoCall = form
        pbSeenForm(self)
      end
    end
    class << Kernel
      alias_method :z_nests_receive_item, :pbReceiveItem
      def pbReceiveItem(item, quantity = 1)
        item = ZNests.prize_item(item) if ZNests.prize?
        z_nests_receive_item(item, quantity)
      end
    end
  end
end
