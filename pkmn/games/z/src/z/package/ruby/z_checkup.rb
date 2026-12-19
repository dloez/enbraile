module ZCheckup
  FILE = "z_checkup.json"
  STEP_FILE = "z_checkup_step.txt"
  PROBE_FILE = "z_checkup_probe.bin"
  SCRIPT_FILE = "z_checkup.js"
  SCRIPT = "WScript.Quit(0);\r\n"
  SPRITE = "Graphics/Battlers/774_1.png"
  STEPS = %w(win32api sha256 hmac digest-loop compute save-folder game-folder process graphics)
  PROBES = { "win32api" => :probe_win32api, "sha256" => :probe_sha256, "hmac" => :probe_hmac,
             "digest-loop" => :probe_digest_loop, "compute" => :probe_compute, "save-folder" => :probe_save_folder,
             "game-folder" => :probe_game_folder, "process" => :probe_process, "graphics" => :probe_graphics }
  CLOSED = "the game closed during this step"
  SHA256_ABC = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  HMAC_KEY = "Jefe"
  HMAC_DATA = "what do ya want for nothing?"
  HMAC_JEFE = "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843"
  BUFFER_BLOCKS = 4096
  BUFFER_SHA256 = "fbbab289f7f94b25736c58be46a994c441fd02552cc6022352e3d86d2fab7c83"
  BUFFER_HMAC = "2f4155dd1a08c51950450eda5948617f61a042b6fc5df2bb251756b7cf0f0d94"
  LOOP_MS = 1500
  PROBE_BYTES = 262_144
  PROCESS_MS = 5000
  COMPUTE_SEED = 20_261_219
  COMPUTE_ROUNDS = 150_000
  COMPUTE_ITEMS = 20_000
  COMPUTE_ANSWER = [588_173_436, "fc9de7133f552041", 20_000]
  BITMAP_SIDE = 1024
  FILL = [200, 40, 90, 255]
  KINDS = { "win32api" => :sign, "sha256" => :sign, "hmac" => :sign, "process" => :sign, "save-folder" => :save,
            "game-folder" => :update, "graphics" => :draw, "digest-loop" => :unstable, "compute" => :unstable }
  PROBLEMS = { :sign => "no puede firmar ni enviar tu partida al sitio", :save => "no puede guardar la partida con seguridad",
               :update => "no puede actualizarse solo", :draw => "no dibuja bien los gráficos" }
  UNSTABLE = "Tu PC ha dado resultados erróneos o el juego se cerró mientras lo ponía a prueba, algo que pasa con " \
             "CPUs inestables: se arregla bajando la frecuencia de la CPU o quitando el overclock."
  NOTICE = "Comprobación del PC: %s Avisa a un admin y mándale el archivo z_checkup.json de la carpeta de partidas " \
           "guardadas, y bridge.log si lo tienes. Puedes seguir jugando."
  GAME_FAILS = "el juego %s."

  @steps = []
  @notice = nil
  @buffer = nil
  @hooked = false

  class << self
    attr_reader :steps, :notice
  end

  def self.install
    install_hooks
    left = left_step
    record = read_record
    if left.nil? && record && record["package"] == ZPackage::VERSION
      return ZPackage.log("checkup done for v#{ZPackage::VERSION}, skipped")
    end
    run(left, record)
  end

  def self.file(name)
    RTP.getSaveFileName(name)
  end

  def self.read(path)
    File.open(path, "rb") { |io| io.read }
  end

  def self.write_plain(path, text)
    File.open(path, "wb") do |io|
      io.write(text)
      io.flush
      io.fsync
    end
  end

  def self.left_step
    path = file(STEP_FILE)
    return nil unless File.exist?(path)
    name = read(path).strip
    name.empty? ? "start" : name
  rescue StandardError => error
    ZPackage.log_exception("checkup breadcrumb read", error)
    nil
  end

  def self.read_record
    path = file(FILE)
    return nil unless File.exist?(path)
    record = ZPackageJSON.decode(read(path))
    record.is_a?(Hash) && record["steps"].is_a?(Array) ? record : nil
  rescue StandardError => error
    ZPackage.log_exception("checkup record read", error)
    nil
  end

  def self.closed_before(record)
    return [] unless record && record["package"] == ZPackage::VERSION
    record["steps"].select { |step| step.is_a?(Hash) && step["detail"] == CLOSED }.map { |step| step["name"] }
  end

  def self.keep
    write_plain(file(FILE), ZPackageJSON.encode("package" => ZPackage::VERSION, "at" => Time.now.to_i, "steps" => @steps))
  end

  def self.breadcrumb(name)
    write_plain(file(STEP_FILE), name)
  end

  def self.clear_breadcrumb
    path = file(STEP_FILE)
    File.delete(path) if File.exist?(path)
  end

  def self.safely(what)
    yield
  rescue StandardError => error
    ZPackage.log_exception("checkup #{what}", error)
  end

  def self.elapsed(started)
    ((Time.now - started) * 1000).round
  end

  def self.run(left = left_step, record = read_record)
    started = Time.now
    @notice = nil
    closed = closed_before(record)
    closed.each { |name| ZPackage.log("checkup step #{name} skipped: the game closed during it at an earlier start") }
    if left
      ZPackage.log("checkup step #{left} never finished last start")
      closed.push(left) unless closed.include?(left)
    end
    @steps = closed.map { |name| { "name" => name, "ok" => false, "ms" => 0, "detail" => CLOSED } }
    safely("record") { keep } unless closed.empty?
    STEPS.each { |name| @steps.push(probe(name)) unless closed.include?(name) }
    safely("breadcrumb") { clear_breadcrumb }
    safely("record") { keep }
    passed = @steps.select { |step| step["ok"] }.size
    ZPackage.log("checkup v#{ZPackage::VERSION}: #{passed} of #{@steps.size} steps ok in #{elapsed(started)} ms")
    failed = @steps.reject { |step| step["ok"] }
    @notice = notice_text(failed) unless failed.empty?
    @steps
  rescue Exception => error
    ZPackage.log_exception("checkup", error)
    @steps
  end

  def self.probe(name)
    safely("breadcrumb") { breadcrumb(name) }
    started = Time.now
    begin
      ok, detail = send(PROBES[name])
    rescue StandardError, ScriptError => error
      ok = false
      detail = "#{error.class}: #{error.message}"
    end
    ms = elapsed(started)
    if ok
      ZPackage.log("checkup #{name} ok in #{ms} ms (#{detail})")
    else
      ZPackage.log("checkup #{name} FAILED in #{ms} ms: #{detail}")
    end
    { "name" => name, "ok" => ok ? true : false, "ms" => ms, "detail" => detail }
  end

  def self.tick
    ZSync.api("kernel32", "GetTickCount", "", "L").call
  end

  def self.probe_win32api
    raise "no Win32API" unless defined?(Win32API)
    first = tick
    second = tick
    ok = first.is_a?(Integer) && first > 0 && ((second - first) & 0xFFFFFFFF) < 1000
    [ok, "GetTickCount #{first}, then #{second}"]
  end

  def self.probe_sha256
    got = ZSync.digest_hex("abc")
    [got == SHA256_ABC, got == SHA256_ABC ? "NIST's \"abc\"" : "NIST's \"abc\" gave #{got}"]
  end

  def self.probe_hmac
    got = ZSync.hmac_hex(HMAC_KEY, HMAC_DATA)
    [got == HMAC_JEFE, got == HMAC_JEFE ? "RFC 4231 case 2" : "RFC 4231 case 2 gave #{got}"]
  end

  def self.buffer
    @buffer ||= (0...256).to_a.pack("C*") * BUFFER_BLOCKS
  end

  def self.probe_digest_loop
    data = buffer
    started = Time.now
    rounds = 0
    wrong = 0
    first_wrong = nil
    while rounds == 0 || elapsed(started) < LOOP_MS
      digest = ZSync.digest_hex(data)
      signed = ZSync.hmac_hex(HMAC_KEY, data)
      rounds += 1
      next if digest == BUFFER_SHA256 && signed == BUFFER_HMAC
      wrong += 1
      first_wrong ||= "round #{rounds} gave #{digest} and #{signed}"
    end
    detail = "#{rounds} rounds of SHA-256 and HMAC-SHA256 over #{data.size} bytes, #{wrong} wrong"
    [wrong == 0, first_wrong ? "#{detail}, #{first_wrong}" : detail]
  end

  def self.compute_answer
    seed = COMPUTE_SEED
    sum = 0
    total = 0.0
    COMPUTE_ROUNDS.times do |round|
      seed = (seed * 1_103_515_245 + 12_345) & 0xFFFFFFFF
      sum = ((sum << 5) + sum + (seed >> 7)) % 1_000_000_007
      total += Math.sqrt(seed.to_f) / (round + 1)
    end
    nested = (0...COMPUTE_ITEMS).map { |item| [item, "z#{item}", item / 7.0, { "n" => item * item, "s" => [item.to_s] }] }
    back = Marshal.load(Marshal.dump(nested))
    [sum, [total].pack("E").unpack("H*")[0], back == nested ? back.size : -1]
  end

  def self.probe_compute
    got = compute_answer
    detail = "#{COMPUTE_ROUNDS} rounds and a Marshal round trip of #{COMPUTE_ITEMS} items"
    [got == COMPUTE_ANSWER, got == COMPUTE_ANSWER ? detail : "#{detail} gave #{got.inspect}"]
  end

  def self.probe_data
    buffer[0, PROBE_BYTES]
  end

  def self.probe_save_folder
    path = file(PROBE_FILE)
    data = probe_data
    begin
      ZSync.write(path, data)
      back = read(path)
    ensure
      File.delete(path) if File.exist?(path)
      File.delete("#{path}.tmp") if File.exist?("#{path}.tmp")
    end
    [back == data, "#{data.size} bytes written, moved, read back and deleted in #{File.dirname(path)}"]
  end

  def self.probe_game_folder
    data = probe_data
    staged = ZUpdate.staged(PROBE_FILE)
    begin
      ZUpdate.stage([[PROBE_FILE, data]])
      ZSync.replace(staged, PROBE_FILE)
      back = read(PROBE_FILE)
    ensure
      File.delete(PROBE_FILE) if File.exist?(PROBE_FILE)
      File.delete(staged) if File.exist?(staged)
    end
    [back == data, "#{data.size} bytes staged, moved, read back and deleted in #{Dir.pwd}"]
  end

  def self.process_line
    curl = ZSync.client == :winhttp ? nil : ZSync.system_program(ZSync::CURL)
    return [:curl, "#{ZSync.quote(curl)} --version"] if curl
    cscript = ZSync.system_program(ZSync::CSCRIPT)
    raise "neither #{ZSync::CURL} nor #{ZSync::CSCRIPT} in System32" unless cscript
    script = file(SCRIPT_FILE)
    ZSync.write(script, SCRIPT)
    [:winhttp, [ZSync.quote(cscript), "//nologo", "//B", ZSync.quote(script)].join(" ")]
  end

  def self.probe_process
    client, line = process_line
    process = ZSync.launch(line)
    done = ZSync.api("kernel32", "WaitForSingleObject", "LL", "L").call(process, PROCESS_MS) != ZSync::WAIT_TIMEOUT
    ZSync.api("kernel32", "TerminateProcess", "LL", "L").call(process, 1) unless done
    code = "\0" * 4
    ZSync.api("kernel32", "GetExitCodeProcess", "LP", "L").call(process, code)
    ZSync.api("kernel32", "CloseHandle", "L", "L").call(process)
    exit = code.unpack("L")[0]
    script = file(SCRIPT_FILE)
    File.delete(script) if client == :winhttp && File.exist?(script)
    [done && exit == 0, done ? "#{client}: exit #{exit}" : "#{client}: no exit in #{PROCESS_MS} ms"]
  end

  def self.probe_graphics
    side = BITMAP_SIDE
    big = Bitmap.new(side, side)
    small = Bitmap.new(side / 2, side / 2)
    begin
      big.fill_rect(0, 0, side, side, Color.new(*FILL))
      small.stretch_blt(small.rect, big, big.rect)
      pixel = small.get_pixel(side / 4, side / 4)
      read = [pixel.red, pixel.green, pixel.blue, pixel.alpha].map { |value| value.to_i }
    ensure
      big.dispose
      small.dispose
    end
    sprite = Bitmap.new(SPRITE)
    width = sprite.width
    height = sprite.height
    sprite.dispose
    ok = read == FILL && width > 0 && height > 0
    [ok, "#{side} px filled and stretched, pixel #{read.inspect}, #{SPRITE} #{width}x#{height}"]
  end

  def self.notice_text(failed)
    kinds = failed.map { |step| step["detail"] == CLOSED ? :unstable : KINDS[step["name"]] }.uniq
    problems = kinds.map { |kind| PROBLEMS[kind] }.compact
    parts = []
    unless problems.empty?
      listed = problems.size > 1 ? "#{problems[0..-2].join(', ')} y #{problems[-1]}" : problems[0]
      text = sprintf(GAME_FAILS, listed)
      parts.push(text[0, 1].upcase + text[1..-1])
    end
    parts.push(UNSTABLE) if kinds.include?(:unstable)
    sprintf(NOTICE, parts.join(" "))
  end

  def self.announce(text)
    Kernel.pbMessage(text)
  end

  def self.update
    return unless @notice && ZPackage.applied? && ZAutosave.due.empty? && ZNuzlocke.map_idle? && !$game_temp.in_battle
    text = @notice
    @notice = nil
    ZPackage.log("checkup notice shown")
    announce(text)
  rescue StandardError => error
    ZPackage.log_exception("checkup notice", error)
  end

  def self.install_hooks
    return if @hooked
    @hooked = true
    Events.onMapUpdate += proc { |_sender, _e| ZCheckup.update }
  end
end
