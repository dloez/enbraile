module ZSync
  PLAYER_FILE = "z_player.json"
  SYNC_PATH = "/api/series/%d/sync"
  MILESTONE_PATH = "/api/series/%d/sync/milestone"
  SUBMIT_PATH = "/api/series/%d/sync/submit"
  GYM_KIND = "gym"
  EVOLUTION_KIND = "evolution"
  HATCH_KIND = "hatch"
  CHOICE_KIND = "choice"
  TRADE_KIND = "trade"
  RECEIVED_KIND = "received"
  STARTER = "starter"
  PRISON = "prison"
  MILESTONE_KINDS = [GYM_KIND, "arma"]
  CREDITS = "credits"
  AFTER_CREDITS = %w(revive giftItem giftPokemon giftEgg teamChange unapplied wipe)
  LISTEN_SECONDS = 300
  CHECKPOINT_TRAINER = "CINTIA"
  PARTY_VARIABLE = 172
  MILESTONE_MOST_BYTES = 8 * 1024 * 1024
  KEY_HEADER = "X-Z-Key"
  SIGNATURE_HEADER = "X-Z-Signature"
  MOST_EVENTS = 500
  MOST_REPLAY_BYTES = 1_000_000
  SELF_SWITCH = /\A[A-Z]\z/
  SAFE_INTEGER = 9_007_199_254_740_991
  CREATED_PARTY = 0
  TEXT_MOST = 60
  OUTSIDE_BATTLE = "Fuera de combate"
  EGG_REWARD = "Huevo"
  NAME_SIGNS = { "NIDORANfE" => "♀", "NIDORANmA" => "♂" }
  REWARD_NAMES_MOST = 4
  CURL = "curl.exe"
  CSCRIPT = "cscript.exe"
  CURL_SECONDS = 60
  GIVE_UP_SECONDS = 120
  RETRY_SECONDS = [15, 30, 60, 120, 300]
  WIPED_OUT_SECONDS = 60
  OUTDATED_SECONDS = 300
  OUTDATED_NOTICE = "El sitio ya no acepta esta versión del juego (v%d; la mínima es la v%d). " \
                    "Reinicia el juego para actualizarlo: lo que juegues hasta entonces se enviará después."
  OUTSIDE_LOCKE = [["ALCA1", 0], ["HOMBREDELSACO", 1]]
  OUTSIDE_LOCKE_WILD = [[502, 4]]
  LEAGUE_FIGHTS = %w(ALTOMANDOF1 ALTOMANDOF2 ALTOMANDOF3 ALTOMANDOF4 MALVOFINAL ALCAFINAL1 ALCAFINAL2 ALCAFINAL3)
  FIRST_BLOCK = 5
  GUARD_MAP = 486
  GUARD_EVENT = 6
  LEAGUE_MAP = 488
  GAME_BEATEN = 800
  CREATE_NO_WINDOW = 0x08000000
  WAIT_TIMEOUT = 258
  HMAC_FLAG = 8
  UTF8 = 65001
  REPLACE_AND_WAIT = 9
  REPLACE_TRIES = 15
  REPLACE_PAUSE = 0.02
  MILESTONE_START = "{\"event\":"
  GYM_START = "{\"file\":"
  CLIENT_SCRIPT = <<-JS
