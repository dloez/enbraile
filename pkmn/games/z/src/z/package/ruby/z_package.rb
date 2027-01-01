module ZPackage
  VERSION = ZPackageVersion::VERSION
  TITLE = "Pokémon Z Randomlocke v#{VERSION}"
  SETTINGS_FILE = ZPackageVersion::SETTINGS_FILE
  SETTINGS_ERROR = "Error del paquete de la Randomlocke: no se pudieron leer los ajustes de %s (%s). " \
                   "Vuelve a descargar el juego de la Randomlocke."
  ABILITIES_ERROR = "Error del paquete de la Randomlocke: no se pudieron añadir las habilidades oficiales (%s). " \
                    "Vuelve a descargar el juego de la Randomlocke."
  OFFICIAL_ERROR = "Error del paquete de la Randomlocke: no se pudieron aplicar los datos oficiales (%s). " \
                   "Vuelve a descargar el juego de la Randomlocke."
  DRAW_ERROR = "Error del paquete de la Randomlocke: no se pudo preparar el sorteo de Pokémon (%s). " \
               "Vuelve a descargar el juego de la Randomlocke."
  EVOLUTION_ERROR = "Error del paquete de la Randomlocke: no se pudieron limitar las evoluciones (%s). " \
                    "Vuelve a descargar el juego de la Randomlocke."
  ITEMS_ERROR = "Error del paquete de la Randomlocke: no se pudieron dar a los objetos su efecto oficial (%s). " \
                    "Vuelve a descargar el juego de la Randomlocke."
  RANDOM_ERROR = "Error del paquete de la Randomlocke: no se pudo limitar el modo random (%s). " \
                 "Vuelve a descargar el juego de la Randomlocke."
  TEXTS_ERROR = "Error del paquete de la Randomlocke: no se pudieron corregir las descripciones (%s). " \
                "Vuelve a descargar el juego de la Randomlocke."
  MACHINES_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar las MT encontradas (%s). " \
                   "Vuelve a descargar el juego de la Randomlocke."
  NESTS_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los Nidos Alfa (%s). " \
                "Vuelve a descargar el juego de la Randomlocke."
  BATTLE_CALLS_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar las llamadas del combate (%s). " \
                       "Vuelve a descargar el juego de la Randomlocke."
  BOSSES_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los combates contra jefes de la historia (%s). " \
                 "Vuelve a descargar el juego de la Randomlocke."
  STONES_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar las megapiedras (%s). " \
                 "Vuelve a descargar el juego de la Randomlocke."
  NUZLOCKE_ERROR = "Error del paquete de la Randomlocke: no se pudo preparar el Nuzlocke (%s). " \
                   "Vuelve a descargar el juego de la Randomlocke."
  CAPTURES_ERROR = "Error del paquete de la Randomlocke: no se pudo preparar la regla de una captura por mapa (%s). " \
                   "Vuelve a descargar el juego de la Randomlocke."
  REPLACING_ERROR = "La elección de a quién reemplazar no se puede aplicar a este juego:\n%s\nVuelve a descargar el juego."
  TRAINERS_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los entrenadores (%s). " \
                   "Vuelve a descargar el juego de la Randomlocke."
  STRONG_ERROR = "Error del paquete de la Randomlocke: no se pudo preparar el límite de Pokémon fuertes del equipo (%s). " \
                 "Vuelve a descargar el juego de la Randomlocke."
  LEVEL_CAPS_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los límites de nivel (%s). " \
                     "Vuelve a descargar el juego de la Randomlocke."
  CLOSED_ERROR = "Error del paquete de la Randomlocke: no se pudieron cerrar la Guardería y el puesto de premios (%s). " \
                 "Vuelve a descargar el juego de la Randomlocke."
  FOSSILS_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los fósiles (%s). " \
                  "Vuelve a descargar el juego de la Randomlocke."
  DIGS_ERROR = "Error del paquete de la Randomlocke: no se pudieron limitar las excavaciones (%s). " \
               "Vuelve a descargar el juego de la Randomlocke."
  EGGS_ERROR = "Error del paquete de la Randomlocke: no se pudo ocultar la especie de los huevos (%s). " \
               "Vuelve a descargar el juego de la Randomlocke."
  NICKNAMES_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los motes obligatorios (%s). " \
                    "Vuelve a descargar el juego de la Randomlocke."
  TRADES_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los intercambios (%s). " \
                 "Vuelve a descargar el juego de la Randomlocke."
  AUTOSAVE_ERROR = "Error del paquete de la Randomlocke: no se pudo preparar el guardado automático (%s). " \
                   "Vuelve a descargar el juego de la Randomlocke."
  MENUS_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los menús de los asistentes (%s). " \
                "Vuelve a descargar el juego de la Randomlocke."
  SHOPS_ERROR = "Error del paquete de la Randomlocke: no se pudieron aplicar las reglas de tiendas, crafteo y premios (%s). " \
                "Vuelve a descargar el juego de la Randomlocke."
  DROPS_ERROR = "Error del paquete de la Randomlocke: no se pudo limitar lo que llevan los Pokémon salvajes (%s). " \
                "Vuelve a descargar el juego de la Randomlocke."
  BATTLE_ITEMS_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los objetos del combate (%s). " \
                       "Vuelve a descargar el juego de la Randomlocke."
  REWARDS_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar las recompensas de gimnasio (%s). " \
                  "Vuelve a descargar el juego de la Randomlocke."
  SHINIES_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar las probabilidades shiny (%s). " \
                  "Vuelve a descargar el juego de la Randomlocke."
  FALLEN_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los huevos de especies perdidas (%s). " \
                 "Vuelve a descargar el juego de la Randomlocke."
  FIGHT_CURSOR_ERROR = "Error del paquete de la Randomlocke: no se pudo marcar el movimiento elegido en combate (%s). " \
                       "Vuelve a descargar el juego de la Randomlocke."
  MOVE_TEXT_ERROR = "Error del paquete de la Randomlocke: no se pudieron ajustar las descripciones de los movimientos (%s). " \
                    "Vuelve a descargar el juego de la Randomlocke."
  SYNC_ERROR = "Error del paquete de la Randomlocke: no se pudo preparar el envío de la partida al sitio (%s). " \
               "Vuelve a descargar el juego de la Randomlocke."
  PRISON_ERROR = "Error del paquete de la Randomlocke: no se pudieron preparar los Pokémon de la prisión (%s). " \
                 "Vuelve a descargar el juego de la Randomlocke."
  SUBMIT_ERROR = "Error del paquete de la Randomlocke: no se pudo preparar el envío del PC desde el menú (%s). " \
                 "Vuelve a descargar el juego de la Randomlocke."

  INTRO_MAP = 1
  INTRO_EVENT = 1
  INTRO_MENU_PICTURE = "MenuNuzFondo"
  INTRO_MENU_END = [323, 323, 0]
  INTRO_TRANSFER = [0, 168, 9, 6, 2, 0]
  INTRO_PICTURES = [1, 2, 3, 4, 5, 6]
  CARRIAGE_MAP = 66
  CARRIAGE_EVENT = 1
  CARRIAGE_RANDOM_MENU = [0, 804, 0]
  CARRIAGE_RANDOM_END = "final"
  CHALLENGES_SWITCH = 758
  BEATEN_SWITCH = 800
  SHUT_EVENTS = {
    CHALLENGES_SWITCH => [[405, 24]],
    BEATEN_SWITCH => [[4, 1], [4, 2], [4, 3], [4, 4], [4, 5], [4, 6], [4, 7], [4, 8], [4, 9], [5, 1], [5, 2],
                      [5, 27], [5, 28], [6, 1], [6, 2], [7, 22], [10, 22], [18, 23], [25, 44], [25, 46], [25, 52],
                      [30, 21], [60, 24], [67, 1], [82, 23], [104, 22], [114, 24], [134, 24], [142, 22], [160, 48],
                      [160, 49], [163, 38], [163, 44], [163, 49], [164, 22], [174, 23], [175, 23], [222, 18],
                      [239, 13], [258, 26], [258, 27], [259, 21], [273, 14], [295, 13], [307, 13], [311, 20],
                      [357, 14], [376, 15], [381, 35], [381, 37], [381, 38], [381, 39], [381, 40], [381, 41],
                      [381, 42], [381, 43], [381, 44], [381, 45], [381, 46], [381, 47], [381, 48], [381, 49],
                      [381, 50], [394, 14], [396, 4], [397, 1], [399, 1], [399, 14], [408, 26], [409, 3], [409, 4],
                      [410, 1], [416, 1], [416, 2], [420, 7], [422, 7], [431, 24], [437, 22], [452, 13], [465, 3],
                      [471, 56], [491, 1], [492, 2]]
  }
  PORTAL_SWITCH = 799
  SHUT_AFTER_CREDITS = { PORTAL_SWITCH => [[480, 1]] }
  ORAN_COPY = [504, 14, "A"]
  ORAN_GIVEN = [3, 14, "A"]
  YANTRA_MAP = 381
  YANTRA_TAKEN = [461, 45, 30]
  DOORS_MAP = 146
  DOORS_THRESHOLD = 3
  DOORS_BADGE = 5
  DOORS_SHUT = "Ya tienes la medalla de Belladona: los umbrales del bastión están cerrados."
  LIFT_MAZE_MAP = 476
  LIFT_MAZE_DOOR_MAP = 475
  LIFT_MAZE_SWITCHES = [789, 790, 791]
  TEXT = 101
  MOVE_ROUTE = 209
  STOP = 0
  STEP_BACK = 1
  PLAYER = -1

  NORMAL_DIFFICULTY = 0
  SET_STYLE = 1
  MODE_SWITCHES = { 109 => true, 110 => false, 111 => false, 319 => true, 320 => false,
                    321 => false, 322 => false, 323 => true, 666 => false, 698 => false }
  MODE_VARIABLES = { 103 => 1, 104 => 1 }

  @installed = false
  @settings = nil
  @settings_version = nil

  def self.log(message)
    if defined?(ZBridge)
      ZBridge.log("package #{message}")
    elsif defined?(System) && System.respond_to?(:puts)
      System.puts("[z package] #{message}")
    end
  rescue Exception
    nil
  end

  def self.log_exception(where, error)
    trace = (error.backtrace || [])[0, 8].join(" | ")
    log("exception in #{where}: #{error.class}: #{error.message} at #{trace}")
  end

  def self.settings
    @settings
  end

  def self.settings_version
    @settings_version
  end

  def self.use_settings(file)
    @settings = file["settings"]
    @settings_version = file["version"]
  end

  def self.scripts_loaded?
    Object.method_defined?(:mainFunctionDebug) || Object.private_method_defined?(:mainFunctionDebug)
  end

  def self.install
    return if @installed || !scripts_loaded?
    @installed = true
    ZConstants.install
    update_package
    check_pc
    read_settings
    write_replays
    add_abilities
    apply_official_data
    prepare_draw
    limit_evolutions
    give_items_effect
    correct_texts
    limit_random_pools
    find_machines
    bring_back_nests
    fight_story_bosses
    answer_battle_calls
    prepare_stones
    enforce_nuzlocke
    limit_captures
    respect_cancelled_swap
    hold_strong_party
    cap_levels
    close_events
    draw_fossils
    limit_digs
    hide_eggs
    force_nicknames
    hold_trades
    close_menus
    fit_move_text
    mark_selected_move
    autosave_after_events
    follow_shop_rules
    limit_wild_drops
    return_battle_items
    offer_gym_rewards
    roll_shinies
    hatch_fallen
    change_trainers
    sync_with_site
    mark_battles
    record_fights
    follow_site_settings
    take_admin_actions
    take_removed_items
    offer_submit
    draw_prison
    show_settings
    bring_companion
    tell_points_left
    show_official_looks
    install_hooks
    System.set_window_title(TITLE)
    log("v#{VERSION} installed, settings version #{@settings_version}")
  rescue Exception => error
    log_exception("install", error)
    ZUpdate.settle
    raise
  end

  def self.read_settings
    file = ZPackageJSON.decode(File.open(SETTINGS_FILE, "rb") { |io| io.read })
    raise ArgumentError, "no settings object" unless file.is_a?(Hash) && file["settings"].is_a?(Hash)
    raise ArgumentError, "no version" unless file["version"].is_a?(Integer)
    @settings = file["settings"]
    @settings_version = file["version"]
    log("settings version #{@settings_version} read from #{SETTINGS_FILE}: #{@settings.size} settings")
  rescue Exception => error
    log_exception("read settings", error)
    raise sprintf(SETTINGS_ERROR, SETTINGS_FILE, error.message)
  end

  def self.add_abilities
    ZAbilities.install
  rescue Exception => error
    log_exception("abilities", error)
    raise sprintf(ABILITIES_ERROR, error.message)
  end

  def self.apply_official_data
    ZOfficial.install
  rescue Exception => error
    log_exception("official data", error)
    raise sprintf(OFFICIAL_ERROR, error.message)
  end

  def self.prepare_draw
    ZDraw.install
  rescue Exception => error
    log_exception("draw", error)
    raise sprintf(DRAW_ERROR, error.message)
  end

  def self.limit_evolutions
    ZEvolution.install
  rescue Exception => error
    log_exception("evolutions", error)
    raise sprintf(EVOLUTION_ERROR, error.message)
  end

  def self.give_items_effect
    ZItems.install
  rescue Exception => error
    log_exception("items", error)
    raise sprintf(ITEMS_ERROR, error.message)
  end

  def self.correct_texts
    ZTexts.install
  rescue Exception => error
    log_exception("texts", error)
    raise sprintf(TEXTS_ERROR, error.message)
  end

  def self.limit_random_pools
    ZRandom.install
  rescue Exception => error
    log_exception("random pools", error)
    raise sprintf(RANDOM_ERROR, error.message)
  end

  def self.find_machines
    ZMoreMachines.install
    ZMachines.install
  rescue Exception => error
    log_exception("found TMs", error)
    raise sprintf(MACHINES_ERROR, error.message)
  end

  def self.bring_back_nests
    ZNests.install
  rescue Exception => error
    log_exception("nests", error)
    raise sprintf(NESTS_ERROR, error.message)
  end

  def self.fight_story_bosses
    ZBosses.install
  rescue Exception => error
    log_exception("story bosses", error)
    raise sprintf(BOSSES_ERROR, error.message)
  end

  def self.answer_battle_calls
    ZBattleCalls.install
  rescue Exception => error
    log_exception("battle calls", error)
    raise sprintf(BATTLE_CALLS_ERROR, error.message)
  end

  def self.prepare_stones
    ZStones.install
  rescue Exception => error
    log_exception("placed stones", error)
    raise sprintf(STONES_ERROR, error.message)
  end

  def self.enforce_nuzlocke
    ZNuzlocke.install
    ZGrey.install
  rescue Exception => error
    log_exception("nuzlocke", error)
    raise sprintf(NUZLOCKE_ERROR, error.message)
  end

  def self.limit_captures
    ZCaptures.install
  rescue Exception => error
    log_exception("captures", error)
    raise sprintf(CAPTURES_ERROR, error.message)
  end

  def self.respect_cancelled_swap
    ZReplacing.install
  rescue Exception => error
    log_exception("replacing", error)
    raise sprintf(REPLACING_ERROR, error.message)
  end

  def self.hold_strong_party
    ZStrong.install
  rescue Exception => error
    log_exception("strong party", error)
    raise sprintf(STRONG_ERROR, error.message)
  end

  def self.cap_levels
    ZLevelCaps.install
  rescue Exception => error
    log_exception("level caps", error)
    raise sprintf(LEVEL_CAPS_ERROR, error.message)
  end

  def self.close_events
    ZClosed.install
  rescue Exception => error
    log_exception("closed events", error)
    raise sprintf(CLOSED_ERROR, error.message)
  end

  def self.draw_fossils
    ZFossils.install
  rescue Exception => error
    log_exception("fossils", error)
    raise sprintf(FOSSILS_ERROR, error.message)
  end

  def self.limit_digs
    ZDigs.install
  rescue Exception => error
    log_exception("digs", error)
    raise sprintf(DIGS_ERROR, error.message)
  end

  def self.hide_eggs
    ZEggs.install
  rescue Exception => error
    log_exception("eggs", error)
    raise sprintf(EGGS_ERROR, error.message)
  end

  def self.force_nicknames
    ZNicknames.install
  rescue Exception => error
    log_exception("nicknames", error)
    raise sprintf(NICKNAMES_ERROR, error.message)
  end

  def self.hold_trades
    ZTrades.install
  rescue Exception => error
    log_exception("trades", error)
    raise sprintf(TRADES_ERROR, error.message)
  end

  def self.close_menus
    ZMenus.install
  rescue Exception => error
    log_exception("menus", error)
    raise sprintf(MENUS_ERROR, error.message)
  end

  def self.fit_move_text
    ZMoveText.install
  rescue Exception => error
    log_exception("move descriptions", error)
    raise sprintf(MOVE_TEXT_ERROR, error.message)
  end

  def self.mark_selected_move
    ZFightCursor.install
  rescue Exception => error
    log_exception("fight cursor", error)
    raise sprintf(FIGHT_CURSOR_ERROR, error.message)
  end

  def self.autosave_after_events
    ZAutosave.install
  rescue Exception => error
    log_exception("autosave", error)
    raise sprintf(AUTOSAVE_ERROR, error.message)
  end

  def self.follow_shop_rules
    ZShops.install
  rescue Exception => error
    log_exception("shops", error)
    raise sprintf(SHOPS_ERROR, error.message)
  end

  def self.limit_wild_drops
    ZDrops.install
  rescue Exception => error
    log_exception("wild drops", error)
    raise sprintf(DROPS_ERROR, error.message)
  end

  def self.return_battle_items
    ZBattleItems.install
  rescue Exception => error
    log_exception("battle items", error)
    raise sprintf(BATTLE_ITEMS_ERROR, error.message)
  end

  def self.offer_gym_rewards
    ZRewards.install
  rescue Exception => error
    log_exception("gym rewards", error)
    raise sprintf(REWARDS_ERROR, error.message)
  end

  def self.roll_shinies
    ZShinies.install
  rescue Exception => error
    log_exception("shinies", error)
    raise sprintf(SHINIES_ERROR, error.message)
  end

  def self.hatch_fallen
    ZFallen.install
  rescue Exception => error
    log_exception("fallen", error)
    raise sprintf(FALLEN_ERROR, error.message)
  end

  def self.change_trainers
    ZTrainers.install
    ZTrainerAI.install
  rescue Exception => error
    log_exception("trainers", error)
    raise sprintf(TRAINERS_ERROR, error.message)
  end

  def self.sync_with_site
    ZSync.install
  rescue Exception => error
    log_exception("sync", error)
    raise sprintf(SYNC_ERROR, error.message)
  end

  def self.mark_battles
    ZBattleMark.install
  rescue Exception => error
    log_exception("battle mark", error)
  end

  def self.write_replays
    ZReplays.install
  rescue Exception => error
    log_exception("replays", error)
  end

  def self.record_fights
    ZFights.install
  rescue Exception => error
    log_exception("fights", error)
  end

  def self.follow_site_settings
    ZSettings.install
  rescue Exception => error
    log_exception("site settings", error)
  end

  def self.update_package
    ZUpdate.install
  rescue Exception => error
    log_exception("package update", error)
  end

  def self.check_pc
    ZCheckup.install
  rescue Exception => error
    log_exception("checkup", error)
  end

  def self.take_admin_actions
    ZGifts.install
    ZActions.install
  rescue Exception => error
    log_exception("admin actions", error)
  end

  def self.take_removed_items
    ZRemoved.install
  rescue Exception => error
    log_exception("removed items", error)
  end

  def self.offer_submit
    ZSubmit.install
  rescue Exception => error
    log_exception("submit", error)
    raise sprintf(SUBMIT_ERROR, error.message)
  end

  def self.draw_prison
    ZPrison.install
  rescue Exception => error
    log_exception("prison", error)
    raise sprintf(PRISON_ERROR, error.message)
  end

  def self.show_settings
    ZOptions.install
  rescue Exception => error
    log_exception("options section", error)
  end

  def self.bring_companion
    ZCompanion.install
  rescue Exception => error
    log_exception("companion install", error)
  end

  def self.tell_points_left
    ZPointsLeft.install
  rescue Exception => error
    log_exception("points left install", error)
  end

  def self.show_official_looks
    ZSprites.install
  rescue Exception => error
    log_exception("official looks install", error)
  end

  def self.applied?
    !!($PokemonGlobal && $PokemonGlobal.z_package_version)
  end

  def self.intro_menus?(event_id, parameters)
    $game_map && $game_map.map_id == INTRO_MAP && event_id == INTRO_EVENT &&
      parameters[1] == INTRO_MENU_PICTURE && !applied?
  end

  def self.carriage_menu?(event_id, parameters)
    $game_map && $game_map.map_id == CARRIAGE_MAP && event_id == CARRIAGE_EVENT &&
      parameters == CARRIAGE_RANDOM_MENU && applied?
  end

  def self.shut?(event, switch)
    return false unless applied?
    place = [event.map_id, event.id]
    shut = SHUT_EVENTS[switch]
    return true if shut && shut.include?(place)
    after = SHUT_AFTER_CREDITS[switch]
    after && after.include?(place) && beaten? ? true : false
  end

  def self.self_switch(key, own)
    return own if own || key != ORAN_COPY || !applied?
    $game_self_switches[ORAN_GIVEN] ? true : false
  end

  def self.beaten?
    $game_switches && $game_switches[BEATEN_SWITCH] ? true : false
  end

  def self.fly_target(target)
    return target unless applied? && beaten? && target.is_a?(Array)
    target[0] == YANTRA_MAP && $game_switches[CHALLENGES_SWITCH] ? YANTRA_TAKEN.dup : target
  end

  def self.doors_shut?(map_id, event_id)
    applied? && map_id == DOORS_MAP && event_id == DOORS_THRESHOLD && $Trainer && $Trainer.badges[DOORS_BADGE] ? true : false
  end

  def self.doors_list
    route = RPG::MoveRoute.new
    route.repeat = false
    route.skippable = false
    route.list = [RPG::MoveCommand.new(STEP_BACK), RPG::MoveCommand.new(STOP)]
    [RPG::EventCommand.new(TEXT, 0, [_INTL(DOORS_SHUT)]), RPG::EventCommand.new(MOVE_ROUTE, 0, [PLAYER, route]),
     RPG::EventCommand.new(STOP, 0, [])]
  end

  def self.event_list(list, event_id, map_id)
    return list unless list.is_a?(Array) && doors_shut?(map_id || ($game_map && $game_map.map_id), event_id)
    log("gym 6's doors shut: badge 6 held")
    doors_list
  end

  def self.map_changing(from, to)
    return unless applied? && from != to
    clear_escape(from, to)
    reset_lift_maze if from == LIFT_MAZE_DOOR_MAP && to == LIFT_MAZE_MAP
  rescue Exception => error
    log_exception("map change", error)
  end

  def self.clear_escape(from, to)
    escape = $PokemonGlobal.escapePoint
    return unless escape.is_a?(Array) && !escape.empty? && escape[0] != from && pbGetMetadata(to, MetadataOutdoor)
    $PokemonGlobal.escapePoint = []
    log("escape point to map #{escape[0]} cleared: map #{from} left for outdoor map #{to}")
  end

  def self.reset_lift_maze
    on = LIFT_MAZE_SWITCHES.select { |id| $game_switches[id] }
    return if on.empty?
    LIFT_MAZE_SWITCHES.each { |id| $game_switches[id] = false }
    log("lift maze reset from its door: switches #{on.join(', ')} off")
  end

  def self.transfer_busy?
    $game_temp.player_transferring || $game_temp.message_window_showing || $game_temp.transition_processing
  end

  def self.set_up_new_game
    $PokemonSystem.difficulty = NORMAL_DIFFICULTY
    $PokemonSystem.battlestyle = SET_STYLE
    $PokemonGlobal.nuzlocke = false
    MODE_SWITCHES.each { |id, value| $game_switches[id] = value }
    MODE_VARIABLES.each { |id, value| $game_variables[id] = value }
    INTRO_PICTURES.each { |number| $game_screen.pictures[number].erase }
    $game_screen.start_tone_change(Tone.new(0, 0, 0, 0), 0)
    $PokemonGlobal.z_package_version = VERSION
    $PokemonGlobal.z_draw_seed = ZDraw.new_seed
    $PokemonGlobal.z_draw_wild = {}
    $PokemonGlobal.z_placed_stones = ZStones.new_game_roll
    $PokemonGlobal.z_deaths = 0
    $PokemonGlobal.z_credits = false
    $PokemonGlobal.z_submitted = false
    $PokemonGlobal.z_prison = false
    $PokemonGlobal.z_prison_picks = nil
    $PokemonGlobal.z_encounters = {}
    $PokemonGlobal.z_captures_started = false
    $PokemonGlobal.z_challenge_due = false
    $PokemonGlobal.z_gym_rewards = {}
    $PokemonGlobal.z_gym_fights = {}
    $PokemonGlobal.z_league_won = {}
    $PokemonGlobal.z_league_rewards = {}
    $PokemonGlobal.z_shinies = 0
    $PokemonGlobal.z_shiny_badges = 0
    $PokemonGlobal.z_egg_drought = 0
    $PokemonGlobal.z_shiny_eggs_owed = 0
    $PokemonGlobal.z_shiny_eggs_given = 0
    $PokemonGlobal.z_fallen_eggs = []
    $PokemonGlobal.z_beaten = {}
    log("new game set up: difficulty #{$PokemonSystem.difficulty}, nuzlocke #{$PokemonGlobal.nuzlocke}, " \
        "battle style #{$PokemonSystem.battlestyle}, mark #{$PokemonGlobal.z_package_version}, " \
        "draw seed #{$PokemonGlobal.z_draw_seed}, deaths #{$PokemonGlobal.z_deaths}")
  rescue Exception => error
    log_exception("new game setup", error)
    raise
  end

  def self.enable_randomizer
    return if random_enabled?
    enable_random
    log("randomizer on: progressive #{$PokemonGlobal.progressive_random}, semi-random #{semi_random_mode?}, " \
        "starters #{RandomizedChallenge::STATERS_VARIABLES.map { |id| $game_variables[id] }.inspect}")
  rescue Exception => error
    log_exception("randomizer", error)
    raise
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_package_version)
    Events.onMapChanging += proc { |_sender, e| ZPackage.map_changing($game_map ? $game_map.map_id : 0, e[0]) }
    PokemonSystem.class_eval do
      def battlestyle
        ZPackage::SET_STYLE
      end

      def battlestyle=(_value)
        @battlestyle = ZPackage::SET_STYLE
      end
    end
    Interpreter.class_eval do
      alias_method :z_package_setup, :setup
      def setup(list, event_id, map_id = nil)
        z_package_setup(ZPackage.event_list(list, event_id, map_id), event_id, map_id)
      end

      alias_method :z_package_command_231, :command_231
      def command_231
        return z_package_command_231 unless ZPackage.intro_menus?(@event_id, @parameters)
        return false if ZPackage.transfer_busy?
        ZPackage.set_up_new_game
        @index = @list.index { |command| command.code == 121 && command.parameters == ZPackage::INTRO_MENU_END }
        @parameters = ZPackage::INTRO_TRANSFER.dup
        command_201
      end

      alias_method :z_package_command_111, :command_111
      def command_111
        return z_package_command_111 unless ZPackage.carriage_menu?(@event_id, @parameters)
        ZPackage.enable_randomizer
        ZPackage.log("carriage random menu skipped")
        @parameters = [ZPackage::CARRIAGE_RANDOM_END]
        command_119
      end
    end
    Game_Event.class_eval do
      alias_method :z_package_switch_on, :switchIsOn?
      def switchIsOn?(id)
        return false if ZPackage.shut?(self, id)
        z_package_switch_on(id)
      end
    end
    Game_SelfSwitches.class_eval do
      alias_method :z_package_self_switch, :[]
      def [](key)
        ZPackage.self_switch(key, z_package_self_switch(key))
      end
    end
    PokemonRegionMap.class_eval do
      alias_method :z_package_fly, :pbStartFlyScreen
      def pbStartFlyScreen
        return z_package_fly unless ZPackage.applied? && ZPackage.beaten?
        @scene.pbStartScene(false, 1)
        target = @scene.pbMapScene(1)
        @scene.pbEndScene
        ZPackage.fly_target(target)
      end
    end
  end
end

module Graphics
  class << self
    alias_method :z_package_update, :update
    def update(*args)
      ZPackage.install
      ZUpdate.update
      z_package_update(*args)
    end
  end
end
