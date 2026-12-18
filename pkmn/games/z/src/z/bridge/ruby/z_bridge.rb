module ZBridge
  PROTOCOL = 1
  LAUNCH_FILE = "z_launch.json"
  FALLBACK_LOG = "z_bridge.log"
  FIONBIO = -2147195266
  WSAEWOULDBLOCK = 10035
  AF_INET = 2
  SOCK_STREAM = 1
  IPPROTO_TCP = 6
  INVALID = -1
  RECV_CHUNK = 65536
  BRIDGE_FILE = __FILE__
  LOGGED_RESULT_CHARS = 500
  RECORDED_RESULT_CHARS = 4000
  REFUSED_SAVE_FOLDER = "."
  SAVE_REFUSED_MESSAGE = "Esta copia de Pokémon Z solo guarda la partida bajo z run. No se ha guardado nada."

  @server = nil
  @clients = []
  @tick = 0
  @launch = {}
  @apis = {}
  @recv_buffer = "\0" * RECV_CHUNK
  @serving = false
  @rng_calls = 0
  @seed = nil
  @pinning = false
  @refusing_saves = false
  @served_frames = []
  @served_payloads = []
  RESEED_MULTIPLIER = 1000003

  def self.api(dll, name, args, ret)
    @apis[[dll, name]] ||= Win32API.new(dll, name, args, ret)
  end

  def self.ws(name, args, ret)
    api("ws2_32", name, args, ret)
  end

  def self.signed(value)
    value >= 2147483648 ? value - 4294967296 : value
  end

  def self.pid
    @pid ||= api("kernel32", "GetCurrentProcessId", "", "l").call
  end

  def self.log(message)
    path = @launch["bridge_log"] || FALLBACK_LOG
    File.open(path, "a") { |file| file.puts("#{Time.now.strftime('%Y-%m-%d %H:%M:%S')} tick=#{@tick} #{message}") }
  rescue Exception
    nil
  end

  def self.log_exception(where, error)
    trace = (error.backtrace || [])[0, 8].join(" | ")
    log("exception in #{where}: #{error.class}: #{error.message} at #{trace}")
  end

  def self.start
    @launch = ZJSON.decode(take_launch_file)
    log("start ruby=#{RUBY_VERSION} protocol=#{PROTOCOL} build=#{ZVersion::BUILD} bridge_hash=#{ZVersion::BRIDGE_HASH} session=#{@launch['session']} pid=#{pid}")
    log(@launch_deleted == true ? "#{LAUNCH_FILE} deleted on read" : "#{LAUNCH_FILE} could not be deleted: #{@launch_deleted.class}: #{@launch_deleted.message}")
    log("save=#{@launch['save_dir']} clock=#{@launch['clock'].inspect} seed=#{@launch['seed']} music=#{@launch['music'].inspect} sound=#{@launch['sound'].inspect}")
    seed_rng(@launch["seed"]) if @launch["seed"]
    if @launch["snapshot"]
      start_boot(@launch["snapshot"])
    else
      @boot_hold = true
      open_server(@launch["port"])
    end
  rescue Exception => error
    log_exception("start", error)
  ensure
    refuse_saves unless save_dir
  end

  def self.take_launch_file
    text = File.open(LAUNCH_FILE, "rb") { |file| file.read }
    begin
      File.delete(LAUNCH_FILE)
      @launch_deleted = true
    rescue Exception => error
      @launch_deleted = error
    end
    text
  end

  def self.seed_rng(seed)
    @seed = seed
    Kernel.srand(seed)
  end

  def self.srand_args(args)
    return args unless args.empty? && @seed
    reseed = (@seed * RESEED_MULTIPLIER + @tick) & 0xffffffff
    log("bare srand reseeded with #{reseed}")
    [reseed]
  end

  def self.pin(name)
    return if @pinning
    @pinning = true
    begin
      yield
      log("pinned #{name}")
    ensure
      @pinning = false
    end
  rescue Exception => error
    log_exception("pin #{name}", error)
  end

  def self.save_dir
    @launch.is_a?(Hash) ? @launch["save_dir"] : nil
  end

  def self.save_folder
    @refusing_saves ? REFUSED_SAVE_FOLDER : save_dir
  end

  def self.saves_refused?
    @refusing_saves == true
  end

  def self.refuse_saves
    @refusing_saves = true
    log("no save folder in #{LAUNCH_FILE}: saves refused, save folder moved to the game folder")
  end

  def self.refuse_save
    log("save refused: no save folder")
    Kernel.pbMessage(SAVE_REFUSED_MESSAGE)
    false
  rescue Exception => error
    log_exception("refuse_save", error)
    false
  end

  def self.install_save_refusal
    return unless @refusing_saves
    hook("pbSave refusal") do
      Object.send(:define_method, :pbSave) { |*args| ZBridge.refuse_save }
      Object.send(:private, :pbSave)
    end
    hook("pbAutoSave refusal") do
      Object.send(:define_method, :pbAutoSave) { |*args| false }
      Object.send(:private, :pbAutoSave)
    end
  end

  def self.clock_pinned?
    @launch["clock"].is_a?(Array)
  end

  def self.now
    Time.local(*@launch["clock"])
  end

  def self.last_error
    ws("WSAGetLastError", "", "l").call
  end

  def self.set_blocking(sock, blocking)
    ws("ioctlsocket", "llp", "l").call(sock, FIONBIO, [blocking ? 0 : 1].pack("L"))
  end

  def self.open_server(port)
    ws("WSAStartup", "lp", "l").call(0x0202, "\0" * 512)
    sock = signed(ws("socket", "lll", "l").call(AF_INET, SOCK_STREAM, IPPROTO_TCP))
    address = [AF_INET, port].pack("sn") + [127, 0, 0, 1].pack("C4") + ("\0" * 8)
    if sock == INVALID || signed(ws("bind", "lpl", "l").call(sock, address, 16)) != 0 || signed(ws("listen", "ll", "l").call(sock, 8)) != 0
      log("listen on 127.0.0.1:#{port} failed: WSA error #{last_error}")
      ws("closesocket", "l", "l").call(sock) if sock != INVALID
      return
    end
    set_blocking(sock, false)
    @server = sock
    log("listening on 127.0.0.1:#{port}")
  end

  def self.poll
    @tick += 1
    sync_frame_count
    install_volume_hooks
    install_game_hooks unless @game_hooks
    record_owner_input
    observe_stack(caller)
    finish_restore if @restore && @restore[:done] && !@serving
    return if @server.nil? || @serving
    @serving = true
    @served_frames = @frames
    @served_payloads = payloads
    begin
      step_advance
      accept_clients
      @clients.dup.each { |client| serve(client) }
      wait_for_driver
    ensure
      @serving = false
    end
  rescue Exception => error
    log_exception("poll", error)
  end

  def self.accept_clients
    loop do
      sock = signed(ws("accept", "lll", "l").call(@server, 0, 0))
      return if sock == INVALID
      set_blocking(sock, false)
      @clients << { :sock => sock, :pending => "", :greeted => false }
      log("client #{sock} connected (#{@clients.size} open)")
    end
  end

  def self.close_client(client, reason)
    ws("closesocket", "l", "l").call(client[:sock])
    @clients.delete(client)
    release_role(client)
    release_pause(client)
    log("client #{client[:sock]} closed: #{reason} (#{@clients.size} open)")
  end

  def self.serve(client)
    loop do
      count = signed(ws("recv", "lpll", "l").call(client[:sock], @recv_buffer, RECV_CHUNK, 0))
      if count > 0
        client[:pending] << @recv_buffer[0, count]
        next
      end
      if count == 0
        close_client(client, "peer closed")
        return
      end
      error = last_error
      break if error == WSAEWOULDBLOCK
      close_client(client, "WSA error #{error}")
      return
    end
    while !held?(client) && (newline = client[:pending].index("\n"))
      line = client[:pending].slice!(0, newline + 1).strip
      next if line.empty?
      answer = handle(client, line)
      next if answer.nil?
      return unless send_line(client, ZJSON.encode(answer) + "\n")
    end
  end

  def self.send_line(client, data)
    set_blocking(client[:sock], true)
    sent = 0
    while sent < data.length
      count = signed(ws("send", "lpll", "l").call(client[:sock], data[sent, data.length - sent], data.length - sent, 0))
      if count <= 0
        close_client(client, "send failed: WSA error #{last_error}")
        return false
      end
      sent += count
    end
    set_blocking(client[:sock], false)
    true
  end

  def self.handle(client, line)
    request = nil
    request = ZJSON.decode(line)
    raise ArgumentError, "request is not an object" unless request.is_a?(Hash)
    command = request["cmd"]
    raise ArgumentError, "the first request must be hello" if !client[:greeted] && command != "hello"
    check_since(request)
    result = case command
             when "hello" then hello(client, request)
             when "eval" then evaluate(client, request)
             when "stack" then stack
             when "shot" then shot
             when "rng" then { "calls" => @rng_calls }
             when "read" then read(request)
             when "advance" then start_advance(client, request)
             when "control" then control(client, request)
             when "speed" then speed_command(client, request)
             when "pause" then pause_command(client, request)
             when "status" then status
             when "snapshot" then snapshot_command(client, request)
             when "note" then note(client, request)
             else raise ArgumentError, "unknown command #{command.inspect}"
             end
    log("client #{client[:sock]} request id=#{request['id'].inspect} cmd=#{command} ok")
    return nil if command == "advance" || command == "snapshot"
    reply(request, true, result, nil)
  rescue Exception => error
    log_exception("request #{line[0, 200].inspect} from client #{client[:sock]}", error)
    reply(request, false, nil, "#{error.class}: #{error.message}")
  end

  def self.reply(request, ok, result, error)
    events, gap = events_since(request)
    {
      "id" => request.is_a?(Hash) ? request["id"] : nil,
      "tick" => @tick,
      "ok" => ok,
      "result" => result,
      "error" => error,
      "events" => events,
      "events_gap" => gap,
      "caller" => @served_frames,
      "payloads" => @served_payloads,
      "digest" => digest
    }
  end

  def self.hello(client, request)
    claim_role(client, request["role"])
    client[:greeted] = true
    client[:name] = request["client"]
    handshake = {
      "protocol" => PROTOCOL,
      "bridge_hash" => ZVersion::BRIDGE_HASH,
      "build" => ZVersion::BUILD,
      "pid" => pid,
      "tick" => @tick,
      "session" => @launch["session"],
      "role" => client[:role],
      "snapshot" => booted_snapshot,
      "event_seq" => @event_seq
    }
    log("handshake with client #{client[:sock]} (#{request['client'].inspect}): #{ZJSON.encode(handshake)}")
    handshake
  end

  def self.count_rng
    @rng_calls += 1
  end

  def self.session_path(name)
    "#{@launch['session_dir']}\\#{name}"
  end

  def self.clip(text, limit)
    text.length > limit ? "#{text[0, limit]}... (#{text.length} chars)" : text
  end

  def self.evaluate(client, request)
    source = request["source"]
    raise ArgumentError, "eval needs a source string" unless source.is_a?(String)
    started = @tick
    begin
      value = eval(source, eval("proc { binding }", TOPLEVEL_BINDING).call, "z_eval", 1)
      result = { "class" => value.class.name, "inspect" => value.inspect }
    rescue Exception => raised
      record_eval(client, started, source, nil, "#{raised.class}: #{raised.message}")
      raise raised
    end
    record_eval(client, started, source, result, nil)
    result
  end

  def self.record_eval(client, started, source, result, error)
    outcome = error ? "error #{error}" : "=> #{clip(result['inspect'], LOGGED_RESULT_CHARS)}"
    log("client #{client[:sock]} eval at tick #{started} #{source.inspect} #{outcome}")
    record("eval", {
      "tick" => started,
      "end" => @tick,
      "client" => client[:name],
      "source" => source,
      "ok" => error.nil?,
      "class" => result && result["class"],
      "inspect" => result && clip(result["inspect"], RECORDED_RESULT_CHARS),
      "error" => error,
      "digest" => digest
    })
  end

  def self.status
    {
      "speed" => @speed,
      "renders" => @renders,
      "paused" => paused?,
      "owner" => @owner_control,
      "driver" => !@driver.nil?,
      "driven" => driven?,
      "restoring" => restoring?,
      "clients" => @clients.size
    }
  end

  def self.stack
    { "frames" => game_frames(caller) }
  end

  def self.shot
    name = "shot-#{@tick}.bmp"
    bitmap = Graphics.snap_to_bitmap
    begin
      bitmap.to_file(session_path(name))
    ensure
      bitmap.dispose
    end
    log("screenshot #{name}")
    { "file" => name }
  end
