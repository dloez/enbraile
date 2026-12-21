module ZConstants
  @tables = {}
  @installed = false

  def self.install
    return if @installed
    @installed = true
    install_hooks
    ZPackage.log("constant names looked up from a table per module")
  end

  def self.build(mod)
    found = {}
    mod.constants.each do |name|
      value = mod.const_get(name.to_sym)
      found[value] = name unless found.has_key?(value)
    end
    found
  end

  def self.name(mod, value)
    names = (@tables[mod] ||= build(mod))
    return names[value] if names.has_key?(value)
    @tables[mod] = build(mod)
    @tables[mod][value]
  end

  def self.forget(mod)
    @tables.delete(mod)
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_constants_name, :getConstantName
      def getConstantName(mod, value)
        found = ZConstants.name(mod, value)
        found.nil? ? z_constants_name(mod, value) : found
      end
      private :getConstantName, :z_constants_name

      alias_method :z_constants_remove_value, :removeConstantValue
      def removeConstantValue(mod, value)
        z_constants_remove_value(mod, value)
      ensure
        ZConstants.forget(mod)
      end
      private :removeConstantValue, :z_constants_remove_value

      alias_method :z_constants_set_name, :setConstantName
      def setConstantName(mod, value, name)
        z_constants_set_name(mod, value, name)
      ensure
        ZConstants.forget(mod)
      end
      private :setConstantName, :z_constants_set_name
    end
  end
end
