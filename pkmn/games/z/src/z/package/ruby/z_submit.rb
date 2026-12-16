module ZSubmit
  OPTION = "¡A la copa!"
  ICONS = ["trainercardA", "trainercardB"]
  PICTURES = "Graphics/Pictures/DP Pause Menu/"
  ROW = 48
  MARGIN = 24
  INTRO = "El Arma Definitiva ha caído y tu historia está escrita. Solo queda una batalla por librar: la copa."
  SUMMON = "Vas a enviar al sitio tu PC para la copa: allí lucharán tus Pokémon, tal y como estén ahora."
  PREPARE = "Antes de dar el paso, abre tus huevos y evoluciona a tus Pokémon: un huevo sin abrir no llega a la copa."
  FALLEN = "Y los que cayeron en los combates de El Arma Definitiva se levantarán para luchar a tu lado una última vez."
  ASK = "¿Ha llegado la hora? ¿Envías tu PC para la copa?"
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

  def self.install
    install_hooks
    ZPackage.log("submit ready: #{OPTION} in the menu after the credits")
  end

  def self.option
    ZPackage.applied? && ZSync.player && ZSync.past_credits? ? OPTION : nil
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

  def self.waiting
    window = Kernel.pbCreateMessageWindow
    Kernel.pbMessageDisplay(window, "#{SENDING}\\wtnp[1]", false)
    yield lambda {
      Graphics.update
      Input.update
      pbUpdateSceneMap
      window.update
    }
  ensure
    Kernel.pbDisposeMessageWindow(window) if window
  end

  def self.send_pc
    return "finished" if ZSync.finished
    revive
    sealed = ZSync.seal
    return "unsaved" unless sealed
    waiting { |tick| ZSync.submit(sealed) { tick.call } }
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

  def self.run
    say(INTRO)
    say(SUMMON)
    say(PREPARE)
    say(FALLEN) unless fallen.empty?
    return nil unless confirm?(ASK)
    result = send_pc
    say(result_text(result))
    result
  rescue Exception => error
    ZPackage.log_exception("submit", error)
    say(FAILED)
    "failed"
  end

  def self.install_hooks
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
        @sprites["z_submit_text"] = TextSprite.new(@viewport)
        @sprites["z_submit_text"].y = ZSubmit::ROW * row
        @sprites["z_submit_text"].draw([[label, 68, 20, 0, DP_PauseMenu::BaseColor, DP_PauseMenu::ShadowColor]])
        @sprites[label] = Sprite.new(@viewport)
        @sprites[label].bmp(ZSubmit::PICTURES + ZSubmit::ICONS[0])
        @sprites[label].center_origins
        @sprites[label].xyz = 39, 36 + ZSubmit::ROW * row
      end

      def z_submit_pressed
        @sprites.visible = false
        ZSubmit.run
        @sprites.visible = true
      end
    end
  end
end
