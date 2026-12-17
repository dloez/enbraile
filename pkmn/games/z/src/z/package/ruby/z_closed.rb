module ZClosed
  DAY_CARE = "La Guardería está cerrada: no cuidamos Pokémon ni entregamos huevos."
  PRIZES = "¡Ay, corazón, qué mala fortuna! El puesto de premios está cerrado: ya no se cambian fichas por Pokémon."
  EVENTS = { [24, 33] => DAY_CARE, [24, 34] => DAY_CARE, [48, 5] => DAY_CARE, [56, 17] => DAY_CARE, [360, 47] => PRIZES }
  TEXT = 101
  STOP = 0

  def self.install
    install_hooks
    ZPackage.log("closed for the whole game: #{EVENTS.size} events, the Day Care's and the token prizes'")
  end

  def self.event_list(list, event_id, map_id)
    return list unless ZPackage.applied? && list.is_a?(Array) && list.size > 1
    text = EVENTS[[map_id || ($game_map && $game_map.map_id), event_id]]
    text ? [RPG::EventCommand.new(TEXT, 0, [_INTL(text)]), RPG::EventCommand.new(STOP, 0, [])] : list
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
