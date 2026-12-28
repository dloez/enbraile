module ZFightCursor
  WIDTH = 192
  HEIGHT = 46
  LEFT = 4
  RIGHT = 192
  TOP = 6
  BOTTOM = 48
  EDGE = 2
  BAND = 6
  DARK = Color.new(16, 16, 24)
  LIGHT = Color.new(255, 255, 255)
  FADE = Color.new(24, 24, 40, 96)

  @marks = nil

  def self.install
    install_hooks
    ZPackage.log("fight menu marks the selected move")
  end

  def self.spans(sheet)
    (0...HEIGHT).map do |y|
      left = (0...WIDTH).find { |x| sheet.get_pixel(x, y).alpha > 0 }
      left && [left, (0...WIDTH).to_a.reverse.find { |x| sheet.get_pixel(x, y).alpha > 0 }]
    end
  end

  def self.inset(spans, depth)
    (0...HEIGHT).map do |y|
      near = (y - depth..y + depth).map { |row| row < 0 ? nil : spans[row] }
      next nil if near.include?(nil)
      left = near.map { |span| span[0] }.max + depth
      right = near.map { |span| span[1] }.min - depth
      left <= right ? [left, right] : nil
    end
  end

  def self.fill(bitmap, spans, color)
    spans.each_with_index do |span, y|
      bitmap.fill_rect(span[0], y, span[1] - span[0] + 1, 1, color) if span
    end
  end

  def self.marks(sheet)
    return @marks if @marks && !@marks[0].disposed?
    shape = spans(sheet)
    border = Bitmap.new(WIDTH, HEIGHT)
    fill(border, shape, DARK)
    fill(border, inset(shape, EDGE), LIGHT)
    fill(border, inset(shape, BAND), DARK)
    fill(border, inset(shape, BAND + EDGE), Color.new(0, 0, 0, 0))
    fade = Bitmap.new(WIDTH, HEIGHT)
    fill(fade, shape, FADE)
    @marks = [border, fade]
  end

  def self.place(index)
    [index % 2 == 0 ? LEFT : RIGHT, (index / 2 == 0 ? TOP : BOTTOM) + FightMenuButtons::UPPERGAP]
  end

  def self.draw(bitmap, sheet, index, moves)
    border, fade = marks(sheet)
    whole = Rect.new(0, 0, WIDTH, HEIGHT)
    (0...4).each do |slot|
      next if slot == index || moves[slot].id == 0
      x, y = place(slot)
      bitmap.blt(x, y, fade, whole)
    end
    return if moves[index].id == 0
    x, y = place(index)
    bitmap.blt(x, y, border, whole)
  end

  def self.install_hooks
    FightMenuButtons.class_eval do
      alias_method :z_fight_cursor_refresh, :refresh
      def refresh(index, moves, megaButton)
        z_fight_cursor_refresh(index, moves, megaButton)
        ZFightCursor.draw(bitmap, @buttonbitmap.bitmap, index, moves) if moves
      end
    end
  end
end
