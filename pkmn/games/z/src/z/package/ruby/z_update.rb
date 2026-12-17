module ZUpdate
  PATH = "/api/series/%d/sync/release"
  RELEASE_FILE = "z_release.json"
  MKXP_FILE = "mkxp.json"
  VERSION_FILE = "z_package_version.rb"
  MANIFEST_FILE = "z_update_manifest.json"
  HEADERS_FILE = "z_update_headers.txt"
  BODY_FILE = "z_update_body.bin"
  SCRIPT_FILE = "z_update.js"
  MANIFEST_MS = 30_000
  BODY_MS = 120_000
  ROUNDS = 2
  HASH = /\A[0-9a-f]{64}\z/
  SAVE = /\.rxdata\z/i
  UPDATING_TITLE = "%s: actualizando a la v%d"

  @process = nil
  @step = nil
  @started = 0
  @answer = nil
  @client = nil
  @rounds = 0
  @manifest = nil
  @manifest_text = nil
  @outcome = nil
  @reason = nil
  @written = []
  @restart_due = false
  @title_changed = false

  class << self
    attr_reader :outcome, :reason, :written, :manifest, :step, :client, :rounds
  end

  def self.install
    ZSync.read_player
    unless ZSync.player
      @outcome = "off"
      return ZPackage.log("update off, no #{ZSync::PLAYER_FILE}")
    end
    start
  end

  def self.reset
    finish_process(false) if @process
    @step = nil
    @rounds = 0
    @manifest = nil
    @manifest_text = nil
    @outcome = nil
    @reason = nil
    @written = []
    @restart_due = false
  end

  def self.start
    @rounds += 1
    @outcome = nil
    @reason = nil
    fetch("manifest", path, MANIFEST_FILE, HEADERS_FILE)
  end

  def self.api(dll, name, args, ret)
    ZSync.api(dll, name, args, ret)
  end

  def self.tick
    api("kernel32", "GetTickCount", "", "L").call
  end

  def self.elapsed
    (tick - @started) & 0xFFFFFFFF
  end

  def self.path
    sprintf(PATH, ZSync.player["series"])
  end

  def self.file(name)
    RTP.getSaveFileName(name).gsub("/", "\\")
  end

  def self.read(path)
    File.open(path, "rb") { |io| io.read }
  end

  def self.fetch(step, address, answer, headers)
    @answer = file(answer)
    headers = headers ? file(headers) : nil
    [@answer, headers].compact.each { |name| File.delete(name) if File.exist?(name) }
    signature = ZSync.hmac_hex(ZSync.player["key"], address)
    @client, line = ZSync.command(signature, ZSync.url(address), nil, @answer, headers, file(SCRIPT_FILE))
    @started = tick
    @step = step
    @process = ZSync.launch(line)
    ZPackage.log("update #{step} fetch #{@rounds} by #{@client}")
  rescue Exception => error
    @process = nil
    @step = nil
    stop("failed", "#{step} fetch could not start: #{error.class}: #{error.message}")
  end

  def self.limit
    @step == "manifest" ? MANIFEST_MS : BODY_MS
  end

  def self.finish_process(done)
    process = @process
    @process = nil
    api("kernel32", "TerminateProcess", "LL", "L").call(process, 1) unless done
    code = "\0" * 4
    api("kernel32", "GetExitCodeProcess", "LP", "L").call(process, code)
    api("kernel32", "CloseHandle", "L", "L").call(process)
    code.unpack("L")[0]
  end

  def self.update
    advance(0) if @process
    restart if @restart_due
  end

  def self.settle
    while @process
      advance([limit - elapsed, 0].max)
    end
    restart if @restart_due
  rescue Exception => error
    ZPackage.log_exception("update settle", error)
  end

  def self.advance(wait)
    done = api("kernel32", "WaitForSingleObject", "LL", "L").call(@process, wait) != ZSync::WAIT_TIMEOUT
    return unless done || elapsed > limit
    took = elapsed
    seconds = limit / 1000
    exit = finish_process(done)
    step = @step
    @step = nil
    answered = done && exit == 0 && File.exist?(@answer)
    return failed(step, "#{@client}: #{done ? "exit #{exit}" : "no answer in #{seconds} s"}") unless answered
    ZPackage.log("update #{step} fetched by #{@client} in #{took} ms")
    step == "manifest" ? manifest_fetched : body_fetched
  rescue Exception => error
    @process = nil
    @step = nil
    stop("failed", "#{error.class}: #{error.message}")
  end

  def self.failed(step, why)
    if step == "body" && @rounds < ROUNDS
      ZPackage.log("update body fetch failed (#{why}), asking for the manifest again")
      return start
    end
    stop("failed", "#{step} fetch failed (#{why})")
  end

  def self.stop(outcome, reason)
    @outcome = outcome
    @reason = reason
    @manifest = nil if outcome != "written"
    File.delete(file(BODY_FILE)) if File.exist?(file(BODY_FILE))
    if @title_changed
      System.set_window_title(ZPackage::TITLE)
      @title_changed = false
    end
    ZPackage.log("update #{outcome}: #{reason}")
  rescue Exception => error
    ZPackage.log_exception("update stop", error)
  end

  def self.unsafe?(path)
    return true unless path.is_a?(String) && !path.empty? && path !~ /[\\:\0]/
    return true if path.split("/", -1).any? { |part| part.empty? || part == "." || part == ".." }
    path.downcase == ZSync::PLAYER_FILE || path =~ SAVE ? true : false
  end

  def self.manifest_problem(manifest)
    return "not { build, packageVersion, commit, files }" unless manifest.is_a?(Hash) &&
                                                                manifest["packageVersion"].is_a?(Integer) &&
                                                                manifest["files"].is_a?(Array)
    seen = {}
    manifest["files"].each do |entry|
      return "a file not { path, sha256, size }" unless entry.is_a?(Hash) && entry["sha256"].is_a?(String) &&
                                                         entry["sha256"] =~ HASH && entry["size"].is_a?(Integer) &&
                                                         entry["size"] >= 0
      return "a file the game never writes: #{entry['path'].inspect}" if unsafe?(entry["path"])
      return "#{entry['path']} named twice" if seen[entry["path"].downcase]
      seen[entry["path"].downcase] = true
    end
    return "no #{RELEASE_FILE}" unless manifest["files"].any? { |entry| entry["path"] == RELEASE_FILE }
    nil
  end

  def self.release_entry(manifest)
    manifest["files"].find { |entry| entry["path"] == RELEASE_FILE }
  end

  def self.installed?(manifest)
    entry = release_entry(manifest)
    return false unless File.exist?(RELEASE_FILE)
    held = read(RELEASE_FILE)
    held.size == entry["size"] && ZSync.digest_hex(held) == entry["sha256"]
  end

  def self.signed(text, headers)
    match = ZSettings::SIGNATURE.match(headers.to_s)
    return "no signature" unless match
    return "signature does not match" unless ZSync.hmac_hex(ZSync.player["key"], text) == match[1].downcase
    nil
  end

  def self.manifest_fetched
    text = read(@answer)
    headers = file(HEADERS_FILE)
    problem = signed(text, File.exist?(headers) ? read(headers) : nil)
    return stop("refused", "manifest: #{problem}") if problem
    manifest = ZPackageJSON.decode(text)
    problem = manifest_problem(manifest)
    return stop("refused", "manifest: #{problem}") if problem
    version = manifest["packageVersion"]
    running = ZPackage::VERSION
    return stop("current", "v#{version} served, v#{running} running") unless version > running
    return stop("installed", "v#{version}'s #{RELEASE_FILE} already in the game folder, v#{running} running") if installed?(manifest)
    @manifest = manifest
    @manifest_text = text
    bytes = manifest["files"].inject(0) { |sum, entry| sum + entry["size"] }
    ZPackage.log("update v#{version} served, v#{running} running: #{manifest['files'].size} files, #{bytes} bytes")
    System.set_window_title(sprintf(UPDATING_TITLE, ZPackage::TITLE, version))
    @title_changed = true
    fetch("body", "#{path}/#{ZSync.digest_hex(text)}", BODY_FILE, nil)
  end

  def self.body_problem(manifest, body)
    total = manifest["files"].inject(0) { |sum, entry| sum + entry["size"] }
    return "the body is #{body.size} bytes, the manifest's files #{total}" unless body.size == total
    offset = 0
    manifest["files"].each do |entry|
      data = body[offset, entry["size"]]
      offset += entry["size"]
      return "#{entry['path']} does not match its SHA-256" unless ZSync.digest_hex(data) == entry["sha256"]
    end
    nil
  end

  def self.split(manifest, body)
    files = []
    offset = 0
    manifest["files"].each do |entry|
      files.push([entry["path"], body[offset, entry["size"]]])
      offset += entry["size"]
    end
    files
  end

  def self.write_order(files)
    last = [MKXP_FILE, VERSION_FILE, RELEASE_FILE]
    order = files.reject { |name, _data| last.include?(name) }
    last.each do |name|
      found = files.find { |held, _data| held == name }
      order.push(found) if found
    end
    order
  end

  def self.make_folders(path)
    folder = nil
    path.split("/")[0...-1].each do |part|
      folder = folder ? "#{folder}/#{part}" : part
      Dir.mkdir(folder) unless File.directory?(folder)
    end
  end

  def self.staged(name)
    "#{name}.tmp"
  end

  def self.stage(files)
    files.each do |name, data|
      make_folders(name)
      File.open(staged(name), "wb") { |io| io.write(data) }
      raise IOError, "#{staged(name)} was not kept whole" unless read(staged(name)) == data
    end
  end

  def self.put_in_place(files)
    replaced = []
    stage(files)
    files.each do |name, _data|
      old = File.exist?(name) ? read(name) : nil
      ZSync.replace(staged(name), name)
      replaced.push([name, old])
    end
    @written = replaced.map { |name, _old| name }
  rescue Exception
    put_back(replaced)
    files.each { |name, _data| undo(staged(name)) { File.delete(staged(name)) if File.exist?(staged(name)) } }
    raise
  end

  def self.undo(name)
    yield
  rescue Exception => error
    ZPackage.log_exception("update undo #{name}", error)
  end

  def self.put_back(replaced)
    replaced.reverse.each do |name, old|
      undo(name) { old ? ZSync.write(name, old) : File.delete(name) }
    end
    ZPackage.log("update stopped, #{replaced.size} files put back") unless replaced.empty?
  end

  def self.body_fetched
    started = tick
    body = read(@answer)
    manifest = @manifest
    problem = body_problem(manifest, body)
    return stop("refused", "body: #{problem}") if problem
    @written = []
    put_in_place(write_order(split(manifest, body)))
    version = manifest["packageVersion"]
    took = (tick - started) & 0xFFFFFFFF
    if title?
      stop("written", "v#{version}: #{@written.size} files checked and written in #{took} ms, #{RELEASE_FILE} last; restarting")
      @restart_due = true
    else
      stop("written", "v#{version}: #{@written.size} files checked and written in #{took} ms, #{RELEASE_FILE} last; " \
                      "a game is loaded, so v#{version} runs from the next start")
    end
  end

  def self.title?
    $PokemonGlobal.nil?
  end

  def self.program
    buffer = "\0" * 2048
    length = api("kernel32", "GetModuleFileNameW", "LPL", "L").call(0, buffer, 1024)
    raise "GetModuleFileNameW failed" if length == 0
    buffer[0, length * 2].unpack("v*").pack("U*")
  end

  def self.restart
    @restart_due = false
    begin
      program_path = program
      process = ZSync.launch(ZSync.quote(program_path), 0)
      api("kernel32", "CloseHandle", "L", "L").call(process)
      ZPackage.log("update restarting: #{program_path} started, this game ends")
      ($AtExitProcs || []).each do |proc|
        begin
          proc.call
        rescue Exception
          nil
        end
      end
    rescue Exception => error
      return ZPackage.log("update restart failed (#{error.class}: #{error.message}); the next start runs the update")
    end
    api("kernel32", "ExitProcess", "L", "V").call(0)
  end
end
