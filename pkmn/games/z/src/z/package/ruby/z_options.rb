module ZOptions
  TITLE = "En Braile"
  HEADER = 10
  VERSION = "Ajustes, versión %d"
  WINDOW = "Aleatorios"
  WINDOW_VALUE = "%d a %d"
  WINDOW_TEXT = "Estadísticas base de los Pokémon en mapas nuevos con %s."
  LEVEL = "Nivel máximo"
  NO_LEVEL = "Sin límite"
  LEVEL_TEXT = "Tus Pokémon no pasan de este nivel con %s."
  NO_LEVEL_TEXT = "Con %s ya no hay nivel máximo."
  STRONG = "Pokémon fuertes"
  STRONG_VALUE = "%d como mucho"
  STRONG_TEXT = "Los que puede llevar tu equipo de %d a %d de estadísticas base."
  HELD = "Shinies"
  HELD_VALUE = "%d de %d"
  HELD_TEXT = "Los que has conseguido, contando los muertos, y los que puedes tener."
  WILD = "Shiny salvaje"
  EGG = "Shiny de huevo"
  ODDS = "1 entre %s"
  NO_ODDS = "Ninguno"
  CAPPED_TEXT = "Ya tienes %d shinies: el juego no te da más."
  FIXED_TEXT = "Esta probabilidad no cambia."
  WILD_TEXT = "Mejora con cada gimnasio sin shiny, hasta 1 entre %s. Llevas %d."
  EGG_TEXT = "Mejora con cada huevo no shiny, hasta 1 entre %s. Llevas %d."

  class Row
    attr_reader :name, :values, :text

    def initialize(name, value, text)
      @name = name
      @values = [value]
      @text = text
    end

    def get
      0
    end

    def set(_value)
    end

    def next(current)
      current
    end

    def prev(current)
      current
    end
  end

  class Choice < Row
    def initialize(name, values, text, getter, setter)
      @name = name
      @values = values
      @text = text
      @getter = getter
      @setter = setter
    end

    def get
      @getter.call
    end

    def set(value)
      @setter.call(value)
    end

    def next(current)
      [current + 1, @values.size - 1].min
    end

    def prev(current)
      [current - 1, 0].max
    end
  end

  def self.install
    install_hooks
    ZPackage.log("options section ready")
  end

  def self.on?
    ZPackage.applied? && !$Trainer.nil?
  end

  def self.rows
    [Row.new(TITLE, sprintf(VERSION, ZPackage.settings_version), ""), window, level, strong, held,
     odds(WILD, ZShinies::WILD, WILD_TEXT), odds(EGG, ZShinies::EGG, EGG_TEXT)]
  end

  def self.badges
    count = $Trainer.numbadges
    count == 1 ? "1 medalla" : "#{count} medallas"
  end

  def self.window
    low, high = ZDraw.window($Trainer.numbadges)
    Row.new(WINDOW, sprintf(WINDOW_VALUE, low, high), sprintf(WINDOW_TEXT, badges))
  end

  def self.level
    cap = ZLevelCaps.cap
    return Row.new(LEVEL, NO_LEVEL, sprintf(NO_LEVEL_TEXT, badges)) if cap.nil?
    Row.new(LEVEL, cap.to_s, sprintf(LEVEL_TEXT, badges))
  end

  def self.strong
    from, max, limit = ZStrong.line
    Row.new(STRONG, sprintf(STRONG_VALUE, limit), sprintf(STRONG_TEXT, from, max))
  end

  def self.held
    Row.new(HELD, sprintf(HELD_VALUE, ZShinies.count, ZPackage.settings[ZShinies::CAP]), HELD_TEXT)
  end

  def self.one_in(threshold)
    threshold > 0 ? (ZShinies::SCALE.to_f / threshold).round.to_s : nil
  end

  def self.odds(name, kind, text)
    return Row.new(name, NO_ODDS, sprintf(CAPPED_TEXT, ZShinies.count)) if ZShinies.capped?
    now = one_in(ZShinies.threshold(kind))
    Row.new(name, now ? sprintf(ODDS, now) : NO_ODDS, odds_text(kind, text))
  end

  def self.odds_text(kind, text)
    base = ZShinies.setting(kind, "Base").to_i
    best = ZShinies.setting(kind, "Max").to_i
    rises = ZShinies.setting(kind, "RiseOn") == true && ZShinies.setting(kind, "Rise").to_i > 0 && best > base
    rises ? sprintf(text, one_in(best), ZShinies.drought(kind)) : FIXED_TEXT
  end

  def self.add(options)
    rows.each { |row| options.push(row) } if on?
    options.push(ZCompanion.option) if on? && ZCompanion.here?
    options
  rescue Exception => error
    ZPackage.log_exception("options section", error)
    options
  end

  def self.describe(options, sprites)
    window = sprites && sprites["option"]
    return unless window && options && window.index > HEADER
    row = options[window.index]
    text = row.is_a?(Row) ? row.text : ""
    sprites["textbox"].text = text unless sprites["textbox"].text == text
  end

  def self.install_hooks
    PokemonOptionScene.class_eval do
      alias_method :z_options_add, :pbAddOnOptions
      def pbAddOnOptions(options)
        ZOptions.add(z_options_add(options))
      end

      alias_method :z_options_update, :pbUpdate
      def pbUpdate
        z_options_update
        ZOptions.describe(@PokemonOptions, @sprites)
      end
    end
  end
end
