module ZRewards
  EGG = "egg"
  MEGA_STONE = "megaStone"
  MINT = "mint"
  TM = "tm"
  ITEM = "item"
  NOTHING = "nothing"
  REWARDS = "gymRewards"
  LEAGUE_REWARDS = "leagueRewards"
  EGG_STEPS = "eggSteps"
  EGG_PART = 0
  STONE_PART = 1
  TM_PART = 2
  PARTY_SIZE = 6
  LEAGUE_BADGES = 12
  LEAGUE_FIGHTS = (1..8)
  RETRY_SECONDS = 5
  QUIET_UPDATES = 10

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
  FIGHT_TEXT = "¡Has ganado el combate {1} de El Arma Definitiva! Aquí tienes tu recompensa."
  LEAGUE_EGG_TEXT = "Recompensa del combate {1} de El Arma Definitiva."
  LEAGUE_HELD = "No tienes sitio para todas las recompensas de El Arma Definitiva. Las que faltan te esperan: las recibirás en cuanto lo tengas."

  @mints = []
  @machines = {}
  @quiet = 0
  @held = nil
  @told = nil
  @receiving = false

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

  def self.gym_key(gym)
    [ZDraw::REWARD, gym]
  end

  def self.league_key(fight)
    [ZDraw::LEAGUE_REWARD, fight]
  end

  def self.egg_pick(badges, key = gym_key(badges), given_species = [])
    pick = ZFallen.draw(badges, ZDraw.extend_parts(key, EGG_PART), given_species)
    pick && [EGG, *pick]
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

  def self.stone_pick(key)
    candidates = stone_candidates
    return nil if candidates.empty?
    candidates[ZDraw.number(ZDraw.extend_parts(key, STONE_PART), candidates.size)]
  end

  def self.tm_candidates
    @machines.keys.select do |item|
      name = PBItems.getName(item)
      name && name != "" && pbIsTechnicalMachine?(item) && !RandomizedChallenge::UNRANDOMIZABLE_TMS.include?(item) &&
        $PokemonBag.pbQuantity(item) == 0
    end.sort
  end

  def self.tm_pick(key)
    candidates = tm_candidates
    return nil if candidates.empty?
    candidates[ZDraw.number(ZDraw.extend_parts(key, TM_PART), candidates.size)]
  end

  def self.resolve(where, badges, key, part, given_species = [])
    return nil unless part.is_a?(Hash)
    case part["draw"]
    when EGG
      return false unless room_for_egg?
      egg_pick(badges, key, given_species) || false
    when MEGA_STONE
      stone = stone_pick(key)
      stone ? [MEGA_STONE, stone] : false
    when MINT then [MINT]
    when TM
      machine = tm_pick(key)
      machine ? [TM, machine] : false
    when String then false
    else
      item = part["item"].is_a?(String) ? getConst(PBItems, part["item"]) : nil
      count = part["count"].is_a?(Integer) && part["count"] > 0 ? part["count"] : 1
      unless item.is_a?(Integer) && item > 0
        ZPackage.log("#{where}: no item #{part["item"].inspect}, part skipped")
        return nil
      end
      if ZNuzlocke.revive?(item)
        ZPackage.log("#{where}: #{part["item"]} revives, part skipped")
        return nil
      end
      [ITEM, item, count]
    end
  end

  def self.bundle(gym, row)
    found = []
    row["parts"].each do |part|
      resolved = resolve("gym reward #{gym}", gym, gym_key(gym), part)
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
    when EGG
      eggs = [[part[1], part[2]]] + (part[3] || [])
      "#{part[0]} " + eggs.map { |species, form| "#{getConstantName(PBSpecies, species)} form #{form}" }.join(", then ")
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

  def self.redrawn
    @quiet = 0
  end

  def self.settled?
    @quiet = ZNuzlocke.map_quiet? ? @quiet + 1 : 0
    @quiet > QUIET_UPDATES
  end

  def self.map_update
    return unless on? && !ZNuzlocke.in_prison? && !$game_temp.in_battle && ZNuzlocke.map_idle?
    return hand_owed unless handing.empty?
    gym = next_gym
    return ZAutosave.due.empty? ? offer(gym) : nil if gym
    pay_league
  end

  def self.league_won
    $PokemonGlobal.z_league_won ||= {}
  end

  def self.fight_won(fight)
    return if !on? || ZSync.run_over? || league_won[fight]
    league_won[fight] = true
    ZPackage.log("league fight #{fight} won for the first time: fights #{league_owed.join(', ')} to reward")
  end

  def self.league_given
    $PokemonGlobal.z_league_rewards ||= {}
  end

  def self.league_owed
    LEAGUE_FIGHTS.select { |fight| league_won[fight] && !league_given.has_key?(fight) }
  end

  def self.league_held?
    !@held.nil? && @held[0].equal?($PokemonGlobal) &&
      (Graphics.frame_count - @held[1]).abs < RETRY_SECONDS * Graphics.frame_rate
  end

  def self.party_lent?
    $game_variables[ZSync::PARTY_VARIABLE].is_a?(Array)
  end

  def self.league_species
    league_given.values.map { |granted| granted.select { |part| part.is_a?(Array) && part[0] == EGG } }.
      inject([]) { |found, eggs| found.concat(eggs.map { |egg| [egg[1]] + (egg[3] || []).map { |species, _form| species } }.flatten) }
  end

  def self.league_parts(fight)
    rows = ZPackage.settings[LEAGUE_REWARDS]
    parts = rows.is_a?(Array) && rows[fight - 1].is_a?(Array) ? rows[fight - 1] : []
    parts.select { |part| part.is_a?(Hash) }
  end

  def self.league_bundle(fight)
    parts = league_parts(fight)
    return nil if parts.any? { |part| part["draw"] == EGG } && !room_for_egg?
    where = "league reward #{fight}"
    found = []
    parts.each do |part|
      resolved = resolve(where, LEAGUE_BADGES, league_key(fight), part, league_species)
      ZPackage.log("#{where}: no #{part['draw']} left to give, part skipped") if resolved == false
      found.push(resolved) if resolved
    end
    return nil unless bag_holds?(found)
    return nil if found.any? { |part| part[0] == MINT } && storable_mints.empty?
    found
  end

  def self.storable_mints
    @mints.select { |mint| $PokemonBag.pbCanStore?(mint, 1) }
  end

  def self.grant_league(bundle)
    bundle.map { |part| teach(part[0] == MINT ? [MINT, choose_mint(storable_mints, false)] : part) }
  end

  def self.pay_league
    return if party_lent? || league_held?
    owed = league_owed
    return if owed.empty?
    paid = false
    owed.each do |fight|
      bundle = league_bundle(fight)
      next unless bundle
      Kernel.pbMessage(_INTL(FIGHT_TEXT, fight)) unless bundle.empty?
      granted = bundle.empty? ? [NOTHING] : grant_league(bundle)
      league_given[fight] = granted
      paid = true
      ZPackage.log("league reward #{fight}: #{describe(granted)}")
      hand(granted, _INTL(LEAGUE_EGG_TEXT, fight)) unless bundle.empty?
    end
    ZAutosave.event(ZAutosave::REWARD) if paid
    hold_league
  end

  def self.hold_league
    left = league_owed
    return if left.empty?
    @held = [$PokemonGlobal, Graphics.frame_count]
    return if @told.equal?($PokemonGlobal)
    @told = $PokemonGlobal
    ZPackage.log("league rewards held, no room: fights #{left.join(', ')}")
    Kernel.pbMessage(_INTL(LEAGUE_HELD))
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
      granted = grant(option)
      next unless granted
      given[gym] = granted
      ZPackage.log("gym reward #{gym}: #{describe(granted)}")
      ZSync.gym(gym, granted)
      hand(granted, _INTL(EGG_TEXT, gym))
      return granted
    end
  end

  def self.grant(option)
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
    unless bag_holds?(granted)
      Kernel.pbMessage(_INTL(NO_ROOM))
      return nil
    end
    granted.map { |part| teach(part) }
  end

  def self.handing
    $PokemonGlobal.z_rewards_handing ||= []
  end

  def self.hand(granted, egg_text)
    handing.push([granted, egg_text])
    ZAutosave.event(ZAutosave::REWARD)
    ZAutosave.save
    hand_owed
  end

  def self.hand_owed
    until handing.empty?
      granted, egg_text = handing[0]
      ZPackage.log("reward handed over: #{describe(granted)}") if hand_over(granted, egg_text)
      handing.shift
    end
    ZAutosave.event(ZAutosave::REWARD)
  end

  def self.items_of(parts)
    items = []
    parts.each do |part|
      case part[0]
      when MEGA_STONE, MINT, TM then items.push([part[1], 1]) if part[1]
      when ITEM then items.push([part[1], part[2]])
      end
    end
    items
  end

  def self.bag_holds?(parts)
    items_of(parts).all? { |item, count| $PokemonBag.pbCanStore?(item, count) }
  end

  def self.hand_over(parts, egg_text)
    egg = parts.find { |part| part[0] == EGG }
    return nil if egg && !give_egg(egg, egg_text)
    receiving { items_of(parts).each { |item, count| Kernel.pbReceiveItem(item, count) } }
    parts
  end

  def self.receiving
    @receiving = true
    yield
  ensure
    @receiving = false
  end

  def self.receiving?
    @receiving
  end

  def self.teach(part)
    case part[0]
    when TM
      ZMachines.teach(part[1])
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

  def self.choose_mint(mints = @mints, back = true)
    commands = mints.map { |mint| PBItems.getName(mint) }
    commands.push(_INTL(BACK)) if back
    chosen = Kernel.pbMessage(_INTL(WHICH_MINT), commands, back ? commands.size : 0)
    chosen >= 0 && chosen < mints.size ? mints[chosen] : nil
  end

  def self.make_egg(species, form, following = nil)
    egg = ZDraw.forcing([species, form]) { PokeBattle_Pokemon.new(species, EGGINITIALLEVEL, $Trainer) }
    ZDraw.set_form(egg, form)
    egg.z_next_eggs = following
    egg
  end

  def self.give_egg(option, text)
    egg = make_egg(option[1], option[2], option[3])
    return nil unless egg.species == option[1] && egg.form == option[2]
    Kernel.pbMessage(_INTL(EGG_GOT, $Trainer.name))
    generate_egg(egg, text)
    option
  end

  def self.generate_egg(egg, text)
    send(:pbGenerateEgg, egg, text)
    steps = ZPackage.settings[EGG_STEPS]
    egg.eggsteps = steps if steps.is_a?(Integer) && steps > 0
    ZPackage.log("egg given to hatch in #{egg.eggsteps} steps")
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_gym_rewards, :z_league_won, :z_league_rewards, :z_rewards_handing)
    Scene_Map.class_eval do
      alias_method :z_rewards_create_spritesets, :createSpritesets
      def createSpritesets
        ZRewards.redrawn
        z_rewards_create_spritesets
      end
    end
    Events.onMapUpdate += proc { |_sender, _e| ZRewards.map_update if ZRewards.settled? }
  end
end
