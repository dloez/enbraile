module ZOfficial
  DEX_ENTRY_SIZE = 76
  DEX_ABILITIES = 2
  DEX_TYPES = 8
  DEX_STATS = 10
  DEX_HIDDEN = 40
  REGULAR_SLOTS = 2
  HIDDEN_SLOTS = 4
  FORM_FIELDS = ["type1", "type2", "getBaseStats", "getAbilityList"]
  MULTI_HIT_FLINCH = 0xE00
  TRAPPING_SECONDARY = 0xE01
  ALLY_HEALING = 0xE02
  ALLY_HEAL_DIVISOR = 2
  HELPING_HAND_BOOST = 1.5
  ME_FIRST_BOOST = 1.5
  THAW_READ = [["isConst?(thismove.id,PBMoves,:SCALD)", -1, ":FIRE) ||"]]
  THAWING_MOVE = :SCALD
  CONTACT_FLAG = 0x01
  THAW_FLAG = 0x40
  KINGS_ROCK_FLAG = 0x20
  HIGH_CRITICAL_FLAG = 0x80
  MOVE_FLAG_BITS = {"protect" => 0x02, "reflectable" => 0x04, "snatch" => 0x08, "mirror" => 0x10, "bite" => 0x100,
                    "punch" => 0x200, "sound" => 0x400, "powder" => 0x800, "pulse" => 0x1000, "bullet" => 0x2000}
  CORROSION_TEST = "attacker.hasWorkingAbility(:CORROSION) && opponent.status==0"
  CORROSION_READS = [[CORROSION_TEST, -3, "class PokeBattle_Move_005"], [CORROSION_TEST, -19, "class PokeBattle_Move_005"],
                     [CORROSION_TEST, -3, "class PokeBattle_Move_006"], [CORROSION_TEST, -19, "class PokeBattle_Move_006"],
                     [CORROSION_TEST, -12, "class PokeBattle_Move_0BE"]]
  POISON_TYPE_READ = [["if (pbHasType?(:POISON) || pbHasType?(:STEEL)) && !hasWorkingItem(:RINGTARGET)", -11,
                       "def pbCanPoison?("]]
  CORRODED_TYPES = [:POISON, :STEEL]
  V_CREATE_READ = [["attacker.pbPartner.pbReduceHP((attacker.pbPartner.totalhp/16).floor,true)", -5,
                    "class PokeBattle_Move_03D"]]
  AFTER_TARGETS_READ = [["if !user.isFainted?", -1, "# Pokémon switching caused by Roar"]]
  OHKO_ICE_ACCURACY = 20
  DIG = 0xCA
  FLY = 0xC9
  BOUNCE = 0xCC
  DIVE = 0xCB
  SKY_DOUBLING = 2
  DOUBLING = 2
  DIVE_CLASSES = ["PokeBattle_Move_075", "PokeBattle_Move_0D0"]
  SEMI_INVULNERABLE = [0xC9, 0xCA, 0xCB, 0xCC, 0xCD, 0xCE, 0x14D]
  TERRAIN_HALF = 2048
  TERRAIN_BOOST = 6144
  CHARGE_BOOST = 8192
  SPORT_CUT = 1352
  TERRAIN_POWERS = [[:ElectricTerrain, :ELECTRIC, TERRAIN_BOOST, true], [:GrassyTerrain, :GRASS, TERRAIN_BOOST, true],
                    [:MistyTerrain, :DRAGON, TERRAIN_HALF, false], [:PsychicTerrain, :PSYCHIC, TERRAIN_BOOST, true]]
  SPORTS = [[:WaterSport, :WaterSportField, :FIRE], [:MudSport, :MudSportField, :ELECTRIC]]
  POWER_USER_EFFECTS = [:MeFirst, :HelpingHand, :Charge]
  DEFOG_TARGET_SIDE = [:Reflect, :LightScreen, :Mist, :Safeguard]
  DEFOG_COUNTED_HAZARDS = [:Spikes, :ToxicSpikes]
  DEFOG_SET_HAZARDS = [:StealthRock, :StickyWeb]
  CURE_TEXTS = [[:PARALYSIS, "¡{1} se curó de la parálisis!"], [:SLEEP, "¡{1} se despertó!"],
                [:POISON, "¡{1} se curó del envenenamiento!"], [:BURN, "¡{1} se curó de la quemadura!"],
                [:FROZEN, "¡{1} se descongeló!"]]
  FUSION_PARTNERS = {:FUSIONBOLT => :FUSIONFLARE, :FUSIONFLARE => :FUSIONBOLT}
  SHELL_SMASH = [[[:DEFENSE, :SPDEF], -1], [[:ATTACK, :SPATK, :SPEED], 2]]
  TYPE_LOCKED_SPECIES = [:ARCEUS, :SILVALLY]
  TYPE_LOCK_ABILITY = :MULTITYPE
  TYPE_LOCK_READS = [["if isConst?(attacker.ability,PBAbilities,:MULTITYPE)", -2, "class PokeBattle_Move_05F"],
                     ["if isConst?(attacker.ability,PBAbilities,:MULTITYPE)", -2, "class PokeBattle_Move_060"],
                     ["if isConst?(opponent.ability,PBAbilities,:MULTITYPE)", -7, "class PokeBattle_Move_061"]]
  TARGET_TYPE_CHANGES = ["PokeBattle_Move_061"]
  CAMOUFLAGE_READ = [["if attacker.pbHasType?(type)", -2, ":PSYCHIC) if hasConst?(PBTypes,:PSYCHIC)"]]
  ROUND = 0x83
  ELECTRO_BALL_POWERS = [40, 60, 80, 120, 150]
  GYRO_BALL_RATIO = 25
  GYRO_BALL_MAX = 150
  CRUSH_GRIP_POWER = 120
  CRUSH_GRIP_PERCENT = 100
  FURY_CUTTER_DOUBLINGS = 2
  FURY_CUTTER_MAX = 160
  PRESENT_POWERS = {90 => 40, 140 => 80, 200 => 120}
  HIDDEN_POWER_STATS = [:HP, :ATTACK, :DEFENSE, :SPEED, :SPATK, :SPDEF]
  STALL_FACTOR = 3
  STALL_MAX = 729
  STALL_TURNS = 2
  PROTECTIONS = [:Protect, :KingsShield, :SpikyShield, :BanefulBunker]
  SIDE_PROTECTIONS = [:CraftyShield, :MatBlock, :QuickGuard, :WideGuard]
  SHIELDS = [[:PokeBattle_Move_14B, :KingsShield], [:PokeBattle_Move_14C, :SpikyShield], [:PokeBattle_Move_903, :BanefulBunker]]
  KINGS_SHIELD_DROP = 2
  KINGS_SHIELD_READ = [["user.pbReduceStat(PBStats::ATTACK,1,nil,false)", -2, "Escudo Real de"]]
  SPIKY_SHIELD_GUARD_READ = [["&& !user.isFainted?", 2, "amt=user.pbReduceHP((user.totalhp/8).floor)"]]
  DISABLE = "DISABLE"
  TAUNT = "TAUNT"
  ENCORE = "ENCORE"
  CALLED_SLOTS = 4
  MULTI_HITS = [2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5]
  SECRET_TERRAINS = [:ElectricTerrain, :GrassyTerrain, :MistyTerrain, :PsychicTerrain]
  RECOIL_SHARE = [33, 100]
  SUN_HEAL = 2732
  RAIN_HEAL = 1024
  CLEAR_HEAL = 2048
  SUN_WEATHERS = [:SUNNYDAY, :HARSHSUN]
  QUARTER_WEATHERS = [:RAINDANCE, :HEAVYRAIN, :SANDSTORM, :HAIL]
  MEGA_LAUNCHER_HEAL = 3072
  GRAVITY_ACCURACY = 6840
  GRASSY_HEAL_READ = [["if @field.effects[PBEffects::GrassyTerrain]>0 && !i.isAirborne?", 1,
                       "hpgain=i.pbRecoverHP((i.totalhp/16).floor,true)"]]
  PSYCHIC_GUARD_READ = [["if @battle.field.effects[PBEffects::PsychicTerrain]>0 && p>0 && !target.isAirborne?", 1,
                         "Campo Psíquico protegió"]]
  MISTY_CONFUSION_TEXT = "¡El Campo de Niebla evita que {1} se confunda!"
  PLEDGES = [0x106, 0x107, 0x108]
  PLEDGE_POWER = 150
  PLEDGE_TURNS = 4
  PLEDGE_SIDES = {
    [0x106, 0x107] => [:SeaOfFire, false, "SeaOfFire", "¡Tu equipo se ve rodeado por un mar de llamas!",
                       "¡El equipo rival se ve rodeado por un mar de llamas!"],
    [0x107, 0x108] => [:Rainbow, true, "Rainbow", "¡Ha aparecido un arcoiris sobre tu equipo!",
                       "¡Ha aparecido un arcoiris sobre el equipo rival!"],
    [0x106, 0x108] => [:Swamp, false, "Swamp", "¡Ha aparecido un pantano alrededor de tu equipo!",
                       "¡Ha aparecido un pantano alrededor del equipo rival!"]
  }
  PLEDGE_WAITING_TEXT = "{1} está esperando a {2}..."
  SWAMP_SPEED = 1024
  STAB_READ = [["if attacker.pbHasType?(type) && (options&IGNOREPKMNTYPES)==0", -1, "# STAB"]]
  SEA_OF_FIRE_READS = [["if sides[i].effects[PBEffects::SeaOfFire]>0 &&", 1, "pbWeather!=PBWeather::RAINDANCE &&"],
                       ["pbWeather!=PBWeather::RAINDANCE &&", -1, "if sides[i].effects[PBEffects::SeaOfFire]>0 &&"],
                       ["pbWeather!=PBWeather::HEAVYRAIN", -2, "if sides[i].effects[PBEffects::SeaOfFire]>0 &&"]]
  VEIL_TURNS = 5
  VEIL_CLAY_TURNS = 8
  SCREEN_DOUBLE = 2732
  SCREEN_SINGLE = 2048
  VEIL_SIDE_TEXTS = ["¡Velo Aurora subió la Defensa y Defensa Especial de tu equipo!",
                     "¡Velo Aurora subió la Defensa y Defensa Especial del equipo enemigo!"]
  VEIL_END_TEXTS = ["¡Los efectos de Velo Aurora de tu equipo se disiparon!",
                    "¡Los efectos de Velo Aurora del equipo enemigo se disiparon!"]
  VEIL_BREAK_TEXTS = ["¡Velo Aurora del equipo enemigo no funciona!", "¡Velo Aurora no funciona en tu equipo!"]
  SCREEN_BREAK_TEXTS = [["¡Reflejo del equipo enemigo no funciona!", "¡Reflejo no funciona en tu equipo!"],
                        ["¡Pantalla de Luz del equipo enemigo no funciona!", "¡Pantalla de Luz no funciona en tu equipo!"]]
  STAGE_MULTIPLIERS = [2, 2, 2, 2, 2, 2, 2, 3, 4, 5, 6, 7, 8]
  STAGE_DIVISORS = [8, 7, 6, 5, 4, 3, 2, 2, 2, 2, 2, 2, 2]
  STAGE_OFFSET = 6
  TOXIC_THREAD_DROP = 1
  DIAMOND_STORM_RAISE = 2
  FELL_STINGER_RAISE = 3
  SMACK_DOWN_TEXT = "¡{1} ha sido derribado y sufre daño!"
  SMACK_DOWN_FLIGHTS = [0xC9, 0xCC]
  NEUTRAL_TYPE_MOD = 8
  TELEKINESIS_IMMUNE = [:DIGLETT, :DUGTRIO, :SANDYGAST, :PALOSSAND]
  TELEKINESIS_MEGA_IMMUNE = :GENGAR
  DRAINS = {
    0xDD => [1, 2, "¡{1} absorbió el Lodo Líquido!", "¡{1} ha perdido energía!"],
    0xDE => [1, 2, "¡{1} absorbió el Lodo Líquido!", "¡{1} ha perdido energía!"],
    0x14F => [3, 4, "¡{1} ha absorbido el lodo líquido!", "¡La energía de {1} ha sido absorbida!"]
  }
  BIG_ROOT_HEAL = 5324
  STOCKPILE_HEALS = [[1, 4], [1, 2], [1, 1]]
  STOCKPILE_STATS = [[:DEFENSE, :StockpileDef], [:SPDEF, :StockpileSpDef]]
  STOCKPILE_END_TEXT = "¡Desaparecieron los efectos de la reserva de {1}!"
  FAILED_TEXT = "¡Pero falló!"
  BYPASS_SUBSTITUTE_FLAG = "bypasssub"
  GRAVITY_FLAG = "gravity"
  HEAL_FLAG = "heal"
  LISTED_FLAGS = [BYPASS_SUBSTITUTE_FLAG, GRAVITY_FLAG, HEAL_FLAG]
  GRAVITY_TEXT = "¡{1} no pudo usar {2} debido a la gravedad!"
  HEAL_BLOCK_TEXT = "¡{1} no puede usar {2} debido a Anticura!"
  ROUND_HEAL_READS = [["hpgain=i.pbRecoverHP(hpgain,true)", -4, "if i.effects[PBEffects::AquaRing]"],
                      ["hpgain=i.pbRecoverHP(hpgain,true)", -4, "if i.effects[PBEffects::Ingrain]"]]
  FUTURE_FAILED_READ = [["pbDisplay(_INTL(\"#{FAILED_TEXT}\"))", -1, "if !moveuser"]]
  ME_FIRST = 0xB0
  PURSUIT = 0x88
  PURSUIT_CHOSEN_READ = [["if pbChoseMoveFunctionCode?(j.index,0x88)", 0, "# Pursuit"]]
  PURSUIT_RECALL_READ = [["if !pbRecallAndReplace(i.index,index,newpokename)", -26, "self.lastMoveUser=i.index"]]
  UTURN_SWITCH_READ = [["@battle.pbCanChooseNonActive?(i) &&", -1,
                        "@battle.battlers[i].effects[PBEffects::Roar]=false"]]
  EJECT_BUTTON_READ = [["hasWorkingItem(:EJECTBUTTON) && @battle.pbCanChooseNonActive?(target.index)", -1,
                        "# Botón Escape"]]
  DISABLE_SWITCHING_READ = [["!@battle.switching", 0, "# Persecución ignora"]]
  RAGE_CHOSEN_READ = [["@battlers[i].effects[PBEffects::Rage]=false if !pbChoseMove?(i,:RAGE)", -1,
                       "@battlers[i].turncount+=1"]]
  RAGE_RAISE_READ = [["if target.effects[PBEffects::Rage] && target.pbIsOpposing?(user.index)", -1, "# Furia"]]

  @species = {}
  @moves = {}
  @descriptions = {}
  @targets = {}
  @ghost_targets = {}
  @flagged = {}
  @listed = {}
  @round_heal_reads = []
  @minimize_moves = {}
  @thaws_target_moves = {}
  @fail_mimic_moves = {}
  @fail_encore_moves = {}
  @no_sleep_talk_moves = {}
  @no_assist_moves = {}
  @durations = {}
  @hidden_power_types = []
  @hidden_power_stats = []
  @type_lock_reads = []
  @helped = nil
  @camouflage_reads = []
  @type_changing = []
  @thaw_reads = []
  @corrosion_reads = []
  @poison_type_reads = []
  @v_create_reads = []
  @after_targets_reads = []
  @grassy_heal_reads = []
  @psychic_guard_reads = []
  @kings_shield_reads = []
  @spiky_shield_guard_reads = []
  @success_checks = []
  @stab_reads = []
  @sea_of_fire_reads = []
  @stab_forced = []
  @corroding = []
  @future_failed_reads = []
  @pursuit_chosen_reads = []
  @pursuit_recall_reads = []
  @uturn_switch_reads = []
  @eject_button_reads = []
  @disable_switching_reads = []
  @called_back = []
  @rage_chosen_reads = []
  @rage_raise_reads = []
  @spitting = []
  @relic_pending = nil
  @move_uses = 0
  @running_move = nil
  @running_hit = false
  @patched_dex = nil

  module ListedMove
    def unusableInGravity?
      ZOfficial.listed?(GRAVITY_FLAG, @id)
    end

    def isHealingMove?
      ZOfficial.listed?(HEAL_FLAG, @id)
    end
  end

  def self.species
    @species
  end

  def self.moves
    @moves
  end

  def self.descriptions
    @descriptions
  end

  def self.constant(mod, name)
    value = getConst(mod, name)
    raise ArgumentError, "#{mod} has no #{name}" unless value.is_a?(Integer)
    value
  end

  def self.install
    define_moves
    load_species
    load_moves
    load_flags
    load_effects
    install_hooks
    install_effect_hooks
    install_field_hooks
    install_copy_hooks
    install_power_hooks
    install_protect_hooks
    install_call_hooks
    install_target_hooks
    install_item_hooks
    install_hit_hooks
    install_terrain_hooks
    install_pledge_hooks
    install_veil_hooks
    install_stat_hooks
    install_ground_hooks
    install_order_hooks
    install_pursuit_hooks
    install_rage_hooks
    install_bide_hooks
    install_entered_hooks
    install_caduco_hooks
    patch_dex_data if $PokemonTemp && $PokemonTemp.pokemonDexData
    ZPackage.log("official data applied: #{@species.size} species-forms, #{@moves.size} moves")
  end

  def self.define_moves
    flinch = Class.new(PokeBattle_Move_00F) do
      def pbIsMultiHit
        true
      end

      def pbNumHits(attacker)
        2
      end

      def canKingsRock?
        false
      end
    end
    Object.const_set(sprintf("PokeBattle_Move_%03X", MULTI_HIT_FLINCH), flinch)
    trapping = Class.new(PokeBattle_Move) do
      def pbAdditionalEffect(attacker, opponent)
        return if opponent.damagestate.substitute || opponent.isFainted?
        return if opponent.effects[PBEffects::MeanLook] >= 0 || opponent.pbHasType?(:GHOST)
        opponent.effects[PBEffects::MeanLook] = attacker.index
        @battle.pbDisplay(_INTL("¡{1} no pudo escapar!", opponent.pbThis))
      end
    end
    Object.const_set(sprintf("PokeBattle_Move_%03X", TRAPPING_SECONDARY), trapping)
    healing = Class.new(PokeBattle_Move) do
      attr_accessor :z_official_targets

      def pbOnStartUse(attacker)
        return super unless ZOfficial.ally_heal_blocked?(attacker, @z_official_targets)
        @battle.pbDisplay(_INTL("¡{1} no puede usar {2} debido a Anticura!", attacker.pbThis, name))
        false
      end

      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        return super unless ZOfficial.ally?(attacker, opponent)
        if opponent.hp == opponent.totalhp || opponent.effects[PBEffects::HealBlock] > 0
          @battle.pbDisplay(_INTL("No afecta a {1}...", opponent.pbThis(true)))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        opponent.pbRecoverHP(opponent.totalhp / ZOfficial::ALLY_HEAL_DIVISOR, true)
        @battle.pbDisplay(_INTL("¡{1} recuperó su salud!", opponent.pbThis))
        0
      end
    end
    Object.const_set(sprintf("PokeBattle_Move_%03X", ALLY_HEALING), healing)
  end

  def self.ally?(user, target)
    !target.nil? && !target.equal?(user) && !user.pbIsOpposing?(target.index)
  end

  def self.ally_heal_blocked?(user, targets)
    user.effects[PBEffects::HealBlock] > 0 && !targets.nil? && targets.any? { |target| ally?(user, target) }
  end

  def self.load_effects
    ZOfficialData::MINIMIZE_MOVES.each { |name| @minimize_moves[constant(PBMoves, name)] = true }
    ZOfficialData::THAWS_TARGET_MOVES.each { |name| @thaws_target_moves[constant(PBMoves, name)] = true }
    ZOfficialData::FAIL_MIMIC_MOVES.each { |name| @fail_mimic_moves[constant(PBMoves, name)] = true }
    ZOfficialData::FAIL_ENCORE_MOVES.each { |name| @fail_encore_moves[constant(PBMoves, name)] = true }
    ZOfficialData::NO_SLEEP_TALK_MOVES.each { |name| @no_sleep_talk_moves[constant(PBMoves, name)] = true }
    ZOfficialData::NO_ASSIST_MOVES.each { |name| @no_assist_moves[constant(PBMoves, name)] = true }
    ZOfficialData::MOVE_DURATIONS.each { |name, rounds| @durations[name] = rounds }
    @hidden_power_types = ZOfficialData::HIDDEN_POWER_TYPES.map { |name| constant(PBTypes, name) }
    @hidden_power_stats = HIDDEN_POWER_STATS.map { |name| constant(PBStats, name) }
    @type_lock_reads = ZAbilities.script_reads(ZAbilities::MOVE_EFFECTS_SCRIPT, TYPE_LOCK_READS)
    @camouflage_reads = ZAbilities.script_reads(ZAbilities::MOVE_EFFECTS_SCRIPT, CAMOUFLAGE_READ)
    @thaw_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, THAW_READ)
    @corrosion_reads = ZAbilities.script_reads(ZAbilities::MOVE_EFFECTS_SCRIPT, CORROSION_READS)
    @poison_type_reads = ZAbilities.script_reads(ZAbilities::EFFECTS_SCRIPT, POISON_TYPE_READ)
    @v_create_reads = ZAbilities.script_reads(ZAbilities::MOVE_EFFECTS_SCRIPT, V_CREATE_READ)
    @after_targets_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, AFTER_TARGETS_READ)
    @grassy_heal_reads = ZAbilities.script_reads(ZAbilities::ROUND_SCRIPT, GRASSY_HEAL_READ)
    @psychic_guard_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, PSYCHIC_GUARD_READ)
    @stab_reads = ZAbilities.script_reads(ZAbilities::MOVE_SCRIPT, STAB_READ)
    @sea_of_fire_reads = ZAbilities.script_reads(ZAbilities::ROUND_SCRIPT, SEA_OF_FIRE_READS)
    @kings_shield_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, KINGS_SHIELD_READ)
    @spiky_shield_guard_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, SPIKY_SHIELD_GUARD_READ)
    @future_failed_reads = ZAbilities.script_reads(ZAbilities::ROUND_SCRIPT, FUTURE_FAILED_READ)
    @pursuit_chosen_reads = ZAbilities.script_reads(ZAbilities::ROUND_SCRIPT, PURSUIT_CHOSEN_READ)
    @pursuit_recall_reads = ZAbilities.script_reads(ZAbilities::ROUND_SCRIPT, PURSUIT_RECALL_READ)
    @uturn_switch_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, UTURN_SWITCH_READ)
    @eject_button_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, EJECT_BUTTON_READ)
    @disable_switching_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, DISABLE_SWITCHING_READ)
    @rage_chosen_reads = ZAbilities.script_reads(ZAbilities::ROUND_SCRIPT, RAGE_CHOSEN_READ)
    @rage_raise_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, RAGE_RAISE_READ)
    @round_heal_reads = ZAbilities.script_reads(ZAbilities::ROUND_SCRIPT, ROUND_HEAL_READS)
  end

  def self.round_heal_blocked?(battler, frame)
    battler.effects[PBEffects::HealBlock] > 0 && ZAbilities.read?(@round_heal_reads, frame)
  end

  def self.corrosion_read?(frame)
    ZAbilities.read?(@corrosion_reads, frame)
  end

  def self.corroding_during(attacker)
    @corroding.push(!attacker.nil? && attacker.hasWorkingAbility(:CORROSION))
    begin
      yield
    ensure
      @corroding.pop
    end
  end

  def self.corroding?(type)
    @corroding.last == true && CORRODED_TYPES.include?(type)
  end

  def self.corroded?(frame)
    ZAbilities.read?(@poison_type_reads, frame)
  end

  def self.v_create_read?(frame)
    ZAbilities.read?(@v_create_reads, frame)
  end

  def self.relic_hit(move, user)
    @relic_pending = [move, user]
  end

  def self.relic_pending?
    !@relic_pending.nil?
  end

  def self.after_targets(frame)
    return unless ZAbilities.read?(@after_targets_reads, frame)
    move, user = @relic_pending
    @relic_pending = nil
    move.z_official_after_hit(user, nil, nil)
  end

  def self.dark_void_fails?(move, user)
    isConst?(move.id, PBMoves, :DARKVOID) && !isConst?(user.species, PBSpecies, :DARKRAI)
  end

  def self.semi_invulnerable?(battler)
    battler.effects[PBEffects::SkyDrop] ||
      SEMI_INVULNERABLE.include?(PBMoveData.new(battler.effects[PBEffects::TwoTurnAttack]).function)
  end

  def self.digging?(battler)
    PBMoveData.new(battler.effects[PBEffects::TwoTurnAttack]).function == DIG
  end

  def self.flying?(battler)
    PBMoveData.new(battler.effects[PBEffects::TwoTurnAttack]).function == FLY
  end

  def self.diving?(battler)
    PBMoveData.new(battler.effects[PBEffects::TwoTurnAttack]).function == DIVE
  end

  def self.bouncing?(battler)
    PBMoveData.new(battler.effects[PBEffects::TwoTurnAttack]).function == BOUNCE
  end

  def self.terrain_weakened?(battle, user, target)
    battle.field.effects[PBEffects::GrassyTerrain] > 0 && !target.isAirborne?(user.hasMoldBreaker) &&
      !semi_invulnerable?(target)
  end

  def self.terrain_halved(damagemult, battle, user, target)
    return damagemult unless terrain_weakened?(battle, user, target)
    ZAbilities.chained(damagemult, TERRAIN_HALF)
  end

  def self.trampled(move, target, finaldamagemult)
    return finaldamagemult unless target.effects[PBEffects::Minimize] && move.tramplesMinimize?(2)
    doubled(move, finaldamagemult)
  end

  def self.doubled(move, damagemult)
    return damagemult * DOUBLING unless move.is_a?(ZAbilities::MoveDamage) && move.z_final_held
    move.z_doublings += 1
    damagemult
  end

  def self.round_raise(battle, user)
    raised = battle.pbPriority.find do |battler|
      !battler.equal?(user) && !battler.hasMovedThisRound? && battle.choices[battler.index][0] == 1 &&
        battle.choices[battler.index][2] && battle.choices[battler.index][2].function == ROUND
    end
    return unless raised
    raised.effects[PBEffects::MoveNext] = true
    raised.effects[PBEffects::Quash] = false
    raised.z_official_round_raised = battle.turncount
  end

  def self.round_raised?(battle, user)
    user.z_official_round_raised == battle.turncount
  end

  def self.payback_doubled?(battle, target)
    return false if target.turncount == 0
    !will_move?(battle, target)
  end

  def self.will_move?(battle, battler)
    battle.choices[battler.index][0] == 1 && !battler.hasMovedThisRound?
  end

  def self.locked_on?(user)
    !user.z_official_lock.nil?
  end

  def self.lock_on(user, target)
    user.z_official_lock = [target.pokemon, target.effects[PBEffects::LockOn]]
  end

  def self.locks_lapse(battle)
    battle.battlers.each do |battler|
      lock = battler.z_official_lock
      next unless lock
      lock[1] -= 1
      battler.z_official_lock = nil if lock[1] <= 0
    end
  end

  def self.lock_during(user, target)
    held = [target.effects[PBEffects::LockOn], target.effects[PBEffects::LockOnPos]]
    lock = user.z_official_lock
    on = lock && target.pokemon && lock[0].equal?(target.pokemon)
    target.effects[PBEffects::LockOn] = on ? lock[1] : 0
    target.effects[PBEffects::LockOnPos] = on ? user.index : -1
    begin
      yield
    ensure
      target.effects[PBEffects::LockOn], target.effects[PBEffects::LockOnPos] = held
    end
  end

  def self.identified?(target)
    target.effects[PBEffects::Foresight] || target.effects[PBEffects::MiracleEye]
  end

  def self.helped?(battle, partner)
    battle.doublebattle && !partner.isFainted? && (partner.turncount == 0 || will_move?(battle, partner))
  end

  def self.helps(battler)
    count = battler.effects[PBEffects::HelpingHand]
    count == true ? 1 : (count || 0)
  end

  def self.helped_during(attacker)
    held = [attacker.effects[PBEffects::MeFirst], attacker.effects[PBEffects::HelpingHand]]
    previous = @helped
    @helped = [attacker, held[0], helps(attacker)]
    attacker.effects[PBEffects::MeFirst] = false
    attacker.effects[PBEffects::HelpingHand] = false
    begin
      yield
    ensure
      @helped = previous
      attacker.effects[PBEffects::MeFirst], attacker.effects[PBEffects::HelpingHand] = held
    end
  end

  def self.helped_power(damagemult, attacker)
    return damagemult unless @helped && @helped[0].equal?(attacker)
    damagemult = (damagemult * ME_FIRST_BOOST).round if @helped[1]
    boost = (ZAbilities::MODIFIER_BASE * HELPING_HAND_BOOST**@helped[2]).to_i
    (damagemult * boost / ZAbilities::MODIFIER_BASE.to_f).round
  end

  def self.chained_power(move, power, damagemult, attacker, opponent, type)
    held = power_masked(attacker, opponent)
    chain = damagemult
    chain = ZAbilities.chained(chain, CHARGE_BOOST) if held[0][2] > 0 && isConst?(type, PBTypes, :ELECTRIC)
    TERRAIN_POWERS.each_with_index do |terrain, index|
      _, terrain_type, modifier, own = terrain
      next unless held[3][index] > 0 && isConst?(type, PBTypes, terrain_type)
      grounded = own ? !attacker.isAirborne? : !opponent.isAirborne?(attacker.hasMoldBreaker) && !semi_invulnerable?(opponent)
      chain = ZAbilities.chained(chain, modifier) if grounded
    end
    SPORTS.each_with_index do |sport, index|
      next unless isConst?(type, PBTypes, sport[2])
      chain = ZAbilities.chained(chain, SPORT_CUT) if held[1][index] || held[2][index] > 0
    end
    modified(power, chain)
  end

  def self.power_masked(attacker, opponent)
    battle = attacker.battle
    users = POWER_USER_EFFECTS.map { |name| attacker.effects[PBEffects.const_get(name)] }
    sporting = SPORTS.map do |sport|
      battle.battlers.any? { |battler| battler.effects[PBEffects.const_get(sport[0])] && !battler.isFainted? }
    end
    sport_fields = SPORTS.map { |sport| battle.field.effects[PBEffects.const_get(sport[1])] }
    terrains = TERRAIN_POWERS.map { |terrain| battle.field.effects[PBEffects.const_get(terrain[0])] }
    minimized = opponent.effects[PBEffects::Minimize]
    battler_sports = battle.battlers.map { |battler| SPORTS.map { |sport| battler.effects[PBEffects.const_get(sport[0])] } }
    @power_mask = [battle, attacker, opponent, users, sport_fields, terrains, minimized, battler_sports]
    POWER_USER_EFFECTS.each { |name| attacker.effects[PBEffects.const_get(name)] = name == :Charge ? 0 : false }
    battle.battlers.each { |battler| SPORTS.each { |sport| battler.effects[PBEffects.const_get(sport[0])] = false } }
    SPORTS.each { |sport| battle.field.effects[PBEffects.const_get(sport[1])] = 0 }
    TERRAIN_POWERS.each { |terrain| battle.field.effects[PBEffects.const_get(terrain[0])] = 0 }
    opponent.effects[PBEffects::Minimize] = false
    [users, sporting, sport_fields, terrains]
  end

  def self.power_unmasked
    return if @power_mask.nil?
    battle, attacker, opponent, users, sport_fields, terrains, minimized, battler_sports = @power_mask
    @power_mask = nil
    POWER_USER_EFFECTS.each_with_index { |name, index| attacker.effects[PBEffects.const_get(name)] = users[index] }
    battle.battlers.each_with_index do |battler, slot|
      SPORTS.each_with_index { |sport, index| battler.effects[PBEffects.const_get(sport[0])] = battler_sports[slot][index] }
    end
    SPORTS.each_with_index { |sport, index| battle.field.effects[PBEffects.const_get(sport[1])] = sport_fields[index] }
    TERRAIN_POWERS.each_with_index { |terrain, index| battle.field.effects[PBEffects.const_get(terrain[0])] = terrains[index] }
    opponent.effects[PBEffects::Minimize] = minimized
  end

  def self.disable_rounds(battle, target)
    will_move?(battle, target) ? @durations[DISABLE] - 1 : @durations[DISABLE]
  end

  def self.taunt_rounds(battle, target)
    target.turncount > 0 && !will_move?(battle, target) ? @durations[TAUNT] + 1 : @durations[TAUNT]
  end

  def self.encore_rounds(battle, target)
    will_move?(battle, target) ? @durations[ENCORE] : @durations[ENCORE] + 1
  end

  def self.fails_encore?(id)
    @fail_encore_moves.has_key?(id)
  end

  def self.sleep_talk_slots(user)
    (0...CALLED_SLOTS).select do |slot|
      id = user.moves[slot].id
      id > 0 && !@no_sleep_talk_moves.has_key?(id)
    end
  end

  def self.torment_landed(battle, target)
    target.z_official_tormented = battle.turncount
  end

  def self.unchosen_held(user, move, turneffects)
    held = []
    if turneffects[PBEffects::SkipAccuracyCheck]
      held.push([user, PBEffects::Torment, false])
      if ZAbilities.called?(user) || user.battle.futuresight
        held.push([user, PBEffects::Taunt, 0], [user, PBEffects::Disable, 0])
        [user.pbOpposing1, user.pbOpposing2].each { |foe| held.push([foe, PBEffects::Imprison, false]) }
      end
    else
      held.push([user, PBEffects::Taunt, 0]) if move.function == ME_FIRST
      held.push([user, PBEffects::Torment, false]) if user.z_official_tormented == user.battle.turncount || locked?(user)
    end
    held
  end

  def self.locked?(user)
    [PBEffects::Outrage, PBEffects::Rollout, PBEffects::Uproar, PBEffects::Bide].any? { |effect| user.effects[effect] > 0 }
  end

  def self.unchosen_during(user, move, turneffects)
    held_during(unchosen_held(user, move, turneffects)) { yield }
  end

  def self.flag_refused?(battle, user, slot, show)
    move = user.moves[slot]
    text = if battle.field.effects[PBEffects::Gravity] > 0 && move.unusableInGravity?
             GRAVITY_TEXT
           elsif user.effects[PBEffects::HealBlock] > 0 && move.isHealingMove?
             HEAL_BLOCK_TEXT
           end
    return false if text.nil?
    battle.pbDisplayPaused(_INTL(text, user.pbThis, move.name)) if show
    true
  end

  def self.choosable_during(user, slot)
    taunted = user.moves[slot].function == ME_FIRST && user.effects[PBEffects::Taunt] > 0
    held_during(taunted ? [[user, PBEffects::Taunt, 0]] : []) { yield }
  end

  def self.held_during(held)
    return yield if held.empty?
    kept = held.map { |entry| entry[0].effects[entry[1]] }
    held.each { |entry| entry[0].effects[entry[1]] = entry[2] }
    begin
      yield
    ensure
      held.each_with_index { |entry, index| entry[0].effects[entry[1]] = kept[index] }
    end
  end

  def self.assist_moves(battle, user)
    moves = []
    battle.pbParty(user.index).each_with_index do |pokemon, index|
      next if index == user.pokemonIndex || pokemon.nil? || pokemon.isEgg?
      pokemon.moves.each do |move|
        next if move.id == 0 || isConst?(move.type, PBTypes, :SHADOW) || @no_assist_moves.has_key?(move.id)
        moves.push(move.id)
      end
    end
    moves
  end

  def self.electro_ball_power(user, target)
    ratio = [user.pbSpeed, 1].max / [target.pbSpeed, 1].max
    ELECTRO_BALL_POWERS[[ratio, ELECTRO_BALL_POWERS.size - 1].min]
  end

  def self.gyro_ball_power(user, target)
    speed = user.pbSpeed
    return 1 if speed <= 0
    [GYRO_BALL_RATIO * target.pbSpeed / speed + 1, GYRO_BALL_MAX].min
  end

  def self.crush_grip_power(target)
    base = ZAbilities::MODIFIER_BASE
    share = target.hp * base / target.totalhp
    power = (CRUSH_GRIP_POWER * (CRUSH_GRIP_PERCENT * share) + base / 2 - 1) / base / CRUSH_GRIP_PERCENT
    power == 0 ? 1 : power
  end

  def self.fury_cutter_power(power, user)
    doublings = [user.effects[PBEffects::FuryCutter] - 1, FURY_CUTTER_DOUBLINGS].min
    [power << doublings, FURY_CUTTER_MAX].min
  end

  def self.ohko_accuracy(move, user)
    return move.accuracy unless isConst?(move.id, PBMoves, :SHEERCOLD) && !user.pbHasType?(:ICE)
    OHKO_ICE_ACCURACY
  end

  def self.ohko_immune?(move, user, target)
    target.level > user.level || (isConst?(move.id, PBMoves, :SHEERCOLD) && target.pbHasType?(:ICE))
  end

  def self.defog(user, target)
    side = target.pbOwnSide
    DEFOG_TARGET_SIDE.each { |name| side.effects[PBEffects.const_get(name)] = 0 }
    side.z_aurora_veil = 0
    [side, user.pbOwnSide].each do |cleared|
      DEFOG_COUNTED_HAZARDS.each { |name| cleared.effects[PBEffects.const_get(name)] = 0 }
      DEFOG_SET_HAZARDS.each { |name| cleared.effects[PBEffects.const_get(name)] = false }
    end
  end

  def self.cure_immune?(move, user, battler)
    return false if user.hasMoldBreaker
    return battler.hasWorkingAbility(:SOUNDPROOF) unless isConst?(move.id, PBMoves, :AROMATHERAPY)
    !battler.equal?(user) && battler.hasWorkingAbility(:SAPSIPPER)
  end

  def self.cure_screened?(move, user, battler)
    isConst?(move.id, PBMoves, :AROMATHERAPY) && !battler.equal?(user) && !user.hasMoldBreaker &&
      battler.effects[PBEffects::Substitute] > 0 && !user.hasWorkingAbility(:INFILTRATOR)
  end

  def self.cure_message(battle, status, name)
    CURE_TEXTS.each do |constant, text|
      battle.pbDisplay(_INTL(text, name)) if status == PBStatuses.const_get(constant)
    end
  end

  def self.unsubstituted(battler)
    substitute = battler.effects[PBEffects::Substitute]
    battler.effects[PBEffects::Substitute] = 0
    begin
      yield
    ensure
      battler.effects[PBEffects::Substitute] = substitute
    end
  end

  def self.using_move(battle)
    @move_uses += 1
    outermost = @move_uses == 1
    @running_move = nil if outermost
    begin
      yield
    ensure
      @move_uses -= 1
    end
    return unless outermost && !@running_move.nil?
    battle.z_official_last_successful = @running_hit ? @running_move : nil
  end

  def self.move_runs(move)
    @running_move = move.id
    @running_hit = false
  end

  def self.move_hit(move, target)
    @running_hit = true if move.id == @running_move && target.damagestate.calcdamage > 0
  end

  def self.fused?(move, battle)
    FUSION_PARTNERS.any? do |own, partner|
      isConst?(move.id, PBMoves, own) && isConst?(battle.z_official_last_successful, PBMoves, partner)
    end
  end

  def self.shell_smash(move, user)
    changed = false
    SHELL_SMASH.each do |names, change|
      animate = true
      names.each do |name|
        stat = PBStats.const_get(name)
        if change < 0 ? user.pbCanReduceStatStage?(stat, user, false, move) : user.pbCanIncreaseStatStage?(stat, user, false, move)
          if change < 0
            user.pbReduceStat(stat, -change, user, false, move, animate)
          else
            user.pbIncreaseStat(stat, change, user, false, move, animate)
          end
          animate = false
          changed = true
        elsif change < 0
          user.pbCanReduceStatStage?(stat, user, true, move)
        else
          user.pbCanIncreaseStatStage?(stat, user, true, move)
        end
      end
    end
    changed
  end

  def self.copying(user, target, typed)
    focus = target.effects[PBEffects::FocusEnergy]
    added = target.effects[PBEffects::Type3]
    result = yield
    return result unless result == 0
    user.effects[PBEffects::FocusEnergy] = focus
    user.effects[PBEffects::Type3] = added if typed
    result
  end

  def self.fails_mimic?(id)
    @fail_mimic_moves.has_key?(id)
  end

  def self.type_locked?(battler)
    TYPE_LOCKED_SPECIES.any? { |name| isConst?(battler.species, PBSpecies, name) }
  end

  def self.type_changed(move, user, target)
    TARGET_TYPE_CHANGES.include?(move.class.name) ? target : user
  end

  def self.changing_type(battler)
    @type_changing.push(battler)
    begin
      yield
    ensure
      @type_changing.pop
    end
  end

  def self.type_lock_read(frame)
    return nil if @type_changing.empty? || !ZAbilities.read?(@type_lock_reads, frame)
    type_locked?(@type_changing.last)
  end

  def self.camouflage_read?(frame)
    ZAbilities.read?(@camouflage_reads, frame)
  end

  def self.reflected_types(target)
    typeless = getConst(PBTypes, :QMARKS)
    types = [target.type1, target.type2].reject { |type| type == typeless }
    return types unless types.empty?
    target.effects[PBEffects::Type3] >= 0 ? [getConst(PBTypes, :NORMAL)] : []
  end

  def self.minimize?(id)
    @minimize_moves.has_key?(id)
  end

  def self.thaw_read?(frame)
    ZAbilities.read?(@thaw_reads, frame)
  end

  def self.thaws_target?(id)
    @thaws_target_moves.has_key?(id)
  end

  def self.load_species
    ZOfficialData::SPECIES.each do |name, form, types, stats, regular, hidden|
      type_ids = types.map { |type| constant(PBTypes, type) }
      abilities = nil
      if regular
        abilities = []
        regular.each_with_index { |ability, index| abilities.push([constant(PBAbilities, ability), index]) }
        hidden.each_with_index do |ability, index|
          abilities.push([constant(PBAbilities, ability), REGULAR_SLOTS + index])
        end
      end
      @species[[constant(PBSpecies, name), form]] = {
        "type1" => type_ids[0],
        "type2" => type_ids[1] || type_ids[0],
        "getBaseStats" => stats,
        "getAbilityList" => abilities
      }
    end
  end

  def self.load_moves
    ZOfficialData::MOVES.each do |name, function, power, type, category, accuracy, pp, chance, priority, description,
                                  target, ghost_target|
      id = constant(PBMoves, name)
      @moves[id] = [function, power, constant(PBTypes, type), category, accuracy, pp, chance, priority]
      @descriptions[id] = description
      @targets[id] = constant(PBTargets, target) if target
      @ghost_targets[id] = constant(PBTargets, ghost_target) if ghost_target
    end
  end

  def self.ghost_target(id)
    @ghost_targets[id]
  end

  def self.load_flags
    flagged = ZOfficialData::MOVE_FLAGS.select { |name, _| MOVE_FLAG_BITS.has_key?(name) }
    flagged = flagged.map { |name, names| [MOVE_FLAG_BITS.fetch(name), names] }
    [[CONTACT_FLAG, ZOfficialData::CONTACT_MOVES], [THAW_FLAG, ZOfficialData::DEFROST_MOVES],
     [HIGH_CRITICAL_FLAG, ZOfficialData::HIGH_CRITICAL_MOVES],
     [KINGS_ROCK_FLAG, ZOfficialData::KINGS_ROCK_MOVES]].concat(flagged).each do |flag, names|
      moves = {}
      names.each { |name| moves[constant(PBMoves, name)] = true }
      @flagged[flag] = moves
    end
    LISTED_FLAGS.each do |flag|
      listed = ZOfficialData::MOVE_FLAGS.find { |name, _| name == flag }
      moves = {}
      listed[1].each { |name| moves[constant(PBMoves, name)] = true }
      @listed[flag] = moves
    end
  end

  def self.listed?(flag, id)
    @listed[flag].has_key?(id)
  end

  def self.official_move?(id)
    @moves.has_key?(id)
  end

  def self.apply_flags(data, id)
    @flagged.each do |flag, moves|
      next unless @moves.has_key?(id) || moves.has_key?(id)
      flags = data.flags
      data.instance_variable_set(:@flags, moves.has_key?(id) ? flags | flag : flags & ~flag)
    end
  end

  def self.apply_struggle(move)
    struggle = constant(PBMoves, "STRUGGLE")
    @flagged.each do |flag, moves|
      move.instance_variable_set(:@flags, move.flags | flag) if moves[struggle]
    end
  end

  def self.message(type, id)
    text = ZTexts.message(type, id)
    return text if text
    if type == MessageTypes::Abilities || type == MessageTypes::AbilityDescs
      return ZAbilities.message(type, id)
    elsif type == MessageTypes::MoveDescriptions
      return @descriptions[id]
    elsif type == MessageTypes::ItemDescriptions
      return nil unless $ItemData && pbIsMachine?(id)
      move = $ItemData[id][ITEMMACHINE]
      return MessageTypes.get(MessageTypes::MoveDescriptions, move)
    end
    nil
  end

  def self.form_value(func, pokemon)
    return nil unless FORM_FIELDS.include?(func) && pokemon.is_a?(PokeBattle_Pokemon)
    entry = @species[[pokemon.species, pokemon.form]]
    return nil unless entry
    value = entry[func]
    return nil if value.nil?
    value.is_a?(Array) ? value.map { |item| item.is_a?(Array) ? item.dup : item } : value
  end

  def self.apply_move(data, id)
    official = @moves[id]
    return unless official
    function, power, type, category, accuracy, pp, chance, priority = official
    data.instance_variable_set(:@function, function)
    data.instance_variable_set(:@basedamage, power) unless power.nil?
    data.instance_variable_set(:@type, type)
    data.instance_variable_set(:@category, category)
    data.instance_variable_set(:@accuracy, accuracy)
    data.instance_variable_set(:@totalpp, pp)
    data.instance_variable_set(:@addlEffect, chance)
    data.instance_variable_set(:@priority, priority)
    data.instance_variable_set(:@target, @targets[id]) if @targets.has_key?(id)
  end

  def self.put_byte(data, offset, value)
    data[offset, 1] = value.chr
  end

  def self.put_word(data, offset, value)
    data[offset, 2] = [value].pack("v")
  end

  def self.patch_dex_data
    data = $PokemonTemp.pokemonDexData
    return if data.nil? || data.equal?(@patched_dex)
    @species.each do |(species, form), entry|
      next unless form == 0
      base = DEX_ENTRY_SIZE * (species - 1)
      put_byte(data, base + DEX_TYPES, entry["type1"])
      put_byte(data, base + DEX_TYPES + 1, entry["type2"])
      entry["getBaseStats"].each_with_index { |stat, index| put_byte(data, base + DEX_STATS + index, stat) }
      abilities = entry["getAbilityList"]
      next unless abilities
      regular = abilities.select { |_, index| index < REGULAR_SLOTS }.map { |ability, _| ability }
      hidden = abilities.select { |_, index| index >= REGULAR_SLOTS }.map { |ability, _| ability }
      REGULAR_SLOTS.times { |index| put_word(data, base + DEX_ABILITIES + 2 * index, regular[index] || 0) }
      HIDDEN_SLOTS.times { |index| put_word(data, base + DEX_HIDDEN + 2 * index, hidden[index] || 0) }
    end
    @patched_dex = data
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_official_open_dex_data, :pbOpenDexData
      def pbOpenDexData(&block)
        $PokemonTemp = PokemonTemp.new if !$PokemonTemp
        if !$PokemonTemp.pokemonDexData
          pbRgssOpen("Data/dexdata.dat", "rb") { |file| $PokemonTemp.pokemonDexData = file.read }
        end
        ZOfficial.patch_dex_data
        z_official_open_dex_data(&block)
      end
      private :pbOpenDexData, :z_official_open_dex_data
    end
    class << MultipleForms
      alias_method :z_official_call, :call
      def call(func, pokemon, *args)
        value = ZOfficial.form_value(func, pokemon)
        return value unless value.nil?
        z_official_call(func, pokemon, *args)
      end
    end
    class << MessageTypes
      alias_method :z_official_get, :get
      def get(type, id)
        value = ZOfficial.message(type, id)
        return value unless value.nil?
        z_official_get(type, id)
      end
    end
    PBMoveData.class_eval do
      alias_method :z_official_initialize, :initialize
      def initialize(moveid)
        z_official_initialize(moveid)
        ZOfficial.apply_move(self, moveid)
        ZOfficial.apply_flags(self, moveid)
      end
    end
    Object.class_eval do
      alias_method :z_official_is_const, :isConst?
      def isConst?(val, mod, constant)
        if constant == ZOfficial::THAWING_MOVE && ZOfficial.thaw_read?(caller[0].to_s)
          return ZOfficial.thaws_target?(val)
        end
        if constant == ZOfficial::TYPE_LOCK_ABILITY
          locked = ZOfficial.type_lock_read(caller[0].to_s)
          return locked unless locked.nil?
        end
        z_official_is_const(val, mod, constant)
      end
      private :isConst?, :z_official_is_const
    end
    PokeBattle_Move.class_eval do
      alias_method :z_official_initialize, :initialize
      def initialize(battle, move)
        z_official_initialize(battle, move)
        extend(ZOfficial::ListedMove) if ZOfficial.official_move?(@id)
      end

      alias_method :z_official_tramples_minimize, :tramplesMinimize?
      def tramplesMinimize?(param = 1)
        return true if ZOfficial.minimize?(@id)
        z_official_tramples_minimize(param)
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_official_target, :pbTarget
      def pbTarget(move)
        ghost = ZOfficial.ghost_target(move.id)
        return ghost if ghost && pbHasType?(:GHOST)
        z_official_target(move)
      end

      alias_method :z_official_aimed_change_target, :pbChangeTarget
      def pbChangeTarget(thismove, userandtarget, targets)
        kept = thismove.target
        aimed = pbTarget(thismove)
        return z_official_aimed_change_target(thismove, userandtarget, targets) if aimed == kept
        thismove.instance_variable_set(:@target, aimed)
        begin
          z_official_aimed_change_target(thismove, userandtarget, targets)
        ensure
          thismove.instance_variable_set(:@target, kept)
        end
      end

      alias_method :z_official_find_user, :pbFindUser
      def pbFindUser(choice, targets)
        user = z_official_find_user(choice, targets)
        move = choice[2]
        ZOfficial.move_runs(move)
        move.z_official_targets = targets if move.respond_to?(:z_official_targets=)
        move.z_official_charged = false if move.respond_to?(:z_official_charged=)
        user
      end
    end
    PokeBattle_Struggle.class_eval do
      alias_method :z_official_initialize, :initialize
      def initialize(battle, move)
        z_official_initialize(battle, move)
        ZOfficial.apply_struggle(self)
      end
    end
  end

  def self.install_effect_hooks
    PokeBattle_Move_003.class_eval do
      alias_method :z_official_start_use, :pbOnStartUse
      def pbOnStartUse(attacker)
        return z_official_start_use(attacker) unless ZOfficial.dark_void_fails?(self, attacker)
        @battle.pbDisplay(_INTL("¡Pero falló!"))
        false
      end

      alias_method :z_official_after_hit, :pbEffectAfterHit
      def pbEffectAfterHit(attacker, opponent, turneffects)
        return z_official_after_hit(attacker, opponent, turneffects) unless isConst?(@id, PBMoves, :RELICSONG)
        ZOfficial.relic_hit(self, attacker)
      end
    end
    PokeBattle_Move_070.class_eval do
      def pbAccuracyCheck(attacker, opponent)
        if !attacker.hasMoldBreaker && opponent.hasWorkingAbility(:STURDY)
          @battle.pbDisplay(_INTL("¡{1} se está protegiendo con {2}!", opponent.pbThis,
                                  PBAbilities.getName(opponent.ability)))
          return false
        end
        if ZOfficial.ohko_immune?(self, attacker, opponent)
          @battle.pbDisplay(_INTL("¡{1} no se vió afectado!", opponent.pbThis))
          return false
        end
        return true if attacker.hasWorkingAbility(:NOGUARD) || opponent.hasWorkingAbility(:NOGUARD)
        @battle.pbRandom(100) < ZOfficial.ohko_accuracy(self, attacker) + attacker.level - opponent.level
      end
    end
    [PokeBattle_Move_076, PokeBattle_Move_095].each do |move_class|
      move_class.class_eval do
        def pbBaseDamageMultiplier(damagemult, attacker, opponent)
          ZOfficial.terrain_halved(super, @battle, attacker, opponent)
        end

        def pbModifyDamage(damagemult, attacker, opponent)
          return damagemult unless ZOfficial.digging?(opponent)
          ZOfficial.doubled(self, damagemult)
        end
      end
    end
    DIVE_CLASSES.each do |class_name|
      Object.const_get(class_name).class_eval do
        def pbModifyDamage(damagemult, attacker, opponent)
          return damagemult unless ZOfficial.diving?(opponent)
          ZOfficial.doubled(self, damagemult)
        end
      end
    end
    PokeBattle_Move_044.class_eval do
      remove_method :pbModifyDamage

      def pbBaseDamageMultiplier(damagemult, attacker, opponent)
        damagemult = super
        return damagemult unless isConst?(@id, PBMoves, :BULLDOZE)
        ZOfficial.terrain_halved(damagemult, @battle, attacker, opponent)
      end
    end
    [PokeBattle_Move_077, PokeBattle_Move_078].each do |move_class|
      move_class.class_eval do
        def pbBaseDamage(basedmg, attacker, opponent)
          basedmg
        end

        def pbBaseDamageMultiplier(damagemult, attacker, opponent)
          damagemult = super
          return damagemult unless ZOfficial.bouncing?(opponent)
          damagemult * ZOfficial::SKY_DOUBLING
        end

        def pbModifyDamage(damagemult, attacker, opponent)
          damagemult = super
          return damagemult unless ZOfficial.flying?(opponent)
          ZOfficial.doubled(self, damagemult)
        end
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_official_is_fainted, :isFainted?
      def isFainted?
        ZOfficial.after_targets(caller[0].to_s) if ZOfficial.relic_pending?
        return true if ZOfficial.spiky_shield_checking?(self) && ZOfficial.spiky_shield_guarded?(self, caller[0].to_s)
        z_official_is_fainted
      end
    end
  end

  def self.install_field_hooks
    PokeBattle_Move_049.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        return super(attacker, opponent, hitnum, alltargets, showanimation) if pbIsDamaging?
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        opponent.pbReduceStat(PBStats::EVASION, 1, attacker, false, self)
        ZOfficial.defog(attacker, opponent)
        0
      end
    end
    PokeBattle_Move_019.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
        if isConst?(@id, PBMoves, :AROMATHERAPY)
          @battle.pbDisplay(_INTL("¡Un aroma tranquilizador impregnó la zona!"))
        else
          @battle.pbDisplay(_INTL("¡Ha repicado una campana!"))
        end
        active = []
        @battle.battlers.each do |battler|
          next if attacker.pbIsOpposing?(battler.index) || battler.isFainted?
          active.push(battler.pokemonIndex)
          if ZOfficial.cure_immune?(self, attacker, battler)
            @battle.pbDisplay(_INTL("No afecta a {1}...", battler.pbThis(true)))
            next
          end
          next if ZOfficial.cure_screened?(self, attacker, battler)
          ZOfficial.cure_message(@battle, battler.status, battler.pbThis)
          battler.pbCureStatus(false)
        end
        party = @battle.pbParty(attacker.index)
        party.each_with_index do |pokemon, index|
          next if active.include?(index) || !pokemon || pokemon.isEgg? || pokemon.hp <= 0
          ZOfficial.cure_message(@battle, pokemon.status, pokemon.name)
          pokemon.status = 0
          pokemon.statusCount = 0
        end
        0
      end
    end
    [PokeBattle_Move_079, PokeBattle_Move_07A].each do |move_class|
      move_class.class_eval do
        def pbBaseDamageMultiplier(damagemult, attacker, opponent)
          @doubled = ZOfficial.fused?(self, @battle)
          return damagemult unless @doubled
          (damagemult * 2.0).round
        end
      end
    end
    [PokeBattle_Move_07B, PokeBattle_Move_07C, PokeBattle_Move_07D, PokeBattle_Move_07F].each do |move_class|
      move_class.class_eval do
        alias_method :z_official_base_damage, :pbBaseDamage
        def pbBaseDamage(basedmg, attacker, opponent)
          ZOfficial.unsubstituted(opponent) { z_official_base_damage(basedmg, attacker, opponent) }
        end
      end
    end
    PokeBattle_Battle.class_eval do
      attr_accessor :z_official_last_successful

      alias_method :z_official_end_of_round, :pbEndOfRoundPhase
      def pbEndOfRoundPhase
        z_official_end_of_round
        @z_official_last_successful = nil
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_official_use_move, :pbUseMove
      def pbUseMove(choice, specialusage = false)
        ZOfficial.using_move(@battle) { z_official_use_move(choice, specialusage) }
      end
    end
    PokeBattle_Move.class_eval do
      alias_method :z_official_calc_damage, :pbCalcDamage
      def pbCalcDamage(attacker, opponent, options = 0)
        damage = z_official_calc_damage(attacker, opponent, options)
        ZOfficial.move_hit(self, opponent)
        damage
      end
    end
  end

  def self.install_copy_hooks
    PokeBattle_Move_035.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        ZOfficial.shell_smash(self, attacker) ? 0 : -1
      end
    end
    PokeBattle_Move_03A.class_eval do
      alias_method :z_official_belly_drum, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        return z_official_belly_drum(attacker, opponent, hitnum, alltargets, showanimation) unless attacker.totalhp == 1
        @battle.pbDisplay(_INTL("¡Pero falló!"))
        -1
      end
    end
    PokeBattle_Move_055.class_eval do
      alias_method :z_official_psych_up, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ZOfficial.copying(attacker, opponent, false) do
          z_official_psych_up(attacker, opponent, hitnum, alltargets, showanimation)
        end
      end
    end
    PokeBattle_Move_069.class_eval do
      alias_method :z_official_transform, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ZOfficial.copying(attacker, opponent, true) do
          z_official_transform(attacker, opponent, hitnum, alltargets, showanimation)
        end
      end
    end
    PokeBattle_Move_05C.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        last = opponent.lastMoveUsed
        if attacker.effects[PBEffects::Transform] || last <= 0 ||
           isConst?(PBMoveData.new(last).type, PBTypes, :SHADOW) || ZOfficial.fails_mimic?(last) ||
           attacker.moves.any? { |move| move.id == last }
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        index = (0...attacker.moves.length).find { |slot| attacker.moves[slot].id == @id }
        if index.nil?
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        attacker.moves[index] = PokeBattle_Move.pbFromPBMove(@battle, PBMove.new(last))
        @battle.pbDisplay(_INTL("¡{1} aprendió {2}!", attacker.pbThis, PBMoves.getName(last)))
        0
      end
    end
    PokeBattle_Move_05E.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        type = attacker.moves[0].type
        if ZOfficial.type_locked?(attacker) || attacker.pbHasType?(type)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
        attacker.type1 = type
        attacker.type2 = type
        attacker.effects[PBEffects::Type3] = -1
        @battle.pbDisplay(_INTL("¡{1} se transformó en el tipo {2}!", attacker.pbThis, PBTypes.getName(type)))
        0
      end
    end
    [PokeBattle_Move_05F, PokeBattle_Move_060, PokeBattle_Move_061].each do |move_class|
      move_class.class_eval do
        alias_method :z_official_type_change, :pbEffect
        def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
          ZOfficial.changing_type(ZOfficial.type_changed(self, attacker, opponent)) do
            z_official_type_change(attacker, opponent, hitnum, alltargets, showanimation)
          end
        end
      end
    end
    PokeBattle_Move_062.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        types = ZOfficial.reflected_types(opponent)
        if ZOfficial.type_locked?(attacker) || types.empty?
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        attacker.type1 = types[0]
        attacker.type2 = types[types.length - 1]
        attacker.effects[PBEffects::Type3] = opponent.effects[PBEffects::Type3]
        @battle.pbDisplay(_INTL("¡{1} ahora es del mismo tipo que {2}!", attacker.pbThis, opponent.pbThis(true)))
        0
      end
    end
  end

  def self.hidden_power(iv)
    index = 0
    @hidden_power_stats.each_with_index { |stat, bit| index |= (iv[stat] & 1) << bit }
    [@hidden_power_types[index], PBMoveData.new(constant(PBMoves, :HIDDENPOWER)).basedamage]
  end

  def self.stall_count(battle, user)
    count = user.effects[PBEffects::ProtectRate]
    stalled = user.z_official_stalled
    return 1 if count <= 1 || stalled.nil? || battle.turncount - stalled >= STALL_TURNS
    count
  end

  def self.stall_fails?(battle, user, rolled)
    waiting = battle.battlers.any? do |battler|
      !battler.equal?(user) && battle.choices[battler.index][0] == 1 && !battler.hasMovedThisRound?
    end
    count = stall_count(battle, user)
    return false if waiting && (!rolled || count == 1 || battle.pbRandom(count) == 0)
    user.effects[PBEffects::ProtectRate] = 1
    user.z_official_stalled = nil
    battle.pbDisplay(_INTL("¡Pero falló!"))
    true
  end

  def self.stall(battle, user)
    count = stall_count(battle, user)
    user.effects[PBEffects::ProtectRate] = count == 1 ? STALL_FACTOR : [count * STALL_FACTOR, STALL_MAX].min
    user.z_official_stalled = battle.turncount
  end

  def self.break_protect(target)
    broke = false
    PROTECTIONS.each do |name|
      effect = PBEffects.const_get(name)
      next unless target.effects[effect]
      target.effects[effect] = false
      broke = true
    end
    side = target.pbOwnSide
    SIDE_PROTECTIONS.each do |name|
      effect = PBEffects.const_get(name)
      next unless side.effects[effect]
      side.effects[effect] = false
      broke = true
    end
    return unless broke
    target.effects[PBEffects::ProtectRate] = 1
    target.z_official_stalled = nil
  end

  def self.kings_shield_read?(frame)
    ZAbilities.read?(@kings_shield_reads, frame)
  end

  def self.unscreened(battler)
    screen = battler.effects[PBEffects::Substitute]
    battler.effects[PBEffects::Substitute] = 0
    begin
      yield
    ensure
      battler.effects[PBEffects::Substitute] = screen
    end
  end

  def self.spiky_shield_checking?(battler)
    @success_checks.last.equal?(battler)
  end

  def self.spiky_shield_guarded?(battler, frame)
    ZAbilities.read?(@spiky_shield_guard_reads, frame) && battler.hasWorkingAbility(:MAGICGUARD)
  end

  def self.wide_guarded?(move, target)
    target.pbOwnSide.effects[PBEffects::WideGuard] && PBTargets.hasMultipleTargets?(move) &&
      !target.effects[PBEffects::ProtectNegation]
  end

  def self.install_protect_hooks
    PokeBattle_Battler.class_eval do
      attr_accessor :z_official_stalled, :z_official_bonded

      alias_method :z_official_wide_success_check, :pbSuccessCheck
      def pbSuccessCheck(thismove, user, target, turneffects, accuracy = true)
        guarded = user.effects[PBEffects::TwoTurnAttack] == 0 && thismove.pbIsStatus?
        if guarded && ZOfficial.wide_guarded?(thismove, target)
          @battle.pbDisplay(_INTL("¡{1} ha sido protegido por Vastaguardia!", target.pbThis))
          PBDebug.log("[Movimiento falló] La Vastaguardia del lado del oponente ha detenido el ataque")
          return false
        end
        z_official_wide_success_check(thismove, user, target, turneffects, accuracy)
      end

      alias_method :z_official_begin_turn, :pbBeginTurn
      def pbBeginTurn(choice)
        move = choice && choice[0] == 1 ? choice[2] : nil
        @z_official_bonded = @effects[PBEffects::DestinyBond] && !move.nil? && move.function == 0xE7
        z_official_begin_turn(choice)
      end
    end
    PokeBattle_Move_0AA.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        return -1 if ZOfficial.stall_fails?(@battle, attacker, true)
        pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
        attacker.effects[PBEffects::Protect] = true
        ZOfficial.stall(@battle, attacker)
        @battle.pbDisplay(_INTL("¡{1} se está protegiendo!", attacker.pbThis))
        0
      end
    end
    PokeBattle_Move_0E8.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        return -1 if ZOfficial.stall_fails?(@battle, attacker, true)
        pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
        attacker.effects[PBEffects::Endure] = true
        ZOfficial.stall(@battle, attacker)
        @battle.pbDisplay(_INTL("¡{1} se ha fortalecido!", attacker.pbThis))
        0
      end
    end
    [[PokeBattle_Move_0AB, :QuickGuard, "Anticipo"], [PokeBattle_Move_0AC, :WideGuard, "Vastaguardia"]].each do |move_class, guard, shown|
      move_class.class_eval do
        define_method(:z_official_guard) { [PBEffects.const_get(guard), shown] }

        def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
          effect, shown = z_official_guard
          if attacker.pbOwnSide.effects[effect]
            @battle.pbDisplay(_INTL("¡Pero falló!"))
            return -1
          end
          return -1 if ZOfficial.stall_fails?(@battle, attacker, false)
          pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
          attacker.pbOwnSide.effects[effect] = true
          ZOfficial.stall(@battle, attacker)
          if @battle.pbIsOpposing?(attacker.index)
            @battle.pbDisplay(_INTL("¡{1} ha protegido al equipo rival!", shown))
          else
            @battle.pbDisplay(_INTL("¡{1} ha protegido a tu equipo!", shown))
          end
          0
        end
      end
    end
    SHIELDS.each do |move_class, shield|
      Object.const_get(move_class).class_eval do
        define_method(:z_official_shield) { PBEffects.const_get(shield) }

        def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
          effect = z_official_shield
          if attacker.effects[effect]
            @battle.pbDisplay(_INTL("¡Pero falló!"))
            return -1
          end
          return -1 if ZOfficial.stall_fails?(@battle, attacker, true)
          pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
          attacker.effects[effect] = true
          ZOfficial.stall(@battle, attacker)
          @battle.pbDisplay(_INTL("¡{1} se está protegiendo!", attacker.pbThis))
          0
        end
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_official_reduce_stat, :pbReduceStat
      def pbReduceStat(stat, increment, attacker, showMessages, *rest)
        return z_official_reduce_stat(stat, increment, attacker, showMessages, *rest) unless ZOfficial.kings_shield_read?(caller[0].to_s)
        ZOfficial.unscreened(self) { z_official_reduce_stat(stat, ZOfficial::KINGS_SHIELD_DROP, attacker, showMessages, *rest) }
      end
    end
    PokeBattle_Move_0AD.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ZOfficial.break_protect(opponent)
        super
      end
    end
    PokeBattle_Move_0CD.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if @immediate || attacker.effects[PBEffects::TwoTurnAttack] > 0
          pbShowAnimation(@id, attacker, opponent, 1, alltargets, showanimation)
          @battle.pbDisplay(_INTL("¡{1} ha desaparecido!", attacker.pbThis))
        end
        if @immediate
          @battle.pbCommonAnimation("UseItem", attacker, nil)
          @battle.pbDisplay(_INTL("¡{1} ya está listo gracias a su Hierba Única!", attacker.pbThis))
          attacker.pbConsumeItem
        end
        return 0 if attacker.effects[PBEffects::TwoTurnAttack] > 0
        ZOfficial.break_protect(opponent)
        super
      end
    end
    PokeBattle_Move_14D.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if @immediate || attacker.effects[PBEffects::TwoTurnAttack] > 0
          pbShowAnimation(@id, attacker, opponent, 1, alltargets, showanimation)
          @battle.pbDisplay(_INTL("¡{1} desaparece en un abrir y cerrar de ojos!", attacker.pbThis))
        end
        if @immediate
          @battle.pbCommonAnimation("UseItem", attacker, nil)
          @battle.pbDisplay(_INTL("¡{1} ya está listo gracias a la Hierba Única!", attacker.pbThis))
          attacker.pbConsumeItem
        end
        return 0 if attacker.effects[PBEffects::TwoTurnAttack] > 0
        ZOfficial.break_protect(opponent)
        super
      end

      def tramplesMinimize?(param = 1)
        ZOfficial.minimize?(@id)
      end
    end
    PokeBattle_Move_0E7.class_eval do
      alias_method :z_official_destiny_bond, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        return z_official_destiny_bond(attacker, opponent, hitnum, alltargets, showanimation) unless attacker.z_official_bonded
        attacker.z_official_bonded = false
        @battle.pbDisplay(_INTL("¡Pero falló!"))
        -1
      end
    end
  end

  def self.install_power_hooks
    Object.class_eval do
      def pbHiddenPower(iv)
        ZOfficial.hidden_power(iv)
      end
      private :pbHiddenPower
    end
    PokeBattle_Move_090.class_eval do
      def pbBaseDamage(basedmg, attacker, opponent)
        basedmg
      end
    end
    PokeBattle_Battler.class_eval do
      attr_accessor :z_official_round_raised
    end
    PokeBattle_Move_083.class_eval do
      def pbOnStartUse(attacker)
        ZOfficial.round_raise(@battle, attacker)
        super
      end

      def pbBaseDamage(basedmg, attacker, opponent)
        ZOfficial.round_raised?(@battle, attacker) ? basedmg * 2 : basedmg
      end

      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        super
      end
    end
    PokeBattle_Move_084.class_eval do
      def pbBaseDamage(basedmg, attacker, opponent)
        ZOfficial.payback_doubled?(@battle, opponent) ? basedmg * 2 : basedmg
      end
    end
    PokeBattle_Move_087.class_eval do
      alias_method :z_official_weather_power, :pbBaseDamage
      def pbBaseDamage(basedmg, attacker, opponent)
        return basedmg if @battle.pbWeather == PBWeather::STRONGWINDS
        z_official_weather_power(basedmg, attacker, opponent)
      end
    end
    PokeBattle_Move_0C4.class_eval do
      alias_method :z_official_solar_multiplier, :pbBaseDamageMultiplier
      def pbBaseDamageMultiplier(damagemult, attacker, opponent)
        return damagemult if @battle.pbWeather == PBWeather::STRONGWINDS
        z_official_solar_multiplier(damagemult, attacker, opponent)
      end
    end
    PokeBattle_Move_099.class_eval do
      def pbBaseDamage(basedmg, attacker, opponent)
        ZOfficial.electro_ball_power(attacker, opponent)
      end
    end
    PokeBattle_Move_08D.class_eval do
      def pbBaseDamage(basedmg, attacker, opponent)
        ZOfficial.gyro_ball_power(attacker, opponent)
      end
    end
    PokeBattle_Move_08C.class_eval do
      def pbBaseDamage(basedmg, attacker, opponent)
        ZOfficial.crush_grip_power(opponent)
      end
    end
    PokeBattle_Move_091.class_eval do
      def pbBaseDamage(basedmg, attacker, opponent)
        ZOfficial.fury_cutter_power(basedmg, attacker)
      end
    end
    PokeBattle_Move_094.class_eval do
      alias_method :z_official_present_power, :pbBaseDamage
      def pbBaseDamage(basedmg, attacker, opponent)
        power = z_official_present_power(basedmg, attacker, opponent)
        ZOfficial::PRESENT_POWERS.fetch(power, power)
      end
    end
    PokeBattle_Move_095.class_eval do
      def pbBaseDamage(basedmg, attacker, opponent)
        @calcbasedmg
      end
    end
  end

  def self.install_call_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_official_unchosen_try, :pbTryUseMove
      attr_accessor :z_official_tormented

      def pbTryUseMove(choice, thismove, turneffects)
        ZOfficial.unchosen_during(self, thismove, turneffects) { z_official_unchosen_try(choice, thismove, turneffects) }
      end
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_official_choosable, :pbCanChooseMove?
      def pbCanChooseMove?(idxPokemon, idxMove, showMessages, sleeptalk = false)
        choosable = ZOfficial.choosable_during(@battlers[idxPokemon], idxMove) do
          z_official_choosable(idxPokemon, idxMove, showMessages, sleeptalk)
        end
        return choosable if !choosable || sleeptalk
        !ZOfficial.flag_refused?(self, @battlers[idxPokemon], idxMove, showMessages)
      end
    end
    PokeBattle_Move_0B7.class_eval do
      alias_method :z_official_torment, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        result = z_official_torment(attacker, opponent, hitnum, alltargets, showanimation)
        ZOfficial.torment_landed(@battle, opponent) if result == 0
        result
      end
    end
    PokeBattle_Move_0B9.class_eval do
      alias_method :z_official_disable, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        result = z_official_disable(attacker, opponent, hitnum, alltargets, showanimation)
        opponent.effects[PBEffects::Disable] = ZOfficial.disable_rounds(@battle, opponent) if result == 0
        result
      end
    end
    PokeBattle_Move_0BA.class_eval do
      alias_method :z_official_taunt, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        result = z_official_taunt(attacker, opponent, hitnum, alltargets, showanimation)
        opponent.effects[PBEffects::Taunt] = ZOfficial.taunt_rounds(@battle, opponent) if result == 0
        result
      end
    end
    PokeBattle_Move_0BC.class_eval do
      alias_method :z_official_encore, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if ZOfficial.fails_encore?(opponent.lastMoveUsed)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        result = z_official_encore(attacker, opponent, hitnum, alltargets, showanimation)
        opponent.effects[PBEffects::Encore] = ZOfficial.encore_rounds(@battle, opponent) if result == 0
        result
      end
    end
    PokeBattle_Move_0B4.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ZAbilities.drowsy_during(attacker) do
          slots = ZOfficial.sleep_talk_slots(attacker)
          if attacker.status != PBStatuses::SLEEP || slots.empty?
            @battle.pbDisplay(_INTL("¡Pero falló!"))
            -1
          else
            pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
            slot = slots[@battle.pbRandom(slots.length)]
            attacker.pbUseMoveSimple(attacker.moves[slot].id, slot, attacker.pbOppositeOpposing.index)
            0
          end
        end
      end
    end
    PokeBattle_Move_0B5.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        moves = ZOfficial.assist_moves(@battle, attacker)
        if moves.empty?
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
        attacker.pbUseMoveSimple(moves[@battle.pbRandom(moves.length)])
        0
      end
    end
  end

  def self.install_target_hooks
    PokeBattle_Move_0C3.class_eval do
      attr_accessor :z_official_charged
      alias_method :z_official_charge, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        unless @z_official_charged
          @z_official_charged = true
          return z_official_charge(attacker, opponent, hitnum, alltargets, showanimation)
        end
        return 0 if attacker.effects[PBEffects::TwoTurnAttack] > 0
        super(attacker, opponent, hitnum, alltargets, showanimation)
      end
    end
    PokeBattle_Move_0A6.class_eval do
      alias_method :z_official_lock_on, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if ZOfficial.locked_on?(attacker)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        ret = z_official_lock_on(attacker, opponent, hitnum, alltargets, showanimation)
        ZOfficial.lock_on(attacker, opponent) if ret == 0
        ret
      end
    end
    PokeBattle_Battler.class_eval do
      attr_accessor :z_official_lock

      alias_method :z_official_lock_init, :pbInitEffects
      def pbInitEffects(batonpass)
        z_official_lock_init(batonpass)
        @z_official_lock = nil
      end

      alias_method :z_official_locked_success_check, :pbSuccessCheck
      def pbSuccessCheck(thismove, user, target, turneffects, accuracy = true)
        ZOfficial.lock_during(user, target) do
          z_official_locked_success_check(thismove, user, target, turneffects, accuracy)
        end
      end
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_official_lock_round, :pbEndOfRoundPhase
      def pbEndOfRoundPhase
        z_official_lock_round
        ZOfficial.locks_lapse(self)
      end
    end
    [PokeBattle_Move_0A7, PokeBattle_Move_0A8].each do |klass|
      klass.class_eval do
        alias_method :z_official_identify, :pbEffect
        def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
          if ZOfficial.identified?(opponent)
            @battle.pbDisplay(_INTL("¡Pero falló!"))
            return -1
          end
          z_official_identify(attacker, opponent, hitnum, alltargets, showanimation)
        end
      end
    end
    PokeBattle_Move_09C.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        unless ZOfficial.helped?(@battle, opponent)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        opponent.effects[PBEffects::HelpingHand] = ZOfficial.helps(opponent) + 1
        @battle.pbDisplay(_INTL("¡{1} está listo para ayudar a {2}!", attacker.pbThis, opponent.pbThis(true)))
        0
      end
    end
    PokeBattle_Move.class_eval do
      alias_method :z_official_helped_damage, :pbCalcDamage
      def pbCalcDamage(attacker, opponent, options = 0)
        return z_official_helped_damage(attacker, opponent, options) if (options & PokeBattle_Move::SELFCONFUSE) != 0
        ZOfficial.helped_during(attacker) { z_official_helped_damage(attacker, opponent, options) }
      end
    end
    [PokeBattle_Move_0BB, PokeBattle_Move_0F8].each do |klass|
      klass.class_eval do
        alias_method :z_official_screened, :pbEffect
        def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
          if opponent.effects[PBEffects::Substitute] > 0 && !ignoresSubstitute?(attacker)
            @battle.pbDisplay(_INTL("¡Pero falló!"))
            return -1
          end
          z_official_screened(attacker, opponent, hitnum, alltargets, showanimation)
        end
      end
    end
    PokeBattle_Move_0F3.class_eval do
      alias_method :z_official_bestow, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ZOfficial.unsubstituted(opponent) { z_official_bestow(attacker, opponent, hitnum, alltargets, showanimation) }
      end
    end
  end

  def self.sticky_held?(attacker, opponent)
    !opponent.isFainted? && !attacker.hasMoldBreaker && opponent.hasWorkingAbility(:STICKYHOLD)
  end

  def self.install_item_hooks
    PokeBattle_Move_096.class_eval do
      def pbOnStartUse(attacker)
        @z_official_gift = false
        if !pbIsBerry?(attacker.item) || attacker.effects[PBEffects::Embargo] > 0 ||
           @battle.field.effects[PBEffects::MagicRoom] > 0 || attacker.hasWorkingAbility(:KLUTZ)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return false
        end
        @berry = attacker.item
        @z_official_gift = true
        true
      end

      def z_official_give(attacker)
        return unless @z_official_gift
        @z_official_gift = false
        attacker.pbConsumeItem
      end

      def pbEffectAfterHit(attacker, opponent, turneffects)
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_official_gift_against_target, :pbProcessMoveAgainstTarget
      def pbProcessMoveAgainstTarget(thismove, user, target, *args)
        thismove.z_official_give(user) if thismove.is_a?(PokeBattle_Move_096)
        z_official_gift_against_target(thismove, user, target, *args)
      end
    end
    PokeBattle_Move_0F0.class_eval do
      alias_method :z_official_knock_off_damage, :pbModifyDamage
      def pbModifyDamage(damagemult, attacker, opponent)
        return damagemult if opponent.item == 0
        z_official_knock_off_damage(damagemult, attacker, opponent)
      end
    end
    PokeBattle_Move_0F4.class_eval do
      def pbEffectAfterHit(attacker, opponent, turneffects)
        return if attacker.isFainted? || opponent.isFainted? || !pbIsBerry?(opponent.item)
        return if opponent.damagestate.calcdamage <= 0 || opponent.damagestate.substitute
        return if !attacker.hasMoldBreaker && opponent.hasWorkingAbility(:STICKYHOLD)
        item = opponent.item
        opponent.pbConsumeItem(false, false)
        @battle.pbDisplay(_INTL("¡{1} robó y se comió la {2} del oponente!", attacker.pbThis, PBItems.getName(item)))
        attacker.pbActivateBerryEffect(item, false)
        partner = attacker.pbPartner
        return unless attacker.item == 0 && partner && partner.hasWorkingAbility(:SYMBIOSIS)
        return unless partner.item > 0 && !@battle.pbIsUnlosableItem(partner, partner.item) &&
                      !@battle.pbIsUnlosableItem(attacker, partner.item)
        @battle.pbDisplay(_INTL("¡{2} de {1} le dejó compartir su {3} con {4}!", partner.pbThis,
                                PBAbilities.getName(partner.ability), PBItems.getName(partner.item),
                                attacker.pbThis(true)))
        attacker.item = partner.item
        partner.item = 0
        partner.effects[PBEffects::Unburden] = true
        attacker.pbBerryCureCheck
      end
    end
    PokeBattle_Move_0F5.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ret = super(attacker, opponent, hitnum, alltargets, showanimation)
        return ret if attacker.isFainted? || opponent.damagestate.calcdamage <= 0 || opponent.damagestate.substitute
        return ret unless pbIsBerry?(opponent.item) || (USENEWBATTLEMECHANICS && pbIsGem?(opponent.item))
        if ZOfficial.sticky_held?(attacker, opponent)
          @battle.pbDisplay(_INTL("¡{2} de {1} hizo ineficaz {3}!", opponent.pbThis,
                                  PBAbilities.getName(opponent.ability), @name))
          return ret
        end
        itemname = PBItems.getName(opponent.item)
        opponent.pbConsumeItem(false, false)
        @battle.pbDisplay(_INTL("¡La {2} de {1} fue quemada!", opponent.pbThis, itemname))
        ret
      end
    end
    PokeBattle_Move_0F6.class_eval do
      alias_method :z_official_recycle, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if attacker.item != 0
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        z_official_recycle(attacker, opponent, hitnum, alltargets, showanimation)
      end
    end
  end

  def self.modified(value, modifier)
    (value * modifier + ZAbilities::MODIFIER_BASE / 2 - 1) / ZAbilities::MODIFIER_BASE
  end

  def self.secret_terrain(battle)
    SECRET_TERRAINS.find { |name| battle.field.effects[PBEffects.const_get(name)] > 0 }
  end

  def self.secret_power(move, attacker, opponent, terrain)
    case terrain
    when :ElectricTerrain
      opponent.pbParalyze(attacker) if opponent.pbCanParalyze?(attacker, false, move)
    when :GrassyTerrain
      opponent.pbSleep if opponent.pbCanSleep?(attacker, false, move)
    else
      stat = terrain == :MistyTerrain ? PBStats::SPATK : PBStats::SPEED
      opponent.pbReduceStat(stat, 1, attacker, false, move) if opponent.pbCanReduceStatStage?(stat, attacker, false, move)
    end
  end

  def self.recoil(attacker, turneffects)
    total = turneffects[PBEffects::TotalDamage]
    return if attacker.isFainted? || total <= 0
    return if attacker.hasWorkingAbility(:ROCKHEAD) || attacker.hasWorkingAbility(:MAGICGUARD) ||
              attacker.hasWorkingItem(:CASCOPROTECTOR) || attacker.hasWorkingAbility(:CABEZAHIELO)
    attacker.pbReduceHP((total * RECOIL_SHARE[0] + RECOIL_SHARE[1] / 2) / RECOIL_SHARE[1])
    attacker.battle.pbDisplay(_INTL("¡{1} es dañado por el retroceso!", attacker.pbThis))
  end

  def self.weather_heal(weather)
    return SUN_HEAL if SUN_WEATHERS.any? { |name| weather == getConst(PBWeather, name) }
    return RAIN_HEAL if QUARTER_WEATHERS.any? { |name| weather == getConst(PBWeather, name) }
    CLEAR_HEAL
  end

  def self.install_hit_hooks
    PokeBattle_Move_0C0.class_eval do
      alias_method :z_official_num_hits, :pbNumHits
      def pbNumHits(attacker)
        if ZAbilities.ash_shuriken?(self, attacker) || attacker.hasWorkingAbility(:SKILLLINK) ||
           attacker.hasWorkingItem(:LOADEDDICE)
          return z_official_num_hits(attacker)
        end
        ZOfficial::MULTI_HITS[@battle.pbRandom(ZOfficial::MULTI_HITS.length)]
      end
    end
    PokeBattle_Move_0BF.class_eval do
      alias_method :z_official_triple_start, :pbOnStartUse
      def pbOnStartUse(attacker)
        ret = z_official_triple_start(attacker)
        @checks = false if attacker.hasWorkingAbility(:SKILLLINK)
        ret
      end
    end
    PokeBattle_Move_0A4.class_eval do
      alias_method :z_official_secret_power, :pbAdditionalEffect
      def pbAdditionalEffect(attacker, opponent)
        terrain = ZOfficial.secret_terrain(@battle)
        return z_official_secret_power(attacker, opponent) unless terrain
        return if opponent.damagestate.substitute
        ZOfficial.secret_power(self, attacker, opponent, terrain)
      end
    end
    [PokeBattle_Move_0FB, PokeBattle_Move_0FD, PokeBattle_Move_0FE].each do |recoiling|
      recoiling.class_eval do
        def pbEffectAfterHit(attacker, opponent, turneffects)
          ZOfficial.recoil(attacker, turneffects)
        end
      end
    end
    PokeBattle_Move_0D7.class_eval do
      alias_method :z_official_wish, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ret = z_official_wish(attacker, opponent, hitnum, alltargets, showanimation)
        attacker.effects[PBEffects::WishAmount] = attacker.totalhp / 2 if ret == 0
        ret
      end
    end
    PokeBattle_Move_0D8.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if attacker.hp == attacker.totalhp
          @battle.pbDisplay(_INTL("¡La salud de {1} está completa!", attacker.pbThis))
          return -1
        end
        hpgain = ZOfficial.modified(attacker.totalhp, ZOfficial.weather_heal(@battle.pbWeather))
        pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
        attacker.pbRecoverHP(hpgain, true)
        @battle.pbDisplay(_INTL("{1} recuperó salud.", attacker.pbThis))
        0
      end
    end
    PokeBattle_Move_0DF.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if opponent.effects[PBEffects::Substitute] > 0 && !ignoresSubstitute?(attacker)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        if opponent.hp == opponent.totalhp
          @battle.pbDisplay(_INTL("¡Los PS de {1} están al máximo!", opponent.pbThis))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        hpgain = (opponent.totalhp + 1) / 2
        if attacker.hasWorkingAbility(:MEGALAUNCHER)
          hpgain = ZOfficial.modified(opponent.totalhp, ZOfficial::MEGA_LAUNCHER_HEAL)
        end
        opponent.pbRecoverHP(hpgain, true)
        @battle.pbDisplay(_INTL("¡{1} recuperó su salud!", opponent.pbThis))
        0
      end
    end
  end

  def self.terrain_guarding?(battle)
    battle.field.effects[PBEffects::GrassyTerrain] > 0 || battle.field.effects[PBEffects::PsychicTerrain] > 0
  end

  def self.terrain_spared?(battler, frame)
    field = battler.battle.field
    if field.effects[PBEffects::GrassyTerrain] > 0 && ZAbilities.read?(@grassy_heal_reads, frame)
      return semi_invulnerable?(battler)
    end
    return false unless field.effects[PBEffects::PsychicTerrain] > 0 && ZAbilities.read?(@psychic_guard_reads, frame)
    user = @success_checks.last
    semi_invulnerable?(battler) || (!user.nil? && !user.pbIsOpposing?(battler.index))
  end

  def self.success_checked(user)
    @success_checks.push(user)
    begin
      yield
    ensure
      @success_checks.pop
    end
  end

  def self.misted?(battler, attacker)
    battler.battle.field.effects[PBEffects::MistyTerrain] > 0 &&
      !battler.isAirborne?(!attacker.nil? && attacker.hasMoldBreaker) && !semi_invulnerable?(battler)
  end

  def self.misty_confusion(battler, show)
    battler.battle.pbDisplay(_INTL(MISTY_CONFUSION_TEXT, battler.pbThis(true))) if show
    false
  end

  def self.install_terrain_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_official_airborne, :isAirborne?
      def isAirborne?(ignoreability = false)
        return true if ZOfficial.terrain_guarding?(@battle) && ZOfficial.terrain_spared?(self, caller[0].to_s)
        z_official_airborne(ignoreability)
      end

      alias_method :z_official_success_check, :pbSuccessCheck
      def pbSuccessCheck(thismove, user, target, turneffects, accuracy = true)
        ZOfficial.success_checked(user) { z_official_success_check(thismove, user, target, turneffects, accuracy) }
      end

      alias_method :z_official_can_confuse, :pbCanConfuse?
      def pbCanConfuse?(attacker = nil, showMessages = true, move = nil)
        screened = @effects[PBEffects::Substitute] > 0 && (!move || !move.ignoresSubstitute?(attacker))
        if isFainted? || @effects[PBEffects::Confusion] > 0 || screened || !ZOfficial.misted?(self, attacker)
          return z_official_can_confuse(attacker, showMessages, move)
        end
        ZOfficial.misty_confusion(self, showMessages)
      end

      alias_method :z_official_can_confuse_self, :pbCanConfuseSelf?
      def pbCanConfuseSelf?(showMessages)
        if isFainted? || @effects[PBEffects::Confusion] > 0 || !ZOfficial.misted?(self, nil)
          return z_official_can_confuse_self(showMessages)
        end
        ZOfficial.misty_confusion(self, showMessages)
      end
    end
  end

  def self.pledge_waits?(move, user)
    return false unless PLEDGES.include?(move.function) && user.effects[PBEffects::FirstPledge] == 0
    battle = user.battle
    partner = user.pbPartner
    return false unless battle.doublebattle && partner && !partner.isFainted? && !partner.hasMovedThisRound?
    choice = battle.choices[partner.index]
    return false unless choice[0] == 1 && choice[2] && choice[2].id > 0
    PLEDGES.include?(choice[2].function) && choice[2].function != move.function
  end

  def self.pledge_wait(move, user)
    partner = user.pbPartner
    partner.effects[PBEffects::FirstPledge] = move.function
    partner.effects[PBEffects::MoveNext] = true
    user.battle.pbDisplay(_INTL(PLEDGE_WAITING_TEXT, user.pbThis, partner.pbThis(true)))
  end

  def self.pledge_combined(move, attacker, opponent, first)
    combined = PLEDGE_SIDES[[first, move.function].sort]
    return if combined.nil? || opponent.nil? || opponent.damagestate.calcdamage <= 0
    name, own, animation, player_text, foe_text = combined
    side = own ? attacker.pbOwnSide : attacker.pbOpposingSide
    effect = PBEffects.const_get(name)
    return if side.effects[effect] > 0
    side.effects[effect] = PLEDGE_TURNS
    battle = attacker.battle
    player = own != battle.pbIsOpposing?(attacker.index)
    battle.pbDisplay(_INTL(player ? player_text : foe_text))
    battle.pbCommonAnimation(player ? animation : animation + "Opp", nil, nil)
  end

  def self.stab_forced(battler)
    @stab_forced.push(battler)
    begin
      yield
    ensure
      @stab_forced.pop
    end
  end

  def self.stab_forcing?(battler)
    !@stab_forced.empty? && @stab_forced.last.equal?(battler)
  end

  def self.stab_read?(frame)
    ZAbilities.read?(@stab_reads, frame)
  end

  def self.swamped_speed(battler)
    side = battler.pbOwnSide
    swamp = side.effects[PBEffects::Swamp]
    return yield if swamp <= 0
    side.effects[PBEffects::Swamp] = 0
    begin
      speed = yield
    ensure
      side.effects[PBEffects::Swamp] = swamp
    end
    [modified(speed, SWAMP_SPEED), 1].max
  end

  def self.sea_of_fire_up?(battle)
    battle.sides.any? { |side| side.effects[PBEffects::SeaOfFire] > 0 }
  end

  def self.sea_of_fire_read?(frame)
    ZAbilities.read?(@sea_of_fire_reads, frame)
  end

  def self.round_ending(battle)
    return yield if battle.instance_variable_defined?(:@battle)
    battle.instance_variable_set(:@battle, battle)
    begin
      yield
    ensure
      battle.send(:remove_instance_variable, :@battle)
    end
  end

  def self.install_pledge_hooks
    [PokeBattle_Move_106, PokeBattle_Move_107, PokeBattle_Move_108].each do |move_class|
      move_class.class_eval do
        def pbBaseDamage(basedmg, attacker, opponent)
          @doubledamage ? ZOfficial::PLEDGE_POWER : basedmg
        end

        def pbCalcDamage(attacker, opponent, options = 0)
          return super(attacker, opponent, options) unless @doubledamage
          ZOfficial.stab_forced(attacker) { super(attacker, opponent, options) }
        end

        def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
          first = attacker.effects[PBEffects::FirstPledge]
          attacker.effects[PBEffects::FirstPledge] = 0
          ret = super(attacker, opponent, hitnum, alltargets, showanimation)
          ZOfficial.pledge_combined(self, attacker, opponent, first)
          ret
        end
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_official_pledge_against_target, :pbProcessMoveAgainstTarget
      def pbProcessMoveAgainstTarget(thismove, user, target, *args)
        if ZOfficial.pledge_waits?(thismove, user)
          ZOfficial.pledge_wait(thismove, user)
          return false
        end
        z_official_pledge_against_target(thismove, user, target, *args)
      end
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_official_weather, :pbWeather
      def pbWeather
        return 0 if ZOfficial.sea_of_fire_up?(self) && ZOfficial.sea_of_fire_read?(caller[0].to_s)
        z_official_weather
      end

      alias_method :z_official_pledge_round, :pbEndOfRoundPhase
      def pbEndOfRoundPhase
        ZOfficial.round_ending(self) { z_official_pledge_round }
      end
    end
  end

  def self.veil_turns(user)
    user.hasWorkingItem(:LIGHTCLAY) ? VEIL_CLAY_TURNS : VEIL_TURNS
  end

  def self.screen_up?(move, side)
    (side.effects[PBEffects::Reflect] > 0 && move.pbIsPhysical?(move.type)) ||
      (side.effects[PBEffects::LightScreen] > 0 && move.pbIsSpecial?(move.type))
  end

  def self.screened(move, attacker, opponent, finaldamagemult, no_reflect)
    side = opponent.pbOwnSide
    return finaldamagemult if attacker.equal?(opponent) || no_reflect
    return finaldamagemult if opponent.damagestate.critical || attacker.hasWorkingAbility(:INFILTRATOR)
    return finaldamagemult unless side.z_aurora_veil > 0 || screen_up?(move, side)
    modifier = move.battle.doublebattle ? SCREEN_DOUBLE : SCREEN_SINGLE
    (finaldamagemult * modifier / ZAbilities::MODIFIER_BASE.to_f).round
  end

  def self.shatter(move, target)
    return unless move.is_a?(PokeBattle_Move_10A)
    battle = move.battle
    side = target.pbOwnSide
    text = battle.pbIsOpposing?(target.index) ? 0 : 1
    move.z_shattered = false
    [PBEffects::Reflect, PBEffects::LightScreen].each_with_index do |effect, index|
      next unless side.effects[effect] > 0
      side.effects[effect] = 0
      move.z_shattered = true
      battle.pbDisplay(_INTL(SCREEN_BREAK_TEXTS[index][text]))
    end
    return unless side.z_aurora_veil > 0
    side.z_aurora_veil = 0
    move.z_shattered = true
    battle.pbDisplay(_INTL(VEIL_BREAK_TEXTS[text]))
  end

  def self.veil_count_down(battle)
    return if battle.decision > 0
    battle.sides.each_with_index do |side, index|
      next if side.z_aurora_veil <= 0
      side.z_aurora_veil -= 1
      battle.pbDisplay(_INTL(VEIL_END_TEXTS[index])) if side.z_aurora_veil == 0
    end
  end

  def self.install_veil_hooks
    PokeBattle_ActiveSide.class_eval do
      attr_writer :z_aurora_veil

      def z_aurora_veil
        @z_aurora_veil || 0
      end
    end
    PokeBattle_Move_927.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        side = attacker.pbOwnSide
        if @battle.pbWeather != PBWeather::HAIL || side.z_aurora_veil > 0
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        side.z_aurora_veil = ZOfficial.veil_turns(attacker)
        @battle.pbDisplay(_INTL(ZOfficial::VEIL_SIDE_TEXTS[@battle.pbIsOpposing?(attacker.index) ? 1 : 0]))
        0
      end
    end
    PokeBattle_Move_10A.class_eval do
      attr_accessor :z_shattered

      remove_method :pbEffect

      def pbShowAnimation(id, attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        hitnum = 1 if @z_shattered
        @z_shattered = false
        super(id, attacker, opponent, hitnum, alltargets, showanimation)
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_official_shatter_success_check, :pbSuccessCheck
      def pbSuccessCheck(thismove, user, target, turneffects, accuracy = true)
        thismove.z_shattered = false if thismove.is_a?(PokeBattle_Move_10A)
        z_official_shatter_success_check(thismove, user, target, turneffects, accuracy)
      end
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_official_veil_round, :pbEndOfRoundPhase
      def pbEndOfRoundPhase
        z_official_veil_round
        ZOfficial.veil_count_down(self)
      end
    end
  end

  def self.staged_attack(battler)
    stage = battler.stages[PBStats::ATTACK] + STAGE_OFFSET
    battler.attack * STAGE_MULTIPLIERS[stage] / STAGE_DIVISORS[stage]
  end

  def self.screened?(move, user, target)
    target.effects[PBEffects::Substitute] > 0 && !move.ignoresSubstitute?(user)
  end

  def self.substitute_stops?(move, user, target)
    screened?(move, user, target) && !listed?(BYPASS_SUBSTITUTE_FLAG, move.id)
  end

  def self.lowered?(move, user, target, drops)
    showanim = true
    lowered = false
    drops.each do |stat, increment|
      next unless target.pbReduceStat(stat, increment, user, false, move, showanim)
      showanim = false
      lowered = true
    end
    target.pbCanReduceStatStage?(drops[0][0], user, true, move) unless lowered
    lowered
  end

  def self.sapped(user, target, hpgain)
    battle = user.battle
    if target.hasWorkingAbility(:LIQUIDOOZE)
      user.pbReduceHP(hpgain, true)
      battle.pbDisplay(_INTL("¡{1} ha absorbido el lodo líquido!", user.pbThis))
      return false
    end
    return false if user.effects[PBEffects::HealBlock] > 0 || user.hp == user.totalhp
    hpgain = (hpgain * 1.3).floor if user.hasWorkingItem(:BIGROOT)
    user.pbRecoverHP(hpgain, true)
    battle.pbDisplay(_INTL("¡La energía de {1} ha sido absorbida!", target.pbThis))
    true
  end

  def self.install_stat_hooks
    PokeBattle_Move_902.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if ZOfficial.screened?(self, attacker, opponent) || opponent.pbTooLow?(PBStats::ATTACK)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        sapped = ZOfficial.staged_attack(opponent)
        lowered = opponent.pbReduceStat(PBStats::ATTACK, 1, attacker, true, self)
        healed = ZOfficial.sapped(attacker, opponent, sapped)
        return 0 if lowered || healed
        @battle.pbDisplay(_INTL("¡Pero falló!"))
        -1
      end
    end
    PokeBattle_Move_CF14.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if ZOfficial.screened?(self, attacker, opponent)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        ZOfficial.lowered?(self, attacker, opponent, [[PBStats::ATTACK, 1], [PBStats::SPATK, 1]]) ? 0 : -1
      end
    end
    PokeBattle_Move_1B9.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        return super if pbIsDamaging?
        if ZOfficial.screened?(self, attacker, opponent)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        lowered = opponent.pbReduceStat(PBStats::SPEED, ZOfficial::TOXIC_THREAD_DROP, attacker, true, self)
        poisoned = opponent.pbCanPoison?(attacker, true, self)
        opponent.pbPoison(attacker) if poisoned
        lowered || poisoned ? 0 : -1
      end

      def pbAdditionalEffect(attacker, opponent)
        return if opponent.damagestate.substitute
        opponent.pbReduceStat(PBStats::SPEED, ZOfficial::TOXIC_THREAD_DROP, attacker, false, self, false)
        opponent.pbPoison(attacker) if opponent.pbCanPoison?(attacker, false, self)
      end
    end
    PokeBattle_Move_140.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        drops = [[PBStats::ATTACK, 1], [PBStats::SPATK, 1], [PBStats::SPEED, 1]]
        if opponent.status != PBStatuses::POISON ||
           !drops.any? { |stat, _| opponent.pbCanReduceStatStage?(stat, attacker, false, self) }
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        ZOfficial.lowered?(self, attacker, opponent, drops)
        0
      end
    end
    PokeBattle_Move_136.class_eval do
      def pbOnStartUse(attacker)
        @z_official_rolled = nil
        super
      end

      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ret = super
        @z_official_rolled ||= opponent if opponent.damagestate.calcdamage > 0
        ret
      end

      def pbAdditionalEffect(attacker, opponent)
        return unless opponent.equal?(@z_official_rolled)
        return unless attacker.pbCanIncreaseStatStage?(PBStats::DEFENSE, attacker, false, self)
        attacker.pbIncreaseStat(PBStats::DEFENSE, ZOfficial::DIAMOND_STORM_RAISE, attacker, false, self)
      end
    end
    PokeBattle_Move_150.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ret = super
        if opponent.damagestate.calcdamage > 0 && opponent.isFainted? &&
           attacker.pbCanIncreaseStatStage?(PBStats::ATTACK, attacker, false, self)
          attacker.pbIncreaseStat(PBStats::ATTACK, ZOfficial::FELL_STINGER_RAISE, attacker, false, self)
        end
        ret
      end
    end
    PokeBattle_Move_151.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if isSoundBased? && !attacker.hasMoldBreaker && opponent.hasWorkingAbility(:SOUNDPROOF)
          @battle.pbDisplay(_INTL("¡{2} de {1} lo hace inmune a {3}!", opponent.pbThis,
                                  PBAbilities.getName(opponent.ability), name))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        return -1 unless ZOfficial.lowered?(self, attacker, opponent, [[PBStats::ATTACK, 1], [PBStats::SPATK, 1]])
        if !attacker.isFainted? && @battle.pbCanChooseNonActive?(attacker.index) &&
           !@battle.pbAllFainted?(@battle.pbParty(opponent.index))
          attacker.effects[PBEffects::Uturn] = true
        end
        0
      end
    end
    PokeBattle_Move_110.class_eval do
      def pbEffectAfterHit(attacker, opponent, turneffects)
        return if attacker.isFainted?
        return if turneffects[PBEffects::TotalDamage] <= 0 && !(opponent && opponent.damagestate.calcdamage > 0)
        if attacker.effects[PBEffects::MultiTurn] > 0
          mtattack = PBMoves.getName(attacker.effects[PBEffects::MultiTurnAttack])
          mtuser = @battle.battlers[attacker.effects[PBEffects::MultiTurnUser]]
          @battle.pbDisplay(_INTL("¡{1} se liberó de {3} de {2}!", attacker.pbThis, mtuser.pbThis(true), mtattack))
          attacker.effects[PBEffects::MultiTurn] = 0
          attacker.effects[PBEffects::MultiTurnAttack] = 0
          attacker.effects[PBEffects::MultiTurnUser] = -1
        end
        if attacker.effects[PBEffects::LeechSeed] >= 0
          attacker.effects[PBEffects::LeechSeed] = -1
          @battle.pbDisplay(_INTL("¡{1} se liberó de las drenadoras!", attacker.pbThis))
        end
        side = attacker.pbOwnSide
        if side.effects[PBEffects::StealthRock]
          side.effects[PBEffects::StealthRock] = false
          @battle.pbDisplay(_INTL("¡{1} se deshizo de las piedras puntiagudas!", attacker.pbThis))
        end
        if side.effects[PBEffects::Spikes] > 0
          side.effects[PBEffects::Spikes] = 0
          @battle.pbDisplay(_INTL("¡{1} se deshizo de las púas!", attacker.pbThis))
        end
        if side.effects[PBEffects::ToxicSpikes] > 0
          side.effects[PBEffects::ToxicSpikes] = 0
          @battle.pbDisplay(_INTL("¡{1} se deshizo de las púas venenosas!", attacker.pbThis))
        end
        if side.effects[PBEffects::StickyWeb]
          side.effects[PBEffects::StickyWeb] = false
          @battle.pbDisplay(_INTL("¡{1} se deshizo de la red pegajosa!", attacker.pbThis))
        end
      end
    end
  end

  def self.flying_type?(battler)
    battler.pbHasType?(:FLYING) && !battler.effects[PBEffects::Roost]
  end

  def self.held_down?(battler)
    battler.hasWorkingItem(:IRONBALL) || battler.effects[PBEffects::Ingrain] ||
      battler.battle.field.effects[PBEffects::Gravity] > 0
  end

  def self.smack_down(battler)
    flying = SMACK_DOWN_FLIGHTS.include?(PBMoveData.new(battler.effects[PBEffects::TwoTurnAttack]).function)
    battler.effects[PBEffects::TwoTurnAttack] = 0 if flying
    if battler.effects[PBEffects::SmackDown]
      battler.battle.pbDisplay(_INTL(SMACK_DOWN_TEXT, battler.pbThis)) if flying
      return
    end
    applies = (flying_type?(battler) || battler.hasWorkingAbility(:LEVITATE)) && !held_down?(battler)
    applies ||= flying
    if battler.effects[PBEffects::MagnetRise] > 0
      battler.effects[PBEffects::MagnetRise] = 0
      applies = true
    end
    if battler.effects[PBEffects::Telekinesis] > 0
      battler.effects[PBEffects::Telekinesis] = 0
      applies = true
    end
    return unless applies
    battler.effects[PBEffects::SmackDown] = true
    battler.battle.pbDisplay(_INTL(SMACK_DOWN_TEXT, battler.pbThis))
  end

  def self.arrows_neutral?(type, attacker, target)
    return false unless isConst?(type, PBTypes, :GROUND) && flying_type?(target)
    return false if target.effects[PBEffects::SmackDown] || held_down?(target)
    return true unless target.hasWorkingItem(:RINGTARGET)
    lifted = target.effects[PBEffects::MagnetRise] > 0 || target.effects[PBEffects::Telekinesis] > 0
    lifted || (target.hasWorkingAbility(:LEVITATE) && !attacker.hasMoldBreaker)
  end

  def self.telekinesis_immune?(battler)
    pokemon = battler.pokemon
    return false unless pokemon
    return true if TELEKINESIS_IMMUNE.any? { |name| isConst?(pokemon.species, PBSpecies, name) }
    isConst?(pokemon.species, PBSpecies, TELEKINESIS_MEGA_IMMUNE) && !MultipleForms.call("getUnmegaForm", pokemon).nil?
  end

  def self.powder_immune?(battler)
    battler.pbHasType?(:GRASS) || battler.hasWorkingAbility(:OVERCOAT) || battler.hasWorkingItem(:SAFETYGOGGLES)
  end

  def self.drained(target, numerator, denominator)
    lost = target.damagestate.hplost * numerator
    return (lost + denominator - 1) / denominator if target.damagestate.substitute
    (2 * lost + denominator) / (2 * denominator)
  end

  def self.drain(move, user, target)
    numerator, denominator, ooze_text, drain_text = DRAINS[move.function]
    hpgain = drained(target, numerator, denominator)
    return if hpgain <= 0
    battle = user.battle
    if target.hasWorkingAbility(:LIQUIDOOZE, true)
      return if user.hasWorkingAbility(:MAGICGUARD)
      user.pbReduceHP(hpgain, true)
      battle.pbDisplay(_INTL(ooze_text, user.pbThis))
    elsif user.effects[PBEffects::HealBlock] == 0
      hpgain = modified(hpgain, BIG_ROOT_HEAL) if user.hasWorkingItem(:BIGROOT)
      hpgain = (user.totalhp + 1) / 4 if user.hasWorkingItem(:RAIZANCESTRAL)
      user.pbRecoverHP(hpgain, true)
      battle.pbDisplay(_INTL(drain_text, target.pbThis))
    end
  end

  def self.install_ground_hooks
    PokeBattle_Move_11C.class_eval do
      alias_method :z_official_smack_down_power, :pbBaseDamage
      remove_method :pbBaseDamage

      def pbTypeModifier(type, attacker, opponent)
        typemod = super
        ZOfficial.arrows_neutral?(type, attacker, opponent) ? ZOfficial::NEUTRAL_TYPE_MOD : typemod
      end

      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ret = super
        if opponent.damagestate.calcdamage > 0 && !opponent.damagestate.substitute && !opponent.isFainted?
          ZOfficial.smack_down(opponent)
        end
        ret
      end
    end
    PokeBattle_Move_144.class_eval do
      alias_method :z_official_flying_press_damage, :pbModifyDamage
      remove_method :pbModifyDamage

      def pbTypeModifier(type, attacker, opponent)
        typemod = super
        return typemod if typemod == 0
        flying = PBTypes.getCombinedEffectiveness(getConst(PBTypes, :FLYING), opponent.type1, opponent.type2,
                                                  opponent.effects[PBEffects::Type3])
        typemod * flying / ZOfficial::NEUTRAL_TYPE_MOD
      end
    end
    PokeBattle_Move_11A.class_eval do
      alias_method :z_official_telekinesis, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if ZOfficial.substitute_stops?(self, attacker, opponent)
          @battle.pbDisplay(_INTL(ZOfficial::FAILED_TEXT))
          return -1
        end
        if ZOfficial.telekinesis_immune?(opponent)
          @battle.pbDisplay(_INTL("No afecta a {1}...", opponent.pbThis(true)))
          return -1
        end
        z_official_telekinesis(attacker, opponent, hitnum, alltargets, showanimation)
      end
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_official_mega_evolve, :pbMegaEvolve
      def pbMegaEvolve(index)
        z_official_mega_evolve(index)
        battler = @battlers[index]
        battler.effects[PBEffects::Telekinesis] = 0 if battler && ZOfficial.telekinesis_immune?(battler)
      end
    end
    PokeBattle_Move_117.class_eval do
      alias_method :z_official_follow_me, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ret = z_official_follow_me(attacker, opponent, hitnum, alltargets, showanimation)
        attacker.z_official_rage_powder = isConst?(@id, PBMoves, :RAGEPOWDER) if ret == 0
        ret
      end
    end
    PokeBattle_Battler.class_eval do
      attr_accessor :z_official_rage_powder

      alias_method :z_official_change_target, :pbChangeTarget
      def pbChangeTarget(thismove, userandtarget, targets)
        user = userandtarget[0]
        unless ZOfficial.powder_immune?(user)
          return z_official_change_target(thismove, userandtarget, targets)
        end
        powdered = @battle.battlers.select do |battler|
          battler.z_official_rage_powder && battler.effects[PBEffects::FollowMe] > 0 && user.pbIsOpposing?(battler.index)
        end
        counts = powdered.map { |battler| battler.effects[PBEffects::FollowMe] }
        powdered.each { |battler| battler.effects[PBEffects::FollowMe] = 0 }
        begin
          z_official_change_target(thismove, userandtarget, targets)
        ensure
          powdered.each_with_index { |battler, index| battler.effects[PBEffects::FollowMe] = counts[index] }
        end
      end
    end
    [PokeBattle_Move_0DD, PokeBattle_Move_0DE, PokeBattle_Move_14F].each do |move_class|
      move_class.class_eval do
        def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
          ret = super
          ZOfficial.drain(self, attacker, opponent) if opponent.damagestate.calcdamage > 0
          ret
        end
      end
    end
  end

  def self.end_stockpile(battle, battler, move)
    shown = true
    STOCKPILE_STATS.each do |stat_name, effect_name|
      stat = getConst(PBStats, stat_name)
      effect = PBEffects.const_get(effect_name)
      next if battler.effects[effect] == 0
      next unless battler.pbCanReduceStatStage?(stat, battler, false, move)
      battler.pbReduceStat(stat, battler.effects[effect], battler, false, move, shown)
      shown = false
    end
    battler.effects[PBEffects::Stockpile] = 0
    STOCKPILE_STATS.each { |_, effect_name| battler.effects[PBEffects.const_get(effect_name)] = 0 }
    battle.pbDisplay(_INTL(STOCKPILE_END_TEXT, battler.pbThis))
  end

  def self.spitting(user, move)
    @spitting.push([user, move])
  end

  def self.spat(battle)
    until @spitting.empty?
      user, move = @spitting.shift
      end_stockpile(battle, user, move) unless user.isFainted?
    end
  end

  def self.swallow_heal(user)
    numerator, denominator = STOCKPILE_HEALS[user.effects[PBEffects::Stockpile] - 1]
    modified(user.totalhp, numerator * ZAbilities::MODIFIER_BASE / denominator)
  end

  def self.future_failed?(frames)
    ZAbilities.read?(@future_failed_reads, frames.find { |frame| frame.index(ZAbilities::OWN_FRAMES) != 0 }.to_s)
  end

  def self.future_struck(battle)
    battle.battlers.find do |battler|
      battler.effects[PBEffects::FutureSight] == 0 && battler.effects[PBEffects::FutureSightMove] > 0
    end
  end

  def self.future_user(battle, target)
    position = target.effects[PBEffects::FutureSightUserPos]
    party_index = target.effects[PBEffects::FutureSightUser]
    user = PokeBattle_Battler.new(battle, position)
    user.pbInitDummyPokemon(battle.pbParty(position)[party_index], party_index)
    def user.isFainted?
      false
    end
    user
  end

  def self.waiting?(battle, target)
    choice = battle.choices[target.index]
    choice[0] == 1 && choice[2] && choice[2].id > 0 && !target.hasMovedThisRound?
  end

  def self.quash(battle, target)
    battle.z_official_quashes += 1
    target.z_official_quashed = battle.z_official_quashes
    return unless battle.instance_variable_get(:@usepriority)
    order = battle.pbPriority
    slots = (0...order.size).select { |slot| order[slot] && order[slot].effects[PBEffects::Quash] }
    quashed = slots.map { |slot| order[slot] }.sort_by { |battler| battler.z_official_quashed.to_i }
    slots.each_with_index { |slot, index| order[slot] = quashed[index] }
  end

  def self.install_order_hooks
    PokeBattle_Move_113.class_eval do
      def pbOnStartUse(attacker)
        ZOfficial.spitting(attacker, self) if attacker.effects[PBEffects::Stockpile] > 0
        super
      end

      def pbEffectAfterHit(attacker, opponent, turneffects)
      end
    end
    PokeBattle_Move_114.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if attacker.effects[PBEffects::Stockpile] == 0
          @battle.pbDisplay(_INTL("¡Pero no consiguió tragar energía!"))
          return -1
        end
        pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
        healed = attacker.hp < attacker.totalhp && attacker.pbRecoverHP(ZOfficial.swallow_heal(attacker), true) > 0
        if healed
          @battle.pbDisplay(_INTL("{1} recuperó salud.", attacker.pbThis))
        else
          @battle.pbDisplay(_INTL("¡La salud de {1} está completa!", attacker.pbThis))
        end
        ZOfficial.end_stockpile(@battle, attacker, self)
        healed ? 0 : -1
      end
    end
    PokeBattle_Battler.class_eval do
      attr_accessor :z_official_quashed

      alias_method :z_official_spit_use_move, :pbUseMove
      def pbUseMove(choice, specialusage = false)
        z_official_spit_use_move(choice, specialusage)
        ZOfficial.spat(@battle)
      end
    end
    PokeBattle_Battle.class_eval do
      attr_writer :z_official_quashes

      def z_official_quashes
        @z_official_quashes || 0
      end

      alias_method :z_official_display, :pbDisplay
      def pbDisplay(msg)
        unless msg == _INTL(ZOfficial::FAILED_TEXT) && ZOfficial.future_failed?(caller)
          return z_official_display(msg)
        end
        target = ZOfficial.future_struck(self)
        @futuresight = true
        ZOfficial.future_user(self, target).pbUseMoveSimple(target.effects[PBEffects::FutureSightMove], -1, target.index)
        @futuresight = false
      end
    end
    PokeBattle_Move_116.class_eval do
      def pbMoveFailed(attacker, opponent)
        return true unless ZOfficial.waiting?(@battle, opponent)
        return true if opponent.effects[PBEffects::HyperBeam] > 0
        chosen = @battle.choices[opponent.index][2]
        chosen.pbIsStatus? && chosen.function != ZOfficial::ME_FIRST
      end
    end
    [PokeBattle_Move_11D, PokeBattle_Move_11E].each do |move_class|
      move_class.class_eval do
        def pbMoveFailed(attacker, opponent)
          !@battle.doublebattle || !ZOfficial.waiting?(@battle, opponent)
        end
      end
    end
    PokeBattle_Move_11E.class_eval do
      alias_method :z_official_quash, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if ZOfficial.substitute_stops?(self, attacker, opponent)
          @battle.pbDisplay(_INTL(ZOfficial::FAILED_TEXT))
          return -1
        end
        ret = z_official_quash(attacker, opponent, hitnum, alltargets, showanimation)
        ZOfficial.quash(@battle, opponent) if ret == 0
        ret
      end
    end
    PokeBattle_Move_125.class_eval do
      alias_method :z_official_last_resort, :pbMoveFailed
      def pbMoveFailed(attacker, opponent)
        return true unless attacker.moves.any? { |move| move && move.id == @id }
        z_official_last_resort(attacker, opponent)
      end
    end
    PokeBattle_Move_142.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if (opponent.effects[PBEffects::Substitute] > 0 && !ignoresSubstitute?(attacker)) ||
           !hasConst?(PBTypes, :GHOST) || opponent.pbHasType?(:GHOST)
          @battle.pbDisplay(_INTL(ZOfficial::FAILED_TEXT))
          return -1
        end
        ZOfficial.add_type(self, attacker, opponent, hitnum, alltargets, showanimation, :GHOST)
      end
    end
    PokeBattle_Move_143.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if opponent.effects[PBEffects::Substitute] > 0 && !ignoresSubstitute?(attacker)
          @battle.pbDisplay(_INTL(ZOfficial::FAILED_TEXT))
          return -1
        end
        return -1 if pbTypeImmunityByAbility(pbType(@type, attacker, opponent), attacker, opponent)
        if !hasConst?(PBTypes, :GRASS) || opponent.pbHasType?(:GRASS)
          @battle.pbDisplay(_INTL(ZOfficial::FAILED_TEXT))
          return -1
        end
        ZOfficial.add_type(self, attacker, opponent, hitnum, alltargets, showanimation, :GRASS)
      end
    end
  end

  def self.add_type(move, attacker, opponent, hitnum, alltargets, showanimation, type)
    move.pbShowAnimation(move.id, attacker, opponent, hitnum, alltargets, showanimation)
    opponent.effects[PBEffects::Type3] = getConst(PBTypes, type)
    attacker.battle.pbDisplay(_INTL("¡{1} ha sido transaformado en tipo {2}!", opponent.pbThis,
                                    PBTypes.getName(getConst(PBTypes, type))))
    0
  end

  def self.install_pursuit_hooks
    PokeBattle_Battle.class_eval do
      alias_method :z_official_switching, :switching
      def switching
        return false if @switching && ZOfficial.disable_switching_read?(caller[0].to_s)
        z_official_switching
      end

      alias_method :z_official_chose_function, :pbChoseMoveFunctionCode?
      def pbChoseMoveFunctionCode?(i, code)
        unless code == ZOfficial::PURSUIT && ZOfficial.pursuit_chosen_read?(caller[0].to_s)
          return z_official_chose_function(i, code)
        end
        ZOfficial.pursue(self, @battlers[@lastMoveUser])
        false
      end

      alias_method :z_official_pursuit_recall, :pbRecallAndReplace
      def pbRecallAndReplace(index, *rest)
        if (@battlers[index].isFainted? || @decision > 0) && ZOfficial.pursuit_recall_read?(caller[0].to_s)
          return false
        end
        z_official_pursuit_recall(index, *rest)
      end

      alias_method :z_official_pursuit_choosable, :pbCanChooseNonActive?
      def pbCanChooseNonActive?(index)
        able = z_official_pursuit_choosable(index)
        return able unless able
        frame = caller[0].to_s
        return ZOfficial.pursued_switch?(self, @battlers[index]) if ZOfficial.uturn_switch_read?(frame)
        return false if ZOfficial.called_back?(@battlers[index]) && ZOfficial.eject_button_read?(frame)
        able
      end
    end
  end

  def self.pursuit_chosen_read?(frame)
    ZAbilities.read?(@pursuit_chosen_reads, frame)
  end

  def self.pursuit_recall_read?(frame)
    ZAbilities.read?(@pursuit_recall_reads, frame)
  end

  def self.uturn_switch_read?(frame)
    ZAbilities.read?(@uturn_switch_reads, frame)
  end

  def self.eject_button_read?(frame)
    ZAbilities.read?(@eject_button_reads, frame)
  end

  def self.disable_switching_read?(frame)
    ZAbilities.read?(@disable_switching_reads, frame)
  end

  def self.called_back?(battler)
    @called_back.any? { |called| called.equal?(battler) }
  end

  def self.pursued_switch?(battle, battler)
    return true if battle.pbAllFainted?(battle.pbOpposingParty(battler.index))
    pursue(battle, battler)
    !battler.isFainted? && battle.decision == 0
  end

  def self.pursuit_encored?(battler, move)
    battler.effects[PBEffects::Encore] > 0 && battler.effects[PBEffects::EncoreMove] != move.id
  end

  def self.pursuers(battle, target)
    order = battle.instance_variable_get(:@usepriority) ? battle.pbPriority : battle.battlers
    order.select do |battler|
      choice = battle.choices[battler.index]
      battler.pbIsOpposing?(target.index) && !battler.isFainted? && !battler.hasMovedThisRound? &&
        !battler.effects[PBEffects::SkipTurn] && battle.z_official_chose_function(battler.index, PURSUIT) &&
        !pursuit_encored?(battler, choice[2])
    end
  end

  def self.pursue(battle, target)
    return if target.isFainted? || battle.decision > 0
    sources = pursuers(battle, target)
    return if sources.empty?
    switching = battle.switching
    @called_back.push(target)
    battle.instance_variable_set(:@switching, true)
    begin
      sources.each do |source|
        next if source.isFainted?
        if target.isFainted? || battle.decision > 0
          source.lastRoundMoved = battle.turncount
          next
        end
        target.effects[PBEffects::DestinyBond] = false
        battle.choices[source.index][3] = target.index
        source.pbUseMove(battle.choices[source.index])
      end
    ensure
      battle.instance_variable_set(:@switching, switching)
      @called_back.pop
    end
  end

  def self.install_rage_hooks
    PokeBattle_Battle.class_eval do
      alias_method :z_official_rage_chosen, :pbChoseMove?
      def pbChoseMove?(i, move)
        return true if move == :RAGE && ZOfficial.rage_chosen_read?(caller[0].to_s)
        z_official_rage_chosen(i, move)
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_official_rage_opposing, :pbIsOpposing?
      def pbIsOpposing?(i)
        return z_official_rage_opposing(i) unless @effects[PBEffects::Rage]
        return z_official_rage_opposing(i) unless ZOfficial.rage_raise_read?(caller[0].to_s)
        i != @index && !@damagestate.substitute
      end

      alias_method :z_official_rage_use_move, :pbUseMove
      def pbUseMove(choice, specialusage = false)
        @effects[PBEffects::Rage] = false if !specialusage || choice[2].equal?(@battle.struggle)
        z_official_rage_use_move(choice, specialusage)
      end
    end
    PokeBattle_Move_093.class_eval do
      alias_method :z_official_rage, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ret = z_official_rage(attacker, opponent, hitnum, alltargets, showanimation)
        attacker.effects[PBEffects::Rage] = true if opponent && opponent.damagestate.calcdamage > 0
        ret
      end
    end
  end

  def self.install_bide_hooks
    PokeBattle_Move.class_eval do
      alias_method :z_official_bide_lost, :pbOnDamageLost
      def pbOnDamageLost(damage, attacker, opponent)
        target = opponent.effects[PBEffects::BideTarget]
        z_official_bide_lost(damage, attacker, opponent)
        opponent.effects[PBEffects::BideTarget] = target if damage <= 0
      end
    end
  end

  def self.install_entered_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_official_entered_use_move, :pbUseMove
      def pbUseMove(choice, specialusage = false)
        previous = @z_official_mover
        @z_official_mover = @pokemon
        begin
          z_official_entered_use_move(choice, specialusage)
        ensure
          @z_official_mover = previous
        end
      end

      alias_method :z_official_entered_end_turn, :pbEndTurn
      def pbEndTurn(choice)
        ZOfficial.forget_move(self) if @z_official_mover && !@z_official_mover.equal?(@pokemon)
        z_official_entered_end_turn(choice)
      end
    end
  end

  def self.install_caduco_hooks
    PokeBattle_Pokemon.class_eval do
      alias_method :z_official_status, :status
      def status
        value = z_official_status
        value == PBStatuses::CADUCO ? 0 : value
      end
    end
    PokeBattle_Battler.class_eval do
      def pbCanCaduco?(attacker, showMessages, move = nil)
        false
      end

      def pbCanCaducoSynchronize?(opponent)
        false
      end
    end
  end

  def self.forget_move(battler)
    battler.lastMoveUsed = -1
    battler.lastMoveUsedType = -1
    battler.lastMoveUsedSketch = -1
    battler.lastRegularMoveUsed = -1
    battler.movesUsed.clear
  end

  def self.rage_chosen_read?(frame)
    ZAbilities.read?(@rage_chosen_reads, frame)
  end

  def self.rage_raise_read?(frame)
    ZAbilities.read?(@rage_raise_reads, frame)
  end
end
