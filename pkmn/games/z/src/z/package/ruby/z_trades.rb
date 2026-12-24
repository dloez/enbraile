module ZTrades
  CONDITION = 111
  ON_SCRIPT = 12
  SCRIPT = 355
  GIVES_FIRST = "pbRemovePokemonAt(0)"
  GETS = /\ApbAddPokemon\(:\w+,\d+\)\z/
  EXPERT = "Le Prodige"
  EXPERTS = { 25 => "Dandelio" }
  REDRAWS = 100
  ASKS_FIRST = /\A\$Trainer\.pokemonParty\[0\]\.species==PBSpecies::(\w+)\z/
  FALLEN = "{1} ha caído: no puedes darlo en un intercambio."
  ALONE = "{1} es el único Pokémon en pie de tu equipo: no puedes darlo en un intercambio."

  @trading = false
  @given = nil
  @giving = false

  def self.install
    install_hooks
    ZPackage.log("trades ready: the Pokémon offered is the one given and none the player has had, and none fallen is taken")
  end

  def self.on?
    ZDraw.on?
  end

  def self.trading?
    @trading
  end

  def self.trading
    @trading = true
    $cachedTrade = {}
    yield
  ensure
    @trading = false
    ZDraw.offer(nil)
  end

  def self.place
    [$game_map ? $game_map.map_id : 0, ZDraw.event_id]
  end

  def self.made
    $PokemonGlobal.z_trades ||= {}
  end

  def self.pick
    map, event = place
    fresh([ZDraw::TRADE, map, event, made[[map, event]] || 0], [0, ZDraw.catch_max])
  end

  def self.giving?
    @giving
  end

  def self.fresh(parts, window = nil)
    all, forms = ZDraw.pool(ZDraw.badges, true, window)
    had = ZFallen.had
    first = ZDraw.pick_from(all, forms, parts)
    return first unless had[first[0]]
    REDRAWS.times do |count|
      pick = ZDraw.pick_from(all, forms, ZDraw.extend_parts(parts, count))
      return pick unless had[pick[0]]
    end
    left = all.reject { |species| had[species] }
    left.empty? ? first : ZDraw.pick_from(left, forms, parts)
  end

  def self.offers(pokemon)
    species, form = pick
    ZDraw.offer([species, form])
    ZPackage.log("trade offered: #{ZCaptures.species_name(species)} form #{form} for #{ZCaptures.species_name(pokemon.species)}")
    [species]
  end

  def self.traded(given, got)
    made[place] = (made[place] || 0) + 1
    ZPackage.log("traded #{ZCaptures.species_name(given.species)} for #{ZCaptures.species_name(got.species)}")
    send(:pbNickname, got)
    made_with(given, got, EXPERTS.fetch(place[0], EXPERT))
  end

  def self.made_with(given, got, trader = nil)
    ZSync.traded(given, got, trader)
    ZAutosave.event(ZAutosave::TRADE)
  end

  def self.takes
    given = $Trainer.party[0]
    taken = yield
    @given = taken ? given : nil
    taken
  end

  def self.gives
    @giving = !@given.nil?
    yield
  ensure
    @giving = false
    @given = nil
  end

  def self.added(got)
    return unless @given
    given = @given
    @given = nil
    made_with(given, got)
  end

  def self.refused(message, pokemon)
    Kernel.pbMessage(_INTL(message, pokemon.name))
    false
  end

  def self.takes_first?(name)
    pokemon = $Trainer.party[0]
    return false if pokemon.nil? || pokemon.isEgg? || pokemon.species != getConst(PBSpecies, name)
    return refused(FALLEN, pokemon) if ZNuzlocke.dead?(pokemon)
    others = $Trainer.party.any? { |member| !member.equal?(pokemon) && !member.isEgg? && member.hp > 0 }
    others || refused(ALONE, pokemon)
  end

  def self.gives_first?(entry)
    entry.code == SCRIPT && entry.parameters[0] == GIVES_FIRST
  end

  def self.script(entry, source)
    RPG::EventCommand.new(SCRIPT, entry.indent, [source])
  end

  def self.event_list(list)
    return list unless ZPackage.applied? && list.is_a?(Array) && list.any? { |entry| gives_first?(entry) }
    list.map do |entry|
      next script(entry, "ZTrades.takes { #{GIVES_FIRST} }") if gives_first?(entry)
      next script(entry, "ZTrades.gives { #{entry.parameters[0]} }") if entry.code == SCRIPT && entry.parameters[0] =~ GETS
      next entry unless entry.code == CONDITION && entry.parameters[0] == ON_SCRIPT &&
                        entry.parameters[1].to_s =~ ASKS_FIRST
      RPG::EventCommand.new(CONDITION, entry.indent, [ON_SCRIPT, "ZTrades.takes_first?(:#{$1})"])
    end
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_trades)
    TradeExpert.class_eval do
      alias_method :z_trades_initialize, :initialize
      def initialize(margin = 0.1)
        return z_trades_initialize(margin) unless ZTrades.on?
        ZTrades.trading { z_trades_initialize(margin) }
      end

      alias_method :z_trades_fetch_equal_species, :fetchEqualSpecies
      def fetchEqualSpecies(poke, margin = 0.1)
        return z_trades_fetch_equal_species(poke, margin) unless ZTrades.trading?
        ZTrades.offers(poke)
      end

      alias_method :z_trades_trade_poke, :tradePoke
      def tradePoke(give, recv)
        given = $Trainer.party[give]
        z_trades_trade_poke(give, recv)
        ZTrades.traded(given, $Trainer.party[give]) if ZTrades.trading?
      end
    end
    PokemonScreen.class_eval do
      alias_method :z_trades_choose_able, :pbChooseAblePokemon
      def pbChooseAblePokemon(able, *rest)
        return z_trades_choose_able(able, *rest) unless ZTrades.trading?
        z_trades_choose_able(proc { |pokemon| able.call(pokemon) && !ZNuzlocke.dead?(pokemon) }, *rest)
      end
    end
    Interpreter.class_eval do
      alias_method :z_trades_setup, :setup
      def setup(list, event_id, map_id = nil)
        z_trades_setup(ZTrades.event_list(list), event_id, map_id)
      end
    end
  end
end
