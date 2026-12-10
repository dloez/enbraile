module ZBridge
  SPEED_FILE = __FILE__
  SPEEDS = ["1x", "2x", "max"]
  OWNER_SPEED = "1x"
  DRIVEN_SPEED = "max"
  FRAME_RATE_MIN = 10
  FRAME_RATE_MAX = 120
  RENDER_INTERVAL = 1.0 / 30
  IDLE_MS = 1
  PAUSE_ACTIONS = ["pause", "resume", "step"]

  @speed = OWNER_SPEED
  @driven_speed = DRIVEN_SPEED
  @game_frame_rate = nil
  @next_render = nil
  @renders = 0
  @counter_hz = nil
  @paused_by = nil
  @step = false

  def self.speed_command(client, request)
    preset = request["preset"]
    unless preset.nil?
      raise ArgumentError, "setting the speed needs a client with the control role" unless client[:role] == CONTROL_ROLE
      raise ArgumentError, "speed preset must be one of #{SPEEDS.join(', ')}, not #{preset.inspect}" unless SPEEDS.include?(preset)
      @driven_speed = preset if driven?
      switch_speed(preset)
    end
    { "speed" => @speed, "renders" => @renders }
  end

  def self.pause_command(client, request)
    raise ArgumentError, "pausing needs a client with the control role" unless client[:role] == CONTROL_ROLE
    case request["action"]
    when "pause"
      raise ArgumentError, "a snapshot save or restore is running; pause once it ends" if restoring?
      log("client #{client[:sock]} pauses") unless paused?
      @paused_by = client
    when "resume"
      resume("client #{client[:sock]} resumes")
    when "step"
      raise ArgumentError, "step needs a paused game" unless paused?
      raise ArgumentError, "nothing to step: the game waits for a driver's advance" if waiting_for_driver?
      @step = true
    else
      raise ArgumentError, "pause action must be one of #{PAUSE_ACTIONS.join(', ')}, not #{request['action'].inspect}"
    end
    { "paused" => paused? }
  end

  def self.paused?
    !@paused_by.nil?
  end

  def self.pause_gate?
    paused? && !@step
  end

  def self.end_step
    @step = false
  end

  def self.resume(reason)
    return unless paused?
    @paused_by = nil
    @step = false
    log(reason)
  end

  def self.release_pause(client)
    resume("pausing client #{client[:sock]} left; resumed") if client.equal?(@paused_by)
  end

  def self.control_changed(was_driven)
    now = driven?
    return if now == was_driven
    record("control", "driven" => now)
    switch_speed(now ? @driven_speed : OWNER_SPEED)
  end

  def self.switch_speed(preset)
    return if preset == @speed
    @speed = preset
    @next_render = nil
    apply_frame_rate
    log("speed #{preset}")
    record("speed", "speed" => preset)
  end

  def self.game_frame_rate
    @game_frame_rate ||= Graphics.z_bridge_frame_rate
  end

  def self.frame_rate_assigned(value)
    @game_frame_rate = [[value.to_i, FRAME_RATE_MIN].max, FRAME_RATE_MAX].min
    apply_frame_rate
    value
  end

  def self.apply_frame_rate
    rate = game_frame_rate
    native = case @speed
             when "1x" then rate
             when "2x" then [rate * 2, FRAME_RATE_MAX].min
             else FRAME_RATE_MAX
             end
    Graphics.z_bridge_set_frame_rate(native)
  end

  def self.render_due?
    if @speed == "max"
      now = seconds
      return false if @next_render && now < @next_render
      @next_render = @next_render && now - @next_render < RENDER_INTERVAL ? @next_render + RENDER_INTERVAL : now + RENDER_INTERVAL
    end
    @renders += 1
    true
  end

  def self.idle
    api("kernel32", "Sleep", "l", "v").call(IDLE_MS)
  end

  def self.seconds
    @counter_hz ||= counter(api("kernel32", "QueryPerformanceFrequency", "p", "l"))
    counter(api("kernel32", "QueryPerformanceCounter", "p", "l")).to_f / @counter_hz
  end

  def self.counter(call)
    buffer = "\0" * 8
    call.call(buffer)
    low, high = buffer.unpack("L2")
    (high << 32) | low
  end

  def self.install_speed_hooks
    return unless Object.const_defined?(:SPEEDUP_STAGES)
    hook("TurboNuevo SPEEDUP_STAGES") { SPEEDUP_STAGES.fill(1) }
  end
end

module Graphics
  class << self
    alias_method :z_bridge_frame_rate, :frame_rate
    alias_method :z_bridge_set_frame_rate, :frame_rate=
    def frame_rate
      ZBridge.game_frame_rate
    end

    def frame_rate=(value)
      ZBridge.frame_rate_assigned(value)
    end
  end
end
