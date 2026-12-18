module ZBattleCalls
  CHOSE_MOVE = 1

  def self.install
    install_battler_hooks
    install_ally_switch
    ZPackage.log("battle calls answered: the last of the team, the move checked and the ally switched with")
    install_barred_escapes
    ZPackage.log("escapes barred where the battle bars running: Teleport, Roar, Whirlwind, Circle Throw and Dragon Tail")
  end

  def self.escape_barred?(battle)
    !battle.opponent && battle.cantescape
  end

  def self.install_barred_escapes
    [PokeBattle_Move_0EA, PokeBattle_Move_0EB].each do |move_class|
      move_class.class_eval do
        alias_method :z_battle_calls_escape_effect, :pbEffect
        def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
          if ZBattleCalls.escape_barred?(@battle)
            @battle.pbDisplay(_INTL("¡Pero falló!"))
            return -1
          end
          z_battle_calls_escape_effect(attacker, opponent, hitnum, alltargets, showanimation)
        end
      end
    end
    PokeBattle_Move_0EC.class_eval do
      alias_method :z_battle_calls_escape_after_hit, :pbEffectAfterHit
      def pbEffectAfterHit(attacker, opponent, turneffects)
        return if ZBattleCalls.escape_barred?(@battle)
        z_battle_calls_escape_after_hit(attacker, opponent, turneffects)
      end
    end
  end

  def self.aims_swapped(battle, user, partner)
    places = { user.index => partner.index, partner.index => user.index }
    (0...4).each do |index|
      choice = battle.choices[index]
      next unless user.pbIsOpposing?(index) && choice[0] == CHOSE_MOVE && places.key?(choice[3])
      choice[3] = places[choice[3]]
    end
  end

  def self.install_battler_hooks
    PokeBattle_Battler.class_eval do
      def pbGetLastPokeInTeam(index)
        @battle.pbGetLastPokeInTeam(index)
      end
      private :pbGetLastPokeInTeam

      def move
        @z_checked_move
      end
      private :move

      alias_method :z_battle_calls_success_check, :pbSuccessCheck
      def pbSuccessCheck(thismove, user, target, turneffects, accuracy = true)
        previous = @z_checked_move
        @z_checked_move = thismove
        begin
          z_battle_calls_success_check(thismove, user, target, turneffects, accuracy)
        ensure
          @z_checked_move = previous
        end
      end
    end
  end

  def self.install_ally_switch
    PokeBattle_Move_120.class_eval do
      def pbEffect(attacker, _opponent, hitnum = 0, alltargets = nil, showanimation = true)
        partner = attacker.pbPartner
        if !@battle.doublebattle || partner.isFainted?
          @battle.pbDisplay(_INTL("¡Pero falló!"))
          return -1
        end
        pbShowAnimation(@id, attacker, nil, hitnum, alltargets, showanimation)
        ZBattleCalls.aims_swapped(@battle, attacker, partner)
        @battle.pbDisplay(_INTL("¡{1} y {2} han intercambiado posiciones!", attacker.pbThis, partner.pbThis(true)))
        0
      end
    end
  end
end
