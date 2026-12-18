module ZClosed
  DAY_CARE = "La Guardería está cerrada: no cuidamos Pokémon ni entregamos huevos."
  PRIZES = "¡Ay, corazón, qué mala fortuna! El puesto de premios está cerrado: ya no se cambian fichas por Pokémon."
  GUILLOTINE = "La guillotina está estropeada: Rotom no puede meterse dentro."
  SALON = "El Salón Furfrou está cerrado: ya no aplicamos estilos a ningún Furfrou."
  EVENTS = { [24, 33] => DAY_CARE, [24, 34] => DAY_CARE, [48, 5] => DAY_CARE, [56, 17] => DAY_CARE, [360, 47] => PRIZES,
             [331, 8] => GUILLOTINE, [181, 11] => SALON }
  STATUES = [[2, 23], [257, 23], [56, 20], [56, 26], [157, 9]]
  FORM_SALES = [53, 55]
  FORM_RETURNS = [54, 56]
  FORM_SOLD = 1
  FIRST_SPECIES = /\$Trainer\.pokemonParty\[0\]\.species==PBSpecies::(\w+)/
  LISTED = /\ARaichu, /
  TEXT = 101
  MORE_TEXT = 401
  CONDITION = 111
  SCRIPT_CONDITION = 12
  MONEY_CONDITION = 7
  AT_LEAST = 0
  ELSE = 411
  BRANCH_END = 412
  EXIT = 115
  CHANGE_MONEY = 125
  STOP = 0
  SHORT = "No te llega el dinero: la transformación cuesta {1} pokécuartos."

  def self.install
    install_hooks
    ZPackage.log("closed for the whole game: #{EVENTS.size} events, the Day Care's, the token prizes', Rotom's guillotine " \
                 "and Furfrou's salon, and #{STATUES.size} Sawsbuck statues")
  end

  def self.common?(ids, list)
    ids.any? { |id| $data_common_events && $data_common_events[id] && $data_common_events[id].list.equal?(list) }
  end

  def self.species_asked(command)
    return nil unless command.code == CONDITION && command.parameters[0] == SCRIPT_CONDITION
    name = command.parameters[1].to_s[FIRST_SPECIES, 1]
    name && getConst(PBSpecies, name)
  end

  def self.sold?(species)
    ZSync.other_forms(species).any? { |form, _total| form == FORM_SOLD }
  end

  def self.official_sales(list)
    sold = list.map { |command| species_asked(command) }.compact.uniq.select { |species| sold?(species) }
    names = sold.map { |species| PBSpecies.getName(species) }
    listing = false
    kept = []
    Marshal.load(Marshal.dump(list)).each do |command|
      next if listing && command.code == MORE_TEXT
      listing = command.code == TEXT && command.parameters[0] =~ LISTED ? true : false
      command.parameters[0] = "#{names[0..-2].join(', ')} y #{names[-1]}." if listing
      species = species_asked(command)
      command.parameters[1] = "false" if species && !sold.include?(species)
      kept.push(command)
    end
    charged(kept)
  end

  def self.first?(name)
    pokemon = $Trainer.party[0]
    !pokemon.nil? && !pokemon.isEgg? && pokemon.species == getConst(PBSpecies, name)
  end

  def self.price(body)
    change = body.find { |command| command.code == CHANGE_MONEY }
    change ? change.parameters[2] : 0
  end

  def self.money_text(price)
    _INTL(SHORT, price.to_s.reverse.scan(/\d{1,3}/).join(".").reverse)
  end

  def self.charged(list)
    out = []
    index = 0
    while index < list.size
      command = list[index]
      species = species_asked(command)
      index += 1
      unless species
        out.push(command)
        next
      end
      indent = command.indent
      stop = (index...list.size).find { |at| list[at].indent <= indent } || list.size
      body = list[index...stop]
      index = stop
      cost = price(body)
      out.push(RPG::EventCommand.new(CONDITION, indent, [SCRIPT_CONDITION, "ZClosed.first?(:#{getConstantName(PBSpecies, species)})"]))
      out.push(RPG::EventCommand.new(CONDITION, indent + 1, [MONEY_CONDITION, cost, AT_LEAST]))
      body.each do |inner|
        inner.indent += 1
        out.push(inner)
      end
      out.push(RPG::EventCommand.new(ELSE, indent + 1, []))
      out.push(RPG::EventCommand.new(TEXT, indent + 2, [money_text(cost)]))
      out.push(RPG::EventCommand.new(EXIT, indent + 2, []))
      out.push(RPG::EventCommand.new(STOP, indent + 2, []))
      out.push(RPG::EventCommand.new(BRANCH_END, indent + 1, []))
      out.push(RPG::EventCommand.new(STOP, indent + 1, []))
    end
    out
  end

  def self.event_list(list, event_id, map_id)
    return list unless ZPackage.applied? && list.is_a?(Array) && list.size > 1
    return official_sales(list) if common?(FORM_SALES, list)
    return charged(Marshal.load(Marshal.dump(list))) if common?(FORM_RETURNS, list)
    place = [map_id || ($game_map && $game_map.map_id), event_id]
    return looked_at(list) if STATUES.include?(place)
    text = EVENTS[place]
    text ? [RPG::EventCommand.new(TEXT, 0, [_INTL(text)]), RPG::EventCommand.new(STOP, 0, [])] : list
  end

  def self.looked_at(list)
    [list.find { |command| command.code == TEXT }, RPG::EventCommand.new(STOP, 0, [])].compact
  end

  def self.install_hooks
    Interpreter.class_eval do
      alias_method :z_closed_setup, :setup
      def setup(list, event_id, map_id = nil)
        z_closed_setup(ZClosed.event_list(list, event_id, map_id), event_id, map_id)
      end
    end
  end
end
