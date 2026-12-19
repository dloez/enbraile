module ZActions
  PATH = "/api/series/%d/sync/actions"
  NOTICE = "Un admin ha revivido a %s."
  REVIVE = "revive"
  UNAPPLIED = "unapplied"
  NOT_FOUND = "not in the party or the PC"
  NOT_FALLEN = "not fallen"
  NOT_MADE = "the game failed to make it"

  @offered = []
  @fetch_due = false
  @pending = []
  @pending_game = nil
  @applying = false
  @fetches = 0
  @applied = []
  @refused = []

  class << self
    attr_reader :offered, :pending, :fetches, :applied, :refused
  end

  def self.install
    PokemonGlobalMetadata.send(:attr_accessor, :z_actions_done)
    ZPackage.log("admin actions ready")
  end

  def self.on?
    ZPackage.applied? && !ZSync.player.nil?
  end

  def self.done
    $PokemonGlobal.z_actions_done ||= []
  end

  def self.drop_pending
    @pending = []
    @pending_game = $PokemonGlobal
  end

  def self.known?(id)
    drop_pending unless @pending_game.equal?($PokemonGlobal)
    done.include?(id) || @pending.any? { |action| action["id"] == id }
  end

  def self.offer(ids)
    return unless ids.is_a?(Array) && on?
    @offered = ids
    drop_pending unless @pending_game.equal?($PokemonGlobal)
    fresh = ids.select { |id| id.is_a?(String) && !known?(id) }
    gone = @pending.map { |action| action["id"] }.reject { |id| ids.include?(id) }
    return if fresh.empty? && gone.empty?
    @fetch_due = true
    ZPackage.log("admin actions offered: #{fresh.join(', ')}") unless fresh.empty?
    ZPackage.log("admin actions held but no longer offered: #{gone.join(', ')}") unless gone.empty?
  end

  def self.ask
    @fetch_due = true
  end

  def self.fetch_due?
    @fetch_due && on?
  end

  def self.path
    sprintf(PATH, ZSync.player["series"])
  end

  def self.fetching
    @fetch_due = false
    @fetches += 1
  end

  def self.refuse(reason)
    @refused.push(reason)
    ZPackage.log("admin actions refused: #{reason}")
    false
  end

  def self.takes?(action)
    return false unless action.is_a?(Hash) && action["id"].is_a?(String)
    return action["personalId"].is_a?(Integer) if action["kind"] == REVIVE
    ZTeamChanges.kind?(action) ? ZTeamChanges.change?(action) : ZGifts.gift?(action)
  end

  def self.withdraw(actions)
    drop_pending unless @pending_game.equal?($PokemonGlobal)
    ids = actions.map { |action| action.is_a?(Hash) ? action["id"] : nil }
    gone = @pending.reject { |action| ids.include?(action["id"]) }
    return if gone.empty?
    @pending = @pending.select { |action| ids.include?(action["id"]) }
    ZPackage.log("admin actions withdrawn by the site: #{gone.map { |action| action['id'] }.join(', ')}")
  end

  def self.fetched(text, headers)
    match = ZSettings::SIGNATURE.match(headers.to_s)
    return refuse("no signature") unless match
    return refuse("signature does not match") unless ZSync.hmac_hex(ZSync.player["key"], text) == match[1].downcase
    file = ZPackageJSON.decode(text)
    return refuse("not { actions }") unless file.is_a?(Hash) && file["actions"].is_a?(Array)
    withdraw(file["actions"])
    taken = []
    file["actions"].each do |action|
      unless takes?(action)
        ZPackage.log("admin action skipped, not one the game takes: #{ZPackageJSON.encode(action)}")
        next
      end
      next if known?(action["id"])
      @pending.push(action)
      taken.push(action["id"])
    end
    ZPackage.log("admin actions fetched, signed: #{taken.size} new of #{file['actions'].size}#{taken.empty? ? '' : " (#{taken.join(', ')})"}")
    true
  rescue Exception => error
    refuse("#{error.class}: #{error.message}")
  end

  def self.announce(text)
    Kernel.pbMessage(text)
  end

  def self.target(personal_id)
    ZSync.all_pokemon.find { |pokemon| pokemon.personalID == personal_id }
  end

  def self.taken(action)
    yield
    done.push(action["id"])
    ZAutosave.event(ZAutosave::ADMIN)
    @applied.push(action["id"])
  end

  def self.unapplied(action, reason)
    done.push(action["id"])
    ZAutosave.event(ZAutosave::ADMIN)
    ZSync.event(UNAPPLIED, "action" => action["id"], "reason" => reason)
    what = action["personalId"] || action["item"] || action["species"]
    ZPackage.log("admin action #{action['id']} not applied: #{what} #{reason}")
  end

  def self.revive(action)
    pokemon = target(action["personalId"])
    return NOT_FOUND unless pokemon
    return NOT_FALLEN unless ZNuzlocke.dead?(pokemon)
    taken(action) do
      ZNuzlocke.revive(pokemon)
      ZSync.revived(action["id"], pokemon)
    end
    ZPackage.log("admin action #{action['id']}: #{ZSync.species_name(pokemon)} revived at #{pokemon.hp} HP")
    announce(sprintf(NOTICE, pokemon.name))
    nil
  end

  def self.run(action)
    return revive(action) if action["kind"] == REVIVE
    ZTeamChanges.kind?(action) ? ZTeamChanges.apply(action) : ZGifts.give(action)
  end

  def self.held?(action)
    ZGifts.held?(action) || ZTeamChanges.held?(action)
  end

  def self.apply(action)
    @applying = true
    reason = run(action)
    unapplied(action, reason) if reason
  rescue StandardError => error
    ZPackage.log_exception("admin action apply", error)
    unapplied(action, NOT_MADE) unless done.include?(action["id"])
  ensure
    @applying = false
    @pending.delete(action)
  end

  def self.update
    return if @pending.empty?
    return drop_pending unless @pending_game.equal?($PokemonGlobal)
    return unless !@applying && ZPackage.applied? && ZAutosave.due.empty? && ZNuzlocke.map_idle? && !$game_temp.in_battle
    action = @pending.find { |one| !held?(one) }
    apply(action) if action
  rescue StandardError => error
    ZPackage.log_exception("admin action apply", error)
  end

  def self.forget
    drop_pending
    @fetch_due = false
    @offered = []
  end
end
