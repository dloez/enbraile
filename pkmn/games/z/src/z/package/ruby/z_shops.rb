module ZShops
  MEDICINE_POCKET = 2
  STONE_POCKET = 6
  BATTLE_POCKET = 7
  ON_A_POKEMON_IN_BATTLE = 1
  MINTS = ["LONELYMINT", "ADAMANTMINT", "NAUGHTYMINT", "BRAVEMINT", "BOLDMINT", "IMPISHMINT", "LAXMINT",
           "RELAXEDMINT", "MODESTMINT", "MILDMINT", "RASHMINT", "QUIETMINT", "CALMMINT", "GENTLEMINT",
           "CAREFULMINT", "SASSYMINT", "TIMIDMINT", "HASTYMINT", "JOLLYMINT", "NAIVEMINT", "SERIOUSMINT"]
  OUTSIDE_RULES = ["EMBRIONM"]
  COMPETITIVE = ["BUGGEM", "DARKGEM", "DRAGONGEM", "ELECTRICGEM", "FIGHTINGGEM", "FIREGEM", "FLYINGGEM",
                 "GHOSTGEM", "GRASSGEM", "GROUNDGEM", "ICEGEM", "NORMALGEM", "POISONGEM", "PSYCHICGEM",
                 "ROCKGEM", "STEELGEM", "WATERGEM",
                 "AIRBALLOON", "ASSAULTVEST", "BIGROOT", "BRIGHTPOWDER", "CHOICEBAND", "CHOICESCARF",
                 "CHOICESPECS", "CORAZAASALTO", "EJECTBUTTON", "EVIOLITE", "EXPERTBELT", "FLAMEORB",
                 "FOCUSSASH", "KINGSROCK", "LEFTOVERS", "LIFEORB", "MENTALHERB", "MUSCLEBAND", "POWERHERB",
                 "QUICKCLAW", "RAZORCLAW", "RAZORFANG", "REDCARD", "ROCKYHELMET", "SCOPELENS", "TOXICORB",
                 "WEAKNESSPOLICY", "WHITEHERB", "WIDELENS", "WISEGLASSES", "ZOOMLENS",
                 "FULLINCENSE", "LAXINCENSE", "LUCKINCENSE", "ODDINCENSE", "PUREINCENSE", "ROCKINCENSE",
                 "ROSEINCENSE", "SEAINCENSE", "WAVEINCENSE",
                 "BABIRIBERRY", "CHARTIBERRY", "CHILANBERRY", "CHOPLEBERRY", "COBABERRY", "COLBURBERRY",
                 "HABANBERRY", "KASIBBERRY", "KEBIABERRY", "OCCABERRY", "PASSHOBERRY", "PAYAPABERRY", "RINDOBERRY",
                 "SHUCABERRY", "TANGABERRY", "WACANBERRY", "YACHEBERRY"]
  ONE_EACH = "oneCompetitiveEach"
  MART_BANS = "martBans"
  CRAFTING_BANS = "craftingBans"
  LEAGUE_STONE = "leagueStone"
  GIFT_KINDS = ["shinyPotion", "ivEvItems"]
  GIFTS_KEPT_ON = [11, 14, 17, 20, 22]
  GIFTS_ASKED_FOR = ["FRESHWATER", "LEMONADE"]

  PRIZE_MAPS = [405, 429]
  ITEM_CALL = /pbItemBall\(\s*(?:PBItems::|:)(\w+)/
  TILE_MAP = 264
  TILE_EVENT = 6
  TILE_SWITCH = [457, 457, 0]
  LEAGUE_MAP = 486
  LEAGUE_EVENT = 5
  LEAGUE_MENU = "Curar Pokémon"
  LEAGUE_CHOICE = "Comprar megapiedra"
  LEAGUE_SCRIPT = "ZShops.buy_league_stone"
  CRAFTED_ON_THE_SPOT = { "POLVOEXPLOSIVO" => 3, "HACHAENDEBLE" => 10, "LLAVEMERCURICA" => 11 }
  CAFES = [[177, 8], [179, 4], [395, 8]]
  CAFE_GIVES = /pbReceiveItem\(:CREPE\)/
  CAFE_SOLD = "Ya te llevaste tu crêpe. Solo vendemos una por cliente."
  CAFE_SWITCH = "A"
  LOTTERY = [162, 18]
  LOTTERY_SWITCH = "C"
  LOTTERY_PENDING = "B"
  LOTTERY_DRAW = "pbSetLotteryNumber(1)"
  LOTTERY_GIVES = "Kernel.pbReceiveItem(PBItems::ULTRABALL)"
  LOTTERY_OFFER = "¿Quieres participar en nuestro sorteo? Solo hay un cupón por persona, ¡y siempre tiene premio!"
  LOTTERY_ASK = "¿Quieres revisar tu cupón? Es gratis."
  LOTTERY_NUMBER = "El número del cupón es \\v[1]."
  LOTTERY_WON = "¡Felicidades! ¡Has ganado un premio!"
  LOTTERY_LATER = "Oh, ya veo.\nPor favor, vuelve a visitarnos."
  LOTTERY_OVER = "Ya recogiste el premio de tu cupón. Solo hay uno por persona."
  SET_SELF_SWITCH = 123
  TURN_ON = 0
  GATE_MAP = 136
  GATE_EVENT = 9
  GATE_ITEM = "POLVOEXPLOSIVO"
  GATE_INGREDIENTS = ["BRASACANDENTE", "POLVOBRILLANTE"]
  GATE_RECIPE = CRAFTED_ON_THE_SPOT[GATE_ITEM]
  GATE_USES = /pb(?:Quantity|DeleteItem)\((?:PBItems::|:)POLVOEXPLOSIVO\b/
  GATE_PUSH = "La roca está tan agrietada que cedería con un buen empujón. ¿Empujarla?"
  SHOW_TEXT = 101
  CONDITION = 111
  ON_VARIABLE = 1
  AT_LEAST = 1
  ON_SCRIPT = 12
  SHOW_CHOICES = 102
  WHEN = 402
  BRANCH_END = 404
  SCRIPT = 355
  BLANK = 0
  NEVER = -1

  WHICH_STONE = "¿Qué megapiedra quieres? Solo podrás comprar una."
  STONE_CHOICE = "{1}, ${2}"
  NOTHING = "Nada"
  CONFIRM = "{1} es una buena elección.\r\nTe costará ${2}. ¿De acuerdo?"
  NO_MONEY = "No tienes el dinero suficiente."
  NO_ROOM = "No tienes espacio en la Mochila."
  BOUGHT = "¡Aquí tienes!\r\n¡Gracias!"

  @mart_kinds = {}
  @crafting_kinds = {}
  @mints = {}
  @iv_ev = {}
  @named = {}
  @crafted = {}
  @asked_for = {}
  @competitive = {}
  @buying = false

  def self.mart_kinds
    build_kinds if @mart_kinds.empty?
    @mart_kinds
  end

  def self.crafting_kinds
    build_kinds if @crafting_kinds.empty?
    @crafting_kinds
  end

  def self.install
    @mints = ids(MINTS)
    @iv_ev = ids(ZRandom::VITAMINS)
    @iv_ev.update(ids(ZRandom::IV_EV_ITEMS))
    kept_out = {}
    ZRandom::KEPT_OUT.each { |names| kept_out.update(ids(names)) }
    @named = { "vitamins" => kept_out, "shinyPotion" => ids(ZRandom::SHINY_POTION),
               "outsideRules" => ids(OUTSIDE_RULES) }
    @competitive = ids(COMPETITIVE)
    @crafted = ids(CRAFTED_ON_THE_SPOT.keys)
    @asked_for = ids(GIFTS_ASKED_FOR)
    install_hooks
    ZPackage.log("shops ready: #{MINTS.size} mints, #{@iv_ev.size} IV and EV items, " \
                 "#{@named['outsideRules'].size} items outside the rules, #{@competitive.size} competitive items named")
  end

  def self.build_kinds
    healing, battle, stones = pocket_kinds
    @mart_kinds = { "healing" => healing, "battleItems" => battle, "vitamins" => @named["vitamins"],
                    "mints" => @mints, "megaStones" => stones }
    @crafting_kinds = { "shinyPotion" => @named["shinyPotion"], "ivEvItems" => @iv_ev,
                        "outsideRules" => @named["outsideRules"], "mints" => @mints, "megaStones" => stones }
    ZPackage.log("shop kinds built: " + @mart_kinds.map { |kind, items| "#{kind} #{items.size}" }.join(", ") +
                 " in marts; " + @crafting_kinds.map { |kind, items| "#{kind} #{items.size}" }.join(", ") +
                 " in crafting, prizes and gifts")
  end

  def self.ids(names)
    table = {}
    names.each { |name| table[ZOfficial.constant(PBItems, name)] = true }
    table
  end

  def self.pocket_kinds
    healing = {}
    battle = {}
    stones = {}
    1.upto(PBItems.maxValue) do |item|
      next unless $ItemData[item]
      pocket = pbGetPocket(item)
      healing[item] = true if pocket == MEDICINE_POCKET && $ItemData[item][ITEMBATTLEUSE] == ON_A_POKEMON_IN_BATTLE
      battle[item] = true if pocket == BATTLE_POCKET
      stones[item] = true if pbIsMegaStone?(item) || (pocket == STONE_POCKET && !pbIsMail?(item))
    end
    [healing, battle, stones]
  end

  def self.on?
    ZPackage.applied?
  end

  def self.item_id(item)
    item.is_a?(String) || item.is_a?(Symbol) ? getID(PBItems, item) : item
  end

  def self.banned_kinds(setting)
    kinds = ZPackage.settings[setting]
    kinds.is_a?(Array) ? kinds : []
  end

  def self.banned?(item, setting, table, only = nil)
    return false unless on?
    id = item_id(item)
    banned_kinds(setting).any? { |kind| (only.nil? || only.include?(kind)) && table[kind] && table[kind][id] }
  end

  def self.mart_banned?(item)
    banned?(item, MART_BANS, mart_kinds)
  end

  def self.crafting_banned?(item)
    banned?(item, CRAFTING_BANS, crafting_kinds)
  end

  def self.gift_banned?(item)
    banned?(item, CRAFTING_BANS, crafting_kinds, GIFT_KINDS)
  end

  def self.name(item)
    getConstantName(PBItems, item_id(item))
  rescue Exception
    item.to_s
  end

  def self.competitive
    @competitive
  end

  def self.bought
    $PokemonGlobal.z_bought ||= {}
  end

  def self.one_each?
    on? && ZPackage.settings[ONE_EACH] == true
  end

  def self.sold_out?(item)
    id = item_id(item)
    one_each? && @competitive[id] == true && bought[id].to_i > 0
  end

  def self.buying
    @buying = true
    yield
  ensure
    @buying = false
  end

  def self.count_bought(item, change)
    return unless @buying && on?
    id = item_id(item)
    bought[id] = bought[id].to_i + change
    ZPackage.log("bought #{name(id)}: #{bought[id]} in all") if change > 0 && @competitive[id]
  end

  def self.buy_limit(item, maximum)
    one_each? && @competitive[item_id(item)] == true && maximum > 1 ? 1 : maximum
  end

  def self.prune(stock)
    return unless stock.is_a?(Array)
    gone = stock.select { |item| sold_out?(item) }
    return if gone.empty?
    stock.reject! { |item| sold_out?(item) }
    ZPackage.log("sold out for this save: #{gone.map { |item| name(item) }.join(', ')}")
  end

  def self.mart_stock(stock)
    return stock unless on?
    kept = stock.reject { |item| mart_banned?(item) || sold_out?(item) }
    ZPackage.log("mart stock held to the rules: #{stock.size - kept.size} of #{stock.size} items out") if kept.size < stock.size
    kept
  end

  def self.recipes(stock)
    return stock unless on?
    kept = stock.reject { |entry| crafting_banned?(entry[0]) || ZRandom.amulet?(entry[0]) }
    ZPackage.log("crafting held to the rules: #{stock.size - kept.size} of #{stock.size} recipes out") if kept.size < stock.size
    kept
  end

  def self.crafted?(item)
    on? && @crafted[item_id(item)] == true
  end

  def self.received_item(item)
    return item if ZRewards.receiving? || !(gift_banned?(item) || story_gift?(item))
    given = item_id(RandomizedChallenge.determine_random_item(item_id(item)))
    ZPackage.log("received #{name(item)} given as #{name(given)}") if given != item_id(item)
    given
  end

  def self.story_gift?(item)
    on? && random_items_enabled? && pbMapInterpreterRunning? && !ZNests.prize? &&
      !GIFTS_KEPT_ON.include?(map_id) && !@asked_for[item_id(item)] && !crafting_kinds["megaStones"][item_id(item)]
  end

  def self.map_id
    $game_map ? $game_map.map_id : 0
  end

  def self.choice_at(list)
    list.index { |command| command.code == SHOW_CHOICES }
  end

  def self.branches(list, at)
    indent = list[at].indent
    found = []
    (at + 1).upto(list.size - 1) do |index|
      command = list[index]
      next unless command.indent == indent
      break if command.code == BRANCH_END
      found.push(index) if command.code == WHEN
    end
    found
  end

  def self.branch_item(list, from, upto)
    (from + 1).upto(upto - 1) do |index|
      command = list[index]
      next unless command.code == SCRIPT && command.parameters[0].to_s =~ ITEM_CALL
      return getID(PBItems, $1)
    end
    nil
  end

  def self.command(code, indent, parameters)
    RPG::EventCommand.new(code, indent, parameters)
  end

  def self.cancel_after(cancel, kept)
    return cancel unless cancel.is_a?(Integer) && cancel > 0
    index = kept.index(cancel - 1)
    index.nil? ? cancel : index + 1
  end

  def self.prize_list(list)
    at = choice_at(list)
    return list if at.nil?
    whens = branches(list, at)
    return list if whens.empty?
    ends = whens[1, whens.size - 1].dup
    ends.push(list.size)
    removed = {}
    whens.each_with_index do |index, number|
      item = branch_item(list, index, ends[number])
      removed[list[index].parameters[0]] = name(item) if item && crafting_banned?(item)
    end
    return list if removed.empty?
    choices = list[at].parameters[0]
    kept = (0...choices.size).reject { |index| removed.has_key?(index) }
    rewritten = list.dup
    rewritten[at] = command(SHOW_CHOICES, list[at].indent,
                            [kept.map { |index| choices[index] }, cancel_after(list[at].parameters[1], kept)])
    whens.each do |index|
      old = list[index].parameters[0]
      number = kept.index(old)
      rewritten[index] = command(WHEN, list[index].indent, [number.nil? ? NEVER : number, list[index].parameters[1]])
    end
    ZPackage.log("prizes held to the rules on map #{map_id}: #{removed.values.join(', ')} out")
    rewritten
  end

  def self.league_stone_open?
    on? && ZPackage.settings[LEAGUE_STONE] == true && $PokemonGlobal.z_league_stone.nil?
  end

  def self.league_list(list)
    at = choice_at(list)
    return list if at.nil? || list[at].parameters[0][0] != LEAGUE_MENU
    whens = branches(list, at)
    choices = list[at].parameters[0]
    last = whens.find { |index| list[index].parameters[0] == choices.size - 1 }
    return list if last.nil?
    indent = list[at].indent
    added = [command(WHEN, indent, [choices.size - 1, LEAGUE_CHOICE]),
             command(SCRIPT, indent + 1, [LEAGUE_SCRIPT]),
             command(BLANK, indent + 1, [])]
    rewritten = []
    list.each_with_index do |entry, index|
      if index == at
        shown = choices[0, choices.size - 1].dup
        shown.push(LEAGUE_CHOICE)
        shown.push(choices[-1])
        rewritten.push(command(SHOW_CHOICES, indent, [shown, entry.parameters[1]]))
      elsif index == last
        added.each { |extra| rewritten.push(extra) }
        rewritten.push(command(WHEN, indent, [choices.size, entry.parameters[1]]))
      else
        rewritten.push(entry)
      end
    end
    rewritten
  end

  def self.tile?(event_id, list)
    map_id == TILE_MAP && event_id == TILE_EVENT &&
      list.any? { |entry| entry.code == 121 && entry.parameters == TILE_SWITCH }
  end

  def self.cafe?(event_id)
    CAFES.include?([map_id, event_id])
  end

  def self.cafe_list(list, event_id)
    if $game_self_switches[[map_id, event_id, CAFE_SWITCH]]
      ZPackage.log("crepe of map #{map_id} sold out: bought once")
      return [command(SHOW_TEXT, 0, [_INTL(CAFE_SOLD)]), command(BLANK, 0, [])]
    end
    sold = []
    list.each do |entry|
      sold.push(entry)
      next unless entry.code == SCRIPT && entry.parameters[0].to_s =~ CAFE_GIVES
      sold.push(command(SET_SELF_SWITCH, entry.indent, [CAFE_SWITCH, TURN_ON]))
    end
    sold
  end

  def self.lottery_on?(letter)
    $game_self_switches[[LOTTERY[0], LOTTERY[1], letter]] == true
  end

  def self.lottery?(event_id, list)
    LOTTERY == [map_id, event_id] && list[0] && list[0].code == SHOW_TEXT &&
      !lottery_on?(LOTTERY_PENDING)
  end

  def self.lottery_list(list)
    if lottery_on?(LOTTERY_SWITCH)
      ZPackage.log("lottery over: its prize was given")
      return [command(SHOW_TEXT, 0, [_INTL(LOTTERY_OVER)]), command(BLANK, 0, [])]
    end
    return list unless list.any? { |entry| entry.code == SCRIPT && entry.parameters[0].to_s == LOTTERY_DRAW }
    [command(SHOW_TEXT, 0, [_INTL(LOTTERY_OFFER)]),
     command(SHOW_TEXT, 0, [_INTL(LOTTERY_ASK)]),
     command(SHOW_CHOICES, 0, [["Sí", "No"], 2]),
     command(WHEN, 0, [0, "Sí"]),
     command(SCRIPT, 1, [LOTTERY_DRAW]),
     command(SHOW_TEXT, 1, [_INTL(LOTTERY_NUMBER)]),
     command(SHOW_TEXT, 1, [_INTL(LOTTERY_WON)]),
     command(SCRIPT, 1, [LOTTERY_GIVES]),
     command(SET_SELF_SWITCH, 1, [LOTTERY_SWITCH, TURN_ON]),
     command(BLANK, 1, []),
     command(WHEN, 0, [1, "No"]),
     command(SHOW_TEXT, 1, [_INTL(LOTTERY_LATER)]),
     command(BLANK, 1, []),
     command(BRANCH_END, 0, []),
     command(BLANK, 0, [])]
  end

  def self.gate_rock?(event_id, list)
    map_id == GATE_MAP && event_id == GATE_EVENT &&
      list.any? { |entry| entry.code == CONDITION && entry.parameters[1].to_s =~ GATE_USES }
  end

  def self.holds?(name)
    $PokemonBag.pbQuantity(item_id(name.to_sym)) > 0
  end

  def self.gate_passable?
    holds?(GATE_ITEM) ||
      ($game_variables[RECETAS_CRAFTEO] >= GATE_RECIPE && GATE_INGREDIENTS.all? { |name| holds?(name) })
  end

  def self.gate_list(list)
    return list if gate_passable?
    asked = false
    ZPackage.log("gate rock gives way to a push: no #{GATE_ITEM} and none to be made")
    list.map do |entry|
      if entry.code == CONDITION && entry.parameters[1].to_s =~ GATE_USES
        asked = true
        command(CONDITION, entry.indent, [ON_SCRIPT, "true"])
      elsif entry.code == SHOW_TEXT && asked
        asked = false
        command(SHOW_TEXT, entry.indent, [GATE_PUSH])
      elsif entry.code == SCRIPT && entry.parameters[0].to_s =~ GATE_USES
        command(BLANK, entry.indent, [])
      else
        entry
      end
    end
  end

  def self.recipe_condition?(entry)
    entry.code == CONDITION && entry.parameters[0] == ON_VARIABLE && entry.parameters[1] == RECETAS_CRAFTEO &&
      entry.parameters[2] == 0 && entry.parameters[4] == AT_LEAST
  end

  def self.spot_recipe(list)
    return nil unless list.any? { |entry| recipe_condition?(entry) }
    list.each do |entry|
      next unless entry.code == SCRIPT && entry.parameters[0].to_s =~ ITEM_CALL
      recipe = CRAFTED_ON_THE_SPOT[$1]
      return recipe if recipe
    end
    nil
  end

  def self.spot_list(list, recipe)
    list.map do |entry|
      next entry unless recipe_condition?(entry) && entry.parameters[3] != recipe
      ZPackage.log("craft on the spot offered from recipe #{recipe}, not #{entry.parameters[3]}")
      command(CONDITION, entry.indent, [ON_VARIABLE, RECETAS_CRAFTEO, 0, recipe, AT_LEAST])
    end
  end

  def self.event_list(list, event_id)
    return list unless on? && list.is_a?(Array) && $game_map
    if PRIZE_MAPS.include?(map_id)
      prize_list(list)
    elsif map_id == LEAGUE_MAP && event_id == LEAGUE_EVENT && league_stone_open?
      league_list(list)
    elsif cafe?(event_id)
      cafe_list(list, event_id)
    elsif lottery?(event_id, list)
      lottery_list(list)
    elsif gate_rock?(event_id, list)
      gate_list(list)
    elsif (recipe = spot_recipe(list))
      spot_list(list, recipe)
    elsif tile?(event_id, list) && banned_kinds(CRAFTING_BANS).include?("shinyPotion")
      ZPackage.log("Torre Oscura's tile does nothing: shinyPotion banned")
      [command(BLANK, 0, [])]
    else
      list
    end
  end

  def self.league_stones
    ZStones.pool.sort_by { |stone| PBItems.getName(stone) }
  end

  def self.price(item)
    $ItemData[item][ITEMPRICE]
  end

  def self.buy_league_stone
    return unless league_stone_open?
    stones = league_stones
    commands = stones.map { |stone| _INTL(STONE_CHOICE, PBItems.getName(stone), price(stone)) }
    commands.push(_INTL(NOTHING))
    chosen = Kernel.pbMessage(_INTL(WHICH_STONE), commands, commands.size)
    return if chosen < 0 || chosen >= stones.size
    stone = stones[chosen]
    cost = price(stone)
    return unless Kernel.pbConfirmMessage(_INTL(CONFIRM, PBItems.getName(stone), cost))
    if $Trainer.money < cost
      Kernel.pbMessage(_INTL(NO_MONEY))
      return
    end
    unless $PokemonBag.pbStoreItem(stone)
      Kernel.pbMessage(_INTL(NO_ROOM))
      return
    end
    $Trainer.money -= cost
    $PokemonGlobal.z_league_stone = stone
    ZPackage.log("league stone bought: #{name(stone)} for #{cost}")
    Kernel.pbMessage(_INTL(BOUGHT))
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_league_stone)
    PokemonGlobalMetadata.send(:attr_accessor, :z_bought)
    PokemonMartScreen.class_eval do
      alias_method :z_shops_buy_screen, :pbBuyScreen
      def pbBuyScreen
        ZShops.buying { z_shops_buy_screen }
      end
    end
    PokemonMartAdapter.class_eval do
      alias_method :z_shops_add_item, :addItem
      def addItem(item)
        added = z_shops_add_item(item)
        ZShops.count_bought(item, 1) if added
        added
      end

      alias_method :z_shops_remove_item, :removeItem
      def removeItem(item)
        removed = z_shops_remove_item(item)
        ZShops.count_bought(item, -1) if removed
        removed
      end
    end
    PokemonMartScene.class_eval do
      alias_method :z_shops_choose_buy_item, :pbChooseBuyItem
      def pbChooseBuyItem
        ZShops.prune(@stock)
        z_shops_choose_buy_item
      end

      alias_method :z_shops_choose_number, :pbChooseNumber
      def pbChooseNumber(helptext, item, maximum)
        z_shops_choose_number(helptext, item, @buying ? ZShops.buy_limit(item, maximum) : maximum)
      end
    end
    Interpreter.class_eval do
      alias_method :z_shops_setup, :setup
      def setup(list, event_id, map_id = nil)
        z_shops_setup(ZShops.event_list(list, event_id), event_id, map_id)
      end
    end
    Object.class_eval do
      alias_method :z_shops_pokemon_mart, :pbPokemonMart
      def pbPokemonMart(stock, *rest)
        z_shops_pokemon_mart(ZShops.mart_stock(stock), *rest)
      end
      private :pbPokemonMart, :z_shops_pokemon_mart
    end
    ItemCraft_Screen.class_eval do
      alias_method :z_shops_initialize, :initialize
      def initialize(scene, stock)
        z_shops_initialize(scene, ZShops.recipes(stock))
      end
    end
    class << RandomizedChallenge
      alias_method :z_shops_unrandomizable_item?, :unrandomizable_item?
      def unrandomizable_item?(item)
        ZShops.crafted?(item) || z_shops_unrandomizable_item?(item)
      end
    end
    class << Kernel
      alias_method :z_shops_receive_item, :pbReceiveItem
      def pbReceiveItem(item, quantity = 1)
        z_shops_receive_item(ZShops.received_item(item), quantity)
      end
    end
  end
end
