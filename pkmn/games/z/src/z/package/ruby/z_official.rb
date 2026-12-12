module ZOfficial
  DEX_ENTRY_SIZE = 76
  DEX_ABILITIES = 2
  DEX_TYPES = 8
  DEX_STATS = 10
  DEX_HIDDEN = 40
  REGULAR_SLOTS = 2
  HIDDEN_SLOTS = 4
  FORM_FIELDS = ["type1", "type2", "getBaseStats", "getAbilityList"]
  MULTI_HIT_FLINCH = 0xE00
  TRAPPING_SECONDARY = 0xE01
  ALLY_HEALING = 0xE02
  ALLY_HEAL_DIVISOR = 2
  THAW_READ = [["isConst?(thismove.id,PBMoves,:SCALD)", -1, ":FIRE) ||"]]
  THAWING_MOVE = :SCALD
  CONTACT_FLAG = 0x01
  THAW_FLAG = 0x40

  @species = {}
  @moves = {}
  @descriptions = {}
  @flagged = {}
  @minimize_moves = {}
  @thaws_target_moves = {}
  @thaw_reads = []
  @patched_dex = nil

  def self.species
    @species
  end

  def self.moves
    @moves
  end

  def self.descriptions
    @descriptions
  end

  def self.constant(mod, name)
    value = getConst(mod, name)
    raise ArgumentError, "#{mod} has no #{name}" unless value.is_a?(Integer)
    value
  end

  def self.install
    define_moves
    load_species
    load_moves
    load_flags
    load_effects
    install_hooks
    patch_dex_data if $PokemonTemp && $PokemonTemp.pokemonDexData
    ZPackage.log("official data applied: #{@species.size} species-forms, #{@moves.size} moves")
  end

  def self.define_moves
    flinch = Class.new(PokeBattle_Move_00F) do
      def pbIsMultiHit
        true
      end

      def pbNumHits(attacker)
        2
      end

      def canKingsRock?
        false
      end
    end
    Object.const_set(sprintf("PokeBattle_Move_%03X", MULTI_HIT_FLINCH), flinch)
    trapping = Class.new(PokeBattle_Move) do
      def pbAdditionalEffect(attacker, opponent)
        return if opponent.damagestate.substitute || opponent.isFainted?
        return if opponent.effects[PBEffects::MeanLook] >= 0 || opponent.pbHasType?(:GHOST)
        opponent.effects[PBEffects::MeanLook] = attacker.index
        @battle.pbDisplay(_INTL("¡{1} no pudo escapar!", opponent.pbThis))
      end
    end
    Object.const_set(sprintf("PokeBattle_Move_%03X", TRAPPING_SECONDARY), trapping)
    healing = Class.new(PokeBattle_Move) do
      attr_accessor :z_official_targets

      def pbOnStartUse(attacker)
        return super unless ZOfficial.ally_heal_blocked?(attacker, @z_official_targets)
        @battle.pbDisplay(_INTL("¡{1} no puede usar {2} debido a Anticura!", attacker.pbThis, name))
        false
      end

      def pbEffect(attacker, opponent, hitnum = 0, alltargets = nil, showanimation = true)
        return super unless ZOfficial.ally?(attacker, opponent)
        if opponent.hp == opponent.totalhp || opponent.effects[PBEffects::HealBlock] > 0
          @battle.pbDisplay(_INTL("No afecta a {1}...", opponent.pbThis(true)))
          return -1
        end
        pbShowAnimation(@id, attacker, opponent, hitnum, alltargets, showanimation)
        opponent.pbRecoverHP(opponent.totalhp / ZOfficial::ALLY_HEAL_DIVISOR, true)
        @battle.pbDisplay(_INTL("¡{1} recuperó su salud!", opponent.pbThis))
        0
      end
    end
    Object.const_set(sprintf("PokeBattle_Move_%03X", ALLY_HEALING), healing)
  end

  def self.ally?(user, target)
    !target.nil? && !target.equal?(user) && !user.pbIsOpposing?(target.index)
  end

  def self.ally_heal_blocked?(user, targets)
    user.effects[PBEffects::HealBlock] > 0 && !targets.nil? && targets.any? { |target| ally?(user, target) }
  end

  def self.load_effects
    ZOfficialData::MINIMIZE_MOVES.each { |name| @minimize_moves[constant(PBMoves, name)] = true }
    ZOfficialData::THAWS_TARGET_MOVES.each { |name| @thaws_target_moves[constant(PBMoves, name)] = true }
    @thaw_reads = ZAbilities.script_reads(ZAbilities::BATTLER_SCRIPT, THAW_READ)
  end

  def self.minimize?(id)
    @minimize_moves.has_key?(id)
  end

  def self.thaw_read?(frame)
    ZAbilities.read?(@thaw_reads, frame)
  end

  def self.thaws_target?(id)
    @thaws_target_moves.has_key?(id)
  end

  def self.load_species
    ZOfficialData::SPECIES.each do |name, form, types, stats, regular, hidden|
      type_ids = types.map { |type| constant(PBTypes, type) }
      abilities = nil
      if regular
        abilities = []
        regular.each_with_index { |ability, index| abilities.push([constant(PBAbilities, ability), index]) }
        hidden.each_with_index do |ability, index|
          abilities.push([constant(PBAbilities, ability), REGULAR_SLOTS + index])
        end
      end
      @species[[constant(PBSpecies, name), form]] = {
        "type1" => type_ids[0],
        "type2" => type_ids[1] || type_ids[0],
        "getBaseStats" => stats,
        "getAbilityList" => abilities
      }
    end
  end

  def self.load_moves
    ZOfficialData::MOVES.each do |name, function, power, type, category, accuracy, pp, chance, priority, description|
      id = constant(PBMoves, name)
      @moves[id] = [function, power, constant(PBTypes, type), category, accuracy, pp, chance, priority]
      @descriptions[id] = description
    end
  end

  def self.load_flags
    [[CONTACT_FLAG, ZOfficialData::CONTACT_MOVES], [THAW_FLAG, ZOfficialData::DEFROST_MOVES]].each do |flag, names|
      moves = {}
      names.each { |name| moves[constant(PBMoves, name)] = true }
      @flagged[flag] = moves
    end
  end

  def self.apply_flags(data, id)
    @flagged.each do |flag, moves|
      next unless @moves.has_key?(id) || moves.has_key?(id)
      flags = data.flags
      data.instance_variable_set(:@flags, moves.has_key?(id) ? flags | flag : flags & ~flag)
    end
  end

  def self.apply_struggle(move)
    return unless @flagged[CONTACT_FLAG][constant(PBMoves, "STRUGGLE")]
    move.instance_variable_set(:@flags, move.flags | CONTACT_FLAG)
  end

  def self.message(type, id)
    if type == MessageTypes::Abilities || type == MessageTypes::AbilityDescs
      return ZAbilities.message(type, id)
    elsif type == MessageTypes::MoveDescriptions
      return @descriptions[id]
    elsif type == MessageTypes::ItemDescriptions
      return nil unless $ItemData && pbIsMachine?(id)
      move = $ItemData[id][ITEMMACHINE]
      return @descriptions[move] || MessageTypes.get(MessageTypes::MoveDescriptions, move)
    end
    nil
  end

  def self.form_value(func, pokemon)
    return nil unless FORM_FIELDS.include?(func) && pokemon.is_a?(PokeBattle_Pokemon)
    entry = @species[[pokemon.species, pokemon.form]]
    return nil unless entry
    value = entry[func]
    return nil if value.nil?
    value.is_a?(Array) ? value.map { |item| item.is_a?(Array) ? item.dup : item } : value
  end

  def self.apply_move(data, id)
    official = @moves[id]
    return unless official
    function, power, type, category, accuracy, pp, chance, priority = official
    data.instance_variable_set(:@function, function)
    data.instance_variable_set(:@basedamage, power) unless power.nil?
    data.instance_variable_set(:@type, type)
    data.instance_variable_set(:@category, category)
    data.instance_variable_set(:@accuracy, accuracy)
    data.instance_variable_set(:@totalpp, pp)
    data.instance_variable_set(:@addlEffect, chance)
    data.instance_variable_set(:@priority, priority)
  end

  def self.put_byte(data, offset, value)
    data[offset, 1] = value.chr
  end

  def self.put_word(data, offset, value)
    data[offset, 2] = [value].pack("v")
  end

  def self.patch_dex_data
    data = $PokemonTemp.pokemonDexData
    return if data.nil? || data.equal?(@patched_dex)
    @species.each do |(species, form), entry|
      next unless form == 0
      base = DEX_ENTRY_SIZE * (species - 1)
      put_byte(data, base + DEX_TYPES, entry["type1"])
      put_byte(data, base + DEX_TYPES + 1, entry["type2"])
      entry["getBaseStats"].each_with_index { |stat, index| put_byte(data, base + DEX_STATS + index, stat) }
      abilities = entry["getAbilityList"]
      next unless abilities
      regular = abilities.select { |_, index| index < REGULAR_SLOTS }.map { |ability, _| ability }
      hidden = abilities.select { |_, index| index >= REGULAR_SLOTS }.map { |ability, _| ability }
      REGULAR_SLOTS.times { |index| put_word(data, base + DEX_ABILITIES + 2 * index, regular[index] || 0) }
      HIDDEN_SLOTS.times { |index| put_word(data, base + DEX_HIDDEN + 2 * index, hidden[index] || 0) }
    end
    @patched_dex = data
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_official_open_dex_data, :pbOpenDexData
      def pbOpenDexData(&block)
        $PokemonTemp = PokemonTemp.new if !$PokemonTemp
        if !$PokemonTemp.pokemonDexData
          pbRgssOpen("Data/dexdata.dat", "rb") { |file| $PokemonTemp.pokemonDexData = file.read }
        end
        ZOfficial.patch_dex_data
        z_official_open_dex_data(&block)
      end
      private :pbOpenDexData, :z_official_open_dex_data
    end
    class << MultipleForms
      alias_method :z_official_call, :call
      def call(func, pokemon, *args)
        value = ZOfficial.form_value(func, pokemon)
        return value unless value.nil?
        z_official_call(func, pokemon, *args)
      end
    end
    class << MessageTypes
      alias_method :z_official_get, :get
      def get(type, id)
        value = ZOfficial.message(type, id)
        return value unless value.nil?
        z_official_get(type, id)
      end
    end
    PBMoveData.class_eval do
      alias_method :z_official_initialize, :initialize
      def initialize(moveid)
        z_official_initialize(moveid)
        ZOfficial.apply_move(self, moveid)
        ZOfficial.apply_flags(self, moveid)
      end
    end
    Object.class_eval do
      alias_method :z_official_is_const, :isConst?
      def isConst?(val, mod, constant)
        if constant == ZOfficial::THAWING_MOVE && ZOfficial.thaw_read?(caller[0].to_s)
          return ZOfficial.thaws_target?(val)
        end
        z_official_is_const(val, mod, constant)
      end
      private :isConst?, :z_official_is_const
    end
    PokeBattle_Move.class_eval do
      alias_method :z_official_tramples_minimize, :tramplesMinimize?
      def tramplesMinimize?(param = 1)
        return true if ZOfficial.minimize?(@id)
        z_official_tramples_minimize(param)
      end
    end
    PokeBattle_Battler.class_eval do
      alias_method :z_official_find_user, :pbFindUser
      def pbFindUser(choice, targets)
        user = z_official_find_user(choice, targets)
        move = choice[2]
        move.z_official_targets = targets if move.respond_to?(:z_official_targets=)
        user
      end
    end
    PokeBattle_Struggle.class_eval do
      alias_method :z_official_initialize, :initialize
      def initialize(battle, move)
        z_official_initialize(battle, move)
        ZOfficial.apply_struggle(self)
      end
    end
  end
end
