module ZRewards
  EGG = "egg"
  MEGA_STONE = "megaStone"
  MINT = "mint"
  TM = "tm"
  ITEM = "item"
  NOTHING = "nothing"
  REWARDS = "gymRewards"
  EGG_PART = 0
  STONE_PART = 1
  TM_PART = 2
  PARTY_SIZE = 6

  WHICH = "¡Has superado el gimnasio {1}! Elige tu recompensa."
  EGG_LABEL = "un huevo"
  STONE_TEXT = "una megapiedra"
  MINT_TEXT = "una menta"
  TM_TEXT = "una MT"
  AND = " y "
  CONFIRM = "¿Eliges {1}? No podrás cambiar de recompensa."
  WHICH_MINT = "¿Qué menta quieres?"
  BACK = "Volver"
  EGG_TEXT = "Recompensa del gimnasio {1}."
  EGG_GOT = "¡{1} ha recibido un huevo!"
  NO_ROOM = "No tienes espacio en la Mochila."

  @mints = []
  @machines = {}

  def self.install
    @mints = ZShops::MINTS.map { |name| ZOfficial.constant(PBItems, name) }
    @machines = listed_machines
    install_hooks
    ZPackage.log("gym rewards ready: #{@mints.size} mints, #{ZStones.pool.size} stones in the pool, " \
                 "#{@machines.size} TMs")
  end

  def self.listed_machines
    found = {}
    list = readItemList("Data/items.dat")
    list.length.times do |item|
      record = list[item]
      next unless record[ITEMUSE] == 3 && record[ITEMMACHINE].is_a?(Integer) && record[ITEMMACHINE] > 0
      found[item] = record[ITEMMACHINE]
    end
    found
  end

  def self.machines
    @machines
  end

  def self.listed_move(item)
    @machines[item]
  end

  def self.mints
    @mints
  end

  def self.on?
    ZPackage.applied? && !$Trainer.nil?
  end

  def self.given
    $PokemonGlobal.z_gym_rewards ||= {}
  end

  def self.next_gym
    record = given
    (1..$Trainer.numbadges).find { |gym| !record.has_key?(gym) }
  end

  def self.bundles(gym)
    rows = ZPackage.settings[REWARDS]
    return [] unless rows.is_a?(Array)
    rows.select do |row|
      row.is_a?(Hash) && row["parts"].is_a?(Array) && row["from"].is_a?(Integer) && row["until"].is_a?(Integer) &&
        row["from"] <= gym && gym <= row["until"]
    end
  end

  def self.egg_pick(gym)
    forms = ZDraw.egg_forms(gym)
    return nil if forms.empty?
    species, form = ZDraw.pick_from(forms.keys.sort, forms, [ZDraw::REWARD, gym, EGG_PART])
    [EGG, species, form]
  end

  def self.room_for_egg?
    $Trainer.party.length < PARTY_SIZE || !$PokemonStorage.full?
  end

  def self.each_own
    $Trainer.party.each { |pokemon| yield pokemon if pokemon }
    $PokemonStorage.maxBoxes.times do |box|
      $PokemonStorage.maxPokemon(box).times do |index|
        pokemon = $PokemonStorage[box, index]
        yield pokemon if pokemon
      end
    end
    ($PokemonGlobal.daycare || []).each { |slot| yield slot[0] if slot.is_a?(Array) && slot[0] }
  end

  def self.stone_candidates
    living = {}
    held = {}
    each_own do |pokemon|
      held[pokemon.item] = true if pokemon.item.is_a?(Integer) && pokemon.item > 0
      living[pokemon.species] = true unless pokemon.isEgg? || ZNuzlocke.dead?(pokemon)
    end
    pool = ZStones.pool
    found = ZStones.stones.select do |stone, species, _form|
      living[species] && pool.include?(stone) && !held[stone] && $PokemonBag.pbQuantity(stone) == 0
    end
    found.map { |stone, _species, _form| stone }.uniq.sort
  end

  def self.stone_pick(gym)
    candidates = stone_candidates
    return nil if candidates.empty?
    candidates[ZDraw.number([ZDraw::REWARD, gym, STONE_PART], candidates.size)]
  end

  def self.tm_candidates
    @machines.keys.select do |item|
      name = PBItems.getName(item)
      name && name != "" && pbIsTechnicalMachine?(item) && !RandomizedChallenge::UNRANDOMIZABLE_TMS.include?(item) &&
        $PokemonBag.pbQuantity(item) == 0
    end.sort
  end

  def self.tm_pick(gym)
    candidates = tm_candidates
    return nil if candidates.empty?
    candidates[ZDraw.number([ZDraw::REWARD, gym, TM_PART], candidates.size)]
  end

  def self.resolve(gym, part)
    return nil unless part.is_a?(Hash)
    case part["draw"]
    when EGG
      return false unless room_for_egg?
      egg_pick(gym) || false
    when MEGA_STONE
      stone = stone_pick(gym)
      stone ? [MEGA_STONE, stone] : false
    when MINT then [MINT]
    when TM
      machine = tm_pick(gym)
      machine ? [TM, machine] : false
    when String then false
    else
      item = part["item"].is_a?(String) ? getConst(PBItems, part["item"]) : nil
      count = part["count"].is_a?(Integer) && part["count"] > 0 ? part["count"] : 1
      unless item.is_a?(Integer) && item > 0
        ZPackage.log("gym reward #{gym}: no item #{part["item"].inspect}, part skipped")
        return nil
      end
      [ITEM, item, count]
    end
  end

  def self.bundle(gym, row)
    found = []
    row["parts"].each do |part|
      resolved = resolve(gym, part)
      return nil if resolved == false
      found.push(resolved) if resolved
    end
    found.empty? ? nil : found
  end

  def self.options(gym)
    found = []
    bundles(gym).each do |row|
      option = bundle(gym, row)
      found.push(option) if option
    end
    found
  end

  def self.part_text(part)
    case part[0]
    when EGG then _INTL(EGG_LABEL)
    when MEGA_STONE then _INTL(STONE_TEXT)
    when MINT then _INTL(MINT_TEXT)
    when TM then _INTL(TM_TEXT)
    else part[2] > 1 ? "#{item_text(part[1])} ×#{part[2]}" : item_text(part[1])
    end
  end

  def self.item_text(item)
    move = listed_move(item)
    move ? "#{PBItems.getName(item)} (#{PBMoves.getName(move)})" : PBItems.getName(item)
  end

  def self.label(option)
    texts = option.map { |part| part_text(part) }
    text = texts.length > 1 ? "#{texts[0...-1].join(', ')}#{_INTL(AND)}#{texts[-1]}" : texts[0]
    text[0, 1].upcase + text[1..-1]
  end

  def self.describe_part(part)
    case part[0]
    when EGG then "#{part[0]} #{getConstantName(PBSpecies, part[1])} form #{part[2]}"
    when MEGA_STONE then "#{part[0]} #{getConstantName(PBItems, part[1])}"
    when MINT then part[1] ? "#{part[0]} #{getConstantName(PBItems, part[1])}" : part[0]
    when TM
      move = part[2] ? " #{getConstantName(PBMoves, part[2])}" : ""
      "#{part[0]} #{getConstantName(PBItems, part[1])}#{move}"
    when ITEM
      move = listed_move(part[1])
      taught = move ? " " + getConstantName(PBMoves, move) : ""
      "#{getConstantName(PBItems, part[1])}#{taught} x#{part[2]}"
    else part.to_s
    end
  end

  def self.describe(granted)
    granted.map { |part| part.is_a?(Array) ? describe_part(part) : part.to_s }.join(" + ")
  end

  def self.map_update
    return unless on? && !ZNuzlocke.in_prison? && !$game_temp.in_battle && ZNuzlocke.map_idle?
    gym = next_gym
    offer(gym) if gym
  end

  def self.offer(gym)
    options = options(gym)
    if options.empty?
      given[gym] = [NOTHING]
      ZPackage.log("gym reward #{gym}: nothing on offer")
      ZSync.gym(gym, [NOTHING])
      return
    end
    commands = options.map { |option| label(option) }
    ZPackage.log("gym reward #{gym} offered: #{options.map { |option| describe(option) }.join(', ')}")
    loop do
      chosen = Kernel.pbMessage(_INTL(WHICH, gym), commands, 0)
      option = options[chosen]
      next unless option && Kernel.pbConfirmMessage(_INTL(CONFIRM, commands[chosen]))
      granted = grant(gym, option)
      next unless granted
      given[gym] = granted
      ZPackage.log("gym reward #{gym}: #{describe(granted)}")
      ZSync.gym(gym, granted)
      ZAutosave.event(ZAutosave::REWARD)
      return granted
    end
  end

  def self.grant(gym, option)
    granted = []
    option.each do |part|
      if part[0] == MINT
        mint = choose_mint
        return nil unless mint
        granted.push([MINT, mint])
      else
        granted.push(part)
      end
    end
    items = []
    granted.each do |part|
      case part[0]
      when MEGA_STONE, MINT, TM then items.push([part[1], 1])
      when ITEM then items.push([part[1], part[2]])
      end
    end
    unless items.all? { |item, count| $PokemonBag.pbCanStore?(item, count) }
      Kernel.pbMessage(_INTL(NO_ROOM))
      return nil
    end
    egg = granted.find { |part| part[0] == EGG }
    return nil if egg && !give_egg(gym, egg)
    granted = granted.map { |part| teach(part) }
    items.each { |item, count| Kernel.pbReceiveItem(item, count) }
    granted
  end

  def self.teach(part)
    case part[0]
    when TM
      ZNests.teach_machine(part[1])
      [TM, part[1], $ItemData[part[1]][ITEMMACHINE]]
    when ITEM
      teach_listed(part[1])
      part
    else part
    end
  end

  def self.teach_listed(item)
    move = listed_move(item)
    return unless move && pbIsTechnicalMachine?(item)
    $PokemonGlobal.tm_moves ||= {}
    $ItemData[item][ITEMMACHINE] = move
    $PokemonGlobal.tm_moves[item] = move
  end

  def self.choose_mint
    commands = @mints.map { |mint| PBItems.getName(mint) }
    commands.push(_INTL(BACK))
    chosen = Kernel.pbMessage(_INTL(WHICH_MINT), commands, commands.size)
    chosen >= 0 && chosen < @mints.size ? @mints[chosen] : nil
  end

  def self.make_egg(species, form)
    egg = ZDraw.forcing([species, form]) { PokeBattle_Pokemon.new(species, EGGINITIALLEVEL, $Trainer) }
    ZDraw.set_form(egg, form)
    egg
  end

  def self.give_egg(gym, option)
    egg = make_egg(option[1], option[2])
    return nil unless egg.species == option[1] && egg.form == option[2]
    Kernel.pbMessage(_INTL(EGG_GOT, $Trainer.name))
    send(:pbGenerateEgg, egg, _INTL(EGG_TEXT, gym))
    option
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_gym_rewards)
    Events.onMapUpdate += proc { |_sender, _e| ZRewards.map_update }
  end
end
