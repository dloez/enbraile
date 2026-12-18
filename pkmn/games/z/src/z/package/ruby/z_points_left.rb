module ZPointsLeft
  GYM_MAPS = {
    1 => [20, 21],
    2 => [61, 69],
    3 => [84, 87, 89],
    4 => [85, 115],
    5 => [143, 144, 145],
    6 => [146, 173],
    7 => [262, 263, 264, 265, 266, 268],
    8 => [276, 277, 279],
    9 => [305],
    10 => [321, 322, 332],
    11 => [374, 380, 407, 408],
    12 => [384, 387, 388]
  }
  LAST_GYM = 12
  SHARED_STRETCH = [11, 12]
  INSIDE = [
    ["MOSQUETERA", "María", 0], ["MOSQUETERA", "María", 1],
    ["MOSQUETERO", "Alexandre", 0], ["MOSQUETERO", "Alexandre", 1],
    ["MOSQUETERO", "Micael", 0], ["MOSQUETERO", "Micael", 1],
    ["CANTANTE", "María", 0], ["CANTANTE", "Mía", 0], ["ILUSTRADO", "Feric", 0], ["ILUSTRADO", "Marco", 0],
    ["ALQUIMISTA", "Benjamina", 0], ["ALQUIMISTA", "Liama", 0], ["ALQUIMISTA", "Luna", 0], ["ALQUIMISTA", "Viviana", 0],
    ["CHEF", "Berasategui", 0], ["CHEF", "Carmy", 0], ["CHEF", "Ferran", 0], ["CHEF", "Gordon", 0], ["CHEF", "Grimod", 0],
    ["PIRATA", "Andrea", 0], ["PIRATA", "Eloisa", 0], ["PIRATA", "Nami", 0], ["PIRATA", "Sandra", 0], ["PIRATA", "Yolanda", 0],
    ["BRUJITA", "Dora", 0], ["BRUJITA", "Neila", 0], ["BRUJITA", "Yona", 0],
    ["CAZADOR", "Edgard", 0], ["CAZADOR", "Elías", 0], ["CAZADOR", "Selleck", 0],
    ["SANADORA", "Casandra", 0], ["SANADORA", "Elvira", 0], ["SANADORA", "Keira", 0],
    ["Doppelganger", "Majara", 0], ["HOMBREDELSACO", "Saco", 2],
    ["LUNATICA", "Alicia", 0], ["LUNATICA", "Bellatrix", 0], ["LUNATICA", "Juana", 0], ["LUNATICA", "Lana", 0],
    ["LUNATICA", "Yibirina", 0], ["LUNATICO", "Archer", 0], ["LUNATICO", "Danforth", 0], ["LUNATICO", "Gabi", 0],
    ["LUNATICO", "Nieto", 0], ["LUNATICO", "Sanz", 0],
    ["BRUJITA", "Agatha", 0], ["BRUJITA", "Blair", 0], ["BRUJITA", "Elphaba", 0], ["BRUJITA", "Glinda", 0],
    ["DUOFRACTAL", "Yuri y Raskolnikov", 0], ["ELITEFRACTAL", "Drumond", 0], ["ELITEFRACTAL", "Etienne", 0],
    ["ELITEFRACTAL", "Hans", 0], ["ELITEFRACTAL", "Irving", 0], ["ELITEFRACTAL", "Joselito", 0],
    ["ELITEFRACTAL", "Leonardo", 0], ["ELITEFRACTAL", "Marcelo", 0], ["ELITEFRACTAL", "Milchick", 0],
    ["ELITEFRACTAL", "Vladimir", 0], ["ELITEFRACTAL", "Vostok", 0],
    ["PAYASOMECANICO", "Impío", 0],
    ["ARLEQUINA", "Kaley", 0], ["PAYASO", "Nicholson", 0], ["ARLEQUINA", "Sorkin", 0], ["ARLEQUINA", "Robbie", 0],
    ["ARIADOS", "Ungoliant", 0], ["SPIDOPS", "Aragog", 0], ["ARIADOS", "Charlotte", 0], ["SPIDOPS", "Anansi", 0],
    ["SPIDOPS", "Lolth", 0], ["SPIDOPS", "Jeff", 0], ["ARIADOS", "Barb", 0]
  ]
  DRAWN_TYPES = %w(CARABINEROEN CARABINERAEN)
  SOLDIERS_MAP = 314
  SOLDIERS = { 629 => 3, 630 => 1, 631 => 1, 632 => 1, 633 => 2, 634 => 1, 635 => 2, 636 => 2, 637 => 1, 638 => 3 }
  ADVANTAGE = 215
  ADVANTAGE_TO_LEAVE = 8
  SOLDIERS_DONE = 607
  GONE = {
    ["CRISANTO1", "Crisanto"] => [:switch, 70],
    ["MELIA1", "Melia"] => [:switch, 73],
    ["WOLFRAM2", "Wolfram"] => [:switch, 364],
    ["DUOREVOLUCIONARIO", "Marcel y Marcela"] => [:switch, 401],
    ["HOMBREDELSACO", "Saco"] => [:switch, 454],
    ["CINTIA", "Cintia"] => [:variable, 173, 16],
    ["FERROFAZ", "Ferrofaz"] => [:variable, 177, 20],
    ["PAYASO", "Gaby"] => [:self_switch, 358, 11],
    ["ARLEQUINA", "Harley"] => [:self_switch, 358, 13],
    ["ARLEQUINA", "Quinn"] => [:self_switch, 359, 12],
    ["ARLEQUINA", "Markiona"] => [:self_switch, 359, 13],
    ["PAYASO", "Miliki"] => [:self_switch, 359, 14],
    ["ESPECTRO", "Dornefa"] => [:self_switch, 365, 5],
    ["ESPECTRO", "Becuille"] => [:self_switch, 368, 8],
    ["ESPECTRO", "Mergin"] => [:self_switch, 370, 4],
    ["ESPECTRO", "Nonna"] => [:self_switch, 371, 6],
    ["MOSQUETERO", "Antonio"] => [:self_switch, 385, 47],
    ["CARABINERO", "Fernand"] => [:self_switch, 385, 50],
    ["CARABINERA", "Narumi"] => [:self_switch, 386, 32],
    ["RECLUTAFLARE", "Simone y Philip"] => [:self_switch, 441, 18],
    ["RECLUTAFLARE", "Gustave y Sophia"] => [:self_switch, 441, 20]
  }
  STARTER_RIVAL = /\A(?:CRISANTO|MELIA)(?:\d|FINAL)\z/
  LEFT = "Fuera de este gimnasio te {1} {2} por conseguir: {3}."
  BOSSES = "{1}, {2} contra minijefes"
  NONE_LEFT = "Fuera de este gimnasio ya no te queda ningún punto por conseguir."
  LOST_AT = "Lo que no consigas antes de ganar la medalla {1} se pierde."
  LOST_AT_LAST = "Lo que no consigas antes de tener las {1} medallas se pierde."

  @at = nil
  @due = nil
  @told = []

  class << self
    attr_reader :due, :told
  end

  def self.install
    install_hooks
    ZPackage.log("points left ready: #{ZStretchData::TRAINERS.size} trainers")
  end

  def self.on?
    ZPackage.applied?
  end

  def self.key(type, name, party)
    "#{type}|#{name}|#{party}"
  end

  def self.beaten
    $PokemonGlobal.z_beaten ||= {}
  end

  def self.gym_of(map)
    gym, _maps = GYM_MAPS.find { |_gym, maps| maps.include?(map) }
    gym
  end

  def self.stretch_of(gym)
    SHARED_STRETCH.include?(gym) ? LAST_GYM : gym
  end

  def self.fights(stretch)
    found = []
    ZStretchData::TRAINERS.each do |number, type, name, parties|
      next unless number == stretch && !DRAWN_TYPES.include?(type)
      outside = parties.reject { |party| INSIDE.include?([type, name, party]) }
      next if outside.empty?
      if type =~ STARTER_RIVAL
        found.push([type, name, outside])
      else
        outside.each { |party| found.push([type, name, [party]]) }
      end
    end
    found
  end

  def self.expired?(type, name, party)
    row = ZStretchData::TRAINERS.find { |_number, kind, named, parties| kind == type && named == name && parties.include?(party) }
    !row.nil? && $Trainer.numbadges >= row[0]
  end

  def self.record(battle)
    opponents = battle.opponent.is_a?(Array) ? battle.opponent : [battle.opponent]
    opponents.compact.each do |trainer|
      type, name, party = trainer.z_sync_trainer
      beaten[key(type, name, party)] = true if type && !expired?(type, name, party)
    end
  rescue Exception => error
    ZPackage.log_exception("points left record", error)
  end

  def self.hundredths(setting)
    (ZPackage.settings[setting] * 100).round
  end

  def self.drawn_left(stretch)
    return 0 unless ZStretchData::TRAINERS.any? { |number, type, _name, _parties| number == stretch && DRAWN_TYPES.include?(type) }
    return 0 if $game_switches[SOLDIERS_DONE]
    there = $game_map && $game_map.map_id == SOLDIERS_MAP
    advantage = there ? $game_variables[ADVANTAGE].to_i : 0
    open = SOLDIERS.reject { |switch, _gain| there && $game_switches[switch] }.map { |_switch, gain| gain }.sort
    fights = 0
    open.each do |gain|
      break if advantage >= ADVANTAGE_TO_LEAVE
      advantage += gain
      fights += 1
    end
    fights
  end

  def self.gone?(type, name)
    kind, id, value = GONE[[type, name]]
    case kind
    when :switch then $game_switches[id] == true
    when :variable then $game_variables[id].to_i >= value
    when :self_switch then $game_self_switches[[id, value, "A"]] == true
    else false
    end
  end

  def self.left(stretch)
    open = fights(stretch).reject do |type, name, parties|
      gone?(type, name) || parties.any? { |party| beaten.has_key?(key(type, name, party)) }
    end
    beaten_types = beaten.keys.map { |entry| entry.split("|")[0] }
    bosses = (open.map { |type, _name, _parties| type }.uniq & ZPackage.settings["miniBosses"]) - beaten_types
    count = open.size + drawn_left(stretch)
    [count * hundredths("storyTrainer") + bosses.size * hundredths("miniBoss"), count, bosses.size]
  end

  def self.figure(points)
    whole, rest = points.divmod(100)
    rest == 0 ? whole.to_s : sprintf("%d,%02d", whole, rest).sub(/0\z/, "")
  end

  def self.texts(gym)
    stretch = stretch_of(gym)
    points, fights, bosses = left(stretch)
    return [_INTL(NONE_LEFT)] if points <= 0
    combats = fights == 1 ? "1 combate" : "#{fights} combates"
    combats = _INTL(BOSSES, combats, bosses) if bosses > 0
    amount = points == 100 ? "1 punto" : "#{figure(points)} puntos"
    [_INTL(LEFT, points == 100 ? "queda" : "quedan", amount, combats),
     _INTL(stretch == LAST_GYM ? LOST_AT_LAST : LOST_AT, stretch)]
  end

  def self.follow
    map = $game_map.map_id
    game, before = @at
    return if game.equal?($PokemonGlobal) && before == map
    @at = [$PokemonGlobal, map]
    gym = gym_of(map)
    if !game.equal?($PokemonGlobal) || gym.nil? || $Trainer.numbadges >= stretch_of(gym)
      @due = nil
    elsif gym_of(before) != gym
      @due = gym
    end
  end

  def self.update
    return unless on? && $Trainer
    follow
    return unless @due && ZNuzlocke.map_idle? && !$game_temp.in_battle
    gym = @due
    @due = nil
    said = texts(gym)
    @told.push([gym, said])
    ZPackage.log("points left told at gym #{gym}: #{left(stretch_of(gym)).inspect}")
    said.each { |text| Kernel.pbMessage(text) }
  rescue Exception => error
    @due = nil
    ZPackage.log_exception("points left", error)
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_beaten)
    PokeBattle_Battle.class_eval do
      alias_method :z_points_left_start_battle, :pbStartBattle
      def pbStartBattle(canlose = false)
        decision = z_points_left_start_battle(canlose)
        ZPointsLeft.record(self) if ZPointsLeft.on? && decision == ZAutosave::WON && opponent
        decision
      end
    end
    Events.onMapUpdate += proc { |_sender, _e| ZPointsLeft.update }
  end
end
