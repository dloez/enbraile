module ZTrainerAI
  SMART = "trainerSmart"
  CUTS = { :trainer => "trainerCut", :boss => "bossCut", :finale => "finaleCut" }
  SKILL = 100
  BASE_SCORE = 100
  POOR_SCORE = 60
  RESERVE_SCORE = 100.0
  RECHARGE = 0xC2
  HITS_PARTNER = 0x20
  UNKNOWN_POWER = 60
  DAMAGE_CAP = 120
  KNOCKOUT = 100
  KNOCKOUT_BONUS = 40
  THREAT_POWER = 70
  HARD_HIT_POWER = 90
  RAISED_STAGES = 4
  NEUTRAL = 8.0
  SPIKES_SHARE = [nil, 8, 6, 4]
  ROLL = 1_000_000

  def self.install
    install_hooks
    ZPackage.log("trainer choices ready")
  end

  def self.on?(battle)
    battle.z_trainer_ai = ZTrainers.reached? && ZTrainers.setting(SMART) ? :on : :off if battle.z_trainer_ai.nil?
    battle.z_trainer_ai == :on
  end

  def self.chooses?(battle, index)
    battle.opponent && !battle.pbOwnedByPlayer?(index) && on?(battle)
  end

  def self.deciding(battle, index, what)
    return nil unless chooses?(battle, index)
    yield
  rescue StandardError => error
    ZPackage.log_exception("trainer #{what}", error)
    nil
  end

  def self.cut(battle, index)
    owner = battle.pbGetOwner(index)
    ZTrainers.setting(CUTS[ZTrainers.tier(ZTrainers.type_name(owner.trainertype))]) / 100.0
  end

  def self.foes(battle, index)
    battler = battle.battlers[index]
    [battler.pbOpposing1, battler.pbOpposing2].select { |foe| foe && !foe.isFainted? }
  end

  def self.effectiveness(type, target)
    third = target.is_a?(PokeBattle_Battler) ? target.effects[PBEffects::Type3] : nil
    PBTypes.getCombinedEffectiveness(type, target.type1, target.type2, third) / NEUTRAL
  end

  def self.damage_score(battle, move, user, foe)
    power = move.basedamage == 1 ? UNKNOWN_POWER : move.basedamage
    power = battle.pbBetterBaseDamage(move, user, foe, SKILL, power)
    damage = battle.pbRoughDamage(move, user, foe, SKILL, power) * battle.pbRoughAccuracy(move, user, foe, SKILL) / 100.0
    share = damage * 100.0 / foe.hp
    share = share * 2 / 3 if two_turns?(move, user)
    share = [share.round, DAMAGE_CAP].min
    share > KNOCKOUT ? share + KNOCKOUT_BONUS : share
  end

  def self.two_turns?(move, user)
    move.pbTwoTurnAttack(user) || move.function == RECHARGE
  end

  def self.score(battle, move, user, foe)
    given = battle.pbGetMoveScore(move, user, foe, SKILL)
    return given if given <= 0 || move.basedamage <= 0
    damage = damage_score(battle, move, user, foe)
    given += damage if two_turns?(move, user)
    extra = given - BASE_SCORE - damage
    return given unless extra > 0 && move.addlEffect > 0 && move.addlEffect < 100
    BASE_SCORE + damage + extra * move.addlEffect / 100.0
  end

  def self.partner_share(battle, move, user)
    return 1.0 unless battle.doublebattle && (move.target & HITS_PARTNER) != 0
    partner = user.pbPartner
    return 5 / 3.0 if partner.nil? || partner.isFainted?
    hurt = battle.pbGetMoveScore(move, user, partner, SKILL)
    return 1 / 3.0 if hurt >= 140
    return 2 / 3.0 if hurt >= 100
    hurt >= 40 ? 4 / 3.0 : 5 / 3.0
  end

  def self.options(battle, index)
    user = battle.battlers[index]
    found = []
    user.moves.each_with_index do |move, slot|
      next unless battle.pbCanChooseMove?(index, slot, false)
      share = partner_share(battle, move, user)
      foes(battle, index).each { |foe| found.push([slot, foe.index, score(battle, move, user, foe) * share]) }
    end
    found
  end

  def self.pick(battle, options, cut)
    best = options.map { |option| option[2] }.max
    return options[battle.pbAIRandom(options.length)] if best <= 0
    line = best * cut
    kept = options.select { |option| option[2] > line }
    total = kept.inject(0) { |sum, option| sum + option[2] - line }
    left = battle.pbAIRandom(ROLL) * total / ROLL.to_f
    kept.find { |option| (left -= option[2] - line) < 0 } || kept.last
  end

  def self.choose_move(battle, index)
    options = options(battle, index)
    return false if options.empty?
    poor = options.all? { |option| option[2] <= POOR_SCORE }
    return true if poor && battle.battlers[index].turncount > 0 && leave(battle, index, true)
    slot, target = pick(battle, options, cut(battle, index))
    battle.pbRegisterMove(index, slot, false)
    battle.pbRegisterTarget(index, target) if battle.doublebattle
    true
  end

  def self.hazard_damage(battle, index, pokemon)
    side = battle.battlers[index].pbOwnSide
    damage = 0
    if side.effects[PBEffects::StealthRock]
      damage += pokemon.totalhp * effectiveness(getConst(PBTypes, :ROCK), pokemon) / 8
    end
    layers = side.effects[PBEffects::Spikes]
    damage += pokemon.totalhp / SPIKES_SHARE[layers] if layers > 0 && !pokemon.hasType?(:FLYING)
    damage
  end

  def self.rate(battle, index, pokemon)
    rating = RESERVE_SCORE - 50 * [hazard_damage(battle, index, pokemon).to_f / pokemon.hp, 1].min
    foes(battle, index).each do |foe|
      rating -= last_hit(foe) { |hit| hit.basedamage * effectiveness(hit.type, pokemon) / 5 }
      pokemon.moves.each do |move|
        next if move.id == 0 || move.pp == 0
        data = PBMoveData.new(move.id)
        rating += data.basedamage * effectiveness(data.type, foe) / 10
      end
    end
    rating
  end

  def self.last_hit(foe)
    return 0 unless foe.lastMoveUsed > 0
    yield PBMoveData.new(foe.lastMoveUsed)
  end

  def self.best_reserve(battle, index, forced)
    party = battle.pbParty(index)
    places = (0...party.length).select do |place|
      forced ? battle.pbCanSwitchLax?(index, place, false) : battle.pbCanSwitch?(index, place, false)
    end
    places.map { |place| [rate(battle, index, party[place]), -place] }.max
  end

  def self.leave(battle, index, desperate)
    rating, place = best_reserve(battle, index, false)
    return false if rating.nil? || (!desperate && rating < RESERVE_SCORE)
    battle.pbRegisterSwitch(index, -place)
  end

  def self.poison_hurts?(battler)
    return false unless battler.status == PBStatuses::POISON && battler.statusCount > 0
    damage = battler.totalhp * (battler.effects[PBEffects::Toxic] + 1) / 16
    damage >= battler.hp / 2 || damage >= battler.totalhp / 4
  end

  def self.threatened?(battle, index)
    battler = battle.battlers[index]
    foes(battle, index).any? do |foe|
      hit = last_hit(foe) { |data| data.basedamage >= THREAT_POWER && effectiveness(data.type, battler) > 1 ? data.basedamage : 0 }
      hit > 0 && battle.pbAIRandom(100) < (hit > HARD_HIT_POWER ? 50 : 25)
    end
  end

  def self.raised(battler)
    battler.stages.compact.inject(0) { |sum, stage| sum + [stage, 0].max }
  end

  def self.hits_hard?(battle, index)
    battle.battlers[index].moves.any? do |move|
      move.id > 0 && move.basedamage > 0 && foes(battle, index).any? { |foe| effectiveness(move.type, foe) > 1 }
    end
  end

  def self.wants_out?(battle, index)
    battler = battle.battlers[index]
    return true if battler.effects[PBEffects::PerishSong] == 1 || poison_hurts?(battler)
    return false if battler.turncount == 0 || battler.hp >= battler.totalhp / 2
    return false unless threatened?(battle, index) && raised(battler) < RAISED_STAGES
    !(hits_hard?(battle, index) && battle.pbAIRandom(100) < 50)
  end

  def self.install_hooks
    PokeBattle_Battle.class_eval do
      attr_accessor :z_trainer_ai

      alias_method :z_trainer_ai_choose_moves, :pbChooseMoves
      def pbChooseMoves(index)
        ZTrainerAI.deciding(self, index, "move") { ZTrainerAI.choose_move(self, index) } || z_trainer_ai_choose_moves(index)
      end

      alias_method :z_trainer_ai_withdraw, :pbEnemyShouldWithdraw?
      def pbEnemyShouldWithdraw?(index)
        leaves = ZTrainerAI.deciding(self, index, "switch") do
          ZTrainerAI.wants_out?(self, index) && ZTrainerAI.leave(self, index, false)
        end
        leaves.nil? ? z_trainer_ai_withdraw(index) : leaves
      end

      alias_method :z_trainer_ai_new_enemy, :pbDefaultChooseNewEnemy
      def pbDefaultChooseNewEnemy(index, party)
        _rating, place = ZTrainerAI.deciding(self, index, "replacement") { ZTrainerAI.best_reserve(self, index, true) }
        place ? -place : z_trainer_ai_new_enemy(index, party)
      end
    end
  end
end
