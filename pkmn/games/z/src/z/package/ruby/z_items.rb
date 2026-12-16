module ZItems
  AI_FIXED = [0x6A, 0x6B, 0x6C, 0x6D, 0x6E, 0x6F, 0x70, 0x71, 0x72, 0x73, 0xE1]
  BATTLER_MASKED = [[:FLOATSTONE, "self.hasWorkingItem(:FLOATSTONE)", 1, "speedmult=speedmult*1.25"]]
  MOVE_MASKED = [[:BRIGHTPOWDER, "opponent.hasWorkingItem(:BRIGHTPOWDER)", 1, "evasion*=1.1"],
                 [:LAXINCENSE, "opponent.hasWorkingItem(:LAXINCENSE)", 1, "evasion*=1.1"],
                 [:LAGGINGTAIL, "attacker.hasWorkingItem(:LAGGINGTAIL)", 4, "atkmult=(atkmult*2.0).round"],
                 [:LIGHTBALL, "attacker.hasWorkingItem(:LIGHTBALL)", 2, "atkmult=(atkmult*1.75).round"],
                 [:LIGHTBALL, "attacker.hasWorkingItem(:LIGHTBALL)", 2, "atkmult=(atkmult*1.5).round"],
                 [:SOULDEW, "attacker.hasWorkingItem(:SOULDEW)", 4, "atkmult=(atkmult*1.5).round"],
                 [:IRONBALL, "opponent.hasWorkingItem(:IRONBALL)", 1, "defmult=(defmult*1.25).round"],
                 [:DEEPSEASCALE, "opponent.hasWorkingItem(:DEEPSEASCALE)", 2, "defmult=(defmult*2.0).round"],
                 [:METALPOWDER, "opponent.hasWorkingItem(:METALPOWDER)", 3, "defmult=(defmult*1.5).round"],
                 [:SOULDEW, "opponent.hasWorkingItem(:SOULDEW)", 4, "defmult=(defmult*1.5).round"],
                 [:FOCUSBAND, "opponent.hasWorkingItem(:FOCUSBAND)", 1, "opponent.damagestate.focusband=true"]]
  SHELL_BELL = [["user.hasWorkingItem(:SHELLBELL)", 2, "turneffects[PBEffects::TotalDamage]/5"]]
  SPEED_ROUND = [["speed=(speed*speedmult*1.0/0x1000).round", 1, "return [speed,1].max"]]
  SHELL_BELL_SHARE = 8
  FOCUS_BAND_SIDES = 10
  STAT_BOOST = 2
  SOUL_DEW_BOOST = 4915
  SOUL_DEW_TYPES = [:PSYCHIC, :DRAGON]
  SOUL_DEW_SPECIES = [:LATIAS, :LATIOS]
  THICK_CLUB_SPECIES = [:CUBONE, :MAROWAK]
  GEM_BOOST = 5325
  EVASIVE = [:BRIGHTPOWDER, :LAXINCENSE]
  EVASIVE_ACCURACY = 3686
  FLAVORED_BERRIES = [:FIGYBERRY, :WIKIBERRY, :MAGOBERRY, :AGUAVBERRY, :IAPAPABERRY]
  HEALING = [[:ORANBERRY, :SITRUSBERRY, :ENIGMABERRY, :BERRYJUICE], FLAVORED_BERRIES].flatten
  ROUND_HEALING = [:LEFTOVERS, :BLACKSLUDGE]
  HIT_BERRIES = [:ENIGMABERRY, :JABOCABERRY, :ROWAPBERRY]
  WEAKENING = [:CHOPLEBERRY, :COBABERRY, :KEBIABERRY, :SHUCABERRY, :CHARTIBERRY, :TANGABERRY, :KASIBBERRY,
               :BABIRIBERRY, :OCCABERRY, :PASSHOBERRY, :RINDOBERRY, :WACANBERRY, :PAYAPABERRY, :YACHEBERRY,
               :HABANBERRY, :COLBURBERRY, :CHILANBERRY]
  FLAVORED_SHARE = 2
  FLAVORED_HP = 4
  FLAVORED_GLUTTONY_HP = 2
  HEALS = { :SUPERPOTION => 60, :HYPERPOTION => 120, :SWEETHEART => 20, :FRESHWATER => 30, :SODAPOP => 50,
            :LEMONADE => 70, :ENERGYPOWDER => 60, :ENERGYROOT => 120 }
  STATUS_HEALS = [:RAGECANDYBAR, :CREPE]
  STAGED = [[:XATTACK2, :XATTACK], [:XDEFEND2, :XDEFEND], [:XSPECIAL2, :XSPECIAL], [:XSPDEF2, :XSPDEF],
            [:XSPEED2, :XSPEED], [:XACCURACY2, :XACCURACY], [:DIREHIT2, :DIREHIT]]
  TRAINER_HEALS = [:SUPERPOTION, :HYPERPOTION]
  TRAINER_STAGED = [:XATTACK, :XDEFEND, :XSPECIAL, :XSPDEF, :XSPEED, :XACCURACY]
  X_STAGES = 2
  MIST_TURNS = 5
  USED_TEXT = "{1} ha usado {2}."
  NO_EFFECT_TEXT = "¡Pero no tuvo ningún efecto!"
  SHELL_BELL_TEXT = "¡{1} ha recuperado unos pocos PS con {2}!"
  BALLOON_TEXT = "¡Ha explotado el Globo Helio de {1}!"
  FLUTES = { :REDFLUTE => [:Attract, -1, "¡{1} ya no está enamorado!"],
             :YELLOWFLUTE => [:Confusion, 0, "{1} ya no está confuso."] }
  OWN_MIST_TEXT = "¡Tu equipo ha sido cubierto por una Neblina!"
  FOE_MIST_TEXT = "¡El equipo enemigo ha sido cubierto por una Neblina!"
  TEXTS = {
    :FLOATSTONE => "Piedra muy ligera que reduce el peso del Pokémon que la lleve.",
    :SHELLBELL => "Debe llevarla un Pokémon. Cada vez que este inflige daño, recupera algunos PS.",
    :LAGGINGTAIL => "Es muy pesada y hace que el Pokémon que la lleva se mueva más lento de lo normal.",
    :IRONBALL => "Reduce la Velocidad. Los Pokémon que levitan y los de tipo Volador se tornan sensibles a " \
                 "movimientos de tipo Tierra.",
    :LIGHTBALL => "Asombrosa esfera que debe llevar Pikachu y que aumenta su Ataque y su Ataque Especial.",
    :THICKCLUB => "Un extraño tipo de hueso que potencia los ataques físicos de Cubone y Marowak cuando lo llevan.",
    :SOULDEW => "Un orbe fantástico que debe llevar Latios o Latias. Potencia los movimientos de tipo Psíquico y " \
                "Dragón.",
    :DEEPSEASCALE => "Tiene un débil brillo rosado y debe llevarla Clamperl. Sube la Defensa Especial.",
    :SUPERPOTION => "Medicina en espray que cura heridas y restaura 60 PS de un Pokémon.",
    :HYPERPOTION => "Medicina en espray que cura heridas y restaura 120 PS de un Pokémon.",
    :RAGECANDYBAR => "Caramelo típico de Pueblo Caoba. Cura todos los problemas de estado de un Pokémon.",
    :SWEETHEART => "Chocolatina de sabor dulce. Restaura 20 PS de un Pokémon.",
    :FRESHWATER => "Agua de alto contenido mineral que restaura 30 PS de un Pokémon.",
    :SODAPOP => "Chispeante bebida gaseosa que restaura 50 PS de un Pokémon.",
    :LEMONADE => "Bebida muy dulce que restaura 70 PS de un Pokémon.",
    :ENERGYPOWDER => "Polvo medicinal muy amargo que restaura 60 PS de un Pokémon.",
    :ENERGYROOT => "Raíz muy amarga que restaura 120 PS de un Pokémon.",
    :XATTACK => "Aumenta mucho el Ataque en combate. Al cambiar de Pokémon, el efecto desaparece.",
    :XDEFEND => "Aumenta mucho la Defensa en combate. Al cambiar de Pokémon, el efecto desaparece.",
    :XSPECIAL => "Aumenta mucho el Ataque Especial en combate. Al cambiar de Pokémon, el efecto desaparece.",
    :XSPDEF => "Aumenta mucho la Defensa Especial en combate. Al cambiar de Pokémon, el efecto desaparece.",
    :XSPEED => "Aumenta mucho la Velocidad en combate. Al cambiar de Pokémon, el efecto desaparece.",
    :XACCURACY => "Aumenta mucho la Precisión en combate. Al cambiar de Pokémon, el efecto desaparece."
  }
  @guarded = {}
  @masked = {}
  @texts = {}

  def self.install
    mask(ZAbilities::BATTLER_SCRIPT, BATTLER_MASKED)
    mask(ZAbilities::MOVE_SCRIPT, MOVE_MASKED)
    @shell_bell_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, SHELL_BELL)
    @speed_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, SPEED_ROUND)
    [@masked.keys, [:SHELLBELL, :ASSAULTVEST], ROUND_HEALING, HEALING, HIT_BERRIES, WEAKENING].each do |names|
      names.each { |name| @guarded[name] = true }
    end
    TEXTS.each { |name, text| @texts[ZOfficial.constant(PBItems, name)] = text }
    install_used_items
    install_battler_hooks
    install_move_hooks
    install_battle_hooks
    ZPackage.log("official items given their Gen 7 effect: #{@guarded.size} held, " \
                 "#{HEALS.size + STATUS_HEALS.size + STAGED.size + FLUTES.size + 1} used, #{@texts.size} texts")
  end

  def self.mask(script, tests)
    reads = ZAbilities.script_reads(script, tests.map { |_, read, offset, marker| [read, offset, marker] })
    tests.each_with_index { |test, index| (@masked[test[0]] ||= []).push(reads[index]) }
  end

  def self.text(id)
    @texts[id]
  end

  def self.guarded?(item)
    @guarded.has_key?(item)
  end

  def self.working?(battler, item, frame)
    reads = @masked[item]
    return false if reads && ZAbilities.read?(reads, frame)
    return false if @rough && [:LAGGINGTAIL, :LIGHTBALL, :SOULDEW, :DEEPSEASCALE].include?(item)
    return false if item == :ASSAULTVEST && @choosing_me_first
    if item == :SHELLBELL && ZAbilities.read?(@shell_bell_reads, frame)
      shell_bell(battler)
      return false
    end
    return false if ROUND_HEALING.include?(item) && @eating.equal?(battler) && !@round_end
    return false if HEALING.include?(item) && heal_refused?(battler, item)
    return false if HIT_BERRIES.include?(item) && unnerved?(battler)
    !(WEAKENING.include?(item) && weakening_refused?(battler))
  end

  def self.unnerved?(battler)
    battler.pbOpposing1.hasWorkingAbility(:UNNERVE) || battler.pbOpposing2.hasWorkingAbility(:UNNERVE)
  end

  def self.heal_refused?(battler, item)
    return true if battler.effects[PBEffects::HealBlock] > 0
    return false unless @eating.equal?(battler)
    return true if ZAbilities.berserk_row(battler) && battler.hasWorkingAbility(:BERSERK)
    return false unless FLAVORED_BERRIES.include?(item)
    share = battler.hasWorkingAbility(:GLUTTONY) ? FLAVORED_GLUTTONY_HP : FLAVORED_HP
    battler.hp * share > battler.totalhp
  end

  def self.weakening_refused?(battler)
    calc = ZAbilities.calc
    return false unless calc && calc[1].equal?(battler)
    unnerved?(battler) || (battler.effects[PBEffects::Substitute] > 0 && !calc[2].ignoresSubstitute?(calc[0]))
  end

  def self.eating(battler, round_end)
    previous = [@eating, @round_end]
    @eating, @round_end = battler, round_end
    begin
      yield
    ensure
      @eating, @round_end = previous
    end
  end

  def self.flavored_berry(battler, flavor, healed, confused)
    return false unless battler.pbRecoverHP(battler.totalhp / FLAVORED_SHARE, true) > 0
    battler.battle.pbDisplay(healed)
    if battler.nature % 5 == flavor && battler.nature / 5 != flavor
      battler.battle.pbDisplay(confused)
      battler.pbConfuseSelf
    end
    true
  end

  def self.after_hit(turneffects)
    previous = @dealt
    @dealt = turneffects
    begin
      yield
    ensure
      @dealt = previous
    end
  end

  def self.shell_bell(user)
    return if user.effects[PBEffects::HealBlock] > 0
    share = [@dealt[PBEffects::TotalDamage] / SHELL_BELL_SHARE, 1].max
    due = share - (@dealt.instance_variable_get(:@z_shell_bell) || 0)
    return unless due > 0
    @dealt.instance_variable_set(:@z_shell_bell, share)
    return unless user.pbRecoverHP(due, true) > 0
    user.battle.pbDisplay(_INTL(SHELL_BELL_TEXT, user.pbThis, PBItems.getName(user.item)))
  end

  def self.balloon_popped(target)
    return unless target.damagestate.substitute && target.damagestate.hplost > 0 && target.hasWorkingItem(:AIRBALLOON)
    target.battle.pbDisplay(_INTL(BALLOON_TEXT, target.pbThis))
    target.pbConsumeItem(true, false)
  end

  def self.species?(battler, names)
    !battler.pokemon.nil? && names.any? { |name| isConst?(battler.pokemon.species, PBSpecies, name) }
  end

  def self.stat_held?(attacker, opponent)
    attacker.hasWorkingItem(:LIGHTBALL) || attacker.hasWorkingItem(:THICKCLUB) ||
      opponent.hasWorkingItem(:DEEPSEASCALE) || opponent.hasWorkingItem(:METALPOWDER)
  end

  def self.attack_boost(attacker, physical)
    return STAT_BOOST if attacker.hasWorkingItem(:LIGHTBALL) && species?(attacker, [:PIKACHU])
    return STAT_BOOST if physical && attacker.hasWorkingItem(:THICKCLUB) && species?(attacker, THICK_CLUB_SPECIES)
    1
  end

  def self.attack_factor(attacker, opponent, move)
    return 1 if attacker.equal?(opponent)
    attack_boost(attacker, move.pbIsPhysical?(move.z_type))
  end

  def self.defense_factor(attacker, opponent, move)
    return 1 if attacker.equal?(opponent)
    unless ZAbilities.defense_read?(move)
      return opponent.hasWorkingItem(:DEEPSEASCALE) && species?(opponent, [:CLAMPERL]) ? STAT_BOOST : 1
    end
    return 1 unless opponent.hasWorkingItem(:METALPOWDER) && species?(opponent, [:DITTO])
    opponent.effects[PBEffects::Transform] ? 1 : STAT_BOOST
  end

  def self.soul_dew?(attacker, type)
    attacker.hasWorkingItem(:SOULDEW) && species?(attacker, SOUL_DEW_SPECIES) &&
      SOUL_DEW_TYPES.any? { |name| isConst?(type, PBTypes, name) }
  end

  def self.power_modifiers(attacker, type)
    modifiers = []
    modifiers.push(SOUL_DEW_BOOST) if soul_dew?(attacker, type)
    modifiers.push(GEM_BOOST) if ZAbilities.calc && ZAbilities.calc[5]
    modifiers
  end

  def self.evasive?(opponent)
    EVASIVE.any? { |item| opponent.hasWorkingItem(item) }
  end

  def self.neutral_ground?(type, opponent)
    type >= 0 && isConst?(type, PBTypes, :GROUND) && opponent.is_a?(PokeBattle_Battler) &&
      opponent.hasWorkingItem(:IRONBALL) && ZOfficial.flying_type?(opponent) &&
      !opponent.effects[PBEffects::Ingrain] && !opponent.effects[PBEffects::SmackDown] &&
      opponent.battle.field.effects[PBEffects::Gravity] <= 0
  end

  def self.focus_band?(move, damage, attacker, opponent)
    return false if attacker.equal?(opponent) || damage < opponent.hp || opponent.effects[PBEffects::Endure]
    return false if opponent.effects[PBEffects::Substitute] > 0 && !move.ignoresSubstitute?(attacker)
    return false unless opponent.hasWorkingItem(:FOCUSBAND)
    if opponent.hp == opponent.totalhp && opponent.hasWorkingAbility(:STURDY) && !attacker.hasMoldBreaker
      return false
    end
    opponent.battle.pbRandom(FOCUS_BAND_SIDES) == 0
  end

  def self.banded(opponent)
    opponent.effects[PBEffects::Endure] = true
    begin
      yield
    ensure
      opponent.effects[PBEffects::Endure] = false
      opponent.damagestate.focusband = opponent.damagestate.endured
      opponent.damagestate.endured = false
    end
  end

  def self.speed_reading
    previous = @speeding
    @speeding = true
    begin
      yield
    ensure
      @speeding = previous
    end
  end

  def self.speed_rounding?(product)
    @speeding && product % 1 == 0.5
  end

  def self.speed_round(product, value, frame)
    ZAbilities.read?(@speed_reads, frame) ? (product - 0.5).ceil : value
  end

  def self.rough_damage(move, attacker, opponent)
    previous = @rough
    @rough = true
    begin
      damage = yield
    ensure
      @rough = previous
    end
    return damage if AI_FIXED.include?(move.function)
    type = move.pbType(move.type, attacker, opponent)
    damage *= attack_boost(attacker, move.pbIsPhysical?(type))
    damage /= STAT_BOOST if move.pbIsSpecial?(type) && opponent.hasWorkingItem(:DEEPSEASCALE) &&
                            species?(opponent, [:CLAMPERL])
    damage = damage * SOUL_DEW_BOOST / ZAbilities::MODIFIER_BASE if soul_dew?(attacker, type)
    damage
  end

  def self.choosing(move)
    previous = @choosing_me_first
    @choosing_me_first = move.function == ZOfficial::ME_FIRST
    begin
      yield
    ensure
      @choosing_me_first = previous
    end
  end

  def self.trainer_using(item)
    previous = @trainer_item
    @trainer_item = [TRAINER_HEALS, TRAINER_STAGED].flatten.find { |name| isConst?(item, PBItems, name) }
    begin
      yield
    ensure
      @trainer_item = previous
    end
  end

  def self.trainer_heal(amount)
    TRAINER_HEALS.include?(@trainer_item) ? HEALS[@trainer_item] : amount
  end

  def self.trainer_stages(stages)
    TRAINER_STAGED.include?(@trainer_item) ? X_STAGES : stages
  end

  def self.healing(amount)
    previous = @heal
    @heal = amount
    begin
      yield
    ensure
      @heal = previous
    end
  end

  def self.healed(amount)
    @heal || amount
  end

  def self.flute(item, battler, scene, effect, cured, text)
    scene.pbDisplay(_INTL(USED_TEXT, battler.battle.pbPlayer.name, PBItems.getName(item)))
    held = effect == :Attract ? battler.effects[PBEffects::Attract] >= 0 : battler.effects[PBEffects::Confusion] > 0
    battler.effects[PBEffects.const_get(effect)] = cured if held
    scene.pbDisplay(held ? _INTL(text, battler.pbThis) : _INTL(NO_EFFECT_TEXT))
    held
  end

  def self.guard_spec(item, battler, scene)
    scene.pbDisplay(_INTL(USED_TEXT, battler.battle.pbPlayer.name, PBItems.getName(item)))
    side = battler.pbOwnSide
    if side.effects[PBEffects::Mist] > 0
      scene.pbDisplay(_INTL(NO_EFFECT_TEXT))
      return false
    end
    side.effects[PBEffects::Mist] = MIST_TURNS
    scene.pbDisplay(_INTL(battler.battle.pbIsOpposing?(battler.index) ? FOE_MIST_TEXT : OWN_MIST_TEXT))
    true
  end

  def self.install_used_items
    HEALS.each do |name, amount|
      field = handler(ItemHandlers::UseOnPokemon, name)
      ItemHandlers::UseOnPokemon.add(name, proc { |item, pokemon, scene|
        ZItems.healing(amount) { field.call(item, pokemon, scene) }
      })
      fight = handler(ItemHandlers::BattleUseOnPokemon, name)
      ItemHandlers::BattleUseOnPokemon.add(name, proc { |item, pokemon, battler, scene|
        ZItems.healing(amount) { fight.call(item, pokemon, battler, scene) }
      })
    end
    STATUS_HEALS.each do |name|
      [ItemHandlers::UseOnPokemon, ItemHandlers::BattleUseOnPokemon].each do |handlers|
        handlers.add(name, handler(handlers, :FULLHEAL))
      end
    end
    STAGED.each { |source, name| ItemHandlers::BattleUseOnBattler.add(name, handler(ItemHandlers::BattleUseOnBattler, source)) }
    FLUTES.each do |name, (effect, cured, text)|
      ItemHandlers::BattleUseOnBattler.add(name, proc { |item, battler, scene|
        ZItems.flute(item, battler, scene, effect, cured, text)
      })
    end
    ItemHandlers::BattleUseOnBattler.add(:GUARDSPEC, proc { |item, battler, scene| ZItems.guard_spec(item, battler, scene) })
    Object.class_eval do
      alias_method :z_items_restore_hp, :pbItemRestoreHP
      def pbItemRestoreHP(pokemon, restorehp)
        z_items_restore_hp(pokemon, ZItems.healed(restorehp))
      end
      private :pbItemRestoreHP, :z_items_restore_hp
    end
  end

  def self.handler(handlers, name)
    handlers[name] || raise(ArgumentError, "no #{name} handler")
  end

  def self.install_battler_hooks
    PokeBattle_Battler.class_eval do
      alias_method :z_items_has_working_item, :hasWorkingItem
      def hasWorkingItem(item, ignorefainted = false)
        return false unless z_items_has_working_item(item, ignorefainted)
        !ZItems.guarded?(item) || ZItems.working?(self, item, caller[0].to_s)
      end

      alias_method :z_items_speed, :pbSpeed
      def pbSpeed
        ZItems.speed_reading { z_items_speed }
      end

      alias_method :z_items_berry_cure_check, :pbBerryCureCheck
      def pbBerryCureCheck(hpcure = false)
        ZItems.eating(self, hpcure) { z_items_berry_cure_check(true) }
      end

      def pbConfusionBerry(flavor, message1, message2)
        ZItems.flavored_berry(self, flavor, message1, message2)
      end

      alias_method :z_items_after_hit, :pbEffectsAfterHit
      def pbEffectsAfterHit(user, target, thismove, turneffects)
        ZItems.after_hit(turneffects) { z_items_after_hit(user, target, thismove, turneffects) }
      end

      alias_method :z_items_dealing_damage, :pbEffectsOnDealingDamage
      def pbEffectsOnDealingDamage(move, user, target, damage)
        result = z_items_dealing_damage(move, user, target, damage)
        ZItems.balloon_popped(target)
        result
      end

      alias_method :z_items_increase_stat, :pbIncreaseStat
      def pbIncreaseStat(stat, increment, *rest)
        z_items_increase_stat(stat, ZItems.trainer_stages(increment), *rest)
      end
    end
  end

  def self.install_move_hooks
    PokeBattle_Move.class_eval do
      alias_method :z_items_type_modifier, :pbTypeModifier
      def pbTypeModifier(type, attacker, opponent)
        modifier = z_items_type_modifier(type, attacker, opponent)
        ZItems.neutral_ground?(type, opponent) ? ZOfficial::NEUTRAL_TYPE_MOD : modifier
      end

      alias_method :z_items_reduce_hp_damage, :pbReduceHPDamage
      def pbReduceHPDamage(damage, attacker, opponent)
        return z_items_reduce_hp_damage(damage, attacker, opponent) unless ZItems.focus_band?(self, damage, attacker, opponent)
        ZItems.banded(opponent) { z_items_reduce_hp_damage(damage, attacker, opponent) }
      end
    end
  end

  def self.install_battle_hooks
    PokeBattle_Battle.class_eval do
      alias_method :z_items_type_modifier, :pbTypeModifier
      def pbTypeModifier(type, attacker, opponent)
        modifier = z_items_type_modifier(type, attacker, opponent)
        ZItems.neutral_ground?(type, opponent) ? ZOfficial::NEUTRAL_TYPE_MOD : modifier
      end

      alias_method :z_items_rough_damage, :pbRoughDamage
      def pbRoughDamage(move, attacker, opponent, skill, basedamage)
        ZItems.rough_damage(move, attacker, opponent) { z_items_rough_damage(move, attacker, opponent, skill, basedamage) }
      end

      alias_method :z_items_choosable, :pbCanChooseMove?
      def pbCanChooseMove?(idxPokemon, idxMove, showMessages, sleeptalk = false)
        ZItems.choosing(@battlers[idxPokemon].moves[idxMove]) do
          z_items_choosable(idxPokemon, idxMove, showMessages, sleeptalk)
        end
      end

      alias_method :z_items_enemy_use_item, :pbEnemyUseItem
      def pbEnemyUseItem(item, battler)
        ZItems.trainer_using(item) { z_items_enemy_use_item(item, battler) }
      end

      alias_method :z_items_end_of_round, :pbEndOfRoundPhase
      def pbEndOfRoundPhase
        result = z_items_end_of_round
        @battlers.each { |battler| battler.pbBerryCureCheck } if @decision == 0
        result
      end
    end
  end
end
