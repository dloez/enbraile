module ZLevelCaps
  LEADER = "LIDER%d"
  GYM_LEVELS = (0..12).map { |gym| "LEVELGYM#{gym}" }
  GYM_SWITCHES = (1..12).map { |gym| "SWITCHGYM#{gym}" }
  RULES = ["official", "leader", "custom"]
  NO_EFFECT = "No tendrá ningún efecto."
  CANDIES_CANCELLED = :z_level_caps_candies_cancelled

  @leaders = nil
  @official = nil
  @gaining = false
  @candy = nil
  @own_levels = nil

  def self.install
    caps = ZPackage.settings["levelCaps"]
    raise ArgumentError, "levelCaps must be a list" unless caps.is_a?(Array)
    rule = ZPackage.settings["levelCapRule"]
    raise ArgumentError, "levelCapRule must be one of #{RULES.join(', ')}" unless RULES.include?(rule)
    @official = read_official(caps.size)
    install_hooks
    ZPackage.log("level caps ready: rule #{rule}, custom #{caps.inspect}, official #{official.inspect}, leaders' highest levels #{leaders.inspect}")
  end

  def self.official
    @official
  end

  def self.read_official(gyms)
    levels = gym_levels
    switches = GYM_SWITCHES.map { |name| Object.const_get(name) }
    (0...gyms).map do |badges|
      ahead = switches[badges..-1]
      reached = (1..badges).reject { |gym| ahead.include?(switches[gym - 1]) }
      levels[reached.last || 0]
    end
  end

  def self.leaders
    return @leaders if @leaders
    data = load_data("Data/trainers.dat")
    @leaders = (1..ZPackage.settings["levelCaps"].size).map do |gym|
      type = getConst(PBTrainers, sprintf(LEADER, gym))
      raise ArgumentError, "no trainer type #{sprintf(LEADER, gym)}" unless type
      levels = []
      data.each { |trainer| trainer[3].each { |poke| levels.push(poke[TPLEVEL]) } if trainer[0] == type }
      raise ArgumentError, "no team for #{sprintf(LEADER, gym)}" if levels.empty?
      levels.max
    end
  end

  def self.on?
    ZPackage.applied? && !$Trainer.nil?
  end

  def self.cap
    return nil unless on?
    in_force[$Trainer.numbadges]
  end

  def self.in_force
    case ZPackage.settings["levelCapRule"]
    when "official" then official
    when "leader" then leaders
    else ZPackage.settings["levelCaps"]
    end
  end

  def self.limit(exp, growth, level)
    [exp, PBExperience.pbGetStartExperience(level, growth)].max
  end

  def self.lifted
    return yield unless on?
    saved = gym_levels
    set_gym_levels(Array.new(saved.size, PBExperience::MAXLEVEL))
    begin
      yield
    ensure
      set_gym_levels(saved)
    end
  end

  def self.gym_levels
    GYM_LEVELS.map { |name| Object.const_get(name) }
  end

  def self.set_gym_levels(levels)
    GYM_LEVELS.each_with_index { |name, index| set_constant(name, levels[index]) }
  end

  def self.set_constant(name, value)
    Object.send(:remove_const, name)
    Object.const_set(name, value)
  end

  def self.menu_opening
    return unless on?
    shown = cap || PBExperience::MAXLEVEL
    @own_levels = gym_levels
    set_gym_levels(Array.new(@own_levels.size, shown))
  end

  def self.menu_drawn
    return unless @own_levels
    set_gym_levels(@own_levels)
    @own_levels = nil
  end

  def self.gaining
    @gaining = true
    lifted { yield }
  ensure
    @gaining = false
  end

  def self.battle_exp(before, after, growth)
    level = @gaining ? cap : nil
    return after if level.nil?
    [after, limit(before, growth, level)].min
  end

  def self.candy(original, item, pokemon, scene)
    return original.call(item, pokemon, scene) unless on?
    level = cap
    return candy_at_cap(pokemon, level, scene) if level && pokemon.level >= level
    @candy = [item, [(level || PBExperience::MAXLEVEL) - pokemon.level, 1].max]
    begin
      catch(CANDIES_CANCELLED) { return lifted { original.call(item, pokemon, scene) } }
      false
    ensure
      @candy = nil
    end
  end

  def self.candy_at_cap(pokemon, level, scene)
    newspecies = pbCheckEvolution(pokemon)
    if newspecies <= 0
      scene.pbDisplay(_INTL(NO_EFFECT))
      ZPackage.log("rare candy refused at the cap #{level}: level #{pokemon.level}")
      return false
    end
    species = pokemon.species
    pbFadeOutInWithMusic(99999) do
      evolution = PokemonEvolutionScene.new
      evolution.pbStartScreen(pokemon, newspecies)
      evolution.pbEvolution
      evolution.pbEndScreen
    end
    scene.pbHardRefresh
    names = [species, newspecies].map { |id| getConstantName(PBSpecies, id) }
    outcome = pokemon.species == species ? "cancelled" : "done"
    ZPackage.log("rare candy at the cap #{level}: level #{pokemon.level}, evolution #{names.join(' to ')} #{outcome}")
    true
  end

  def self.quantity(item, count)
    return count unless @candy && @candy[0] == item
    [count, @candy[1]].min
  end

  def self.choosing_candies?
    !@candy.nil?
  end

  def self.choose_candies(params)
    maximum = params.maxNumber
    number = 1
    window = Window_UnformattedTextPokemon.new(_ISPRINTF("x{1:03d}", number))
    window.z = 99999
    window.letterbyletter = false
    window.resizeToFit(window.text, Graphics.width)
    pbBottomRight(window)
    begin
      loop do
        Graphics.update
        Input.update
        window.update
        yield if block_given?
        if Input.trigger?(Input::B)
          pbPlayCancelSE
          throw CANDIES_CANCELLED
        elsif Input.trigger?(Input::C)
          pbPlayDecisionSE
          return number
        end
        chosen = number
        if Input.repeat?(Input::UP)
          chosen = number + 1 > maximum ? 1 : number + 1
        elsif Input.repeat?(Input::DOWN)
          chosen = number - 1 < 1 ? maximum : number - 1
        elsif Input.repeat?(Input::LEFT)
          chosen = [number - 10, 1].max
        elsif Input.repeat?(Input::RIGHT)
          chosen = [number + 10, maximum].min
        end
        next if chosen == number
        pbPlayCursorSE
        number = chosen
        window.text = _ISPRINTF("x{1:03d}", number)
      end
    ensure
      window.dispose
      Input.update
    end
  end

  def self.install_hooks
    PokeBattle_Battle.class_eval do
      alias_method :z_level_caps_gain_exp_one, :pbGainExpOne
      def pbGainExpOne(index, defeated, partic, expshare, haveexpall, showmessages = true)
        ZLevelCaps.gaining { z_level_caps_gain_exp_one(index, defeated, partic, expshare, haveexpall, showmessages) }
      end

      alias_method :z_level_caps_gain_exp_one_r, :pbGainExpOneR
      def pbGainExpOneR(index, defeated, partic, expshare, haveexpall, showmessages = true)
        ZLevelCaps.gaining { z_level_caps_gain_exp_one_r(index, defeated, partic, expshare, haveexpall, showmessages) }
      end
    end
    class << PBExperience
      alias_method :z_level_caps_add_experience, :pbAddExperience
      def pbAddExperience(currexp, expgain, growth)
        ZLevelCaps.battle_exp(currexp, z_level_caps_add_experience(currexp, expgain, growth), growth)
      end
    end
    PokemonBag.class_eval do
      alias_method :z_level_caps_quantity, :pbQuantity
      def pbQuantity(item)
        ZLevelCaps.quantity(item, z_level_caps_quantity(item))
      end
    end
    Object.class_eval do
      chooser_public = public_method_defined?(:pbChooseNumber)
      alias_method :z_level_caps_choose_number, :pbChooseNumber
      def pbChooseNumber(msgwindow, params, &block)
        return ZLevelCaps.choose_candies(params, &block) if ZLevelCaps.choosing_candies?
        z_level_caps_choose_number(msgwindow, params, &block)
      end
      private :pbChooseNumber unless chooser_public
    end
    DP_PauseMenu.class_eval do
      alias_method :z_level_caps_initialize, :initialize
      def initialize
        ZLevelCaps.menu_opening
        z_level_caps_initialize
      ensure
        ZLevelCaps.menu_drawn
      end

      alias_method :z_level_caps_main, :main
      def main
        ZLevelCaps.menu_drawn
        z_level_caps_main
      end
    end
    original = ItemHandlers::UseOnPokemon[:RARECANDY]
    raise ArgumentError, "no Rare Candy handler" unless original
    ItemHandlers::UseOnPokemon.add(:RARECANDY, proc { |item, pokemon, scene|
      ZLevelCaps.candy(original, item, pokemon, scene)
    })
  end
end
