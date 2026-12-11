module ZNests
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
    species, form, count = ZDraw.nest_pick(map, event)
    ZPackage.log("nest fight on map #{map} event #{event}: #{getConstantName(PBSpecies, species)} form #{form} " \
                 "at level #{level}, drawn at #{count} badges")
    won = ZDraw.nesting([species, form]) { yield species, form }
    @prize = [map, event, running_list] if won
    ZPackage.log("nest fight on map #{map} event #{event} #{won ? 'won' : 'lost'}")
    won
  end

  def self.prize?
    return false unless @prize && on? && random_items_enabled? && pbMapInterpreterRunning?
    map, event, list = @prize
    place == [map, event] && !list.nil? && running_list.equal?(list)
  end

  def self.prize_item(original)
    item = RandomizedChallenge.determine_random_item(original)
    item = getID(PBItems, item) if item.is_a?(String) || item.is_a?(Symbol)
    teach_machine(item)
    original = getID(PBItems, original) if original.is_a?(String) || original.is_a?(Symbol)
    ZPackage.log("nest prize #{getConstantName(PBItems, original)} drawn as #{getConstantName(PBItems, item)}")
    item
  end

  def self.teach_machine(item)
    return unless pbIsTechnicalMachine?(item) && RandomizedChallenge::RANDOMIZE_TM_MOVES &&
                  !RandomizedChallenge::UNRANDOMIZABLE_TMS.include?(item)
    progressive = progressive_random_on? && $Trainer.numbadges < 3 &&
                  RandomizedChallenge::MT_MOVES_RESPECT_PROGRESSIVE_RANDOM
    move = progressive ? find_valid_move(true, 70, true) : find_valid_move(false, 0, true)
    $PokemonGlobal.given_tm_moves << move
    $PokemonGlobal.tm_moves ||= {}
    $ItemData[item][ITEMMACHINE] = move
    $PokemonGlobal.tm_moves[item] = move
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
