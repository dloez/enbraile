module ZAbilities
  PRIMAL_WEATHERS = [
    [:HEAVYRAIN, :PRIMORDIALSEA, "¡El diluvio ha terminado!"],
    [:HARSHSUN, :DESOLATELAND, "¡El sol vuelve a brillar como siempre!"],
    [:STRONGWINDS, :DELTASTREAM, "¡Las misteriosas turbulencias han amainado!"]
  ]
  TRIAGE_EXCLUDED = [:AQUARING, :GRASSYTERRAIN, :INGRAIN, :LEECHSEED, :PAINSPLIT, :PRESENT]
  CALLED_RAISES = [:PRANKSTER, :GALEWINGS, :TRIAGE]
  STATUS_CHECKS = [:pbCanSleep?, :pbCanPoison?, :pbCanBurn?, :pbCanParalyze?, :pbCanFreeze?,
                   :pbCanCaduco?, :pbCanHemorragia?]
  SILENT_STATUS_CHECKS = [:pbCanSleepYawn?, :pbCanPoisonSynchronize?, :pbCanPoisonSpikes?,
                          :pbCanBurnSynchronize?, :pbCanParalyzeSynchronize?,
                          :pbCanCaducoSynchronize?, :pbCanHemorragiaSynchronize?]
  INTIMIDATES = [:pbReduceAttackStatIntimidate, :pbReduceSAttackStatIntimidate,
                 :pbReduceAccuracyStatIntimidate]
  DOUBLE_DROP_MOVES = ["PokeBattle_Move_04A", "PokeBattle_Move_13A"]
  BATTERY_BOOST = 5325
  NORMALIZE_BOOST = 4915
  AURA_BOOST = 5448
  AURA_BREAK_CUT = 3072
  TECHNICIAN_BOOST = 6144
  TECHNICIAN_POWER = 60
  ANALYTIC_BOOST = 5325
  RIVALRY_BOOST = 5120
  RIVALRY_CUT = 3072
  SHEER_FORCE_BOOST = 5325
  TOUGH_CLAWS_BOOST = 5325
  POWER_ABILITIES = [:TECHNICIAN, :ANALYTIC, :RIVALRY, :SHEERFORCE, :TOUGHCLAWS]
  AURAS = [[:DARKAURA, :DARK], [:FAIRYAURA, :FAIRY]]
  GENDERLESS = 2
  CHOSE_MOVE = 1
  MODIFIER_BASE = 4096
  STAKEOUT_BOOST = 2
  GRASS_PELT_BOOST = 1.5
  WATER_BUBBLE_BOOST = 2
  WATER_BUBBLE_CUT = 0.5
  STEELWORKER_BOOST = 1.5
  THICK_FAT_CUT = 0.5
  FUR_COAT_BOOST = 2
  STAT_ATTACK_ABILITIES = [:STAKEOUT, :WATERBUBBLE, :STEELWORKER]
  STAT_DEFENSE_ABILITIES = [:GRASSPELT, :MARVELSCALE, :WATERBUBBLE, :THICKFAT, :FURCOAT]
  STAT_MASKED_ATTACK = [:WATERBUBBLE, :STEELWORKER]
  STAT_MASKED_DEFENSE = [:WATERBUBBLE, :THICKFAT, :FURCOAT]
  PRISM_ARMOR_CUT = 0.75
  SHADOW_SHIELD_CUT = 0.5
  BEAST_BOOST_STATS = [:ATTACK, :DEFENSE, :SPATK, :SPDEF, :SPEED]
  SEMI_INVULNERABLE = [0xC9, 0xCA, 0xCB, 0xCC, 0xCD, 0xCE, 0x14D]
  BOUNCE_GUARDS = [:Protect, :SpikyShield, :BanefulBunker]
  TRICK_ROOM_SPEED = 10000
  SPEED_BITS = 13
  COAT_SUB_ORDER = 2
  ABILITY_SUB_ORDER = 7
  PERISH_SONG = 0xE5
  DANCE_SET_ASIDE = [:TwoTurnAttack, :HyperBeam, :Outrage, :Rollout, :Uproar, :Bide, :Encore]
  SCHOOLING_LEVEL = 20
  SCHOOL_FORM = 1
  METEOR_FORM = 0
  CORE_FORMS = 7
  ASH_FORM = 3
  ASH_SHURIKEN_POWER = 20
  ASH_SHURIKEN_HITS = 3
  ABILITY_MOVES = [["PokeBattle_Move_063", nil, "cantsuppress"], ["PokeBattle_Move_064", nil, "cantsuppress"],
                   ["PokeBattle_Move_065", "cantsuppress", "failroleplay"],
                   ["PokeBattle_Move_067", "failskillswap", "failskillswap"],
                   ["PokeBattle_Move_068", nil, "cantsuppress"]]
  ROUND_SCRIPT = "PokeBattle_Battle"
  SLEEP_READ = "i.status==PBStatuses::SLEEP"
  SLEEP_TESTS = [[-1, "i.effects[PBEffects::Nightmare]"], [1, ":BADDREAMS)"]]
  BAD_DREAMS_LOSS = [[-2, ":BADDREAMS)"]]
  BAD_DREAMS_READ = "i.pbReduceHP("
  BAD_DREAMS_DIVISOR = 8
  ABSORBING = [[:SAPSIPPER, :GRASS, :ATTACK], [:STORMDRAIN, :WATER, :SPATK], [:LIGHTNINGROD, :ELECTRIC, :SPATK],
               [:MOTORDRIVE, :ELECTRIC, :SPEED], [:DRYSKIN, :WATER, :heal], [:VOLTABSORB, :ELECTRIC, :heal],
               [:WATERABSORB, :WATER, :heal], [:FLASHFIRE, :FIRE, :flashfire]]
  SURE_HITS = [:STORMDRAIN, :LIGHTNINGROD]
  SKY_REACH = [0x08, 0x15, 0x77, 0x78, 0x11B, 0x11C]
  INVULNERABLE_REACH = {0xC9 => SKY_REACH, 0xCC => SKY_REACH, 0xCE => SKY_REACH, 0xCA => [0x76, 0x95],
                        0xCB => [0x75, 0xD0], 0xCD => [], 0x14D => []}
  SKY_DROP_REACH = [0x08, 0x15, 0x77, 0x78, 0xCE, 0x11B, 0x11C]
  ABSORB_HEAL_DIVISOR = 4
  WONDER_SKIN_ACCURACY = 50
  TANGLED_FEET_MODIFIER = 2048
  CRITICAL_STAGE_ZERO_ODDS = [16, 24]
  PARENTAL_BOND_SECOND = 1024
  BOND_BASE = [["damage=(((2.0*attacker.level/5+2).floor*basedmg*atk/defense).floor/50).floor+2", -1,
                "##### Main damage calculation"]]
  BOND_BASE_FLOORS = 3
  BASE_DAMAGE_ADDED = 2
  FLUFFY_CONTACT_CUT = 0.5
  MARVEL_SCALE_BOOST = 1.5
  DEFENSE_SPECIAL = 0x122
  BODY_PRESS = 0x175
  FUTURE_ATTACK = 0x111
  STAT_ROUNDS = [["atk=(atk*1.5).round", -1, "attacker.hasWorkingAbility(:HUSTLE)", nil],
                 ["atk=(atk*atkmult*1.0/0x1000).round", 1, "##### Calculate opponent's defense stat", :attack],
                 ["defense=(defense*1.5).round", -1, "opponent.pbHasType?(:ROCK) && applysandstorm", nil],
                 ["defense=(defense*defmult*1.0/0x1000).round", 1, "##### Main damage calculation", :defense]]
  FLOWER_GIFT_SPECIES = :CHERRIM
  BATTLER_SCRIPT = "PokeBattle_Battler"
  INNARDS_OUT_TESTS = [["target.ability==PBAbilities::INNARDSOUT", 1, "!target.effects[PBEffects::GastroAcid]"],
                       ["!target.effects[PBEffects::GastroAcid]", -1, "target.ability==PBAbilities::INNARDSOUT"]]
  AFTERMATH_DIVISOR = 4
  CURSED_BODY_TURNS = [3, 4]
  EFFECT_SPORE_ROLLS = [[11, :sleep], [21, :paralysis], [30, :poison]]
  EFFECT_SPORE_ODDS = 100
  WEAK_ARMOR_SPEED = 2
  ADDED_EFFECT_ROLL = [["@battle.pbRandom(100)<addleffect", -1, "addleffect=100 if $DEBUG"]]
  FLINCH_ROLL = [["canflinch && @battle.pbRandom(100)", 0, "<= chance*100"]]
  DISGUISE_LOSS = [["target.pbReduceHP((target.totalhp/8).floor)", -1, "disfraz de {1} se ha roto"]]
  FLINCH_CHANCE = 10
  SERENE_GRACE_FACTOR = 2
  SECRET_POWER = 0xA4
  RAINBOW_FACTOR = 2
  FLINCH_CLASSES = ["PokeBattle_Move_00F", "PokeBattle_Move_010", "PokeBattle_Move_011", "PokeBattle_Move_012",
                    "PokeBattle_Move_078", "PokeBattle_Move_0C7"]
  MOVE_EFFECTS_SCRIPT = "PokeBattle_MoveEffects"
  FANG_SIDES = 10
  FANG_ODDS = 100
  FANG_CLASSES = ["PokeBattle_Move_009", "PokeBattle_Move_00B", "PokeBattle_Move_00E"]
  FANG_ROLLS = FANG_CLASSES.map do |name|
    [["if @battle.pbRandom(10)==0", -3, "class #{name}"], ["if @battle.pbRandom(10)==0", -8, "class #{name}"]]
  end.flatten(1)
  WEATHER_SETTERS = [[:DRIZZLE, :RAINDANCE], [:DROUGHT, :SUNNYDAY], [:SANDSTREAM, :SANDSTORM], [:SNOWWARNING, :HAIL]]
  SWITCH_IN_REPLACED = [:TRACE, :DOWNLOAD, :ILLUMINATE]
  DOWNLOAD_STATS = [[:@defense, :DEFENSE, :SPDEF], [:@spdef, :SPDEF, :DEFENSE]]
  STAGE_BASE = 2
  FORECAST_SPECIES = :CASTFORM
  FORECAST_BASE_WEATHER = :SANDSTORM
  PROTEAN_TEST = [["if !user.pbHasType?(movetype)", -1, "movetype=thismove.pbType(thismove.type,user,nil)"]]
  DRAWING = [:LIGHTNINGROD, :STORMDRAIN]
  UPROAR_TURN = [["!self.hasWorkingAbility(:SOUNDPROOF)", -1, "# Wake up in an uproar"]]
  UPROAR_ROUND = [["!j.hasWorkingAbility(:SOUNDPROOF)", 1, "Alboroto ha despertado"]]
  IRON_BALL_SPEED = [["if isConst?(self.item,PBItems,:IRONBALL)", 1, "speedmult=(speedmult/2).round"]]
  PARALYSIS_SPEED = [["if self.status==PBStatuses::PARALYSIS && !self.hasWorkingAbility(:QUICKFEET)", 1,
                      "speedmult=(speedmult/4).round"]]
  PARALYSIS_SPEED_CUT = [50, 100]
  CONFUSION_ROLL = [["if @battle.pbRandom(2)==0", 1, "pbConfusionDamage"]]
  CONFUSION_SIDES = 2
  CONFUSION_ODDS = [33, 100]
  EFFECTS_SCRIPT = "PokeBattle_BattlerEffects"
  EARLY_BIRD_HALVING = [["self.statusCount=(self.statusCount/2).floor if self.hasWorkingAbility(:EARLYBIRD)", -1,
                         "self.statusCount=2+@battle.pbRandom(3)"],
                        ["self.statusCount=(self.statusCount/2).floor if self.hasWorkingAbility(:EARLYBIRD)", -4,
                         "self.statusCount=duration"]]
  SLEEP_TURN = [["self.statusCount-=1", 1, "if self.statusCount<=0"]]
  UPROAR_SLEEP = [["attacker.hasMoldBreaker) || !hasWorkingAbility(:SOUNDPROOF)", 1, "for i in 0...4"],
                  ["if !hasWorkingAbility(:SOUNDPROOF)", -1, "return false if status!=0"]]
  ORBS = [["i.hasWorkingItem(:TOXICORB) && i.status==0 && i.pbCanPoison?(nil,false)", 0, ":TOXICORB"],
          ["i.hasWorkingItem(:FLAMEORB) && i.status==0 && i.pbCanBurn?(nil,false)", 0, ":FLAMEORB"]]
  INFILTRATOR_READ = "(!attacker || !attacker.hasWorkingAbility(:INFILTRATOR))"
  INFILTRATOR_TESTS = [[-51, "def pbCanSleep?("], [-35, "def pbCanPoison?("], [-35, "def pbCanBurn?("],
                       [-35, "def pbCanParalyze?("], [-37, "def pbCanFreeze?("], [-17, "def pbCanConfuse?("],
                       [-19, "def pbCanReduceStatStage?("]]
  VEILED_STATUS_CHECKS = [:pbCanSleep?, :pbCanPoison?, :pbCanBurn?, :pbCanParalyze?, :pbCanFreeze?]
  INFILTRATED_CHECKS = VEILED_STATUS_CHECKS + [:pbCanConfuse?]
  SYNCHRONIZE_CHECKS = [[:pbCanPoisonSynchronize?, "sea envenenado", false],
                        [:pbCanBurnSynchronize?, "sea quemado", true], [:pbCanParalyzeSynchronize?, nil, false]]
  WEATHER_HEALS = [["i.pbRecoverHP(", -4, ":RAINDISH)"], ["i.pbRecoverHP(", -4, ":DRYSKIN)"],
                   ["i.pbRecoverHP(", -2, ":ICEBODY)"]]
  HEATPROOF_BURN = [["i.pbReduceHP((i.totalhp/16).floor)", -2, ":HEATPROOF)"]]
  BURN_DIVISOR = 16
  HEATPROOF_DIVISOR = 2
  OOZE_LOSS = [["recipient.pbReduceHP(hploss,true)", -1, ":LIQUIDOOZE)"]]
  OOZE_MESSAGE = [["pbDisplay(_INTL(", -1, "recipient.pbReduceHP(hploss,true)"]]
  OWN_FRAMES = "z_"
  MULTITYPE_TEST = [["isConst?(pkmn.ability,PBAbilities,:MULTITYPE)", 0, "pkmn.ability"]]
  MULTITYPE_SPECIES = :ARCEUS
  PICKUP_TEST = [["i.hasWorkingAbility(:PICKUP) && i.item<=0", 0, "i.item<=0"]]
  HARVEST_INITIAL = [["i.pokemon.itemInitial=item if i.pokemon.itemInitial==0", -6, ":HARVEST)"]]
  CONTRARY_MESSAGES = [["PBAbilities.getName(self.ability))) if upanim", -1, "if ignoreContrary"],
                       ["PBAbilities.getName(self.ability))) if showanim", -1, "if ignoreContrary"],
                       ["PBAbilities.getName(self.ability))) if downanim", 2, '"StatDown",self,nil) if downanim']]
  BELLY_DRUM_TEST = [["!attacker.pbCanIncreaseStatStage?(PBStats::ATTACK,attacker,false,self)", -1,
                      "attacker.hp<=(attacker.totalhp/2).floor"]]
  SHED_SKIN_ROLL = [["pbRandom(10)<3", 0, ":SHEDSKIN)"]]
  SHED_SKIN_SIDES = 10
  SHED_SKIN_ODDS = [33, 100]
  TRUANT_TEST = [["self.hasWorkingAbility(:TRUANT)", 0, "@effects[PBEffects::Truant]"]]
  TRUANT_ROUND = [["@battlers[i].hasWorkingAbility(:TRUANT)", 1, "PBEffects::Truant]=!"]]
  MOVE_TRY = [["if !turneffects[PBEffects::SkipAccuracyCheck]", 1, "@effects[PBEffects::Confusion]>0"]]
  MOVE_SCRIPT = "PokeBattle_Move"
  FROSTBITE_MARK = "# Congelación Arceus"
  FROSTBITE_ROUND = [["if i.status==PBStatuses::FROZEN", -1, FROSTBITE_MARK]]
  FROSTBITE_HALVING = [["if attacker.status==PBStatuses::FROZEN && pbIsSpecial?(type)", -1, FROSTBITE_MARK]]
  THAW_SIDES = 5
  FIRE_ONLY_DEFROST = :BURNUP
  HAIL_ANIMATION = "Hail"
  HAIL_ROUND = [['pbCommonAnimation("Hail",nil,nil)', 1, "Sigue granizando"]]
  HAIL_DEFENSE = [["opponent.pbHasType?(:ICE) && applyhail", -1, "PBWeather::HAIL &&"],
                  ["if @battle.pbWeather==PBWeather::HAIL &&", 1, "opponent.pbHasType?(:ICE) && applyhail"]]
  HAIL_DIVISOR = 16
  HAIL_IMMUNE_ABILITIES = [:ICEBODY, :PODERGELIDO, :SNOWCLOAK, :MAGICGUARD, :OVERCOAT]
  HAIL_IMMUNE_ITEM = :SAFETYGOGGLES
  HAIL_SHELTERED = [0xCA, 0xCB]
  POISON_LOSS = [["i.pbReduceHP((i.totalhp/12).floor)", -3, ":ALQUIMIAVIL)"]]
  POISON_DIVISOR = 8
  TOXIC_LOSS = [["i.pbReduceHP(((i.totalhp*i.effects[PBEffects::Toxic])/16).floor)", -3, ":ALQUIMIAVIL)"]]
  TOXIC_DIVISOR = 16
  FINAL_STEP = "finaldamagemult=(finaldamagemult*%s).round"
  FINAL_STEPS = [["0.5", -1, "attacker.effects[PBEffects::ParentalBond]==1", nil, :dropped],
                 ["2.0", -1, "attacker.hasWorkingAbility(:TINTEDLENS)", :attacker, :showdown],
                 ["1.5", -1, "attacker.hasWorkingAbility(:SNIPER)", :attacker, :showdown],
                 ["1.25", -1, "attacker.hasWorkingAbility(:NEUROFORCE)", :attacker, :showdown],
                 ["0.5", -1, "opponent.hasWorkingAbility(:MULTISCALE)", :target, :showdown],
                 ["2.0", -2, "opponent.hasWorkingAbility(:FLUFFY)", :target, :showdown],
                 ["0.5", -4, "opponent.hasWorkingAbility(:FLUFFY)", :target, :showdown],
                 ["0.75", -3, "opponent.hasWorkingAbility(:SOLIDROCK)", :target, :showdown],
                 ["0.75", -1, "opponent.pbPartner.hasWorkingAbility(:FRIENDGUARD)", :partner, :showdown],
                 ["met", -2, "attacker.hasWorkingItem(:METRONOME)", :attacker, :showdown],
                 ["1.2", -2, "attacker.hasWorkingItem(:EXPERTBELT)", :attacker, :showdown],
                 ["1.30", -2, "attacker.hasWorkingItem(:MASCARACRUEL)", :attacker, :z],
                 ["1.40", -1, "attacker.hasWorkingItem(:ANILLODESANGRE)", :attacker, :z],
                 ["1.3", -2, "attacker.hasWorkingItem(:LIFEORB)", :attacker, :showdown],
                 ["0.5", -1, "opponent.hasWorkingItem(:ROSELIBERRY)", :target, :showdown],
                 ["0.5", -2, "opponent.hasWorkingItem(:CHILANBERRY)", :target, :showdown]]
  DAMAGE_STEPS = [["damage=(damage*0.75).round", -1, "if pbTargetsMultiple?(attacker)", :half_down],
                  ["damage=(damage*1.5).round", -2, "when PBWeather::SUNNYDAY, PBWeather::HARSHSUN", :half_down],
                  ["damage=(damage*0.5).round", -4, "when PBWeather::SUNNYDAY, PBWeather::HARSHSUN", :half_down],
                  ["damage=(damage*0.5).round", -2, "when PBWeather::RAINDANCE, PBWeather::HEAVYRAIN", :half_down],
                  ["damage=(damage*1.5).round", -4, "when PBWeather::RAINDANCE, PBWeather::HEAVYRAIN", :half_down],
                  ["(damage*1.5).round : (damage*2.0).round", -1, "if opponent.damagestate.critical", :truncated],
                  ["damage=(damage*1.5).round", -3, "if attacker.hasWorkingAbility(:ADAPTABILITY)", :half_down],
                  ["damage=(damage*typemod/8.0).round", -1, "typemod=pbTypeModMessages(type,attacker,opponent)",
                   :truncated],
                  ["damage=(damage*0.5).round", -3, "if attacker.status==PBStatuses::BURN && pbIsPhysical?(type)",
                   :half_down]]
  METRONOME_STEP = 0.2
  METRONOME_MOST = 5
  POWER_STEP = "damagemult=(damagemult*%s).round"
  POWER_GEM = "damagemult=(USENEWBATTLEMECHANICS) ? (damagemult*%s).round"
  POWER_STEPS = [[POWER_STEP, "1.2", -1, "attacker.hasWorkingAbility(:IRONFIST) && isPunchingMove?", 4915, :ability, []],
                 [POWER_STEP, "1.2", -1, "attacker.hasWorkingAbility(:RECKLESS) && isRecoilMove?", 4915, :ability, []],
                 [POWER_STEP, "1.3", -5, "attacker.hasWorkingAbility(:SANDFORCE) &&", 5325, :ability, []],
                 [POWER_STEP, "1.2", -1, "attacker.hasWorkingAbility(:PIELHELADA)) && @powerboost", 4915, :ability,
                  [:COLEOPTERO, :LIQUIDVOICE, :PIELMALDITA, :PIELHERBACEA]],
                 [POWER_GEM, "1.3", 0, "USENEWBATTLEMECHANICS", 5325, :item, []],
                 [POWER_STEP, "1.2", -1, "(attacker.hasWorkingItem(:BLACKGLASSES) && isConst?(type,PBTypes,:DARK))",
                  4915, :item, [:Tela]],
                 [POWER_STEP, "1.25", -1, "(attacker.hasWorkingItem(:PIXIEPLATE) && isConst?(type,PBTypes,:FAIRY))",
                  4915, :item, [:TABLANEUTRA]],
                 [POWER_STEP, "1.2", -1, "attacker.hasWorkingItem(:ROCKINCENSE)", 4915, :item, []],
                 [POWER_STEP, "1.2", -1, "attacker.hasWorkingItem(:ROSEINCENSE)", 4915, :item, []],
                 [POWER_STEP, "1.2", -1, "attacker.hasWorkingItem(:SEAINCENSE)", 4915, :item, []],
                 [POWER_STEP, "1.2", -1, "attacker.hasWorkingItem(:WAVEINCENSE)", 4915, :item, []],
                 [POWER_STEP, "1.2", -1, "attacker.hasWorkingItem(:ODDINCENSE)", 4915, :item, []],
                 [POWER_STEP, "1.1", -1, "attacker.hasWorkingItem(:MUSCLEBAND)", 4505, :item, []],
                 [POWER_STEP, "1.1", -1, "attacker.hasWorkingItem(:WISEGLASSES)", 4505, :item, []],
                 [POWER_STEP, "1.2", -3, "attacker.hasWorkingItem(:LUSTROUSORB)", 4915, :item, []],
                 [POWER_STEP, "1.2", -3, "attacker.hasWorkingItem(:ADAMANTORB)", 4915, :item, []],
                 [POWER_STEP, "1.2", -3, "attacker.hasWorkingItem(:GRISEOUSORB)", 4915, :item, []]]

  @names = {}
  @descriptions = {}
  @user = nil
  @calc = nil
  @drowsy = nil
  @round = false
  @sleep_reads = []
  @bad_dreams_reads = []
  @dance_frame = nil
  @dance_moves = {}
  @sound_moves = {}
  @sheer_force_moves = {}
  @self_effect_moves = {}
  @bond_excluded = {}
  @bond_floors = nil
  @bond_reads = []
  @flags = {}
  @lacking = []
  @cores = {}
  @wimp_mover = nil
  @wimp_hurt = nil
  @wimp_quiet = 0
  @absorb = nil
  @accuracy_held = nil
  @critical_rolling = false
  @innards_reads = []
  @innards_guard = nil
  @berserk = []
  @against = []
  @added_reads = []
  @flinch_reads = []
  @fang_reads = []
  @fang_flinch_reads = []
  @flinch_classes = []
  @disguise_reads = []
  @prankster = false
  @calls = []
  @pressure_moves = {}
  @side_bounced_moves = {}
  @protean_reads = []
  @klutz_items = {}
  @uproar_reads = []
  @iron_ball_reads = []
  @iron_ball = nil
  @paralysis_reads = []
  @confusion_reads = []
  @early_bird_reads = []
  @sleep_turn_reads = []
  @orb_reads = []
  @infiltrator_reads = []
  @infiltrated = []
  @weather_heal_reads = []
  @heatproof_reads = []
  @ooze_reads = []
  @ooze_message_reads = []
  @ooze_quiet = false
  @multitype_reads = []
  @unlosable = 0
  @pickup_reads = []
  @harvest_reads = []
  @contrary_message_reads = []
  @belly_drum_reads = []
  @shed_skin_reads = []
  @truant_reads = []
  @move_try_reads = []
  @frostbite_reads = []
  @trying = []
  @hail_reads = []
  @hail_defense_reads = []
  @poison_reads = []
  @toxic_reads = []
  @final_reads = []
  @damage_reads = []
  @final_record = nil
  @stat_reads = []

  class << self
    attr_accessor :user, :calc, :drowsy, :dance_frame, :prankster
    attr_reader :ooze_quiet
  end

  module MoveTry
    def [](*args)
      value = super
      if !value && ZAbilities.trying? && args[0] == PBEffects::SkipAccuracyCheck
        ZAbilities.move_try(caller[0].to_s)
      end
      value
    end
  end

  module WimpWindows
    def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
      ZAbilities.wimp_quietly { super }
    end

    def pbEffectAfterHit(attacker, opponent, turneffects)
      result = super
      ZAbilities.wimp_out_user(attacker)
      result
    end
  end

  module DanceRecord
    attr_accessor :z_danced

    def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
      result = super
      @z_danced = true if result.is_a?(Numeric) && result >= 0
      result
    end
  end

  module MoveDamage
    attr_reader :z_type, :z_final_held
    attr_accessor :z_doublings

    def pbBaseDamage(basedmg, attacker, opponent)
      @z_power = super
    end

    def pbBaseDamageMultiplier(damagemult, attacker, opponent)
      damagemult = super
      ZAbilities.power_modifiers(self, attacker, opponent, @z_power_read, @z_type, @z_power).each do |modifier|
        damagemult = (damagemult * modifier / ZAbilities::MODIFIER_BASE.to_f).round
      end
      if @z_normalized
        damagemult = (damagemult * ZAbilities::NORMALIZE_BOOST / ZAbilities::MODIFIER_BASE.to_f).round
      end
      damagemult = ZOfficial.helped_power(damagemult, attacker)
      return damagemult unless ZAbilities.calc && ZAbilities.calc[2].equal?(self)
      power = ZOfficial.chained_power(self, @z_power, damagemult, attacker, opponent, @z_type)
      @z_powerless = power == 0
      @z_power > 0 ? power * ZAbilities::MODIFIER_BASE.to_f / @z_power : 0
    end

    def pbModifyDamage(finaldamagemult, attacker, opponent)
      @z_doublings = 0
      modified = ZOfficial.trampled(self, opponent, super)
      finaldamagemult = ZAbilities.doublings_placed(self, attacker, opponent, finaldamagemult, modified)
      if ZAbilities.fluffy_fire_contact?(self, attacker, opponent)
        finaldamagemult = (finaldamagemult * ZAbilities::FLUFFY_CONTACT_CUT).round
      end
      if opponent.hasWorkingAbility(:PRISMARMOR) && opponent.damagestate.typemod > 8
        finaldamagemult = (finaldamagemult * ZAbilities::PRISM_ARMOR_CUT).round
      end
      if opponent.hasWorkingAbility(:SHADOWSHIELD) && opponent.hp == opponent.totalhp
        finaldamagemult = (finaldamagemult * ZAbilities::SHADOW_SHIELD_CUT).round
      end
      finaldamagemult = ZOfficial.screened(self, attacker, opponent, finaldamagemult, @z_no_reflect)
      return finaldamagemult unless @z_final_held
      @z_final_modifier = finaldamagemult
      ZAbilities::MODIFIER_BASE
    end
  end

  module MoveAccuracy
    def pbModifyBaseAccuracy(baseaccuracy, attacker, opponent)
      ZAbilities.base_accuracy(self, super)
    end
  end

  def self.install
    add_abilities
    ZOfficialData::DANCE_MOVES.each { |name| @dance_moves[ZOfficial.constant(PBMoves, name)] = true }
    ZOfficialData::SOUND_MOVES.each { |name| @sound_moves[ZOfficial.constant(PBMoves, name)] = true }
    ZOfficialData::SHEER_FORCE_MOVES.each { |name| @sheer_force_moves[ZOfficial.constant(PBMoves, name)] = true }
    ZOfficialData::SELF_EFFECT_MOVES.each { |name| @self_effect_moves[ZOfficial.constant(PBMoves, name)] = true }
    ZOfficialData::PARENTAL_BOND_EXCLUDED.each { |name| @bond_excluded[ZOfficial.constant(PBMoves, name)] = true }
    ZOfficialData::PRESSURE_MOVES.each { |name| @pressure_moves[ZOfficial.constant(PBMoves, name)] = true }
    ZOfficialData::SIDE_BOUNCED_MOVES.each { |name| @side_bounced_moves[ZOfficial.constant(PBMoves, name)] = true }
    ZOfficialData::KLUTZ_ITEMS.each { |name| @klutz_items[ZOfficial.constant(PBItems, name)] = true }
    @iron_ball = getConst(PBItems, :IRONBALL)
    ZOfficialData::ABILITY_FLAGS.each do |flag, names|
      held = {}
      names.each { |name| held[ZOfficial.constant(PBAbilities, name)] = true }
      @flags[flag] = held
    end
    @sleep_reads = round_reads(SLEEP_READ, SLEEP_TESTS)
    @bad_dreams_reads = round_reads(BAD_DREAMS_READ, BAD_DREAMS_LOSS)
    @innards_reads = script_reads(BATTLER_SCRIPT, INNARDS_OUT_TESTS)
    @added_reads = script_reads(BATTLER_SCRIPT, ADDED_EFFECT_ROLL)
    @flinch_reads = script_reads(BATTLER_SCRIPT, FLINCH_ROLL)
    @fang_reads = script_reads(MOVE_EFFECTS_SCRIPT, FANG_ROLLS)
    @fang_flinch_reads = (0...@fang_reads.size).select { |index| index % 2 == 1 }.map { |index| @fang_reads[index] }
    @flinch_classes = FLINCH_CLASSES.map { |name| Object.const_get(name) }
    @disguise_reads = script_reads(BATTLER_SCRIPT, DISGUISE_LOSS)
    @protean_reads = script_reads(BATTLER_SCRIPT, PROTEAN_TEST)
    @uproar_reads = script_reads(BATTLER_SCRIPT, UPROAR_TURN).concat(script_reads(ROUND_SCRIPT, UPROAR_ROUND))
    @uproar_reads.concat(script_reads(EFFECTS_SCRIPT, UPROAR_SLEEP))
    @early_bird_reads = script_reads(EFFECTS_SCRIPT, EARLY_BIRD_HALVING)
    @sleep_turn_reads = script_reads(BATTLER_SCRIPT, SLEEP_TURN)
    @orb_reads = script_reads(ROUND_SCRIPT, ORBS)
    @infiltrator_reads = script_reads(EFFECTS_SCRIPT,
                                      INFILTRATOR_TESTS.map { |offset, marker| [INFILTRATOR_READ, offset, marker] })
    @iron_ball_reads = script_reads(BATTLER_SCRIPT, IRON_BALL_SPEED)
    @paralysis_reads = script_reads(BATTLER_SCRIPT, PARALYSIS_SPEED)
    @confusion_reads = script_reads(BATTLER_SCRIPT, CONFUSION_ROLL)
    @weather_heal_reads = script_reads(ROUND_SCRIPT, WEATHER_HEALS)
    @heatproof_reads = script_reads(ROUND_SCRIPT, HEATPROOF_BURN)
    @ooze_reads = script_reads(ROUND_SCRIPT, OOZE_LOSS)
    @ooze_message_reads = script_reads(ROUND_SCRIPT, OOZE_MESSAGE)
    @multitype_reads = script_reads(ROUND_SCRIPT, MULTITYPE_TEST)
    @pickup_reads = script_reads(ROUND_SCRIPT, PICKUP_TEST)
    @harvest_reads = script_reads(ROUND_SCRIPT, HARVEST_INITIAL)
    @contrary_message_reads = script_reads(EFFECTS_SCRIPT, CONTRARY_MESSAGES)
    @belly_drum_reads = script_reads(MOVE_EFFECTS_SCRIPT, BELLY_DRUM_TEST)
    @shed_skin_reads = script_reads(ROUND_SCRIPT, SHED_SKIN_ROLL)
    @truant_reads = script_reads(BATTLER_SCRIPT, TRUANT_TEST).concat(script_reads(ROUND_SCRIPT, TRUANT_ROUND))
    @move_try_reads = script_reads(BATTLER_SCRIPT, MOVE_TRY)
    @frostbite_reads = script_reads(ROUND_SCRIPT, FROSTBITE_ROUND).concat(script_reads(MOVE_SCRIPT, FROSTBITE_HALVING))
    @hail_reads = script_reads(ROUND_SCRIPT, HAIL_ROUND)
    @hail_defense_reads = script_reads(MOVE_SCRIPT, HAIL_DEFENSE)
    @poison_reads = script_reads(ROUND_SCRIPT, POISON_LOSS)
    @toxic_reads = script_reads(ROUND_SCRIPT, TOXIC_LOSS)
    @final_reads = script_reads(MOVE_SCRIPT,
                                FINAL_STEPS.map { |factor, offset, marker, _, _| [format(FINAL_STEP, factor), offset, marker] })
    @bond_reads = script_reads(MOVE_SCRIPT, BOND_BASE)
    @damage_reads = script_reads(MOVE_SCRIPT, DAMAGE_STEPS.map { |read, offset, marker, _| [read, offset, marker] })
    @stat_reads = script_reads(MOVE_SCRIPT, STAT_ROUNDS.map { |read, offset, marker, _| [read, offset, marker] })
    @power_reads = script_reads(MOVE_SCRIPT,
                                POWER_STEPS.map { |read, factor, offset, marker, _, _, _| [format(read, factor), offset, marker] })
    install_hooks
    ZPackage.log("abilities added: #{ZOfficialData::ADDED_ABILITIES.map { |row| row[0] }.join(", ")}; " \
                 "maxValue #{PBAbilities.maxValue}")
  end

  def self.add_abilities
    last = PBAbilities.maxValue
    count = PBAbilities.getCount
    ZOfficialData::ADDED_ABILITIES.each do |name, id, text, description|
      raise ArgumentError, "PBAbilities already has #{name}" if hasConst?(PBAbilities, name)
      raise ArgumentError, "ability #{id} of #{name} is taken" if id <= last
      PBAbilities.const_set(name.to_sym, id)
      @names[id] = text
      @descriptions[id] = description
    end
    max_value = ZOfficialData::ABILITY_MAX_VALUE
    added = ZOfficialData::ADDED_ABILITIES.size
    singleton = class << PBAbilities
      self
    end
    singleton.class_eval do
      define_method(:maxValue) { max_value }
      define_method(:getCount) { count + added }
    end
  end

  def self.round_reads(read, tests)
    script_reads(ROUND_SCRIPT, tests.map { |offset, marker| [read, offset, marker] })
  end

  def self.script_reads(script, tests)
    index = $RGSS_SCRIPTS.index { |entry| entry[1] == script }
    raise ArgumentError, "no #{script} script section" if index.nil?
    lines = Zlib::Inflate.inflate($RGSS_SCRIPTS[index][2]).split("\n")
    tests.map do |read, offset, marker|
      found = (0...lines.size).select do |number|
        lines[number].include?(read) && number + offset >= 0 && lines[number + offset].to_s.include?(marker)
      end
      raise ArgumentError, "#{found.size} reads of #{read} beside #{marker} in #{script}" if found.size != 1
      format("%03d:%s:%d:", index, script, found[0] + 1)
    end
  end

  def self.message(type, id)
    return @names[id] if type == MessageTypes::Abilities
    return @descriptions[id] if type == MessageTypes::AbilityDescs
    nil
  end

  def self.primal_weather_ended(battle)
    PRIMAL_WEATHERS.each do |weather, ability, text|
      next unless battle.weather == getConst(PBWeather, weather)
      held = battle.battlers.any? { |battler| isConst?(battler.ability, PBAbilities, ability) && !battler.isFainted? }
      next if held
      battle.weather = 0
      battle.pbDisplayBrief(text)
    end
  end

  def self.flagged?(flag, ability)
    @flags[flag].has_key?(ability)
  end

  def self.lacking?(battler, ability)
    !@lacking.empty? && @lacking.any? { |held, name| held.equal?(battler) && name == ability }
  end

  def self.lacking_during(battler, ability)
    return yield if battler.nil?
    @lacking.push([battler, ability])
    begin
      yield
    ensure
      @lacking.pop
    end
  end

  def self.ability_move_fails?(user_flag, target_flag, user, target)
    (user_flag && flagged?(user_flag, user.ability)) || (target_flag && flagged?(target_flag, target.ability))
  end

  def self.entrainment_fails?(user, target)
    user.ability == 0 || user.ability == target.ability || isConst?(target.ability, PBAbilities, :TRUANT) ||
      flagged?("cantsuppress", target.ability) || flagged?("noentrain", user.ability)
  end

  def self.trace(battler)
    return if battler.isFainted? || !battler.hasWorkingAbility(:TRACE)
    battle = battler.battle
    choices = (0...4).select do |index|
      foe = battle.battlers[index]
      battler.pbIsOpposing?(index) && !foe.isFainted? && foe.ability > 0 && !flagged?("notrace", foe.ability)
    end
    return if choices.empty?
    foe = battle.battlers[choices[battle.pbRandom(choices.length)]]
    battler.ability = foe.ability
    battle.pbDisplay(_INTL("¡{1} ha copiado la habilidad {3} de {2}!", battler.pbThis, foe.pbThis(true),
                           PBAbilities.getName(foe.ability)))
  end

  def self.switch_in(battler, onactive)
    pairs = SWITCH_IN_REPLACED.map { |name| [battler, name] }
    WEATHER_SETTERS.each do |name, weather|
      pairs.push([battler, name]) if battler.battle.weather == getConst(PBWeather, weather)
    end
    pairs.push([battler, :IMPOSTER]) if battler.pbOppositeOpposing.isFainted?
    result = masked_during(pairs) { imposter_reached(battler, onactive) { yield } }
    download(battler) if onactive
    result
  end

  def self.imposter_reached(battler, onactive)
    return yield unless onactive && !battler.isFainted? && battler.hasWorkingAbility(:IMPOSTER) &&
                        !battler.effects[PBEffects::Transform]
    choice = battler.pbOppositeOpposing
    two_turn = choice.effects[PBEffects::TwoTurnAttack]
    sky_drop = choice.effects[PBEffects::SkyDrop]
    choice.effects[PBEffects::TwoTurnAttack] = 0
    choice.effects[PBEffects::SkyDrop] = false
    begin
      result = yield
      ZOfficial.copying(battler, choice, true) { battler.effects[PBEffects::Transform] ? 0 : -1 }
      result
    ensure
      choice.effects[PBEffects::TwoTurnAttack] = two_turn
      choice.effects[PBEffects::SkyDrop] = sky_drop
    end
  end

  def self.download_stat(foe, stored, stage, swapped)
    value = foe.instance_variable_get(stored)
    read = foe.battle.field.effects[PBEffects::WonderRoom] > 0 ? swapped : stage
    boost = foe.stages[getConst(PBStats, read)]
    return value * (STAGE_BASE + boost) / STAGE_BASE if boost >= 0
    value * STAGE_BASE / (STAGE_BASE - boost)
  end

  def self.download(battler)
    return if battler.isFainted? || !battler.hasWorkingAbility(:DOWNLOAD)
    battle = battler.battle
    foes = (0...4).select { |index| battler.pbIsOpposing?(index) && !battle.battlers[index].isFainted? }
    defense, spdef = DOWNLOAD_STATS.map do |row|
      foes.inject(0) { |sum, index| sum + download_stat(battle.battlers[index], *row) }
    end
    stat = if defense > 0 && defense >= spdef
             PBStats::SPATK
           elsif spdef > 0
             PBStats::ATTACK
           end
    return if stat.nil?
    battler.pbIncreaseStatWithCause(stat, 1, battler, PBAbilities.getName(battler.ability))
  end

  def self.forecast_based(battler)
    battle = battler.battle
    sand = getConst(PBWeather, FORECAST_BASE_WEATHER)
    based = !battler.effects[PBEffects::Transform] && isConst?(battler.species, PBSpecies, FORECAST_SPECIES) &&
            battler.hasWorkingAbility(:FORECAST) && battle.pbWeather == sand
    return yield unless based
    battle.weather = 0
    begin
      yield
    ensure
      battle.weather = sand
    end
  end

  def self.announce(battler)
    activated(battler) if comatose?(battler)
  end

  def self.stench_masked(move, user)
    move.is_a?(PokeBattle_Move_00F) ? user : nil
  end

  def self.against(move, user, target)
    @against.push([move, user, target])
    begin
      yield
    ensure
      @against.pop
    end
  end

  def self.against?
    !@against.empty?
  end

  def self.read?(reads, frame)
    reads.any? { |anchor| frame.index(anchor) == 0 }
  end

  def self.shield_dusted?(user, target)
    target.hasWorkingItem(:COVERTCLOAK) || (!user.hasMoldBreaker && target.hasWorkingAbility(:SHIELDDUST))
  end

  def self.own_flinch?(move, user)
    (user.hasWorkingAbility(:PENETRANTE) && move.hasHighCriticalRate?) ||
      (user.hasWorkingAbility(:VOZVALQUIRIA) && move.isSoundBased?)
  end

  def self.fang?(move)
    FANG_CLASSES.include?(move.class.name)
  end

  def self.flinch_class?(move)
    @flinch_classes.any? { |flinching| move.is_a?(flinching) }
  end

  def self.rainbow_doubles?(move, user, flinch)
    user.pbOwnSide.effects[PBEffects::Rainbow] > 0 && move.function != SECRET_POWER &&
      !(flinch && user.hasWorkingAbility(:SERENEGRACE))
  end

  def self.doubled_chance(move, user, flinch)
    chance = move.addlEffect
    chance *= SERENE_GRACE_FACTOR if user.hasWorkingAbility(:SERENEGRACE)
    chance *= RAINBOW_FACTOR if rainbow_doubles?(move, user, flinch)
    chance
  end

  def self.fang_read?(frame)
    against? && read?(@fang_reads, frame)
  end

  def self.fang_roll(frame)
    move, user, _ = @against.last
    yield(FANG_ODDS) < doubled_chance(move, user, read?(@fang_flinch_reads, frame)) ? 0 : 1
  end

  def self.against_roll(odds, frame)
    move, user, target = @against.last
    if read?(@added_reads, frame)
      return odds * SERENE_GRACE_FACTOR if shield_dusted?(user, target) && !@self_effect_moves.has_key?(move.id)
      return 0 if fang?(move)
      roll = yield
      return roll / SERENE_GRACE_FACTOR if move.function == SECRET_POWER && user.hasWorkingAbility(:SERENEGRACE)
      serene = user.hasWorkingAbility(:SERENEGRACE)
      return roll / RAINBOW_FACTOR if serene && rainbow_doubles?(move, user, flinch_class?(move))
      return roll
    end
    return yield unless read?(@flinch_reads, frame)
    return odds if shield_dusted?(user, target)
    return yield if own_flinch?(move, user)
    chance = FLINCH_CHANCE
    chance *= SERENE_GRACE_FACTOR if user.hasWorkingAbility(:SERENEGRACE)
    yield < chance ? 0 : odds
  end

  def self.disguise_read?(frame)
    read?(@disguise_reads, frame)
  end

  def self.mummy_masked(user, target)
    flagged?("cantsuppress", user.ability) ? target : nil
  end

  def self.ability_name(battler)
    PBAbilities.getName(battler.ability)
  end

  def self.long_reach?
    !@user.nil? && @user.hasWorkingAbility(:LONGREACH)
  end

  def self.stat_held(attacker, opponent)
    own = STAT_ATTACK_ABILITIES.select { |ability| attacker.hasWorkingAbility(ability) }
    foes = STAT_DEFENSE_ABILITIES.select { |ability| opponent.hasWorkingAbility(ability) }
    own.empty? && foes.empty? ? nil : [own, foes]
  end

  def self.stat_rounding?(product)
    !@calc.nil? && (product % 1 == 0.5 || @calc[3] || @calc[4])
  end

  def self.stat_round(product, value, frame)
    index = @stat_reads.index { |anchor| frame.index(anchor) == 0 }
    return value if index.nil?
    attacker, opponent, move = @calc
    case STAT_ROUNDS[index][3]
    when :attack then product *= attack_stat(attacker, opponent, move) * ZItems.attack_factor(attacker, opponent, move)
    when :defense then product *= defense_stat(attacker, opponent, move) * ZItems.defense_factor(attacker, opponent, move)
    end
    (product - 0.5).ceil
  end

  def self.attack_stat(attacker, opponent, move)
    return 1 if @calc[3].nil? || attacker.equal?(opponent) || move.function == BODY_PRESS
    own, foes = @calc[3]
    type = move.z_type
    boost = 1
    boost *= STAKEOUT_BOOST if own.include?(:STAKEOUT) && opponent.turncount == 0
    boost *= WATER_BUBBLE_BOOST if own.include?(:WATERBUBBLE) && isConst?(type, PBTypes, :WATER)
    boost *= STEELWORKER_BOOST if own.include?(:STEELWORKER) && isConst?(type, PBTypes, :STEEL)
    return boost if attacker.hasMoldBreaker
    boost *= WATER_BUBBLE_CUT if foes.include?(:WATERBUBBLE) && isConst?(type, PBTypes, :FIRE)
    if foes.include?(:THICKFAT) && (isConst?(type, PBTypes, :FIRE) || isConst?(type, PBTypes, :ICE))
      boost *= THICK_FAT_CUT
    end
    boost
  end

  def self.defense_stat(attacker, opponent, move)
    return 1 if @calc[3].nil? || !defense_read?(move)
    return 1 if !attacker.equal?(opponent) && attacker.hasMoldBreaker
    foes = @calc[3][1]
    boost = 1
    if foes.include?(:GRASSPELT) && opponent.battle.field.effects[PBEffects::GrassyTerrain] > 0
      boost *= GRASS_PELT_BOOST
    end
    boost *= MARVEL_SCALE_BOOST if foes.include?(:MARVELSCALE) && marvel_special?(move, opponent)
    boost *= FUR_COAT_BOOST if foes.include?(:FURCOAT) && !attacker.equal?(opponent)
    boost
  end

  def self.defense_read?(move)
    type = move.z_type
    type.nil? || type < 0 || !move.pbIsSpecial?(type) || move.function == DEFENSE_SPECIAL
  end

  def self.defense_special?(move, type)
    type >= 0 && move.pbIsSpecial?(type) && move.function == DEFENSE_SPECIAL
  end

  def self.marvel_special?(move, battler)
    !move.nil? && !move.z_type.nil? && defense_special?(move, move.z_type) && battler.status > 0
  end

  def self.fluffy_fire_contact?(move, attacker, opponent)
    opponent.hasWorkingAbility(:FLUFFY) && !attacker.hasMoldBreaker && isConst?(move.z_type, PBTypes, :FIRE) &&
      move.isContactMove?
  end

  def self.bond_masked(move, attacker)
    @bond_excluded[move.id] ? attacker : nil
  end

  def self.cherrim?(battler)
    !battler.pokemon.nil? && isConst?(battler.pokemon.species, PBSpecies, FLOWER_GIFT_SPECIES)
  end

  def self.damage_masked_pairs(move, attacker, opponent, pairs)
    battlers = attacker.battle.battlers
    if defense_special?(move, move.type)
      battlers.each { |battler| pairs.push([battler, :FLOWERGIFT]) }
    else
      battlers.each { |battler| pairs.push([battler, :FLOWERGIFT]) unless cherrim?(battler) }
      partner = attacker.pbPartner
      pairs.push([partner, :FLOWERGIFT]) if attacker.hasMoldBreaker && !partner.equal?(attacker)
    end
    STAT_MASKED_ATTACK.each { |ability| pairs.push([attacker, ability]) }
    STAT_MASKED_DEFENSE.each { |ability| pairs.push([opponent, ability]) }
  end

  def self.drowsy?(battler)
    @drowsy.equal?(battler) && battler.hasWorkingAbility(:COMATOSE)
  end

  def self.drowsy_during(battler)
    previous = @drowsy
    @drowsy = battler
    begin
      yield
    ensure
      @drowsy = previous
    end
  end

  def self.during_round
    previous = @round
    @round = true
    begin
      yield
    ensure
      @round = previous
    end
  end

  def self.round_drowsy?(battler)
    @round && comatose?(battler)
  end

  def self.sleep_read?(frame)
    @sleep_reads.any? { |anchor| frame.index(anchor) == 0 }
  end

  def self.bad_dreams_loss(battler, amount, frame)
    return amount unless @round && @bad_dreams_reads.any? { |anchor| frame.index(anchor) == 0 }
    battler.totalhp / BAD_DREAMS_DIVISOR
  end

  def self.comatose?(battler)
    !battler.isFainted? && battler.hasWorkingAbility(:COMATOSE)
  end

  def self.status_immune?(battler)
    comatose?(battler) || meteor?(battler)
  end

  def self.form_holder?(battler, species, ability)
    return false if battler.isFainted? || battler.effects[PBEffects::Transform]
    isConst?(battler.species, PBSpecies, species) && battler.hasWorkingAbility(ability)
  end

  def self.meteor?(battler)
    form_holder?(battler, :MINIOR, :SHIELDSDOWN) && battler.form == METEOR_FORM
  end

  def self.change_form(battler, form)
    return if battler.form == form
    battler.form = form
    battler.pbUpdate(false)
    battler.battle.scene.pbChangePokemon(battler, battler.pokemon)
    battler.battle.pbDisplay("¡#{battler.pbThis} se ha transformado!")
  end

  def self.core_form(pokemon)
    form = pokemon.form
    return form if form >= 1 && form <= CORE_FORMS
    @cores[pokemon.__id__] || 1 + pokemon.personalID % CORE_FORMS
  end

  def self.change_by_hp(battler)
    if form_holder?(battler, :WISHIWASHI, :SCHOOLING) && battler.level >= SCHOOLING_LEVEL
      change_form(battler, battler.hp * 4 > battler.totalhp ? SCHOOL_FORM : 0)
    end
    return unless form_holder?(battler, :MINIOR, :SHIELDSDOWN)
    core = core_form(battler.pokemon)
    @cores[battler.pokemon.__id__] = core
    change_form(battler, battler.hp * 2 > battler.totalhp ? METEOR_FORM : core)
  end

  def self.reset_form(battler)
    pokemon = battler.pokemon
    return if pokemon.nil? || battler.effects[PBEffects::Transform]
    if isConst?(battler.species, PBSpecies, :WISHIWASHI) && battler.form == SCHOOL_FORM
      battler.form = 0
    elsif isConst?(battler.species, PBSpecies, :MINIOR) && battler.form == METEOR_FORM
      battler.form = core_form(pokemon)
    end
  end

  def self.battle_bond(user, target)
    return unless target.isFainted? && form_holder?(user, :GRENINJA, :BATTLEBOND) && user.form == 0
    battle = user.battle
    return if battle.pbAllFainted?(battle.pbOpposingParty(user.index))
    activated(user)
    change_form(user, ASH_FORM)
    bonded = battle.instance_variable_get(:@z_bonded) || battle.instance_variable_set(:@z_bonded, {})
    bonded[user.pokemon.__id__] = user.ability
  end

  def self.keep_bond(battler)
    pokemon = battler.pokemon
    return if pokemon.nil? || battler.effects[PBEffects::Transform] || battler.form != ASH_FORM
    bonded = battler.battle.instance_variable_get(:@z_bonded)
    ability = bonded && bonded[pokemon.__id__]
    battler.ability = ability if ability
  end

  def self.ash_shuriken?(move, attacker)
    isConst?(move.id, PBMoves, :WATERSHURIKEN) && form_holder?(attacker, :GRENINJA, :BATTLEBOND) &&
      attacker.form == ASH_FORM
  end

  def self.metal_body?(battler, attacker)
    return false if battler.isFainted? || (attacker && attacker.index == battler.index)
    battler.hasWorkingAbility(:FULLMETALBODY)
  end

  def self.priority(move, user)
    called = called_priority(move, user)
    return called if called
    value = move.priority
    if USENEWBATTLEMECHANICS
      value += 1 if user.hasWorkingAbility(:PRANKSTER) && move.pbIsStatus?
      value += 1 if gale_wings?(user) && isConst?(move.type, PBTypes, :FLYING)
      if user.hasWorkingAbility(:TRIAGE) && move.isHealingMove? &&
         !TRIAGE_EXCLUDED.any? { |name| isConst?(move.id, PBMoves, name) }
        value += 3
      end
    end
    value
  end

  def self.calling(user, previous, specialusage)
    frame = @calls.last
    called = specialusage && user.equal?(previous) && frame && frame[0].equal?(user) && frame[1]
    @calls.push([user, nil, called ? frame[2] || priority(frame[1], user) : nil])
    begin
      yield
    ensure
      @calls.pop
    end
  end

  def self.move_chosen(user, move)
    frame = @calls.last
    frame[1] = move if frame && frame[0].equal?(user)
  end

  def self.called?(user)
    frame = @calls.last
    !frame.nil? && frame[0].equal?(user) && !frame[2].nil?
  end

  def self.called_priority(move, user)
    frame = @calls.last
    return nil unless frame && frame[0].equal?(user) && frame[1].equal?(move)
    frame[2]
  end

  def self.called_during(move, user, sender)
    called = user.equal?(sender) ? called_priority(move, user) : priority(move, sender)
    return yield if called.nil?
    own = move.priority
    move.instance_variable_set(:@priority, called)
    begin
      masked_during(CALLED_RAISES.map { |name| [user, name] }) { yield }
    ensure
      move.instance_variable_set(:@priority, own)
    end
  end

  def self.dazzling_holder(move, user, target, sender)
    return nil if user.effects[PBEffects::TwoTurnAttack] > 0
    return nil unless user.pbIsOpposing?(target.index)
    return nil if user.hasMoldBreaker || priority(move, sender) <= 0
    [target, target.pbPartner].find do |battler|
      battler.hasWorkingAbility(:DAZZLING) || battler.hasWorkingAbility(:QUEENLYMAJESTY)
    end
  end

  def self.ordered_full?(battler)
    full = battler.battle.instance_variable_get(:@z_full_hp)
    return battler.hp == battler.totalhp if full.nil?
    full.any? { |pokemon| pokemon.equal?(battler.pokemon) }
  end

  def self.gale_wings?(user)
    user.hasWorkingAbility(:GALEWINGS) && ordered_full?(user)
  end

  def self.lacking_each(battlers, ability)
    battlers.each { |battler| @lacking.push([battler, ability]) }
    begin
      yield
    ensure
      battlers.size.times { @lacking.pop }
    end
  end

  def self.ordering(battle)
    full = battle.battlers.select { |battler| battler.pokemon && battler.hp == battler.totalhp }
    battle.instance_variable_set(:@z_full_hp, full.map { |battler| battler.pokemon })
    lacking_each(battle.battlers.reject { |battler| full.include?(battler) }, :GALEWINGS) { yield }
  end

  def self.priority_held(user, target)
    lacking_during(target, :QUEENLYMAJESTY) do
      lacking_during(ordered_full?(user) ? nil : user, :GALEWINGS) { yield }
    end
  end

  def self.prankster_boosted?(battler, previous, choice)
    return @prankster if battler.equal?(previous)
    move = choice.is_a?(Array) ? choice[2] : nil
    !!(move && battler.hasWorkingAbility(:PRANKSTER) && move.pbIsStatus?)
  end

  def self.prankster_immune?(user, target)
    return false unless user.pbIsOpposing?(target.index) && target.pbHasType?(:DARK)
    return false unless user.hasWorkingAbility(:PRANKSTER)
    return @prankster if user.equal?(@user)
    user.effects[PBEffects::MagicCoat] == true
  end

  def self.drawing_held(user, battle)
    return yield unless user.hasMoldBreaker
    lacking_each(battle.battlers, DRAWING[0]) { lacking_each(battle.battlers, DRAWING[1]) { yield } }
  end

  def self.pressure(move, user)
    return unless @pressure_moves.has_key?(move.id)
    holders = (0...4).select do |index|
      user.pbIsOpposing?(index) && user.battle.battlers[index].hasWorkingAbility(:PRESSURE)
    end
    holders.each do |index|
      PBDebug.log("[Habilidad disparada] Presión de #{user.battle.battlers[index].pbThis} (sin objetivo)")
      user.pbReducePP(move)
    end
  end

  def self.side_bounced(move, user)
    return user unless @side_bounced_moves.has_key?(move.id)
    handlers = side_bounce_handlers(user)
    return user if handlers.empty? || side_held?(user)
    holder = user.battle.battlers[handlers.min[2]]
    PBDebug.log("[Habilidad disparada] #{holder.pbThis} devolvió #{move.name} de #{user.pbThis(true)}")
    user.battle.pbDisplay(_INTL("¡{1} ha devuelto {2}!", holder.pbThis, move.name))
    holder
  end

  def self.handler_speed(battler)
    speed = battler.pbSpeed
    speed = TRICK_ROOM_SPEED - speed if battler.battle.field.effects[PBEffects::TrickRoom] > 0
    speed % (1 << SPEED_BITS)
  end

  def self.side_bounce_handlers(user)
    handlers = []
    user.battle.battlers.each do |battler|
      next unless user.pbIsOpposing?(battler.index) && !battler.isFainted?
      handlers.push([-handler_speed(battler), COAT_SUB_ORDER, battler.index]) if battler.effects[PBEffects::MagicCoat]
      next if user.hasMoldBreaker || !battler.hasWorkingAbility(:MAGICBOUNCE)
      handlers.push([-battler.speed, ABILITY_SUB_ORDER, battler.index])
    end
    handlers
  end

  def self.side_held?(user)
    foes = user.battle.battlers.select { |battler| user.pbIsOpposing?(battler.index) && !battler.isFainted? }
    return false unless foes.any? { |foe| semi_invulnerable?(foe) }
    aimed = foes.length == 1 ? foes[0] : foes[user.battle.pbRandom(foes.length)]
    semi_invulnerable?(aimed)
  end

  def self.bounce_held?(move, user, target)
    return true if semi_invulnerable?(target)
    unless target.effects[PBEffects::ProtectNegation] || !move.canProtectAgainst?
      return true if BOUNCE_GUARDS.any? { |name| target.effects[PBEffects.const_get(name)] }
      return true if target.pbOwnSide.effects[PBEffects::QuickGuard] && priority(move, user) > 0
    end
    return true if ZOfficial.wide_guarded?(move, target)
    if target.pbOwnSide.effects[PBEffects::CraftyShield] && move.pbIsStatus? && move.function != PERISH_SONG
      return true
    end
    user.pbIsOpposing?(target.index) && user.battle.field.effects[PBEffects::PsychicTerrain] > 0 &&
      priority(move, user) > 0 && !target.isAirborne?
  end

  def self.bounces_held(move, user)
    return yield unless move.canMagicCoat?
    held = user.battle.battlers.select do |battler|
      !battler.equal?(user) && !battler.isFainted? && bounce_held?(move, user, battler)
    end
    return yield if held.empty?
    coats = held.map { |battler| battler.effects[PBEffects::MagicCoat] }
    held.each { |battler| battler.effects[PBEffects::MagicCoat] = false }
    begin
      masked_during(held.map { |battler| [battler, :MAGICBOUNCE] }) { yield }
    ensure
      held.each_with_index { |battler, slot| battler.effects[PBEffects::MagicCoat] = coats[slot] }
    end
  end

  def self.bounces?(move, user, target)
    return false if target.isFainted? || !move.canMagicCoat?
    return true if target.effects[PBEffects::MagicCoat]
    !user.hasMoldBreaker && target.hasWorkingAbility(:MAGICBOUNCE)
  end

  def self.spread_bounces(user, move, targets)
    plan = targets.instance_variable_get(:@z_abilities_bounces)
    return plan if plan
    return nil unless move.target == PBTargets::AllOpposing && targets.length == 1
    foes = [targets[0]]
    foes.push(targets[0].pbPartner) unless targets[0].pbPartner.isFainted?
    holders = foes.select { |foe| bounces?(move, user, foe) }
    return nil if holders.empty?
    holders = holders.sort_by do |holder|
      [holder.effects[PBEffects::MagicCoat] ? 0 : 1, foes.index(holder)]
    end
    sent = [user, user.pbPartner].reject { |battler| battler.isFainted? }.sort_by { |battler| battler.index }
    entries = []
    holders.each do |holder|
      sent.each_with_index { |battler, position| entries.push([holder, battler, position == 0]) }
    end
    foes.each { |foe| entries.push([user, foe, false]) unless holders.include?(foe) }
    targets.clear
    entries.each { |entry| targets.push(entry[1]) }
    targets.push(user)
    plan = {:entries => entries, :step => 0}
    targets.instance_variable_set(:@z_abilities_bounces, plan)
    plan
  end

  def self.bounced_target(plan, user, move, userandtarget)
    entry = plan[:entries][plan[:step]]
    plan[:step] += 1
    if entry.nil?
      userandtarget[0] = userandtarget[1] = user
      return false
    end
    mover, target, first = entry
    userandtarget[0] = mover
    userandtarget[1] = target
    return yield if mover.equal?(user)
    if first
      if user.pbIsOpposing?(mover.index) && mover.hasWorkingAbility(:PRESSURE)
        PBDebug.log("[Habilidad disparada] Presión de #{mover.pbThis} (en pbChangeTarget)")
        user.pbReducePP(move)
      end
      PBDebug.log("[Habilidad disparada] #{mover.pbThis} devolvió #{move.name} de #{user.pbThis(true)}")
      user.battle.pbDisplay(_INTL("¡{1} ha devuelto {2}!", mover.pbThis, move.name))
    end
    coated = target.effects[PBEffects::MagicCoat]
    target.effects[PBEffects::MagicCoat] = false
    begin
      masked_during([[target, :MAGICBOUNCE], [target, :PRESSURE]]) { yield }
    ensure
      target.effects[PBEffects::MagicCoat] = coated
    end
  end

  def self.protean_holder?(battler)
    @user.equal?(battler) && battler.hasWorkingAbility(:PROTEAN)
  end

  def self.protean_read?(frame)
    read?(@protean_reads, frame)
  end

  def self.protean_waiting?(battler)
    frame = @calls.last
    !frame.nil? && frame[0].equal?(battler) && !frame[1].nil? && ZOfficial.pledge_waits?(frame[1], battler)
  end

  def self.uproar_read?(frame)
    read?(@uproar_reads, frame)
  end

  def self.early_bird_read?(frame)
    read?(@early_bird_reads, frame)
  end

  def self.slept_count(battler, value, frame)
    return value unless read?(@sleep_turn_reads, frame)
    return value unless battler.status == PBStatuses::SLEEP && battler.hasWorkingAbility(:EARLYBIRD)
    value - 1
  end

  def self.own_status?(battler, attacker, frame)
    (!attacker.nil? && attacker.index == battler.index) || (attacker.nil? && read?(@orb_reads, frame))
  end

  def self.veiled_during(battler, attacker, frame)
    return yield unless own_status?(battler, attacker, frame)
    lacking_during(battler, :FLOWERVEIL) { lacking_during(battler.pbPartner, :FLOWERVEIL) { yield } }
  end

  def self.ally_attacker(battler, attacker)
    return nil if attacker.nil? || attacker.index == battler.index || battler.pbIsOpposing?(attacker.index)
    attacker
  end

  def self.infiltrated_during(battler, attacker)
    ally = ally_attacker(battler, attacker)
    return yield if ally.nil?
    @infiltrated.push(ally)
    begin
      yield
    ensure
      @infiltrated.pop
    end
  end

  def self.infiltrator_masked?(battler, frame)
    !@infiltrated.empty? && @infiltrated.last.equal?(battler) && read?(@infiltrator_reads, frame)
  end

  def self.synchronize_blocked?(battler, opponent, terrain, bubble)
    battle = battler.battle
    if battler.pbOwnSide.effects[PBEffects::Safeguard] > 0
      battle.pbDisplay("¡El equipo de #{battler.pbThis} está protegido por Velo Sagrado!")
      return true
    end
    if terrain && battle.field.effects[PBEffects::MistyTerrain] > 0 && !battler.isAirborne?
      battle.pbDisplay("¡El Campo de Niebla evita que #{battler.pbThis(true)} #{terrain}!")
      return true
    end
    return false unless bubble && battler.hasWorkingAbility(:WATERBUBBLE)
    battle.pbDisplay("¡#{ability_name(battler)} de #{battler.pbThis} inutilizó " \
                     "#{ability_name(opponent)} de #{opponent.pbThis(true)}!")
    true
  end

  def self.klutz_item?(item)
    @klutz_items.has_key?(item)
  end

  def self.iron_ball?(item)
    item == @iron_ball
  end

  def self.paralysis_read?(frame)
    read?(@paralysis_reads, frame)
  end

  def self.paralysed_speed(battler, speed)
    return speed unless battler.status == PBStatuses::PARALYSIS && !battler.hasWorkingAbility(:QUICKFEET)
    [speed * PARALYSIS_SPEED_CUT[0] / PARALYSIS_SPEED_CUT[1], 1].max
  end

  def self.confusion_read?(frame)
    read?(@confusion_reads, frame)
  end

  def self.confusion_roll
    yield(CONFUSION_ODDS[1]) < CONFUSION_ODDS[0] ? 0 : 1
  end

  def self.iron_ball_ignored?(battler, frame)
    read?(@iron_ball_reads, frame) && !battler.hasWorkingItem(:IRONBALL, true)
  end

  def self.water_bubble_cure(battler)
    return if battler.isFainted? || battler.status != PBStatuses::BURN || !battler.hasWorkingAbility(:WATERBUBBLE)
    PBDebug.log("[Habilidad disparada] #{ability_name(battler)} de #{battler.pbThis}")
    battler.pbCureStatus(false)
    battler.battle.pbDisplay("¡#{ability_name(battler)} de #{battler.pbThis} le curó la quemadura!")
  end

  def self.weather_heal_blocked?(battler, frame)
    @round && battler.effects[PBEffects::HealBlock] > 0 && read?(@weather_heal_reads, frame)
  end

  def self.burn_loss(battler, amount, frame)
    return amount unless @round && read?(@heatproof_reads, frame)
    [[battler.totalhp / BURN_DIVISOR, 1].max / HEATPROOF_DIVISOR, 1].max
  end

  def self.ooze_guarded?(battler, frame)
    return false unless @round && read?(@ooze_reads, frame) && battler.hasWorkingAbility(:MAGICGUARD)
    @ooze_quiet = true
  end

  def self.ooze_quieted?(frames)
    return false unless read?(@ooze_message_reads, frames.find { |frame| frame.index(OWN_FRAMES) != 0 }.to_s)
    @ooze_quiet = false
    true
  end

  def self.unlosable_during
    @unlosable += 1
    begin
      yield
    ensure
      @unlosable -= 1
    end
  end

  def self.unlosable?
    @unlosable > 0
  end

  def self.multitype_read(battler, value, frame)
    return value unless read?(@multitype_reads, frame)
    return 0 unless battler.pokemon && isConst?(battler.pokemon.species, PBSpecies, MULTITYPE_SPECIES)
    getConst(PBAbilities, :MULTITYPE)
  end

  def self.pickup_read?(frame)
    read?(@pickup_reads, frame)
  end

  def self.harvest_read?(frame)
    read?(@harvest_reads, frame)
  end

  def self.contrary_message?(frames)
    read?(@contrary_message_reads, frames.find { |frame| frame.index(OWN_FRAMES) != 0 }.to_s)
  end

  def self.contrary?(battler, attacker, moldbreaker, ignore)
    !moldbreaker && !ignore && (!attacker || attacker.index == battler.index || !attacker.hasMoldBreaker) &&
      battler.hasWorkingAbility(:CONTRARY)
  end

  def self.belly_drum_read?(frame)
    read?(@belly_drum_reads, frame)
  end

  def self.pickup(battler)
    return if battler.item > 0
    battle = battler.battle
    mark = battle.z_pickup_mark || 0
    found = battle.battlers.select do |other|
      !other.equal?(battler) && !other.isFainted? && other.effects[PBEffects::PickupItem] > 0 &&
        other.effects[PBEffects::PickupUse] > mark
    end
    return if found.empty?
    source = found[battle.pbRandom(found.size)]
    item = source.effects[PBEffects::PickupItem]
    battler.item = item
    source.effects[PBEffects::PickupItem] = 0
    source.effects[PBEffects::PickupUse] = 0
    source.pokemon.itemRecycle = 0 if source.pokemon.itemRecycle == item
    if !battle.opponent && battler.pokemon.itemInitial == 0 && source.pokemon.itemInitial == item
      battler.pokemon.itemInitial = item
      source.pokemon.itemInitial = 0
    end
    battle.pbDisplay(_INTL("¡{1} ha encontrado una {2}!", battler.pbThis, PBItems.getName(item)))
    battler.pbBerryCureCheck(true)
  end

  def self.shed_skin_read?(frame)
    read?(@shed_skin_reads, frame)
  end

  def self.shed_skin_roll
    yield(SHED_SKIN_ODDS[1]) < SHED_SKIN_ODDS[0] ? 0 : SHED_SKIN_SIDES - 1
  end

  def self.truant_masked?(frame)
    read?(@truant_reads, frame)
  end

  def self.trying?
    !@trying.empty?
  end

  def self.truant_step(battler)
    return false unless battler.hasWorkingAbility(:TRUANT)
    loafs = battler.effects[PBEffects::Truant]
    battler.effects[PBEffects::Truant] = !loafs
    loafs
  end

  def self.move_try(frame)
    entry = @trying.last
    return if entry[1] || !read?(@move_try_reads, frame)
    entry[1] = true
    battler = entry[0]
    frozen_try(battler, entry[2])
    return unless truant_step(battler)
    battler.battle.pbDisplay(_INTL("¡{1} está vagueando!", battler.pbThis))
    PBDebug.log("[Habilidad disparada] Ausente de #{battler.pbThis}")
    throw :z_cannot_move, false
  end

  def self.frozen_try(battler, move)
    return unless battler.status == PBStatuses::FROZEN
    return if move.canThawUser? && (!isConst?(move.id, PBMoves, FIRE_ONLY_DEFROST) || battler.pbHasType?(:FIRE))
    if battler.battle.pbRandom(THAW_SIDES) == 0
      battler.pbCureStatus
      return
    end
    battler.battle.pbCommonAnimation("Frozen", battler, nil)
    battler.battle.pbDisplay(_INTL("¡{1} está congelado!", battler.pbThis))
    PBDebug.log("[Estado] #{battler.pbThis} sigue congelado y no se puede mover")
    throw :z_cannot_move, false
  end

  def self.defrost(battler, move)
    battler.pbCureStatus if battler.status == PBStatuses::FROZEN && move.canThawUser?
  end

  def self.frostbite_read?(frame)
    read?(@frostbite_reads, frame)
  end

  def self.hail_defense_read?(frame)
    read?(@hail_defense_reads, frame)
  end

  def self.poison_loss(battler, amount, frame)
    return amount unless @round && read?(@poison_reads, frame)
    battler.totalhp / POISON_DIVISOR
  end

  def self.toxic_loss(battler, amount, frame)
    return amount unless @round && read?(@toxic_reads, frame)
    [battler.totalhp / TOXIC_DIVISOR, 1].max * battler.effects[PBEffects::Toxic]
  end

  def self.hail_immune?(battler)
    return true if battler.pbHasType?(:ICE) || battler.hasWorkingItem(HAIL_IMMUNE_ITEM)
    return true if HAIL_IMMUNE_ABILITIES.any? { |name| battler.hasWorkingAbility(name) }
    HAIL_SHELTERED.include?(PBMoveData.new(battler.effects[PBEffects::TwoTurnAttack]).function)
  end

  def self.hail(battle, frame)
    return unless read?(@hail_reads, frame) && battle.pbWeather == PBWeather::HAIL
    PBDebug.log("[Efecto prolongado disparado] El clima Granizo inflige daño")
    battle.pbPriority(true).each do |battler|
      next if battler.isFainted? || hail_immune?(battler)
      battle.scene.pbDamageAnimation(battler, 0)
      battler.pbReduceHP(battler.totalhp / HAIL_DIVISOR)
      battle.pbDisplay(_INTL("¡El granizo golpea a {1}!", battler.pbThis))
      battler.pbFaint if battler.isFainted?
    end
  end

  def self.move_tried(battler, move, turneffects)
    return yield if turneffects[PBEffects::PassedTrying] || turneffects[PBEffects::SkipAccuracyCheck]
    recharging = battler.effects[PBEffects::HyperBeam] > 0
    turneffects.extend(MoveTry) unless turneffects.is_a?(MoveTry)
    entry = [battler, false, move]
    @trying.push(entry)
    begin
      result = catch(:z_cannot_move) { yield }
    ensure
      @trying.pop
    end
    if recharging
      battler.effects[PBEffects::Truant] = false
    elsif !result && !entry[1] && battler.status != PBStatuses::SLEEP && battler.status != PBStatuses::FROZEN
      truant_step(battler)
    end
    result
  end

  def self.only_type?(battler, type)
    battler.type1 == type && battler.type2 == type && battler.effects[PBEffects::Type3] < 0
  end

  def self.tangling_hair(move, user, target, damage)
    return unless damage > 0 && move.isContactMove?
    return if user.hasWorkingItem(:PUNCHINGGLOVE) && move.isPunchingMove?
    return if target.damagestate.substitute || !target.hasWorkingAbility(:TANGLINGHAIR, true)
    user.pbReduceStatWithCause(PBStats::SPEED, 1, target, ability_name(target))
  end

  def self.contact_hit?(move, user, target, damage)
    return false unless damage > 0 && move.isContactMove? && !target.damagestate.substitute
    !(user.hasWorkingItem(:PUNCHINGGLOVE) && move.isPunchingMove?)
  end

  def self.broken_aftermath?(move, user, target, damage)
    return false unless contact_hit?(move, user, target, damage) && user.hasMoldBreaker
    target.hasWorkingAbility(:AFTERMATH, true) && target.isFainted? && !user.isFainted?
  end

  def self.aftermath(user)
    return if user.hasWorkingAbility(:MAGICGUARD)
    user.battle.scene.pbDamageAnimation(user, 0)
    user.pbReduceHP((user.totalhp / AFTERMATH_DIVISOR).floor)
    user.battle.pbDisplay(_INTL("¡{1} fue dañado por Resquicio del rival!", user.pbThis))
  end

  def self.dealing_masked_pairs(move, user, target, damage)
    pairs = []
    pairs.push([target, :AFTERMATH]) if broken_aftermath?(move, user, target, damage)
    pairs.push([target, :EFFECTSPORE])
    pairs.push([target, :WEAKARMOR])
    pairs.push([target, :BERSERK])
    pairs.push([user, :EMERGENCYEXIT])
    pairs.push([user, :POISONTOUCH]) if target.hasWorkingAbility(:SHIELDDUST) || target.hasWorkingItem(:COVERTCLOAK)
    mummy = mummy_masked(user, target)
    pairs.push([mummy, :MUMMY]) if mummy
    pairs
  end

  def self.masked_during(pairs)
    pairs.each { |pair| @lacking.push(pair) }
    begin
      yield
    ensure
      pairs.size.times { @lacking.pop }
    end
  end

  def self.powder_immune?(battler)
    battler.pbHasType?(:GRASS) || battler.hasWorkingAbility(:OVERCOAT) || battler.hasWorkingItem(:SAFETYGOGGLES)
  end

  def self.effect_spore(user, target)
    return unless target.hasWorkingAbility(:EFFECTSPORE, true) && !powder_immune?(user)
    roll = target.battle.pbRandom(EFFECT_SPORE_ODDS)
    row = EFFECT_SPORE_ROLLS.find { |limit, _| roll < limit }
    return if row.nil?
    name = PBAbilities.getName(target.ability)
    case row[1]
    when :sleep
      return unless user.pbCanSleep?(nil, false)
      user.pbSleep(_INTL("¡{2} de {1} durmió a {3}!", target.pbThis, name, user.pbThis(true)))
    when :paralysis
      return unless user.pbCanParalyze?(nil, false)
      user.pbParalyze(target, _INTL("¡{2} de {1} paralizó a {3}! ¡Quizás no pueda moverse!", target.pbThis, name,
                                    user.pbThis(true)))
    else
      return unless user.pbCanPoison?(nil, false)
      user.pbPoison(target, _INTL("¡{2} de {1} envenenó a {3}!", target.pbThis, name, user.pbThis(true)))
    end
  end

  def self.weak_armor(move, user, target, damage)
    return unless damage > 0 && !target.damagestate.substitute && target.hasWorkingAbility(:WEAKARMOR)
    return unless move.pbIsPhysical?(move.pbType(move.type, user, target))
    name = PBAbilities.getName(target.ability)
    target.pbReduceStatWithCause(PBStats::DEFENSE, 1, target, name)
    target.pbIncreaseStatWithCause(PBStats::SPEED, WEAK_ARMOR_SPEED, target, name)
  end

  def self.cursed_body(move, user, target, before)
    return unless before <= 0 && user.effects[PBEffects::DisableMove] == move.id
    return unless user.effects[PBEffects::Disable] == CURSED_BODY_TURNS[0]
    user.effects[PBEffects::Disable] = CURSED_BODY_TURNS[1]
  end

  def self.dealing_damage(move, user, target, damage)
    aftermath(user) if broken_aftermath?(move, user, target, damage)
    disabled = user.effects[PBEffects::Disable]
    result = masked_during(dealing_masked_pairs(move, user, target, damage)) { yield }
    cursed_body(move, user, target, disabled)
    effect_spore(user, target) if contact_hit?(move, user, target, damage)
    weak_armor(move, user, target, damage)
    berserk_hit(move, user, target, damage)
    result
  end

  def self.sheer_forced?(move, user)
    user.hasWorkingAbility(:SHEERFORCE) && sheer_force_move?(move)
  end

  def self.berserk_during(target, numhits)
    @berserk.push([target, numhits > 1, 0])
    begin
      yield
    ensure
      @berserk.pop
    end
  end

  def self.berserk_row(target)
    row = @berserk.last
    row && row[0].equal?(target) && row[1] ? row : nil
  end

  def self.berserk_hit(move, user, target, damage)
    return unless damage > 0 && !target.damagestate.substitute
    row = berserk_row(target)
    return berserk(move, user, target, damage) if row.nil?
    row[2] += damage
  end

  def self.berserk_after(move, user, target)
    row = berserk_row(target)
    berserk(move, user, target, row[2]) if row && row[2] > 0
  end

  def self.berserk(move, user, target, damage)
    return if user.equal?(target) || target.isFainted? || !target.hasWorkingAbility(:BERSERK)
    return if sheer_forced?(move, user)
    return unless target.hp * 2 <= target.totalhp && (target.hp + damage) * 2 > target.totalhp
    target.pbIncreaseStatWithCause(PBStats::SPATK, 1, target, ability_name(target))
  end

  def self.gem_consumed(battler)
    return if @calc.nil? || !@calc[0].equal?(battler) || @calc[1].equal?(battler)
    battler.instance_variable_set(:@z_gem_turn, battler.battle.turncount)
  end

  def self.gem_boosted?(battler)
    battler.instance_variable_get(:@z_gem_turn) == battler.battle.turncount
  end

  def self.after_hit_masked_pairs(move, user, target)
    pairs = []
    pairs.push([target, :PICKPOCKET]) if sheer_forced?(move, user) || !move.isContactMove?
    pairs.push([user, :MAGICIAN]) if gem_boosted?(user)
    pairs.push([user, :WATERBUBBLE])
    pairs
  end

  def self.after_hit(move, user, target)
    masked_during(after_hit_masked_pairs(move, user, target)) do
      next yield unless user.hasWorkingAbility(:SHEERFORCE)
      effect = move.instance_variable_get(:@addlEffect)
      move.instance_variable_set(:@addlEffect, sheer_force_move?(move) ? 1 : 0)
      begin
        yield
      ensure
        move.instance_variable_set(:@addlEffect, effect)
      end
    end
  end

  def self.innards_guarded(user, target)
    return yield unless user.hasWorkingAbility(:MAGICGUARD) && isConst?(target.ability, PBAbilities, :INNARDSOUT)
    previous = @innards_guard
    @innards_guard = target
    begin
      yield
    ensure
      @innards_guard = previous
    end
  end

  def self.innards_guard?(battler)
    !@innards_guard.nil? && @innards_guard.equal?(battler)
  end

  def self.innards_read?(frame)
    @innards_reads.any? { |anchor| frame.index(anchor) == 0 }
  end

  def self.activated(battler)
    battler.battle.pbDisplay("¡Se activó #{ability_name(battler)} de #{battler.pbThis(true)}!")
  end

  def self.beast_boost(user, target, turneffects)
    return if turneffects[PBEffects::TotalDamage] == 0
    return unless target.isFainted? && user.hasWorkingAbility(:BEASTBOOST)
    values = [user.attack, user.defense, user.spatk, user.spdef, user.speed]
    best = values.index(values.max)
    user.pbIncreaseStatWithCause(getConst(PBStats, BEAST_BOOST_STATS[best]), 1, user, ability_name(user))
  end

  def self.fainted(battler)
    battle = battler.battle
    battle.battlers.each do |other|
      next if other.equal?(battler) || !other.hasWorkingAbility(:SOULHEART)
      other.pbIncreaseStatWithCause(PBStats::SPATK, 1, other, ability_name(other))
    end
    receive(battler, battler.pbPartner)
  end

  def self.receive(fainted, partner)
    return if partner.equal?(fainted)
    return unless partner.hasWorkingAbility(:RECEIVER) || partner.hasWorkingAbility(:POWEROFALCHEMY)
    ability = fainted.ability
    return if ability <= 0 || flagged?("noreceiver", ability)
    partner.ability = ability
    partner.battle.pbDisplay("¡#{partner.pbThis} ha copiado la habilidad #{PBAbilities.getName(ability)} " \
                             "de #{fainted.pbThis(true)}!")
    partner.pbAbilitiesOnSwitchIn(true)
  end

  def self.wimp_out(move, user, target, before)
    return if user.equal?(target) || !wimp_holder?(target)
    return unless before * 2 > target.totalhp && target.hp * 2 <= target.totalhp
    return if sheer_forced?(move, user)
    wimp_out_flag(target)
  end

  def self.wimp_crossed?(battler, before)
    return false if battler.isFainted? || !wimp_holder?(battler)
    before * 2 > battler.totalhp && battler.hp * 2 <= battler.totalhp
  end

  def self.wimp_holder?(battler)
    battler.hasWorkingAbility(:WIMPOUT) || battler.z_abilities_has_working(:EMERGENCYEXIT)
  end

  def self.wimp_out_flag(holder)
    return false if holder.effects[PBEffects::Uturn] || holder.effects[PBEffects::Roar]
    return false if ZOfficial.called_back?(holder)
    battle = holder.battle
    if !battle.opponent && battle.pbIsOpposing?(holder.index)
      return false if battle.cantescape || !battle.pbCanRun?(holder.index)
      activated(holder)
      battle.pbDisplay("¡#{holder.pbThis} huyó del combate!")
      battle.decision = 3
      return false
    end
    return false unless battle.pbCanChooseNonActive?(holder.index)
    battle.battlers.each { |battler| battler.effects[PBEffects::Uturn] = false }
    holder.effects[PBEffects::Uturn] = true
    activated(holder)
    true
  end

  def self.wimp_out_switch(battle, index)
    battler = battle.battlers[index]
    battler.effects[PBEffects::Uturn] = false
    return false if battler.isFainted? || !battle.pbCanChooseNonActive?(index)
    return false if battle.pbAllFainted?(battle.pbOpposingParty(index))
    ZOfficial.pursue(battle, battler)
    return false if battler.isFainted? || battle.decision > 0
    battle.pbDisplay(_INTL("¡{1} regresó con {2}!", battler.pbThis, battle.pbGetOwner(index).name))
    newpoke = battle.pbSwitchInBetween(index, true, false)
    newpokename = newpoke
    if isConst?(battle.pbParty(index)[newpoke].ability, PBAbilities, :ILLUSION)
      newpokename = battle.pbGetLastPokeInTeam(index)
    end
    battler.pbResetForm
    battle.pbRecallAndReplace(index, newpoke, newpokename)
    battle.choices[index] = [0, 0, nil, -1]
    true
  end

  def self.wimp_out_flagged(battle)
    switched = (0...4).select do |index|
      battle.battlers[index].effects[PBEffects::Uturn] && wimp_out_switch(battle, index)
    end
    battle.pbPriority.each { |battler| battler.pbAbilitiesOnSwitchIn(true) if switched.include?(battler.index) }
  end

  def self.wimp_mover_during(move, user)
    previous = [@wimp_mover, @wimp_hurt, @wimp_quiet]
    @wimp_mover = move.pbIsDamaging? && !user.battle.futuresight ? user : nil
    @wimp_hurt = nil
    @wimp_quiet = 0
    move.extend(WimpWindows) unless move.is_a?(WimpWindows)
    begin
      yield
    ensure
      @wimp_mover, @wimp_hurt, @wimp_quiet = previous
    end
  end

  def self.wimp_quietly
    @wimp_quiet += 1
    begin
      yield
    ensure
      @wimp_quiet -= 1
    end
  end

  def self.wimp_hurt(battler, before)
    return unless @wimp_mover && @wimp_mover.equal?(battler) && @wimp_quiet == 0
    @wimp_hurt = battler if wimp_crossed?(battler, before)
  end

  def self.wimp_out_user(user)
    return unless @wimp_hurt && @wimp_hurt.equal?(user)
    @wimp_hurt = nil
    wimp_out_flag(user)
  end

  def self.wimp_dragged(battle)
    battle.battlers.each do |battler|
      battler.instance_variable_set(:@z_wimp_dragged, true) if battler.effects[PBEffects::Roar]
    end
  end

  def self.wimp_undragged(battle)
    battle.battlers.each { |battler| battler.instance_variable_set(:@z_wimp_dragged, nil) }
  end

  def self.wimp_entered(battler, before)
    dragged = battler.instance_variable_get(:@z_wimp_dragged)
    battler.instance_variable_set(:@z_wimp_dragged, nil)
    entry = !dragged && wimp_crossed?(battler, before) ? battler.pokemon : nil
    battler.instance_variable_set(:@z_wimp_entry, entry)
  end

  def self.wimp_out_entry(battler)
    entry = battler.instance_variable_get(:@z_wimp_entry)
    return unless entry
    battler.instance_variable_set(:@z_wimp_entry, nil)
    return unless entry.equal?(battler.pokemon) && !battler.isFainted?
    wimp_out_flagged(battler.battle) if wimp_out_flag(battler)
  end

  def self.wimp_round(battle)
    [0, 2, 1, 3].map { |index| [index, battle.battlers[index].pokemon, battle.battlers[index].hp] }
  end

  def self.wimp_out_round(battle, round)
    round.each do |index, pokemon, before|
      battler = battle.battlers[index]
      next unless pokemon && battler.pokemon.equal?(pokemon) && wimp_crossed?(battler, before)
      wimp_out_flag(battler)
      return if battle.decision > 0
    end
    wimp_out_flagged(battle)
  end

  def self.dance_move?(move)
    @dance_moves[move.id]
  end

  def self.sound_move?(move)
    @sound_moves[move.id]
  end

  def self.sheer_force_move?(move)
    @sheer_force_moves[move.id]
  end

  def self.power_read(attacker, opponent, options)
    return nil if options & PokeBattle_Move::SELFCONFUSE != 0
    battle = attacker.battle
    held = POWER_ABILITIES.select { |ability| attacker.hasWorkingAbility(ability) }
    auras = []
    unless attacker.hasMoldBreaker || opponent.equal?(attacker)
      AURAS.each { |ability, type| auras.push(type) if battle.pbCheckGlobalAbility(ability) }
    end
    broken = !auras.empty? && !battle.pbCheckGlobalAbility(:AURABREAK).nil?
    [held, auras, broken, moves_last?(attacker)]
  end

  def self.moves_last?(attacker)
    battle = attacker.battle
    battle.battlers.all? do |other|
      other.equal?(attacker) || other.isFainted? || battle.choices[other.index][0] != CHOSE_MOVE ||
        other.hasMovedThisRound?
    end
  end

  def self.battery?(move, attacker)
    partner = attacker.pbPartner
    move.pbIsSpecial?(move.type) && !partner.equal?(attacker) && partner.hasWorkingAbility(:BATTERY)
  end

  def self.chained(modifier, other)
    (modifier * other + MODIFIER_BASE / 2) / MODIFIER_BASE
  end

  def self.power_modifiers(move, attacker, opponent, read, type, power)
    modifiers = []
    modifiers.push(BATTERY_BOOST) if battery?(move, attacker)
    return modifiers if read.nil?
    held, auras, broken, last = read
    if auras.any? { |aura| isConst?(type, PBTypes, aura) }
      modifiers.push(broken ? AURA_BREAK_CUT : AURA_BOOST)
    end
    if held.include?(:TECHNICIAN) && power
      chain = modifiers.inject(MODIFIER_BASE) { |modifier, other| chained(modifier, other) }
      modifiers.push(TECHNICIAN_BOOST) if (power * chain + MODIFIER_BASE / 2 - 1) / MODIFIER_BASE <= TECHNICIAN_POWER
    end
    modifiers.push(ANALYTIC_BOOST) if held.include?(:ANALYTIC) && last
    if held.include?(:RIVALRY) && attacker.gender != GENDERLESS && opponent.gender != GENDERLESS
      modifiers.push(attacker.gender == opponent.gender ? RIVALRY_BOOST : RIVALRY_CUT)
    end
    modifiers.push(SHEER_FORCE_BOOST) if held.include?(:SHEERFORCE) && sheer_force_move?(move)
    modifiers.push(TOUGH_CLAWS_BOOST) if held.include?(:TOUGHCLAWS) && move.isContactMove?
    modifiers.concat(ZItems.power_modifiers(attacker, type))
  end

  def self.final_recording(record)
    previous = @final_record
    @final_record = record
    previous
  end

  def self.final_watching?
    !@final_record.nil?
  end

  def self.final_step(product, value, frame)
    index = @final_reads.index { |anchor| frame.index(anchor) == 0 }
    return value if index.nil?
    factor = final_factor(index)
    return (product / factor).z_abilities_round if FINAL_STEPS[index][4] == :dropped
    step = FINAL_STEPS[index][4] == :showdown ? (factor * MODIFIER_BASE).floor : factor
    value = final_chained((product / factor).z_abilities_round, step)
    @final_record.push([index, step, value])
    value
  end

  def self.damage_step(product, value, frame)
    index = @damage_reads.index { |anchor| frame.index(anchor) == 0 }
    return value if index.nil?
    DAMAGE_STEPS[index][3] == :truncated ? product.to_i : (product - 0.5).ceil
  end

  def self.bond_counting(attacker)
    previous = @bond_floors
    @bond_floors = attacker.effects[PBEffects::ParentalBond] == 1 ? 0 : nil
    previous
  end

  def self.bond_counted(previous)
    @bond_floors = previous
  end

  def self.bond_watching?
    !@bond_floors.nil?
  end

  def self.bond_floor(value, frame)
    return value unless read?(@bond_reads, frame)
    @bond_floors += 1
    return value unless @bond_floors == BOND_BASE_FLOORS
    ZOfficial.modified(value + BASE_DAMAGE_ADDED, PARENTAL_BOND_SECOND) - BASE_DAMAGE_ADDED
  end

  def self.power_step(product, value, frame)
    index = @power_reads.index { |anchor| frame.index(anchor) == 0 }
    return value if index.nil?
    _, factor, _, _, numerator, kind, own = POWER_STEPS[index]
    attacker = @calc[0]
    held = kind == :ability ? :hasWorkingAbility : :hasWorkingItem
    return value if own.any? { |name| attacker.send(held, name) }
    chained((product / factor.to_f).z_abilities_round, numerator)
  end

  def self.final_factor(index)
    factor = FINAL_STEPS[index][0]
    return factor.to_f unless factor == "met"
    1 + METRONOME_STEP * [@calc[0].effects[PBEffects::Metronome], METRONOME_MOST].min
  end

  def self.final_chained(chain, step)
    step.is_a?(Integer) ? chained(chain, step) : (chain * step).z_abilities_round
  end

  def self.final_steps(record, finaldamagemult)
    chained = MODIFIER_BASE
    steps = record.map do |index, step, value|
      chained = value
      [step, FINAL_STEPS[index][3]]
    end
    chained == finaldamagemult ? steps : nil
  end

  def self.doublings_placed(move, attacker, opponent, finaldamagemult, modified)
    doublings = move.z_doublings
    return modified if doublings == 0
    steps = modified == finaldamagemult && !@final_record.nil? ? final_steps(@final_record, finaldamagemult) : nil
    if steps.nil?
      PBDebug.log("[Daño final] la cadena de Z no se pudo reconstruir; el x#{ZOfficial::DOUBLING} va al final")
      return modified * ZOfficial::DOUBLING**doublings
    end
    target_speed = handler_speed(opponent)
    holders = {:attacker => attacker, :target => opponent, :partner => opponent.pbPartner}
    first, rest = steps.partition do |_, holder|
      handler_speed(holders[holder]) > target_speed
    end
    chained = first.inject(MODIFIER_BASE) { |chain, step| final_chained(chain, step[0]) }
    rest.inject(chained * ZOfficial::DOUBLING**doublings) { |chain, step| final_chained(chain, step[0]) }
  end

  def self.final_damage(modifier, opponent, damage, powerless)
    if powerless
      opponent.damagestate.calcdamage = 0
      return 0
    end
    return damage if modifier.nil?
    damage = [ZOfficial.modified(damage, modifier), 1].max
    opponent.damagestate.calcdamage = damage
    damage
  end

  def self.power_masked(move, attacker, opponent)
    pairs = POWER_ABILITIES.map { |ability| [attacker, ability] }
    attacker.battle.battlers.each { |battler| AURAS.each { |ability, _| pairs.push([battler, ability]) } }
    damage_masked_pairs(move, attacker, opponent, pairs)
    pairs.each { |pair| @lacking.push(pair) }
    begin
      yield
    ensure
      pairs.size.times { @lacking.pop }
    end
  end

  def self.voiced_type(move, type, attacker)
    return type unless attacker && attacker.hasWorkingAbility(:LIQUIDVOICE) && sound_move?(move)
    getConst(PBTypes, :WATER)
  end

  def self.dance_tried(move)
    return if @dance_frame.nil? || !@dance_frame.empty? || !dance_move?(move)
    move.extend(DanceRecord) unless move.is_a?(DanceRecord)
    move.z_danced = false
    @dance_frame.push(move)
  end

  def self.semi_invulnerable?(battler)
    return true if battler.effects[PBEffects::SkyDrop]
    SEMI_INVULNERABLE.include?(PBMoveData.new(battler.effects[PBEffects::TwoTurnAttack]).function)
  end

  def self.future_guarded?(move, user, target)
    return false unless user.battle.futuresight && move.function == FUTURE_ATTACK
    return false unless target.hasWorkingAbility(:WONDERGUARD)
    type = move.pbType(move.type, user, target)
    type >= 0 && move.pbTypeModifier(type, user, target) <= ZOfficial::NEUTRAL_TYPE_MOD
  end

  def self.absorbing_row(move, type, user, target)
    return nil if move.basedamage == 0 || user.index == target.index || user.hasMoldBreaker
    ABSORBING.find { |name, absorbed, _| target.hasWorkingAbility(name) && isConst?(type, PBTypes, absorbed) }
  end

  def self.absorb(move, type, user, target)
    row = absorbing_row(move, type, user, target)
    return false unless row
    PBDebug.log("[Habilidad disparada] #{ability_name(target)} de #{target.pbThis} (hizo ineficaz #{move.name})")
    unless absorb_effect(target, row[2])
      target.battle.pbDisplay("¡#{ability_name(target)} de #{target.pbThis} hizo ineficaz #{move.name}!")
    end
    true
  end

  def self.absorb_effect(target, effect)
    case effect
    when :heal
      return false unless target.effects[PBEffects::HealBlock] == 0
      return false unless target.pbRecoverHP((target.totalhp / ABSORB_HEAL_DIVISOR).floor, true) > 0
      target.battle.pbDisplay("¡#{ability_name(target)} de #{target.pbThis} recuperó sus PS!")
    when :flashfire
      return false if target.effects[PBEffects::FlashFire]
      target.effects[PBEffects::FlashFire] = true
      target.battle.pbDisplay("¡#{ability_name(target)} de #{target.pbThis} subió la potencia de sus " \
                              "movimientos de tipo Fuego!")
    else
      stat = getConst(PBStats, effect)
      return false unless target.pbCanIncreaseStatStage?(stat, target)
      target.pbIncreaseStatWithCause(stat, 1, target, ability_name(target))
    end
    true
  end

  def self.absorbing(move, user, target, accuracy)
    previous = @absorb
    @absorb = accuracy && invulnerable_miss?(move, user, target) ? nil : [move, target]
    begin
      catch(:z_absorbed) { yield }
    ensure
      @absorb = previous
    end
  end

  def self.invulnerable_miss?(move, user, target)
    return false if target.effects[PBEffects::LockOn] > 0 && target.effects[PBEffects::LockOnPos] == user.index
    return false if user.hasWorkingAbility(:NOGUARD) || target.hasWorkingAbility(:NOGUARD)
    return false if user.battle.futuresight
    return true if target.effects[PBEffects::SkyDrop] && !SKY_DROP_REACH.include?(move.function)
    reach = INVULNERABLE_REACH[PBMoveData.new(target.effects[PBEffects::TwoTurnAttack]).function]
    !reach.nil? && !reach.include?(move.function)
  end

  def self.absorb_pending(move, type, user, target)
    pending = @absorb
    return unless pending && pending[0].equal?(move) && pending[1].equal?(target)
    @absorb = nil
    ZOfficial.shatter(move, target)
    throw(:z_absorbed, false) if absorb(move, type, user, target)
  end

  def self.sure_hits_broken(user, target, names = SURE_HITS, &block)
    return yield if names.empty? || !user.hasMoldBreaker
    lacking_during(target, names[0]) { sure_hits_broken(user, target, names[1..-1], &block) }
  end

  def self.accuracy_rolled(move, attacker, opponent)
    unbroken = !attacker.hasMoldBreaker
    wonder = unbroken && move.pbIsStatus? && opponent.hasWorkingAbility(:WONDERSKIN)
    tangled = unbroken && opponent.hasWorkingAbility(:TANGLEDFEET) && opponent.effects[PBEffects::Confusion] > 0
    keen = attacker.hasWorkingAbility(:KEENEYE)
    evasion = opponent.stages[PBStats::EVASION]
    field = attacker.battle.field
    gravity = field.effects[PBEffects::Gravity]
    previous = @accuracy_held
    @accuracy_held = [move, wonder, tangled, gravity > 0, ZItems.evasive?(opponent)]
    opponent.stages[PBStats::EVASION] = 0 if keen
    field.effects[PBEffects::Gravity] = 0
    begin
      lacking_during(opponent, :WONDERSKIN) { lacking_during(opponent, :TANGLEDFEET) { yield } }
    ensure
      field.effects[PBEffects::Gravity] = gravity
      opponent.stages[PBStats::EVASION] = evasion if keen
      @accuracy_held = previous
    end
  end

  def self.base_accuracy(move, value)
    held = @accuracy_held
    return value unless held && held[0].equal?(move) && value > 0
    value = WONDER_SKIN_ACCURACY if held[1]
    modifier = MODIFIER_BASE
    modifier = chained(modifier, TANGLED_FEET_MODIFIER) if held[2]
    modifier = chained(modifier, ZOfficial::GRAVITY_ACCURACY) if held[3]
    modifier = chained(modifier, ZItems::EVASIVE_ACCURACY) if held[4]
    return value if modifier == MODIFIER_BASE
    (value * modifier + MODIFIER_BASE / 2 - 1) / MODIFIER_BASE
  end

  def self.critical_rolled(opponent)
    return false if opponent.pbOwnSide.effects[PBEffects::LuckyChant] > 0
    previous = @critical_rolling
    @critical_rolling = true
    begin
      yield
    ensure
      @critical_rolling = previous
    end
  end

  def self.critical_odds(odds)
    @critical_rolling && odds == CRITICAL_STAGE_ZERO_ODDS[0] ? CRITICAL_STAGE_ZERO_ODDS[1] : odds
  end

  def self.dance(user, move, target_index)
    battle = user.battle
    target = target_index && target_index >= 0 ? battle.battlers[target_index] : nil
    dancers = battle.battlers.select do |battler|
      !battler.equal?(user) && battler.hasWorkingAbility(:DANCER) && !semi_invulnerable?(battler)
    end
    dancers.sort_by { |battler| [battler.speed, battler.index] }.each do |dancer|
      break if battle.decision > 0
      next if dancer.isFainted?
      aim = target && target.pbIsOpposing?(dancer.index) && !user.pbIsOpposing?(dancer.index) ? target : user
      activated(dancer)
      dance_as_itself(dancer) { dancer.pbUseMoveSimple(move.id, -1, aim.index) }
    end
  end

  def self.dance_as_itself(dancer)
    effects = DANCE_SET_ASIDE.map { |name| getConst(PBEffects, name) }
    kept = effects.map { |effect| dancer.effects[effect] }
    current = dancer.currentMove
    effects.each { |effect| dancer.effects[effect] = 0 }
    dancer.effects[PBEffects::Rage] = false
    begin
      yield
    ensure
      effects.each_with_index { |effect, index| dancer.effects[effect] = kept[index] }
      dancer.currentMove = current
    end
  end

  def self.install_hooks
    install_battle_hooks
    install_move_hooks
    install_battler_hooks
    install_status_hooks
    install_asleep_hooks
    install_stat_drop_hooks
    install_contrary_hooks
    install_harvest_hooks
    install_knockout_hooks
    install_dance_hooks
    install_form_hooks
    install_ability_move_hooks
    install_round_hooks
  end

  def self.install_round_hooks
    PokeBattle_Battle.class_eval do
      attr_accessor :z_pickup_mark

      alias_method :z_abilities_pickup_round, :pbEndOfRoundPhase
      def pbEndOfRoundPhase
        z_abilities_pickup_round
      ensure
        @z_pickup_mark = @nextPickupUse
      end

      alias_method :z_abilities_display, :pbDisplay
      def pbDisplay(msg)
        return if ZAbilities.ooze_quiet && ZAbilities.ooze_quieted?(caller)
        return if ZAbilities.contrary_message?(caller)
        z_abilities_display(msg)
      end

      alias_method :z_abilities_unlosable, :pbIsUnlosableItem
      def pbIsUnlosableItem(pkmn, item)
        ZAbilities.unlosable_during { z_abilities_unlosable(pkmn, item) }
      end

      alias_method :z_abilities_common_animation, :pbCommonAnimation
      def pbCommonAnimation(name, attacker, opponent, hitnum = 0)
        result = z_abilities_common_animation(name, attacker, opponent, hitnum)
        ZAbilities.hail(self, caller[0].to_s) if name == ZAbilities::HAIL_ANIMATION
        result
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_abilities_recover_hp, :pbRecoverHP
      def pbRecoverHP(amt, anim = false)
        frame = caller[0].to_s
        return 0 if ZAbilities.weather_heal_blocked?(self, frame) || ZOfficial.round_heal_blocked?(self, frame)
        z_abilities_recover_hp(ZItems.trainer_heal(amt), anim)
      end

      alias_method :z_abilities_set_status, :status=
      def status=(value)
        loafs = @effects[PBEffects::Truant]
        z_abilities_set_status(value)
        @effects[PBEffects::Truant] = loafs
      end

      alias_method :z_abilities_move_try, :pbTryUseMove
      def pbTryUseMove(choice, thismove, turneffects)
        result = ZAbilities.move_tried(self, thismove, turneffects) do
          z_abilities_move_try(choice, thismove, turneffects)
        end
        ZAbilities.defrost(self, thismove) if result
        result
      end
    end
  end

  def self.install_ability_move_hooks
    ABILITY_MOVES.each do |class_name, user_flag, target_flag|
      Object.const_get(class_name).class_eval do
        alias_method :z_abilities_effect, :pbEffect
        define_method(:pbEffect) do |attacker, opponent, *rest|
          if ZAbilities.ability_move_fails?(user_flag, target_flag, attacker, opponent)
            @battle.pbDisplay(_INTL("¡Pero falló!"))
            return -1
          end
          z_abilities_effect(attacker, opponent, *rest)
        end
      end
    end
    PokeBattle_Move_066.class_eval do
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        if (opponent.effects[PBEffects::Substitute] > 0 && !ignoresSubstitute?(attacker)) ||
           opponent.pbOwnSide.effects[PBEffects::CraftyShield] || ZAbilities.entrainment_fails?(attacker, opponent)
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        lost = opponent.ability
        opponent.ability = attacker.ability
        @battle.pbDisplay(_INTL("¡La habilidad de {1} ha cambiado a {2}!", opponent.pbThis,
                                PBAbilities.getName(attacker.ability)))
        if opponent.effects[PBEffects::Illusion] && isConst?(lost, PBAbilities, :ILLUSION)
          opponent.effects[PBEffects::Illusion] = nil
          @battle.scene.pbChangePokemon(opponent, opponent.pokemon)
          @battle.pbDisplay(_INTL("¡{2} de {1} se ha acabado!", opponent.pbThis, PBAbilities.getName(lost)))
        end
        opponent.pbAbilitiesOnSwitchIn(true)
        0
      end
    end
    PokeBattle_Move_065.class_eval do
      alias_method :z_abilities_role_play, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        result = z_abilities_role_play(attacker, opponent, hitnum, alltargets, showanimation)
        attacker.pbAbilitiesOnSwitchIn(true) if result == 0
        result
      end
    end
  end

  def self.install_form_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_abilities_switch_in, :pbAbilitiesOnSwitchIn
      def pbAbilitiesOnSwitchIn(onactive)
        ZAbilities.trace(self)
        result = ZAbilities.switch_in(self, onactive) { z_abilities_switch_in(onactive) }
        if onactive && !isFainted?
          ZAbilities.announce(self)
          ZAbilities.change_by_hp(self)
        end
        ZAbilities.wimp_out_entry(self) if onactive
        result
      end

      alias_method :z_abilities_check_form, :pbCheckForm
      def pbCheckForm
        ZAbilities.forecast_based(self) { z_abilities_check_form }
      end

      alias_method :z_abilities_reset_form, :pbResetForm
      def pbResetForm
        ZAbilities.reset_form(self)
        result = z_abilities_reset_form
        ZAbilities.keep_bond(self)
        result
      end

      alias_method :z_abilities_initialize, :pbInitialize
      def pbInitialize(pkmn, index, batonpass)
        result = z_abilities_initialize(pkmn, index, batonpass)
        ZAbilities.keep_bond(self)
        result
      end
    end
    PokeBattle_Battle.class_eval do
      alias_method :z_abilities_end_of_round, :pbEndOfRoundPhase
      def pbEndOfRoundPhase
        @z_wimp_round = ZAbilities.wimp_round(self)
        begin
          result = z_abilities_end_of_round
        ensure
          @z_wimp_round = nil
        end
        @battlers.each { |battler| ZAbilities.change_by_hp(battler) } if @decision == 0
        result
      end

      alias_method :z_abilities_switch, :pbSwitch
      def pbSwitch(favorDraws = false)
        round = @z_wimp_round
        @z_wimp_round = nil
        ZAbilities.wimp_out_round(self, round) if round && @decision == 0
        z_abilities_switch(favorDraws)
      end

      alias_method :z_abilities_on_active_one, :pbOnActiveOne
      def pbOnActiveOne(pkmn, onlyabilities = false, moldbreaker = false)
        before = pkmn.hp
        result = z_abilities_on_active_one(pkmn, onlyabilities, moldbreaker)
        ZAbilities.wimp_entered(pkmn, before)
        result
      end
    end
    PokeBattle_Move_0C0.class_eval do
      alias_method :z_abilities_num_hits, :pbNumHits
      def pbNumHits(attacker)
        return ZAbilities::ASH_SHURIKEN_HITS if ZAbilities.ash_shuriken?(self, attacker)
        z_abilities_num_hits(attacker)
      end

      def pbBaseDamage(basedmg, attacker, opponent)
        return ZAbilities::ASH_SHURIKEN_POWER if ZAbilities.ash_shuriken?(self, attacker)
        super
      end
    end
  end

  def self.install_knockout_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_abilities_after_hit, :pbEffectsAfterHit
      def pbEffectsAfterHit(user, target, thismove, turneffects)
        result = ZAbilities.after_hit(thismove, user, target) do
          z_abilities_after_hit(user, target, thismove, turneffects)
        end
        ZAbilities.berserk_after(thismove, user, target)
        ZAbilities.beast_boost(user, target, turneffects)
        ZAbilities.battle_bond(user, target)
        result
      end

      alias_method :z_abilities_faint, :pbFaint
      def pbFaint(showMessage = true)
        fainting = isFainted? && !@fainted
        result = z_abilities_faint(showMessage)
        ZAbilities.fainted(self) if fainting && @fainted
        result
      end

      alias_method :z_abilities_against_target, :pbProcessMoveAgainstTarget
      def pbProcessMoveAgainstTarget(thismove, user, target, *args)
        before = target.hp
        ZAbilities.wimp_mover_during(thismove, user) do
          result = ZAbilities.berserk_during(target, args[0]) do
            ZAbilities.lacking_during(ZAbilities.stench_masked(thismove, user), :STENCH) do
              ZAbilities.innards_guarded(user, target) do
                ZAbilities.against(thismove, user, target) { z_abilities_against_target(thismove, user, target, *args) }
              end
            end
          end
          ZAbilities.wimp_out(thismove, user, target, before)
          ZAbilities.wimp_out_user(user)
          ZAbilities.wimp_dragged(@battle)
          result
        end
      end

      alias_method :z_abilities_consume_item, :pbConsumeItem
      def pbConsumeItem(*args)
        ZAbilities.gem_consumed(self)
        z_abilities_consume_item(*args)
      end

      alias_method :z_abilities_reduce_hp, :pbReduceHP
      def pbReduceHP(*args)
        frame = caller[0].to_s
        return 0 if ZAbilities.disguise_read?(frame)
        return 0 if ZOfficial.v_create_read?(frame)
        return 0 if ZAbilities.ooze_guarded?(self, frame)
        args[0] = ZAbilities.burn_loss(self, ZAbilities.bad_dreams_loss(self, args[0], frame), frame)
        args[0] = ZAbilities.toxic_loss(self, ZAbilities.poison_loss(self, args[0], frame), frame)
        before = hp
        result = z_abilities_reduce_hp(*args)
        ZAbilities.wimp_hurt(self, before)
        result
      end
    end
  end

  def self.install_dance_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_abilities_try_use_move, :pbTryUseMove
      def pbTryUseMove(choice, thismove, turneffects)
        result = z_abilities_try_use_move(choice, thismove, turneffects)
        ZAbilities.dance_tried(thismove) if result
        result
      end

      alias_method :z_abilities_dance_use_move, :pbUseMove
      def pbUseMove(choice, specialusage = false)
        frame = ZAbilities.dance_frame
        ZAbilities.dance_frame = []
        begin
          z_abilities_dance_use_move(choice, specialusage)
          danced = ZAbilities.dance_frame[0]
        ensure
          ZAbilities.dance_frame = frame
        end
        ZAbilities.dance(self, danced, choice[3]) if danced && danced.z_danced && !specialusage
      end
    end
  end

  def self.install_battle_hooks
    PokeBattle_Battle.class_eval do
      alias_method :z_abilities_primordial_weather, :pbPrimordialWeather
      def pbPrimordialWeather
        ZAbilities.primal_weather_ended(self)
      end

      alias_method :z_abilities_priority, :pbPriority
      def pbPriority(ignorequickclaw = false, log = false)
        return z_abilities_priority(ignorequickclaw, log) if @usepriority
        ZAbilities.ordering(self) { z_abilities_priority(ignorequickclaw, log) }
      end

      alias_method :z_abilities_random, :pbRandom
      def pbRandom(x)
        if x == ZAbilities::CONFUSION_SIDES && ZAbilities.confusion_read?(caller[0].to_s)
          return ZAbilities.confusion_roll { |odds| z_abilities_random(odds) }
        end
        if x == ZAbilities::SHED_SKIN_SIDES && ZAbilities.shed_skin_read?(caller[0].to_s)
          return ZAbilities.shed_skin_roll { |odds| z_abilities_random(odds) }
        end
        if x == ZAbilities::FANG_SIDES && ZAbilities.fang_read?(caller[0].to_s)
          return ZAbilities.fang_roll(caller[0].to_s) { |odds| z_abilities_random(odds) }
        end
        return z_abilities_random(ZAbilities.critical_odds(x)) unless ZAbilities.against?
        ZAbilities.against_roll(x, caller[0].to_s) { z_abilities_random(ZAbilities.critical_odds(x)) }
      end
    end
  end

  def self.install_move_hooks
    Float.class_eval do
      alias_method :z_abilities_round, :round
      def round(*args)
        value = z_abilities_round(*args)
        value = ZAbilities.stat_round(self, value, caller[0].to_s) if ZAbilities.stat_rounding?(self)
        value = ZItems.speed_round(self, value, caller[0].to_s) if ZItems.speed_rounding?(self)
        if ZAbilities.final_watching?
          frame = caller[0].to_s
          value = ZAbilities.damage_step(self, value, frame)
          value = ZAbilities.power_step(self, value, frame)
          value = ZAbilities.final_step(self, value, frame)
        end
        value
      end
    end
    [Fixnum, Float].each do |numeric|
      numeric.class_eval do
        alias_method :z_abilities_floor, :floor
        def floor
          value = z_abilities_floor
          ZAbilities.bond_watching? ? ZAbilities.bond_floor(value, caller[0].to_s) : value
        end
      end
    end
    PokeBattle_Move.class_eval do
      alias_method :z_abilities_calc_damage, :pbCalcDamage
      def pbCalcDamage(attacker, opponent, options = 0)
        extend(ZAbilities::MoveDamage) unless is_a?(ZAbilities::MoveDamage)
        @z_no_reflect = (options & PokeBattle_Move::NOREFLECT) != 0
        @z_normalized = false
        @z_type = -1
        @z_power = nil
        @z_power_read = ZAbilities.power_read(attacker, opponent, options)
        @z_final_modifier = nil
        @z_final_held = true
        @z_powerless = false
        @z_doublings = 0
        previous = ZAbilities.calc
        ZAbilities.calc = [attacker, opponent, self, ZAbilities.stat_held(attacker, opponent),
                           ZItems.stat_held?(attacker, opponent), ZAbilities.gem_boosted?(attacker)]
        recorded = ZAbilities.final_recording([])
        counted = ZAbilities.bond_counting(attacker)
        begin
          damage = ZAbilities.power_masked(self, attacker, opponent) do
            z_abilities_calc_damage(attacker, opponent, options | PokeBattle_Move::NOREFLECT)
          end
        ensure
          ZOfficial.power_unmasked
          ZAbilities.calc = previous
          ZAbilities.final_recording(recorded)
          ZAbilities.bond_counted(counted)
          @z_final_held = false
        end
        ZAbilities.final_damage(@z_final_modifier, opponent, damage, @z_powerless)
      end

      alias_method :z_abilities_modify_type, :pbModifyType
      def pbModifyType(type, attacker, opponent)
        type = z_abilities_modify_type(type, attacker, opponent)
        @z_normalized = true if @powerboost && attacker && attacker.hasWorkingAbility(:NORMALIZE)
        type
      end

      alias_method :z_abilities_type, :pbType
      def pbType(type, attacker, opponent)
        @z_normalized = false
        type = ZAbilities.voiced_type(self, type, attacker)
        type = ZAbilities.lacking_during(attacker, :LIQUIDVOICE) { z_abilities_type(type, attacker, opponent) }
        @powerboost = false if @z_normalized
        @z_type = type
      end

      alias_method :z_abilities_type_modifier, :pbTypeModifier
      def pbTypeModifier(type, attacker, opponent)
        ZAbilities.absorb_pending(self, type, attacker, opponent)
        z_abilities_type_modifier(type, attacker, opponent)
      end

      alias_method :z_abilities_accuracy_check, :pbAccuracyCheck
      def pbAccuracyCheck(attacker, opponent)
        extend(ZAbilities::MoveAccuracy) unless is_a?(ZAbilities::MoveAccuracy)
        ZAbilities.accuracy_rolled(self, attacker, opponent) do
          ZAbilities.sure_hits_broken(attacker, opponent) { z_abilities_accuracy_check(attacker, opponent) }
        end
      end

      alias_method :z_abilities_critical, :pbIsCritical?
      def pbIsCritical?(attacker, opponent)
        ZAbilities.critical_rolled(opponent) { z_abilities_critical(attacker, opponent) }
      end

      alias_method :z_abilities_type_immunity, :pbTypeImmunityByAbility
      def pbTypeImmunityByAbility(type, attacker, opponent)
        if ZAbilities.absorbing_row(self, type, attacker, opponent)
          return ZAbilities.absorb(self, type, attacker, opponent)
        end
        z_abilities_type_immunity(type, attacker, opponent)
      end

      alias_method :z_abilities_bond_hits, :pbNumHits
      def pbNumHits(attacker)
        ZAbilities.lacking_during(ZAbilities.bond_masked(self, attacker), :PARENTALBOND) do
          z_abilities_bond_hits(attacker)
        end
      end

      alias_method :z_abilities_contact, :isContactMove?
      def isContactMove?
        return false if ZAbilities.long_reach?
        z_abilities_contact
      end
    end
  end

  def self.install_battler_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_abilities_ability, :ability
      def ability
        value = z_abilities_ability
        value = ZAbilities.multitype_read(self, value, caller[0].to_s) if ZAbilities.unlosable?
        return value unless ZAbilities.innards_guard?(self) && ZAbilities.innards_read?(caller[0].to_s)
        0
      end

      alias_method :z_abilities_has_working, :hasWorkingAbility
      def hasWorkingAbility(ability, ignorefainted = false)
        return false if ZAbilities.lacking?(self, ability)
        return false if ability == :CORROSION && ZOfficial.corrosion_read?(caller[0].to_s)
        return false if ability == :TRUANT && ZAbilities.truant_masked?(caller[0].to_s)
        if ability == :PICKUP && ZAbilities.pickup_read?(caller[0].to_s)
          ZAbilities.pickup(self) if z_abilities_has_working(ability, ignorefainted)
          return false
        end
        return false if ability == :SOUNDPROOF && ZAbilities.uproar_read?(caller[0].to_s)
        return false if ability == :EARLYBIRD && ZAbilities.early_bird_read?(caller[0].to_s)
        return false if ability == :INFILTRATOR && ZAbilities.infiltrator_masked?(self, caller[0].to_s)
        return true if ability == :QUICKFEET && ZAbilities.paralysis_read?(caller[0].to_s)
        z_abilities_has_working(ability, ignorefainted)
      end

      alias_method :z_abilities_status_count, :statusCount=
      def statusCount=(value)
        z_abilities_status_count(ZAbilities.slept_count(self, value, caller[0].to_s))
      end

      alias_method :z_abilities_speed, :pbSpeed
      def pbSpeed
        ZAbilities.paralysed_speed(self, ZOfficial.swamped_speed(self) { z_abilities_speed })
      end

      alias_method :z_abilities_item, :item
      def item
        value = z_abilities_item
        return value unless ZAbilities.iron_ball?(value) && ZAbilities.iron_ball_ignored?(self, caller[0].to_s)
        0
      end

      alias_method :z_abilities_has_working_item, :hasWorkingItem
      def hasWorkingItem(item, ignorefainted = false)
        return z_abilities_has_working_item(item, ignorefainted) unless ZAbilities.klutz_item?(@item)
        ZAbilities.lacking_during(self, :KLUTZ) { z_abilities_has_working_item(item, ignorefainted) }
      end

      alias_method :z_abilities_cure_check, :pbAbilityCureCheck
      def pbAbilityCureCheck
        z_abilities_cure_check
        ZAbilities.water_bubble_cure(self)
      end

      alias_method :z_abilities_attack, :attack
      def attack
        ZOfficial.power_unmasked
        z_abilities_attack
      end

      alias_method :z_abilities_spatk, :spatk
      def spatk
        ZOfficial.power_unmasked
        z_abilities_spatk
      end

      alias_method :z_abilities_status, :status
      def status
        value = z_abilities_status
        return 0 if value == PBStatuses::FROZEN && ZAbilities.frostbite_read?(caller[0].to_s)
        return value unless value == 0
        return PBStatuses::SLEEP if ZAbilities.drowsy?(self)
        return PBStatuses::SLEEP if ZAbilities.round_drowsy?(self) && ZAbilities.sleep_read?(caller[0].to_s)
        value
      end

      alias_method :z_abilities_use_move, :pbUseMove
      def pbUseMove(*args)
        previous = ZAbilities.user
        boosted = ZAbilities.prankster
        ZAbilities.prankster = ZAbilities.prankster_boosted?(self, previous, args[0])
        ZAbilities.user = self
        begin
          ZAbilities.calling(self, previous, args[1]) do
            ZAbilities.drowsy_during(nil) { z_abilities_use_move(*args) }
          end
        ensure
          ZAbilities.user = previous
          ZAbilities.prankster = boosted
          ZAbilities.wimp_undragged(@battle)
        end
      end

      alias_method :z_abilities_called_try, :pbTryUseMove
      def pbTryUseMove(choice, thismove, turneffects)
        ZAbilities.move_chosen(self, thismove)
        z_abilities_called_try(choice, thismove, turneffects)
      end

      alias_method :z_abilities_has_type, :pbHasType?
      def pbHasType?(type)
        return true if ZOfficial.stab_forcing?(self) && ZOfficial.stab_read?(caller[0].to_s)
        return false if type == :ICE && ZAbilities.hail_defense_read?(caller[0].to_s)
        return false if ZOfficial.corroding?(type) && ZOfficial.corroded?(caller[0].to_s)
        return ZAbilities.only_type?(self, type) if ZOfficial.camouflage_read?(caller[0].to_s)
        return z_abilities_has_type(type) unless ZAbilities.protean_holder?(self) &&
                                                 ZAbilities.protean_read?(caller[0].to_s)
        return true if ZAbilities.protean_waiting?(self)
        ZAbilities.only_type?(self, type)
      end

      alias_method :z_abilities_change_target, :pbChangeTarget
      def pbChangeTarget(thismove, userandtarget, targets)
        ZAbilities.drawing_held(userandtarget[0], @battle) do
          z_abilities_change_target(thismove, userandtarget, targets)
        end
      end

      alias_method :z_abilities_bounced_change_target, :pbChangeTarget
      def pbChangeTarget(thismove, userandtarget, targets)
        ZAbilities.bounces_held(thismove, self) do
          plan = ZAbilities.spread_bounces(self, thismove, targets)
          next z_abilities_bounced_change_target(thismove, userandtarget, targets) if plan.nil?
          ZAbilities.bounced_target(plan, self, thismove, userandtarget) do
            z_abilities_bounced_change_target(thismove, userandtarget, targets)
          end
        end
      end

      alias_method :z_abilities_change_user, :pbChangeUser
      def pbChangeUser(thismove, user)
        ZAbilities.pressure(thismove, user)
        ZAbilities.side_bounced(thismove, z_abilities_change_user(thismove, user))
      end

      alias_method :z_abilities_success_check, :pbSuccessCheck
      def pbSuccessCheck(thismove, user, target, turneffects, accuracy = true)
        if ZAbilities.future_guarded?(thismove, user, target)
          @battle.pbDisplay(_INTL("¡{1} evitó el daño usando Superguarda!", target.pbThis))
          PBDebug.log("[Habilidad disparada] Superguarda de #{target.pbThis}")
          return false
        end
        holder = ZAbilities.dazzling_holder(thismove, user, target, self)
        if holder
          @battle.pbDisplay("¡#{ZAbilities.ability_name(holder)} impidió el ataque!")
          PBDebug.log("[Movimiento falló] #{ZAbilities.ability_name(holder)} de #{holder.pbThis} bloqueó el ataque")
          return false
        end
        drowsy = thismove.function == 0xDE ? target : nil
        checked = ZAbilities.priority_held(user, target) do
          ZAbilities.called_during(thismove, user, self) do
            ZAbilities.wimp_quietly do
              ZAbilities.drowsy_during(drowsy) do
                ZAbilities.absorbing(thismove, user, target, accuracy) do
                  z_abilities_success_check(thismove, user, target, turneffects, accuracy)
                end
              end
            end
          end
        end
        return checked unless checked && ZAbilities.prankster_immune?(user, target)
        @battle.pbDisplay(_INTL("No afecta a\r\n{1}...", target.pbThis(true)))
        PBDebug.log("[Movimiento falló] #{target.pbThis} es inmune a movimientos de Bromista por ser de tipo Siniestro")
        false
      end

      alias_method :z_abilities_dealing_damage, :pbEffectsOnDealingDamage
      def pbEffectsOnDealingDamage(move, user, target, damage)
        result = ZAbilities.dealing_damage(move, user, target, damage) do
          z_abilities_dealing_damage(move, user, target, damage)
        end
        ZAbilities.tangling_hair(move, user, target, damage)
        ZAbilities.wimp_out_user(user)
        result
      end
    end
  end

  def self.install_status_hooks
    [[STATUS_CHECKS, true], [SILENT_STATUS_CHECKS, false]].each do |names, speaks|
      names.each { |name| guard_status_check(name, speaks) }
    end
    INFILTRATED_CHECKS.each { |name| veil_status_check(name) }
    SYNCHRONIZE_CHECKS.each { |name, terrain, bubble| synchronize_check(name, terrain, bubble) }
  end

  def self.veil_status_check(name)
    original = "z_abilities_veiled_#{name}"
    veiled = VEILED_STATUS_CHECKS.include?(name)
    PokeBattle_Battler.class_eval do
      alias_method original, name
      define_method(name) do |*args|
        frame = caller[0].to_s
        ZAbilities.infiltrated_during(self, args[0]) do
          next send(original, *args) unless veiled
          ZAbilities.veiled_during(self, args[0], frame) { send(original, *args) }
        end
      end
    end
  end

  def self.synchronize_check(name, terrain, bubble)
    original = "z_abilities_synchronized_#{name}"
    PokeBattle_Battler.class_eval do
      alias_method original, name
      define_method(name) do |opponent|
        send(original, opponent) && !ZAbilities.synchronize_blocked?(self, opponent, terrain, bubble)
      end
    end
  end

  def self.guard_status_check(name, speaks)
    original = "z_abilities_#{name}"
    PokeBattle_Battler.class_eval do
      alias_method original, name
      define_method(name) do |*args|
        if ZAbilities.status_immune?(self)
          @battle.pbDisplay("No afecta a #{pbThis(true)}...") if speaks && args[1]
          return false
        end
        next send(original, *args) unless name == :pbCanPoison?
        ZOfficial.corroding_during(args[0]) { send(original, *args) }
      end
    end
  end

  def self.install_asleep_hooks
    PokeBattle_Battle.class_eval do
      alias_method :z_abilities_round_asleep, :pbEndOfRoundPhase
      def pbEndOfRoundPhase
        ZAbilities.during_round { z_abilities_round_asleep }
      end
    end
    PokeBattle_Move_10F.class_eval do
      alias_method :z_abilities_effect, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ZAbilities.drowsy_during(opponent) do
          z_abilities_effect(attacker, opponent, hitnum, alltargets, showanimation)
        end
      end
    end
    PokeBattle_Move_011.class_eval do
      alias_method :z_abilities_move_failed, :pbMoveFailed
      def pbMoveFailed(attacker, opponent)
        ZAbilities.drowsy_during(attacker) { z_abilities_move_failed(attacker, opponent) }
      end
    end
    PokeBattle_Move_0B4.class_eval do
      alias_method :z_abilities_effect, :pbEffect
      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        ZAbilities.drowsy_during(attacker) do
          z_abilities_effect(attacker, opponent, hitnum, alltargets, showanimation)
        end
      end
    end
    [PokeBattle_Move_07D, PokeBattle_Move_07F].each do |move_class|
      move_class.class_eval do
        alias_method :z_abilities_base_damage, :pbBaseDamage
        def pbBaseDamage(basedmg, attacker, opponent)
          ZAbilities.drowsy_during(opponent) { z_abilities_base_damage(basedmg, attacker, opponent) }
        end
      end
    end
  end

  def self.install_contrary_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_abilities_can_increase, :pbCanIncreaseStatStage?
      def pbCanIncreaseStatStage?(stat, attacker = nil, showMessages = false, move = nil, moldbreaker = false,
                                  ignoreContrary = false)
        if ZAbilities.contrary?(self, attacker, moldbreaker, ignoreContrary)
          if ZAbilities.belly_drum_read?(caller[0].to_s)
            return z_abilities_can_increase(stat, attacker, showMessages, move, moldbreaker, true)
          end
          return pbCanReduceStatStage?(stat, attacker, showMessages, move, moldbreaker, true)
        end
        z_abilities_can_increase(stat, attacker, showMessages, move, moldbreaker, ignoreContrary)
      end

      def downanim
        false
      end
      private :downanim
    end
  end

  def self.install_harvest_hooks
    PokeBattle_Pokemon.class_eval do
      alias_method :z_abilities_item_initial, :itemInitial=
      def itemInitial=(value)
        return if ZAbilities.harvest_read?(caller[0].to_s)
        z_abilities_item_initial(value)
      end
    end
  end

  def self.install_stat_drop_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_abilities_can_reduce, :pbCanReduceStatStage?
      def pbCanReduceStatStage?(stat, attacker = nil, showMessages = false, move = nil, moldbreaker = false,
                                ignoreContrary = false)
        ZAbilities.infiltrated_during(self, attacker) do
          z_abilities_can_reduce_guarded(stat, attacker, showMessages, move, moldbreaker, ignoreContrary)
        end
      end

      def z_abilities_can_reduce_guarded(stat, attacker, showMessages, move, moldbreaker, ignoreContrary)
        if ZAbilities.metal_body?(self, attacker)
          unless z_abilities_can_reduce(stat, attacker, false, move, moldbreaker, ignoreContrary)
            return z_abilities_can_reduce(stat, attacker, showMessages, move, moldbreaker, ignoreContrary)
          end
          if showMessages
            @battle.pbDisplay("¡#{ZAbilities.ability_name(self)} de #{pbThis} evita la pérdida de características!")
          end
          return false
        end
        z_abilities_can_reduce(stat, attacker, showMessages, move, moldbreaker, ignoreContrary)
      end
    end
    INTIMIDATES.each do |name|
      original = "z_abilities_#{name}"
      PokeBattle_Battler.class_eval do
        alias_method original, name
        define_method(name) do |opponent|
          if ZAbilities.metal_body?(self, opponent) && @effects[PBEffects::Substitute] == 0 &&
             !opponent.hasWorkingAbility(:CONTRARY) && pbOwnSide.effects[PBEffects::Mist] == 0
            @battle.pbDisplay("¡#{ZAbilities.ability_name(self)} de #{pbThis} hizo ineficaz " \
                              "#{ZAbilities.ability_name(opponent)} de #{opponent.pbThis(true)}!")
            return false
          end
          send(original, opponent)
        end
      end
    end
    DOUBLE_DROP_MOVES.each do |class_name|
      Object.const_get(class_name).class_eval do
        alias_method :z_abilities_effect, :pbEffect
        def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
          if ZAbilities.metal_body?(opponent, attacker) &&
             (opponent.effects[PBEffects::Substitute] == 0 || ignoresSubstitute?(attacker)) &&
             opponent.pbOwnSide.effects[PBEffects::Mist] == 0
            @battle.pbDisplay("¡#{ZAbilities.ability_name(opponent)} de #{opponent.pbThis} " \
                              "evita la pérdida de características!")
            return -1
          end
          z_abilities_effect(attacker, opponent, hitnum, alltargets, showanimation)
        end
      end
    end
  end
end
