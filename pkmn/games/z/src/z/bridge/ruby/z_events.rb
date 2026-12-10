module ZBridge
  EVENTS_FILE = __FILE__
  EVENT_RING_SIZE = 1000
  EVENT_TEXT_DEPTH = 1

  @event_seq = 0
  @event_ring = []

  def self.event_seq
    @event_seq
  end

  def self.event(kind, data)
    @event_seq += 1
    entry = { "seq" => @event_seq, "tick" => @tick, "kind" => kind, "data" => data }
    @event_ring.push(entry)
    @event_ring.shift while @event_ring.size > EVENT_RING_SIZE
    record("event", "seq" => @event_seq, "event" => kind, "data" => data)
  rescue Exception => error
    log_exception("event #{kind}", error)
  end

  def self.event_text(value)
    dump(value, EVENT_TEXT_DEPTH, {}, [], [])
  rescue Exception => error
    log_exception("event text", error)
    nil
  end

  def self.battle_text(via, message)
    event("battle_text", "text" => event_text(message), "via" => via)
  end

  def self.debug_log(message)
    event("debug_log", "text" => event_text(message))
  end

  def self.check_since(request)
    since = request["since"]
    return if since.nil? || (since.is_a?(Integer) && since >= 0)
    raise ArgumentError, "since must be a non-negative integer"
  end

  def self.events_since(request)
    since = request.is_a?(Hash) ? request["since"] : nil
    return [[], false] unless since.is_a?(Integer) && since >= 0
    events = @event_ring.select { |entry| entry["seq"] > since }
    [events, since < @event_seq - @event_ring.size]
  end

  def self.install_event_hooks
    hook("PokeBattle_Battle battle text") do
      PokeBattle_Battle.class_eval do
        alias_method :z_bridge_display, :pbDisplay
        def pbDisplay(msg)
          ZBridge.battle_text("pbDisplay", msg)
          z_bridge_display(msg)
        end
        alias_method :z_bridge_display_paused, :pbDisplayPaused
        def pbDisplayPaused(msg)
          ZBridge.battle_text("pbDisplayPaused", msg)
          z_bridge_display_paused(msg)
        end
        alias_method :z_bridge_display_brief, :pbDisplayBrief
        def pbDisplayBrief(msg)
          ZBridge.battle_text("pbDisplayBrief", msg)
          z_bridge_display_brief(msg)
        end
      end
    end
    hook("PBDebug.log") do
      class << PBDebug
        alias_method :z_bridge_debug_log, :log
        def log(msg)
          ZBridge.debug_log(msg)
          z_bridge_debug_log(msg)
        end
      end
    end
  end
end
