module ZMoreMachines
  FIRST = 109
  LAST = 358
  ID_BASE = 2000
  MODEL = "TM01"
  NO_MOVE = 0
  DISCS = { "BUG" => "TM21", "DARK" => "TM12", "DRAGON" => "TM02", "ELECTRIC" => "TM24",
            "FAIRY" => "TM68", "FIGHTING" => "TM08", "FIRE" => "TM11", "FLYING" => "TM23",
            "GHOST" => "TM30", "GRASS" => "TM22", "GROUND" => "TM78", "ICE" => "TM01",
            "NORMAL" => "TM17", "POISON" => "TM36", "PSYCHIC" => "TM03", "ROCK" => "TM10",
            "STEEL" => "TM56", "WATER" => "TM09" }

  @numbers = {}
  @icons = nil

  def self.install
    raise ArgumentError, "item #{ID_BASE + FIRST} is taken" if ID_BASE + FIRST <= PBItems.maxValue
    @model = ZOfficial.constant(PBItems, MODEL)
    (FIRST..LAST).each do |number|
      name = "TM#{number}"
      raise ArgumentError, "PBItems already has #{name}" if hasConst?(PBItems, name)
      PBItems.const_set(name.to_sym, ID_BASE + number)
      @numbers[ID_BASE + number] = number
    end
    ZConstants.forget(PBItems)
    install_hooks
    add_to($ItemData) if $ItemData
    ZPackage.log("more TMs ready: #{@numbers.size} added, TM#{FIRST} to TM#{LAST}")
  end

  def self.items
    @numbers.keys.sort
  end

  def self.added?(item)
    @numbers.has_key?(item)
  end

  def self.add_to(list)
    model = list[@model]
    @numbers.each_key do |item|
      record = model.clone
      record[ITEMID] = item
      record[ITEMNAME] = name(item)
      record[ITEMPLURAL] = plural(item)
      record[ITEMMACHINE] = NO_MOVE
      list[item] = record
    end
    list
  end

  def self.name(item)
    "MT#{@numbers[item]}"
  end

  def self.plural(item)
    "#{name(item)}s"
  end

  def self.message(type, id)
    return nil unless added?(id)
    return name(id) if type == MessageTypes::Items
    return plural(id) if type == MessageTypes::ItemPlurals
    nil
  end

  def self.icons
    return @icons if @icons
    @icons = {}
    DISCS.each { |type, name| @icons[ZOfficial.constant(PBTypes, type)] = ZOfficial.constant(PBItems, name) }
    @icons
  end

  def self.icon_item(item)
    return item unless added?(item)
    move = $ItemData[item][ITEMMACHINE]
    return @model if move == NO_MOVE
    icons[PBMoveData.new(move).type] || @model
  end

  def self.install_hooks
    Object.class_eval do
      alias_method :z_more_machines_read_items, :readItemList
      def readItemList(filename)
        ZMoreMachines.add_to(z_more_machines_read_items(filename))
      end

      alias_method :z_more_machines_icon_file, :pbItemIconFile
      def pbItemIconFile(item)
        z_more_machines_icon_file(ZMoreMachines.icon_item(item))
      end
      private :readItemList, :z_more_machines_read_items, :pbItemIconFile, :z_more_machines_icon_file
    end
    class << MessageTypes
      alias_method :z_more_machines_get, :get
      def get(type, id)
        ZMoreMachines.message(type, id) || z_more_machines_get(type, id)
      end
    end
  end
end