end

module Kernel
  alias_method :z_bridge_rand, :rand
  def rand(*args)
    ZBridge.count_rng
    z_bridge_rand(*args)
  end
  private :rand

  class << self
    alias_method :z_bridge_rand, :rand
    def rand(*args)
      ZBridge.count_rng
      z_bridge_rand(*args)
    end
  end
end

module Kernel
  alias_method :z_bridge_srand, :srand
  def srand(*args)
    z_bridge_srand(*ZBridge.srand_args(args))
  end
  private :srand

  class << self
    alias_method :z_bridge_srand, :srand
    def srand(*args)
      z_bridge_srand(*ZBridge.srand_args(args))
    end
  end
end

module RTP
  def self.singleton_method_added(name)
    return unless name == :getSaveFolder && ZBridge.save_folder
    ZBridge.pin("RTP.getSaveFolder") do
      folder = ZBridge.save_folder
      (class << self; self; end).send(:define_method, :getSaveFolder) { folder }
    end
  end
end

class Object
  def self.method_added(name)
    return unless equal?(Object)
    if name == :pbGetTimeNow && ZBridge.clock_pinned?
      ZBridge.pin("pbGetTimeNow") do
        Object.send(:define_method, :pbGetTimeNow) { ZBridge.now }
        Object.send(:private, :pbGetTimeNow)
      end
    elsif name == :pbCallTitle && ZBridge.boot_snapshot?
      ZBridge.pin("pbCallTitle") do
        Object.send(:alias_method, :z_bridge_call_title, :pbCallTitle)
        Object.send(:define_method, :pbCallTitle) { ZBridge.boot_scene || z_bridge_call_title }
        Object.send(:private, :pbCallTitle, :z_bridge_call_title)
      end
    end
  end
end

module Graphics
  class << self
    alias_method :z_bridge_update, :update
    def update(*args)
      z_bridge_update(*args) if ZBridge.render_due?
      ZBridge.poll
    end
  end
end

ZBridge.start
