module ZBridge
  CONTEXT_FILE = __FILE__
  PAYLOAD_DEPTH = 3
  FRAME_METHOD = /:in `[^']*'\z/

  @frames = []
  @signature = ""
  @payloads = []
  @payload_windows = {}

  def self.own_frame?(frame)
    frame.index(CONTEXT_FILE) == 0 || frame.index(BRIDGE_FILE) == 0 || frame.index(READ_FILE) == 0 || frame.index(DRIVE_FILE) == 0 || frame.index(SPEED_FILE) == 0 || frame.index(RECORD_FILE) == 0 || frame.index(SNAPSHOT_FILE) == 0 || frame.index(EVENTS_FILE) == 0 || frame.index(AUDIO_FILE) == 0
  end

  def self.game_frames(frames)
    frames.reject { |frame| own_frame?(frame) }
  end

  def self.observe_stack(frames)
    @frames = game_frames(frames)
    @signature = stack_signature(@frames)
  end

  def self.stack_signature(frames)
    frames.map { |frame| frame.sub(FRAME_METHOD, "") }.join("|")
  end

  def self.frames
    @frames
  end

  def self.signature
    @signature
  end

  def self.payloads
    @payloads.map { |payload| live_payload(payload) }
  end

  def self.live_payload(payload)
    copy = payload.dup
    window = @payload_windows[payload.object_id]
    return copy if window.nil? || window.disposed?
    begin
      case payload["kind"]
      when "choice"
        copy["cursor"] = window.index
      when "number"
        copy["value"] = window.number
        copy["digit"] = window.instance_variable_get(:@index)
      end
    rescue Exception => error
      log_exception("live payload #{payload['kind']}", error)
    end
    copy
  end

  def self.claim_window(kind, window)
    payload = @payloads.last
    return if payload.nil? || payload["kind"] != kind || @payload_windows.key?(payload.object_id)
    @payload_windows[payload.object_id] = window
  end

  def self.with_payload(kind, fields)
    payload = { "kind" => kind, "tick" => @tick }
    begin
      fields.each { |name, value| payload[name] = dump(value, PAYLOAD_DEPTH, {}, [], []) }
    rescue Exception => error
      log_exception("payload #{kind}", error)
    end
    @payloads.push(payload)
    begin
      yield
    ensure
      @payloads.delete_if { |entry| entry.equal?(payload) }
      @payload_windows.delete(payload.object_id)
    end
  end

  def self.install_context_hooks
    hook("Kernel.pbMessageDisplay") do
      class << Kernel
        alias_method :z_bridge_message_display, :pbMessageDisplay
        def pbMessageDisplay(msgwindow, message, *rest, &block)
          ZBridge.with_payload("message", "text" => message) do
            z_bridge_message_display(msgwindow, message, *rest, &block)
          end
        end
      end
    end
    hook("Kernel.pbShowCommands") do
      class << Kernel
        alias_method :z_bridge_show_commands, :pbShowCommands
        def pbShowCommands(msgwindow, commands = nil, cmdIfCancel = 0, defaultCmd = 0, &block)
          ZBridge.with_payload("choice", "options" => commands, "cancel" => cmdIfCancel, "default" => defaultCmd) do
            z_bridge_show_commands(msgwindow, commands, cmdIfCancel, defaultCmd, &block)
          end
        end
      end
    end
    hook("pbChooseNumber") do
      hidden = Object.private_method_defined?(:pbChooseNumber)
      Object.class_eval do
        alias_method :z_bridge_choose_number, :pbChooseNumber
        def pbChooseNumber(msgwindow, params, &block)
          fields = params ? { "min" => params.minNumber, "max" => params.maxNumber, "initial" => params.initialNumber, "cancel" => params.cancelNumber } : {}
          ZBridge.with_payload("number", fields) do
            z_bridge_choose_number(msgwindow, params, &block)
          end
        end
      end
      Object.send(:private, :pbChooseNumber, :z_bridge_choose_number) if hidden
    end
    hook("Window_CommandPokemon cursor") do
      Window_CommandPokemon.class_eval do
        alias_method :z_bridge_command_initialize, :initialize
        def initialize(*args, &block)
          z_bridge_command_initialize(*args, &block)
          ZBridge.claim_window("choice", self)
        end
      end
    end
    hook("Window_InputNumberPokemon value") do
      Window_InputNumberPokemon.class_eval do
        alias_method :z_bridge_number_initialize, :initialize
        def initialize(*args, &block)
          z_bridge_number_initialize(*args, &block)
          ZBridge.claim_window("number", self)
        end
      end
    end
    hook("PokeBattle_Scene battle menus") do
      PokeBattle_Scene.class_eval do
        alias_method :z_bridge_command_menu_ex, :pbCommandMenuEx
        def pbCommandMenuEx(index, texts, mode = 0)
          ZBridge.with_payload("battle_command", "battler" => index, "texts" => texts, "mode" => mode) do
            z_bridge_command_menu_ex(index, texts, mode)
          end
        end
        alias_method :z_bridge_fight_menu, :pbFightMenu
        def pbFightMenu(index)
          ZBridge.with_payload("battle_fight", "battler" => index) { z_bridge_fight_menu(index) }
        end
        alias_method :z_bridge_choose_target, :pbChooseTarget
        def pbChooseTarget(index, targettype)
          ZBridge.with_payload("battle_target", "battler" => index, "target_type" => targettype) do
            z_bridge_choose_target(index, targettype)
          end
        end
        alias_method :z_bridge_switch, :pbSwitch
        def pbSwitch(index, lax, cancancel)
          ZBridge.with_payload("battle_switch", "battler" => index, "lax" => lax, "can_cancel" => cancancel) do
            z_bridge_switch(index, lax, cancancel)
          end
        end
        alias_method :z_bridge_item_menu, :pbItemMenu
        def pbItemMenu(index)
          ZBridge.with_payload("battle_bag", "battler" => index) { z_bridge_item_menu(index) }
        end
      end
    end
    hook("PokeBattle_Scene battle messages") do
      PokeBattle_Scene.class_eval do
        alias_method :z_bridge_display_message, :pbDisplayMessage
        def pbDisplayMessage(msg, brief = false)
          ZBridge.with_payload("message", "text" => msg) { z_bridge_display_message(msg, brief) }
        end
        alias_method :z_bridge_display_paused_message, :pbDisplayPausedMessage
        def pbDisplayPausedMessage(msg)
          ZBridge.with_payload("message", "text" => msg) { z_bridge_display_paused_message(msg) }
        end
        alias_method :z_bridge_battle_commands, :pbShowCommands
        def pbShowCommands(msg, commands, defaultValue)
          ZBridge.with_payload("choice", "text" => msg, "options" => commands, "default" => defaultValue) do
            z_bridge_battle_commands(msg, commands, defaultValue)
          end
        end
      end
    end
  end

  def self.hook(name)
    yield
    log("hooked #{name}")
  rescue Exception => error
    log_exception("hook #{name}", error)
  end
end
