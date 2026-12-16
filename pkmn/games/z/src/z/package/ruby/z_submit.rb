module ZSubmit
  OPTION = "¡A la copa!"
  ICONS = ["trainercardA", "trainercardB"]
  PICTURES = "Graphics/Pictures/DP Pause Menu/"
  ROW = 48
  MARGIN = 24
  INTRO = "El Arma Definitiva ha caído y tu historia está escrita. Solo queda una batalla por librar: la copa."
  UNBEATEN_INTRO = "El Arma Definitiva sigue en pie, pero tu historia no acaba con ella. Aún te queda una batalla por librar: la copa."
  WARNING = "Si envías ahora tu PC para la copa, tu partida termina aquí: " \
            "no habrá más intentos ni más puntos."
  SUMMON = "Vas a enviar al sitio tu PC para la copa: allí lucharán tus Pokémon, tal y como estén ahora."
  PREPARE = "Antes de dar el paso, abre tus huevos y evoluciona a tus Pokémon: un huevo sin abrir no llega a la copa."
  FALLEN = "Y los que cayeron en los combates de El Arma Definitiva se levantarán para luchar a tu lado una última vez."
  ASK = "¿Ha llegado la hora? ¿Envías tu PC para la copa?"
  ASK_AGAIN = "Una vez enviado no hay vuelta atrás. ¿Seguro que quieres terminar aquí tu partida?"
  SENDING = "Tu PC viaja hacia la copa..."
  KEPT = "¡Tu destino está sellado! El sitio ya tiene tu PC para la copa. " \
         "Hasta que empiece puedes volver a enviarlo: contará el último."
  FAILED = "El destino tendrá que esperar: el sitio no ha confirmado tu PC para la copa. " \
           "La partida está guardada. Comprueba tu conexión y vuelve a enviarlo desde este menú."
  CLOSED = "Las puertas están cerradas: la copa ya ha empezado y el sitio no admite más envíos. " \
           "Lucharás con el último PC tuyo que tenga."
  FINISHED = "El telón ha caído: la serie ha terminado y el sitio ya no recibe nada más."
  OUTDATED = "Tu PC para la copa no se ha enviado: el sitio ya no acepta esta versión del juego (v%d; la mínima es la v%d). " \
             "Reinicia el juego para actualizarlo y vuelve a enviarlo."
  UNSAVED = "No se ha podido guardar la partida, así que tu PC para la copa no se ha enviado. Inténtalo de nuevo."
  OVER = "Aquí termina tu partida: ya no puedes volver a los combates de El Arma Definitiva, atrapar Pokémon ni sumar puntos."
  STILL_OPEN = "Tu partida sigue abierta, tal y como estaba."
  LEARNED = "El sitio ya tiene el PC para la copa que enviaste."
  SHUT = "Ya has enviado tu PC para la copa: no puedes volver a los combates de El Arma Definitiva."
  GUARD_SPOT = [486, 24, 8, 8]
  GUARD_DOORS = [6, 10, 20]
  FINALE_MAPS = [427, 428, 488] + (490..502).to_a
  ROUND_OPTION = "Enviar PC para la jornada"
  ROUND_SUMMON = "Vas a enviar al sitio tu PC para la jornada del gimnasio %d: la jugarás con tus Pokémon tal y como estén ahora."
  ROUND_PREPARE = "Antes de enviarlo, abre tus huevos y evoluciona a tus Pokémon: un huevo sin abrir no juega la jornada."
  ROUND_ASK = "¿Envías tu PC para la jornada?"
  ROUND_SENDING = "Enviando tu PC para la jornada..."
  ROUND_KEPT = "El sitio ya tiene tu PC para la jornada. Puedes volver a enviarlo hasta que bloquees tu equipo o %s: " \
               "contará el último."
  NEXT_GYM = "ganes el siguiente gimnasio"
  NEXT_LEAGUE = "entres en El Arma Definitiva"
  ROUND_FAILED = "El sitio no ha confirmado tu PC para la jornada. La partida está guardada. " \
                 "Comprueba tu conexión y vuelve a enviarlo desde este menú."
  ROUND_CLOSED = "El sitio ya no admite tu PC para esta jornada: tu equipo está bloqueado o la jornada ya se ha jugado. " \
                 "Contará el último PC tuyo que tenga para ella."
  ROUND_OFF = "El sitio no recibe ahora PC para esta jornada: la jugarás con el último PC tuyo que tenga para ella."
  ROUND_FINISHED = "La serie ha terminado y el sitio ya no recibe nada más."
  ROUND_OUTDATED = "Tu PC para la jornada no se ha enviado: el sitio ya no acepta esta versión del juego (v%d; la mínima es la v%d). " \
                   "Reinicia el juego para actualizarlo y vuelve a enviarlo."
  ROUND_UNSAVED = "No se ha podido guardar la partida, así que tu PC para la jornada no se ha enviado. Inténtalo de nuevo."
  LAST_GYM = 12
  LABEL_X = 68
  LABEL_ROOM = 120
  SMALL_FONT = 22
  SMALL_LINE = 18

  @shut = false

  def self.install
    install_hooks
    Events.onMapUpdate += proc { |_sender, _e| ZSubmit.map_update }
    ZPackage.log("submit ready: #{ROUND_OPTION} in the menu after a round's gym, #{OPTION} from the first entry to the finale")
  end

  def self.round
    return nil if ZSync.past_credits? || ZSync.entered_league? || ZPackage.settings["submitRounds"] != true
    gym = $Trainer.numbadges
    ZSync.rounds.include?(gym) ? gym : nil
  end

  def self.option
    return nil unless ZPackage.applied? && ZSync.player
    return OPTION if ZSync.run_over? || (ZSync.entered_league? && !ZRewards.party_lent?)
    round ? ROUND_OPTION : nil
  end

  def self.fallen
    ZSync.all_pokemon.select { |pokemon| ZNuzlocke.dead?(pokemon) && pokemon.z_fight }
  end

  def self.say(text)
    Kernel.pbMessage(text)
  end

  def self.confirm?(text)
    Kernel.pbConfirmMessage(text)
  end

  def self.revive
    risen = fallen
    risen.each { |pokemon| ZNuzlocke.revive(pokemon) }
    names = risen.map { |pokemon| ZSync.species_name(pokemon) }
    ZPackage.log("submit: #{names.size} fallen in the finale revived#{names.empty? ? '' : " (#{names.join(', ')})"}")
  end

  def self.end_run
    revive
    $PokemonGlobal.z_submitted = true
  end

  def self.held
    fallen.map { |pokemon| [pokemon, Marshal.load(Marshal.dump(pokemon))] }
  end

  def self.reopen(kept, saves)
    $PokemonGlobal.z_submitted = false
    $game_system.save_count = saves
    kept.each do |pokemon, copy|
      copy.instance_variables.each { |name| pokemon.instance_variable_set(name, copy.instance_variable_get(name)) }
    end
  end

  def self.sealed_end
    kept = held
    saves = $game_system.save_count
    begin
      end_run
      ZSync.seal_copy
    ensure
      reopen(kept, saves)
    end
  end

  def self.send_last
    return "finished" if ZSync.finished
    ZAutosave.event(ZAutosave::SUBMIT)
    return "unsaved" unless ZAutosave.save
    sealed = sealed_end
    return "unsaved" unless sealed
    result = waiting(SENDING) { |tick| ZSync.submit(sealed) { tick.call } }
    keep_end if result == "kept"
    result
  ensure
    ZSync.drop_copy
  end

  def self.keep_end
    end_run
    $game_system.save_count += 1
    ZSync.keep_copy
    ZPackage.log("submit: the run ends before the credits, its save in the player's slot")
  rescue Exception => error
    ZPackage.log_exception("submit end", error)
    ZAutosave.event(ZAutosave::SUBMIT)
  end

  def self.learn
    end_run
    ZAutosave.event(ZAutosave::SUBMIT)
    ZPackage.log("submit: the run ends, the site already had its PC for the cup")
    say(LEARNED)
    say(OVER)
  end

  def self.in_finale?
    $game_map && FINALE_MAPS.include?($game_map.map_id)
  end

  def self.leaving?
    ZSync.submitted? && in_finale?
  end

  def self.leave
    $game_temp.player_new_map_id, $game_temp.player_new_x, $game_temp.player_new_y, $game_temp.player_new_direction = GUARD_SPOT
    $game_temp.player_transferring = true
    Graphics.freeze
    $game_temp.transition_processing = true
    $game_temp.transition_name = ""
    ZPackage.log("submit: out of the finale's map #{$game_map.map_id}, to the guard")
  end

  def self.respawn_outside
    return unless FINALE_MAPS.include?($PokemonGlobal.pokecenterMapId)
    $PokemonGlobal.pokecenterMapId, $PokemonGlobal.pokecenterX, $PokemonGlobal.pokecenterY, $PokemonGlobal.pokecenterDirection = GUARD_SPOT
  end

  def self.shut?(event)
    return false unless ZPackage.applied? && ZSync.submitted? && $game_map
    return false unless $game_map.map_id == GUARD_SPOT[0] && GUARD_DOORS.include?(event.id)
    @shut = true
  end

  def self.map_update
    return unless ZPackage.applied? && ZNuzlocke.map_idle? && !$game_temp.in_battle && !ZRewards.party_lent?
    learn if ZSync.held_by_site? && ZSync.entered_league? && !ZSync.run_over? && ZAutosave.due.empty?
    return unless ZSync.submitted?
    respawn_outside
    return leave if in_finale?
    return unless @shut
    @shut = false
    say(SHUT)
  rescue StandardError => error
    ZPackage.log_exception("submit map update", error)
  end

  def self.waiting(text)
    window = Kernel.pbCreateMessageWindow
    Kernel.pbMessageDisplay(window, "#{text}\\wtnp[1]", false)
    yield lambda {
      Graphics.update
      Input.update
      pbUpdateSceneMap
      window.update
    }
  ensure
    Kernel.pbDisposeMessageWindow(window) if window
  end

  def self.send_pc(gym)
    return "finished" if ZSync.finished
    revive unless gym
    sealed = ZSync.seal(gym)
    return "unsaved" unless sealed
    waiting(gym ? ROUND_SENDING : SENDING) { |tick| ZSync.submit(sealed) { tick.call } }
  end

  def self.round_text(result, gym)
    case result
    when "kept" then sprintf(ROUND_KEPT, gym == LAST_GYM ? NEXT_LEAGUE : NEXT_GYM)
    when "closed" then ZSync.rounds.include?(gym) ? ROUND_CLOSED : ROUND_OFF
    when "finished" then ROUND_FINISHED
    when "outdated" then sprintf(ROUND_OUTDATED, ZPackage::VERSION, ZSync.outdated)
    when "unsaved" then ROUND_UNSAVED
    else ROUND_FAILED
    end
  end

  def self.result_text(result)
    case result
    when "kept" then KEPT
    when "closed" then CLOSED
    when "finished" then FINISHED
    when "outdated" then sprintf(OUTDATED, ZPackage::VERSION, ZSync.outdated)
    when "unsaved" then UNSAVED
    else FAILED
    end
  end

  def self.announce(gym, last)
    if gym
      say(sprintf(ROUND_SUMMON, gym))
      return say(ROUND_PREPARE)
    end
    if last
      say(UNBEATEN_INTRO)
      say(WARNING)
    end
    say(INTRO) if ZSync.past_credits?
    say(SUMMON)
    say(PREPARE)
    say(FALLEN) unless fallen.empty?
  end

  def self.run
    gym = round
    last = gym.nil? && !ZSync.run_over?
    announce(gym, last)
    return nil unless confirm?(gym ? ROUND_ASK : ASK)
    return nil if last && !confirm?(ASK_AGAIN)
    result = last ? send_last : send_pc(gym)
    say(gym ? round_text(result, gym) : result_text(result))
    say(result == "kept" ? OVER : STILL_OPEN) if last && result != "finished"
    result
  rescue Exception => error
    ZPackage.log_exception("submit", error)
    say(gym ? ROUND_FAILED : FAILED)
    "failed"
  end

  def self.broken(bitmap, label)
    lines = [""]
    label.split(" ").each do |word|
      longer = lines.last.empty? ? word : "#{lines.last} #{word}"
      if lines.last.empty? || bitmap.text_size(longer).width <= LABEL_ROOM
        lines[-1] = longer
      else
        lines.push(word)
      end
    end
    lines
  end

  def self.label_bitmap(label)
    bitmap = Bitmap.new(LABEL_ROOM + 8, ROW)
    pbSetSystemFont(bitmap)
    bitmap.font.size = SMALL_FONT
    lines = broken(bitmap, label)
    top = (ROW - SMALL_LINE * lines.size) / 2
    rows = []
    lines.each_with_index do |line, index|
      rows.push([line, 0, top + SMALL_LINE * index, 0, DP_PauseMenu::BaseColor, DP_PauseMenu::ShadowColor])
    end
    pbDrawTextPositions(bitmap, rows)
    bitmap
  end

  def self.install_hooks
    Game_Event.class_eval do
      alias_method :z_submit_start, :start
      def start
        z_submit_start unless ZSubmit.shut?(self)
      end
    end
    DP_PauseMenu.class_eval do
      alias_method :z_submit_main, :main
      def main
        z_submit_add(ZSubmit.option) if ZSubmit.option
        z_submit_main
      end

      alias_method :z_submit_update, :update
      def update
        z_submit_update
        @viewport.oy = @option == @count - 1 ? @z_submit_over : 0 if @z_submit_over
      end

      def z_submit_add(label)
        row = @options.size
        @options.push([label, ZSubmit::ICONS[0], ZSubmit::ICONS[1], proc { z_submit_pressed }])
        @count = @options.size
        height = ZSubmit::MARGIN + ZSubmit::ROW * @count
        @z_submit_over = [height - Graphics.height, 0].max
        @viewport.rect = Rect.new(@viewport.rect.x, @viewport.rect.y, @viewport.rect.width, height)
        @sprites["bgMid"].zoom_y = ZSubmit::ROW * @count
        @sprites["bgBtm"].y = 12 + @sprites["bgMid"].zoom_y
        if label == ZSubmit::ROUND_OPTION
          @sprites["z_submit_text"] = Sprite.new(@viewport)
          @sprites["z_submit_text"].bitmap = ZSubmit.label_bitmap(label)
          @sprites["z_submit_text"].xyz = ZSubmit::LABEL_X, 12 + ZSubmit::ROW * row, 2
        else
          @sprites["z_submit_text"] = TextSprite.new(@viewport)
          @sprites["z_submit_text"].y = ZSubmit::ROW * row
          @sprites["z_submit_text"].draw([[label, ZSubmit::LABEL_X, 20, 0, DP_PauseMenu::BaseColor, DP_PauseMenu::ShadowColor]])
        end
        @sprites[label] = Sprite.new(@viewport)
        @sprites[label].bmp(ZSubmit::PICTURES + ZSubmit::ICONS[0])
        @sprites[label].center_origins
        @sprites[label].xyz = 39, 36 + ZSubmit::ROW * row
      end

      def z_submit_pressed
        @sprites.visible = false
        ZSubmit.run
        return @done = true if ZSubmit.leaving?
        @sprites.visible = true
      end
    end
  end
end
