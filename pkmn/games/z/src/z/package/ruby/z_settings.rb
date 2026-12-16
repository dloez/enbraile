module ZSettings
  STORED_FILE = "z_site_settings.json"
  PATH = "/api/series/%d/sync/settings"
  SIGNATURE = /^x-z-signature:[ \t]*([0-9a-f]{64})[ \t]*\r?$/i
  STORED = /\A\{"signature":"([0-9a-f]{64})","file":/
  NOTICE = "Los ajustes de la Randomlocke se han actualizado a la versión %d."

  @base = nil
  @offered = nil
  @fetch_due = false
  @pending = nil
  @fetches = 0
  @applied = []
  @refused = []

  class << self
    attr_reader :offered, :pending, :fetches, :applied, :refused
  end

  def self.install
    @base = { "version" => ZPackage.settings_version, "settings" => ZPackage.settings }
    read_stored
    ZPackage.log("settings sync ready: version #{ZPackage.settings_version} in use, #{@base['version']} in the package")
  end

  def self.on?
    ZPackage.applied? && !ZSync.player.nil?
  end

  def self.stored_file
    RTP.getSaveFileName(STORED_FILE)
  end

  def self.known_version
    @pending ? @pending["version"] : ZPackage.settings_version
  end

  def self.refuse(where, reason)
    @refused.push([where, reason])
    ZPackage.log("settings #{where} refused: #{reason}")
    nil
  end

  def self.accept(where, text, signature)
    player = ZSync.player
    return refuse(where, "no #{ZSync::PLAYER_FILE}") unless player
    return refuse(where, "no signature") unless signature.is_a?(String) && signature =~ /\A[0-9a-f]{64}\z/i
    return refuse(where, "signature does not match") unless ZSync.hmac_hex(player["key"], text) == signature.downcase
    file = ZPackageJSON.decode(text)
    unless file.is_a?(Hash) && file["version"].is_a?(Integer) && file["settings"].is_a?(Hash)
      return refuse(where, "not { version, applies, settings }")
    end
    missing = @base["settings"].keys.reject { |key| file["settings"].has_key?(key) }
    return refuse(where, "no #{missing.sort.join(', ')}") unless missing.empty?
    file
  rescue Exception => error
    refuse(where, "#{error.class}: #{error.message}")
  end

  def self.read_stored
    path = stored_file
    return unless ZSync.player && File.exist?(path)
    text = File.open(path, "rb") { |io| io.read }
    match = STORED.match(text)
    return refuse("stored", "#{path} is not one the game wrote") unless match && text[-1, 1] == "}"
    file = accept("stored", text[match[0].size...-1], match[1])
    return unless file
    if file["version"] <= ZPackage.settings_version
      ZPackage.log("settings version #{file['version']} stored, not newer than #{ZPackage.settings_version}")
      return
    end
    ZPackage.use_settings(file)
    ZPackage.log("settings version #{file['version']} read from #{path}")
  rescue Exception => error
    refuse("stored", "#{error.class}: #{error.message}")
  end

  def self.offer(version)
    return unless version.is_a?(Integer)
    @offered = version
    return if version <= known_version
    @fetch_due = true
    ZPackage.log("settings version #{version} offered, #{known_version} known")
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

  def self.fetched(text, headers)
    match = SIGNATURE.match(headers.to_s)
    file = accept("fetched", text, match ? match[1] : nil)
    return false unless file
    if file["version"] <= known_version
      ZPackage.log("settings version #{file['version']} fetched, not newer than #{known_version}")
      return false
    end
    ZSync.write(stored_file, "{\"signature\":\"#{match[1].downcase}\",\"file\":#{text}}")
    @pending = file
    ZPackage.log("settings version #{file['version']} fetched, signed, kept in #{stored_file}")
    true
  end

  def self.changed(old, new)
    (old.keys | new.keys).select { |key| old[key] != new[key] }.sort
  end

  def self.announce(text)
    Kernel.pbMessage(text)
  end

  def self.update
    return unless @pending && ZPackage.applied? && ZAutosave.due.empty? && ZNuzlocke.map_idle? && !$game_temp.in_battle
    file = @pending
    @pending = nil
    keys = changed(ZPackage.settings, file["settings"])
    from = ZPackage.settings_version
    ZPackage.use_settings(file)
    @applied.push([from, file["version"], keys])
    ZPackage.log("settings version #{file['version']} applied over #{from}: #{keys.join(', ')}")
    announce(sprintf(NOTICE, file["version"]))
  rescue Exception => error
    ZPackage.log_exception("settings apply", error)
  end

  def self.forget
    path = stored_file
    File.delete(path) if File.exist?(path)
    @pending = nil
    @fetch_due = false
    @offered = nil
    ZPackage.use_settings(@base)
    ZPackage.log("settings back to the package's version #{@base['version']}")
  end
end
