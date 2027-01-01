module ZMachines
  POWER_LIMIT = 70
  POWER_LIMIT_BADGES = 3

  def self.install
    install_hooks
    ZPackage.log("found TMs ready: each one the player lacks, with a move of its own")
  end

  def self.on?
    ZPackage.applied? && RandomizedChallenge::RANDOMIZE_TM_MOVES && !semi_random_mode?
  end

  def self.item_id(item)
    item.is_a?(String) || item.is_a?(Symbol) ? getID(PBItems, item) : item
  end

  def self.machine?(item)
    item.is_a?(Integer) && item > 0 && pbIsTechnicalMachine?(item) &&
      !RandomizedChallenge::UNRANDOMIZABLE_TMS.include?(item)
  end

  def self.owned?(item)
    $PokemonBag.pbQuantity(item) > 0
  end

  def self.unowned
    all.reject { |item| owned?(item) }
  end

  def self.all
    listed = (1..PBItems.maxValue).select do |item|
      name = PBItems.getName(item)
      name && name != "" && machine?(item)
    end
    listed.concat(ZMoreMachines.items)
  end

  def self.lacking
    others = unowned
    others[rand(others.size)] unless others.empty?
  end

  def self.found(item)
    id = item_id(item)
    return item unless on? && machine?(id)
    if owned?(id)
      other = lacking
      return random_items_enabled? ? RandomizedChallenge.random_item(false, true) : id unless other
      ZPackage.log("found #{getConstantName(PBItems, id)} already owned, given as #{getConstantName(PBItems, other)}")
      id = other
    end
    teach(id)
    id
  end

  def self.teach(item)
    return unless on? && machine?(item)
    $PokemonGlobal.tm_moves ||= {}
    $PokemonGlobal.tm_moves[item] ||= draw
    $ItemData[item][ITEMMACHINE] = $PokemonGlobal.tm_moves[item]
  end

  def self.teach_move(item, move)
    ($PokemonGlobal.tm_moves ||= {})[item] = move
    ($PokemonGlobal.given_tm_moves ||= []).push(move)
    $ItemData[item][ITEMMACHINE] = move
  end

  def self.free(wanted)
    others = unowned
    unset = others.reject { |item| ($PokemonGlobal.tm_moves || {}).has_key?(item) }
    others = unset unless unset.empty?
    others.include?(wanted) ? wanted : others[rand(others.size)]
  end

  def self.draw
    limited = progressive_random_on? && $Trainer.numbadges < POWER_LIMIT_BADGES &&
              RandomizedChallenge::MT_MOVES_RESPECT_PROGRESSIVE_RANDOM
    move = limited ? find_valid_move(true, POWER_LIMIT, true) : find_valid_move(false, 0, true)
    ($PokemonGlobal.given_tm_moves ||= []).push(move)
    move
  end

  def self.in_ball(item)
    found(random_items_enabled? ? RandomizedChallenge.determine_random_item(item) : item)
  end

  def self.install_hooks
    class << RandomizedChallenge
      alias_method :z_machines_random_tm, :random_tm
      def random_tm
        return z_machines_random_tm unless ZMachines.on?
        ZMachines.lacking || random_item(false, true)
      end
    end
    class << Kernel
      alias_method :z_machines_item_ball, :pbItemBall
      def pbItemBall(item, quantity = 1)
        return z_machines_item_ball(item, quantity) unless ZMachines.on?
        pbItemBall_random(ZMachines.in_ball(item), quantity)
      end

      alias_method :z_machines_receive_item, :pbReceiveItem
      def pbReceiveItem(item, quantity = 1)
        return z_machines_receive_item(item, quantity) unless ZMachines.on?
        pbReceiveItem_random(ZRewards.receiving? ? item : ZMachines.found(item), quantity)
      end
    end
  end
end
