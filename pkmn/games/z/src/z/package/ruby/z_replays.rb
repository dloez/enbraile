module ZReplays
  SLOTS = ["p1a", "p2a", "p1b", "p2b"]
  GENDERS = ["M", "F"]
  STATS = { "atk" => 1, "def" => 2, "spe" => 3, "spa" => 4, "spd" => 5, "accuracy" => 6, "evasion" => 7 }
  STATUSES = { 1 => "slp", 2 => "psn", 3 => "brn", 4 => "par", 5 => "frz" }
  WEATHERS = { 1 => "SunnyDay", 2 => "RainDance", 3 => "Sandstorm", 4 => "Hail", 5 => "DesolateLand", 6 => "PrimordialSea",
               7 => "DeltaStream" }
  FIELDS = { "ElectricTerrain" => "Electric Terrain", "GrassyTerrain" => "Grassy Terrain", "MistyTerrain" => "Misty Terrain",
             "PsychicTerrain" => "Psychic Terrain", "TrickRoom" => "Trick Room", "MagicRoom" => "Magic Room",
             "WonderRoom" => "Wonder Room", "Gravity" => "Gravity" }
  SIDES = { "Reflect" => "Reflect", "LightScreen" => "Light Screen", "Safeguard" => "Safeguard", "Mist" => "Mist",
            "Tailwind" => "Tailwind", "Spikes" => "Spikes", "ToxicSpikes" => "Toxic Spikes", "StealthRock" => "Stealth Rock",
            "StickyWeb" => "Sticky Web" }
  SILENT = "[silent]"
  RECALLED = "[from] teleport"
  WILD = "Salvaje"
  UNKNOWN = "?"
  TEXT_MOST = 300
  LINES_MOST = 6000

  class Recorder
    def initialize(battle)
      @battle = battle
      @lines = []
      @shown = {}
      @muted = 0
      @using = nil
      @weather = 0
      @field = {}
      @sides = [{}, {}]
      @closed = false
      open
    end

    def text
      @lines.join("\n")
    end

    def turn
      seen
      line("turn", (@battle.turncount + 1).to_s)
    end

    def muted
      @muted += 1
      yield
    ensure
      @muted -= 1
    end

    def said(message)
      seen
      text = clean(message)
      line("-message", text) if @muted == 0 && text != UNKNOWN
    end

    def sent(index)
      battler = @battle.battlers[index]
      @shown[index] = nil
      name = clean(battler.name)
      look = look_of(battler)
      line("switch", "#{SLOTS[index]}: #{name}", look, health(battler), RECALLED, SILENT)
      @shown[index] = { :pokemon => battler.pokemon, :name => name, :look => look, :health => [battler.hp, battler.totalhp],
                        :status => status(battler), :stages => {}, :substitute => false }
      seen
    end

    def using(index)
      @using = index
    end

    def moved(move, user, target)
      seen
      return unless user && @shown[user.index]
      target = nil unless target && @shown[target.index]
      kind = @using == user.index ? "move" : "-anim"
      @using = nil
      line(kind, ident(user.index), ZSync.move_id(move) || clean(PBMoves.getName(move)), target ? ident(target.index) : "", SILENT)
    end

    def fell(battler)
      seen
      return unless @shown[battler.index]
      line("faint", ident(battler.index), SILENT)
      @shown[battler.index] = nil
    end

    def close(decision)
      return if @closed
      seen
      winner = { ZAutosave::WON => @names[0], ZAutosave::LOST => @names[1] }[decision]
      winner ? line("win", winner) : line("tie")
      @closed = true
    end

    def seen
      wild_shown
      @battle.battlers.each { |battler| battler_seen(battler) if battler && @shown[battler.index] }
      weather_seen
      effects_seen(@battle.field.effects, FIELDS, @field, "-fieldstart", "-fieldend", "move: ")
      @battle.sides.each_with_index do |side, index|
        effects_seen(side.effects, SIDES, @sides[index], "-sidestart|p#{index + 1}: #{@names[index]}",
                     "-sideend|p#{index + 1}: #{@names[index]}", "move: ")
      end
    end

    private

    def open
      trainer = @battle.pbPlayer
      foes = @battle.opponent.is_a?(Array) ? @battle.opponent.compact : [@battle.opponent].compact
      @names = [clean(trainer.name), foes.empty? ? WILD : clean(foes.map { |foe| foe.fullname }.join(" y "))]
      line("gametype", @battle.doublebattle ? "doubles" : "singles")
      @names.each_with_index { |name, index| line("player", "p#{index + 1}", name, "", "") }
      parties = [@battle.party1, @battle.party2].map do |party|
        party.select { |pokemon| pokemon && !pokemon.isEgg? && pokemon.hp > 0 }
      end
      parties.each_with_index { |party, index| line("teamsize", "p#{index + 1}", party.size.to_s) }
      line("gen", "7")
      line("clearpoke")
      parties.each_with_index do |party, index|
        party.each { |pokemon| line("poke", "p#{index + 1}", details(pokemon, pokemon.level, pokemon.gender, pokemon.isShiny?), "") }
      end
      line("start")
    end

    def line(*parts)
      return if @closed || @lines.size >= LINES_MOST
      @lines.push("|#{parts.join('|')}")
    end

    def clean(value)
      said = ZPackageJSON.utf8(value.to_s).gsub(/<[^>]*>/, "").gsub(/\\[a-zA-Z]+(\[[^\]]*\])?/, "").gsub(/[\r\n\t|]+/, " ")
      said = said.gsub(/ +/, " ").sub(/\A[ \[]+/, "").sub(/ +\z/, "")
      said = said.unpack("U*")[0, TEXT_MOST].pack("U*")
      said.empty? ? UNKNOWN : said
    end

    def ident(index)
      "#{SLOTS[index]}: #{@shown[index][:name]}"
    end

    def details(kind, level, gender, shiny)
      [ZSync.showdown(kind)[0], "L#{level}", GENDERS[gender], shiny ? "shiny" : nil].compact.join(", ")
    end

    def look_of(battler)
      details(battler.effects[PBEffects::Illusion] || battler, battler.level, battler.displayGender, battler.isShiny?)
    end

    def status(battler)
      return "tox" if battler.status == PBStatuses::POISON && battler.statusCount > 0
      STATUSES[battler.status]
    end

    def health(battler)
      return "0 fnt" if battler.hp <= 0
      ["#{battler.hp}/#{battler.totalhp}", status(battler)].compact.join(" ")
    end

    def wild_shown
      return if @battle.opponent
      [1, 3].each do |index|
        battler = @battle.battlers[index]
        next if @shown.has_key?(index) || !battler || !battler.pokemon || battler.hp <= 0
        sent(index)
      end
    end

    def battler_seen(battler)
      shown = @shown[battler.index]
      return unless battler.pokemon.equal?(shown[:pokemon])
      look_seen(battler, shown)
      ability_seen(battler, shown) if battler.index % 2 == 0
      status_seen(battler, shown)
      health_seen(battler, shown)
      stages_seen(battler, shown)
      substitute = battler.effects[PBEffects::Substitute].to_i > 0
      return if substitute == shown[:substitute]
      line(substitute ? "-start" : "-end", ident(battler.index), "Substitute", SILENT)
      shown[:substitute] = substitute
    end

    def look_seen(battler, shown)
      look = look_of(battler)
      name = clean(battler.name)
      return if look == shown[:look] && name == shown[:name]
      if name == shown[:name]
        line("detailschange", ident(battler.index), look, SILENT)
      else
        shown[:name] = name
        line("replace", ident(battler.index), look, health(battler), SILENT)
        shown[:stages] = {}
        shown[:substitute] = false
        shown[:ability] = nil
      end
      shown[:look] = look
    end

    def ability_seen(battler, shown)
      now = battler.ability.to_i
      return if now == 0 || now == shown[:ability]
      line("-ability", ident(battler.index), ZSync.ability_id(now) || clean(PBAbilities.getName(now)), SILENT)
      shown[:ability] = now
    end

    def status_seen(battler, shown)
      now = status(battler)
      return if now == shown[:status]
      now ? line("-status", ident(battler.index), now, SILENT) : line("-curestatus", ident(battler.index), shown[:status], SILENT)
      shown[:status] = now
    end

    def health_seen(battler, shown)
      now = [battler.hp, battler.totalhp]
      return if now == shown[:health]
      line(now[0] > shown[:health][0] ? "-heal" : "-damage", ident(battler.index), health(battler), SILENT)
      shown[:health] = now
    end

    def stages_seen(battler, shown)
      STATS.keys.sort.each do |stat|
        now = battler.stages[STATS[stat]].to_i
        change = now - shown[:stages].fetch(stat, 0)
        next if change == 0
        line(change > 0 ? "-boost" : "-unboost", ident(battler.index), stat, change.abs.to_s, SILENT)
        shown[:stages][stat] = now
      end
    end

    def weather_seen
      now = @battle.weather.to_i
      return if now == @weather
      line("-weather", WEATHERS.fetch(now, "none"), SILENT)
      @weather = now
    end

    def effects_seen(effects, names, known, start, stop, prefix)
      names.keys.sort.each do |constant|
        value = effects[PBEffects.const_get(constant)]
        now = value == true ? 1 : value.to_i
        was = known.fetch(constant, 0)
        next if now == was
        layered = constant =~ /Spikes\z/
        if now == 0
          line(stop, prefix + names[constant], SILENT)
        elsif was == 0 || (layered && now > was)
          (layered ? now - was : 1).times { line(start, prefix + names[constant], SILENT) }
        end
        known[constant] = now
      end
    end
  end

  def self.install
    install_hooks
    ZPackage.log("replays ready: each fight written as a Showdown battle log")
  end

  def self.started(battle)
    battle.z_replay = nil
    battle.z_replay = Recorder.new(battle)
  rescue StandardError => error
    ZPackage.log_exception("replay start", error)
  end

  def self.told(battle, what)
    yield battle.z_replay if battle.z_replay
  rescue StandardError => error
    battle.z_replay = nil
    ZPackage.log_exception("replay #{what}", error)
  end

  def self.muted(battle)
    return yield unless battle.z_replay
    battle.z_replay.muted { yield }
  end

  def self.text(battle, decision)
    told(battle, "end") do |replay|
      replay.close(decision)
      replay.text
    end
  end

  def self.install_hooks
    PokeBattle_Battle.class_eval do
      attr_accessor :z_replay

      alias_method :z_replays_display, :pbDisplay
      def pbDisplay(msg)
        ZReplays.told(self, "text") { |replay| replay.said(msg) }
        z_replays_display(msg)
      end

      alias_method :z_replays_display_paused, :pbDisplayPaused
      def pbDisplayPaused(msg)
        ZReplays.told(self, "text") { |replay| replay.said(msg) }
        z_replays_display_paused(msg)
      end

      alias_method :z_replays_display_brief, :pbDisplayBrief
      def pbDisplayBrief(msg)
        ZReplays.told(self, "text") { |replay| replay.said(msg) }
        z_replays_display_brief(msg)
      end

      alias_method :z_replays_animation, :pbAnimation
      def pbAnimation(move, attacker, opponent, hitnum = 0)
        ZReplays.told(self, "move") { |replay| replay.moved(move, attacker, opponent) }
        z_replays_animation(move, attacker, opponent, hitnum)
      end

      alias_method :z_replays_send_out, :pbSendOut
      def pbSendOut(index, pokemon)
        ZReplays.told(self, "switch") { |replay| replay.sent(index) }
        z_replays_send_out(index, pokemon)
      end

      alias_method :z_replays_command_phase, :pbCommandPhase
      def pbCommandPhase
        ZReplays.told(self, "turn") { |replay| replay.turn }
        ZReplays.muted(self) { z_replays_command_phase }
      end

      alias_method :z_replays_switch_player, :pbSwitchPlayer
      def pbSwitchPlayer(index, lax, cancancel)
        ZReplays.muted(self) { z_replays_switch_player(index, lax, cancancel) }
      end

      alias_method :z_replays_gain_exp, :pbGainEXP
      def pbGainEXP
        ZReplays.muted(self) { z_replays_gain_exp }
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_replays_reduce_hp, :pbReduceHP
      def pbReduceHP(amt, anim = false, registerDamage = true)
        lost = z_replays_reduce_hp(amt, anim, registerDamage)
        ZReplays.told(@battle, "damage") { |replay| replay.seen }
        lost
      end

      alias_method :z_replays_recover_hp, :pbRecoverHP
      def pbRecoverHP(amt, anim = false)
        healed = z_replays_recover_hp(amt, anim)
        ZReplays.told(@battle, "healing") { |replay| replay.seen }
        healed
      end

      alias_method :z_replays_use_move, :pbUseMove
      def pbUseMove(choice, specialusage = false)
        ZReplays.told(@battle, "move") { |replay| replay.using(@index) }
        z_replays_use_move(choice, specialusage)
      end

      alias_method :z_replays_faint, :pbFaint
      def pbFaint(showMessage = true)
        falls = isFainted? && !@fainted
        ZReplays.told(@battle, "faint") { |replay| replay.fell(self) } if falls
        z_replays_faint(showMessage)
      end
    end
  end
end
