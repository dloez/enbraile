module ZAbilities
  PRIMAL_WEATHERS = [
    [:HEAVYRAIN, :PRIMORDIALSEA, "¡El diluvio ha terminado!"],
    [:HARSHSUN, :DESOLATELAND, "¡El sol vuelve a brillar como siempre!"],
    [:STRONGWINDS, :DELTASTREAM, "¡Las misteriosas turbulencias han amainado!"]
  ]

  @names = {}
  @descriptions = {}

  def self.install
    add_abilities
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

  def self.install_hooks
    PokeBattle_Battle.class_eval do
      alias_method :z_abilities_primordial_weather, :pbPrimordialWeather
      def pbPrimordialWeather
        ZAbilities.primal_weather_ended(self)
      end
    end
  end
end