var a = WScript.Arguments;
try {
  var post = a(3) != "-";
  var request = new ActiveXObject("WinHttp.WinHttpRequest.5.1");
  request.SetTimeouts(#{CURL_SECONDS * 1000}, #{CURL_SECONDS * 1000}, #{CURL_SECONDS * 1000}, #{CURL_SECONDS * 1000});
  request.Open(post ? "POST" : "GET", a(0), false);
  request.SetRequestHeader("#{KEY_HEADER}", a(1));
  request.SetRequestHeader("#{SIGNATURE_HEADER}", a(2));
  if (post) {
    var body = new ActiveXObject("ADODB.Stream");
    body.Type = 1;
    body.Open();
    body.LoadFromFile(a(3));
    var bytes = body.Read();
    body.Close();
    request.SetRequestHeader("Content-Type", "application/json");
    request.Send(bytes);
  } else {
    request.Send();
  }
  if (request.Status != 200) WScript.Quit(2);
  var answer = new ActiveXObject("ADODB.Stream");
  answer.Type = 1;
  answer.Open();
  answer.Write(request.ResponseBody);
  answer.SaveToFile(a(4), 2);
  answer.Close();
  if (a(5) != "-") {
    var headers = new ActiveXObject("Scripting.FileSystemObject").CreateTextFile(a(5), true);
    headers.Write(request.GetAllResponseHeaders());
    headers.Close();
  }
  WScript.Quit(0);
} catch (error) {
  WScript.Quit(1);
}
  JS

  @apis = {}
  @player = nil
  @pending = []
  @pending_game = nil
  @taken_up = nil
  @outbox = nil
  @outbox_path = nil
  @milestones = nil
  @milestones_path = nil
  @milestone_answers = []
  @milestone_failures = 0
  @milestone_retry_frame = 0
  @submit = nil
  @sealing = false
  @sealed = nil
  @copy = nil
  @submitted = nil
  @listened = nil
  @battle = nil
  @upload = nil
  @due = false
  @retry_frame = 0
  @wiped_out_frame = 0
  @failures = 0
  @uploads = 0
  @refusals = 0
  @outdated = nil
  @outdated_notice = false
  @outdated_noticed = false
  @finished = false
  @answers = []
  @client = nil
  @showdown = {}
  @names = {}
  @move_ids = nil
  @ability_ids = nil
  @state_text = nil
  @state_game = nil
  @state_at = nil
  @holding = nil
  @compatible = {}
  @compatible_source = []

  class << self
    attr_accessor :client, :copy
    attr_reader :player, :pending, :uploads, :answers, :failures, :upload, :due, :refusals, :outdated, :finished,
                :milestone_answers
  end

  def self.install
    ZOfficialData::SHOWDOWN_SPECIES.each { |name, form, id, suffix| @showdown[[name, form]] = [id, suffix] }
    read_player
    install_hooks
    ZPackage.log("sync ready: #{@player ? "series #{@player['series']} at #{@player['site']}" : "off, no #{PLAYER_FILE}"}")
  end

  def self.read_player
    @player = nil
    return unless File.exist?(PLAYER_FILE)
    file = ZPackageJSON.decode(File.open(PLAYER_FILE, "rb") { |io| io.read })
    unless file.is_a?(Hash) && file["site"].is_a?(String) && file["series"].is_a?(Integer) &&
           file["id"].is_a?(String) && file["key"].is_a?(String)
      raise ArgumentError, "#{PLAYER_FILE} is not { site, series, id, key }"
    end
    @player = file
    @failures = 0
    @retry_frame = 0
    @milestone_failures = 0
    @milestone_retry_frame = 0
    @outdated = nil
    @outdated_notice = false
    @outdated_noticed = false
    @finished = false
    @submitted = nil
  end

  def self.on?
    ZPackage.applied?
  end

  def self.api(dll, name, args, ret)
    @apis[[dll, name]] ||= Win32API.new(dll, name, args, ret)
  end

  def self.clock
    Time.now.to_i
  end

  def self.now
    time = clock
    return time unless $PokemonGlobal
    last = $PokemonGlobal.z_sync_clock
    time = last if last.is_a?(Integer) && last > time
    $PokemonGlobal.z_sync_clock = time
  end

  def self.map_id
    $game_map ? $game_map.map_id : 0
  end

  def self.text(value)
    codes = ZPackageJSON.trimmed(value)
    codes.empty? ? "?" : codes[0, TEXT_MOST].pack("U*")
  end

  def self.map_name(map = map_id)
    text(pbGetMapNameFromId(map))
  rescue Exception
    "Mapa #{map}"
  end

  def self.constant(mod, value)
    @names[[mod, value]] ||= begin
      getConstantName(mod, value)
    rescue Exception
      value.to_s
    end
  end

  def self.showdown(pokemon)
    name = constant(PBSpecies, pokemon.species)
    @showdown[[name, pokemon.form]] || @showdown[[name, 0]] || [name.downcase.gsub(/[^a-z0-9]/, ""), ""]
  end

  def self.species_name(pokemon)
    name = constant(PBSpecies, pokemon.species)
    suffix = (@showdown[[name, pokemon.form]] || [nil, ""])[1]
    text(PBSpecies.getName(pokemon.species) + NAME_SIGNS.fetch(name, "") + (suffix.empty? ? "" : "-#{suffix}"))
  end

  def self.living_team
    $Trainer.party.reject { |pokemon| pokemon.nil? || pokemon.isEgg? || ZNuzlocke.dead?(pokemon) }
  end

  def self.held_party
    held = ZNuzlocke.in_prison? ? $game_variables[PARTY_VARIABLE] : nil
    held.is_a?(Array) ? held.compact : nil
  end

  def self.party_members
    held_party || $Trainer.party.compact
  end

  def self.all_pokemon
    held = held_party
    found = (held || $Trainer.party.compact).dup
    $Trainer.party.compact.each { |pokemon| found.push(pokemon) } if held
    storage = $PokemonStorage
    storage.maxBoxes.times do |box|
      storage.maxPokemon(box).times do |slot|
        pokemon = storage[box, slot]
        found.push(pokemon) if pokemon
      end
    end
    found.reject { |pokemon| pokemon.isEgg? }
  end

  def self.next_id
    count = ($PokemonGlobal.z_sync_events || 0) + 1
    $PokemonGlobal.z_sync_events = count
    "#{count}-#{clock.to_s(36)}"
  end

  def self.event(kind, data)
    return unless on? && @player
    return if run_over? && !AFTER_CREDITS.include?(kind)
    take_up_unsent
    drop_pending unless @pending_game.equal?($PokemonGlobal)
    @pending_game = $PokemonGlobal
    entry = { "id" => next_id, "kind" => kind, "at" => now, "data" => data }
    @pending.push(entry)
    unsent.push(entry)
    ZPackage.log("sync event #{entry['id']} #{kind}: #{ZPackageJSON.encode(data)}")
    entry
  rescue Exception => error
    ZPackage.log_exception("sync event #{kind}", error)
    nil
  end

  def self.unsent
    $PokemonGlobal.z_sync_unsent ||= []
  end

  def self.forget_unsent(entries)
    ids = entries.map { |entry| entry["id"] }
    unsent.delete_if { |entry| ids.include?(entry["id"]) }
  end

  def self.take_up_unsent
    return if @taken_up.equal?($PokemonGlobal)
    @taken_up = $PokemonGlobal
    return if unsent.empty?
    waiting = outbox.map { |entry| entry["id"] }
    missing = unsent.reject { |entry| waiting.include?(entry["id"]) }
    return if missing.empty?
    return forget_unsent(missing) if File.exist?(outbox_file) && taken_save == this_save
    @pending = missing
    @pending_game = $PokemonGlobal
    ZAutosave.event(ZAutosave::UNSENT)
    ZPackage.log("sync #{missing.size} events of the save taken up again, the outbox never took this save: " \
                 "#{missing.map { |entry| entry['id'] }.join(', ')}")
  end

  def self.this_save
    { "game" => $PokemonGlobal.z_draw_seed, "saves" => $game_system.save_count }
  end

  def self.taken_save
    return nil unless File.exist?(taken_file)
    ZPackageJSON.decode(File.open(taken_file, "rb") { |io| io.read })
  rescue StandardError => error
    ZPackage.log_exception("sync taken save", error)
    nil
  end

  def self.write_taken
    write(taken_file, ZPackageJSON.encode(this_save))
  end

  def self.slot_saved
    write_taken if on? && @player && @pending.empty? && @taken_up.equal?($PokemonGlobal)
  rescue StandardError => error
    ZPackage.log_exception("sync slot saved", error)
  end

  def self.report(entry)
    return false if @finished || run_over?
    take_up_unsent
    outbox.push(entry) unless outbox.any? { |held| held["id"] == entry["id"] }
    write_outbox
    ZPackage.log("sync event #{entry['id']} #{entry['kind']}, into the outbox: #{ZPackageJSON.encode(entry['data'])}")
    true
  end

  def self.past_credits?
    $PokemonGlobal.z_credits == true
  end

  def self.submitted?
    $PokemonGlobal.z_submitted == true
  end

  def self.run_over?
    past_credits? || submitted?
  end

  def self.held_by_site?
    !@submitted.nil? && @submitted.equal?($PokemonGlobal)
  end

  def self.captured(pokemon)
    event("capture", "species" => species_name(pokemon), "nickname" => text(pokemon.name), "level" => pokemon.level,
                     "map" => map_name, "pc" => all_pokemon.size, "personalId" => pokemon.personalID)
  end

  def self.foe
    battle = @battle
    return OUTSIDE_BATTLE unless battle
    if battle.opponent
      trainer = battle.opponent.is_a?(Array) ? battle.opponent[0] : battle.opponent
      return text(trainer.fullname)
    end
    wild = battle.party2.compact.find { |pokemon| !pokemon.isEgg? }
    wild ? species_name(wild) : OUTSIDE_BATTLE
  end

  def self.died(pokemon)
    entry = event("death", "species" => species_name(pokemon), "nickname" => text(pokemon.name), "level" => pokemon.level,
                           "foe" => foe, "map" => map_name, "personalId" => pokemon.personalID)
    ZFights.died(battle, entry)
  end

  def self.shiny(pokemon, hatched = false, another = false)
    data = { "species" => species_name(pokemon), "map" => map_name, "personalId" => pokemon.personalID }
    data["hatched"] = true if hatched
    data["another"] = true if another
    event("shiny", data)
  end

  def self.hatched(pokemon, another)
    return if pokemon.isShiny?
    data = { "species" => species_name(pokemon), "nickname" => text(pokemon.name), "level" => pokemon.level,
             "map" => map_name, "personalId" => pokemon.personalID }
    data["another"] = true if another
    event(HATCH_KIND, data)
  end

  def self.evolved(pokemon, from)
    event(EVOLUTION_KIND, "species" => species_name(pokemon), "from" => from, "nickname" => text(pokemon.name),
                          "level" => pokemon.level, "map" => map_name, "personalId" => pokemon.personalID)
  end

  def self.trade_side(pokemon)
    data = { "species" => species_name(pokemon), "nickname" => text(pokemon.name), "level" => pokemon.level }
    data["shiny"] = true if pokemon.isShiny?
    data
  end

  def self.traded(given, got, trader)
    data = trade_side(got)
    data["gave"] = trade_side(given)
    data["trader"] = text(trader) if trader
    data["map"] = map_name
    data["personalId"] = got.personalID
    event(TRADE_KIND, data)
  end

  def self.received(pokemon, fossil)
    data = trade_side(pokemon)
    data["fossil"] = true if fossil
    data["map"] = map_name
    data["personalId"] = pokemon.personalID
    event(RECEIVED_KIND, data)
  end

  def self.chose(place, options, chosen, pokemon)
    event(CHOICE_KIND, "place" => place, "options" => options.map { |species| text(PBSpecies.getName(species)) },
                       "chosen" => chosen, "nickname" => text(pokemon.name), "level" => pokemon.level,
                       "map" => map_name, "personalId" => pokemon.personalID)
  end

  def self.starter(pokemon)
    return if $PokemonGlobal.z_sync_starter || all_pokemon.size != 1
    options = RandomizedChallenge::STATERS_VARIABLES.map { |id| $game_variables[id] }
    chosen = options.index(pokemon.species)
    return unless chosen
    $PokemonGlobal.z_sync_starter = true
    chose(STARTER, options, chosen, pokemon)
    ZAutosave.event(ZAutosave::STARTER)
    true
  end

  def self.reward_names(granted)
    names = []
    granted.each do |part|
      next unless part.is_a?(Array)
      case part[0]
      when ZRewards::EGG then names.push(EGG_REWARD)
      when ZRewards::MEGA_STONE, ZRewards::MINT, ZRewards::TM, ZRewards::ITEM
        names.push(constant(PBItems, part[1])) if part[1]
      end
    end
    names.first(REWARD_NAMES_MOST)
  end

  def self.gym(badge, granted)
    team = living_team
    data = { "badge" => badge, "rewards" => reward_names(granted),
             "team" => team.map { |pokemon| species_name(pokemon) }, "teamIds" => personal_ids(team) }
    event(GYM_KIND, data.merge(ZFights.take(badge)))
  end

  def self.personal_ids(pokemon_list)
    pokemon_list.map { |pokemon| pokemon.personalID }
  end

  def self.living_party
    $Trainer.party.compact.reject { |pokemon| pokemon.isEgg? }
  end

  def self.mega_stone(item)
    row = ZOfficialData::MEGA_STONES.find { |stone, _species, _form| ZOfficial.constant(PBItems, stone) == item }
    return unless row
    species = ZOfficial.constant(PBSpecies, row[1])
    owned = all_pokemon.any? { |pokemon| pokemon.species == species && !ZNuzlocke.dead?(pokemon) }
    event("mega", "stone" => constant(PBItems, item), "species" => text(PBSpecies.getName(species)),
                  "owned" => owned, "map" => map_name)
  end

  def self.blackout(battle, decision, league = false)
    party = living_party
    data = { "where" => map_name, "party" => party.map { |pokemon| species_name(pokemon) }, "partyIds" => personal_ids(party) }
    data["league"] = true if league
    event("blackout", data.merge(ZFights.lost(battle, decision)))
  end

  def self.league_fight(battle)
    return nil unless battle.opponent
    opponents = battle.opponent.is_a?(Array) ? battle.opponent : [battle.opponent]
    opponents.compact.each do |trainer|
      type = trainer.respond_to?(:z_sync_trainer) && trainer.z_sync_trainer ? trainer.z_sync_trainer[0] : nil
      index = LEAGUE_FIGHTS.index(type)
      return index + 1 if index
    end
    nil
  end

  def self.battle
    @battle
  end

  def self.place(battle)
    battle.z_sync_from = [map_id, ZDraw.event_id]
  end

  def self.outside_locke?(battle)
    return false unless battle
    return OUTSIDE_LOCKE_WILD.include?(battle.z_sync_from) unless battle.opponent
    opponents = battle.opponent.is_a?(Array) ? battle.opponent : [battle.opponent]
    opponents.compact.any? do |trainer|
      trainer.respond_to?(:z_sync_trainer) && trainer.z_sync_trainer &&
        OUTSIDE_LOCKE.include?([trainer.z_sync_trainer[0], trainer.z_sync_trainer[2]])
    end
  end

  def self.fight_on
    @battle && !run_over? ? league_fight(@battle) : nil
  end

  def self.league(fight, won)
    event("league", "fight" => fight, "block" => fight <= FIRST_BLOCK ? 1 : 2, "won" => won, "map" => map_name)
  end

  def self.battled(battle, decision)
    fight = on? ? league_fight(battle) : nil
    ZRewards.fight_won(fight) if fight && decision == ZAutosave::WON
    league(fight, decision == ZAutosave::WON) if fight && (decision == ZAutosave::WON || ZAutosave.lost?(decision))
    beaten(battle) if decision == ZAutosave::WON && battle.opponent
    return unless ZAutosave.lost?(decision) && on?
    free = ZNuzlocke.uncounted(battle)
    free ? ZPackage.log("blackout #{free} not counted") : blackout(battle, decision, !fight.nil?)
  rescue Exception => error
    ZPackage.log_exception("sync battle end", error)
  end

  def self.entered_league
    ZAutosave.event(ZAutosave::LEAGUE_ENTERED)
    event("arma", "team" => living_team.map { |pokemon| species_name(pokemon) })
  rescue Exception => error
    ZPackage.log_exception("sync league entered", error)
  ensure
    $PokemonGlobal.z_arma = true if on?
  end

  def self.entered_league?
    $PokemonGlobal.z_arma == true
  end

  def self.transferred(map, event_id, moved)
    entered_league if moved && map == GUARD_MAP && event_id == GUARD_EVENT && $game_temp.player_new_map_id == LEAGUE_MAP
  rescue Exception => error
    ZPackage.log_exception("sync transfer", error)
  end

  def self.game_beaten
    return if submitted?
    ZAutosave.event(ZAutosave::CREDITS)
    team = living_team
    event(CREDITS, "team" => team.map { |pokemon| species_name(pokemon) }, "teamIds" => personal_ids(team))
  rescue Exception => error
    ZPackage.log_exception("sync credits", error)
  ensure
    $PokemonGlobal.z_credits = true if on? && !submitted?
  end

  def self.trainer_loaded(trainer, trainerid, name, partyid)
    return unless trainer.is_a?(Array) && trainer[0].is_a?(PokeBattle_Trainer)
    type = trainerid.is_a?(Integer) ? constant(PBTrainers, trainerid) : trainerid.to_s
    trainer[0].z_sync_trainer = [type, name.to_s, partyid.to_i, map_id, ZDraw.event_id]
  rescue Exception => error
    ZPackage.log_exception("sync trainer loaded", error)
  end

  def self.beaten(battle)
    return unless on? && @player
    opponents = battle.opponent.is_a?(Array) ? battle.opponent : [battle.opponent]
    opponents.compact.each do |trainer|
      type, name, party, map, started = trainer.z_sync_trainer
      if type
        data = { "type" => type, "name" => text(name), "party" => party, "map" => map_name }
        data["mapId"] = map if map.is_a?(Integer) && map > 0
        data["eventId"] = started if started.is_a?(Integer) && started > 0
        event("trainer", data)
      else
        ZPackage.log("sync trainer beaten not loaded by pbLoadTrainer or createTrainer: #{text(trainer.fullname)}")
      end
    end
  rescue Exception => error
    ZPackage.log_exception("sync trainer beaten", error)
  end

  def self.wiped
    party = living_party
    event("wipe", "map" => map_name, "party" => party.map { |pokemon| species_name(pokemon) }, "partyIds" => personal_ids(party))
  end

  def self.revived(action, pokemon)
    event("revive", "action" => action, "species" => species_name(pokemon), "nickname" => text(pokemon.name),
                    "level" => pokemon.level, "personalId" => pokemon.personalID)
  end

  def self.gifted_item(action, item, count)
    event("giftItem", "action" => action, "item" => constant(PBItems, item), "name" => text(PBItems.getName(item)),
                      "count" => count)
  end

  def self.gifted_pokemon(action, pokemon, sent)
    event("giftPokemon", "action" => action, "species" => species_name(pokemon), "nickname" => text(pokemon.name),
                         "level" => pokemon.level, "shiny" => pokemon.isShiny? ? true : false, "pc" => sent,
                         "personalId" => pokemon.personalID)
  end

  def self.gifted_egg(action)
    event("giftEgg", "action" => action)
  end

  def self.battling(battle)
    outer = @battle
    @battle = battle
    begin
      yield
    ensure
      @battle = outer
    end
  end

  def self.spread(values)
    return nil unless values.is_a?(Array) && values.size >= 6
    { "hp" => values[0], "atk" => values[1], "def" => values[2], "spa" => values[4], "spd" => values[5], "spe" => values[3] }
  end

  def self.type_name(type)
    constant(PBTypes, type).capitalize
  end

  def self.showdown_table(mod, rows)
    table = {}
    rows.each do |name, id|
      value = getConst(mod, name)
      table[value] = id if value.is_a?(Integer)
    end
    table
  end

  def self.move_id(move)
    @move_ids ||= showdown_table(PBMoves, ZOfficialData::SHOWDOWN_MOVES)
    @move_ids[move]
  end

  def self.ability_id(ability)
    @ability_ids ||= showdown_table(PBAbilities, ZOfficialData::SHOWDOWN_ABILITIES)
    @ability_ids[ability]
  end

  def self.stone_id(item)
    @stone_ids ||= showdown_table(PBItems, ZOfficialData::SHOWDOWN_STONES)
    @stone_ids[item]
  end

  def self.move_ids(moves)
    found = []
    moves.each do |move|
      id = move_id(move)
      found.push(id) if id && !found.include?(id)
    end
    found
  end

  def self.abilities(pokemon)
    base = []
    hidden = []
    pokemon.getAbilityList.each do |ability, index|
      id = ability_id(ability)
      return nil unless id
      list = index.to_i >= 2 ? hidden : base
      list.push(id) unless list.include?(id)
    end
    { "base" => base, "hidden" => hidden }
  rescue Exception
    nil
  end

  def self.learnset(pokemon)
    moves = []
    (pokemon.firstmoves || []).each { |move| moves.push(move) }
    levels = {}
    pokemon.getMoveList.each do |level, move|
      moves.push(move)
      id = move_id(move)
      levels[id] = level if id && level.is_a?(Integer) && !(levels[id] && levels[id] <= level)
    end
    [move_ids(moves), levels]
  end

  def self.compatibility
    source = [$PokemonGlobal, $PokemonGlobal.tm_compatibility_random, random_enabled?, random_tm_compat_on?,
              semi_random_mode?]
    same = source.size == @compatible_source.size && source.zip(@compatible_source).all? { |now, was| now.equal?(was) }
    @compatible = {} unless same
    @compatible_source = source
    @compatible
  end

  def self.machine_moves(pokemon, machines, relearner, current, rolled)
    key = [pokemon.species, pokemon.form]
    compatible = (rolled[key] ||= {})
    found = []
    machines.each do |move|
      compatible[move] = pokemon.isCompatibleWithMove?(move) ? true : false unless compatible.has_key?(move)
      id = move_id(move)
      next if id.nil? || relearner.include?(id) || found.include?(id)
      found.push(id) if current.include?(id) || compatible[move]
    end
    found
  end

  def self.sheet_item(item, pocket)
    { "item" => constant(PBItems, item), "showdown" => stone_id(item), "pocket" => pocket }
  end

  def self.held_item(pokemon)
    item = pokemon.item
    return nil unless item.is_a?(Integer) && item > 0
    sheet_item(item, pbGetPocket(item))
  end

  def self.stones_owned
    owned = {}
    $PokemonBag.pockets.each_with_index do |pocket, index|
      next unless pocket.is_a?(Array) && index > 0
      pocket.each { |item, quantity| owned[item] = true if stone_id(item) && quantity && quantity > 0 }
    end
    [party_members, all_pokemon].each do |group|
      group.each { |pokemon| owned[pokemon.item] = true if stone_id(pokemon.item) }
    end
    owned
  end

  def self.mega_rows(species)
    @mega_rows ||= begin
      rows = {}
      ZOfficialData::MEGA_STONES.each do |name, held, form|
        stone = ZOfficial.constant(PBItems, name)
        (rows[ZOfficial.constant(PBSpecies, held)] ||= []).push([name, stone, form])
      end
      rows
    end
    @mega_rows[species] || []
  end

  def self.megas(pokemon, stones)
    found = []
    mega_rows(pokemon.species).each do |name, stone, form|
      next unless stones[stone]
      mega = pokemon.dup
      mega.instance_variable_set(:@item, stone)
      mega.instance_variable_set(:@form, form)
      ability = ability_id(mega.ability)
      found.push("stone" => name, "showdown" => stone_id(stone), "ability" => ability) if ability
    end
    found
  end

  def self.other_forms(species)
    @forms ||= begin
      found = {}
      ZOfficialData::DRAWS.each do |name, form, total, _last|
        (found[ZOfficial.constant(PBSpecies, name)] ||= []).push([form, total])
      end
      found
    end
    @forms[species] || []
  end

  def self.forms(pokemon)
    found = []
    other_forms(pokemon.species).each do |form, total|
      next if form == pokemon.form || total > ZStrong.top
      other = pokemon.dup
      other.instance_variable_set(:@item, 0)
      other.instance_variable_set(:@form, form)
      next unless other.form == form
      ability = ability_id(other.ability)
      found.push("species" => showdown(other)[0], "ability" => ability, "abilities" => abilities(other)) if ability
    end
    found
  end

  def self.sheet_pokemon(pokemon, machines = [], rolled = {}, stones = {})
    id, _suffix = showdown(pokemon)
    current = move_ids(pokemon.moves.select { |move| move && move.id > 0 }.map { |move| move.id })
    relearner, levels = learnset(pokemon)
    types = [pokemon.type1, pokemon.type2].uniq.map { |type| type_name(type) }
    {
      "species" => id,
      "gameSpecies" => constant(PBSpecies, pokemon.species),
      "nickname" => pokemon.name,
      "gender" => ["M", "F", "N"][pokemon.gender] || "N",
      "shiny" => pokemon.isShiny? ? true : false,
      "level" => pokemon.level,
      "nature" => constant(PBNatures, pokemon.nature).downcase,
      "ability" => ability_id(pokemon.ability),
      "heldItem" => held_item(pokemon),
      "abilities" => abilities(pokemon),
      "megas" => megas(pokemon, stones),
      "forms" => forms(pokemon),
      "types" => types,
      "ivs" => spread(pokemon.iv),
      "evs" => spread(pokemon.ev),
      "stats" => { "hp" => pokemon.totalhp, "atk" => pokemon.attack, "def" => pokemon.defense,
                   "spa" => pokemon.spatk, "spd" => pokemon.spdef, "spe" => pokemon.speed },
      "moves" => { "current" => current, "relearner" => relearner,
                   "tms" => machine_moves(pokemon, machines, relearner, current, rolled), "levels" => levels },
      "personalId" => pokemon.personalID
    }
  end

  def self.fallen_sheet(pokemon, machines, rolled, stones)
    sheet = sheet_pokemon(pokemon, machines, rolled, stones)
    sheet["fight"] = pokemon.z_fight if pokemon.z_fight
    sheet
  end

  def self.machine_move(item)
    return nil unless pbIsMachine?(item)
    move = $ItemData[item][ITEMMACHINE]
    move.is_a?(Integer) && move > 0 ? move : nil
  end

  def self.bag
    items = []
    tms = []
    $PokemonBag.pockets.each_with_index do |pocket, index|
      next unless pocket.is_a?(Array) && index > 0
      pocket.each do |item, quantity|
        next unless item && item > 0 && quantity && quantity > 0
        move = machine_move(item)
        if move
          tms.push("item" => constant(PBItems, item), "move" => move_id(move)) if move_id(move)
        else
          items.push(sheet_item(item, index).merge("quantity" => quantity))
        end
      end
    end
    [items, tms]
  end

  def self.wild
    tables = $PokemonGlobal.z_draw_wild || {}
    tables.keys.sort.map do |map|
      species = []
      tables[map].each_value do |entry|
        id = (@showdown[[constant(PBSpecies, entry[0]), entry[1]]] || [constant(PBSpecies, entry[0]).downcase])[0]
        species.push(id) unless species.include?(id)
      end
      { "map" => map, "species" => species }
    end
  end

  def self.state
    living = []
    fainted = []
    party = 0
    items, tms = bag
    machines = []
    $PokemonBag.pockets.each_with_index do |pocket, index|
      next unless pocket.is_a?(Array) && index > 0
      pocket.each do |item, quantity|
        move = item && item > 0 && quantity && quantity > 0 ? machine_move(item) : nil
        machines.push(move) if move && !machines.include?(move)
      end
    end
    rolled = compatibility
    stones = stones_owned
    party_pokemon = party_members
    party_pokemon.each do |pokemon|
      next if pokemon.isEgg?
      if ZNuzlocke.dead?(pokemon)
        fainted.push(fallen_sheet(pokemon, machines, rolled, stones))
      else
        living.push(sheet_pokemon(pokemon, machines, rolled, stones))
        party += 1
      end
    end
    all_pokemon[party_pokemon.reject { |pokemon| pokemon.isEgg? }.size..-1].each do |pokemon|
      if ZNuzlocke.dead?(pokemon)
        fainted.push(fallen_sheet(pokemon, machines, rolled, stones))
      else
        living.push(sheet_pokemon(pokemon, machines, rolled, stones))
      end
    end
    {
      "pokemon" => living,
      "items" => items,
      "tms" => tms,
      "party" => party,
      "fainted" => fainted,
      "trainer" => { "name" => $Trainer.name, "id" => $Trainer.publicID,
                     "money" => $Trainer.money, "badges" => $Trainer.badges.map { |badge| badge ? true : false } },
      "playTime" => Graphics.frame_count / Graphics.frame_rate,
      "counters" => { "deaths" => ZNuzlocke.deaths, "shinies" => ZShinies.count,
                      "saves" => $game_system.save_count, "events" => $PokemonGlobal.z_sync_events || 0 },
      "wild" => wild,
      "used" => ZCaptures.used_maps,
      "abilityChange" => ZTeamChanges.ability_change_open?,
      "selfSwitches" => self_switches_on,
      "switches" => switches_on,
      "variables" => variables_set,
      "at" => standing,
      "visited" => visited_maps
    }
  end

  def self.standing
    return nil unless $game_map && $game_player && $game_map.map_id > 0
    [$game_map.map_id, $game_player.x, $game_player.y]
  end

  def self.visited_maps
    found = []
    ($PokemonGlobal.visitedMaps || []).each_with_index { |seen, map| found.push(map) if seen && map > 0 }
    found
  end

  def self.self_switches_on
    data = $game_self_switches.instance_variable_get(:@data) || {}
    on = data.keys.select do |key|
      data[key] && key.is_a?(Array) && key.size == 3 && key[0].is_a?(Integer) && key[0] > 0 &&
        key[1].is_a?(Integer) && key[1] > 0 && key[2].to_s =~ SELF_SWITCH
    end
    on.sort_by { |map, event, letter| [map, event, letter.to_s] }.map { |map, event, letter| "#{map}:#{event}:#{letter}" }
  end

  def self.switches_on
    data = $game_switches.instance_variable_get(:@data) || []
    on = []
    data.each_with_index { |value, id| on.push(id) if id > 0 && value }
    on
  end

  def self.variables_set
    data = $game_variables.instance_variable_get(:@data) || []
    set = {}
    data.each_with_index do |value, id|
      next unless id > 0 && value != 0
      set[id.to_s] = value if (value.is_a?(Integer) && value.abs <= SAFE_INTEGER) || (value.is_a?(Float) && value.finite?)
    end
    set
  end

  def self.base
    ZAutosave.save_file.sub(/\.rxdata\z/i, "").gsub("/", "\\")
  end

  def self.outbox_file
    "#{base}.z_outbox.json"
  end

  def self.taken_file
    "#{base}.z_taken.json"
  end

  def self.state_file
    "#{base}.z_state.json"
  end

  def self.body_file
    "#{base}.z_upload.json"
  end

  def self.answer_file
    "#{base}.z_answer.json"
  end

  def self.milestones_file
    "#{base}.z_milestones.json"
  end

  def self.gym_file(badge)
    "#{base}.z_gym_#{badge}.json"
  end

  def self.milestone_file(id)
    "#{base}.z_milestone_#{id}.json"
  end

  def self.submit_file
    "#{base}.z_submit.json"
  end

  def self.copy_file
    "#{base}.z_submit_save"
  end

  def self.script_file
    "#{base}.z_upload.js"
  end

  def self.fetch_answer_file(kind)
    "#{base}.z_#{kind}_answer.json"
  end

  def self.fetch_headers_file(kind)
    "#{base}.z_#{kind}_headers.txt"
  end

  def self.fetcher(kind)
    kind == "settings" ? ZSettings : ZActions
  end

  def self.outbox
    path = outbox_file
    return @outbox if @outbox && @outbox_path == path
    @outbox = kept_list(path) { |entry| event?(entry) }
    @outbox_path = path
    @due = true if File.exist?(state_file)
    @outbox
  end

  def self.write(path, text)
    temp = "#{path}.tmp"
    File.open(temp, "wb") { |io| io.write(text) }
    replace(temp, path)
  end

  def self.replace(from, to)
    File.open(from, "r+b") { |io| io.fsync }
    move = api("kernel32", "MoveFileExA", "PPL", "L")
    REPLACE_TRIES.times do |tried|
      sleep(REPLACE_PAUSE) if tried > 0
      return if move.call(from, to, REPLACE_AND_WAIT) != 0
    end
    raise Errno::EACCES, to
  end

  def self.event?(entry)
    entry.is_a?(Hash) && entry["id"].is_a?(String) && entry["kind"].is_a?(String) && entry["at"].is_a?(Integer) &&
      entry["data"].is_a?(Hash)
  end

  def self.kept_list(path, &whole)
    return [] unless File.exist?(path)
    text = File.open(path, "rb") { |io| io.read }
    list = begin
      ZPackageJSON.decode(text)
    rescue StandardError
      nil
    end
    kept = list.is_a?(Array) ? list.select(&whole) : []
    set_aside(path, "#{text.size} bytes, #{kept.size} entries read") unless list.is_a?(Array) && kept.size == list.size
    kept
  end

  def self.whole?(text, start)
    text[0, start.size] == start && text[-1, 1] == "}"
  end

  def self.set_aside(path, what)
    replace(path, "#{path}.bad")
    ZPackage.log("sync #{path} is damaged (#{what}), set aside as #{path}.bad")
  rescue StandardError => error
    ZPackage.log_exception("sync set aside #{path}", error)
  end

  def self.write_outbox
    write(outbox_file, ZPackageJSON.encode(outbox))
  end

  def self.milestones
    path = milestones_file
    return @milestones if @milestones && @milestones_path == path
    @milestones = kept_list(path) { |id| id.is_a?(String) }
    @milestones_path = path
    @milestones
  end

  def self.write_milestones
    write(milestones_file, ZPackageJSON.encode(milestones))
  end

  def self.milestone?(entry)
    return true if MILESTONE_KINDS.include?(entry["kind"])
    entry["kind"] == "trainer" && entry["data"].is_a?(Hash) && entry["data"]["type"] == CHECKPOINT_TRAINER
  end

  def self.saved_game(state_text, written = ZAutosave.save_file)
    save_file = ZAutosave.save_file
    save = File.open(written, "rb") { |io| io.read }
    "\"file\":#{ZPackageJSON.encode(save_file.split(/[\\\/]/).last)},\"state\":#{state_text},\"save\":\"#{[save].pack('m').delete("\n")}\""
  end

  def self.hold_gym(state_text)
    badge = $PokemonGlobal.z_gym_held
    write(gym_file(badge), "{#{saved_game(state_text)}}")
    ZPackage.log("sync gym #{badge} held before its reward: state #{state_text.size} bytes into #{gym_file(badge)}")
  rescue Exception => error
    ZPackage.log_exception("sync gym held", error)
  end

  def self.held_gym(entry)
    return nil unless entry["kind"] == GYM_KIND
    path = gym_file(entry["data"]["badge"])
    return nil unless File.exist?(path)
    text = File.open(path, "rb") { |io| io.read }
    return text[1..-2] if whole?(text, GYM_START)
    set_aside(path, "#{text.size} bytes")
    nil
  end

  def self.keep_milestone(entry, state_text)
    path = milestone_file(entry["id"])
    return if milestones.include?(entry["id"]) && File.exist?(path)
    held = held_gym(entry)
    write(path, "{\"event\":#{ZPackageJSON.encode(entry['id'])},#{held || saved_game(state_text)}}")
    File.delete(gym_file(entry["data"]["badge"])) if held
    milestones.push(entry["id"])
    write_milestones
    ZPackage.log("sync milestone #{entry['id']} #{entry['kind']}: state #{held ? 'held before its reward' : "#{state_text.size} bytes"} into #{path}")
  rescue Exception => error
    ZPackage.log_exception("sync milestone #{entry['id']}", error)
  end

  def self.drop_milestone(id)
    path = milestone_file(id)
    File.delete(path) if File.exist?(path)
    milestones.delete(id)
    write_milestones
  end

  def self.milestone_due
    sent = outbox.map { |entry| entry["id"] }
    milestones.find { |id| !sent.include?(id) }
  end

  def self.saving
    @state_text = nil
    @holding = nil
    return unless on? && @player && !@finished
    @state_text = ZPackageJSON.encode(state)
    @state_game = $PokemonGlobal
    @state_at = now
    gym = ZRewards.next_gym
    return unless gym && $PokemonGlobal.z_gym_held != gym
    @holding = [$PokemonGlobal.z_gym_held]
    $PokemonGlobal.z_gym_held = gym
  rescue Exception => error
    @state_text = nil
    ZPackage.log_exception("sync state", error)
  end

  def self.saved
    return unless on? && @player
    return drop_pending if @finished
    state_text = @state_game.equal?($PokemonGlobal) ? @state_text : nil
    @state_text = nil
    raise ArgumentError, "no state built before the save" unless state_text
    @sealed = state_text if @sealing
    hold_gym(state_text) if @holding
    @holding = nil
    box = outbox
    drop_pending unless @pending_game.equal?($PokemonGlobal)
    @pending.each { |entry| keep_milestone(entry, state_text) if milestone?(entry) }
    @pending.each { |entry| box.push(entry) }
    @pending = []
    write_outbox
    write(state_file, "{\"at\":#{@state_at},\"state\":#{state_text}}")
    write_taken
    @due = true
    ZPackage.log("sync outbox #{box.size} events, state #{state_text.size} bytes into #{state_file}")
  rescue Exception => error
    ZPackage.log_exception("sync save", error)
  end

  def self.save_failed
    $PokemonGlobal.z_gym_held = @holding[0] if @holding
    @holding = nil
  end

  def self.seal
    @sealing = true
    @sealed = nil
    ZAutosave.event(ZAutosave::SUBMIT)
    return nil unless ZAutosave.save && @sealed
    { "at" => now, "state" => @sealed, "game" => saved_game(@sealed) }
  rescue Exception => error
    ZPackage.log_exception("sync submit save", error)
    nil
  ensure
    @sealing = false
    @sealed = nil
  end

  def self.seal_copy
    path = copy_file
    state_text = ZPackageJSON.encode(state)
    @copy = path
    saved = send(:pbSave)
    @copy = nil
    return nil unless saved
    { "at" => now, "state" => state_text, "game" => saved_game(state_text, path) }
  rescue Exception => error
    ZPackage.log_exception("sync submit copy", error)
    nil
  ensure
    @copy = nil
  end

  def self.keep_copy
    replace(copy_file, ZAutosave.save_file)
    write_taken
  end

  def self.drop_copy
    File.delete(copy_file) if File.exist?(copy_file)
  end

  def self.drop_pending
    forget_unsent(@pending) if @pending_game.equal?($PokemonGlobal)
    @pending = []
  end

  def self.batch(events)
    bytes = 0
    events[0, MOST_EVENTS].each_with_index do |entry, index|
      bytes += entry["data"]["replay"].to_s.size
      return events[0, index] if index > 0 && bytes > MOST_REPLAY_BYTES
    end
    events[0, MOST_EVENTS]
  end

  def self.body
    state_text = File.open(state_file, "rb") { |io| io.read }
    match = /\A\{"at":(\d+),"state":/.match(state_text)
    raise ArgumentError, "#{state_file} is not one sync wrote" unless match
    sent = batch(outbox)
    ["{\"at\":#{match[1]},\"package\":#{ZPackage::VERSION},\"settings\":#{ZPackage.settings_version},\"events\":#{ZPackageJSON.encode(sent)},\"state\":#{state_text[match[0].size..-1]}", sent]
  end

  def self.hmac_hex(key, data)
    digest_hex(data, key)
  end

  def self.digest_hex(data, key = nil)
    status = 0
    algorithm = "\0" * 4
    status = api("bcrypt", "BCryptOpenAlgorithmProvider", "PPLL", "L").call(algorithm, wide("SHA256"), 0, key ? HMAC_FLAG : 0)
    raise "BCryptOpenAlgorithmProvider #{status}" unless status == 0
    provider = algorithm.unpack("L")[0]
    begin
      length = "\0" * 4
      got = "\0" * 4
      status = api("bcrypt", "BCryptGetProperty", "LPPLPL", "L").call(provider, wide("ObjectLength"), length, 4, got, 0)
      raise "BCryptGetProperty #{status}" unless status == 0
      object = "\0" * length.unpack("L")[0]
      handle = "\0" * 4
      status = api("bcrypt", "BCryptCreateHash", "LPPLPLL", "L").call(provider, handle, object, object.size, key, key ? key.size : 0, 0)
      raise "BCryptCreateHash #{status}" unless status == 0
      hash = handle.unpack("L")[0]
      begin
        status = api("bcrypt", "BCryptHashData", "LPLL", "L").call(hash, data, data.size, 0)
        raise "BCryptHashData #{status}" unless status == 0
        digest = "\0" * 32
        status = api("bcrypt", "BCryptFinishHash", "LPLL", "L").call(hash, digest, 32, 0)
        raise "BCryptFinishHash #{status}" unless status == 0
        digest.unpack("H*")[0]
      ensure
        api("bcrypt", "BCryptDestroyHash", "L", "L").call(hash)
      end
    ensure
      api("bcrypt", "BCryptCloseAlgorithmProvider", "LL", "L").call(provider, 0)
    end
  end

  def self.wide(text)
    units = []
    text.unpack("U*").each do |code|
      if code > 0xFFFF
        code -= 0x10000
        units.push(0xD800 + (code >> 10), 0xDC00 + (code & 0x3FF))
      else
        units.push(code)
      end
    end
    units.push(0)
    units.pack("v*")
  end

  def self.system_program(name)
    root = ENV["SystemRoot"] || ENV["windir"] || "C:\\Windows"
    path = "#{root}\\System32\\#{name}"
    File.exist?(path) ? path : nil
  end

  def self.quote(text)
    "\"#{text}\""
  end

  def self.url(path = sprintf(SYNC_PATH, @player["series"]))
    "#{@player['site'].sub(/\/+\z/, '')}#{path}"
  end

  def self.command(signature, address = url, body = body_file, answer = answer_file, headers = nil, script = script_file)
    curl = @client == :winhttp ? nil : system_program(CURL)
    if curl
      parts = [quote(curl), "-s", "-f", "-m", CURL_SECONDS.to_s]
      parts.push("-X", "POST", "-H", quote("Content-Type: application/json")) if body
      parts.push("-H", quote("#{KEY_HEADER}: #{@player['id']}"), "-H", quote("#{SIGNATURE_HEADER}: #{signature}"))
      parts.push("--data-binary", quote("@#{body}")) if body
      parts.push("-D", quote(headers)) if headers
      parts.push("-o", quote(answer), quote(address))
      return [:curl, parts.join(" ")]
    end
    cscript = system_program(CSCRIPT)
    raise "neither #{CURL} nor #{CSCRIPT} in System32" unless cscript
    write(script, CLIENT_SCRIPT) unless File.exist?(script) && File.open(script, "rb") { |io| io.read } == CLIENT_SCRIPT
    [:winhttp, [quote(cscript), "//nologo", "//B", quote(script), quote(address), quote(@player["id"]),
                quote(signature), quote(body || "-"), quote(answer), quote(headers || "-")].join(" ")]
  end

  def self.launch(line, flags = CREATE_NO_WINDOW)
    startup = [68].pack("L") + "\0" * 64
    info = "\0" * 16
    made = api("kernel32", "CreateProcessW", "LPLLLLLLPP", "L").call(0, wide(line), 0, 0, 0, flags, 0, 0, startup, info)
    raise "CreateProcessW failed: #{api('kernel32', 'GetLastError', '', 'L').call}" if made == 0
    process, thread = info.unpack("LL")
    api("kernel32", "CloseHandle", "L", "L").call(thread)
    process
  end

  def self.start
    return unless @player && outbox
    text, sent = body
    started = Time.now
    signature = hmac_hex(@player["key"], text)
    signed_ms = ((Time.now - started) * 1000).round
    File.delete(answer_file) if File.exist?(answer_file)
    write(body_file, text)
    client, line = command(signature)
    @upload = { "process" => launch(line), "client" => client, "sent" => sent, "frame" => Graphics.frame_count }
    @due = false
    ZPackage.log("sync upload #{@uploads + 1} by #{client}: #{sent.size} events, #{text.size} bytes, signed in #{signed_ms} ms")
  rescue Exception => error
    @upload = nil
    failed("start", error.message)
  end

  def self.start_milestone(id)
    path = milestone_file(id)
    unless File.exist?(path)
      drop_milestone(id)
      return ZPackage.log("sync milestone #{id} dropped: #{path} is gone")
    end
    size = File.size(path)
    if size > MILESTONE_MOST_BYTES
      drop_milestone(id)
      return ZPackage.log("sync milestone #{id} dropped: #{size} bytes, above the site's #{MILESTONE_MOST_BYTES}")
    end
    text = File.open(path, "rb") { |io| io.read }
    unless whole?(text, MILESTONE_START)
      set_aside(path, "#{text.size} bytes")
      return drop_milestone(id)
    end
    signature = hmac_hex(@player["key"], text)
    File.delete(answer_file) if File.exist?(answer_file)
    client, line = command(signature, url(sprintf(MILESTONE_PATH, @player["series"])), path)
    @upload = { "process" => launch(line), "client" => client, "milestone" => id, "frame" => Graphics.frame_count }
    ZPackage.log("sync milestone #{id} upload by #{client}: #{text.size} bytes")
  rescue Exception => error
    @upload = nil
    milestone_failed(id, "start: #{error.message}")
  end

  def self.milestone_failed(id, message)
    @milestone_failures += 1
    wait = RETRY_SECONDS[[@milestone_failures, RETRY_SECONDS.size].min - 1]
    @milestone_retry_frame = Graphics.frame_count + wait * Graphics.frame_rate
    ZPackage.log("sync milestone #{id} failed (#{message}), #{@milestone_failures} in a row, retry in #{wait} s")
  end

  def self.milestone_finished(id, client, exit)
    return milestone_failed(id, "#{client}: exit #{exit}") unless exit == 0 && File.exist?(answer_file)
    answer = ZPackageJSON.decode(File.open(answer_file, "rb") { |io| io.read })
    return milestone_failed(id, "answer not { milestone, kept }") unless answer.is_a?(Hash) && answer.has_key?("kept")
    drop_milestone(id)
    @milestone_failures = 0
    @milestone_answers.push(answer)
    ZPackage.log("sync milestone #{id} answered: milestone #{answer['milestone'].inspect}, kept #{answer['kept'].inspect}, " \
                 "#{milestones.size} left")
    series_finished(answer) if answer["finished"] == true
  rescue Exception => error
    milestone_failed(id, "answer: #{error.class}: #{error.message}")
  end

  def self.submit(sealed)
    @submit = sealed
    @submit["result"] = nil
    @submit["deadline"] = Graphics.frame_count + 2 * GIVE_UP_SECONDS * Graphics.frame_rate
    until @submit["result"]
      yield
      update
      submit_failed("no answer") if @submit["result"].nil? && Graphics.frame_count > @submit["deadline"]
    end
    @submit["result"]
  ensure
    @submit = nil
    File.delete(submit_file) if File.exist?(submit_file)
  end

  def self.submit_waiting?
    !@submit.nil? && @submit["result"].nil?
  end

  def self.submit_failed(message)
    @submit["result"] = "failed" if @submit
    ZPackage.log("sync submit failed (#{message}), nothing kept to send later")
  end

  def self.start_submit
    sent = batch(outbox)
    text = "{\"at\":#{@submit['at']},\"package\":#{ZPackage::VERSION},\"settings\":#{ZPackage.settings_version}," \
           "\"events\":#{ZPackageJSON.encode(sent)},#{@submit['game']}}"
    return submit_failed("#{text.size} bytes, above the site's #{MILESTONE_MOST_BYTES}") if text.size > MILESTONE_MOST_BYTES
    signature = hmac_hex(@player["key"], text)
    File.delete(answer_file) if File.exist?(answer_file)
    write(submit_file, text)
    client, line = command(signature, url(sprintf(SUBMIT_PATH, @player["series"])), submit_file)
    @upload = { "process" => launch(line), "client" => client, "submit" => true, "frame" => Graphics.frame_count }
    ZPackage.log("sync submit by #{client}: #{sent.size} events, #{text.size} bytes")
  rescue Exception => error
    @upload = nil
    submit_failed("start: #{error.message}")
  end

  def self.submit_finished(client, exit)
    return submit_failed("#{client}: exit #{exit}") unless exit == 0 && File.exist?(answer_file)
    answer = ZPackageJSON.decode(File.open(answer_file, "rb") { |io| io.read })
    return submit_failed("answer not { kept }") unless answer.is_a?(Hash) && answer.has_key?("kept")
    result = "failed"
    if answer["finished"] == true
      series_finished(answer)
      result = "finished"
    elsif answer["outdated"].is_a?(Integer)
      @outdated = answer["outdated"]
      result = "outdated"
    elsif answer["closed"] == true
      result = "closed"
    elsif answer["kept"] == true
      write(state_file, "{\"at\":#{@submit['at']},\"state\":#{@submit['state']}}") if @submit
      @due = false
      confirm(answer)
      result = "kept"
    end
    ZPackage.log("sync submit answered: #{result}, milestone #{answer['milestone'].inspect}")
    @submit["result"] = result if @submit
  rescue Exception => error
    submit_failed("answer: #{error.class}: #{error.message}")
  end

  def self.listen_due?
    game, frame = @listened
    !game.equal?($PokemonGlobal) || (Graphics.frame_count - frame).abs >= LISTEN_SECONDS * Graphics.frame_rate
  end

  def self.listen
    @listened = [$PokemonGlobal, Graphics.frame_count]
    ZSettings.ask
    ZActions.ask
  end

  def self.send_due?
    @due || !outbox.empty?
  end

  def self.fetch(kind)
    target = fetcher(kind)
    target.fetching
    path = target.path
    signature = hmac_hex(@player["key"], path)
    answer = fetch_answer_file(kind)
    headers = fetch_headers_file(kind)
    [answer, headers].each { |file| File.delete(file) if File.exist?(file) }
    client, line = command(signature, url(path), nil, answer, headers)
    @upload = { "process" => launch(line), "client" => client, "kind" => kind, "frame" => Graphics.frame_count }
    ZPackage.log("sync #{kind} fetch #{target.fetches} by #{client}")
  rescue Exception => error
    @upload = nil
    ZPackage.log("sync #{kind} fetch failed (start: #{error.message})")
  end

  def self.fetch_finished(kind, client, exit)
    answer = fetch_answer_file(kind)
    headers = fetch_headers_file(kind)
    unless exit == 0 && File.exist?(answer) && File.exist?(headers)
      return ZPackage.log("sync #{kind} fetch failed (#{client}: exit #{exit})")
    end
    fetcher(kind).fetched(File.open(answer, "rb") { |io| io.read }, File.open(headers, "rb") { |io| io.read })
  rescue Exception => error
    ZPackage.log("sync #{kind} fetch failed (answer: #{error.class}: #{error.message})")
  end

  def self.failed(where, message)
    @failures += 1
    wait = RETRY_SECONDS[[@failures, RETRY_SECONDS.size].min - 1]
    @retry_frame = Graphics.frame_count + wait * Graphics.frame_rate
    @due = true
    ZPackage.log("sync upload failed (#{where}: #{message}), #{@failures} in a row, retry in #{wait} s")
  end

  def self.retry_now
    @retry_frame = 0
  end

  def self.confirm(answer)
    last = answer["last"]
    box = outbox
    index = last ? box.index { |entry| entry["id"] == last } : nil
    dropped = index ? box.slice!(0..index) : []
    forget_unsent(dropped)
    write_outbox
    @failures = 0
    @outdated = nil
    @uploads += 1
    @answers.push(answer)
    @due = true unless box.empty?
    @submitted = answer["submitted"] == true ? $PokemonGlobal : nil
    ZSettings.offer(answer["settings"])
    ZActions.offer(answer["actions"])
    refused = answer["refused"].is_a?(Array) ? answer["refused"] : []
    ZPackage.log("sync upload #{@uploads} answered: last #{last.inspect}, #{dropped.size} dropped, " \
                 "#{refused.size} refused #{refused.inspect}, #{box.size} left")
  end

  def self.refused_outdated(answer)
    @refusals += 1
    @outdated = answer["outdated"]
    @answers.push(answer)
    @retry_frame = Graphics.frame_count + OUTDATED_SECONDS * Graphics.frame_rate
    @due = true
    @outdated_notice = true unless @outdated_noticed
    ZPackage.log("sync upload refused: package v#{ZPackage::VERSION} below the site's minimum v#{@outdated}, " \
                 "#{@refusals} refused, #{outbox.size} kept, again in #{OUTDATED_SECONDS} s")
  end

  def self.series_finished(answer)
    box = outbox
    dropped = box.size
    forget_unsent(box)
    box.clear
    write_outbox
    milestones.dup.each { |id| drop_milestone(id) }
    drop_pending
    @finished = true
    @failures = 0
    @due = false
    @answers.push(answer)
    ZPackage.log("sync upload answered: series #{@player['series']} finished, #{dropped} events dropped, nothing more sent")
  end

  def self.announce(text)
    Kernel.pbMessage(text)
  end

  def self.notice_outdated
    return unless @outdated_notice && ZAutosave.due.empty? && ZNuzlocke.map_idle? && !$game_temp.in_battle
    @outdated_notice = false
    @outdated_noticed = true
    ZPackage.log("sync outdated notice shown: v#{ZPackage::VERSION} below v#{@outdated}")
    announce(sprintf(OUTDATED_NOTICE, ZPackage::VERSION, @outdated))
  end

  def self.finish
    process = @upload["process"]
    code = "\0" * 4
    api("kernel32", "GetExitCodeProcess", "LP", "L").call(process, code)
    api("kernel32", "CloseHandle", "L", "L").call(process)
    exit = code.unpack("L")[0]
    client = @upload["client"]
    kind = @upload["kind"]
    milestone = @upload["milestone"]
    submit = @upload["submit"]
    @upload = nil
    return submit_finished(client, exit) if submit
    return fetch_finished(kind, client, exit) if kind
    return milestone_finished(milestone, client, exit) if milestone
    return failed(client, "exit #{exit}") unless exit == 0 && File.exist?(answer_file)
    answer = ZPackageJSON.decode(File.open(answer_file, "rb") { |io| io.read })
    return failed(client, "answer not { last, refused }") unless answer.is_a?(Hash) && answer.has_key?("last")
    return series_finished(answer) if answer["finished"] == true
    return refused_outdated(answer) if answer["outdated"].is_a?(Integer)
    confirm(answer)
  rescue Exception => error
    @upload = nil
    failed("answer", "#{error.class}: #{error.message}")
  end

  def self.poll
    process = @upload["process"]
    if api("kernel32", "WaitForSingleObject", "LL", "L").call(process, 0) != WAIT_TIMEOUT
      finish
    elsif Graphics.frame_count - @upload["frame"] > GIVE_UP_SECONDS * Graphics.frame_rate
      api("kernel32", "TerminateProcess", "LL", "L").call(process, 1)
      finish
    end
  end

  def self.update
    return unless on? && @player
    take_up_unsent
    notice_outdated
    if @upload
      poll
    elsif submit_waiting?
      start_submit
    elsif @finished
      nil
    elsif listen_due?
      listen
    elsif ZSettings.fetch_due?
      fetch("settings")
    elsif ZActions.fetch_due?
      fetch("actions")
    elsif send_due? && Graphics.frame_count >= @retry_frame && File.exist?(state_file)
      start
    elsif Graphics.frame_count >= [@retry_frame, @milestone_retry_frame].max && (id = milestone_due)
      start_milestone(id)
    elsif ZNuzlocke.wiped_out? && Graphics.frame_count >= [@wiped_out_frame, @retry_frame].max && File.exist?(state_file)
      @wiped_out_frame = Graphics.frame_count + WIPED_OUT_SECONDS * Graphics.frame_rate
      ZPackage.log("sync upload while every Pokémon has fallen, again in #{WIPED_OUT_SECONDS} s")
      start
    end
  rescue Exception => error
    ZPackage.log_exception("sync update", error)
  end

  def self.install_hooks
    class << RTP
      alias_method :z_sync_save_file_name, :getSaveFileName
      def getSaveFileName(name)
        ZSync.copy || z_sync_save_file_name(name)
      end
    end
    PokemonGlobalMetadata.send(:attr_accessor, :z_sync_events, :z_sync_starter, :z_credits, :z_arma, :z_gym_held, :z_submitted, :z_sync_unsent,
                                :z_sync_clock)
    PokeBattle_Trainer.send(:attr_accessor, :z_sync_trainer)
    PokeBattle_Battle.send(:attr_accessor, :z_sync_from)
    PokeBattle_Battle.class_eval do
      alias_method :z_sync_start_battle, :pbStartBattle
      def pbStartBattle(canlose = false)
        ZSync.place(self)
        decision = ZSync.battling(self) { z_sync_start_battle(canlose) }
        ZSync.battled(self, decision)
        decision
      end
    end
    Interpreter.class_eval do
      alias_method :z_sync_command_201, :command_201
      def command_201
        index = @index
        result = z_sync_command_201
        ZSync.transferred(@map_id, @event_id, @index == index + 1)
        result
      end
    end
    Game_Switches.class_eval do
      alias_method :z_sync_set, :[]=
      def []=(switch_id, value)
        beaten = switch_id == ZSync::GAME_BEATEN && value && !self[switch_id]
        result = z_sync_set(switch_id, value)
        ZSync.game_beaten if beaten
        result
      end
    end
    Object.class_eval do
      alias_method :z_sync_load_trainer, :pbLoadTrainer
      def pbLoadTrainer(trainerid, trainername, partyid = 0)
        trainer = z_sync_load_trainer(trainerid, trainername, partyid)
        ZSync.trainer_loaded(trainer, trainerid, trainername, partyid)
        trainer
      end
      private :pbLoadTrainer, :z_sync_load_trainer

      alias_method :z_sync_create_trainer, :createTrainer
      def createTrainer(trainerid, trainername, party, items = [])
        trainer = z_sync_create_trainer(trainerid, trainername, party, items)
        ZSync.trainer_loaded(trainer, trainerid, trainername, ZSync::CREATED_PARTY)
        trainer
      end
      private :createTrainer, :z_sync_create_trainer

      alias_method :z_sync_hatch, :pbHatch
      def pbHatch(pokemon)
        another = !(pokemon.z_next_eggs || []).empty?
        z_sync_hatch(pokemon)
        ZSync.hatched(pokemon, another)
      end
      private :pbHatch, :z_sync_hatch
    end
  end
end
