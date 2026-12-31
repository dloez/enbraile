module ZTrainers
  FROM = "trainersFrom"
  RANDOM = "trainerRandomMoves"
  OWN_ODDS = "trainerOwnTypeOdds"
  LOW_POWER = "trainerLowPower"
  LOW_UNTIL = "trainerLowPowerUntil"
  NO_WEAK_FROM = "trainerNoWeakFrom"
  OWN_ATTACKS = { :trainer => "trainerOwnType", :boss => "bossOwnType", :finale => "finaleOwnType" }
  BOSSES = "miniBosses"
  LEADER = /\ALIDER\d+R?\z/
  PLAYER_COPY = "Doppelganger"
  KEY = "trainer moves"
  SLOTS = 4
  ATTACK_POWER = 10
  NEVER = [
    "DRAGONRAGE", "CHATTERI", "DIG", "STRUGGLE", "SONICBOOM", "TELEPORT"
  ]
  WEAK = [
    "BUGBITE", "STRINGSHOT", "BITE", "FAINTATTACK", "PURSUIT", "BEATUP", "QUASH", "DRAGONBREATH", "TWISTER",
    "DRAGONRAGE", "SPARK", "SHOCKWAVE", "THUNDERSHOCK", "KARATECHOP", "ROCKSMASH", "DOUBLEKICK", "FLAMEWHEEL",
    "EMBER", "CHATTERI", "WINGATTACK", "GUST", "PECK", "OMINOUSWIND", "ASTONISH", "LICK", "MAGICALLEAF",
    "MEGADRAIN", "VINEWHIP", "ABSORB", "INGRAIN", "WORRYSEED", "DIG", "BONECLUB", "MUDSHOT", "MUDSLAP",
    "MUDSPORT", "SANDATTACK", "POWDERSNOW", "HORNATTACK", "STOMP", "COVET", "ROUND", "SWIFT", "VICEGRIP",
    "STRUGGLE", "TACKLE", "ECHOEDVOICE", "FALSESWIPE", "PAYDAY", "POUND", "SCRATCH", "SNORE", "RAGE",
    "COMETPUNCH", "FURYSWIPES", "BIND", "DOUBLESLAP", "FURYATTACK", "WRAP", "CONSTRICT", "SONICBOOM", "SPITUP",
    "AFTERYOU", "CAMOUFLAGE", "DEFENSECURL", "DOUBLETEAM", "FLASH", "GROWL", "HARDEN", "HOWL", "LEER", "MIMIC",
    "RECYCLE", "SHARPEN", "SING", "SMOKESCREEN", "SUPERSONIC", "SWALLOW", "TAILWHIP", "WORKUP", "SLUDGE",
    "POISONTAIL", "ACID", "SMOG", "POISONSTING", "POISONGAS", "PSYBEAM", "CONFUSION", "ALLYSWITCH", "GUARDSWAP",
    "HEALPULSE", "IMPRISON", "KINESIS", "MAGICROOM", "MEDITATE", "POWERSWAP", "TELEKINESIS", "TELEPORT",
    "ROCKTHROW", "SMACKDOWN", "MIRRORSHOT", "MAGNETBOMB", "METALCLAW", "BUBBLEBEAM", "WATERPULSE", "WATERGUN",
    "CLAMP", "BUBBLE", "WATERSPORT", "WITHDRAW", "DISARMINGVOICE", "FAIRYWIND", "CONFIDE", "BURNUP"
  ]

  @never = {}
  @weak = {}
  @pools = {}

  def self.install
    NEVER.each { |name| @never[ZOfficial.constant(PBMoves, name)] = true }
    WEAK.each { |name| @weak[ZOfficial.constant(PBMoves, name)] = true }
    install_hooks
    ZPackage.log("trainers ready: #{@weak.size} weak moves, #{@never.size} never drawn")
  end

  def self.setting(name)
    ZPackage.settings[name]
  end

  def self.reached?(badges = ZDraw.badges)
    ZPackage.applied? && badges >= setting(FROM)
  end

  def self.type_name(trainerid)
    trainerid.is_a?(Integer) ? getConstantName(PBTrainers, trainerid) : trainerid.to_s
  end

  def self.tier(type)
    return :finale if ZSync::LEAGUE_FIGHTS.include?(type)
    return :boss if type =~ LEADER || setting(BOSSES).include?(type)
    :trainer
  end

  def self.pool(level)
    low = level <= setting(LOW_UNTIL) ? setting(LOW_POWER) : nil
    strong = level >= setting(NO_WEAK_FROM)
    @pools[[low, strong]] ||= ZOfficial.moves.keys.sort.select do |move|
      ZRandom.drawable_move?(move) && !@never[move] && !(strong && @weak[move]) && (low.nil? || power(move) <= low)
    end
  end

  def self.power(move)
    PBMoveData.new(move).basedamage
  end

  def self.attack?(move)
    power(move) > ATTACK_POWER
  end

  def self.typed(moves, types)
    moves.select { |move| types.include?(PBMoveData.new(move).type) }
  end

  def self.draw(types, level, own_attacks, parts, with_seed = ZDraw.seed)
    count = 0
    roll = proc do |size|
      count += 1
      ZDraw.number(ZDraw.extend_parts(parts, count), size, with_seed)
    end
    moves = pool(level)
    own = typed(moves, types)
    drawn = own_type_attacks(own, types, own_attacks, roll)
    (SLOTS - drawn.length).times do
      from = roll.call(100) < setting(OWN_ODDS) && !own.empty? ? own : moves
      drawn.push(from[roll.call(from.size)])
    end
    drawn.uniq!
    unless drawn.any? { |move| attack?(move) }
      attacks = moves.select { |move| attack?(move) }
      drawn[0] = attacks[roll.call(attacks.size)]
    end
    drawn
  end

  def self.own_type_attacks(own, types, wanted, roll)
    drawn = []
    attacks = own.select { |move| attack?(move) }
    wanted.times do |index|
      left = attacks.reject { |move| drawn.include?(move) }
      of_type = typed(left, [types[index % types.length]])
      from = of_type.empty? ? left : of_type
      drawn.push(from[roll.call(from.size)]) unless from.empty?
    end
    drawn
  end

  def self.loaded(trainer, trainerid, name, partyid)
    return unless trainer.is_a?(Array) && trainer[2].is_a?(Array)
    type = type_name(trainerid)
    badges = ZDraw.badges
    return unless ZDraw.on? && setting(RANDOM) && reached?(badges) && type != PLAYER_COPY
    parts = [KEY, type, name.to_s, partyid.to_i, badges]
    $PokemonGlobal.z_trainer_moves ||= {}
    kept = ($PokemonGlobal.z_trainer_moves[parts] ||= party_moves(trainer[2], parts, setting(OWN_ATTACKS[tier(type)])))
    trainer[2].each_with_index { |pokemon, index| teach(pokemon, kept[index]) if kept[index] }
  end

  def self.party_moves(party, parts, own_attacks)
    index = -1
    party.map do |pokemon|
      index += 1
      draw([pokemon.type1, pokemon.type2].uniq, pokemon.level, own_attacks, ZDraw.extend_parts(parts, index))
    end
  end

  def self.teach(pokemon, moves)
    pokemon.moves = (0...SLOTS).map { |slot| PBMove.new(moves[slot] || 0) }
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_trainer_moves)
    Object.class_eval do
      alias_method :z_trainers_load_trainer, :pbLoadTrainer
      def pbLoadTrainer(trainerid, trainername, partyid = 0)
        trainer = z_trainers_load_trainer(trainerid, trainername, partyid)
        ZTrainers.loaded(trainer, trainerid, trainername, partyid)
        trainer
      end
      private :pbLoadTrainer, :z_trainers_load_trainer
    end
  end
end
