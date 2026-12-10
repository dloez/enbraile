module ZBridge
  READ_FILE = __FILE__
  READ_DEFAULT_DEPTH = 8
  READ_MAX_DEPTH = 16
  READ_INSPECT_CHARS = 200
  PATH_ROOT = /\A(\$\w+|[A-Z]\w*(?:::[A-Z]\w*)*)/
  PATH_SEGMENT = /\A(?:\.(\w+[?!]?)(?:\(([^)]*)\))?|(@@?\w+)|\[([^\]]*)\])/
  PATH_LITERAL = /\A\s*(-?\d+|"(?:[^"\\]|\\.)*"|nil|true|false)\s*(?:,|\z)/

  @battle = nil
  @game_hooks = false

  def self.battle
    @battle
  end

  def self.in_battle(battle)
    outer = @battle
    @battle = battle
    begin
      yield
    ensure
      @battle = outer
    end
  end

  def self.install_game_hooks
    return if @game_hooks || $scene.nil?
    @game_hooks = true
    hook("PokeBattle_Battle#pbStartBattle") do
      PokeBattle_Battle.class_eval do
        alias_method :z_bridge_start_battle, :pbStartBattle
        def pbStartBattle(*args)
          ZBridge.in_battle(self) { z_bridge_start_battle(*args) }
        end
      end
    end
    install_context_hooks
    install_input_hooks
    install_speed_hooks
    install_snapshot_hooks
    install_event_hooks
    install_save_refusal
  end

  def self.read(request)
    reads = request["paths"]
    unless reads.is_a?(Array) && reads.all? { |entry| entry.is_a?(Array) && (entry.size == 2 || entry.size == 3) }
      raise ArgumentError, "read needs paths as a list of [name, path] or [name, path, depth]"
    end
    default_depth = read_depth(request["depth"] || READ_DEFAULT_DEPTH)
    calls = (request["calls"] || {}).map { |name, methods| [constant(name), methods] }
    stops = (request["stop"] || []).map { |name| constant(name) }
    values = {}
    errors = {}
    reads.each do |name, path, depth|
      begin
        values[name] = dump(resolve(path), depth.nil? ? default_depth : read_depth(depth), calls, stops, [])
      rescue Exception => error
        errors[name] = "#{error.class}: #{error.message}"
      end
    end
    { "values" => values, "errors" => errors }
  end

  def self.read_depth(depth)
    return depth if depth.is_a?(Integer) && depth >= 0 && depth <= READ_MAX_DEPTH
    raise ArgumentError, "depth must be an integer from 0 to #{READ_MAX_DEPTH}"
  end

  def self.constant(name)
    raise ArgumentError, "bad class name #{name.inspect}" unless name.is_a?(String) && name =~ /\A[A-Z]\w*(::[A-Z]\w*)*\z/
    name.split("::").inject(Object) { |scope, part| scope.const_get(part) }
  end

  def self.resolve(path)
    raise ArgumentError, "path must be a string" unless path.is_a?(String)
    root = PATH_ROOT.match(path)
    raise ArgumentError, "bad path root in #{path.inspect}" unless root
    object = root[1][0, 1] == "$" ? eval(root[1], TOPLEVEL_BINDING) : constant(root[1])
    rest = path[root[0].length..-1]
    until rest.empty?
      return nil if object.nil?
      segment = PATH_SEGMENT.match(rest)
      raise ArgumentError, "bad path at #{rest.inspect}" unless segment
      rest = rest[segment[0].length..-1]
      object = if segment[1]
                 object.send(segment[1], *literals(segment[2]))
               elsif segment[3]
                 variable(object, segment[3])
               else
                 object[*literals(segment[4])]
               end
    end
    object
  end

  def self.variable(object, name)
    return object.instance_variable_get(name) unless name[0, 2] == "@@"
    (object.is_a?(Module) ? object : object.class).send(:class_variable_get, name)
  end

  def self.literals(text)
    values = []
    rest = text.to_s.strip
    until rest.empty?
      match = PATH_LITERAL.match(rest)
      raise ArgumentError, "bad argument #{rest.inspect}" unless match
      rest = rest[match[0].length..-1]
      values << literal(match[1])
    end
    values
  end

  def self.literal(token)
    case token
    when "nil" then nil
    when "true" then true
    when "false" then false
    when /\A-?\d+\z/ then token.to_i
    else ZJSON.decode(token)
    end
  end

  def self.dump(value, depth, calls, stops, path)
    return value if value.nil? || value == true || value == false || value.is_a?(Numeric)
    return text(value) if value.is_a?(String)
    return value.to_s if value.is_a?(Symbol)
    name = value.class.name
    return { "class" => name, "omitted" => "cycle" } if path.any? { |seen| seen.equal?(value) }
    return { "class" => name, "omitted" => "stop" } if !path.empty? && stops.any? { |klass| value.is_a?(klass) }
    return { "class" => name, "omitted" => "depth" } if depth <= 0
    path.push(value)
    begin
      return value.map { |item| dump(item, depth - 1, calls, stops, path) } if value.is_a?(Array)
      if value.is_a?(Hash)
        entries = value.map { |key, item| [dump(key, depth - 1, calls, stops, path), dump(item, depth - 1, calls, stops, path)] }
        return { "class" => name, "entries" => entries }
      end
      dump_object(value, name, depth, calls, stops, path)
    ensure
      path.pop
    end
  end

  def self.dump_object(value, name, depth, calls, stops, path)
    ivars = {}
    value.instance_variables.sort.each do |ivar|
      ivars[ivar.to_s.sub(/\A@/, "")] = dump(value.instance_variable_get(ivar), depth - 1, calls, stops, path)
    end
    result = { "class" => name, "ivars" => ivars }
    result["inspect"] = clip(value.inspect, READ_INSPECT_CHARS) if ivars.empty?
    methods = calls.select { |klass, names| value.is_a?(klass) }.map { |klass, names| names }.flatten.uniq
    return result if methods.empty?
    called = {}
    methods.each do |method|
      called[method] = begin
        dump(value.send(method), depth - 1, calls, stops, path)
      rescue Exception => error
        { "error" => "#{error.class}: #{error.message}" }
      end
    end
    result["calls"] = called
    result
  end

  def self.text(value)
    value.unpack("U*")
    value
  rescue ArgumentError
    { "class" => "String", "bytes" => value.unpack("H*")[0] }
  end
end
