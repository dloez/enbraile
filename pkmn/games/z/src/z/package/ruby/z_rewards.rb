module ZRewards
  EGG_PLUS = "eggPlus"
  MEGA_STONE = "megaStone"
  SETA_AND_MINT = "setaAndMint"
  NORMAL_EGG = "egg"
  NOTHING = "nothing"
  REWARDS = "gymRewards"
  MEGA_FROM = "megaRewardFrom"
  SETA = "TINYMUSHROOM"
  EGG_PART = 0
  STONE_PART = 1
  PARTY_SIZE = 6

  WHICH = "¡Has superado el gimnasio {1}! Elige tu recompensa."
  EGG_PLUS_CHOICE = "Un Huevo+"
  EGG_CHOICE = "Un huevo"
  STONE_CHOICE = "Una megapiedra"
  SETA_CHOICE = "Una Mini Seta y una menta"
  CONFIRM = "¿Eliges {1}? No podrás cambiar de recompensa."
  WHICH_MINT = "¿Qué menta quieres?"
  BACK = "Volver"
  EGG_TEXT = "Recompensa del gimnasio {1}."
  EGG_GOT = "¡{1} ha recibido un huevo!"
  NO_ROOM = "No tienes espacio en la Mochila."

  @mints = []

  def self.install
    @mints = ZShops::MINTS.map { |name| ZOfficial.constant(PBItems, name) }
    @seta = ZOfficial.constant(PBItems, SETA)
    install_hooks
    ZPackage.log("gym rewards ready: #{@mints.size} mints, #{ZStones.pool.size} stones in the pool")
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

  def self.offered
    kinds = ZPackage.settings[REWARDS]
    kinds.is_a?(Array) ? kinds : []
  end

  def self.slice(gym)
    low, high = ZDraw.window(gym)
    before = ZDraw.window(gym - 1)[1]
    high > before ? [[low, before + 1].max, high] : nil
  end

  def self.egg_forms(low, high)
    ZDraw.forms_in(low, high, ZDraw.catch_max, proc { |species| $Trainer.owned[species] == true })
  end

  def self.egg_pick(gym)
    range = slice(gym)
    forms = range ? egg_forms(range[0], range[1]) : {}
    kind = EGG_PLUS
    if forms.empty?
      kind = NORMAL_EGG
      low, high = ZDraw.window(gym)
      forms = egg_forms(low, high)
    end
    return nil if forms.empty?
    species, form = ZDraw.pick_from(forms.keys.sort, forms, [ZDraw::REWARD, gym, EGG_PART])
    [kind, species, form]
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

  def self.options(gym)
    kinds = offered
    found = []
    if kinds.include?(EGG_PLUS) && room_for_egg?
      egg = egg_pick(gym)
      found.push(egg) if egg
    end
    from = ZPackage.settings[MEGA_FROM]
    if kinds.include?(MEGA_STONE) && from.is_a?(Integer) && gym >= from
      stone = stone_pick(gym)
      found.push([MEGA_STONE, stone]) if stone
    end
    found.push([SETA_AND_MINT]) if kinds.include?(SETA_AND_MINT)
    found
  end

  def self.label(option)
    case option[0]
    when EGG_PLUS then _INTL(EGG_PLUS_CHOICE)
    when NORMAL_EGG then _INTL(EGG_CHOICE)
    when MEGA_STONE then _INTL(STONE_CHOICE)
    else _INTL(SETA_CHOICE)
    end
  end

  def self.describe(granted)
    case granted[0]
    when EGG_PLUS, NORMAL_EGG then "#{granted[0]} #{getConstantName(PBSpecies, granted[1])} form #{granted[2]}"
    when MEGA_STONE then "#{granted[0]} #{getConstantName(PBItems, granted[1])}"
    when SETA_AND_MINT then granted[1] ? "#{granted[0]} #{getConstantName(PBItems, granted[1])}" : granted[0]
    else granted[0].to_s
    end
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
    case option[0]
    when EGG_PLUS, NORMAL_EGG then give_egg(gym, option)
    when MEGA_STONE then give_items([option[1]]) ? option : nil
    else
      mint = choose_mint
      mint && give_items([@seta, mint]) ? [SETA_AND_MINT, mint] : nil
    end
  end

  def self.give_items(items)
    unless items.all? { |item| $PokemonBag.pbCanStore?(item) }
      Kernel.pbMessage(_INTL(NO_ROOM))
      return false
    end
    items.each { |item| Kernel.pbReceiveItem(item) }
    true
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
