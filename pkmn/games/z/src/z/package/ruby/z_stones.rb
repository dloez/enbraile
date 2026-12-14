module ZStones
  PLACED = ["PIDGEOTITA", "FLORGESITA", "CENTISKORCHITA", "COALOSSALITA", "MACHAMPITA", "MANECTRITA",
            "GLALIEITA", "AMPHAROSITA", "LAPRASITA", "ABOMASNOWITA", "ALAKAZAMITA", "GENGARITA",
            "BEEDRILLITA", "CAMERUPTITA", "KANGASKHANITA", "HOUNDOOMITA", "GYARADOSITA", "BUTTERFREEITA",
            "TOXTRICITITA", "SLOWBRITA", "AGGRONITA", "STEELIXITA", "KINGLERITA", "SABLEYITA",
            "DREDNAWITA", "AERODACTYLITA", "LOPUNNYTE", "FLAPPLETUNITA", "ABSOLITA", "HERACROSSITA",
            "PINSIRITA", "SHARPEDITA", "CORVIKNIGHTITA", "COPPERAJITA", "SCIZORITA", "ORBEETLEITA",
            "LUCARITA", "LUCARIONITEZ", "ZYGARDITA", "MAGEARNITE", "GRENINJITAASH", "GRIMMSNARLITA",
            "CHESNAUGHTITA", "DELPHOXITA", "GRENINJITA"]

  MEGA_EVOLUTION = "megaEvolution"

  @stones = []
  @placed = []

  def self.placed
    @placed
  end

  def self.stones
    @stones
  end

  def self.install
    ZOfficialData::MEGA_STONES.each do |stone, species, form|
      @stones.push([ZOfficial.constant(PBItems, stone), ZOfficial.constant(PBSpecies, species), form])
    end
    @stones.sort!
    PLACED.each { |name| @placed.push(ZOfficial.constant(PBItems, name)) }
    install_hooks
    ZPackage.log("placed stones ready: #{@placed.size} placed, #{pool.size} stones in the pool")
  end

  def self.on?
    ZPackage.applied? && $PokemonGlobal.z_placed_stones.is_a?(Hash)
  end

  def self.mega_off?
    ZPackage.applied? && ZPackage.settings[MEGA_EVOLUTION] == false
  end

  def self.pool
    cap = ZDraw.catch_max
    catchable = {}
    ZDraw.draws.each { |species, _form, total, last| catchable[species] = true if total <= cap && last <= cap }
    @stones.select { |_stone, species, _form| catchable[species] }.map { |stone, _species, _form| stone }.uniq.sort
  end

  def self.roll(with_seed = ZDraw.seed)
    left = pool
    rolled = {}
    @placed.each_with_index do |original, index|
      rolled[original] = left.empty? ? nil : left.delete_at(ZDraw.number([ZDraw::STONE, index], left.size, with_seed))
    end
    rolled
  end

  def self.new_game_roll
    unless ZPackage.settings["rollPlacedStones"] == true
      ZPackage.log("placed stones kept as Z places them: rollPlacedStones off")
      return nil
    end
    rolled = roll
    ZPackage.log("placed stones rolled: #{rolled.values.compact.size} of #{@placed.size} from a pool of #{pool.size}")
    rolled
  end

  def self.item_id(item)
    item.is_a?(String) || item.is_a?(Symbol) ? getID(PBItems, item) : item
  end

  def self.placed_item(item)
    return item unless on?
    original = item_id(item)
    table = $PokemonGlobal.z_placed_stones
    return item unless table.key?(original)
    rolled = table[original] || RandomizedChallenge.random_item(false, true)
    ZPackage.log("placed stone #{getConstantName(PBItems, original)} rolled as #{getConstantName(PBItems, rolled)}")
    rolled
  end

  def self.stored(item)
    item = item_id(item)
    return unless ZPackage.applied? && ZDraw.mega_stone?(item)
    obtained = ($PokemonGlobal.z_stones_obtained ||= [])
    return if obtained.include?(item)
    obtained.push(item)
    ZSync.mega_stone(item)
    ZAutosave.event(ZAutosave::MEGA)
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_placed_stones, :z_stones_obtained)
    PokeBattle_Battle.class_eval do
      alias_method :z_stones_can_mega_evolve?, :pbCanMegaEvolve?
      def pbCanMegaEvolve?(index)
        return false if ZStones.mega_off?
        z_stones_can_mega_evolve?(index)
      end
    end
    PokemonBag.class_eval do
      alias_method :z_stones_store_item, :pbStoreItem
      def pbStoreItem(item, qty = 1)
        stored = z_stones_store_item(item, qty)
        ZStones.stored(item) if stored
        stored
      end
    end
    class << Kernel
      alias_method :z_stones_item_ball, :pbItemBall
      def pbItemBall(item, quantity = 1)
        z_stones_item_ball(ZStones.placed_item(item), quantity)
      end
    end
  end
end
