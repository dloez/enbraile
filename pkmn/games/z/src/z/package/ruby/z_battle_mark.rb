module ZBattleMark
  KIND = "unfinished"
  WILD = "wild"
  TRAINER = "trainer"
  FOES_MOST = 2
  PARTY_MOST = 6
  ENDINGS = { 1 => "won", 2 => "lost", 3 => "fled", 4 => "caught", 5 => "drawn" }
  ABORTED = "aborted"

  @game = nil
  @path = nil
  @events = []
  @fighting = false

  class << self
    attr_reader :path, :fighting
  end

  def self.install
    install_hooks
    ZPackage.log("battle mark ready")
  end

  def self.on?
    ZSync.on? && !ZSync.player.nil?
  end

  def self.file
    "#{ZSync.base}.z_battle_#{$PokemonGlobal.z_draw_seed}.json"
  end

  def self.foes(battle)
    names = if battle.opponent
      opponents = battle.opponent.is_a?(Array) ? battle.opponent : [battle.opponent]
      opponents.compact.map { |trainer| ZSync.text(trainer.fullname) }
    else
      battle.party2.compact.reject { |pokemon| pokemon.isEgg? }.map { |pokemon| ZSync.species_name(pokemon) }
    end
    names.empty? ? ["?"] : names.first(FOES_MOST)
  end

  def self.party
    members = $Trainer.party.compact.reject { |pokemon| pokemon.isEgg? }
    members.first(PARTY_MOST).map do |pokemon|
      { "species" => ZSync.species_name(pokemon), "nickname" => ZSync.text(pokemon.name), "level" => pokemon.level,
        "hp" => pokemon.hp, "most" => pokemon.totalhp }
    end
  end

  def self.entry(battle)
    { "id" => "battle-#{ZSync.clock.to_s(36)}-#{Graphics.frame_count.to_s(36)}", "kind" => KIND, "at" => ZSync.now,
      "data" => { "map" => ZSync.map_name, "battle" => battle.opponent ? TRAINER : WILD, "foes" => foes(battle),
                  "party" => party } }
  end

  def self.ended
    @events.select { |made| made["data"]["ended"] }
  end

  def self.keep(path)
    ZSync.write(path, ZPackageJSON.encode("saves" => $game_system.save_count, "events" => @events))
    @path = path
  end

  def self.started(battle)
    return false unless on? && !ZSync.run_over?
    settle
    ZSync.place(battle)
    free = ZNuzlocke.uncounted(battle)
    if free
      ZPackage.log("battle mark not written #{free}")
      return false
    end
    began = Time.now
    made = entry(battle)
    @events = ended.push(made)
    keep(file)
    ZPackage.log("battle mark #{made['id']} written in #{((Time.now - began) * 1000).round} ms: #{ZPackageJSON.encode(made['data'])}")
    true
  rescue StandardError => error
    ZPackage.log_exception("battle mark start", error)
    false
  end

  def self.returned(decision)
    return unless @path
    return clear if ZAutosave.due.empty?
    made = @events.last
    made["data"]["ended"] = ENDINGS[decision] || ABORTED
    keep(@path)
    ZPackage.log("battle mark #{made['id']} kept until the autosave: its battle ended, #{made['data']['ended']}")
  rescue StandardError => error
    ZPackage.log_exception("battle mark end", error)
  end

  def self.clear
    return unless @path
    File.delete(@path) if File.exist?(@path)
    @path = nil
    @events = []
  rescue StandardError => error
    ZPackage.log_exception("battle mark clear", error)
  end

  def self.fought(battle)
    return yield if @fighting
    marked = started(battle)
    @fighting = true
    begin
      decision = yield
    ensure
      @fighting = false
    end
    returned(decision) if marked
    decision
  end

  def self.settle
    return if @game.equal?($PokemonGlobal)
    @game = $PokemonGlobal
    @path = nil
    @events = []
    path = file
    return unless File.exist?(path)
    @path = path
    mark = ZPackageJSON.decode(File.open(path, "rb") { |io| io.read })
    mark["events"].each { |made| found(made, mark["saves"]) }
    clear
  rescue StandardError => error
    @path = nil
    ZPackage.log_exception("battle mark load", error)
  end

  def self.found(made, saves)
    if $game_system.save_count > saves
      ZPackage.log("battle mark #{made['id']} dropped: the game was saved after its battle")
    elsif ZSync.report(made)
      ending = made["data"]["ended"]
      ZPackage.log("battle mark #{made['id']} found at the load: its battle " +
                   (ending ? "ended, #{ending}, and was never saved" : "never ended"))
    end
  end

  def self.drop_broken_off
    kept = ended
    return if kept.size == @events.size
    @events = kept
    kept.empty? ? clear : keep(@path)
  rescue StandardError => error
    ZPackage.log_exception("battle mark drop", error)
  end

  def self.update
    return unless on? && !@fighting
    settle
    return unless @path
    ZAutosave.due.empty? ? clear : drop_broken_off
  end

  def self.install_hooks
    PokeBattle_Battle.class_eval do
      alias_method :z_battle_mark_start_battle, :pbStartBattle
      def pbStartBattle(canlose = false)
        ZBattleMark.fought(self) { z_battle_mark_start_battle(canlose) }
      end
    end
  end
end
